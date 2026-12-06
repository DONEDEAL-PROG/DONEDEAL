// Share an in-flight session read across storefront components.
let ddStoreSessionRequest;
window.DDReadStoreSession=()=>{
 if(!ddStoreSessionRequest)ddStoreSessionRequest=fetch('/api/vip/session',{cache:'no-store',credentials:'same-origin'})
  .then(response=>response.ok?response.json():null).finally(()=>{ddStoreSessionRequest=null});
 return ddStoreSessionRequest;
};
(function(){
 'use strict';
 function icon(paths){return '<svg viewBox="0 0 24 24" aria-hidden="true">'+paths+'</svg>'}
 const icons={
 home:icon('<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-7h6v7"/>'),
 shop:icon('<path d="M4 9h16l-1 12H5L4 9zM3 9l2-6h14l2 6M9 9v3m6-3v3"/>'),
 heart:icon('<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/>'),
 cart:icon('<circle cx="9" cy="20" r="1"/><circle cx="19" cy="20" r="1"/><path d="M2 3h2l3 13h13l2-9H5"/>'),
 account:icon('<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>')
 };
 function start(){
  if(/^\/(admin|staff|partner)(\/|$)/.test(location.pathname))return;
  document.documentElement.classList.add('dd-premium-mobile');
  if(!document.getElementById('ddMobilePremiumStyle')){const sheet=document.createElement('link');sheet.id='ddMobilePremiumStyle';sheet.rel='stylesheet';sheet.href='/dd-mobile-premium.css?v=20261117-6';document.head.append(sheet)}
  if(!document.querySelector('.dd-mobile-premium-header')){
   const header=document.createElement('div');header.className='dd-mobile-premium-header';header.setAttribute('role','banner');
   const brand=document.createElement('a');brand.href='/';brand.className='dd-mobile-premium-brand';brand.setAttribute('aria-label','Done Deal home');brand.innerHTML='<img src="/mark-compact.webp" alt=""><span>DONE<span>DEAL</span></span>';
   header.append(brand);document.body.prepend(header);
  }

  if(!document.getElementById('ddDesktopPremiumStyle')){const sheet=document.createElement('link');sheet.id='ddDesktopPremiumStyle';sheet.rel='stylesheet';sheet.href='/dd-desktop-premium.css?v=20261117-5';document.head.append(sheet)}
  const premiumHeader=document.querySelector('.dd-mobile-premium-header');
  if(premiumHeader&&!premiumHeader.querySelector('.dd-desktop-actions')){
   const search=document.createElement('form');search.className='dd-desktop-search';search.setAttribute('role','search');search.innerHTML='<input aria-label="Search gadgets" placeholder="Search phones, gadgets, accessories…" type="search"><button type="submit" aria-label="Search"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></svg></button>';
   search.onsubmit=event=>{event.preventDefault();const value=search.querySelector('input').value.trim(),field=document.getElementById('search');if(field){field.value=value;field.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('shop')?.scrollIntoView({behavior:'smooth'})}else location.href='/shop.html?search='+encodeURIComponent(value)+'#shop'};
   const actions=document.createElement('nav');actions.className='dd-desktop-actions';actions.setAttribute('aria-label','Shopping tools');
   for(const [key,label,href] of [['heart','Wishlist','/wishlist.html'],['cart','Cart','#'],['account','Account','/account.html']]){const el=document.createElement(key==='cart'?'button':'a');el.innerHTML=icons[key]+'<span>'+label+'</span>';if(key==='cart'){el.dataset.ddCartBadgeTarget='1';el.type='button';el.onclick=()=>{if(typeof window.openCart==='function')window.openCart();else location.href='/shop.html?cart=1'}}else el.href=href;actions.append(el)}
   const links=document.createElement('nav');links.className='dd-desktop-links';links.setAttribute('aria-label','Store navigation');for(const [label,href] of [['Home','/'],['Shop all gadgets','/shop.html'],['Track order','/track-order.html'],['Customer support','/support.html']]){const a=document.createElement('a');a.textContent=label;a.href=href;const path=location.pathname.replace(/\.html$/,'');if((href==='/'&&/^\/(index)?$/.test(path))||(href!=='/'&&href.split('#')[0].replace(/\.html$/,'')===path&&!href.includes('#'))){a.setAttribute('aria-current','page')}links.append(a)}
   premiumHeader.append(search,actions,links);
   const query=new URLSearchParams(location.search).get('search'),field=document.getElementById('search');if(query&&field){field.value=query;field.dispatchEvent(new Event('input',{bubbles:true}));search.querySelector('input').value=query}
  }

  // Reversible installed-app storefront layer; no commerce logic changes.
  if(matchMedia('(display-mode: standalone)').matches || navigator.standalone === true){
   document.documentElement.classList.add('dd-app-storefront-v2');
   const sheet=document.createElement('link');sheet.rel='stylesheet';sheet.href='/pwa/storefront-v2.css?v=1';document.head.append(sheet);
   if(document.querySelector('main#home>.hero')){
    const form=document.createElement('form');form.className='dd-app-search';form.setAttribute('role','search');
    form.innerHTML='<input type="search" aria-label="Search gadgets" placeholder="Search phones, brands, gadgets…"><button type="submit" aria-label="Search">Search</button>';
    form.addEventListener('submit',e=>{e.preventDefault();const q=form.querySelector('input').value.trim();location.href='/shop.html?search='+encodeURIComponent(q)+'#shop'});
    document.querySelector('main#home>.hero').before(form);
   }
  }

  // Keep the existing sidebar and its event handlers; expose its trigger in the mobile header.
  function placeMenu(){
   const trigger=document.querySelector('.dd-menu-trigger'),header=document.querySelector('.dd-mobile-premium-header');
   if(!trigger||!header)return;
   if(!trigger.ddOriginalParent){trigger.ddOriginalParent=trigger.parentNode;trigger.ddOriginalNext=trigger.nextSibling;}
   if(matchMedia('(max-width:767px)').matches){const row=document.querySelector('.dd-app-menu-row');if(row&&document.documentElement.classList.contains('dd-app-storefront-v2')){if(trigger.parentNode!==row)row.prepend(trigger);}else if(trigger.parentNode!==header)header.prepend(trigger);}
   else {const links=header.querySelector('.dd-desktop-links');if(links&&trigger.parentNode!==links)links.prepend(trigger);}
  }
  placeMenu();new MutationObserver(placeMenu).observe(document.body,{childList:true,subtree:true});window.addEventListener('resize',placeMenu);
  if(false /* Floating support removed; use Customer Support navigation instead. */){
   const dock=document.createElement('div');dock.className='dd-support-dock';
   const bubble=document.createElement('button');bubble.type='button';bubble.className='dd-support-dock-bubble';bubble.setAttribute('aria-label','Resume customer support');bubble.textContent='Support';
   const box=document.createElement('div');box.className='dd-support-dock-window';box.hidden=true;
   const frame=document.createElement('iframe');frame.title='Customer support conversation';box.append(frame);dock.append(box,bubble);document.body.append(dock);
   let loaded=false;function paint(){let enabled=false;try{enabled=!!sessionStorage.getItem('ddSupportDock')}catch{}dock.hidden=!enabled;if(!enabled)box.hidden=true;}
   bubble.onclick=()=>{box.hidden=!box.hidden;if(!box.hidden&&!loaded){frame.src='/support.html?widget=1';loaded=true}bubble.setAttribute('aria-expanded',String(!box.hidden))};
   function apply(action){try{if(action==='close')sessionStorage.removeItem('ddSupportDock');else sessionStorage.setItem('ddSupportDock','minimized')}catch{}box.hidden=true;paint()}
   window.addEventListener('dd-support-dock',e=>apply(e.detail));window.addEventListener('message',e=>{if(e.origin===location.origin&&e.source===frame.contentWindow&&e.data?.type==='dd-support-dock'&&['minimize','close'].includes(e.data.action))apply(e.data.action)});paint();
  }
  if(document.querySelector('.dd-mobile-bottom-nav'))return;
  const path=location.pathname.toLowerCase();
  const active=/\/(account|pin-recovery)(?:\.html)?\/?$/.test(path)?'account':path.includes('wishlist')?'heart':/\/(shop|brand-[^/]+)(?:\.html)?\/?$/.test(path)?'shop':path.includes('checkout')?'cart':/^\/(?:index(?:\.html)?)?$/.test(path)?'home':null;
  const nav=document.createElement('nav');nav.className='dd-mobile-bottom-nav';nav.setAttribute('aria-label','Mobile shopping navigation');
  [['home','Home','/'],['shop','Shop','/shop.html'],['heart','Wishlist','/wishlist.html'],['cart','Cart','#'],['account','Account','#']].forEach(([key,label,url])=>{
    const el=document.createElement(key==='cart'||key==='account'?'button':'a');
    if(el.tagName==='A')el.href=url;else el.type='button';
    el.innerHTML=icons[key]+'<span>'+label+'</span>';
    if(key===active){el.classList.add('dd-active');el.setAttribute('aria-current','page')}
    if(key==='cart')el.dataset.ddCartBadgeTarget='1';
    if(key==='cart')el.addEventListener('click',()=>{
      if(typeof window.openCart==='function')window.openCart();
      else location.href='/shop.html?cart=1';
    });
    if(key==='account')el.addEventListener('click',()=>{
      location.href='/account.html';
    });
    nav.appendChild(el);
  });
  document.body.appendChild(nav);
  const measureNav=()=>{
    const height=nav.getBoundingClientRect().height;
    if(height>0)document.documentElement.style.setProperty('--dd-cart-nav-height',Math.ceil(height)+'px');
  };
  measureNav();
  if(typeof ResizeObserver==='function')new ResizeObserver(measureNav).observe(nav);
  let auctionRevision=0;
  let auctionLink=null,desktopAuctionLink=null;
  async function refreshAuctionTab(){
   const revision=++auctionRevision;
   try{
    const session=await window.DDReadStoreSession();
    if(!session||revision!==auctionRevision)return;
    if(session.bidding_eligible!==true){
     auctionLink?.remove();
     desktopAuctionLink?.remove();
     auctionLink=desktopAuctionLink=null;
     nav.classList.remove('dd-has-auctions');
     return;
    }
    if(auctionLink)return;
    const link=document.createElement('a');
    link.href='/auctions.html';
    link.dataset.ddAuctionTab='1';
    link.innerHTML=icon('<path d="m14 3 7 7-4 4-7-7zM10 7l-4 4 7 7 4-4M12 12 3 21M14 21h8"/>')+'<span>Bidding</span>';
    if(/^\/auctions(?:\.html)?\/?$/.test(path)){
     link.classList.add('dd-active');
     link.setAttribute('aria-current','page');
    }
    nav.insertBefore(link,nav.querySelector('[data-dd-cart-badge-target]'));
    nav.classList.add('dd-has-auctions');
    auctionLink=link;
    desktopAuctionLink=link.cloneNode(true);
    premiumHeader?.querySelector('.dd-desktop-actions')?.append(desktopAuctionLink);
   }catch{ /* Access will be checked again on visibility or account changes. */ }
  }
  refreshAuctionTab();
  window.addEventListener('dd-account-changed',refreshAuctionTab);
  window.addEventListener('storage',event=>{if(event.key==='dd-member-session-change')refreshAuctionTab()});
  window.addEventListener('pageshow',event=>{if(event.persisted)refreshAuctionTab()});
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshAuctionTab()});

  nav.addEventListener('click', e => { const item=e.target.closest('a,button'); if(item && !matchMedia('(prefers-reduced-motion: reduce)').matches){item.classList.remove('dd-motion-reveal');void item.offsetWidth;item.classList.add('dd-motion-reveal');} });
  const cartOverlay=document.getElementById('cartOverlay');
  if(cartOverlay){const sync=()=>{const cartOpen=cartOverlay.classList.contains('open');nav.querySelectorAll('a,button').forEach((el,i)=>{const selected=cartOpen?el.hasAttribute('data-dd-cart-badge-target'):el.hasAttribute('data-dd-auction-tab')?path.includes('auctions'):['home','shop','heart','cart','account'][Array.from(nav.children).filter(n=>!n.hasAttribute('data-dd-auction-tab')).indexOf(el)]===active;el.classList.toggle('dd-active',selected);if(selected)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current')})};new MutationObserver(sync).observe(cartOverlay,{attributes:true,attributeFilter:['class']});sync()}

  if(document.querySelector('main#home>.hero')){
    const hero=document.createElement('section');
    hero.className='dd-mobile-hero';
    hero.setAttribute('aria-label','DONEDEAL featured banner');
    hero.innerHTML='<img src="'+(matchMedia('(max-width:767px)').matches?'hero-mobile.webp':'hero-unified.webp')+'" fetchpriority="high" decoding="async" alt="DONEDEAL featured smartphone collection"><div class="dd-mobile-hero-content"><div><strong>Explore the <em>collection</em></strong><small>Shop your favorite smartphone brands</small></div><div class="dd-hero-benefits"><span>♧ &nbsp; Free Shipping<br>Worldwide</span><span>◇ &nbsp; Secure<br>Payments</span><span>◎ &nbsp; 24/7 Support</span></div><button type="button">Shop now →</button></div>';
    if(matchMedia('(max-width:767px)').matches){
      document.documentElement.classList.add('dd-app-home-refined');
      const sheet=document.createElement('link');sheet.rel='stylesheet';sheet.href='/pwa/home-refinement.css?v=1';document.head.append(sheet);
      const sheet2=document.createElement('link');sheet2.rel='stylesheet';sheet2.href='/pwa/fullbleed-hero.css?v=4';document.head.append(sheet2);
      if(!document.querySelector('.dd-app-search')){
        const form=document.createElement('form');form.className='dd-app-search';form.setAttribute('role','search');
        form.innerHTML='<input type="search" aria-label="Search gadgets" placeholder="Search phones, brands, gadgets…"><button type="submit" aria-label="Search"></button>';
        form.addEventListener('submit',e=>{e.preventDefault();location.href='/shop.html?search='+encodeURIComponent(form.querySelector('input').value.trim())+'#shop'});
        document.querySelector('main#home>.hero').before(form);
      }
      const searchButton=document.querySelector('.dd-app-search button');
      if(searchButton)searchButton.innerHTML=icon('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>');
      const benefits=hero.querySelector('.dd-hero-benefits');
      benefits.innerHTML='<span>'+icon('<path d="M2 5h13v12H2zM15 9h4l3 4v4h-7"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>')+'<span>Free Shipping<br>Worldwide</span></span><span>'+icon('<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>')+'<span>Secure<br>Payments</span></span><span>'+icon('<path d="M3 14v-3a9 9 0 0 1 18 0v3M3 13h4v6H3zM17 13h4v6h-4zM17 19q0 3-5 3"/>')+'<span>24/7 Support</span></span>';
      const brands=document.querySelector('.brandBar');
      if(brands){const heading=document.createElement('h2');heading.className='dd-app-brand-heading';heading.textContent='Shop by brand';brands.before(heading);benefits.classList.add('dd-brand-benefits');brands.after(benefits);}
    }
    hero.querySelector('button').addEventListener('click',()=>{location.href='/shop.html'});
    document.querySelector('main#home>.hero').before(hero);
    const search=document.createElement('a');search.className='dd-mobile-search';search.href='/#shop';search.innerHTML='<span class="dd-mobile-search-label">Search phones, gadgets, accessories…</span>';
    /* Mobile uses the existing shopping search destination; do not render a second top search bar. */
    search.remove();
  }
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
;(function(){const style=document.createElement('style');style.textContent='html.dd-premium-mobile .dd-desktop-actions button[data-dd-cart-badge-target] span.dd-real-cart-badge:not([hidden]){display:block!important;visibility:visible!important;opacity:1!important}html.dd-premium-mobile .dd-desktop-actions button[data-dd-cart-badge-target] span.dd-real-cart-badge[hidden]{display:none!important}[data-dd-cart-badge-target]{position:relative!important;overflow:visible!important}[data-dd-cart-badge-target] .dd-real-cart-badge{position:absolute!important;top:0!important;right:0!important;display:block!important;min-width:18px;height:18px;padding:0 4px;border-radius:999px;background:#e83e83;color:white!important;font:700 11px/18px Arial!important;text-align:center;z-index:99;pointer-events:none}[data-dd-cart-badge-target] .dd-real-cart-badge[hidden]{display:none!important}';document.head.append(style);function sync(){let count=0;try{count=Object.values(JSON.parse(localStorage.getItem('doneDealCart')||'{}')).reduce((a,b)=>a+Math.max(0,Number(b)||0),0)}catch{}document.querySelectorAll('[data-dd-cart-badge-target]').forEach(el=>{let badge=el.querySelector('.dd-real-cart-badge');if(!badge){badge=document.createElement('span');badge.className='dd-real-cart-badge';el.append(badge)}const label=count>99?'99+':String(count);if(badge.textContent!==label)badge.textContent=label;badge.hidden=!count;el.setAttribute('aria-label','Cart, '+count+' items')})}sync();window.addEventListener('storage',sync);window.addEventListener('pageshow',sync);document.addEventListener('click',()=>setTimeout(sync,0));setInterval(sync,500)})();
;(function(){function polish(){const style=document.createElement('style');style.textContent=`@media(max-width:767px){html.dd-premium-mobile .dd-mobile-bottom-nav{gap:4px!important;padding-left:8px!important;padding-right:8px!important}html.dd-premium-mobile .dd-mobile-bottom-nav :is(a,button){border-radius:13px!important;min-height:48px!important;gap:4px!important;transform:none!important}html.dd-premium-mobile .dd-mobile-bottom-nav .dd-active{background:rgba(237,64,130,.12)!important;color:#ff75aa!important}html.dd-premium-mobile[data-dd-store-theme="light"] .dd-mobile-bottom-nav .dd-active{background:#fce8f1!important;color:#b92365!important}html.dd-premium-mobile .dd-mobile-bottom-nav .dd-active:after{display:none!important}html.dd-premium-mobile .dd-mobile-bottom-nav svg{width:23px!important;height:23px!important;stroke-width:1.8!important;stroke-linecap:round!important;stroke-linejoin:round!important}html.dd-premium-mobile .dd-mobile-bottom-nav .dd-real-cart-badge{right:calc(50% - 23px)!important;top:2px!important}html.dd-premium-mobile .brandBar .brandTile.dd-brand-polished{flex:0 0 82px!important;min-height:70px!important;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:6px!important;padding:7px 3px!important;border-radius:13px!important}html.dd-premium-mobile .brandBar .dd-brand-mark{width:62px!important;height:27px!important;display:flex!important;align-items:center!important;justify-content:center!important;overflow:hidden!important;color:var(--mp-ink)!important;font:800 12px/1 Manrope,system-ui,sans-serif!important;letter-spacing:-.3px!important}html.dd-premium-mobile .brandBar .dd-brand-mark img{width:25px!important;height:25px!important;max-width:25px!important;max-height:25px!important;object-fit:contain!important}html.dd-premium-mobile .brandBar .dd-brand-label{font:600 10px/1.2 Manrope,system-ui,sans-serif!important;color:var(--mp-ink)!important;text-transform:none!important;letter-spacing:0!important}}`;document.head.append(style);const brands=[['apple','Apple','Apple'],['samsung','Samsung','SAMSUNG'],['huawei','Huawei','HUAWEI'],['xiaomi','Xiaomi','mi'],['oppo','OPPO','oppo'],['vivo','vivo','vivo']];for(const [key,label,word] of brands){document.querySelectorAll('main#home .brandBar .brandTile.'+key).forEach(tile=>{if(tile.classList.contains('dd-brand-polished'))return;const mark=document.createElement('span');mark.className='dd-brand-mark';mark.setAttribute('aria-hidden','true');const original=tile.querySelector('img');if(original){mark.append(original.cloneNode(true));}else{mark.textContent=word;}const caption=document.createElement('span');caption.className='dd-brand-label';caption.textContent=label;tile.replaceChildren(mark,caption);tile.classList.add('dd-brand-polished');tile.setAttribute('aria-label',label)})}}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',polish);else polish()})();
;(function(){function brandHeader(){if(!(matchMedia('(display-mode: standalone)').matches||navigator.standalone===true))return;const brand=document.querySelector('.dd-mobile-premium-header .dd-mobile-premium-brand');if(!brand)return;const subtitle=document.createElement('small');subtitle.className='dd-app-brand-subtitle';subtitle.textContent='PHONE & GADGETS';brand.append(subtitle);const style=document.createElement('style');style.textContent='@media(max-width:767px){html.dd-app-storefront-v2.dd-premium-mobile .dd-mobile-premium-header{min-height:132px!important;height:auto!important;position:relative!important;padding:12px 48px!important;display:flex!important;justify-content:center!important;align-items:center!important}html.dd-app-storefront-v2.dd-premium-mobile .dd-mobile-premium-header .dd-mobile-premium-brand{display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center!important;gap:3px!important;position:static!important;transform:none!important;margin:0!important;max-width:100%!important}html.dd-app-storefront-v2.dd-premium-mobile .dd-mobile-premium-brand img{width:64px!important;height:64px!important;max-width:none!important;max-height:none!important;object-fit:contain!important}html.dd-app-storefront-v2.dd-premium-mobile .dd-mobile-premium-brand>span{font:800 clamp(27px,8vw,34px)/1 Manrope,system-ui,sans-serif!important;letter-spacing:-1px!important;white-space:nowrap!important}html.dd-app-storefront-v2.dd-premium-mobile .dd-mobile-premium-brand>span>span{font:inherit!important}html.dd-app-storefront-v2.dd-premium-mobile .dd-app-brand-subtitle{font:600 9px/1.4 Manrope,system-ui,sans-serif!important;letter-spacing:2px!important;color:inherit!important;white-space:nowrap}html.dd-app-storefront-v2.dd-premium-mobile .dd-mobile-premium-header .dd-menu-trigger{position:absolute!important;left:12px!important;top:12px!important;transform:none!important}}';document.head.append(style)}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',brandHeader);else brandHeader()})();
;(function(){function refine(){if(!document.documentElement.classList.contains('dd-app-storefront-v2')||!matchMedia('(max-width:767px)').matches)return;const header=document.querySelector('.dd-mobile-premium-header'),brand=header?.querySelector('.dd-mobile-premium-brand'),img=brand?.querySelector('img');if(!brand||!img)return;const form=document.querySelector('.dd-app-search');if(form){const row=document.createElement('div');row.className='dd-app-menu-row';form.before(row);row.append(form);const trigger=document.querySelector('.dd-menu-trigger');if(trigger)row.prepend(trigger);}const style=document.createElement('style');style.textContent=`@media(max-width:767px){html.dd-app-storefront-v2.dd-premium-mobile .dd-mobile-premium-brand>img{display:block!important;content:url('/mark-compact.webp')!important}html.dd-app-storefront-v2.dd-premium-mobile[data-dd-store-theme=light] .dd-mobile-premium-brand>img{content:url('/mark-light-compact.webp')!important;filter:drop-shadow(0 2px 3px rgba(71,38,59,.12))!important}html.dd-app-storefront-v2.dd-premium-mobile .dd-app-menu-row{display:flex;align-items:center;gap:10px;margin:10px 16px}html.dd-app-storefront-v2.dd-app-home-refined.dd-premium-mobile .dd-app-menu-row .dd-app-search{flex:1;min-width:0;margin:0!important}html.dd-app-storefront-v2.dd-premium-mobile .dd-app-menu-row .dd-menu-trigger{display:flex!important;align-items:center;justify-content:center;position:static!important;transform:none!important;flex:0 0 44px;width:44px;height:46px;padding:10px!important;border:0!important;border-radius:12px!important;background:var(--mp-card)!important;color:var(--mp-ink)!important;box-shadow:none!important;font-size:0!important}html.dd-app-storefront-v2.dd-premium-mobile .dd-app-menu-row .dd-menu-trigger svg{width:23px;height:23px}html.dd-app-storefront-v2.dd-premium-mobile #dd-story{padding-top:16px!important;margin-top:0!important}html.dd-app-storefront-v2.dd-premium-mobile #dd-story .dd-story-intro{padding-top:18px!important;min-height:0!important;margin-top:0!important}}`;document.head.append(style)}if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',refine);else refine()})();
;(function(){
function init(){
 if(/^\/(admin|staff|partner)(\/|$)/.test(location.pathname))return;
 const root=document.documentElement,home=/^\/(?:index(?:\.html)?)?$/.test(location.pathname),shop=/^\/shop(?:\.html)?\/?$/.test(location.pathname);
 const style=document.createElement('style');style.textContent=`
 html.dd-search-results .dd-brand-showcase{display:none!important}
 .dd-predict-wrap{position:relative;min-width:0}
 .dd-predict-list{position:absolute;top:100%;left:0;right:0;z-index:1000;background:#242329;color:#fff;border:1px solid #55515a;border-radius:14px;box-shadow:0 12px 30px #0005;overflow:hidden}
 .dd-predict-wrap:focus-within{z-index:1001!important;overflow:visible!important}
 .dd-predict-list a{position:relative!important;box-sizing:border-box;text-decoration:none!important;min-height:44px;pointer-events:auto!important;touch-action:manipulation}
 .dd-predict-list[hidden]{display:none!important}
 .dd-predict-list a{display:block;width:100%;padding:12px 15px;text-align:left;background:transparent;color:inherit;border:0;font:600 14px/1.4 system-ui;cursor:pointer}
 .dd-predict-list a:hover,.dd-predict-list a:focus{background:#e94b8220}
 html[data-dd-store-theme=light] .dd-predict-list{background:#fff;color:#242329;border-color:#ddd}
 @media(max-width:767px){
 html.dd-app-storefront-v2.dd-premium-mobile.dd-compact-header .dd-mobile-premium-header{min-height:58px!important;height:58px!important;padding:8px 48px!important}
 html.dd-app-storefront-v2.dd-premium-mobile.dd-compact-header .dd-mobile-premium-brand{flex-direction:row!important;gap:7px!important}
 html.dd-app-storefront-v2.dd-premium-mobile.dd-compact-header .dd-mobile-premium-brand img{width:30px!important;height:30px!important}
 html.dd-app-storefront-v2.dd-premium-mobile.dd-compact-header .dd-mobile-premium-brand>span{font:800 19px/1 Manrope,system-ui,sans-serif!important}
 html.dd-app-storefront-v2.dd-premium-mobile.dd-compact-header .dd-app-brand-subtitle{display:none!important}
 html.dd-app-storefront-v2.dd-premium-mobile.dd-compact-header .dd-mobile-premium-header .dd-menu-trigger{top:50%!important;transform:translateY(-50%)!important}
 }`;document.head.append(style);
 root.classList.add('dd-compact-header');
 const field=document.getElementById('search');
 if(shop&&field){const heading=document.querySelector('#shop .sectionhead h2'),original=heading?.textContent;const paint=()=>{const q=field.value.trim();root.classList.toggle('dd-search-results',!!q);if(heading)heading.textContent=q?'Results for “'+q+'”':original};field.addEventListener('input',paint);const q=new URLSearchParams(location.search).get('search');if(q){field.value=q;field.dispatchEvent(new Event('input',{bubbles:true}));requestAnimationFrame(()=>document.getElementById('shop')?.scrollIntoView())}paint()}
 let namesPromise;
 function names(){
  if (!namesPromise) {
   const catalog = typeof window.DDLoadCatalog === 'function'
    ? window.DDLoadCatalog()
    : fetch('/api/catalog',{cache:'no-store'}).then(response=>{
     if (!response.ok) throw new Error('Catalog unavailable');
     return response.json();
    });
   namesPromise = catalog.then(data=>[...new Set((data.products||[])
    .map(product=>String(product.name||product.model||'').trim()).filter(Boolean))])
    .catch(()=>{namesPromise=null;return []});
  }
  return namesPromise;
 }
 const norm=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
 for(const input of document.querySelectorAll('.dd-app-search input,.dd-desktop-search input,#search')){
 const host=input.closest('form')||input.parentElement;if(!host)continue;host.classList.add('dd-predict-wrap');const list=document.createElement('div');list.className='dd-predict-list';list.hidden=true;host.append(list);input.autocomplete='off';let revision=0;
 const close=()=>{revision++;list.hidden=true};
 function choose(q){close();if(shop&&field){field.value=q;field.dispatchEvent(new Event('input',{bubbles:true}));document.getElementById('shop')?.scrollIntoView()}else location.href='/shop.html?search='+encodeURIComponent(q)+'#shop'}
 async function suggest(){const id=++revision,q=input.value.trim();if(!norm(q)){list.hidden=true;return}const all=await names();if(id!==revision)return;const terms=q.split(/\s+/).map(norm).filter(Boolean);const matches=all.filter(n=>terms.every(t=>norm(n).includes(t))).sort((a,b)=>Number(norm(b).startsWith(norm(q)))-Number(norm(a).startsWith(norm(q)))||a.localeCompare(b)).slice(0,6);list.replaceChildren();for(const n of matches){const b=document.createElement('a');b.href='/shop.html?search='+encodeURIComponent(n)+'#shop';b.textContent=n;b.addEventListener('click',e=>{e.preventDefault();choose(n)});list.append(b)}list.hidden=!matches.length}
 input.addEventListener('input',suggest);input.addEventListener('focus',suggest);input.addEventListener('keydown',e=>{if(e.key==='Escape')close();if(e.key==='ArrowDown'&&!list.hidden){e.preventDefault();list.querySelector('a')?.focus()}});document.addEventListener('pointerdown',e=>{if(!host.contains(e.target))close()});host.addEventListener('focusout',e=>{if(e.relatedTarget&&!host.contains(e.relatedTarget))close()});host.addEventListener('submit',close);
 }
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();

;(function(){
function polish(){
 if(!(matchMedia('(display-mode: standalone)').matches||navigator.standalone===true))return;
 const style=document.createElement('style');style.textContent=`
 @media(max-width:767px){
 html.dd-app-storefront-v2.dd-premium-mobile body #catalog .product[data-dd-product]{--gc-ink:#fff;--gc-muted:#d2ccd7;--gc-rose:#f4a0c6;background:linear-gradient(145deg,#48434f 0%,#282630 24%,#18171e 67%,#30232f)!important;border:1px solid #746777!important;border-radius:20px!important;padding:8px!important;box-shadow:inset 0 1px 1px #ffffff40,0 8px 20px #0005!important;color:var(--gc-ink)!important}
 html.dd-app-storefront-v2.dd-premium-mobile body #catalog .product[data-dd-product] .visual{background:radial-gradient(ellipse at 50% 75%,#665b70,#37323f 48%,#211f28 85%)!important;border-radius:13px!important;padding:5px!important;aspect-ratio:1/1!important;box-shadow:inset 0 1px 2px #ffffff25!important}
 html.dd-app-storefront-v2.dd-premium-mobile body #catalog .product[data-dd-product] .visual img{width:100%!important;height:100%!important;max-width:100%!important;max-height:100%!important;object-fit:contain!important;filter:drop-shadow(0 8px 9px #0005)!important}
 html.dd-app-storefront-v2.dd-premium-mobile body #catalog .product[data-dd-product] .pbody{padding:10px 3px 3px!important;gap:5px!important;text-align:left!important}
 html.dd-app-storefront-v2.dd-premium-mobile body #catalog .product[data-dd-product] .brand{font-size:10px!important;letter-spacing:.12em!important;color:var(--gc-rose)!important}
 html.dd-app-storefront-v2.dd-premium-mobile body #catalog .product[data-dd-product] h3{font:800 15px/1.3 Manrope,system-ui,sans-serif!important;color:var(--gc-ink)!important;margin:0!important}
 html.dd-app-storefront-v2.dd-premium-mobile body #catalog .product[data-dd-product] .desc{display:none!important}
 html.dd-app-storefront-v2.dd-premium-mobile body #catalog .product[data-dd-product] .spec{background:none!important;border:0!important;padding:0!important;font-size:11px!important;line-height:1.4!important;color:var(--gc-muted)!important;display:-webkit-box!important;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:30px!important}
 html.dd-app-storefront-v2.dd-premium-mobile body #catalog .product[data-dd-product] .price{font:800 19px/1.2 Manrope,system-ui,sans-serif!important;color:var(--gc-ink)!important;padding-top:5px!important;margin-top:auto!important}
 html.dd-app-storefront-v2.dd-premium-mobile body #catalog .product[data-dd-product] .price small{font-size:10px!important;line-height:1.3!important;color:var(--gc-muted)!important}
 html.dd-app-storefront-v2.dd-premium-mobile body #catalog .product[data-dd-product] .actions{grid-template-columns:minmax(0,1fr) minmax(0,1fr)!important;gap:4px!important;margin-top:5px!important}
 html.dd-app-storefront-v2.dd-premium-mobile body #catalog .product[data-dd-product] .actions .primary{grid-column:1/-1!important;grid-row:1!important;background:linear-gradient(180deg,#e96da7,#c32c73 52%,#a91f60)!important;border:1px solid #f49ac1!important;box-shadow:inset 0 1px 1px #ffffff55,0 4px 9px #a91e5a33!important;color:white!important;min-height:44px!important}
 html.dd-app-storefront-v2.dd-premium-mobile body #catalog .product[data-dd-product] .actions .primary:disabled{background:linear-gradient(#51454e,#352b35)!important;border-color:#75616e!important;box-shadow:none!important;color:#e0d5dd!important;opacity:1!important}
 html.dd-app-storefront-v2.dd-premium-mobile body #catalog .product[data-dd-product] .actions .outline{background:transparent!important;border:0!important;box-shadow:none!important;color:var(--gc-ink)!important;font-size:10px!important;min-height:44px!important;padding:3px 0!important}
 html.dd-app-storefront-v2.dd-premium-mobile body #catalog .product[data-dd-product] :is(.dd-heart,.wishButton){position:absolute!important;top:6px!important;right:6px!important;width:44px!important;height:44px!important;min-width:44px!important;min-height:44px!important;padding:0!important;display:grid!important;place-items:center!important;background:transparent!important;border:0!important;box-shadow:none!important;font-size:0!important;transform:none!important;color:var(--gc-ink)!important;z-index:4}
 html.dd-app-storefront-v2.dd-premium-mobile body #catalog .product[data-dd-product] :is(.dd-heart,.wishButton)::before{content:''!important;display:block!important;width:30px!important;height:30px!important;border-radius:50%!important;background:linear-gradient(145deg,#ffffff30,#0003)!important;border:1px solid #ffffff55!important;position:absolute!important;inset:7px!important}
 html.dd-app-storefront-v2.dd-premium-mobile body #catalog .product[data-dd-product] :is(.dd-heart,.wishButton)::after{content:''!important;display:block!important;width:19px!important;height:19px!important;background:currentColor!important;position:relative!important;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 20C9 18 3 13 3 8.5 3 3.5 9 2.5 12 7 15 2.5 21 3.5 21 8.5 21 13 15 18 12 20Z' fill='none' stroke='black' stroke-width='1.8' stroke-linejoin='round'/%3E%3C/svg%3E") center/contain no-repeat!important;-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 20C9 18 3 13 3 8.5 3 3.5 9 2.5 12 7 15 2.5 21 3.5 21 8.5 21 13 15 18 12 20Z' fill='none' stroke='black' stroke-width='1.8' stroke-linejoin='round'/%3E%3C/svg%3E") center/contain no-repeat!important}
 html.dd-app-storefront-v2.dd-premium-mobile body #catalog .product[data-dd-product] :is(.dd-heart,.wishButton):is(.dd-is-saved,.on,[aria-pressed=true])::after{background:linear-gradient(#ff9bc7,#cf236e)!important;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 20C9 18 3 13 3 8.5 3 3.5 9 2.5 12 7 15 2.5 21 3.5 21 8.5 21 13 15 18 12 20Z'/%3E%3C/svg%3E") center/contain no-repeat!important;-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M12 20C9 18 3 13 3 8.5 3 3.5 9 2.5 12 7 15 2.5 21 3.5 21 8.5 21 13 15 18 12 20Z'/%3E%3C/svg%3E") center/contain no-repeat!important}
 html.dd-app-storefront-v2.dd-premium-mobile[data-dd-store-theme=light] body #catalog .product[data-dd-product]{--gc-ink:#29212d;--gc-muted:#605565;--gc-rose:#a42360;background:linear-gradient(145deg,#fff,#eee5ef 55%,#fff)!important;border-color:#d7c3d2!important;box-shadow:inset 0 1px 1px white,0 8px 20px #50304c18!important}
 html.dd-app-storefront-v2.dd-premium-mobile[data-dd-store-theme=light] body #catalog .product[data-dd-product] .visual{background:radial-gradient(ellipse at center,#fff,#e4d8e7)!important}
 html.dd-app-storefront-v2.dd-premium-mobile body #catalog .product[data-dd-product] :is(.dd-heart,.wishButton){box-sizing:border-box!important;display:grid!important;place-items:center!important;width:44px!important;height:44px!important;min-width:44px!important;min-height:44px!important;border-radius:50%!important;background:linear-gradient(145deg,#403747,#26212d)!important;border:1px solid #75687c!important;box-shadow:none!important;overflow:hidden!important;line-height:0!important;font-size:0!important;isolation:isolate!important}
 html.dd-app-storefront-v2.dd-premium-mobile body #catalog .product[data-dd-product] :is(.dd-heart,.wishButton)::before{content:none!important;display:none!important}
 html.dd-app-storefront-v2.dd-premium-mobile body #catalog .product[data-dd-product] :is(.dd-heart,.wishButton) > *{display:none!important}
 html.dd-app-storefront-v2.dd-premium-mobile body #catalog .product[data-dd-product] :is(.dd-heart,.wishButton)::after{position:absolute!important;inset:0!important;margin:auto!important;width:22px!important;height:22px!important;transform:none!important;pointer-events:none!important;background:#fff!important}
 html.dd-app-storefront-v2.dd-premium-mobile body #catalog .product[data-dd-product] :is(.dd-heart,.wishButton):is(.dd-is-saved,.on,[aria-pressed=true])::after{background:#ed579a!important}
 html.dd-app-storefront-v2.dd-premium-mobile[data-dd-store-theme=light] body #catalog .product[data-dd-product] :is(.dd-heart,.wishButton){background:linear-gradient(#fff,#eee4ed)!important;border-color:#d7c3d2!important}
 html.dd-app-storefront-v2.dd-premium-mobile[data-dd-store-theme=light] body #catalog .product[data-dd-product] :is(.dd-heart,.wishButton)::after{background:#a42360!important}

 }
 `;document.head.append(style)
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',polish);else polish();
})();

;(function(){
 const style=document.createElement('style');
 style.textContent=`
 @media(max-width:767px){
  html.dd-premium-mobile .dd-mobile-bottom-nav{column-gap:0!important;align-items:stretch!important;pointer-events:auto!important}
  html.dd-premium-mobile .dd-mobile-bottom-nav > :is(a,button){
   box-sizing:border-box;display:flex!important;min-height:54px!important;width:100%;padding:6px 0!important;
   touch-action:manipulation;pointer-events:auto!important;transform:none!important;
  }
  html.dd-premium-mobile .dd-mobile-bottom-nav > :is(a,button) > *{pointer-events:none!important}
  html.dd-premium-mobile .dd-mobile-bottom-nav > :is(a,button):focus-visible{outline:2px solid currentColor;outline-offset:-3px}
 }
 `;
 document.head.append(style);
})();
