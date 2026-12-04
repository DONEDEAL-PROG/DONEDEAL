(()=> {
 if(location.hostname!=='feature-vip-rewards-review.donedeal-51i.pages.dev')return;
 const heading=document.querySelector('main h1');if(!heading)return;const header=document.createElement('div');header.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:12px;grid-column:1/-1';heading.before(header);header.append(heading);
 const button=document.createElement('button');button.type='button';button.hidden=true;button.textContent='🔔 Notifications';button.className='link';button.style.cssText='white-space:nowrap;padding:10px;cursor:pointer';button.setAttribute('aria-expanded','false');header.append(button);
 const panel=document.createElement('section');panel.className='panel';panel.style.gridColumn='1/-1';panel.hidden=true;panel.setAttribute('aria-label','Order notifications');header.after(panel);
 let busy=false;
 const labels={confirmed:'Your order is confirmed.',preparing:'We are preparing your gadget.',ready:'Your gadget is ready for pickup!',claimed:'Your pickup is complete. Thank you!',cancelled:'Your pickup order was cancelled.'};
 function node(tag,value){const e=document.createElement(tag);e.textContent=value;return e}
 async function refresh(){
 if(busy)return;busy=true;
 try{
 const r=await fetch('/api/pickup-notifications',{cache:'no-store'});if(!r.ok){button.hidden=true;panel.hidden=true;panel.replaceChildren();return}
 const d=await r.json();button.hidden=false;button.textContent='🔔 Notifications'+(d.unread?' ('+d.unread+')':'');
 panel.replaceChildren(node('h2','Order notifications'));
 if(!d.notifications.length)panel.append(node('p','No notifications yet.'));
 for(const n of d.notifications){
 const item=document.createElement('article');item.style.cssText='padding:12px 0;border-bottom:1px solid var(--border,#888)';
 item.append(node('strong',(n.read_at?'':'• ')+(labels[n.stage]||n.stage)),node('p',n.order_id));
 if(n.pickup_code){item.append(node('p','Private pickup code: '+n.pickup_code));const copy=node('button','Copy pickup code');copy.type='button';copy.onclick=async()=>{try{await navigator.clipboard.writeText(n.pickup_code);copy.textContent='Copied'}catch{copy.textContent='Copy unavailable'}};item.append(copy)}
 panel.append(item);
 }
 if(d.unread&&d.notifications.length){const read=node('button','Mark all as read');read.type='button';read.onclick=async()=>{const res=await fetch('/api/pickup-notifications',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({read_through:d.notifications[0].id})});if(res.ok)refresh()};panel.prepend(read)}
 }catch{button.hidden=true;panel.hidden=true;panel.replaceChildren()}finally{busy=false}
 }
 button.onclick=()=>{panel.hidden=!panel.hidden;button.setAttribute('aria-expanded',String(!panel.hidden));if(!panel.hidden)refresh()};
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
 setInterval(()=>{if(!document.hidden)refresh()},15000);refresh();
})();