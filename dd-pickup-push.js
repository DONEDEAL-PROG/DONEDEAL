(()=> {
 if(!['feature-vip-rewards-review.donedeal-51i.pages.dev','donedealgadgets.com','www.donedealgadgets.com'].includes(location.hostname))return;
 const host=document.querySelector('main');if(!host)return;
 const box=document.createElement('section');box.className='dd-push-setting';box.hidden=true;
 const title=document.createElement('h2');title.textContent='Order notifications';title.style.fontSize='16px';title.style.margin='0';
 const note=document.createElement('p');note.setAttribute('role','status');
 const btn=document.createElement('button');btn.type='button';btn.className='primary';box.style.cssText='padding:16px 0 0;border-top:1px solid var(--line, #444);margin-top:12px';note.style.cssText='font-size:13px;margin:8px 0 12px';btn.style.cssText='font-size:13px;padding:10px 14px';box.append(title,note,btn);const settings=host.querySelector('.settings');if(settings)settings.after(box);else host.append(box);
 let config,reg,sub,active=false;
 async function save(action,endpoint){const r=await fetch('/api/pickup-push',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,endpoint})});if(!r.ok)throw Error('Unable to update notification settings.');return r.json()}
 async function init(){
 try{const r=await fetch('/api/pickup-push',{cache:'no-store'});if(!r.ok)return;config=await r.json();box.hidden=false;
 if(!config.enabled){note.textContent='Phone notifications are not configured yet.';btn.hidden=true;return}
 if(!('serviceWorker'in navigator)||!('PushManager'in window)||!('Notification'in window)){note.textContent='Install DONEDEAL on your Home Screen or use a compatible browser.';btn.hidden=true;return}
 reg=await navigator.serviceWorker.register('/sw.js');await navigator.serviceWorker.ready;sub=await reg.pushManager.getSubscription();active=sub?!!(await save('status',sub.endpoint)).active:false;render();
 }catch{note.textContent='Phone notifications unavailable.';btn.hidden=true}
 }
 function render(){btn.hidden=false;btn.textContent=active?'Disable phone notifications':'Enable phone notifications';note.textContent=active?'Notifications enabled for this account.':'Receive private order update alerts on this device.'}
 btn.onclick=async()=>{btn.disabled=true;try{
 if(active&&sub){await save('unsubscribe',sub.endpoint);await sub.unsubscribe();sub=null;active=false}
 else{if(await Notification.requestPermission()!=='granted')throw Error('Notification permission was not granted.');
 const s=config.public_key.replace(/-/g,'+').replace(/_/g,'/');const key=Uint8Array.from(atob(s.padEnd(Math.ceil(s.length/4)*4,'=')),c=>c.charCodeAt(0));
 if(sub){await sub.unsubscribe();sub=null}
 sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
 try{await save('subscribe',sub.endpoint);active=true}catch(e){await sub.unsubscribe();sub=null;throw e}
 }render()}catch(e){note.textContent=e.message}finally{btn.disabled=false}};
 window.addEventListener('dd-account-changed',()=>{box.hidden=true;active=false;init()});
 init();
})();