(() => {
  'use strict';
  let pending;
  const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'Install Done Deal app';
  button.style.cssText = 'display:block;margin:16px auto;padding:12px 20px;border:1px solid #64748b;border-radius:12px;background:#18191d;color:white;font:600 14px system-ui;cursor:pointer';
  const note = document.createElement('p');
  note.setAttribute('role','status');
  note.style.cssText = 'text-align:center;font:14px system-ui;padding:0 16px';
  const mobile = matchMedia('(max-width:767px)');
  let installed = false;
  const menu = document.createElement('button');
  menu.type = 'button';
  menu.className = 'dd-menu-install';
  menu.innerHTML = '<svg class="dd-menu-icon" viewBox="0 0 24 24" fill="none" stroke="#e83b86" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5"/></svg>Install App';
  const style = document.createElement('style');
  style.textContent = '.dd-menu-panel .dd-menu-install{display:flex;align-items:center;gap:14px;width:100%;min-height:48px;padding:12px 18px;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}.dd-menu-install:focus-visible{outline:2px solid #e83b86;outline-offset:-3px}@media(min-width:768px),(display-mode:standalone){.dd-menu-panel .dd-menu-install{display:none!important}}';
  document.head.append(style);
  function instructions() {
    const dialog = document.createElement('dialog');
    dialog.style.cssText = 'position:fixed;inset:0;margin:auto;width:min(90vw,360px);max-height:85dvh;overflow:auto;box-sizing:border-box;padding:24px;border:1px solid #777;border-radius:20px;background:#24252b;color:#fff;font:500 15px/1.55 Manrope,system-ui,sans-serif;text-align:center;z-index:2147483647';
    dialog.setAttribute('aria-label','Install Done Deal Gadgets');
    dialog.innerHTML = '<img src="/pwa/icon-192.png" width="64" height="64" alt="" style="border-radius:15px"><h2 style="font-size:21px;margin:12px 0">Install Done Deal Gadgets</h2><p>Enjoy a full-screen shopping experience.</p><ol style="text-align:left;padding-left:24px">'+(ios?'<li>Open this website in Safari.</li><li>Tap Share (the square with an upward arrow).</li><li>Choose Add to Home Screen. If needed, enable Open as Web App.</li><li>Tap Add.</li>':'<li>Open your browser menu.</li><li>Choose Install app or Add to Home screen, if available.</li><li>Confirm installation.</li>')+'</ol><button type="button" style="width:100%;padding:12px;border:0;border-radius:12px;background:#b92363;color:white;font:700 15px Manrope,system-ui,sans-serif">Got it</button>';
    dialog.querySelector('button').onclick = () => dialog.close();
    dialog.addEventListener('close',()=>{dialog.remove();menu.focus()},{once:true});
    document.body.append(dialog);
    if(typeof dialog.showModal==='function') dialog.showModal(); else {dialog.remove();alert(ios?'In Safari, tap Share, Add to Home Screen, then Add.':'Use your browser menu to install the app.');}
  }
  menu.addEventListener('click',async()=>{
    if (pending) {
      const prompt = pending; pending = null;
      try { await prompt.prompt(); const choice = await prompt.userChoice; if(choice.outcome==='accepted'){installed=true;mount();} }
      catch { instructions(); }
    } else instructions();
  });
  const mount = () => {
    if (installed || standalone()) { menu.remove();button.remove();note.remove();return; }
    const links = document.querySelector('.dd-menu-panel .dd-menu-links');
    if(mobile.matches && links){
      if(!menu.isConnected){const anchor=links.querySelector('a[href="/shop"]');if(anchor)anchor.after(menu);else links.prepend(menu);}
      button.remove();note.remove();return;
    }
    menu.remove();
    if (standalone() || (!pending && !ios) || button.isConnected) return;
    const host = document.querySelector('footer') || document.body;
    host.append(button,note);
  };
  window.addEventListener('beforeinstallprompt', event => { event.preventDefault(); pending = event; mount(); });
  window.addEventListener('appinstalled', () => { pending = null; installed = true; mount(); });
  button.addEventListener('click', async () => {
    if (pending) {
      const prompt = pending; pending = null;
      try { await prompt.prompt(); const choice = await prompt.userChoice; if (choice.outcome === 'accepted') {button.remove();note.remove();} else {note.textContent='You can install later from your browser menu.';} }
      catch { note.textContent='Use your browser menu to install the app.'; }
    } else if (ios) { note.textContent='In Safari, tap Share, then Add to Home Screen.'; }
    else { note.textContent='Use your browser menu to install the app.'; }
  });
  mobile.addEventListener('change',mount);
  matchMedia('(display-mode: standalone)').addEventListener('change',mount);
  const appNav=document.createElement('nav');appNav.setAttribute('aria-label','App navigation');appNav.className='dd-native-nav';const route=location.pathname.replace(/\.html$/,'').replace(/\/$/,'')||'/';const items=[['Home','/','M3 10l9-7 9 7v11h-6v-7H9v7H3z'],['Shop','/shop','M4 8h16l1 13H3z M8 8V6a4 4 0 0 1 8 0v2'],['Cart','/shop#app-cart','M2 3h3l3 13h11l3-10H6 M9 21h1m8 0h1'],['Orders','/track-order.html','M3 7l9-5 9 5v10l-9 5-9-5z M3 7l9 5 9-5 M12 12v10'],['Account','/account','M4 21v-2a8 8 0 0 1 16 0v2 M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0']];for(const [label,href,path] of items){const a=document.createElement('a');a.href=href;a.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="'+path+'"/></svg><span>'+label+'</span>';if(route===href.replace(/\.html$/,'')||(label==='Home'&&route==='/index')||(label==='Shop'&&route.startsWith('/brand-'))||(label==='Cart'&&route==='/checkout'))a.setAttribute('aria-current','page');a.addEventListener('click',e=>{navigator.vibrate?.(8);if(label==='Cart'&&typeof window.openCart==='function'){e.preventDefault();window.openCart()}});appNav.append(a)}style.textContent+=' .dd-native-nav{display:none}body.dd-native-app{padding-bottom:calc(84px + env(safe-area-inset-bottom))!important}body.dd-native-app .dd-native-nav{position:fixed;bottom:0;left:0;right:0;z-index:1000;display:flex;justify-content:space-around;padding:8px 4px calc(8px + env(safe-area-inset-bottom));background:#fafafa;color:#34343a;border-top:1px solid #8885;box-shadow:0 -5px 20px #0002} .dd-native-nav a{display:flex;flex:1;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:48px;font:600 11px system-ui;color:inherit;text-decoration:none}.dd-native-nav svg{width:24px;height:24px}.dd-native-nav a[aria-current=page]{color:#b92363}.dd-native-nav a:focus-visible{outline:2px solid #e83b86}@media(prefers-color-scheme:dark){body.dd-native-app .dd-native-nav{background:#18191d;color:#eee}.dd-native-nav a[aria-current=page]{color:#ff70ad}}body.dd-native-app .dd-track-float{display:none!important}';function mountNav(){const show=standalone()&&mobile.matches;document.body.classList.toggle('dd-native-app',show);if(show&&!appNav.isConnected)document.body.append(appNav);else if(!show)appNav.remove()}mobile.addEventListener('change',mountNav);matchMedia('(display-mode: standalone)').addEventListener('change',mountNav);
const ready = () => { mountNav();mount();if(location.hash==='#app-cart'&&standalone()){window.addEventListener('load',()=>{if(typeof window.openCart==='function')window.openCart()},{once:true})} new MutationObserver(mount).observe(document.body,{childList:true,subtree:true}); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',ready,{once:true}); else ready();
  if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('/sw.js').catch(err => console.warn('Done Deal app registration:',err));
})();
