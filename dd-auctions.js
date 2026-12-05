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

  function add(parent, tag, value = '') {
    const element = document.createElement(tag);
    element.textContent = value;
    parent.append(element);
    return element;
  }

  add(root, 'h1', 'Black Elite Bidding');
  const tabs = add(root, 'nav');
  tabs.setAttribute('aria-label', 'Auction sections');
  const notice = add(root, 'p');
  notice.setAttribute('role', 'status');
  const content = add(root, 'section');
  for (const name of ['Live', 'My Bids', 'Watchlist', 'Won Auctions', 'History', 'Notifications']) {
    const button = add(tabs, 'button', name);
    button.onclick = () => {
      tab = name;
      render();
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
      if (form) form.querySelector('button').disabled = !left || saving;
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
      data = await response.json();
      clockOffset = data.server_time - Date.now() / 1000;
      if (!content.contains(document.activeElement) || !document.activeElement.matches('input')) {
        render();
      } else {
        for (const timer of content.querySelectorAll('[data-end]')) {
          const auction = data.auctions.find(item => item.id === timer.dataset.auction);
          if (auction) timer.dataset.end = auction.ends_at;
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
      const result = await response.json();
      if (!response.ok) throw Error(result.error || 'Unable to save.');
      notice.textContent = body.action === 'bid'
        ? (result.leading ? 'Bid accepted. You’re leading.' : 'Bid accepted. Another bidder is leading.')
        : '';
      document.activeElement?.blur();
      return true;
    } catch (error) {
      notice.textContent = error.message;
    } finally {
      saving = false;
      tick();
      refresh();
    }
  }

  function amountField(form, label, value, required) {
    const wrapper = add(form, 'label', label);
    const input = add(wrapper, 'input');
    input.type = 'number';
    input.step = '0.01';
    input.min = String(value / 100);
    input.max = '10000000';
    input.required = required;
    if (required) input.value = String(value / 100);
    return input;
  }

  function listing(auction, card) {
    if (auction.image_url === '/api/vip/auctions?photo=' + encodeURIComponent(auction.id)) {
      const image = add(card, 'img');
      image.alt = auction.title;
      image.loading = 'lazy';
      image.src = auction.image_url;
    }
    add(card, 'p', auction.description);
    add(card, 'strong', money(auction.highest_centavos ?? auction.starting_centavos));
    add(card, 'p', auction.bidder_alias ? 'Leading bidder · ' + auction.bidder_alias : 'Starting price');
    if (auction.status === 'closed') {
      add(card, 'p', 'Closed ' + date(auction.ends_at));
      if (tab === 'Watchlist') add(card, 'button', 'Remove from watchlist').onclick = () =>
        submit({ action: 'unwatch', auction_id: auction.id });
      return;
    }
    const watching = data.watchlist.includes(auction.id);
    add(card, 'button', watching ? 'Remove from watchlist' : 'Watch auction').onclick = () =>
      submit({ action: watching ? 'unwatch' : 'watch', auction_id: auction.id });
    if (auction.starts_at > data.server_time) {
      add(card, 'p', 'Opens ' + date(auction.starts_at));
      return;
    }
    const timer = add(card, 'strong');
    timer.className = 'dd-auction-timer';
    timer.dataset.end = auction.ends_at;
    timer.dataset.auction = auction.id;
    const highest = auction.highest_centavos;
    const minimum = highest == null ? auction.starting_centavos
      : auction.leading ? highest : highest + auction.increment_centavos;
    if (minimum > 1000000000) return;
    const form = add(card, 'form');
    const bid = amountField(form, 'Bid amount (PHP)', minimum, true);
    const maximum = amountField(form, 'Auto Bid maximum (PHP, private)', minimum, false);
    add(form, 'button', 'Place bid');
    form.onsubmit = event => {
      event.preventDefault();
      const amount = Math.round(Number(bid.value) * 100);
      const limit = maximum.value ? Math.round(Number(maximum.value) * 100) : amount;
      if (limit < amount) {
        notice.textContent = 'Your Auto Bid maximum must cover your bid.';
        return;
      }
      if (!confirm('Confirm your bid of ' + money(amount)
        + (limit > amount ? ' with a private maximum of ' + money(limit) : '') + '?')) return;
      submit({
        action: 'bid', auction_id: auction.id, amount_centavos: amount,
        maximum_centavos: limit, confirmed: true
      });
    };
  }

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
    if (!entries.length) add(content, 'p', 'Nothing here yet.');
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
        add(card, 'h2', item.title);
        if (tab === 'My Bids') {
          add(card, 'strong', money(item.amount_centavos));
          add(card, 'p', item.status === 'live' ? (item.leading ? 'Leading bidder' : 'Outbid') : 'Auction ' + item.status);
        } else if (tab === 'Notifications') {
          add(card, 'p', item.kind === 'won' ? 'You won this auction.' : 'You were outbid.');
          add(card, 'p', date(item.created_at));
          if (!item.read_at) add(card, 'button', 'Mark as read').onclick = () => submit({ action: 'read_notification', id: item.id });
        } else listing(item, card);
      }
    }
    tick();
  }

  refresh();
  setInterval(tick, 250);
  setInterval(() => {
    if (!document.hidden) refresh();
  }, 5000);
})();
