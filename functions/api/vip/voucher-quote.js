import {json,err,priceCart} from '../_shared.js';
// Read-only validation. Does not reserve a voucher or authorize an order discount.
export async function onRequestPost({request,env}){
 if(env.VIP_TEST_MODE!=='true'||env.VIP_VOUCHER_TEST_MODE!=='true'||new URL(request.url).hostname!=='feature-vip-rewards-review.donedeal-51i.pages.dev'||request.headers.get('Origin')!==new URL(request.url).origin)return err('Preview only',403);
 try{
 const tokens=(request.headers.get('Cookie')||'').split(';').map(s=>s.trim()).filter(s=>s.startsWith('__Host-dd_customer='));
 const token=tokens.length===1?tokens[0].slice('__Host-dd_customer='.length):'';
 if(!/^[a-f0-9]{64}$/.test(token))return err('Sign in to your VIP account',401);
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))),b=>b.toString(16).padStart(2,'0')).join('');
 const b=await request.json();
 if(typeof b.code!=='string'||!/^DD-[A-F0-9]{32}$/i.test(b.code.trim()))return err('Invalid voucher code');
 const q=await priceCart(env.DB,b.items);
 const v=await env.DB.prepare(`SELECT v.value FROM dd_vouchers v JOIN dd_vip_members m ON m.id=v.member_id JOIN dd_customer_sessions s ON s.customer_id=m.identity_subject
 WHERE s.token_hash=? AND s.expires_at>? AND m.status='active' AND (m.tier_id='elite' OR julianday(m.paid_until)>julianday('now'))
 AND v.code=? COLLATE NOCASE AND v.kind='points' AND v.enabled=1 AND v.usage_limit=1 AND julianday(v.expires_at)>julianday('now')
 AND v.min_spend_centavos<=? AND v.value<=? AND NOT EXISTS(SELECT 1 FROM dd_voucher_usage u WHERE u.voucher_id=v.id AND u.status IN ('reserved','used'))`).bind(hash,Math.floor(Date.now()/1000),b.code.trim(),q.total,q.total).first();
 if(!v)return err('Voucher unavailable or minimum purchase not met',409);
 return json({subtotal:q.total,discount:v.value,total:q.total-v.value,preview_only:true});
 }catch{return err('Voucher validation unavailable',503)}
}
