async function startPrivateCheckout(vaultStorage){
const productCatalog={"Huawei-0":{"name":"Huawei Pura 80 Ultra","brand":"Huawei"},"Huawei-1":{"name":"Huawei Pura 80 Pro","brand":"Huawei"},"Huawei-2":{"name":"Huawei Mate X6","brand":"Huawei"},"Huawei-3":{"name":"Huawei Pura 70 Pro","brand":"Huawei"},"Huawei-4":{"name":"Huawei nova 13 Pro","brand":"Huawei"},"Samsung-0":{"name":"Samsung Galaxy S25 Ultra","brand":"Samsung"},"Samsung-1":{"name":"Samsung Galaxy S25+","brand":"Samsung"},"Samsung-2":{"name":"Samsung Galaxy S25","brand":"Samsung"},"Samsung-3":{"name":"Samsung Galaxy Z Fold7","brand":"Samsung"},"Samsung-4":{"name":"Samsung Galaxy Z Flip7","brand":"Samsung"},"OPPO-0":{"name":"OPPO Find X9 Pro","brand":"OPPO"},"OPPO-1":{"name":"OPPO Find X9","brand":"OPPO"},"OPPO-2":{"name":"OPPO Find X8 Pro","brand":"OPPO"},"OPPO-3":{"name":"OPPO Find N5","brand":"OPPO"},"OPPO-4":{"name":"OPPO Reno13 Pro","brand":"OPPO"},"vivo-0":{"name":"vivo X300 Pro","brand":"vivo"},"vivo-1":{"name":"vivo X300","brand":"vivo"},"vivo-2":{"name":"vivo X200 Pro","brand":"vivo"},"vivo-3":{"name":"vivo X200","brand":"vivo"},"vivo-4":{"name":"vivo V60","brand":"vivo"},"Xiaomi-0":{"name":"Xiaomi 17 Ultra","brand":"Xiaomi"},"Xiaomi-1":{"name":"Xiaomi 17 Pro Max","brand":"Xiaomi"},"Xiaomi-2":{"name":"Xiaomi 15 Ultra","brand":"Xiaomi"},"Xiaomi-3":{"name":"Xiaomi 15","brand":"Xiaomi"},"Xiaomi-4":{"name":"Xiaomi 14T Pro","brand":"Xiaomi"},"Apple-0":{"name":"Apple iPhone 17 Pro Max","brand":"Apple"},"Apple-1":{"name":"Apple iPhone 17 Pro","brand":"Apple"},"Apple-2":{"name":"Apple iPhone Air","brand":"Apple"},"Apple-3":{"name":"Apple iPhone 17","brand":"Apple"},"Apple-4":{"name":"Apple iPhone 16 Pro Max","brand":"Apple"},"Apple-5":{"name":"Apple iPhone 16 Pro","brand":"Apple"},"Apple-6":{"name":"Apple iPhone 16 Plus","brand":"Apple"},"Apple-7":{"name":"Apple iPhone 16","brand":"Apple"},"Apple-8":{"name":"Apple iPhone 16e","brand":"Apple"},"Apple-9":{"name":"Apple iPhone 15","brand":"Apple"}};
'use strict';
const $=id=>document.getElementById(id);
const money=n=>'₱'+(n/100).toLocaleString('en-PH',{minimumFractionDigits:2,maximumFractionDigits:2});
const savedKey='doneDealCheckoutDetailsV1',contactKeys=['name','phone','email'],addressKeys=['address','city','province','postal'];
let cart={},saved=null,quote=null,requestNumber=0,submitting=false,completed=false,catalogLoaded=false;
const catalog=new Map();
try{const value=JSON.parse(vaultStorage.getItem('doneDealCart')||'{}');if(value&&typeof value==='object'&&!Array.isArray(value))cart=value}catch{}
for(const [sku,q] of Object.entries(cart))if(!Number.isInteger(Number(q))||Number(q)<1||Number(q)>99)delete cart[sku];
let selected=new Set(Object.keys(cart));
function node(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!=null)el.textContent=text;return el}
function storeCart(){try{vaultStorage.setItem('doneDealCart',JSON.stringify(cart))}catch{}}
function items(){return Object.entries(cart).filter(([sku])=>selected.has(sku)).map(([sku,q])=>({sku,quantity:Number(q)}))}
function fulfillment(){return document.querySelector('input[name="fulfillment"]:checked').value}
function fields(keys){return Object.fromEntries(keys.map(k=>[k,$(k).value.trim()]))}
function validSaved(value){return value&&value.version===1&&value.contact&&contactKeys.every(k=>typeof value.contact[k]==='string'&&value.contact[k].length<=160)&&value.contact.name.trim()&&/^(09\d{9}|\+639\d{9})$/.test(value.contact.phone)&&/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value.contact.email)}
function addressValid(a){return a&&addressKeys.every(k=>typeof a[k]==='string'&&a[k].trim()&&a[k].length<=(k==='address'?400:100))&&/^\d{4}$/.test(a.postal)}
function summary(target,values,badge=false){target.replaceChildren();if(badge)target.append(node('span','badge','Default'));for(const text of values)target.append(node('p',null,text))}
function showContact(){summary($('contactSummary'),contactKeys.map(k=>$(k).value));$('contactSummary').hidden=false;$('contactFields').hidden=true;$('editContact').hidden=false}
function showAddress(){summary($('addressSummary'),[$('name').value,$('address').value,`${$('city').value}, ${$('province').value} ${$('postal').value}`,$('phone').value],true);$('addressSummary').hidden=false;$('addressFields').hidden=true;$('editAddress').hidden=false;$('differentAddress').hidden=false}
function editContact(){ $('checkoutSavedStatus').hidden=true; if($('useDefaultDetails'))$('useDefaultDetails').hidden=false; $('contactFields').hidden=false;$('contactSummary').hidden=true;$('editContact').hidden=true;$('name').focus() }
function editAddress(clear=false){$('addressFields').hidden=false;$('addressSummary').hidden=true;$('editAddress').hidden=true;$('differentAddress').hidden=true;if(clear)addressKeys.forEach(k=>$(k).value='');$('address').focus()}
let qrphAvailable=false;
fetch('/api/jdpay-status').then(r=>r.ok?r.json():null).then(data=>{qrphAvailable=data?.available===true;updateFulfillment()}).catch(()=>{});
function updateFulfillment(){const delivery=fulfillment()==='delivery';const option=$('qrphOption');option.hidden=option.disabled=delivery||!qrphAvailable;if(option.disabled&&$('paymentMethod').value==='qrph')$('paymentMethod').value='cod';$('deliverySection').hidden=!delivery;$('pickupNote').hidden=delivery;addressKeys.forEach(k=>{$(k).required=delivery;$(k).disabled=!delivery});$('feeLabel').textContent=delivery?'Delivery fee':'Pickup';$('feeValue').textContent=delivery?'To be confirmed':'To be arranged';$('shippingNote').textContent=delivery?'Shipping is not included. Our team will confirm the delivery fee before dispatch.':'Pickup time and location will be confirmed by our team.';$('paymentMethod').options[0].textContent=delivery?'Cash on delivery':'Pay at pickup'}
function restoreDetails(raw=vaultStorage.getItem(savedKey),unlocked=true){try{const value=JSON.parse(raw||'null');if(!validSaved(value))return false;saved=value;contactKeys.forEach(k=>$(k).value=value.contact[k]);if(addressValid(value.address)){addressKeys.forEach(k=>$(k).value=value.address[k]);showAddress()}if(['pickup','delivery'].includes(value.fulfillment))document.querySelector(`input[name="fulfillment"][value="${value.fulfillment}"]`).checked=true;$('paymentMethod').value='cod';$('remember').checked=unlocked;$('forget').hidden=!unlocked;showContact();return true}catch{return false}}
async function saveDetails(){
 if(!$('remember').checked)return;
 const address=fields(addressKeys);
 const value={version:1,contact:fields(contactKeys),address:addressValid(address)?address:(saved?.address||null),fulfillment:fulfillment(),payment:$('paymentMethod').value};
 await DDPrivateVault.saveCheckoutDetails(JSON.stringify(value));
}
async function forgetDetails(){
 try{
  await DDPrivateVault.forgetCheckoutDetails();
  saved=null;$('remember').checked=false;$('forget').hidden=true;
  $('checkoutSavedStatus').hidden=true;
  const apply=$('useDefaultDetails');if(apply)apply.hidden=true;
  $('saveStatus').textContent='Saved checkout details removed from this browser.';
 }catch(error){$('saveStatus').textContent=error.message}
}
let appliedVoucher=null,voucherPending=false,voucherVersion=0;
const voucherInput=$('ddVoucherPreview'),voucherButton=voucherInput.nextElementSibling,voucherNote=voucherButton.nextElementSibling;
const voucherPreview=['feature-vip-rewards-review.donedeal-51i.pages.dev','donedealgadgets.com','www.donedealgadgets.com'].includes(location.hostname);
let walletSelect=null;function clearVoucher(){if(walletSelect)walletSelect.value='';voucherVersion++;appliedVoucher=null;voucherPending=false;if(voucherPreview){voucherButton.disabled=false;voucherNote.textContent='Apply your voucher again after changing the cart or code.'}if(quote)$('total').textContent=$('mobileTotal').textContent=money(quote.total);updateSubmit()}
const cashback=document.createElement('div');cashback.className='dd-cashback-preview checkout-rewards';cashback.hidden=true;$('total').parentElement.after(cashback);
let checkoutStep=0;
function showCheckoutStep(step){
 checkoutStep=step;
 $('checkoutDetails').hidden=step!==0;
 $('checkout-review').hidden=step!==1;
 $('checkoutForm').hidden=step===2;
 $('success').hidden=step!==2;
 $('welcome').textContent=[
  'Enter your contact and fulfillment details.',
  'Review your gadgets, apply any voucher, and place your order request.',
  'Your order request is ready to track.'
 ][step];
 document.querySelectorAll('.checkout-progress .checkout-step').forEach((indicator,index)=>{
  if(index===step)indicator.setAttribute('aria-current','step');
  else indicator.removeAttribute('aria-current');
  indicator.classList.toggle('complete',index<step);
  indicator.firstElementChild.textContent=index<step?'✓':String(index+1);
 });
 const target=[$('checkout-contact').querySelector('h2'),$('reviewTitle'),$('success')][step];
 target.tabIndex=-1;
 target.focus({preventScroll:true});
 window.scrollTo({top:0,behavior:'instant'});
}

function validateDetails(){
 const keys=fulfillment()==='delivery'?[...contactKeys,...addressKeys]:contactKeys;
 const invalid=keys.find(key=>!$(key).checkValidity());
 if(!invalid)return true;
 if(checkoutStep!==0)showCheckoutStep(0);
 if(contactKeys.includes(invalid)&&$('contactFields').hidden)editContact();
 if(addressKeys.includes(invalid)&&$('addressFields').hidden)editAddress();
 $(invalid).reportValidity();
 return false;
}

$('backToDetails').addEventListener('click',()=>showCheckoutStep(0));
function updateSubmit(){$('pay').disabled=!quote||submitting||completed||voucherPending;cashback.dataset.cashbackCents=String(quote&&!voucherPending&&!completed?(appliedVoucher?.expected_total??quote.total):0);window.DDCashback?.paint(cashback); }
if(voucherPreview){
 voucherInput.disabled=false;voucherInput.placeholder='Enter VIP voucher code';voucherButton.disabled=false;voucherButton.textContent='Apply voucher';
 voucherNote.textContent='Voucher is reserved only when your order is saved.';
 voucherInput.addEventListener('input',clearVoucher);
 voucherButton.onclick=async()=>{
  if(!quote||submitting)return;
  clearVoucher();const version=++voucherVersion,code=voucherInput.value.trim();if(walletSelect)walletSelect.value=code;voucherPending=true;voucherButton.disabled=true;updateSubmit();
  try{const r=await fetch('/api/vip/voucher-quote',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code,items:items()})}),d=await r.json();
   if(version!==voucherVersion)return;
   if(!r.ok)throw Error(d.error||'Voucher unavailable');
   if(!quote||d.subtotal!==quote.total||!Number.isSafeInteger(d.discount)||d.discount<=0||d.total!==quote.total-d.discount||d.total<0)throw Error('Price changed. Refresh and try again.');
   appliedVoucher={voucher_code:code,expected_discount:d.discount,expected_total:d.total};
   $('total').textContent=$('mobileTotal').textContent=money(d.total);voucherNote.textContent='Voucher applied: −'+money(d.discount)+'. Discounted product subtotal: '+money(d.total);
  }catch(e){if(version===voucherVersion)voucherNote.textContent=e.message}
  finally{if(version===voucherVersion){voucherPending=false;voucherButton.disabled=false;updateSubmit()}}
 };
 fetch('/api/vip/vouchers',{cache:'no-store'}).then(async r=>{if(!r.ok)return;const d=await r.json();const select=document.createElement('select');select.setAttribute('aria-label','Choose available rewards voucher');select.style.cssText='width:100%;min-height:44px;margin:8px 0';select.append(new Option('No rewards voucher',''));for(const v of d.vouchers||[]){if(v.status==='available'&&typeof v.code==='string'&&Number.isSafeInteger(v.value))select.append(new Option(money(v.value)+' off · expires '+v.expires_at.slice(0,10),v.code))}walletSelect=select;voucherInput.before(select);voucherInput.hidden=true;voucherButton.hidden=true;select.onchange=()=>{voucherInput.value=select.value;if(!select.value){clearVoucher();voucherNote.textContent='No voucher applied.';return}if(!quote||submitting){clearVoucher();voucherNote.textContent='Wait for prices to finish checking, then select a voucher.';return}voucherButton.onclick()};voucherNote.textContent=select.options.length>1?'Choose an available rewards voucher.':'No available rewards vouchers.'}).catch(()=>{});
}
function renderCart(){const list=$('cartList');list.replaceChildren();const keys=Object.keys(cart);$('cartCountLabel').textContent=`${keys.length} gadget${keys.length===1?'':'s'}`;$('selectAll').checked=keys.length>0&&keys.every(k=>selected.has(k));$('selectAll').indeterminate=keys.some(k=>selected.has(k))&&!keys.every(k=>selected.has(k));if(!keys.length){list.append(node('p','muted','Your cart is empty. Add a gadget to get started.'));return}
for(const sku of keys){const [id,variant='']=sku.split('::'),p=catalog.get(sku),verified=quote?.items.find(i=>i.sku===sku);const name=p?.name||productCatalog[id]?.name||id;
const row=node('div','cart-product'+(selected.has(sku)?'':' is-unselected')),check=document.createElement('input');check.type='checkbox';check.checked=selected.has(sku);check.disabled=submitting;check.setAttribute('aria-label','Select '+name);check.onchange=()=>{check.checked?selected.add(sku):selected.delete(sku);refresh()};
const tile=node('div','phone-tile');const fallback=()=>tile.replaceChildren(node('span','phone-symbol','▯'));if(p?.image_key){const img=document.createElement('img');img.alt=name;img.decoding='async';img.onerror=fallback;img.src='/api/images/'+p.image_key;tile.append(img)}else fallback();
const info=node('div');info.append(node('div','cart-product-name',name),node('div','cart-product-variant',variant));const amount=verified?verified.subtotal:(p?Number(p.price_centavos)*Number(cart[sku]):null);info.append(node('div','cart-product-price',amount===null?'Checking price…':money(amount)));
const qty=node('div','qty-row'),minus=node('button',null,'−'),count=node('span',null,String(cart[sku])),plus=node('button',null,'+'),remove=node('button','remove-item','Remove');for(const b of [minus,plus,remove])b.type='button';minus.setAttribute('aria-label','Decrease '+name+' quantity');plus.setAttribute('aria-label','Increase '+name+' quantity');minus.disabled=submitting;remove.disabled=submitting;plus.disabled=submitting||!catalogLoaded||!p||Number(cart[sku])>=Math.min(Number(p.stock)||0,99);minus.onclick=()=>change(sku,-1);plus.onclick=()=>change(sku,1);remove.onclick=()=>{delete cart[sku];selected.delete(sku);storeCart();refresh()};qty.append(minus,count,plus,remove);info.append(qty);if(catalogLoaded&&(!p||Number(p.stock)<Number(cart[sku])))info.append(node('div','stock-note',p?'Quantity exceeds current stock.':'Currently unavailable.'));row.append(check,tile,info);list.append(row)}}
function change(sku,d){if(submitting)return;const next=Number(cart[sku])+d,p=catalog.get(sku);if(d>0&&(!p||next>Math.min(Number(p.stock)||0,99)))return;if(next<=0){delete cart[sku];selected.delete(sku)}else cart[sku]=next;storeCart();refresh()}
function requireVip(response){
 if(response.status!==401)return false;
 location.replace('/account?next='+encodeURIComponent(location.pathname+location.search));
 return true;
}
async function loadQuote(){const request=++requestNumber;quote=null;updateSubmit();$('total').textContent=$('mobileTotal').textContent='—';$('quoteStatus').className='muted';const chosen=items();if(!chosen.length){$('quoteStatus').textContent='Select at least one gadget to place an order.';return}$('quoteStatus').textContent='Checking prices and availability…';try{const r=await fetch('/api/quote',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({items:chosen})});if(requireVip(r))return;const d=await r.json();if(!r.ok)throw Error(d.error||'Unable to check prices and stock.');if(request!==requestNumber||completed)return;quote=d;$('total').textContent=$('mobileTotal').textContent=money(d.total);$('quoteStatus').textContent='Prices and availability checked.';renderCart();updateSubmit()}catch(e){if(request!==requestNumber)return;$('quoteStatus').textContent=e.message;$('quoteStatus').className='error';updateSubmit()}}
function refresh(){if(submitting||completed)return;clearVoucher();quote=null;renderCart();loadQuote()}
async function submitOrder(e){
e.preventDefault();
if(submitting||completed)return;
if(!validateDetails())return;
if(checkoutStep===0){showCheckoutStep(1);return}
if(!quote||voucherPending||!$('consent').reportValidity())return;
if(!['cod','qrph'].includes($('paymentMethod').value)){$('status').textContent='Online payments are coming soon. Please choose cash on delivery or pay at pickup.';return}
const writeReceipt=DDPrivateVault.orderReceiptWriter();
const submittedItems=items(),customer=fields([...contactKeys,...addressKeys]);if(fulfillment()==='pickup')addressKeys.forEach(k=>customer[k]='');submitting=true;updateSubmit();$('checkoutForm').setAttribute('aria-busy','true');$('status').className='muted';$('status').textContent='Submitting your order request…';$('pay').textContent='Submitting…';const controls=[...$('checkoutForm').querySelectorAll('input,select,textarea,button')],disabled=controls.map(el=>el.disabled);controls.forEach(el=>el.disabled=true);
try{const r=await fetch('/api/create-checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({items:submittedItems,customer,fulfillment:fulfillment(),payment_method:$('paymentMethod').value,...(appliedVoucher||{})})});if(requireVip(r))return;const d=await r.json();if(!r.ok)throw Error(d.error||'Your order could not be saved.');recordOrder(d,customer,writeReceipt);try{await saveDetails()}catch{ $('copyStatus').textContent='Order submitted. Your checkout details could not be saved for next time.'; }for(const item of submittedItems)delete cart[item.sku];storeCart();completed=true;if(d.payment_status_url){location.assign(d.payment_status_url);return}renderConfirmation(d,customer);$('trackOrder').href='track-order.html?order='+encodeURIComponent(d.order_id||'');showCheckoutStep(2)}catch(e){$('status').textContent=e.message;$('status').className='error'}finally{submitting=false;controls.forEach((el,i)=>el.disabled=disabled[i]);$('checkoutForm').removeAttribute('aria-busy');$('pay').textContent='Place order request';if(!completed){updateFulfillment();refresh()}updateSubmit()}}
$('checkoutForm').addEventListener('submit',submitOrder);
// Reveal collapsed details before native validation focuses an invalid field.
$('checkoutForm').addEventListener('invalid',e=>{if(contactKeys.includes(e.target.id)){$('contactFields').hidden=false;$('contactSummary').hidden=true;$('editContact').hidden=true}if(addressKeys.includes(e.target.id)){$('addressFields').hidden=false;$('addressSummary').hidden=true;$('editAddress').hidden=true}},true);
$('selectAll').onchange=e=>{selected=e.target.checked?new Set(Object.keys(cart)):new Set();refresh()};
document.querySelectorAll('input[name="fulfillment"]').forEach(el=>el.onchange=updateFulfillment);
$('editContact').onclick=editContact;$('editAddress').onclick=()=>editAddress();$('differentAddress').onclick=()=>editAddress(true);$('forget').onclick=forgetDetails;
$('remember').onchange=()=>{if(!$('remember').checked&&saved)forgetDetails()};
function applyTheme(theme){document.documentElement.dataset.theme=theme;document.documentElement.dataset.ddStoreTheme=theme;$('theme').textContent=theme==='light'?'Dark mode':'Light mode'}
try{applyTheme(vaultStorage.getItem('dd_store_theme_v1')==='light'?'light':'dark')}catch{applyTheme('dark')}
$('theme').onclick=()=>{const theme=document.documentElement.dataset.theme==='light'?'dark':'light';applyTheme(theme);try{vaultStorage.setItem('dd_store_theme_v1',theme)}catch{}};
// Saved details are only decrypted after an explicit customer choice.
if(window.DDPrivateVault.hasCheckoutDetails()){
 const useSaved=document.createElement('button');useSaved.type='button';useSaved.className='secondary-action';useSaved.id='useDefaultDetails';useSaved.textContent='Use my default information';
 $('checkoutSavedDetails').hidden=false;
 $('checkoutSavedDetails').append(useSaved);
 useSaved.onclick=async()=>{
  useSaved.disabled=true;
  try{
   const details=await DDPrivateVault.checkoutDetails();
   if(restoreDetails(details,false)){
    updateFulfillment();refresh();useSaved.hidden=true;
    $('checkoutSavedStatus').hidden=false;
    $('forget').hidden=false;
   }else{
    $('saveStatus').textContent='No checkout details are available yet. Enter them once and choose Save my details.';
   }
  }catch(error){$('saveStatus').textContent='Could not use saved details. You can enter them and continue without a PIN.'}
  finally{useSaved.disabled=false}
 };
}
async function loadCatalog(){try{const r=await fetch('/api/catalog',{cache:'no-store'});if(!r.ok)throw Error('Catalog unavailable');const d=await r.json();for(const p of d.products||[])catalog.set(p.sku,p);catalogLoaded=true;if(!submitting&&!completed)renderCart()}catch{ /* Quote and order APIs remain authoritative if the photo catalog fails. */ }}
const paidOrder=new URLSearchParams(location.search).get('paid_order');
if(paidOrder&&/^DD-[a-f0-9-]{36}$/.test(paidOrder)){
 const statusUrl='/payment-status.html?gateway=jdpay&order='+encodeURIComponent(paidOrder)+'&view=status';
 try{
  const response=await fetch('/api/jdpay-status?order='+encodeURIComponent(paidOrder),{cache:'no-store'});
  if(!response.ok)throw Error('Order unavailable');
  const data=await response.json();
  if(data.status!=='paid'||!data.receipt)throw Error('Receipt unavailable');
  const receipt=data.receipt;
  completed=true;
  quote={items:receipt.items,total:receipt.items.reduce((sum,item)=>sum+item.subtotal,0)};
  await loadCatalog();
  renderConfirmation({order_id:paidOrder,total:receipt.total_centavos,discount:Math.max(0,quote.total-receipt.total_centavos),paid:true,paid_at:receipt.paid_at},receipt.customer);
  $('trackOrder').href='track-order.html?order='+encodeURIComponent(paidOrder);
  showCheckoutStep(2);
 }catch{location.replace(statusUrl)}
 return;
}
updateFulfillment();refresh();
loadCatalog();

// Record only successful orders created on this browser. No sample history.
function recordOrder(result,customer,writeReceipt){
 if(!result.order_id)return;
 try{
  const key='doneDealOrderHistoryV1';
  let history=JSON.parse(vaultStorage.getItem(key)||'[]');
  if(!Array.isArray(history))history=[];
  const entry={id:result.order_id,created_at:new Date().toISOString(),phone:customer.phone,fulfillment:fulfillment(),total:result.total??quote.total,items:quote.items.map(item=>({name:item.name,variant:item.variant,quantity:item.quantity,subtotal:item.subtotal,image_key:catalog.get(item.sku)?.image_key||''}))};
  writeReceipt(entry);
  vaultStorage.setItem(key,JSON.stringify([entry,...history.filter(o=>o&&o.id!==entry.id)].slice(0,50)));
 }catch{}
}

function receiptMarkup(result,customer,items,logoUrl){
 const escape=value=>String(value??'').replace(/[&<>"']/g,character=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
 const paidAt=new Date(String(result.paid_at).replace(' ','T')+'Z');
 const stamp=Number.isNaN(paidAt.valueOf())?'':new Intl.DateTimeFormat('en-PH',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Manila'}).format(paidAt);
 const rows=items.map(item=>{
  const specs=[...new Set([item.variant,item.color,item.storage].filter(Boolean))].join(' · ');
  return `<tr><td><strong>${escape(item.name)}</strong>${specs?`<br><small>${escape(specs)}</small>`:''}</td><td>${escape(item.quantity)}</td><td>${escape(money(item.subtotal))}</td></tr>`;
 }).join('');
 const subtotal=items.reduce((sum,item)=>sum+item.subtotal,0);
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>DoneDeal payment receipt</title><style>
 @page{size:auto;margin:12mm}
 *{box-sizing:border-box}
 body{margin:0;color:#241b24;font:9pt/1.3 system-ui,sans-serif;overflow-wrap:anywhere}
 header{display:flex;align-items:center;justify-content:space-between;gap:12pt;border-bottom:2pt solid #852651;padding-bottom:8pt}
 .brand{display:flex;align-items:center;gap:8pt}
 .brand img{width:30pt;height:30pt;object-fit:contain}
 .brand strong{display:block;font-size:15pt;letter-spacing:.035em}
 small{font-size:8pt;color:#635361}
 h1{font-size:17pt;margin:0;text-align:right}
 h2{font-size:10pt;margin:0 0 3pt}
 .meta{display:grid;grid-template-columns:1.5fr 1fr 1fr;gap:8pt;padding:8pt 0;border-bottom:1px solid #cfbeca}
 .meta strong{display:block}
 table{width:100%;border-collapse:collapse;margin:8pt 0 0;table-layout:fixed}
 thead{display:table-header-group}
 tr{break-inside:avoid}
 th,td{padding:3pt 4pt;border-bottom:1px solid #ddd2da;text-align:left;vertical-align:top}
 th:nth-child(2),td:nth-child(2){width:9%;text-align:center}
 th:last-child,td:last-child{width:23%;text-align:right}
 .total{max-width:220pt;margin:7pt 0 0 auto;break-inside:avoid}
 .total div{display:flex;justify-content:space-between;gap:6pt;padding:2pt 0}
 .total div:last-child{margin-top:3pt;padding-top:5pt;border-top:1px solid #852651;color:#852651;font-size:12pt;font-weight:700}
 .details{display:grid;grid-template-columns:1.2fr 1fr;gap:12pt;margin-top:10pt;padding-top:7pt;border-top:1px solid #cfbeca;break-inside:avoid}
 .details p{margin:2pt 0}
 </style></head><body>
 <header><div class="brand"><img src="${escape(logoUrl)}" alt=""><div><strong>DONEDEAL</strong><small>Gadgets &amp; Supplies</small></div></div><h1>Payment receipt</h1></header>
 <div class="meta"><div><small>Order reference</small><strong>${escape(result.order_id)}</strong></div><div><small>Payment method</small><strong>QR Ph · Paid</strong></div><div><small>Payment date (PHT)</small><strong>${escape(stamp||'—')}</strong></div></div>
 <table><thead><tr><th scope="col">Gadget</th><th scope="col">Qty</th><th scope="col">Amount</th></tr></thead><tbody>${rows}</tbody></table>
 <div class="total"><div><span>Subtotal</span><span>${escape(money(subtotal))}</span></div>${result.discount>0?`<div><span>Discount</span><span>−${escape(money(result.discount))}</span></div>`:''}<div><span>Total paid</span><span>${escape(money(result.total))}</span></div></div>
 <div class="details"><section><h2>Customer</h2><p>${escape(customer.name)}</p><p>${escape(customer.email)}</p><p>${escape(customer.phone)}</p></section><section><h2>Store pickup</h2><p>DoneDeal will confirm your pickup time and location.</p></section></div>
 </body></html>`;
}
function printPaidReceipt(result,customer,items){
 const previous=document.getElementById('paidReceiptPrintFrame');
 if(previous)return;
 const frame=document.createElement('iframe');
 frame.id='paidReceiptPrintFrame';
 frame.title='DoneDeal receipt print document';
 frame.setAttribute('aria-hidden','true');
 frame.tabIndex=-1;
 frame.style.cssText='position:fixed;left:0;bottom:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none';
 frame.onload=()=>{
  const printer=frame.contentWindow;
  if(!printer){frame.remove();return}
  printer.addEventListener('afterprint',()=>frame.remove(),{once:true});
  try{printer.print()}catch{frame.remove()}
 };
 frame.srcdoc=receiptMarkup(result,customer,items,new URL('/mark-light-compact.webp',location.origin).href);
 document.body.append(frame);
}

function renderConfirmation(result,customer){
 const delivery=!result.paid&&fulfillment()==='delivery';
 document.querySelector('.intro').hidden=true;
 $('orderReference').textContent=result.order_id||'Pending';
 $('confirmedItems').replaceChildren();
 for(const item of quote.items){
  const row=node('div','confirmed-item'),tile=node('div','phone-tile'),p=catalog.get(item.sku);
  if(p?.image_key){const img=document.createElement('img');img.src='/api/images/'+p.image_key;img.alt=item.name;img.onerror=()=>tile.replaceChildren(node('span','phone-symbol','▯'));tile.append(img)}else tile.append(node('span','phone-symbol','▯'));
  const info=node('div');info.append(node('strong',null,item.name),node('p','muted',`${item.variant} · Qty: ${item.quantity}`),node('strong','confirmed-price',money(item.subtotal)));row.append(tile,info);$('confirmedItems').append(row);
 }
 $('confirmedSubtotal').textContent=money(result.total??quote.total);if(result.discount>0){const line=node('p','muted','VIP voucher savings: −'+money(result.discount));$('confirmedSubtotal').closest('.summary-line').before(line);$('confirmedSubtotal').previousElementSibling.textContent='Discounted products';}
 $('confirmedFeeLabel').textContent=delivery?'Delivery fee':'Pickup';
 $('confirmedFee').textContent=delivery?'To be confirmed':'To be arranged';
 $('confirmedShipping').textContent=delivery?'Product subtotal excludes shipping. We’ll confirm the delivery fee and final amount before dispatch.':'Our team will confirm your pickup time and location.';
 $('confirmedPayment').textContent=delivery?'Cash on delivery':'Pay at pickup';
 $('nextPaymentTitle').textContent=delivery?'Pay when your order arrives':'Pay when you collect your order';
 $('nextFulfillmentTitle').textContent=delivery?'Delivery details are arranged':'Your pickup is arranged';
 $('nextFulfillmentText').textContent=delivery?'We confirm the delivery fee, final amount, and dispatch schedule.':'We confirm the pickup location and tell you when your gadgets are ready.';
 $('confirmedContact').replaceChildren();for(const value of [customer.name,customer.phone,customer.email])$('confirmedContact').append(node('p',null,value));
 $('confirmedAddressTitle').textContent=delivery?'Delivery address':'Store pickup';$('confirmedAddress').replaceChildren();
 for(const value of delivery?[customer.address,`${customer.city}, ${customer.province} ${customer.postal}`]:['Pickup time and location to be confirmed.'])$('confirmedAddress').append(node('p',null,value));
 if(result.paid){
  const printReceipt=$('printReceipt');
  printReceipt.hidden=false;
  printReceipt.onclick=()=>printPaidReceipt(result,customer,quote.items);
  $('confirmationTitle').firstChild.textContent='Order Confirmed';
  $('confirmationLead').textContent='Your payment went through. We’ll contact you when your gadgets are ready for pickup.';
  document.querySelector('.order-badge').textContent='Paid with QR Ph';
  document.querySelector('.receipt-label').textContent='PAID ORDER';
  $('confirmedSubtotal').previousElementSibling.textContent='Total paid';
  $('confirmedPayment').textContent='QR Ph';
  const paidAt=new Date(String(result.paid_at).replace(' ','T')+'Z');
  $('confirmedPayment').nextElementSibling.textContent=Number.isNaN(paidAt.valueOf())?'Payment received':
   new Intl.DateTimeFormat('en-PH',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Manila'}).format(paidAt);
  $('nextPaymentTitle').textContent='Payment received';
  $('nextPaymentTitle').nextElementSibling.textContent='Your payment was confirmed through QR Ph.';
 }
 $('copyOrder').onclick=async()=>{try{await navigator.clipboard.writeText(result.order_id||'');$('copyStatus').textContent='Order reference copied.'}catch{$('copyStatus').textContent='Select and copy the order reference shown above.'}};
}

}

(async function(){
 const vault=window.DDPrivateVault;

 await vault.init();
 await startPrivateCheckout(vault.storage);
})();
