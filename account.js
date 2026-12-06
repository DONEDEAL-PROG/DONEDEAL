async function startPrivateAccount(vaultStorage){
'use strict';
const $=id=>document.getElementById(id),key='doneDealCheckoutDetailsV1',historyKey='doneDealOrderHistoryV1',contactKeys=['name','phone','email'],addressKeys=['address','city','province','postal'];
let details={version:1,contact:{},address:null,fulfillment:'pickup',payment:'cod'};
function node(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!=null)el.textContent=text;return el}
function validContact(c){return c&&contactKeys.every(k=>typeof c[k]==='string'&&c[k].trim()&&c[k].length<=(k==='name'?120:160))&&/^(09\d{9}|\+639\d{9})$/.test(c.phone)&&/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(c.email)}
function validAddress(a){return a&&addressKeys.every(k=>typeof a[k]==='string'&&a[k].trim()&&a[k].length<=(k==='address'?400:100))&&/^\d{4}$/.test(a.postal)}
try{const value=JSON.parse(vaultStorage.getItem(key)||'null');if(value?.version===1){if(validContact(value.contact))details.contact=value.contact;if(validAddress(value.address))details.address=value.address;if(['pickup','delivery'].includes(value.fulfillment))details.fulfillment=value.fulfillment;if(['cod','gcash','bank_transfer'].includes(value.payment))details.payment=value.payment}}catch{}
function render(){const c=details.contact,has=validContact(c);$('customerName').textContent=has?c.name:'Welcome to Done Deal';$('customerEmail').textContent=has?c.email:'Save your details for a faster checkout.';$('customerPhone').textContent=has?c.phone:'';$('initials').textContent=has?c.name.trim().split(/\s+/).slice(0,2).map(v=>v[0]).join('').toUpperCase():'D';$('editContact').textContent=has?'Edit details':'Add contact details';const box=$('savedAddress');box.replaceChildren();if(details.address){box.append(node('span','badge','Default'));for(const text of [has?c.name:'',details.address.address,`${details.address.city}, ${details.address.province} ${details.address.postal}`])if(text)box.append(node('p',null,text))}else box.append(node('p','muted','No saved delivery address yet.'));$('editAddress').textContent=details.address?'Change':'Add';$('forget').hidden=!has&&!details.address}
async function persist(next){try{vaultStorage.setItem(key,JSON.stringify(next));await DDPrivateVault.flush();details=next;$('status').className='muted';$('status').textContent='Saved on this browser and device.';render();return true}catch{$('status').className='error';$('status').textContent='This browser could not save your details. Please check your browser storage settings.';return false}}
$('editContact').onclick=()=>{contactKeys.forEach(k=>$(k).value=details.contact[k]||'');$('contactForm').hidden=false;$('name').focus()};$('cancelContact').onclick=()=>{$('contactForm').hidden=true;$('editContact').focus()};
$('contactForm').onsubmit=async e=>{e.preventDefault();const contact=Object.fromEntries(contactKeys.map(k=>[k,$(k).value.trim()]));if(!validContact(contact)){ $('status').textContent='Please enter a valid name, mobile number, and email.';return }if(await persist({...details,contact})){$('contactForm').hidden=true;$('editContact').focus()}};
$('editAddress').onclick=()=>{addressKeys.forEach(k=>$(k).value=details.address?.[k]||'');$('addressForm').hidden=false;$('address').focus()};$('cancelAddress').onclick=()=>{$('addressForm').hidden=true;$('editAddress').focus()};
$('addressForm').onsubmit=async e=>{e.preventDefault();const address=Object.fromEntries(addressKeys.map(k=>[k,$(k).value.trim()]));if(!validAddress(address))return;if(await persist({...details,address})){$('addressForm').hidden=true;$('editAddress').focus()}};
$('forget').onclick=async()=>{try{vaultStorage.removeItem(key);await DDPrivateVault.flush();details={version:1,contact:{},address:null,fulfillment:'pickup',payment:'cod'};$('contactForm').hidden=$('addressForm').hidden=true;render();$('status').textContent='Saved contact and address details removed. Order history is retained.'}catch{$('status').textContent='Unable to remove saved details. Please clear this site’s browser data.'}};
function money(n){return '₱'+(n/100).toLocaleString('en-PH',{minimumFractionDigits:2,maximumFractionDigits:2})}
const css=document.createElement('style');css.textContent=`
.dd-order-tabs{display:flex;gap:8px;margin:18px 0}.dd-order-tabs button{border:1px solid var(--border,#41424d);border-radius:9px;background:#25252e;color:#eee;padding:11px 18px;font:650 13px system-ui;cursor:pointer}.dd-order-tabs button[aria-pressed=true]{border-color:var(--dd-account-accent,#ed4082);background:color-mix(in srgb,var(--dd-account-accent,#ed4082) 15%,transparent);color:var(--dd-account-accent,#fff)}body.dd-tier-layout[data-membership-tier]:not([data-membership-tier=basic]) .dd-order-tabs button[aria-pressed=true]{border:0!important;border-bottom:2px solid var(--dd-account-accent)!important;box-shadow:none!important;background:transparent!important;background-image:none!important;filter:none!important;text-shadow:none!important;outline:none}body.dd-tier-layout[data-membership-tier]:not([data-membership-tier=basic]) .dd-order-tabs button[aria-pressed=true]::before,body.dd-tier-layout[data-membership-tier]:not([data-membership-tier=basic]) .dd-order-tabs button[aria-pressed=true]::after{display:none!important;content:none!important}.dd-cancel-area{border-top:1px solid #41424d;margin-top:18px;padding-top:16px}.dd-cancel-button,.dd-keep-button{display:inline-block;min-height:44px;padding:11px 18px;border:1px solid #ed4082;border-radius:9px;background:transparent;color:#ff82b2;font:700 13px system-ui;cursor:pointer}.dd-keep-button{border-color:#616170;color:#f7f7fa;background:#30303b}.dd-cancel-button:disabled{opacity:.5;cursor:wait}.dd-cancel-dialog{width:min(440px,calc(100% - 32px));border:1px solid #50505e;border-radius:18px;padding:26px;background:#202127;color:#f5f5fa;box-shadow:0 24px 90px #0008}.dd-cancel-dialog::backdrop{background:#000a;backdrop-filter:blur(4px)}.dd-cancel-dialog h2{font-size:22px;margin:0 0 12px}.dd-cancel-dialog p{font-size:14px;line-height:1.65;color:#bfbfcc}.dd-dialog-actions{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:24px}.dd-dialog-actions button{font-size:13px;min-height:48px;margin:0}.dd-dialog-actions .primary{padding:12px}.dd-cancel-dialog .error{color:#ff9bad}@media(max-width:400px){.dd-dialog-actions{grid-template-columns:1fr}.dd-keep-button{order:-1}}
`;document.head.append(css);
let historyFilter=location.hash==='#cancelled-orders'?'cancelled':'active';
const statusLabels={pending:'Awaiting confirmation',confirmed:'Confirmed',processing:'Processing',shipped:'Shipped',delivered:'Completed / delivered',cancelled:'Cancelled'};
function rememberStatus(id,status){try{const value=JSON.parse(vaultStorage.getItem(historyKey)||'[]');if(Array.isArray(value))vaultStorage.setItem(historyKey,JSON.stringify(value.map(o=>o?.id===id?{...o,status}:o)))}catch{}}
function renderHistory(){
 let orders=[];try{const value=JSON.parse(vaultStorage.getItem(historyKey)||'[]');if(Array.isArray(value))orders=value.filter(o=>o&&typeof o.id==='string'&&/^DD-[0-9a-f-]{36}$/i.test(o.id)&&Array.isArray(o.items)).slice(0,50)}catch{}
 const box=$('history');box.replaceChildren();const tabs=node('div','dd-order-tabs');tabs.setAttribute('aria-label','Order categories');const active=node('button',null,'My orders'),cancelled=node('button',null,'Cancelled orders');active.type=cancelled.type='button';const list=node('div'),empty=node('p','muted');empty.setAttribute('role','status');box.append(tabs,list,empty);tabs.append(active,cancelled);
 const cards=[];
 function applyFilter(){active.setAttribute('aria-pressed',String(historyFilter==='active'));cancelled.setAttribute('aria-pressed',String(historyFilter==='cancelled'));let count=0;for(const c of cards){c.card.hidden=(c.order.status==='cancelled')!==(historyFilter==='cancelled');if(!c.card.hidden)count++}empty.hidden=count>0;empty.textContent=historyFilter==='cancelled'?'No cancelled orders on this browser.':'No orders to show here. Use Find an order for earlier orders.'}
 function selectFilter(value){historyFilter=value;history.replaceState(null,'',value==='cancelled'?'#cancelled-orders':'#orders');applyFilter()}
 active.onclick=()=>selectFilter('active');cancelled.onclick=()=>selectFilter('cancelled');
 const queue=[];
 for(const order of orders){
  const card=node('article','panel'),header=node('div','heading'),date=new Date(order.created_at),badge=node('span','badge',statusLabels[order.status]||'Checking status…');
  header.append(node('h3',null,Number.isNaN(date.getTime())?'Order request':date.toLocaleDateString('en-PH',{year:'numeric',month:'short',day:'numeric'})),badge);card.append(header,node('p','muted',order.id));
  for(const item of order.items){if(!item||typeof item.name!=='string')continue;const row=node('div','order-item');if(typeof item.image_key==='string'&&/^products\/[0-9a-f-]{36}\.(jpg|png|webp)$/.test(item.image_key)){const img=document.createElement('img');img.src='/api/images/'+item.image_key;img.alt=item.name;img.loading='lazy';img.onerror=()=>img.remove();row.append(img)}const info=node('div');info.append(node('h3',null,item.name),node('p','muted',`${String(item.variant||'')} · Qty: ${Number(item.quantity)||1}`));if(Number.isFinite(item.subtotal))info.append(node('p',null,money(item.subtotal)));row.append(info);card.append(row)}
  if(Number.isFinite(order.total))card.append(node('p',null,'Product subtotal: '+money(order.total)));
  const actions=node('div','order-actions'),track=node('button','link','Refresh order status'),again=node('a','link','Shop again'),result=node('div'),cancelArea=node('div','dd-cancel-area'),cancel=node('button','dd-cancel-button','Cancel order');track.type=cancel.type='button';again.href='/shop.html';cancelArea.hidden=true;cancelArea.append(cancel);actions.append(track,again);card.append(actions,result,cancelArea);list.append(card);cards.push({card,order});let checking=false;
  async function refreshStatus(){if(checking)return;checking=true;track.disabled=true;cancelArea.hidden=true;result.replaceChildren();try{if(!order.phone)throw Error('Use Find an order with the original phone number.');const response=await fetch('/api/track-order',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({order_id:order.id,phone:order.phone}),cache:'no-store'}),data=await response.json();if(!response.ok)throw Error(data.error||'Unable to check order.');order.status=data.order.status;rememberStatus(order.id,order.status);badge.textContent=statusLabels[order.status]||order.status;cancelArea.hidden=data.order.can_cancel!==true;if(data.order.pickup_status)result.append(node('p','muted','Pickup: '+String(data.order.pickup_status).replace(/_/g,' ')));if(data.order.pickup_code){result.append(node('p','muted','Private pickup code: '+data.order.pickup_code));const copy=node('button','link','Copy pickup code');copy.type='button';copy.onclick=async()=>{try{await navigator.clipboard.writeText(data.order.pickup_code);copy.textContent='Copied'}catch{copy.textContent='Copy unavailable'}};result.append(copy)}applyFilter()}catch(e){result.append(node('p','error',e.message));if(!order.status)badge.textContent='Status unavailable'}finally{checking=false;track.disabled=false}}
  track.onclick=refreshStatus;queue.push(refreshStatus);
  cancel.onclick=()=>{
   const dialog=node('dialog','dd-cancel-dialog');dialog.setAttribute('aria-labelledby','ddCancelTitle');dialog.setAttribute('aria-describedby','ddCancelDescription');const title=node('h2',null,'Cancel this order?');title.id='ddCancelTitle';const description=node('p',null,'Your reserved gadgets will be released. Would you like to continue?');description.id='ddCancelDescription';const buttons=node('div','dd-dialog-actions'),yes=node('button','primary','Yes, cancel order'),no=node('button','dd-keep-button','Keep my order'),error=node('p','error');error.setAttribute('role','alert');yes.type=no.type='button';buttons.append(yes,no);dialog.append(title,description,error,buttons);document.body.append(dialog);let busy=false;
   function close(){dialog.close();dialog.remove();cancel.focus()}
   no.onclick=close;dialog.addEventListener('cancel',e=>{e.preventDefault();if(!busy)close()});
   yes.onclick=async()=>{if(busy)return;busy=true;yes.disabled=no.disabled=true;yes.textContent='Cancelling…';error.textContent='';try{const authorized=await DDPrivateVault.prompt({purpose:"cancel"});if(!authorized){busy=false;yes.disabled=no.disabled=false;yes.textContent='Yes, cancel order';return}const response=await fetch('/api/cancel-order',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({order_id:order.id,phone:order.phone})}),data=await response.json();if(!response.ok)throw Error(data.error||'Unable to cancel order.');order.status='cancelled';rememberStatus(order.id,'cancelled');badge.textContent='Cancelled';cancelArea.hidden=true;dialog.close();dialog.remove();selectFilter('cancelled');result.replaceChildren(node('p','muted',data.message||'Your order has been cancelled.'));cancelled.focus();$('historyTitle').scrollIntoView({behavior:'smooth',block:'start'})}catch(e){error.textContent=e.message;busy=false;yes.disabled=no.disabled=false;yes.textContent='Yes, cancel order'}};
   dialog.showModal();no.focus();
  };
 }
 applyFilter();
 // Fetch eligibility independently of the Track order action, at most three requests at once.
 async function worker(){while(queue.length)await queue.shift()()}
 for(let i=0;i<Math.min(3,queue.length);i++)worker();
}
render();renderHistory();
}
(function(){
const $=id=>document.getElementById(id),vault=window.DDPrivateVault;let started=false, customer=null, opening=false;
const privateDialog=$('privateDialog');privateDialog.append($('forget'));const status=$('status');
function compact(){
 const summary=customer?vault.summary():{};
 let cardholder='';
 try{if(customer)cardholder=(localStorage.getItem('dd-member-name:'+customer.id)||'').trim()}catch{}
 const name=customer?(cardholder||summary.name||'Your account'):'Guest';
 $('compactName').textContent=name;
 $('compactInitials').textContent=customer?name.split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase():'G';
 const email=customer&&typeof customer.email==='string'?customer.email:'';
 const at=email.lastIndexOf('@');
 $('compactEmail').textContent=at>0?email[0]+'•••'+email.slice(at):'';
 $('compactNote').textContent=customer?(vault.isUnlocked()?'Private details unlocked':'Phone & address hidden'):'Sign in to access your account details.';
 $('unlockPrivate').hidden=!customer;
 $('unlockPrivate').textContent=vault.isUnlocked()?'Details':vault.has()?'Unlock':'Set PIN';
 document.querySelector('.dd-privacy-premium').hidden=!customer;
 $('ddPremiumUnlock').hidden=!customer;
 $('ddPremiumUnlock').textContent=vault.isUnlocked()?'View private details':vault.has()?'Unlock private details':'Set up privacy PIN';
 $('importPrivate').hidden=!customer||!vault.mayImport();
 $('ddGuestPrivate').hidden=!vault.hasGuestScope();
 $('ddChangeVipEmail').hidden=!customer;
}
async function openPrivate(options={}){
 if((!customer&&!(options.guest&&vault.hasGuestScope()))||opening)return;
 const current=customer.id;
 opening=true;
 try{
  const storage=vault.isUnlocked()?vault.storage:await vault.prompt(options);
  if(!storage||customer?.id!==current)return;
  if(!started){await startPrivateAccount(storage);started=true}
  if(customer?.id!==current)return;
  compact();lockedHistory();privateDialog.showModal();$('closePrivate').focus();
 }catch(e){if(customer?.id===current)status.textContent=e.message}
 finally{opening=false}
}
$('unlockPrivate').onclick=()=>openPrivate();
$('ddGuestDetails').onclick=()=>openPrivate({guest:true});
$('ddPremiumUnlock').onclick=()=>openPrivate();
$('importPrivate').onclick=()=>openPrivate({importing:true});
$('closePrivate').onclick=()=>{privateDialog.close();compact();$(customer?'unlockPrivate':'ddGuestDetails').focus()};
$('lockPrivate').onclick=()=>vault.lock();

function paintCustomer(next){
 const previous=customer?.id;
 customer=next;
 document.body.dataset.privateAccount=customer?'member':'guest';
 if(previous!==customer?.id&&started){
  if(privateDialog.open)privateDialog.close();
  for(const id of ['contactForm','addressForm']){$(id).reset();$(id).hidden=true}
  for(const id of ['customerName','customerEmail','customerPhone','savedAddress','history'])$(id).replaceChildren();
  document.querySelectorAll('.dd-cancel-dialog').forEach(dialog=>dialog.remove());
  $('forget').hidden=true;
  status.textContent='';
  started=false;
 }
 compact();
 lockedHistory();
 if(previous&&previous!==customer?.id)location.reload();
}
document.addEventListener('dd-verified-customer',event=>paintCustomer(event.detail));
document.addEventListener('dd-member-name',()=>compact());
function lockedHistory(){
 const box=$('history');box.replaceChildren();
 const privateOrders=(customer||vault.hasGuestScope())?vault.summary().orders||[]:[];
 const privateIds=new Set(privateOrders.map(order=>order.id));
 const byId=new Map(privateOrders.map(order=>[order.id,order]));
 for(const order of vault.orderReceipts()){
  if(order&&/^DD-[0-9a-f-]{36}$/i.test(order.id)&&Array.isArray(order.items)&&!byId.has(order.id))byId.set(order.id,order);
 }
 const orders=[...byId.values()].sort((a,b)=>String(b.created_at||'').localeCompare(String(a.created_at||'')));
 const tabs=document.createElement('div');tabs.className='dd-order-tabs';const active=el('button','','My orders'),cancelled=el('button','','Cancelled');active.type=cancelled.type='button';tabs.append(active,cancelled);box.append(tabs);const list=el('div');box.append(list);
 function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n}
 const labels={pending:'Awaiting confirmation',confirmed:'Confirmed',processing:'Processing',shipped:'Shipped',delivered:'Completed',cancelled:'Cancelled'};
 function show(cancelledOnly){active.setAttribute('aria-pressed',String(!cancelledOnly));cancelled.setAttribute('aria-pressed',String(cancelledOnly));list.replaceChildren();const visible=orders.filter(o=>(o.status==='cancelled')===cancelledOnly);if(!visible.length)list.append(el('p','muted',cancelledOnly?'No cancelled orders saved on this browser.':'No orders saved on this browser yet.'));
 for(const order of visible){
  const card=el('article','panel dd-premium-order'),head=el('div','dd-order-head'),date=new Date(order.created_at),left=el('div'),reference=el('p','dd-short-reference',String(order.id||'').slice(0,11)+'…');reference.title=order.id||'';
  left.append(el('h3','',Number.isNaN(date.getTime())?'Order':date.toLocaleDateString('en-PH',{month:'short',day:'numeric',year:'numeric'})),reference);const badge=el('span','dd-order-status '+(order.status==='confirmed'||order.status==='delivered'?'is-confirmed':''),labels[order.status]||'Order placed');head.append(left,badge);card.append(head);
  for(const item of order.items||[]){const row=el('div','order-item');if(typeof item.image_key==='string'&&/^products\/[0-9a-f-]{36}\.(jpg|png|webp)$/.test(item.image_key)){const img=document.createElement('img');img.src='/api/images/'+item.image_key;img.alt=String(item.name||'Gadget');img.onerror=()=>img.remove();row.append(img)}const info=el('div');info.append(el('h3','',String(item.name||'Gadget')),el('p','muted',String(item.variant||'')+' · Qty: '+(Number(item.quantity)||1)));if(Number.isFinite(item.subtotal))info.append(el('strong','dd-order-price','₱'+(item.subtotal/100).toLocaleString('en-PH',{minimumFractionDigits:2})));row.append(info);card.append(row)}
  const actions=el('div','dd-order-card-actions'),track=el('a','dd-order-action','Track order ›'),again=el('a','dd-order-action','Shop again ›');track.href='/track-order.html?order='+encodeURIComponent(order.id||'');again.href='/shop.html';actions.append(track,again);
  if(customer&&privateIds.has(order.id)&&(!order.status||['pending','confirmed'].includes(order.status))){const cancel=el('button','dd-order-cancel','Cancel order');cancel.type='button';cancel.onclick=()=>confirmCancellation(order,cancel);actions.append(cancel)}card.append(actions);list.append(card);
 }
 }
 async function confirmCancellation(order,trigger){
  if(!customer)return;
  const dialog=el('dialog','dd-cancel-dialog');dialog.setAttribute('aria-label','Confirm order cancellation');const title=el('h2','','Cancel this order?'),description=el('p','','Your reserved gadgets will be released. Would you like to continue?'),note=el('p','muted','Your 6-digit PIN is required to confirm cancellation.'),buttons=el('div','dd-dialog-actions'),yes=el('button','primary','Continue'),no=el('button','dd-keep-button','Keep my order'),error=el('p','error');error.setAttribute('role','alert');yes.type=no.type='button';buttons.append(yes,no);dialog.append(title,description,note,error,buttons);document.body.append(dialog);let busy=false;
  const close=()=>{dialog.close();dialog.remove();trigger.focus()};no.onclick=close;dialog.addEventListener('cancel',e=>{e.preventDefault();if(!busy)close()});
  yes.onclick=async()=>{if(busy)return;busy=true;yes.disabled=no.disabled=true;error.textContent='';try{
   const storage=await vault.prompt({purpose:"cancel"});if(!storage){busy=false;yes.disabled=no.disabled=false;return}
   const stored=JSON.parse(storage.getItem('doneDealOrderHistoryV1')||'[]'),privateOrder=stored.find(o=>o.id===order.id);if(!privateOrder?.phone)throw Error('The original order phone number is unavailable on this browser. Contact support to cancel this order.');
   const response=await fetch('/api/cancel-order',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({order_id:order.id,phone:privateOrder.phone})}),data=await response.json();if(!response.ok)throw Error(data.error||'Unable to cancel this order.');
   order.status='cancelled';privateOrder.status='cancelled';storage.setItem('doneDealOrderHistoryV1',JSON.stringify(stored));await vault.flush();dialog.close();dialog.remove();history.replaceState(null,'','#cancelled-orders');show(true);cancelled.focus();$('historyTitle').scrollIntoView({behavior:'smooth',block:'start'});
  }catch(e){error.textContent=e.message;busy=false;yes.disabled=no.disabled=false}};
  dialog.showModal();no.focus();
 }
 active.onclick=()=>{history.replaceState(null,'','#orders');show(false)};cancelled.onclick=()=>{history.replaceState(null,'','#cancelled-orders');show(true)};show(location.hash==='#cancelled-orders');
}
paintCustomer(null);
document.addEventListener('dd-vault-error',e=>{if(!customer)return;status.className='error';status.textContent='Private details could not be saved: '+e.detail});
})();
