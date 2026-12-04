(()=>{
 if(location.hostname!=='feature-vip-rewards-review.donedeal-51i.pages.dev')return;
 const history=document.getElementById('history');if(!history)return;
 const panel=document.createElement('div');panel.hidden=true;panel.setAttribute('aria-label','Pickup orders');history.before(panel);
 const labels={confirmed:'Order confirmed',preparing:'Preparing your gadget',ready:'Ready for pickup',claimed:'Pickup complete',cancelled:'Order cancelled'};
 const node=(tag,value)=>{const e=document.createElement(tag);e.textContent=value;return e};
 let busy=false,last='';
 async function refresh(){
 if(busy)return;busy=true;
 try{
 const r=await fetch('/api/pickup-notifications',{cache:'no-store'});
 if(!r.ok){panel.hidden=true;panel.replaceChildren();last='';return}
 const d=await r.json(),snapshot=JSON.stringify(d);if(snapshot===last)return;last=snapshot;
 const orders=new Map();
 for(const n of d.notifications){if(!orders.has(n.order_id))orders.set(n.order_id,{...n,unread:false});if(!n.read_at)orders.get(n.order_id).unread=true}
 panel.replaceChildren();panel.hidden=!orders.size;
 if(!orders.size)return;
 const heading=node('h3','Pickup orders'+(d.unread?' · '+d.unread+' new updates':''));heading.style.cssText='font-size:15px;margin:16px 0';panel.append(heading);
 for(const n of orders.values()){
 const card=document.createElement('article');card.style.cssText='border:1px solid '+(n.unread?'#e94b85':'var(--line,#777)')+';border-radius:14px;padding:16px;margin:12px 0;'+(n.unread?'box-shadow:0 0 14px #e94b8555;':'');
 const title=node('strong',labels[n.stage]||n.stage);card.append(title);
 if(n.unread){const badge=node('span','NEW UPDATE');badge.style.cssText='margin-left:10px;color:#e94b85;font-size:11px;font-weight:700';card.append(badge)}
 const ref=node('p',n.order_id);ref.style.cssText='font-size:12px;overflow-wrap:anywhere';card.append(ref);
 if(n.pickup_code){const code=node('p','Pickup code: '+n.pickup_code);code.style.fontWeight='700';const copy=node('button','Copy pickup code');copy.type='button';copy.className='link';copy.onclick=async()=>{try{await navigator.clipboard.writeText(n.pickup_code);copy.textContent='Copied'}catch{copy.textContent='Copy unavailable'}};card.append(code,copy)}
 if(n.unread){const read=node('button','Acknowledge update');read.type='button';read.className='link';read.style.display='block';read.onclick=async()=>{read.disabled=true;try{const res=await fetch('/api/pickup-notifications',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({read_through:n.id,order_id:n.order_id})});if(res.ok){last='';await refresh()}else read.disabled=false}catch{read.disabled=false}};card.append(read)}
 panel.append(card);
 }
 }catch{panel.hidden=true;panel.replaceChildren();last=''}finally{busy=false}
 }
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});setInterval(()=>{if(!document.hidden)refresh()},15000);refresh();
})();