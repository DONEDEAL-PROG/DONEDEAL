(() => {
  const node = (tag, text, className) => {
    const element = document.createElement(tag);
    if (text) element.textContent = text;
    if (className) element.className = className;
    return element;
  };

  function steps({ container, panels, labels, save, validate, review }) {
    let current = 0;
    container.classList.add('dd-device-workflow');
    const progress = node('ol', '', 'dd-workflow-progress');
    progress.setAttribute('aria-label', 'Workflow steps');
    labels.forEach(label => progress.append(node('li', label)));
    const controls = node('div', '', 'dd-workflow-actions');
    const back = node('button', 'Back', 'secondary');
    const next = node('button', 'Continue');
    back.type = next.type = 'button';
    controls.append(back, next, save);
    container.prepend(progress);
    container.append(controls);

    function show(index, focus = true) {
      current = index;
      panels.forEach((panel, position) => { panel.hidden = position !== index; });
      Array.from(progress.children).forEach((step, position) => {
        if (position === index) step.setAttribute('aria-current', 'step');
        else step.removeAttribute('aria-current');
      });
      back.hidden = index === 0;
      next.hidden = index === panels.length - 1;
      save.hidden = !next.hidden;
      if (next.hidden) review?.();
      if (focus) panels[index].querySelector('h3')?.focus();
    }

    back.onclick = () => show(current - 1);
    next.onclick = () => { if (validate?.(current) !== false) show(current + 1); };
    show(0, false);
    return {
      reset: (focus = true) => show(0, focus),
      busy(value) {
        back.disabled = next.disabled = save.disabled = value;
        container.toggleAttribute('aria-busy', value);
      }
    };
  }

  function panel(title, description) {
    const section = node('section', '', 'dd-workflow-step');
    const heading = node('h3', title);
    heading.tabIndex = -1;
    section.append(heading);
    if (description) section.append(node('p', description, 'dd-workflow-help'));
    return section;
  }

  function facts(parent, entries) {
    const list = node('dl', '', 'dd-workflow-facts');
    for (const [name, value] of entries) {
      const row = node('div');
      row.append(node('dt', name), node('dd', value));
      list.append(row);
    }
    parent.replaceChildren(list);
  }

  function profileFields() {
    const root = node('fieldset');
    root.append(node('legend', 'Storefront details'));
    const fields = new Map();
    const definitions = [
      ['condition','Condition',['Brand new','Open box','Pre-owned','Refurbished']],
      ['battery','Battery',100], ['camera','Camera',120], ['display','Display',120],
      ['warranty_provider','Warranty provider',100], ['warranty_term','Warranty coverage or duration',100],
      ['warranty_claim','How to claim warranty',500],
      ['delivery','Delivery availability or notes',140], ['pickup','Pickup availability or notes',140]
    ];
    const grid = node('div','','dd-workflow-grid');
    for (const [key,label,options] of definitions) {
      const wrap = node('label',label);
      const input = document.createElement(Array.isArray(options) ? 'select' : key === 'warranty_claim' ? 'textarea' : 'input');
      if (Array.isArray(options)) {
        input.append(new Option('Select condition',''));
        for (const option of options) input.append(new Option(option,option));
      } else {
        input.maxLength = options;
      }
      wrap.append(input);
      grid.append(wrap);
      fields.set(key,input);
    }
    const categories = node('fieldset');
    categories.append(node('legend','Shop by use'));
    const uses = new Map();
    for (const [key,label] of [['gaming','Gaming'],['photos','Photos'],['everyday','Everyday'],['work','Work']]) {
      const wrap = node('label',label);
      const input = document.createElement('input');
      input.type = 'checkbox';
      wrap.prepend(input);
      categories.append(wrap);
      uses.set(key,input);
    }
    root.append(grid,categories);
    return {
      root,
      read: () => ({
        ...Object.fromEntries([...fields].map(([key,input])=>[key,input.value.trim()])),
        uses:[...uses].filter(([,input])=>input.checked).map(([key])=>key)
      }),
      write(profile = {}) {
        for (const [key,input] of fields) input.value = profile[key] || '';
        for (const [key,input] of uses) input.checked = (profile.uses || []).includes(key);
      }
    };
  }

  const profileRows = [
    ['condition','Condition'], ['battery','Battery'], ['camera','Camera'], ['display','Display'],
    ['warranty_provider','Warranty provider'], ['warranty_term','Warranty coverage'],
    ['warranty_claim','How to claim'], ['delivery','Delivery'], ['pickup','Pickup']
  ];
  const formatPrice = cents => (cents / 100).toLocaleString('en-PH',{style:'currency',currency:'PHP'});

  function storefrontPreview(target, {name, description, photo, variants, profile = {}, pendingPhoto = false}) {
    const current = target.querySelector('select')?.value;
    const comparisonOpen = target.querySelector('details')?.open;
    const card = node('article','','dd-storefront-preview');
    card.append(node('h4',name));
    if (photo) {
      const image = node('img');
      image.src = photo;
      image.alt = name;
      image.addEventListener('error',()=>image.replaceWith(node('p','Photo unavailable.')));
      card.append(image);
    } else {
      card.append(node('p','No product photo.'));
    }
    if (description) card.append(node('p',description));

    const published = variants.filter(variant=>variant.enabled)
      .sort((a,b)=>a.label < b.label ? -1 : a.label > b.label ? 1 : 0);
    if (published.length) {
      const label = node('label','Choose storage and color ');
      const select = node('select');
      for (const variant of published) {
        const label = variant.label + ' · ' + formatPrice(variant.price) + ' · ' + (variant.stock>0?'In stock':'Sold out');
        select.append(new Option(label,variant.label));
      }
      if (published.some(variant=>variant.label===current)) select.value = current;
      const selection = node('p');
      function showVariant() {
        const variant = published[select.selectedIndex];
        selection.textContent = formatPrice(variant.price) + ' · ' + (variant.stock>0?'In stock':'Sold out');
      }
      select.addEventListener('change',showVariant);
      label.append(select);
      card.append(label,selection);
      showVariant();
    } else {
      card.append(node('p','No visible variants. This device will stay hidden.'));
    }

    const availableDetails = profileRows.filter(([key])=>profile[key]);
    if (availableDetails.length) {
      const section = node('section');
      const rows = node('div');
      section.append(node('h5','Condition, specs & warranty'),rows);
      facts(rows,availableDetails.map(([key,label])=>[label,profile[key]]));
      card.append(section);
    }

    const compare = node('details','','dd-workflow-advanced');
    compare.open = Boolean(comparisonOpen);
    const compareRows = node('div');
    compare.append(node('summary','Comparison preview'),compareRows);
    const hasStock = published.some(variant=>variant.stock>0);
    facts(compareRows,[
      ['Price',published.length?formatPrice(published[0].price):'Not listed'],
      ...profileRows.map(([key,label])=>[label,profile[key]||'Not listed'])
    ]);
    const notes = node('ul','','dd-workflow-list');
    if (!photo) notes.append(node('li','Add a product photo if available.'));
    if (pendingPhoto) notes.append(node('li','The selected photo is shown here. Use Upload Photo to publish it.'));
    if (!profile.condition) notes.append(node('li','Condition is missing.'));
    if (!profile.warranty_provider || !profile.warranty_term) notes.append(node('li','Warranty provider or coverage is missing.'));
    if (!profile.battery || !profile.camera || !profile.display) notes.append(node('li','Some comparison specs are missing.'));
    if (published.length && !hasStock) notes.append(node('li','All visible variants are sold out.'));
    if (published.length < variants.length) notes.append(node('li',(variants.length-published.length)+' variant(s) are hidden.'));
    const section = node('section','','dd-storefront-preview-section');
    section.append(node('h4','Storefront preview'),
      node('p','Preview uses catalog prices before any storefront promotion.'),card,compare);
    if (notes.children.length) section.append(notes);
    target.replaceChildren(section);
  }

  function profileEditor(id,getDevice) {
    const host = node('details','','dd-workflow-advanced');
    const form = node('form');
    const fields = profileFields();
    const status = node('p');
    status.setAttribute('role','status');
    const save = node('button','Save storefront details');
    const url = '/api/admin/gadgets?product=' + encodeURIComponent(id);
    fields.root.disabled = save.disabled = true;
    const preview = node('div');
    let description = '';
    function paint() {
      storefrontPreview(preview,{...getDevice(),description,profile:fields.read()});
    }
    fields.root.addEventListener('input',paint);
    form.append(fields.root,preview,save,status);
    host.append(node('summary','Edit storefront details for all variants'),form);
    let load;
    function ensureLoaded() {
      if (!load) {
        status.textContent = 'Loading…';
        load = fetch(url,{cache:'no-store'}).then(async response=>{
          if (!response.ok) throw Error('Unable to load storefront details.');
          const data = await response.json();
          description = data.description || '';
          fields.write(data.profile);
          fields.root.disabled = save.disabled = false;
          status.textContent = '';
        }).catch(error=>{
          status.textContent = error.message;
          load = undefined;
          throw error;
        });
      }
      return load;
    }
    host.addEventListener('toggle',async()=>{
      if (!host.open) return;
      try {
        await ensureLoaded();
        paint();
      } catch {
        preview.replaceChildren();
      }
    });
    form.addEventListener('submit',async event=>{
      event.preventDefault();
      if (save.disabled) return;
      save.disabled = true;
      try {
        const response = await fetch(url,{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(fields.read())});
        const data = await response.json();
        if (!response.ok) throw Error(data.error || 'Unable to save.');
        status.textContent = 'Storefront details saved.';
      } catch (error) {
        status.textContent = error.message;
      } finally {
        save.disabled = false;
      }
    });
    return {
      host,
      async read() {
        await ensureLoaded();
        return {description,profile:fields.read()};
      }
    };
  }

  window.ddAdminDevice = { steps, panel, facts, profileFields, profileEditor, storefrontPreview };
})();
