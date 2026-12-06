/* Browser-local privacy vault. PIN is never stored. No remote account is created. */
(function(){
'use strict';
try{const theme=localStorage.getItem('dd_store_theme_v1')==='light'?'light':'dark';document.documentElement.dataset.ddStoreTheme=theme;document.documentElement.dataset.theme=theme}catch{}
const LEGACY_KEY='ddPrivateVaultV1', LEGACY_PUBLIC='ddPrivateSummaryV1';
const PRIVATE=['doneDealCheckoutDetailsV1','doneDealOrderHistoryV1'];
const SESSION_CHANGE='dd-member-session-change';
const accountPage=/\/account(?:\.html)?\/?$/.test(location.pathname);
const enc=new TextEncoder(),dec=new TextDecoder();
let scope=null,customerEmail='',epoch=0,key=null,data={},pending=Promise.resolve(),active=false,timer;
let cancelPrompt=null;
const scoped=name=>name+':'+scope;
const recordKey=()=>scoped(LEGACY_KEY);
const publicKey=()=>scoped(LEGACY_PUBLIC);

function selectCustomer(customer,allowGuest=false){
 const id=customer?.id;
 const next=typeof id==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(id)?'member:'+id:allowGuest?'guest':null;
 if(next===scope)return;
 epoch++;
 cancelPrompt?.(null);
 if(emailResetDialog){emailResetDialog.close();emailResetDialog.remove();emailResetDialog=null;}
 clearTimeout(timer);
 active=false;key=null;data={};pending=Promise.resolve();recoveredBuffer=null;
 scope=next;
 customerEmail=next?.startsWith('member:')&&typeof customer?.email==='string'?customer.email.trim().toLowerCase():'';
}
async function verifiedCustomer(){
 const response=await fetch('/api/vip/session',{cache:'no-store',credentials:'same-origin'});
 if(!response.ok)throw Error('Could not verify your session. Please try again.');
 const session=await response.json();
 return session.authenticated===true?session.customer:null;
}
async function init(){
 try{selectCustomer(await verifiedCustomer(),!accountPage);}
 catch{selectCustomer(null);}
}
async function verifyScope(){
 if(!scope)throw Error('Sign in to use your saved private details.');
 const previous=epoch;
 const customer=await verifiedCustomer();
 if(previous!==epoch)throw Error('Your account changed. Please try again.');
 const expected=customer?.id?'member:'+customer.id:'guest';
 if(expected!==scope){
  selectCustomer(null);
  location.reload();
  throw Error('Your account changed. Sign in again.');
 }
}
function assertScope(revision){
 if(revision!==epoch||!scope)throw Error('Your account changed. Please try again.');
}
const b64=bytes=>{const a=new Uint8Array(bytes);let out='';for(let i=0;i<a.length;i+=8192)out+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(out)};
const un64=value=>Uint8Array.from(atob(value),c=>c.charCodeAt(0));
const read=()=>scope?JSON.parse(localStorage.getItem(recordKey())||'null'):null;
const has=()=>!!scope&&!!localStorage.getItem(recordKey());
function legacy(){
 if(!customerEmail)return {};
 const result={};
 for(const name of PRIVATE){const raw=localStorage.getItem(name);if(raw!==null)result[name]=raw}
 return checkoutEmail(result)===customerEmail?result:{};
}
function checkoutEmail(records){
 try{return String(JSON.parse(records[PRIVATE[0]]||'{}').contact?.email||'').trim().toLowerCase()}
 catch{return ''}
}
function mayImport(){
 if(!customerEmail||has())return false;
 try{
  const summary=JSON.parse(localStorage.getItem(LEGACY_PUBLIC)||'null');
  const [local,domain]=customerEmail.split('@');
  return !!local&&!!domain&&typeof summary?.email==='string'&&
   summary.email.toLowerCase()===local[0]+'•••@'+domain&&!!localStorage.getItem(LEGACY_KEY);
 }catch{return false}
}
async function derive(pin,salt){const material=await crypto.subtle.importKey('raw',enc.encode(pin),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:600000},material,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
function publicSummary(records=data){let c={},orders=[];try{c=JSON.parse(records[PRIVATE[0]]||'{}').contact||{}}catch{}try{orders=JSON.parse(records[PRIVATE[1]]||'[]')}catch{}return {name:typeof c.name==='string'?c.name:'',email:typeof c.email==='string'&&c.email.includes('@')?c.email[0]+'•••@'+c.email.split('@')[1]:'',orders:Array.isArray(orders)?orders.slice(0,50).map(o=>({id:o.id,status:o.status,created_at:o.created_at,total:o.total,items:Array.isArray(o.items)?o.items.map(i=>({name:i.name,variant:i.variant,quantity:i.quantity,subtotal:i.subtotal,image_key:i.image_key})):[]})):[]}}
async function saveRecord(next,salt,records,revision){
 assertScope(revision);
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv},next,enc.encode(JSON.stringify(records)));
 assertScope(revision);
 // Preserve the existing encrypted record until the new one is complete.
 localStorage.setItem(recordKey(),JSON.stringify({v:1,salt,iv:b64(iv),ciphertext:b64(ciphertext),failed:0,until:0}));
 localStorage.setItem(publicKey(),JSON.stringify(publicSummary(records)));
}
async function write(revision){
 if(!active||revision!==epoch||!key)return;
 const record=read();
 if(!record)throw Error('Private storage was removed. Unlock again.');
 await saveRecord(key,record.salt,{...data},revision);
 await syncRecovery();
}
function enqueue(){
 const revision=epoch;
 pending=pending.then(()=>write(revision)).catch(e=>{
  if(revision===epoch)document.dispatchEvent(new CustomEvent('dd-vault-error',{detail:e.message}));
  throw e;
 });
 pending.catch(()=>{});
 return pending;
}
const storage={
 getItem(name){return PRIVATE.includes(name)?(active?(data[name]??null):null):localStorage.getItem(name)},
 setItem(name,value){if(!PRIVATE.includes(name))return localStorage.setItem(name,value);if(!active)return;data[name]=String(value);enqueue()},
 removeItem(name){if(!PRIVATE.includes(name))return localStorage.removeItem(name);if(!active)return;delete data[name];enqueue()}
};
async function setup(pin){
 const revision=epoch;
 assertScope(revision);
 if(!/^\d{6}$/.test(pin))throw Error('Use exactly six digits.');
 if(has())throw Error('A PIN already exists. Unlock instead.');
 if(!crypto?.subtle)throw Error('Private storage needs a secure HTTPS connection.');
 const salt=crypto.getRandomValues(new Uint8Array(16));
 const next=await derive(pin,salt);
 assertScope(revision);
 if(has())throw Error('A PIN already exists. Unlock instead.');
 const records=legacy();
 await saveRecord(next,b64(salt),records,revision);
 assertScope(revision);
 if(Object.keys(records).length)for(const name of PRIVATE)localStorage.removeItem(name);
 data=records;key=next;active=true;watch();
 document.dispatchEvent(new Event('dd-pin-saved'));
 await syncRecovery();
 assertScope(revision);
 return storage;
}
async function unlockRecord(pin,storedKey,revision){
 assertScope(revision);
 const record=JSON.parse(localStorage.getItem(storedKey)||'null');
 if(!record||record.v!==1)throw Error('Saved private storage is unavailable.');
 if(Date.now()<Number(record.until||0))throw Error('Too many attempts. Try again in '+Math.ceil((record.until-Date.now())/1000)+' seconds.');
 let next,records;
 try{
  next=await derive(pin,un64(record.salt));
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(record.iv)},next,un64(record.ciphertext));
  records=JSON.parse(dec.decode(plain));
  if(!records||typeof records!=='object'||Array.isArray(records))throw Error();
 }catch{
  assertScope(revision);
  record.failed=Number(record.failed||0)+1;
  record.until=record.failed>=5?Date.now()+300000:0;
  localStorage.setItem(storedKey,JSON.stringify(record));
  throw Error(record.failed>=5?'Too many attempts. Try again in five minutes.':'Incorrect PIN. Please try again.');
 }
 assertScope(revision);
 return {record,next,records};
}
async function unlock(pin,importing=false){
 const revision=epoch;
 const storedKey=importing?LEGACY_KEY:recordKey();
 const {record,next,records}=await unlockRecord(pin,storedKey,revision);
 assertScope(revision);
 if(importing){
  if(checkoutEmail(records)!==customerEmail)throw Error('This saved PIN belongs to different checkout details.');
  if(has())throw Error('A PIN already exists. Unlock instead.');
  await saveRecord(next,record.salt,records,revision);
  assertScope(revision);
  const recovery=localStorage.getItem(RECOVERY_DEVICE);
  if(recovery&&!localStorage.getItem(scoped(RECOVERY_DEVICE)))localStorage.setItem(scoped(RECOVERY_DEVICE),recovery);
  localStorage.removeItem(LEGACY_KEY);
  localStorage.removeItem(LEGACY_PUBLIC);
  localStorage.removeItem(RECOVERY_DEVICE);
 }else{
  record.failed=0;record.until=0;
  localStorage.setItem(storedKey,JSON.stringify(record));
 }
 data=records;key=next;active=true;watch();
 await syncRecovery();
 assertScope(revision);
 return storage;
}
async function lock(){
 if(!active)return;
 const revision=epoch;
 document.documentElement.style.visibility='hidden';
 try{await pending}finally{
  if(revision===epoch){active=false;key=null;data={};location.reload()}
  else document.documentElement.style.visibility='';
 }
}
function watch(){clearTimeout(timer);timer=setTimeout(lock,180000)}
for(const event of ['pointerdown','keydown','touchstart'])document.addEventListener(event,()=>{if(active)watch()},{passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&active)lock()});
window.addEventListener('pagehide',()=>{epoch++;key=null;data={};active=false;cancelPrompt?.(null)});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
window.addEventListener('storage',e=>{
 if(e.key===SESSION_CHANGE){selectCustomer(null);location.reload();}
 else if(scope&&e.key===recordKey()&&active)lock();
});
function summary(){
 try{return has()?JSON.parse(localStorage.getItem(publicKey())||'{}'):{}}
 catch{return {}}
}
async function promptPIN({allowSkip=false,purpose="details",recoveryRecords=null,importing=false}={}){
 await verifyScope();
 if(cancelPrompt)return null;
 const revision=epoch;
 return new Promise(resolve=>{
 if(importing&&!mayImport()){resolve(null);return}
 const creating=!!recoveryRecords||(!has()&&!importing),dialog=document.createElement('dialog');dialog.className='dd-pin-dialog dd-pin-ios';dialog.setAttribute('aria-labelledby','dd-pin-title');dialog.setAttribute('aria-describedby','dd-pin-description');
 dialog.innerHTML='<form><div class="dd-pin-lock" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="12" rx="3"/><path d="M8 10V6a4 4 0 0 1 8 0v4"/></svg></div><p class="dd-pin-eyebrow">PRIVATE ACCESS</p><h2 id="dd-pin-title">'+(creating?'Create your PIN':purpose==='cancel'?'Confirm cancellation':'Welcome back')+'</h2><p id="dd-pin-description" class="dd-pin-description">'+(creating?'Choose a 6-digit PIN for your saved details.':purpose==='cancel'?'Enter your 6-digit PIN to cancel this order.':'Enter your 6-digit PIN to view your details.')+'</p><div class="dd-pin-dots" role="group" aria-label="6-digit PIN"><span></span><span></span><span></span><span></span><span></span><span></span></div><span class="dd-pin-count" role="status" aria-live="polite">0 of 6 digits entered</span><div class="dd-pin-keypad" role="group" aria-label="PIN number pad"></div><p class="dd-pin-error" role="alert"></p><button class="dd-pin-primary" type="submit" disabled>'+(creating?'Continue':purpose==='cancel'?'Confirm cancellation':'Unlock details')+'</button><button class="dd-pin-secondary" type="button">'+(allowSkip?'Continue without saved details':'Cancel')+'</button>'+(!creating?'<button class="dd-pin-forgot" type="button">Forgot PIN?</button>':'<p class="dd-pin-note">This PIN works on this browser and device. Keep it safe.</p>')+'</form>';
 document.body.append(dialog);
 const form=dialog.querySelector('form'),error=dialog.querySelector('[role=alert]'),pad=dialog.querySelector('.dd-pin-keypad'),submit=dialog.querySelector('[type=submit]'),dots=[...dialog.querySelectorAll('.dd-pin-dots span')];
 let busy=false,value='',first='',confirming=false;
 const paint=()=>{dots.forEach((dot,i)=>{dot.classList.toggle('filled',i<value.length);dot.textContent=i<value.length?'•':''});dialog.querySelector('.dd-pin-count').textContent=value.length+' of 6 digits entered';submit.disabled=busy||value.length!==6};
 let finished=false;
 const finish=result=>{if(finished)return;finished=true;cancelPrompt=null;value=first='';dialog.close();dialog.remove();resolve(result)};
 cancelPrompt=finish;
 function enter(digit){if(busy||value.length>=6)return;value+=digit;error.textContent='';paint();if(value.length===6)form.requestSubmit()}
 function backspace(){if(busy)return;value=value.slice(0,-1);paint()}
 for(const digit of ['1','2','3','4','5','6','7','8','9','blank','0','back']){
  if(digit==='blank'){const spacer=document.createElement('span');spacer.setAttribute('aria-hidden','true');pad.append(spacer);continue}
  const button=document.createElement('button');button.type='button';button.className='dd-pin-key';button.setAttribute('aria-label',digit==='back'?'Delete last digit':digit);
  if(digit==='back')button.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4h12v16H9L2 12zM12 9l6 6m0-6-6 6"/></svg>';else{const numeral=document.createElement('span');numeral.className='dd-ios-numeral';numeral.textContent=digit;const letters=document.createElement('small');letters.setAttribute('aria-hidden','true');letters.textContent=({2:'ABC',3:'DEF',4:'GHI',5:'JKL',6:'MNO',7:'PQRS',8:'TUV',9:'WXYZ'})[digit]||' ';button.append(numeral,letters);}
  button.onclick=()=>digit==='back'?backspace():enter(digit);pad.append(button);
 }
 dialog.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(/^[0-9]$/.test(e.key)){e.preventDefault();enter(e.key)}else if(e.key==='Backspace'){e.preventDefault();backspace()}});
 dialog.addEventListener('cancel',e=>{e.preventDefault();if(!busy)finish(null)});
 dialog.querySelector('.dd-pin-secondary').onclick=()=>{if(!busy)finish(null)};
 const forgot=dialog.querySelector('.dd-pin-forgot');
 if(forgot&&importing)forgot.hidden=true;
 if(forgot&&!importing)forgot.onclick=()=>{
  if(busy)return;
  finish(null);
  openEmailReset();
 };
 form.onsubmit=async e=>{
  e.preventDefault();if(busy||value.length!==6)return;
  if(creating&&!confirming){first=value;value='';confirming=true;dialog.querySelector('h2').textContent='Confirm your PIN';dialog.querySelector('.dd-pin-description').textContent='Enter the same 6 digits again.';submit.textContent='Save PIN & unlock';paint();pad.querySelector('button').focus();return}
  if(creating&&first!==value){value=first='';confirming=false;dialog.querySelector('h2').textContent='Create your PIN';dialog.querySelector('.dd-pin-description').textContent='Choose a 6-digit PIN for your saved details.';submit.textContent='Continue';error.textContent='PINs did not match. Choose your PIN again.';paint();return}
  busy=true;dialog.classList.add('dd-pin-verifying');dialog.querySelector('.dd-pin-count').textContent='Verifying PIN';const buttons=[...dialog.querySelectorAll('button')];buttons.forEach(button=>button.disabled=true);error.textContent='';
  try{
   await verifyScope();
   assertScope(revision);
   const result=recoveryRecords?await installRecovered(value,recoveryRecords):creating?await setup(value):await unlock(value,importing);
   finish(result);
  }catch(e){if(!finished){error.textContent=e.message;value='';pad.querySelector('button').focus()}}
  finally{if(!finished){busy=false;dialog.classList.remove('dd-pin-verifying');buttons.forEach(button=>button.disabled=false);paint()}}
 };
 dialog.showModal();pad.querySelector('button').focus();
});
}
const RECOVERY_DEVICE='ddPinRecoveryDeviceV1';let recoveredBuffer=null;
function device(create=false,kind=RECOVERY_DEVICE){if(!scope)return null;try{const found=JSON.parse(localStorage.getItem(scoped(kind))||'null');if(found?.id&&/^[a-f0-9]{64}$/.test(found.secret))return found;if(!create)return null;const entry={id:crypto.randomUUID(),secret:Array.from(crypto.getRandomValues(new Uint8Array(32)),v=>v.toString(16).padStart(2,'0')).join('')};localStorage.setItem(scoped(kind),JSON.stringify(entry));return entry}catch{return null}}
function readLegacyRecovery(){
 try{
  const stored=JSON.parse(localStorage.getItem(RECOVERY_DEVICE)||'null');
  return stored?.id&&/^[a-f0-9]{64}$/.test(stored.secret)?stored:null;
 }catch{return null}
}
async function recoverLegacyProfile(){
 if(!mayImport())return null;
 const legacyProfile=readLegacyRecovery();
 if(!legacyProfile)return null;
 const revision=epoch;
 try{
  await recoveryAPI('claim_legacy',{},legacyProfile);
  assertScope(revision);
  localStorage.setItem(scoped(RECOVERY_DEVICE),JSON.stringify(legacyProfile));
  return legacyProfile;
 }catch{return null}
}
async function recoveryAPI(action,extra={},credential){
 let d=credential||device(action==='backup');
 if(!d&&['request','status','redeem','email_request','email_verify','checkout_details'].includes(action))d=await recoverLegacyProfile();if(!d)throw Error('No recovery backup is registered on this browser. Contact support.');const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);let response;try{response=await fetch('/api/pin-recovery/customer',{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+d.secret},body:JSON.stringify({action,profile_id:d.id,...extra}),cache:'no-store',signal:controller.signal})}finally{clearTimeout(timeout)}let body;try{body=await response.json()}catch{throw Error('PIN recovery is unavailable. Please contact support.')}if(!response.ok){const error=Error(body.error||'PIN recovery failed.');error.status=response.status;throw error}return body}
async function syncRecovery(){
 if(!active)return;
 const revision=epoch;
 try{
  await recoveryAPI('backup',{records:{...data},member_scope:scope?.startsWith('member:')===true,guest_scope:scope==='guest'});
  if(revision===epoch)localStorage.setItem(scoped('ddPinRecoveryBackedUp'),'1');
 }catch(e){
  if(revision===epoch)document.dispatchEvent(new CustomEvent('dd-vault-error',{detail:'Your PIN is saved on this device, but staff-assisted recovery backup could not be updated. '+e.message}));
 }
}
async function installRecovered(pin,records){
 const revision=epoch;
 if(!/^\d{6}$/.test(pin))throw Error('Use exactly six digits.');
 const salt=crypto.getRandomValues(new Uint8Array(16)),next=await derive(pin,salt);
 await saveRecord(next,b64(salt),records,revision);
 assertScope(revision);
 data=records;key=next;active=true;watch();
 await syncRecovery();
 assertScope(revision);
 return storage;
}
async function recover(requestId,code){
 await verifyScope();
 const revision=epoch;
 if(!recoveredBuffer){
  const result=await recoveryAPI('redeem',{request_id:requestId,code});
  assertScope(revision);
  recoveredBuffer=result.records;
 }
 const result=await promptPIN({recoveryRecords:recoveredBuffer});
 if(result)recoveredBuffer=null;
 return !!result;
}
const CHECKOUT_DEVICE='ddCheckoutDefaultsV1';
function hasCheckoutDetails(){return !!device(false,CHECKOUT_DEVICE)||has()||mayImport()}
async function checkoutDetails(){
 await verifyScope();
 const revision=epoch;
 const defaults=device(false,CHECKOUT_DEVICE);
 if(defaults){
  const result=await recoveryAPI('checkout_load',{},defaults);
  assertScope(revision);
  return result.details;
 }
 if(!has()&&!mayImport())return null;
 if(scope==='guest'&&!device())return null;
 const result=await recoveryAPI('checkout_details');
 assertScope(revision);
 return result.details;
}
async function saveCheckoutDetails(details){
 await verifyScope();
 const revision=epoch,defaults=device(true,CHECKOUT_DEVICE);
 if(!defaults)throw Error('Could not save details on this browser.');
 await recoveryAPI('checkout_save',{details},defaults);
 assertScope(revision);
}
async function forgetCheckoutDetails(){
 await verifyScope();
 const revision=epoch,defaults=device(true,CHECKOUT_DEVICE);
 if(!defaults)throw Error('Could not update saved details.');
 // An empty checkout record prevents falling back to a separate PIN vault later.
 await recoveryAPI('checkout_save',{details:'null'},defaults);
 assertScope(revision);
}
function orderReceipts(){
 if(!scope)return [];
 try{const rows=JSON.parse(localStorage.getItem(scoped('ddCheckoutReceiptsV1'))||'[]');return Array.isArray(rows)?rows:[]}
 catch{return []}
}
function orderReceiptWriter(){
 const revision=epoch;
 return entry=>{
  if(revision!==epoch||!scope||!/^DD-[0-9a-f-]{36}$/i.test(entry.id))return;
  const {id,created_at,total,items}=entry;
  localStorage.setItem(scoped('ddCheckoutReceiptsV1'),JSON.stringify([
   {id,created_at,total,items},...orderReceipts().filter(order=>order?.id!==id)
  ].slice(0,50)));
 };
}

let emailResetDialog=null;
function openEmailReset(){
 if(emailResetDialog||!scope)return;
 const dialog=document.createElement('dialog');
 emailResetDialog=dialog;
 const revision=epoch;
 dialog.className='dd-pin-dialog';
 dialog.setAttribute('aria-labelledby','dd-email-reset-title');
 dialog.innerHTML='<form><h2 id="dd-email-reset-title">Reset your PIN</h2><p>'+(scope==='guest'?'We’ll send a six-digit code to the email saved in your guest details.':'We’ll send a six-digit code to your VIP login email.')+'</p><label for="dd-pin-email-code" hidden>Email verification code</label><input id="dd-pin-email-code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9]{6}" maxlength="6" hidden disabled><p role="status"></p><button class="dd-pin-primary" type="submit">Send email code</button> <button class="dd-pin-secondary" type="button">Cancel</button></form>';
 const form=dialog.querySelector('form'),code=form.querySelector('input'),status=form.querySelector('[role=status]');
 const button=form.querySelector('[type=submit]');
 const help=document.createElement('a');
 help.href='/support.html?intent=pin-recovery';
 help.textContent='Contact Customer Support';
 help.hidden=true;
 form.append(help);
 let challenge=null,busy=false;
 function close(){
  if(emailResetDialog!==dialog)return;
  emailResetDialog=null;
  dialog.close();dialog.remove();
 }
 form.querySelector('[type=button]').onclick=close;
 dialog.addEventListener('cancel',event=>{event.preventDefault();close()});
 form.onsubmit=async event=>{
  event.preventDefault();
  if(busy)return;
  busy=button.disabled=true;
  status.textContent='';
  help.hidden=true;
  try{
   await verifyScope();
   assertScope(revision);
   if(!challenge){
    const result=await recoveryAPI('email_request');
    assertScope(revision);
    if(emailResetDialog!==dialog)return;
    challenge=result.challenge;
    code.hidden=code.disabled=false;
    code.required=true;
    form.querySelector('label').hidden=false;
    button.textContent='Verify code';
    status.textContent='Code sent. Check your email.';
    code.focus();
    return;
   }
   const result=await recoveryAPI('email_verify',{challenge,code:code.value.trim()});
   assertScope(revision);
   if(emailResetDialog!==dialog)return;
   close();
   const saved=await promptPIN({recoveryRecords:result.records});
   if(saved&&revision===epoch)location.reload();
  }catch(error){
   if(emailResetDialog===dialog){
    status.textContent=error.message;
    help.hidden=error.status!==404&&error.status!==422&&!(error.status>=500)&&!(error instanceof TypeError);
   }
  }
  finally{busy=button.disabled=false}
 };
 document.body.append(dialog);
 dialog.showModal();
}
function paintResetButton(){
 const button=document.getElementById('ddEmailResetPin');
 if(!button)return;
 button.hidden=!scope?.startsWith('member:')||!(has()||mayImport());
 button.onclick=openEmailReset;
 const guest=document.getElementById('ddGuestResetPin');
 if(guest){guest.hidden=scope!=='guest'||!has();guest.onclick=openEmailReset}
}
document.addEventListener('dd-verified-customer',paintResetButton);
document.addEventListener('dd-pin-saved',paintResetButton);

window.DDPrivateVault={
 storage,has,summary,init,selectCustomer,mayImport,checkoutDetails,hasCheckoutDetails,saveCheckoutDetails,forgetCheckoutDetails,orderReceipts,orderReceiptWriter,
 hasMemberScope:()=>scope?.startsWith('member:')===true,
 hasGuestScope:()=>scope==='guest',
 prompt:options=>promptPIN({allowSkip:options?.allowSkip,purpose:options?.purpose,importing:options?.importing}),
 lock,flush:()=>pending,isUnlocked:()=>active,
 recoveryRequest:async()=>{await verifyScope();return recoveryAPI('request')},
 recoveryStatus:async()=>{await verifyScope();return recoveryAPI('status')},recover
};

// Approval is checked with this browser's secret; no chat code is required.
function installResetStatus(){
 if(!accountPage||document.querySelector('.dd-recovery-status')||(!device()&&!mayImport()))return;
 const host=document.querySelector('main');if(!host)return;
 const panel=document.createElement('section');panel.className='panel dd-recovery-status';panel.hidden=true;panel.setAttribute('aria-live','polite');
 const text=document.createElement('p'),reset=document.createElement('button');reset.type='button';reset.className='primary';reset.textContent='Reset PIN';reset.hidden=true;const icon=document.createElement('span');icon.className='dd-recovery-icon';icon.setAttribute('aria-hidden','true');icon.textContent='◷';
 const content=document.createElement('div');content.className='dd-recovery-content';const title=document.createElement('strong');title.textContent='PIN recovery';content.append(title,text);
 const follow=document.createElement('a');follow.className='dd-recovery-follow';follow.href='/pin-recovery.html';follow.textContent='Follow up →';
 panel.append(icon,content,follow,reset);const heading=host.querySelector('h1');if(heading)heading.after(panel);else host.prepend(panel);
 const style=document.createElement('style');style.textContent=`.dd-recovery-status{display:flex;align-items:center;gap:12px;padding:16px!important;margin:18px 0!important;border:1px solid var(--pv-border,#41414d);border-radius:14px;background:var(--pv-card,#202127);color:var(--pv-text,#f7f6fa)}.dd-recovery-status[hidden]{display:none!important}.dd-recovery-icon{display:grid;place-items:center;width:36px;height:36px;flex:0 0 36px;border-radius:50%;background:#ed408215;color:#ed4082;font-size:24px}.dd-recovery-content{flex:1;min-width:0}.dd-recovery-content strong{font:650 14px/1.4 system-ui}.dd-recovery-content p{font:400 12px/1.5 system-ui;color:var(--pv-muted,#b5b4c2);margin:4px 0 0}.dd-recovery-follow{font:650 12px/1.5 system-ui;color:#ed4082;text-decoration:none;white-space:nowrap}.dd-recovery-status>button{font-size:13px;padding:10px 13px}.dd-recovery-status>button[hidden]{display:none!important}@media(max-width:380px){.dd-recovery-status{flex-wrap:wrap}.dd-recovery-follow{margin-left:48px}}`;document.head.append(style);
 let requestId,busy=false;
 reset.onclick=async()=>{if(busy)return;busy=true;reset.disabled=true;try{const ok=await recover(requestId);text.textContent=ok?'Your new PIN is saved.': 'PIN creation was cancelled. Tap Reset PIN to continue.';if(ok){reset.hidden=true;location.reload()}}catch(e){text.textContent=e.message}finally{busy=false;reset.disabled=false}};
 async function check(){if(busy||document.hidden)return;try{const r=(await recoveryAPI('status')).request;if(!r){panel.hidden=true;return}requestId=r.id;follow.href='/pin-recovery.html?request='+encodeURIComponent(r.id);const approved=r.status==='approved'&&r.expires_at>Date.now()/1000;panel.hidden=!['pending','approved'].includes(r.status);reset.hidden=!approved&&!recoveredBuffer;text.textContent=approved?'Identity verified. Your PIN reset is approved.':r.status==='pending'?'Under review · We’ll update you after identity verification.':'Your reset approval expired. Contact customer support again.';}catch{}}
 check();setInterval(check,15000);window.addEventListener('focus',check);
}
document.addEventListener('dd-verified-customer',()=>installResetStatus());
})();
