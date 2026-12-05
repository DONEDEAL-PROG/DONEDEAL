(() => {
  const grid = document.getElementById('dd-wishlist-grid');
  if (!grid) return;
  const key = 'dd_variant_alerts_v1';
  const host = document.createElement('section');
  host.setAttribute('aria-labelledby','ddWishlistAlertsTitle');
  host.style.cssText = 'margin:24px 0;display:grid;gap:12px';
  grid.before(host);
  const node = (tag, text) => {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    return element;
  };
  const title = node('h2','Stock and price alerts');
  title.id = 'ddWishlistAlertsTitle';
  const note = node('p','Track an exact storage and color variant. Alerts are saved on this browser and checked when you open or refresh your wishlist.');
  const status = node('p');
  status.setAttribute('role','status');
  const refresh = node('button','Check for updates');
  refresh.type = 'button';
  const list = node('div');
  host.append(title,note,refresh,status,list);

  function read(storageKey, fallback) {
    try { return JSON.parse(localStorage.getItem(storageKey)) ?? fallback; }
    catch { return fallback; }
  }
  function savedIds() {
    const stored = read('dd_wishlist_v1',[]);
    return new Set(Array.isArray(stored) ? stored : []);
  }
  function records() {
    const stored = read(key,{});
    return stored && typeof stored === 'object' && !Array.isArray(stored)
      ? Object.assign(Object.create(null),stored) : Object.create(null);
  }
  function persist(tracked) {
    try {
      localStorage.setItem(key,JSON.stringify(tracked));
      return true;
    } catch {
      status.textContent = 'Unable to save alerts on this browser.';
      return false;
    }
  }
  const money = cents => (cents/100).toLocaleString('en-PH',{style:'currency',currency:'PHP'});
  let variants = [];
  function paint() {
    const ids = savedIds();
    const tracked = records();
    for (const sku of Object.keys(tracked)) {
      if (!ids.has(sku.split('::')[0])) delete tracked[sku];
    }
    const groups = new Map();
    for (const variant of variants) {
      const id = variant.sku.split('::')[0];
      if (!ids.has(id)) continue;
      if (!groups.has(id)) groups.set(id,[]);
      groups.get(id).push(variant);
    }
    list.replaceChildren();
    if (!groups.size) {
      list.append(node('p','Save a gadget with listed variants to start tracking.'));
      return;
    }
    for (const rows of groups.values()) {
      const group = node('fieldset');
      group.append(node('legend',rows[0].name));
      for (const variant of rows) {
        const sku = variant.sku;
        const row = node('div');
        row.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:8px 0';
        const state = tracked[sku];
        const info = node('span',variant.variant+' · '+money(variant.price_centavos)+' · '+(variant.stock>0?'In stock':'Sold out'));
        const toggle = node('button',state?'Stop tracking':'Track');
        toggle.type = 'button';
        toggle.setAttribute('aria-label',toggle.textContent+' '+variant.name+' '+variant.variant);
        toggle.onclick = () => {
          const current = records();
          if (current[sku]) delete current[sku];
          else current[sku] = {stock:variant.stock,price:variant.price_centavos,notices:[]};
          if (persist(current)) paint();
        };
        row.append(info,toggle);
        if (state?.notices?.length) {
          const notice = node('strong',state.notices.join(' · '));
          const clear = node('button','Dismiss update');
          clear.type = 'button';
          clear.onclick = () => {
            const current = records();
            if (!current[sku]) return;
            current[sku].notices = [];
            if (persist(current)) paint();
          };
          row.append(notice,clear);
        }
        group.append(row);
      }
      list.append(group);
    }
  }

  let checking = false;
  async function check() {
    if (checking) return;
    checking = refresh.disabled = true;
    status.textContent = 'Checking saved gadgets…';
    try {
      if (savedIds().size) {
        const response = await fetch('/api/catalog',{cache:'no-store'});
        if (!response.ok) throw Error('Catalog unavailable');
        const data = await response.json();
        variants = data.products.filter(item=>typeof item.sku==='string'&&
          Number.isSafeInteger(item.price_centavos)&&Number.isFinite(item.stock));
      } else {
        variants = [];
      }
      const ids = savedIds();
      const tracked = records();
      const before = JSON.stringify(tracked);
      for (const sku of Object.keys(tracked)) {
        if (!ids.has(sku.split('::')[0])) delete tracked[sku];
      }
      for (const variant of variants) {
        const state = tracked[variant.sku];
        if (!state) continue;
        const notices = new Map((state.notices || []).map(text=>[text.split(':')[0],text]));
        if (state.stock<=0&&variant.stock>0) notices.set('Back in stock','Back in stock');
        if (variant.price_centavos<state.price) {
          notices.set('Price dropped','Price dropped: '+money(state.price)+' to '+money(variant.price_centavos));
        }
        tracked[variant.sku] = {stock:variant.stock,price:variant.price_centavos,notices:[...notices.values()]};
      }
      if (before===JSON.stringify(tracked)||persist(tracked)) status.textContent = 'Wishlist is up to date.';
      paint();
    } catch {
      status.textContent = 'Unable to check for updates. Try again.';
    } finally {
      checking = refresh.disabled = false;
    }
  }
  refresh.onclick = check;
  new MutationObserver(paint).observe(grid,{childList:true});
  window.addEventListener('pageshow',event=>{if(event.persisted)check()});
  check();
})();
