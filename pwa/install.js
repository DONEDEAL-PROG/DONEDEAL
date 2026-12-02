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
  const mount = () => {
    if (standalone() || (!pending && !ios) || button.isConnected) return;
    const host = document.querySelector('footer') || document.body;
    host.append(button,note);
  };
  window.addEventListener('beforeinstallprompt', event => { event.preventDefault(); pending = event; mount(); });
  window.addEventListener('appinstalled', () => { pending = null; button.remove(); note.remove(); });
  button.addEventListener('click', async () => {
    if (pending) {
      const prompt = pending; pending = null;
      try { await prompt.prompt(); const choice = await prompt.userChoice; if (choice.outcome === 'accepted') {button.remove();note.remove();} else {note.textContent='You can install later from your browser menu.';} }
      catch { note.textContent='Use your browser menu to install the app.'; }
    } else if (ios) { note.textContent='In Safari, tap Share, then Add to Home Screen.'; }
    else { note.textContent='Use your browser menu to install the app.'; }
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',mount,{once:true}); else mount();
  if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('/sw.js').catch(err => console.warn('Done Deal app registration:',err));
})();
