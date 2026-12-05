(() => {
  const get = id => document.getElementById(id);
  const status = get('status');
  const manager = get('manager');
  const builder = get('builder');
  const list = get('list');
  const form = get('create');
  const panels = Array.from(form.querySelectorAll('[data-step]'));
  const field = name => form.elements.namedItem(name);
  const peso = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });
  const clock = new Intl.DateTimeFormat('en-PH', {
    dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Manila'
  });
  const money = cents => peso.format(cents / 100);
  const date = seconds => clock.format(seconds * 1000);
  const centavos = name => Math.round(Number(field(name).value) * 100);
  const time = name => Date.parse(field(name).value + '+08:00') / 1000;
  const labels = {
    draft: 'Draft', upcoming: 'Scheduled', live: 'Live', pending: 'Awaiting payment',
    paid: 'Paid', expired: 'Payment expired', closed: 'Closed without a winner', cancelled: 'Cancelled'
  };
  let auctions = [];
  let step = 0;
  let busy = false;
  let photoData = null;

  function paintPhoto(image, src) {
    image.hidden = !src;
    if (src) image.src = src;
    else image.removeAttribute('src');
  }

  async function resizePhoto(file) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 20 * 1024 * 1024) {
      throw Error('Choose a JPG, PNG, or WebP under 20 MB.');
    }
    const image = await createImageBitmap(file).catch(() => { throw Error('This photo could not be opened.'); });
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      for (const edge of [1200, 900, 640]) {
        const scale = Math.min(1, edge / Math.max(image.width, image.height));
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        const preview = canvas.toDataURL('image/jpeg', 0.82);
        const data = preview.split(',')[1];
        if (data && atob(data).length <= 256 * 1024) return { preview, data };
      }
    } finally {
      image.close();
    }
    throw Error('This image is too large after resizing. Try a smaller photo.');
  }

  function add(parent, tag, text) {
    const element = document.createElement(tag);
    if (text != null) element.textContent = text;
    parent.append(element);
    return element;
  }

  function facts(container, entries) {
    container.replaceChildren();
    for (const [label, value] of entries) {
      const line = add(container, 'div');
      add(line, 'dt', label);
      add(line, 'dd', value);
    }
  }

  function report(text, error = false) {
    status.textContent = text;
    status.toggleAttribute('data-error', error);
  }

  async function api(body) {
    const response = await fetch('/api/admin/auctions', {
      cache: 'no-store',
      ...(body && {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      })
    });
    const data = await response.json();
    if (!response.ok) throw Error(data.error || 'The request could not be completed.');
    return data;
  }

  function displayStatus(auction) {
    if (auction.payment_status) return auction.payment_status;
    if (auction.status === 'live' && auction.starts_at > Date.now() / 1000) return 'upcoming';
    return auction.status;
  }

  function action(parent, text, body, confirmation, success, secondary = false) {
    const button = add(parent, 'button', text);
    button.type = 'button';
    if (secondary) button.className = 'secondary';
    button.onclick = async () => {
      if (busy || !confirm(confirmation)) return;
      busy = true;
      button.disabled = true;
      try {
        await api(body);
        await load(success);
        get('manager-heading').focus();
      } catch (error) {
        report(error.message, true);
      } finally {
        busy = false;
        button.disabled = false;
      }
    };
    return button;
  }

  function renderList() {
    const term = get('search').value.trim().toLowerCase();
    const filter = get('filter').value;
    const filtered = auctions.filter(auction => (!filter || displayStatus(auction) === filter)
      && [auction.title, auction.item_reference, auction.sku].some(value => value?.toLowerCase().includes(term)));
    list.replaceChildren();
    if (!filtered.length) {
      add(list, 'p', auctions.length ? 'No auctions match these filters.' : 'No auctions yet. Use New auction to add an item.');
      return;
    }
    for (const auction of filtered) {
      const card = add(list, 'article');
      const header = add(card, 'div');
      header.className = 'page-heading';
      add(header, 'h3', auction.title);
      add(header, 'span', labels[displayStatus(auction)]).className = 'badge';
      const reference = auction.item_reference || auction.sku;
      if (reference) add(card, 'p', 'Item reference · ' + reference).className = 'item-note';
      if (auction.image_url) {
        const image = add(card, 'img');
        image.className = 'auction-photo';
        image.alt = auction.title;
        image.loading = 'lazy';
        image.src = '/api/admin/auctions?photo=' + encodeURIComponent(auction.id);
      }
      const entries = [
        ['Opens', date(auction.starts_at)],
        ['Closes', date(auction.ends_at)],
        ['Starting bid', money(auction.starting_centavos)]
      ];
      if (auction.highest_centavos != null) entries.push(['Highest bid', money(auction.highest_centavos)]);
      if (auction.reserve_centavos != null) entries.push(['Reserve', money(auction.reserve_centavos)]);
      if (auction.payment_due_at) entries.push(['Payment deadline', date(auction.payment_due_at)]);
      if (auction.winner_email) entries.push(['Winner contact', auction.winner_email]);
      facts(add(card, 'dl'), entries);
      if (auction.status === 'draft') {
        const photoLabel = add(card, 'label', auction.image_url ? 'Replace photo' : 'Add photo');
        photoLabel.className = 'draft-photo';
        const photoInput = add(photoLabel, 'input');
        photoInput.type = 'file';
        photoInput.accept = field('photo').accept;
        photoInput.onchange = async () => {
          if (busy || !photoInput.files[0]) return;
          busy = true;
          photoInput.disabled = true;
          try {
            const { data } = await resizePhoto(photoInput.files[0]);
            await api({ action: 'set_photo', id: auction.id, photo: data });
            await load('Draft photo saved.');
            get('manager-heading').focus();
          } catch (error) {
            report(error.message, true);
          } finally {
            photoInput.value = '';
            photoInput.disabled = false;
            busy = false;
          }
        };
        const actions = add(card, 'div');
        actions.className = 'item-actions';
        if (auction.starts_at < Date.now() / 1000) {
          add(card, 'p', 'The opening time has passed. Create a draft with a new schedule.').className = 'item-note';
        } else if (['reserved', 'sold'].includes(auction.item_state)) {
          add(card, 'p', 'This item is already ' + auction.item_state + '.').className = 'item-note';
        } else {
          action(actions, 'Publish', { action: 'publish', id: auction.id },
            'Publish this auction and reserve this physical item?', 'Auction published.');
        }
        action(actions, 'Cancel draft', { action: 'cancel_draft', id: auction.id },
          'Cancel this draft?', 'Draft cancelled.', true);
      } else if (auction.payment_status === 'pending') {
        const actions = add(card, 'div');
        actions.className = 'item-actions';
        action(actions, 'Record payment received', { action: 'mark_paid', id: auction.id },
          'Confirm you received the full winning amount?', 'Payment recorded.');
      }
    }
  }

  async function load(message = '') {
    try {
      auctions = (await api()).auctions;
      if (builder.hidden) manager.hidden = false;
      get('start').hidden = !builder.hidden;
      report(message);
      renderList();
    } catch (error) {
      if (message) report(message + ' Refresh to load the latest list.', true);
      else report(error.message, true);
    }
  }

  function showStep(index, focus = true) {
    step = index;
    panels.forEach((panel, i) => { panel.hidden = i !== step; });
    Array.from(get('progress').children).forEach((item, i) => {
      if (i === step) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
    });
    get('back').hidden = step === 0;
    get('next').textContent = ['Continue to pricing', 'Continue to schedule', 'Review draft', 'Save draft'][step];
    get('form-error').hidden = true;
    if (step === panels.length - 1) {
      paintPhoto(get('review-photo'), photoData?.preview);
      facts(get('review'), [
        ['Product', field('title').value.trim()],
        ['Item reference', field('reference').value.trim()],
        ['Description', field('description').value.trim()],
        ['Starting bid', money(centavos('start'))],
        ['Minimum bid increase', money(centavos('increment'))],
        ['Reserve', field('reserve').value ? money(centavos('reserve')) : 'None'],
        ['Opens (PHT)', date(time('starts'))],
        ['Closes (PHT)', date(time('ends'))]
      ]);
    }
    if (focus) panels[step].querySelector('h2').focus();
  }

  function showManager() {
    builder.hidden = true;
    manager.hidden = false;
    get('start').hidden = false;
    get('manager-heading').focus();
  }

  function showError(message, input) {
    const error = get('form-error');
    error.textContent = message;
    error.hidden = false;
    input?.focus();
  }

  function validate(index) {
    for (const input of panels[index].querySelectorAll('input, textarea')) {
      if (!input.checkValidity() || (input.required && !input.value.trim())) {
        showError(input.validationMessage || 'Enter a value for this field.', input);
        return false;
      }
    }
    if (index === 1 && field('reserve').value && centavos('reserve') < centavos('start')) {
      showError('The reserve must be at least the starting bid.', field('reserve'));
      return false;
    }
    if (index === 2) {
      if (time('starts') <= Date.now() / 1000) {
        showError('Choose an opening time in the future.', field('starts'));
        return false;
      }
      if (time('ends') < time('starts') + 60) {
        showError('Allow at least one minute between opening and closing.', field('ends'));
        return false;
      }
    }
    return true;
  }

  get('start').onclick = () => {
    manager.hidden = true;
    builder.hidden = false;
    get('start').hidden = true;
    report('');
    showStep(step);
  };
  get('return').onclick = () => { if (!busy) showManager(); };
  get('back').onclick = () => { if (!busy) showStep(step - 1); };
  get('refresh').onclick = () => { if (!busy) load('Auction list refreshed.'); };
  get('filter').onchange = renderList;
  get('search').oninput = renderList;
  field('photo').onchange = async () => {
    if (busy) return;
    const input = field('photo');
    const file = input.files[0];
    photoData = null;
    paintPhoto(get('item-photo'), null);
    get('form-error').hidden = true;
    if (!file) return;
    busy = true;
    input.disabled = true;
    get('next').disabled = true;
    try {
      photoData = await resizePhoto(file);
      paintPhoto(get('item-photo'), photoData.preview);
    } catch (error) {
      input.value = '';
      showError(error.message);
    } finally {
      input.disabled = false;
      get('next').disabled = false;
      busy = false;
    }
  };

  form.onsubmit = async event => {
    event.preventDefault();
    if (busy) return;
    get('form-error').hidden = true;
    if (step < panels.length - 1) {
      if (validate(step)) showStep(step + 1);
      return;
    }
    if (time('starts') <= Date.now() / 1000) {
      showStep(2);
      validate(2);
      return;
    }
    busy = true;
    get('next').disabled = true;
    try {
      await api({
        action: 'create', title: field('title').value, item_reference: field('reference').value,
        description: field('description').value, starting_centavos: centavos('start'),
        increment_centavos: centavos('increment'), reserve_centavos: field('reserve').value ? centavos('reserve') : null,
        starts_at: time('starts'), ends_at: time('ends'), photo: photoData?.data ?? null
      });
      form.reset();
      photoData = null;
      paintPhoto(get('item-photo'), null);
      showStep(0, false);
      get('search').value = '';
      get('filter').value = 'draft';
      showManager();
      await load('Draft saved. Review it in Manage auctions and publish when ready.');
    } catch (error) {
      showError(error.message);
    } finally {
      busy = false;
      get('next').disabled = false;
    }
  };

  showStep(0, false);
  load();
})();
