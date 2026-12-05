(() => {
  const root = document.getElementById('auction-root');
  const currency = new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' });
  const money = centavos => currency.format(centavos / 100);
  const date = seconds => new Date(seconds * 1000).toLocaleString('en-PH', { timeZone: 'Asia/Manila', timeZoneName: 'short' });
  let tab = 'Live';
  let data;
  let clockOffset = 0;
  let renderedData;
  let updating = false;
  let saving = false;
  const get = id => document.getElementById(id);
  const dialog = get('bid-confirmation');
  const dialogSend = get('bid-dialog-send');
  const dialogCancel = get('bid-dialog-cancel');
  const dialogError = get('bid-dialog-error');
  const receipt = get('bid-receipt');
  const broadcast = get('live-bid');
  const compact = matchMedia('(max-width: 47.999rem)');
  let broadcastTimer;
  let queuedBroadcast;
  let pendingBid;
  let receiptTimer;

  function add(parent, tag, value = '') {
    const element = document.createElement(tag);
    element.textContent = value;
    parent.append(element);
    return element;
  }

  const welcome = get('auction-welcome');
  const welcomeStart = get('auction-welcome-start');
  const room = add(root, 'div');
  let welcomeShown = false;
  let rulesOpen = false;
  const title = add(room, 'h1');
  title.tabIndex = -1;
  add(title, 'span', 'Black Elite');
  title.append(' Auction');
  const tabs = add(room, 'nav');
  tabs.className = 'dd-auction-tabs';
  tabs.setAttribute('aria-label', 'Auction sections');
  const notice = add(room, 'p');
  notice.className = 'dd-auction-notice';
  notice.setAttribute('role', 'status');
  const content = add(room, 'section');
  content.className = 'dd-auction-content';
  root.append(dialog, receipt, broadcast);

  function showWelcome() {
    if (welcomeShown) return;
    welcomeShown = true;
    room.inert = true;
    room.classList.add('dd-auction-room-muted');
    welcome.hidden = false;
    welcomeStart.focus({preventScroll:true});
  }

  function dismissWelcome() {
    if (welcome.hidden) return;
    welcome.hidden = true;
    room.inert = false;
    room.classList.remove('dd-auction-room-muted');
    title.focus({preventScroll:true});
  }

  welcomeStart.addEventListener('click', dismissWelcome);
  get('auction-welcome-close').addEventListener('click', dismissWelcome);
  welcome.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    dismissWelcome();
  });

  function renderEmpty() {
    const [heading, copy, symbol] = {
      Live: ['No auctions scheduled', 'Live and scheduled auctions will appear here.', ''],
      'My Bids': ['No bids yet', 'When you place a bid, you can track its status here.', '↗'],
      Watchlist: ['Your watchlist is empty', 'Save an auction to keep it here for easy access.', '♡'],
      'Won Auctions': ['No auction wins yet', 'Auctions you win and their payment details will appear here.', '♕'],
      History: ['No completed auctions yet', 'Closed auctions will appear here.', '◷'],
      Notifications: ['No auction notifications yet', 'Auction wins and outbid alerts will appear here.', '◇']
    }[tab];
    const card = add(content, 'section');
    card.className = 'dd-auction-empty';
    const mark = add(card, 'span', symbol);
    mark.className = 'dd-auction-empty-mark';
    mark.setAttribute('aria-hidden', 'true');
    if (tab === 'Live') {
      mark.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><path d="m14 3 7 7-4 4-7-7zM10 7l-4 4 7 7 4-4M12 12 3 21M14 21h8"/></svg>';
    }
    add(card, 'h2', heading);
    add(card, 'p', copy);
    if (tab === 'Live') {
      const guide = add(card, 'details');
      guide.className = 'dd-auction-guide';
      guide.open = rulesOpen;
      guide.addEventListener('toggle', () => { rulesOpen = guide.open; });
      add(guide, 'summary', 'How bidding works');
      const steps = add(guide, 'ol');
      add(steps, 'li', 'Open a live auction to see the current price and minimum bid.');
      add(steps, 'li', 'Review your amount and confirm your bid. Track its status in My Bids.');
      add(steps, 'li', 'If you win, check Won Auctions for the payment deadline and next steps.');
    } else {
      const live = add(card, 'button', 'View live auctions');
      live.onclick = () => {
        tab = 'Live';
        render();
        tabs.firstElementChild.focus({preventScroll:true});
      };
    }
  }
  compact.addEventListener('change', () => {
    for (const details of content.querySelectorAll('.dd-auto-bid')) details.open = !compact.matches;
  });

  for (const name of ['Live', 'My Bids', 'Watchlist', 'Won Auctions', 'History', 'Notifications']) {
    const button = add(tabs, 'button', name);
    button.onclick = () => {
      tab = name;
      render();
      if (compact.matches) button.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    };
  }

  function tick() {
    const now = Date.now() / 1000 + clockOffset;
    for (const timer of content.querySelectorAll('[data-end]')) {
      const left = Math.max(0, Math.ceil(Number(timer.dataset.end) - now));
      timer.textContent = left ? [
        Math.floor(left / 3600), Math.floor(left % 3600 / 60), left % 60
      ].map(number => String(number).padStart(2, '0')).join(':') : 'Awaiting results';
      const form = timer.closest('article').querySelector('form');
      if (form) form.querySelector('button').disabled = !left || saving || Number(form.dataset.minimum) > 1000000000;
    }
  }

  async function refresh() {
    if (updating || saving) return;
    updating = true;
    try {
      const response = await fetch('/api/vip/auctions', { cache: 'no-store' });
      if ([403, 404].includes(response.status)) {
        root.hidden = true;
        location.replace('/account.html');
        return;
      }
      if (!response.ok) throw Error('Unable to load auctions. Retrying…');
      const previous = data?.auctions;
      data = await response.json();
      queueBidBroadcast(previous, data.auctions);
      clockOffset = data.server_time - Date.now() / 1000;
      const editing = content.contains(document.activeElement) && document.activeElement.matches('input, .dd-auto-bid summary');
      if (!dialog.open && !editing) {
        render();
      } else {
        for (const timer of content.querySelectorAll('[data-end]')) {
          const auction = data.auctions.find(item => item.id === timer.dataset.auction);
          if (auction) {
            timer.dataset.end = auction.ends_at;
            const card = timer.closest('article');
            paintBidSummary(auction, card.querySelector('.dd-bid-summary'));
            const form = card.querySelector('form');
            if (form) updateMinimum(form, minimumBid(auction));
          } else {
            timer.dataset.end = data.server_time;
          }
        }
        tick();
      }
    } catch (error) {
      notice.textContent = error.message;
      root.hidden = false;
    } finally {
      updating = false;
    }
  }

  async function submit(body) {
    if (saving) return;
    saving = true;
    tick();
    try {
      const response = await fetch('/api/vip/auctions', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const result = await response.json().catch(() => null);
      if (!response.ok && result?.error) throw Error(result.error);
      if (body.action === 'bid' && (!response.ok || result?.accepted !== true)) {
        throw new TypeError('Unconfirmed bid result');
      }
      if (!response.ok) throw Error('Unable to save.');
      notice.textContent = '';
      if (body.action !== 'bid') document.activeElement?.blur();
      return result;
    } catch (error) {
      if (body.action === 'bid' && dialog.open) {
        showBidError(error instanceof TypeError ? 'Couldn’t verify the result. Check My Bids before trying again.' : error.message);
      } else notice.textContent = error.message;
    } finally {
      saving = false;
      tick();
      refresh();
    }
  }

  function minimumBid(auction) {
    if (auction.highest_centavos == null) return auction.starting_centavos;
    return auction.highest_centavos + (auction.leading ? 0 : auction.increment_centavos);
  }

  function updateMinimum(form, minimum) {
    if (form.dataset.minimum === String(minimum)) return;
    form.dataset.minimum = minimum;
    const note = form.closest('.dd-auction-listing').querySelector('.dd-bid-minimum');
    note.textContent = minimum > 1000000000 ? 'Bidding limit reached' : money(minimum);
  }

  function amountField(form, label, value = null) {
    const wrapper = add(form, 'label', label);
    const input = add(wrapper, 'input');
    input.type = 'text';
    input.inputMode = 'decimal';
    input.maxLength = 14;
    input.required = value !== null;
    if (value !== null) input.value = String(value / 100);
    return input;
  }

  function parseAmount(value) {
    const text = value.trim();
    if (!/^(?:(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?|\.\d{1,2})$/.test(text)) return NaN;
    const cents = Math.round(Number(text.replaceAll(',', '')) * 100);
    return cents <= 1000000000 ? cents : NaN;
  }

  function paintBidSummary(auction, summary) {
    const hasBid = auction.highest_centavos != null;
    const [label, amount, bidder] = summary.children;
    const content = [
      hasBid ? (auction.status === 'closed' ? 'Highest bid' : 'Current highest bid') : 'Starting bid',
      money(auction.highest_centavos ?? auction.starting_centavos),
      auction.bidder_alias
        ? 'Leading bidder · ' + auction.bidder_alias + (auction.leading ? ' (you)' : '')
        : 'No bids yet'
    ];
    [label, amount, bidder].forEach((element, index) => {
      if (element.textContent !== content[index]) element.textContent = content[index];
    });
  }

  function listing(auction, card) {
    card.className = 'dd-auction-listing';
    const product = add(card, 'div');
    product.className = 'dd-listing-product';
    const heading = add(product, 'header');
    heading.className = 'dd-listing-heading';
    add(heading, 'h2', auction.title);
    const watching = data.watchlist.includes(auction.id);
    if (auction.status !== 'closed' || tab === 'Watchlist') {
      const watch = add(heading, 'button', watching ? 'Remove from watchlist' : 'Watch auction');
      watch.className = 'dd-auction-watch';
      watch.onclick = () => submit({ action: watching ? 'unwatch' : 'watch', auction_id: auction.id });
    }

    const bidding = add(card, 'div');
    bidding.className = 'dd-listing-bidding';
    const summary = add(bidding, 'div');
    summary.className = 'dd-bid-summary';
    summary.setAttribute('aria-live', 'polite');
    summary.setAttribute('aria-atomic', 'true');
    add(summary, 'span').className = 'dd-bid-label';
    add(summary, 'strong').className = 'dd-bid-amount';
    add(summary, 'span').className = 'dd-bid-leader';
    paintBidSummary(auction, summary);
    const media = add(product, 'div');
    media.className = 'dd-auction-media';
    if (auction.image_url === '/api/vip/auctions?photo=' + encodeURIComponent(auction.id)) {
      card.classList.add('has-photo');
      const image = add(media, 'img');
      image.alt = auction.title;
      image.loading = 'lazy';
      image.src = auction.image_url;
    }
    add(media, 'p', auction.description);
    if (auction.status === 'closed' || auction.starts_at > data.server_time) {
      const controls = add(bidding, 'div');
      controls.className = 'dd-auction-controls';
      add(controls, 'p', auction.status === 'closed' ? 'Closed ' + date(auction.ends_at) : 'Opens ' + date(auction.starts_at));
      return;
    }
    card.classList.add('dd-auction-open');
    const clock = add(bidding, 'div');
    clock.className = 'dd-auction-clock';
    const countdown = add(clock, 'div');
    add(countdown, 'span', 'Time remaining');
    const timer = add(countdown, 'strong');
    timer.className = 'dd-auction-timer';
    timer.dataset.end = auction.ends_at;
    timer.dataset.auction = auction.id;
    const minimum = minimumBid(auction);
    const minimumGroup = add(clock, 'div');
    minimumGroup.id = 'bid-minimum-' + auction.id;
    add(minimumGroup, 'span', 'Minimum bid');
    const minimumNote = add(minimumGroup, 'strong');
    minimumNote.className = 'dd-bid-minimum';
    if (minimum > 1000000000) {
      minimumNote.textContent = 'Bidding limit reached';
      return;
    }
    const controls = add(bidding, 'div');
    controls.className = 'dd-auction-controls';
    const form = add(controls, 'form');
    const bid = amountField(form, 'Bid amount (PHP)', minimum);
    bid.setAttribute('aria-describedby', minimumGroup.id);
    const autoBid = add(form, 'details');
    autoBid.className = 'dd-auto-bid';
    autoBid.open = !compact.matches;
    add(autoBid, 'summary', 'Auto Bid · Private maximum');
    const maximum = amountField(autoBid, 'Auto Bid maximum (PHP, private)');
    updateMinimum(form, minimum);
    const warning = add(form, 'p');
    warning.className = 'dd-bid-error';
    warning.setAttribute('role', 'alert');
    warning.hidden = true;
    function warn(message, input) {
      warning.textContent = message;
      warning.hidden = false;
      input?.focus();
    }
    form.oninput = () => { warning.hidden = true; };
    add(form, 'button', 'Place bid').className = 'dd-place-bid';
    form.onsubmit = event => {
      event.preventDefault();
      warning.hidden = true;
      const amount = parseAmount(bid.value);
      const limit = maximum.value.trim() ? parseAmount(maximum.value) : amount;
      if (!Number.isSafeInteger(amount) || !Number.isSafeInteger(limit)) {
        const invalidField = Number.isSafeInteger(amount) ? maximum : bid;
        if (invalidField === maximum) autoBid.open = true;
        warn('Enter a peso amount up to ' + money(1000000000) + ' with no more than two decimal places.', invalidField);
        return;
      }
      const bidRequest = {
        action: 'bid', auction_id: auction.id, amount_centavos: amount,
        maximum_centavos: limit, confirmed: true
      };
      const error = validateBid(bidRequest);
      if (error) {
        warn(error, bid);
        return;
      }
      openBidDialog(bidRequest, auction.title, bid);
    };
  }

  function validateBid(body) {
    const current = data.auctions.find(item => item.id === body.auction_id);
    if (!current || current.ends_at <= Date.now() / 1000 + clockOffset) return 'This auction has closed.';
    if (!Number.isSafeInteger(body.amount_centavos) || body.amount_centavos < minimumBid(current)) {
      return 'Enter at least ' + money(minimumBid(current)) + ' to place a bid.';
    }
    if (!Number.isSafeInteger(body.maximum_centavos) || body.maximum_centavos < body.amount_centavos) {
      return 'Your Auto Bid maximum must cover your bid.';
    }
    return '';
  }

  function showBidError(message) {
    dialogError.textContent = message;
    dialogError.hidden = !message;
  }

  function queueBidBroadcast(previous, current) {
    if (!previous) return;
    const prior = new Map(previous.map(auction => [auction.id, auction]));
    const changed = current.filter(auction => {
      const before = prior.get(auction.id);
      return before && auction.bidder_alias && auction.highest_centavos != null
        && (auction.highest_centavos !== before.highest_centavos || auction.bidder_alias !== before.bidder_alias);
    });
    if (!changed.length) return;
    queuedBroadcast = changed[0];
    playBroadcast();
  }

  function hideBroadcast() {
    clearTimeout(broadcastTimer);
    broadcast.hidden = true;
    broadcast.classList.remove('dd-live-bid-exit', 'dd-live-bid-top');
  }

  function positionBroadcast() {
    if (broadcast.hidden) return;
    broadcast.classList.remove('dd-live-bid-top');
    if (compact.matches) return;
    const style = getComputedStyle(broadcast);
    const bottom = innerHeight - Number.parseFloat(style.bottom);
    const right = innerWidth - Number.parseFloat(style.insetInlineEnd);
    const top = bottom - broadcast.offsetHeight;
    const left = right - broadcast.offsetWidth;
    const overlaps = [...content.querySelectorAll('.dd-auction-controls form')].some(form => {
      const rect = form.getBoundingClientRect();
      return rect.top < bottom && rect.bottom > top && rect.left < right && rect.right > left;
    });
    if (overlaps) broadcast.classList.add('dd-live-bid-top');
  }

  window.addEventListener('scroll', positionBroadcast, { passive: true });
  window.addEventListener('resize', positionBroadcast);

  function playBroadcast() {
    if (!queuedBroadcast || dialog.open || !receipt.hidden || !broadcast.hidden || saving) return;
    const auction = data.auctions.find(item => item.id === queuedBroadcast.id);
    queuedBroadcast = null;
    if (!auction) return;
    get('live-bid-leader').textContent = auction.bidder_alias + ' leads';
    get('live-bid-item').textContent = auction.title;
    get('live-bid-price').textContent = money(auction.highest_centavos);
    broadcast.hidden = false;
    positionBroadcast();
    broadcastTimer = setTimeout(() => {
      broadcast.classList.add('dd-live-bid-exit');
      broadcastTimer = setTimeout(() => {
        hideBroadcast();
        playBroadcast();
      }, 240);
    }, 4500);
  }

  function closeReceipt() {
    clearTimeout(receiptTimer);
    receipt.hidden = true;
    playBroadcast();
  }

  function showReceipt({ body, title }, result) {
    clearTimeout(receiptTimer);
    hideBroadcast();
    get('bid-receipt-amount').textContent = money(body.amount_centavos);
    get('bid-receipt-item').textContent = title;
    get('bid-receipt-status').textContent = result.leading ? 'You’re leading' : 'Another bidder is leading';
    receipt.classList.toggle('dd-receipt-leading', Boolean(result.leading));
    receipt.hidden = false;
    receiptTimer = setTimeout(closeReceipt, 12000);
  }

  function openBidDialog(body, title, input) {
    clearTimeout(receiptTimer);
    receipt.hidden = true;
    hideBroadcast();
    notice.textContent = '';
    pendingBid = { body, title, input };
    dialog.returnValue = '';
    get('bid-dialog-item').textContent = title;
    get('bid-dialog-amount').textContent = money(body.amount_centavos);
    get('bid-dialog-limit-row').hidden = body.maximum_centavos === body.amount_centavos;
    get('bid-dialog-limit').textContent = money(body.maximum_centavos);
    showBidError('');
    dialog.showModal();
  }

  get('bid-receipt-dismiss').onclick = closeReceipt;
  dialogCancel.onclick = () => dialog.close('cancelled');
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    if (!saving) dialog.close('cancelled');
  });
  dialog.addEventListener('close', () => {
    const previous = pendingBid;
    pendingBid = null;
    if (dialog.returnValue === 'cancelled' && previous?.input.isConnected) {
      previous.input.focus({ preventScroll: true });
    } else {
      render();
    }
    playBroadcast();
  });
  dialogSend.onclick = async () => {
    if (!pendingBid || saving) return;
    const bid = pendingBid;
    const error = validateBid(bid.body);
    if (error) {
      showBidError(error);
      return;
    }
    showBidError('');
    dialogSend.disabled = dialogCancel.disabled = true;
    dialogSend.textContent = 'Placing bid…';
    try {
      const result = await submit(bid.body);
      if (!result) return;
      dialog.close('accepted');
      showReceipt(bid, result);
    } finally {
      dialogSend.disabled = dialogCancel.disabled = false;
      dialogSend.textContent = 'Confirm bid';
    }
  };

  function render() {
    if (!data) return;
    const { server_time, ...sections } = data;
    const view = JSON.stringify([tab, sections, sections.auctions.map(auction => auction.starts_at <= server_time)]);
    if (view === renderedData) return;
    renderedData = view;
    root.hidden = false;
    const unread = data.notifications.filter(item => !item.read_at).length;
    for (const button of tabs.children) {
      button.dataset.tab ||= button.textContent;
      button.setAttribute('aria-pressed', String(button.dataset.tab === tab));
      if (button.dataset.tab === 'Notifications') button.textContent = unread ? 'Notifications (' + unread + ')' : 'Notifications';
    }
    const entries = {
      Live: data.auctions,
      Watchlist: [...data.auctions, ...data.history].filter(item => data.watchlist.includes(item.id)),
      'My Bids': data.bids,
      'Won Auctions': data.won,
      History: data.history,
      Notifications: data.notifications
    }[tab];
    content.replaceChildren();
    if (!entries.length) renderEmpty();
    for (const item of entries) {
      const card = add(content, 'article');
      if (tab === 'Won Auctions') {
        card.className = 'dd-auction-winner';
        const crown = add(card, 'div', '♛');
        crown.className = 'dd-winner-crown';
        crown.setAttribute('aria-hidden', 'true');
        add(card, 'h2', 'You won ' + item.title);
        add(card, 'strong', money(item.highest_centavos));
        if (item.payment_status === 'paid') add(card, 'p', 'Payment received');
        else if (item.payment_status === 'expired') add(card, 'p', 'Payment deadline passed');
        else {
          add(card, 'p', 'Payment due ' + date(item.payment_due_at));
          add(card, 'a', 'Contact DONEDEAL to arrange payment').href = '/support.html';
        }
      } else {
        if (tab === 'My Bids') {
          add(card, 'h2', item.title);
          add(card, 'strong', money(item.amount_centavos));
          add(card, 'p', item.status === 'live' ? (item.leading ? 'Leading bidder' : 'Outbid') : 'Auction ' + item.status);
        } else if (tab === 'Notifications') {
          add(card, 'h2', item.title);
          add(card, 'p', item.kind === 'won' ? 'You won this auction.' : 'You were outbid.');
          add(card, 'p', date(item.created_at));
          if (!item.read_at) add(card, 'button', 'Mark as read').onclick = () => submit({ action: 'read_notification', id: item.id });
        } else listing(item, card);
      }
    }
    tick();
    showWelcome();
  }

  refresh();
  setInterval(tick, 250);
  setInterval(() => {
    if (!document.hidden) refresh();
  }, 5000);
})();
