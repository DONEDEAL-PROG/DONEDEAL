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

  function profileEditor(id) {
    const host = node('details','','dd-workflow-advanced');
    const form = node('form');
    const fields = profileFields();
    const status = node('p');
    status.setAttribute('role','status');
    const save = node('button','Save storefront details');
    const url = '/api/admin/gadgets?product=' + encodeURIComponent(id);
    fields.root.disabled = save.disabled = true;
    form.append(fields.root,save,status);
    host.append(node('summary','Edit storefront details for all variants'),form);
    let loaded = false;
    let loading = false;
    host.addEventListener('toggle',async()=>{
      if (!host.open || loaded || loading) return;
      loading = true;
      status.textContent = 'Loading…';
      try {
        const response = await fetch(url,{cache:'no-store'});
        if (!response.ok) throw Error('Unable to load storefront details.');
        fields.write((await response.json()).profile);
        fields.root.disabled = save.disabled = false;
        status.textContent = '';
        loaded = true;
      } catch (error) {
        status.textContent = error.message;
      } finally {
        loading = false;
      }
    });
    form.addEventListener('submit',async event=>{
      event.preventDefault();
      if (!loaded || save.disabled) return;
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
    return host;
  }

  window.ddAdminDevice = { steps, panel, facts, profileFields, profileEditor };
})();
