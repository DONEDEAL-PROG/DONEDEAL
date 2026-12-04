(()=>{
 if(!['feature-vip-rewards-review.donedeal-51i.pages.dev','donedealgadgets.com','www.donedealgadgets.com'].includes(location.hostname))return;
 const history=document.getElementById('history');if(!history)return;
 const panel=document.createElement('div');panel.className='dd-pickup-panel';panel.hidden=true;panel.setAttribute('aria-label','Pickup orders');history.before(panel);
 const labels={confirmed:'Order confirmed',preparing:'Preparing your gadget',ready:'Ready for pickup',claimed:'Pickup complete',cancelled:'Order cancelled'};
 const node=(tag,value)=>{const e=document.createElement(tag);e.textContent=value;return e};
 let busy=false,last='',revision=0;
 async function refresh(){
 if(busy)return;busy=true;const currentRevision=revision;
 try{
 const r=await fetch('/api/pickup-notifications',{cache:'no-store'});
 if(currentRevision!==revision)return;
 if(!r.ok){document.dispatchEvent(new CustomEvent('dd-order-unread',{detail:0}));panel.hidden=true;panel.replaceChildren();last='';return}
 const d=await r.json();if(currentRevision!==revision)return;const snapshot=JSON.stringify(d);document.dispatchEvent(new CustomEvent('dd-order-unread',{detail:Number(d.unread)||0}));if(snapshot===last)return;last=snapshot;
 const orders=new Map();
 for(const n of d.notifications){if(!orders.has(n.order_id))orders.set(n.order_id,{...n,unread:false});if(!n.read_at)orders.get(n.order_id).unread=true}
 panel.replaceChildren();panel.hidden=!orders.size;
 if(!orders.size)return;
 const heading=node('h3','Pickup orders'+(d.unread?' · '+d.unread+' new updates':''));heading.style.cssText='font-size:15px;margin:16px 0';panel.append(heading);
 for(const n of orders.values()){
 const card=document.createElement('article');card.style.cssText='border:1px solid '+(n.unread?'#e94b85':'var(--line,#777)')+';border-radius:14px;padding:16px;margin:12px 0;'+(n.unread?'box-shadow:0 0 14px #e94b8555;':'');
 card.className='dd-pickup-card';card.dataset.unread=String(n.unread);const top=document.createElement('div');top.className='dd-ticket-top';const title=node('strong',labels[n.stage]||n.stage);top.append(title);card.append(top);
 if(n.unread){const badge=node('span','NEW UPDATE');badge.style.cssText='margin-left:10px;color:#e94b85;font-size:11px;font-weight:700';badge.className='dd-ticket-status';top.append(badge)}
 const ref=node('p',n.order_id);ref.style.cssText='font-size:12px;overflow-wrap:anywhere';card.append(ref);if(n.stage!=='cancelled'){const stages=['confirmed','preparing','ready','claimed'];const current=stages.indexOf(n.stage);if(current>=0){const timeline=document.createElement('ol');timeline.className='dd-order-timeline';timeline.setAttribute('aria-label','Pickup progress');for(const [i,label] of ['Confirmed','Preparing','Ready','Claimed'].entries()){const step=node('li',label);step.dataset.complete=String(i<=current);if(i===current)step.setAttribute('aria-current','step');timeline.append(step)}card.append(timeline)}}
 const actions=document.createElement('div');actions.className='dd-pickup-actions';if(n.pickup_code){const code=node('p','Pickup code: '+n.pickup_code);code.className='dd-pickup-code';code.style.fontWeight='700';const copy=node('button','Copy pickup code');copy.type='button';copy.className='link';copy.onclick=async()=>{try{await navigator.clipboard.writeText(n.pickup_code);copy.textContent='Copied';navigator.vibrate?.(15)}catch{copy.textContent='Copy unavailable'}};card.append(code);actions.append(copy)}
 if(n.unread){const read=node('button','Acknowledge update');read.type='button';read.className='link';read.style.display='block';read.onclick=async()=>{read.disabled=true;try{const res=await fetch('/api/pickup-notifications',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({read_through:n.id,order_id:n.order_id})});if(res.ok){last='';await refresh()}else read.disabled=false}catch{read.disabled=false}};actions.append(read)}
 card.append(actions);panel.append(card);
 }
 }catch{if(currentRevision===revision){panel.hidden=true;panel.replaceChildren();last='';document.dispatchEvent(new CustomEvent('dd-order-unread',{detail:0}))}}finally{busy=false;if(currentRevision!==revision)refresh()}
 }
 document.addEventListener('dd-account-refresh',refresh);window.addEventListener('dd-account-changed',()=>{revision++;last='';panel.hidden=true;panel.replaceChildren();document.dispatchEvent(new CustomEvent('dd-order-unread',{detail:0}));refresh()});document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});setInterval(()=>{if(!document.hidden)refresh()},15000);refresh();
})();