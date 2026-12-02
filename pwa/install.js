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
  const ready = () => { mount(); new MutationObserver(mount).observe(document.body,{childList:true,subtree:true}); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',ready,{once:true}); else ready();
  if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('/sw.js').catch(err => console.warn('Done Deal app registration:',err));
})();
