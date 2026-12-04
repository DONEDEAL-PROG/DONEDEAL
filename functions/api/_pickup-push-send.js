import {validEndpoint} from './pickup-push.js';
const enc=new TextEncoder();
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const decode=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/').padEnd(Math.ceil(s.length/4)*4,'=')),c=>c.charCodeAt(0));
export async function sendPickupPush(request,env,orderId,stage){
 if(env.VIP_TEST_MODE!=='true'||new URL(request.url).hostname!=='feature-vip-rewards-review.donedeal-51i.pages.dev'||!env.VAPID_PRIVATE_KEY||!env.VAPID_PUBLIC_KEY||!env.VAPID_SUBJECT)return;
 const pub=decode(env.VAPID_PUBLIC_KEY),priv=decode(env.VAPID_PRIVATE_KEY);
 if(pub.length!==65||pub[0]!==4||priv.length!==32)throw Error('Invalid VAPID keys');
 const key=await crypto.subtle.importKey('jwk',{kty:'EC',crv:'P-256',x:b64(pub.slice(1,33)),y:b64(pub.slice(33)),d:b64(priv),ext:true},{name:'ECDSA',namedCurve:'P-256'},false,['sign']);
 const rows=await env.DB.prepare('SELECT s.endpoint FROM dd_pickup_push_subscriptions s JOIN dd_pickup_notifications n ON n.customer_id=s.customer_id JOIN dd_customer_sessions a ON a.token_hash=s.session_hash AND a.customer_id=s.customer_id WHERE a.expires_at>CAST(strftime(\'%s\',\'now\') AS INTEGER) AND n.order_id=? AND n.stage=?').bind(orderId,stage).all();
 const results=await Promise.allSettled((rows.results||[]).map(async ({endpoint})=>{
 if(!validEndpoint(endpoint))return {status:0};
 const unsigned=b64(enc.encode(JSON.stringify({alg:'ES256',typ:'JWT'})))+'.'+b64(enc.encode(JSON.stringify({aud:new URL(endpoint).origin,exp:Math.floor(Date.now()/1000)+43200,sub:env.VAPID_SUBJECT.trim()})));
 const sig=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,enc.encode(unsigned));
 if(sig.byteLength!==64)throw Error('Unexpected ES256 signature format');
 let r;try{r=await fetch(endpoint,{method:'POST',redirect:'manual',headers:{TTL:'0',Urgency:'normal',Authorization:'vapid t='+unsigned+'.'+b64(sig)+', k='+env.VAPID_PUBLIC_KEY.trim()}})}catch(e){return {status:0,error:e.name,phase:'fetch',detail:String(e.message||'').replace(/https?:\/\/\S+/g,'[redacted]').slice(0,160)}};
 console.info('Pickup push provider status',r.status);
 if(r.status===404||r.status===410)await env.DB.prepare('DELETE FROM dd_pickup_push_subscriptions WHERE endpoint=?').bind(endpoint).run();
 let reason;
 if(!r.ok){try{const data=await r.json();const candidate=data.reason||data.error; if(typeof candidate==='string'&&/^[a-zA-Z0-9_ -]{1,100}$/.test(candidate))reason=candidate}catch{}}
 return {provider:new URL(endpoint).hostname.endsWith('push.apple.com')?'Apple':new URL(endpoint).hostname==='fcm.googleapis.com'?'Chrome':'Other',status:r.status,reason};
 }));
 return results.map(result=>result.status==='fulfilled'?result.value:{status:0,error:result.reason?.name||'Error'});
}
