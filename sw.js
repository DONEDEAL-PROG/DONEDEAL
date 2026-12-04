const CACHE = 'dd-pwa-offline-v1';
const OFFLINE = '/pwa/offline.html';
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.add(new Request(OFFLINE, {cache:'reload', credentials:'omit'}))).then(()=>self.location.hostname==='feature-vip-rewards-review.donedeal-51i.pages.dev'?self.skipWaiting():undefined));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k.startsWith('dd-pwa-offline-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || req.mode !== 'navigate' || url.origin !== self.location.origin || url.search) return;
  if (!/^\/(?:index\.html|shop\.html|brand-(?:apple|huawei|oppo|samsung|vivo|xiaomi)\.html)?$/.test(url.pathname)) return;
  event.respondWith(fetch(req).catch(async () => (await caches.match(OFFLINE, {cacheName:CACHE})) || new Response('You are offline. Reconnect and try again.', {status:503,headers:{'Content-Type':'text/plain'}})));
});

self.addEventListener('push',event=>{
 if(self.location.hostname!=='feature-vip-rewards-review.donedeal-51i.pages.dev')return;
 event.waitUntil(self.registration.showNotification('DONEDEAL',{body:'You have an order update. Open your account to view it.',icon:'/pwa/icon-192.png',tag:'dd-order-update',data:{url:'/account'}}));
});
self.addEventListener('notificationclick',event=>{
 if(event.notification.tag!=='dd-order-update')return;
 event.notification.close();
 event.waitUntil(self.clients.openWindow('/account'));
});
