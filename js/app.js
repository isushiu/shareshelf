// ShareShelf prototype – screens and logic
// Hash router: #/home, #/browse?cat=study, #/item/i1, #/booking/b2 ...

const $view = document.getElementById('view');
const $top = document.getElementById('topbar');
const $tabs = document.getElementById('tabbar');

/* ================= helpers ================= */

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FULL_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function toDate(iso) { return new Date(iso.length === 10 ? iso + 'T00:00:00' : iso); }
function fmtDate(iso) { const d = toDate(iso); return `${d.getDate()} ${MONTHS[d.getMonth()]}`; }
function fmtDay(iso) { const d = toDate(iso); return `${WEEKDAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}`; }
function fmtRange(a, b) { return a === b ? fmtDate(a) : `${fmtDate(a)} – ${fmtDate(b)}`; }
function today() { return localDate(); }
function addDays(iso, n) { const d = toDate(iso); d.setDate(d.getDate() + n); return localDate(d); }
function daysBetween(a, b) { return Math.round((toDate(b) - toDate(a)) / 86400000); }
function timeAgo(iso) {
  const m = Math.floor((Date.now() - new Date(iso)) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return m + ' min ago';
  const h = Math.floor(m / 60);
  if (h < 24) return h + (h === 1 ? ' hour ago' : ' hours ago');
  const d = Math.floor(h / 24);
  return d === 1 ? 'yesterday' : d + ' days ago';
}
function relDay(iso) {
  const n = daysBetween(today(), iso);
  if (n === 0) return 'today';
  if (n === 1) return 'tomorrow';
  if (n === -1) return 'yesterday';
  return fmtDay(iso);
}

const AVATAR_COLORS = ['#405C50', '#8E554B', '#56656F', '#77674F', '#4D6B63', '#7A5C68'];
function avatar(user, size = '') {
  const initials = user.name.split(' ').map(w => w[0]).slice(0, 2).join('');
  const color = AVATAR_COLORS[parseInt(user.id.replace(/\D/g, '') || '0', 36) % AVATAR_COLORS.length];
  return `<span class="avatar ${size}" style="background:${color}" aria-hidden="true">${esc(initials)}</span>`;
}
function firstName(u) { return u.nick || u.name.split(' ')[0]; }
function shortName(u) { const p = u.name.split(' '); return p[0] + (p[1] ? ' ' + p[1][0] + '.' : ''); }
function shortLoc(l) { return (l || '').replace(' (rented house)', ''); }

function cat(id) { return CATEGORIES.find(c => c.id === id) || CATEGORIES[0]; }

// Photo order: uploaded photo → img/items/<id>.png (cut-out) → img/items/<id>.jpg → silhouette
function pic(it, cls = '') {
  let img = '';
  if (it.photo) img = `<img src="${it.photo}" alt="${esc(it.name)}" onload="photoLoaded(this)">`;
  else if (/^i\d+$/.test(it.id || "")) {   // demo items only
    img = `<img src="img/items/${it.id}.png" alt="${esc(it.name)}" loading="lazy" onload="photoLoaded(this)" onerror="photoMissing(this)">`;
  }
  return `<div class="pic ${cls}">${silhouette(it)}${img}</div>`;
}
function photoLoaded(img) {
  img.parentNode.classList.add('has-img');
  if (/\.png$/i.test(img.src)) img.classList.add('cut');   // background removed: show whole item
}
function photoMissing(img) {
  if (img.src.endsWith('.png')) img.src = img.src.replace(/\.png$/, '.jpg');
  else img.remove();
}

function unitText(it) { return it.unit === 'day' ? '/ day' : 'per borrow'; }
function priceHTML(it) {
  return it.type === 'free'
    ? '<span class="price free">Free</span>'
    : `<span class="price">RM${it.price} <small>${unitText(it)}</small></span>`;
}
function costOf(it, days) {
  if (it.type === 'free') return 0;
  return it.unit === 'day' ? it.price * days : it.price;
}

/* ---- availability (from bookings, not a fixed status) ---- */
function bookedDays(itemId) {
  const set = new Set();
  Store.db.bookings
    .filter(b => b.itemId === itemId && ['approved', 'collected'].includes(b.status))
    .forEach(b => {
      // an item that is still out after its return date stays blocked until it comes back
      const last = b.status === 'collected' && b.end < today() ? today() : b.end;
      for (let d = b.start; d <= last; d = addDays(d, 1)) set.add(d);
    });
  return set;
}
function rangeIsFree(itemId, a, b) {
  const set = bookedDays(itemId);
  for (let d = a; d <= b; d = addDays(d, 1)) if (set.has(d)) return false;
  return true;
}
function nextFree(it) {
  const set = bookedDays(it.id);
  let d = today();
  for (let i = 0; i < 90; i++, d = addDays(d, 1)) if (!set.has(d)) return d;
  return null;
}
function withBorrower(itemId) {
  return Store.db.bookings.find(b => b.itemId === itemId && b.status === 'collected');
}
function availHTML(it) {
  if (it.status === 'paused') return '<span class="avail">Paused by owner</span>';
  const n = nextFree(it);
  if (n === today()) return '<span class="avail now">Free today</span>';
  return `<span class="avail later">Free from ${fmtDate(n)}</span>`;
}

const STATUS_LABEL = {
  requested: 'Waiting for reply', approved: 'Approved', rejected: 'Declined', cancelled: 'Cancelled',
  collected: 'Borrowed', returned: 'Completed'
};
function isOverdue(b) { return b.status === 'collected' && today() > b.end; }
function statusTag(b) {
  if (isOverdue(b)) return '<span class="tag overdue">Overdue</span>';
  return `<span class="tag ${b.status}">${STATUS_LABEL[b.status]}</span>`;
}

let toastTimer;
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
}

function openSheet(html) {
  const s = document.getElementById('sheet');
  s.innerHTML = html;
  s.classList.add('open');
  document.getElementById('sheet-backdrop').classList.add('open');
  return s;
}
function closeSheet() {
  stopScanner();
  document.getElementById('sheet').classList.remove('open');
  document.getElementById('sheet-backdrop').classList.remove('open');
}
document.getElementById('sheet-backdrop').onclick = closeSheet;
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });

// Shrink photos before saving so localStorage does not fill up
function readPhoto(file, maxSize = 900) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) return reject(new Error('That file is not a photo. Use a JPG or PNG.'));
    if (file.size > 15 * 1024 * 1024) return reject(new Error('Photo is over 15 MB. Try a smaller one.'));
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.72));
      };
      img.onerror = () => reject(new Error('Could not read this photo.'));
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function go(hash) { location.hash = hash; }
function back(fallback) { if (history.length > 1) history.back(); else go(fallback); }

/* ================= layout ================= */

// opts.title → on phones, a back bar replaces the main header
function setTop(opts = {}) {
  const me = Store.me();
  const sub = opts.title !== undefined;
  $top.className = 'topbar' + (sub ? ' has-sub' : '');
  if (!me) {
    $top.innerHTML = `<div class="wrap hdr-main"><a class="brand" href="#/login"><img src="img/logo.svg" alt="">ShareShelf</a></div>`;
    return;
  }
  const unread = Store.unread(me.id);
  const unreadMsg = Store.unreadMessages(me.id);
  const count = n => n > 9 ? '9+' : n;
  const h = location.hash;
  const q = h.startsWith('#/browse') ? new URLSearchParams(h.split('?')[1] || '').get('q') || '' : '';
  const nav = (href, label) => `<a href="${href}" class="${h.startsWith(href) ? 'on' : ''}">${label}</a>`;
  $top.innerHTML = `
    <div class="wrap hdr-main">
      <a class="brand" href="#/home"><img src="img/logo.svg" alt="">ShareShelf</a>
      <form class="hdr-search desk" id="hs" role="search">${icon('search', 18)}<input name="q" value="${esc(q)}" placeholder="Search for a tripod, iron, rice cooker…" aria-label="Search items"></form>
      <nav class="hdr-nav desk">${nav('#/browse', 'Browse')}${nav('#/add', 'Lend an item')}${nav('#/activity', 'Activity')}<a href="#/chats" class="${h.startsWith('#/chat') ? 'on' : ''}">Messages${unreadMsg ? `<span class="count">${count(unreadMsg)}</span>` : ''}</a></nav>
      <div class="hdr-icons">
        <a class="icon-btn mob" href="#/chats" aria-label="Messages${unreadMsg ? `, ${unreadMsg} unread` : ''}">${icon('chat')}${unreadMsg ? `<span class="dot">${count(unreadMsg)}</span>` : ''}</a>
        <a class="icon-btn" href="#/notifications" aria-label="Notifications">${icon('bell')}${unread ? `<span class="dot">${unread}</span>` : ''}</a>
        <a class="hdr-me desk" href="#/profile" aria-label="Your profile">${avatar(me, 'sm')}</a>
      </div>
    </div>
    ${sub ? `<div class="hdr-sub mob"><button class="icon-btn" id="hdr-back" aria-label="Back">${icon('back')}</button><h1>${esc(opts.title)}</h1></div>` : ''}`;
  document.getElementById('hs').onsubmit = e => {
    e.preventDefault();
    go('#/browse?q=' + encodeURIComponent(e.target.q.value.trim()));
  };
  if (sub) document.getElementById('hdr-back').onclick = () => back(opts.back || '#/home');
}

function setTabs(active) {
  document.body.classList.toggle('no-tabs', !active);
  document.body.classList.remove('has-mbar');
  $tabs.classList.toggle('hidden', !active);
  if (!active) { $tabs.innerHTML = ''; return; }
  const t = (id, ic, label, cls = '') =>
    `<a href="#/${id}" class="${active === id ? 'on' : ''} ${cls}" ${active === id ? 'aria-current="page"' : ''}>${icon(ic, 22)}<span>${label}</span></a>`;
  $tabs.innerHTML =
    t('home', 'home', 'Home') +
    t('browse', 'search', 'Browse') +
    t('add', 'plus', 'Lend', 'add') +
    t('activity', 'list', 'Activity') +
    t('profile', 'user', 'Profile');
}

function crumb(label, fallback) {
  return `<button class="crumb desk" onclick="back('${fallback}')">${icon('back', 16)} ${esc(label)}</button>`;
}

/* ================= date picker (used on item page and in filters) ================= */

function mountCal(el, o) {
  let start = o.start || null, end = o.end || null;
  const booked = o.booked || new Set();
  const now = new Date();
  const minMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const maxMonth = new Date(now.getFullYear(), now.getMonth() + 3, 1);
  let view = start ? toDate(start) : new Date();
  view = new Date(view.getFullYear(), view.getMonth(), 1);

  function render() {
    const y = view.getFullYear(), m = view.getMonth(), t = today();
    const offset = (new Date(y, m, 1).getDay() + 6) % 7;   // weeks start on Monday
    const daysIn = new Date(y, m + 1, 0).getDate();
    let cells = '<span></span>'.repeat(offset);
    for (let d = 1; d <= daysIn; d++) {
      const iso = localDate(new Date(y, m, d));
      const past = iso < t, bk = booked.has(iso);
      const cls = ['d'];
      if (past) cls.push('past');
      if (bk && !past) cls.push('booked');
      if (iso === t) cls.push('today');
      if (iso === start || iso === end) cls.push('sel');
      if (start && end && iso > start && iso < end) cls.push('in');
      cells += `<button type="button" class="${cls.join(' ')}" data-d="${iso}" ${past || bk ? 'disabled' : ''} aria-label="${fmtDay(iso)}${bk ? ', booked' : ''}">${d}</button>`;
    }
    el.innerHTML = `
      <div class="cal">
        <div class="cal-top">
          <button type="button" class="icon-btn sm" data-nav="-1" ${view <= minMonth ? 'disabled' : ''} aria-label="Previous month">${icon('back', 16)}</button>
          <b>${FULL_MONTHS[m]} ${y}</b>
          <button type="button" class="icon-btn sm" data-nav="1" ${view >= maxMonth ? 'disabled' : ''} aria-label="Next month">${icon('back', 16, 'flip')}</button>
        </div>
        <div class="cal-grid wk">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(x => `<span>${x}</span>`).join('')}</div>
        <div class="cal-grid">${cells}</div>
      </div>`;
    el.querySelectorAll('[data-nav]').forEach(b => b.onclick = () => { view = new Date(y, m + Number(b.dataset.nav), 1); render(); });
    el.querySelectorAll('[data-d]').forEach(b => b.onclick = () => pick(b.dataset.d));
  }

  function pick(d) {
    let err = '';
    if (!start || end || d < start) { start = d; end = null; }
    else {
      let clash = null;
      for (let x = start; x <= d; x = addDays(x, 1)) if (booked.has(x)) { clash = x; break; }
      const len = daysBetween(start, d) + 1;
      if (clash) { err = `${fmtDate(clash)} is already booked. Choose dates before or after it.`; start = d; end = null; }
      else if (o.maxDays && len > o.maxDays) { err = `The owner lends this for up to ${o.maxDays} day${o.maxDays > 1 ? 's' : ''} at a time.`; start = d; end = null; }
      else end = d;
    }
    render();
    o.onChange && o.onChange(start, end, err);
  }

  render();
  return { clear() { start = end = null; render(); o.onChange && o.onChange(null, null, ''); } };
}

/* ================= auth ================= */

const DEMO_HINTS = {
  u1: 'Has a request waiting for approval and an iron due back',
  u4: 'Lives off campus, lends a projector and tripod',
  u3: 'Lends a rice cooker and power bank',
  u2: 'Lends a calculator, iron and graduation robe',
  u6: 'New lender in Kolej Mawar'
};

function viewLogin() {
  setTop(); setTabs(null);
  $view.innerHTML = `
    <div class="wrap auth">
      <section class="auth-intro">
        <p class="eyebrow">For UiTM students</p>
        <h1>Borrow it from someone on campus.</h1>
        <p>A calculator for exam week, a tripod for one presentation, a rice cooker for the semester. List what you already have, borrow what you only need for a while. Free, or a few ringgit.</p>
        <ol class="how">
          <li><b>Pick dates and send a request</b>You see the price, deposit and pickup point before you ask.</li>
          <li><b>Meet at the pickup point</b>The owner scans the QR on your phone, so both of you have a record of the handover.</li>
          <li><b>Return it and rate each other</b>Ratings and on-time returns show up on your profile.</li>
        </ol>
      </section>

      <section class="auth-card">
        <h2>Log in</h2>
        <form id="f" novalidate>
          <label class="field"><span>UiTM email</span>
            <input class="input" name="email" type="email" autocomplete="email" placeholder="2025xxxxxx@student.uitm.edu.my"></label>
          <label class="field"><span>Password</span>
            <input class="input" name="pw" type="password" autocomplete="current-password"></label>
          <p class="err" id="err"></p>
          <button class="btn block" style="margin-top:6px">Log in</button>
        </form>
        <p class="small muted" style="text-align:center;margin:14px 0 0">New here? <a href="#/register" style="color:var(--green-d);font-weight:650">Create an account</a></p>

        <div class="demo">
          <p class="h-sm">Prototype demo accounts</p>
          ${['u1', 'u4', 'u3', 'u2', 'u6'].map(id => Store.user(id)).filter(Boolean).map(u => `
            <button data-id="${u.id}">${avatar(u, 'sm')}<div><b>${esc(u.name)}</b> <span class="muted small">· ${esc(shortLoc(u.location))}</span><small>${DEMO_HINTS[u.id] || ''}</small></div></button>`).join('')}
        </div>
      </section>
    </div>
    <div class="auth-art" aria-hidden="true"></div>
    `;

  document.getElementById('f').onsubmit = e => {
    e.preventDefault();
    const err = document.getElementById('err');
    const email = e.target.email.value.trim();
    if (!email || !e.target.pw.value) { err.textContent = 'Enter your UiTM email and password.'; return; }
    const u = Store.userByEmail(email);
    if (!u) { err.textContent = "We couldn't find an account with that email. Check for typos, or create an account."; return; }
    login(u.id);
  };
  $view.querySelectorAll('.demo button').forEach(b => b.onclick = () => login(b.dataset.id));
}

function login(id) {
  Store.db.session = id;
  Store.save();
  checkReminders();
  go('#/home');
}

function viewRegister() {
  setTop(); setTabs(null);
  $view.innerHTML = `
    <div class="wrap narrow" style="max-width:520px">
      ${crumb('Back to log in', '#/login')}
      <h1 class="page-title sm">Create your account</h1>
      <p class="muted" style="margin:6px 0 22px">Only UiTM email addresses can sign up. We'll send a link to confirm the email is yours.</p>
      <form id="f" novalidate>
        <label class="field"><span>Full name</span><input class="input" name="name" autocomplete="name"></label>
        <label class="field"><span>UiTM email</span>
          <input class="input" name="email" type="email" placeholder="2025xxxxxx@student.uitm.edu.my">
          <small>@student.uitm.edu.my or @isiswa.uitm.edu.my</small></label>
        <label class="field"><span>Where do you stay?</span>
          <select class="input" name="location">${LOCATIONS.map(l => `<option>${l}</option>`).join('')}</select>
          <small>Used to show items near you. Other students only see the college or area.</small></label>
        <label class="field"><span>Phone number</span><input class="input" name="phone" inputmode="tel" placeholder="01x-xxx xxxx">
          <small>Shared with the other person only after a request is approved.</small></label>
        <label class="field"><span>Password</span><input class="input" name="pw" type="password" autocomplete="new-password">
          <small>At least 8 characters.</small></label>
        <p class="err" id="err"></p>
        <button class="btn block" style="margin-top:6px">Create account</button>
      </form>
    </div>`;

  document.getElementById('f').onsubmit = e => {
    e.preventDefault();
    const f = e.target;
    const err = document.getElementById('err');
    const email = f.email.value.trim();
    f.querySelectorAll('.bad').forEach(x => x.classList.remove('bad'));
    const bad = (el, msg) => { el.classList.add('bad'); el.focus(); err.textContent = msg; };
    if (!f.name.value.trim()) return bad(f.name, 'Enter your name.');
    if (!/@(student\.|isiswa\.)?uitm\.edu\.my$/i.test(email)) return bad(f.email, 'Use your UiTM email address.');
    if (Store.userByEmail(email)) return bad(f.email, 'This email already has an account. Log in instead.');
    if (f.pw.value.length < 8) return bad(f.pw, 'Password needs at least 8 characters.');

    // Prototype: passwords are not stored. The full version uses Firebase Authentication.
    const u = Store.addUser({ name: f.name.value.trim(), email, location: f.location.value, phone: f.phone.value.trim() });
    openSheet(`
      <h3>Check your UiTM inbox</h3>
      <p class="lead">We sent a confirmation link to <b>${esc(email)}</b>. Open it to finish signing up.</p>
      <p class="small muted">Prototype only: the email is not really sent. Tap below to continue as if you clicked the link.</p>
      <button class="btn block" id="ok">I've confirmed my email</button>`);
    document.getElementById('ok').onclick = () => { closeSheet(); login(u.id); toast('Account created'); };
  };
}

/* ================= home ================= */

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 19 ? 'Good afternoon' : 'Good evening';
}

function homeTasks(me) {
  const out = [];
  Store.db.bookings.forEach(b => {
    const it = Store.item(b.itemId);
    if (!it) return;
    const name = esc(it.name);
    if (b.borrowerId === me.id && b.status === 'collected') {
      const owner = Store.user(b.ownerId);
      const days = daysBetween(today(), b.end);
      if (isOverdue(b)) out.push({ cls: 'bad', ic: 'clock', text: `<b>${name}</b> was due back ${relDay(b.end)}. Return it to ${esc(firstName(owner))} as soon as you can.`, link: b.id, go: 'View' });
      else if (days <= 2) out.push({ cls: 'warn', ic: 'clock', text: `Return <b>${name}</b> to ${esc(firstName(owner))} by ${relDay(b.end)}.`, link: b.id, go: 'View' });
    }
    if (b.borrowerId === me.id && b.status === 'approved') {
      const owner = Store.user(b.ownerId);
      out.push({ cls: '', ic: 'qr', text: `Collect <b>${name}</b> from ${esc(firstName(owner))} ${relDay(b.start)}. Show your QR at pickup.`, link: b.id, go: 'Show QR' });
    }
    if (b.ownerId === me.id && b.status === 'requested') {
      const u = Store.user(b.borrowerId);
      out.push({ cls: 'warn', ic: 'bell', text: `${esc(u.name)} wants to borrow your <b>${name}</b>, ${fmtRange(b.start, b.end)}.`, link: b.id, go: 'Review' });
    }
    if (b.ownerId === me.id && b.status === 'approved') {
      const u = Store.user(b.borrowerId);
      out.push({ cls: '', ic: 'box', text: `Hand over <b>${name}</b> to ${esc(firstName(u))} ${relDay(b.start)}.`, link: b.id, go: 'View' });
    }
  });
  return out;
}

function viewHome() {
  setTop(); setTabs('home');
  const me = Store.me();
  const others = Store.db.items.filter(i => i.ownerId !== me.id && i.status !== 'paused');
  const near = others.filter(i => i.location === me.location);
  const fresh = others.slice().sort((a, b) => b.created.localeCompare(a.created)).slice(0, 4);
  const freeToday = others.filter(i => i.type === 'free' && nextFree(i) === today()).slice(0, 8);
  const tasks = homeTasks(me);
  const counts = id => others.filter(i => i.category === id).length;

  $view.innerHTML = `
    <div class="wrap home">
      <div class="home-main">
        <h1 class="page-title">${greeting()}, ${esc(firstName(me))}</h1>
        <form class="searchbox mob" id="s" role="search">${icon('search', 20)}<input name="q" placeholder="What do you need to borrow?" aria-label="Search items"></form>

        ${tasks.length ? `
          <section class="tasks" aria-label="Things to do">
            ${tasks.map(t => `<a class="task ${t.cls}" href="#/booking/${t.link}">${icon(t.ic, 20)}<p>${t.text}</p><span class="go">${t.go}</span></a>`).join('')}
          </section>` : ''}

        ${near.length ? `
          <section>
            <div class="sec-head"><h2>Near you in ${esc(shortLoc(me.location))}</h2><a href="#/browse?loc=${encodeURIComponent(me.location)}">See all</a></div>
            <div class="rows">${near.slice(0, 4).map(itemRow).join('')}</div>
          </section>` : ''}

        <section>
          <div class="sec-head"><h2>Just listed</h2><a href="#/browse?sort=new">See all</a></div>
          <div class="grid g4">${fresh.map(listingCard).join('')}</div>
        </section>

        ${freeToday.length ? `
          <section>
            <div class="sec-head"><h2>Free to borrow today</h2><a href="#/browse?price=free">See all</a></div>
            <div class="hscroll">${freeToday.map(listingCard).join('')}</div>
          </section>` : ''}
      </div>

      <aside class="home-side">
        <div class="panel">
          <h3>Browse by category</h3>
          <ul class="cat-list">
            ${CATEGORIES.map(c => `<li><a href="#/browse?cat=${c.id}">${icon(c.id, 18)}${c.name}<span>${counts(c.id)}</span></a></li>`).join('')}
          </ul>
        </div>
        <div class="panel">
          <h3>Got something you rarely use?</h3>
          <p>List it in about a minute. You choose free or paid, the dates, and who gets to borrow it.</p>
          <a class="btn sm" href="#/add">List an item</a>
        </div>
      </aside>
    </div>`;

  document.getElementById('s').onsubmit = e => {
    e.preventDefault();
    go('#/browse?q=' + encodeURIComponent(e.target.q.value.trim()));
  };
}

function listingCard(it) {
  const owner = Store.user(it.ownerId);
  return `
    <a class="listing" href="#/item/${it.id}">
      ${pic(it)}
      <div class="l-title">${esc(it.name)}</div>
      <div class="l-meta">${esc(shortLoc(it.location))} · ${esc(shortName(owner))}</div>
      <div class="l-foot">${priceHTML(it)}${availHTML(it)}</div>
    </a>`;
}

function itemRow(it) {
  const owner = Store.user(it.ownerId);
  return `
    <a class="row-item" href="#/item/${it.id}">
      ${pic(it, 'sm')}
      <div class="ri-body">
        <b>${esc(it.name)}</b>
        <span class="muted">${esc(shortName(owner))} · ${esc(it.condition.toLowerCase())} condition</span>
        ${availHTML(it)}
      </div>
      <div class="ri-price">${priceHTML(it)}</div>
    </a>`;
}

/* ================= browse / search ================= */

const SORTS = { new: 'Newest', price: 'Lowest price', near: 'Nearest to me' };

function readFilters(params) {
  return {
    q: params.get('q') || '',
    cat: params.get('cat') || '',
    price: params.get('price') || '',
    loc: params.get('loc') || '',
    from: params.get('from') || '',
    to: params.get('to') || '',
    sort: SORTS[params.get('sort')] ? params.get('sort') : 'new'
  };
}

function filterItems(f, me, ignore = '') {
  const q = f.q.toLowerCase();
  return Store.db.items.filter(i =>
    i.ownerId !== me.id && i.status !== 'paused' &&
    (!q || (i.name + ' ' + i.desc + ' ' + cat(i.category).name).toLowerCase().includes(q)) &&
    (ignore === 'cat' || !f.cat || i.category === f.cat) &&
    (!f.price || i.type === f.price) &&
    (!f.loc || i.location === f.loc) &&
    (!f.from || rangeIsFree(i.id, f.from, f.to || f.from))
  );
}

function filtersHTML(f, me) {
  const base = filterItems(f, me, 'cat');
  const n = id => base.filter(i => !id || i.category === id).length;
  const opt = (name, value, label, checked, count) =>
    `<label class="f-opt"><input type="radio" name="${name}" value="${value}" ${checked ? 'checked' : ''}>${label}${count != null ? `<span>${count}</span>` : ''}</label>`;
  return `
    <div class="f-group"><b>Category</b>
      ${opt('cat', '', 'All categories', !f.cat, n(''))}
      ${CATEGORIES.map(c => opt('cat', c.id, c.name, f.cat === c.id, n(c.id))).join('')}
    </div>
    <div class="f-group"><b>Price</b>
      ${opt('price', '', 'Any', !f.price)}
      ${opt('price', 'free', 'Free only', f.price === 'free')}
      ${opt('price', 'paid', 'Paid only', f.price === 'paid')}
    </div>
    <div class="f-group">
      <details ${f.from ? 'open' : ''}>
        <summary>Available on <span class="f-dates">${f.from ? fmtRange(f.from, f.to || f.from) : 'Any dates'}</span></summary>
        <div class="f-cal"></div>
        ${f.from ? '<button type="button" class="link-btn f-clear-dates" style="margin-top:6px">Clear dates</button>' : ''}
      </details>
    </div>
    <div class="f-group"><b>Pickup area</b>
      <select class="input f-loc" style="height:40px">
        <option value="">Anywhere</option>
        ${LOCATIONS.map(l => `<option ${f.loc === l ? 'selected' : ''} value="${esc(l)}">${esc(l)}${l === me.location ? ' (you)' : ''}</option>`).join('')}
      </select>
    </div>`;
}

// root: element holding the filter controls. draft is changed in place; commit() applies it.
function bindFilters(root, draft, commit) {
  root.querySelectorAll('input[name=cat]').forEach(r => r.onchange = () => { draft.cat = r.value; commit(); });
  root.querySelectorAll('input[name=price]').forEach(r => r.onchange = () => { draft.price = r.value; commit(); });
  root.querySelector('.f-loc').onchange = e => { draft.loc = e.target.value; commit(); };
  const clear = root.querySelector('.f-clear-dates');
  if (clear) clear.onclick = () => { draft.from = draft.to = ''; commit(); };
  mountCal(root.querySelector('.f-cal'), {
    start: draft.from || null, end: draft.to || null,
    onChange(s, e) {
      root.querySelector('.f-dates').textContent = s ? fmtRange(s, e || s) + (e ? '' : ' (pick end)') : 'Any dates';
      if (s && e) { draft.from = s; draft.to = e; commit(); }
    }
  });
}

function filtersToHash(f) {
  const p = new URLSearchParams();
  Object.entries(f).forEach(([k, v]) => { if (v && !(k === 'sort' && v === 'new')) p.set(k, v); });
  return '#/browse' + (p.toString() ? '?' + p.toString() : '');
}

function viewBrowse(params) {
  setTop(); setTabs('browse');
  const me = Store.me();
  const f = readFilters(params);
  let list = filterItems(f, me);
  if (f.sort === 'new') list.sort((a, b) => b.created.localeCompare(a.created));
  if (f.sort === 'price') list.sort((a, b) => costOf(a, 1) - costOf(b, 1));
  if (f.sort === 'near') list.sort((a, b) => (b.location === me.location) - (a.location === me.location) || (a.location.startsWith('Kolej') === me.location.startsWith('Kolej') ? -1 : 1));

  const title = f.q ? `Results for “${esc(f.q)}”` : f.cat ? cat(f.cat).name : 'All items';
  const chips = [];
  if (f.cat && f.q) chips.push(['cat', cat(f.cat).name]);
  if (f.price) chips.push(['price', f.price === 'free' ? 'Free only' : 'Paid only']);
  if (f.from) chips.push(['from', 'Free ' + fmtRange(f.from, f.to || f.from)]);
  if (f.loc) chips.push(['loc', shortLoc(f.loc)]);
  const activeCount = [f.cat, f.price, f.from, f.loc].filter(Boolean).length;

  $view.innerHTML = `
    <div class="wrap browse">
      <aside class="filters desk" id="fdesk">${filtersHTML(f, me)}</aside>
      <div class="results">
        <form class="searchbox mob" id="s" role="search">${icon('search', 20)}<input name="q" value="${esc(f.q)}" placeholder="What do you need to borrow?" aria-label="Search items"></form>
        <div class="res-head">
          <div><h1 class="page-title sm">${title}</h1><p class="muted small" style="margin:2px 0 0">${list.length} item${list.length === 1 ? '' : 's'} from students around campus</p></div>
          <div class="res-tools">
            <button class="btn ghost sm mob" id="fbtn">${icon('sliders', 18)} Filters${activeCount ? ` (${activeCount})` : ''}</button>
            <label class="sort"><span class="desk">Sort</span>
              <select id="sort" aria-label="Sort">${Object.entries(SORTS).map(([k, v]) => `<option value="${k}" ${f.sort === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
          </div>
        </div>
        ${chips.length ? `<div class="active-f">${chips.map(([k, label]) => `<button class="pill" data-rm="${k}">${esc(label)} ${icon('x', 14)}</button>`).join('')}</div>` : ''}
        <div id="res" class="grid g3 skel">${'<div><div class="pic"></div><div class="sk" style="width:80%"></div><div class="sk" style="width:50%"></div></div>'.repeat(6)}</div>
      </div>
    </div>`;

  // short loading state, like waiting for the server
  setTimeout(() => {
    const res = document.getElementById('res');
    if (!res) return;
    res.classList.remove('skel');
    if (list.length) { res.innerHTML = list.map(listingCard).join(''); return; }
    res.className = '';
    res.innerHTML = `
      <div class="empty">${icon('search', 30)}
        <h3>Nothing matches yet</h3>
        <p>${f.q ? `No one has listed “${esc(f.q)}” with these filters.` : 'No items match these filters.'} Try other dates or remove a filter.</p>
        ${activeCount || f.q ? '<a class="btn ghost sm" href="#/browse">Clear search and filters</a>' : ''}
      </div>`;
  }, 260);

  const apply = draft => go(filtersToHash(draft));
  // desktop filters apply straight away
  const deskDraft = { ...f };
  bindFilters(document.getElementById('fdesk'), deskDraft, () => apply(deskDraft));

  document.getElementById('s').onsubmit = e => { e.preventDefault(); apply({ ...f, q: e.target.q.value.trim() }); };
  document.getElementById('sort').onchange = e => apply({ ...f, sort: e.target.value });
  $view.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => {
    const k = b.dataset.rm;
    apply({ ...f, [k]: '', ...(k === 'from' ? { to: '' } : {}) });
  });

  // phone: filters in a sheet, applied with one button
  document.getElementById('fbtn').onclick = () => {
    const draft = { ...f };
    const sheet = openSheet(`
      <h3>Filters</h3>
      <div id="fsheet" style="margin-top:12px">${filtersHTML(f, me)}</div>
      <div class="sheet-actions">
        <button class="btn ghost" id="fclear">Clear all</button>
        <button class="btn" id="fapply">Show results</button>
      </div>`);
    bindFilters(sheet.querySelector('#fsheet'), draft, () => {});
    sheet.querySelector('.f-clear-dates')?.addEventListener('click', () => {
      draft.from = draft.to = '';
      sheet.querySelector('.f-dates').textContent = 'Any dates';
    });
    document.getElementById('fclear').onclick = () => { closeSheet(); apply({ q: f.q, sort: f.sort }); };
    document.getElementById('fapply').onclick = () => { closeSheet(); apply(draft); };
  };
}

/* ================= item page ================= */

function viewItem(id) {
  const it = Store.item(id);
  if (!it) return notFound('This listing was removed by its owner.');
  const me = Store.me();
  const owner = Store.user(it.ownerId);
  const mine = it.ownerId === me.id;
  const st = Store.statsOf(owner.id);
  const rating = Store.ratingOf(owner.id);
  const reviews = Store.reviewsFor(owner.id);
  const out = withBorrower(id);

  setTop({ title: it.name, back: '#/browse' });
  setTabs(null);

  const terms = `
    <dl class="terms">
      <div><dt>Pickup</dt><dd>${esc(it.pickup || it.location)}</dd></div>
      <div><dt>Longest borrow</dt><dd>${it.maxDays || 7} day${(it.maxDays || 7) > 1 ? 's' : ''}</dd></div>
      <div><dt>Deposit</dt><dd>${it.deposit ? `RM${it.deposit} in cash at pickup. ${esc(firstName(owner))} gives it back when the item is returned in the same condition.` : 'None'}</dd></div>
      <div><dt>Payment</dt><dd>${it.type === 'free' ? 'Free' : `Pay ${esc(firstName(owner))} directly at pickup, cash or DuitNow. ShareShelf does not take payment.`}</dd></div>
    </dl>`;

  $view.innerHTML = `
    <div class="wrap">
      ${crumb('Back', '#/browse')}
      <div class="item-layout">
        <div class="item-media">${pic(it)}</div>

        <div class="item-head">
          <p class="eyebrow">${cat(it.category).name} · ${esc(it.condition)} condition</p>
          <h1>${esc(it.name)}</h1>
          <p class="muted">${icon('pin', 15)} ${esc(it.location)} · listed ${timeAgo(it.created)}</p>
          ${it.status === 'paused' ? `<span class="note">Paused by ${mine ? 'you' : 'the owner'}</span>`
            : out ? `<span class="note">${icon('clock', 15)} With another student until ${fmtDate(out.end)}</span>` : ''}
        </div>

        <aside class="item-panel">${mine ? ownerPanel(it) : bookPanel(it, owner)}</aside>

        <div class="item-details">
          <section><h2>About this item</h2><p>${esc(it.desc)}</p></section>
          <section><h2>Pickup and return</h2>${terms}</section>
          <section>
            <h2>Lent by</h2>
            <a class="owner-line" href="#/user/${owner.id}">
              ${avatar(owner)}
              <div><b>${esc(owner.name)}</b><span class="muted small">${esc(owner.location)} · on ShareShelf since ${MONTHS[toDate(owner.joined).getMonth()]} ${toDate(owner.joined).getFullYear()}</span><br>
              ${owner.verified ? `<span class="ok">${icon('check', 14)} UiTM email confirmed</span>` : ''}</div>
            </a>
            <ul class="owner-stats">
              <li><b>${rating ? rating.toFixed(1) : '–'}</b>${rating ? `rating from ${reviews.length}` : 'no ratings yet'}</li>
              <li><b>${st.lent}</b>times lent</li>
              ${st.onTimeRate != null ? `<li><b>${st.onTimeRate}%</b>returned on time</li>` : ''}
            </ul>
            ${reviews.slice(0, 2).map(r => `<blockquote class="rev">“${esc(r.comment)}”<footer>${esc(Store.user(r.from).name)} · ${'★'.repeat(r.rating)} · ${timeAgo(r.date)}</footer></blockquote>`).join('')}
          </section>
          ${mine ? '' : `<section><button class="link-btn" id="report">${icon('flag', 15)} Report this listing</button></section>`}
        </div>
      </div>
    </div>
    ${!mine && it.status !== 'paused' ? `
      <div class="mbar mob">
        <div>${priceHTML(it)}<span id="mbar-dates">${it.deposit ? `+ RM${it.deposit} deposit · ` : ''}Choose dates above</span></div>
        <button class="btn" id="mreq">Request</button>
      </div>` : ''}`;

  if (!mine && it.status !== 'paused') {
    document.body.classList.add('has-mbar');
    bindBookPanel(it, owner);
  }
  if (mine) bindOwnerPanel(it);
  else document.getElementById('report').onclick = () => reportSheet(it);
}

function bookPanel(it, owner) {
  const head = `
    <div class="bp-price">${priceHTML(it)}${it.deposit ? `<span class="muted small">+ RM${it.deposit} refundable deposit</span>` : ''}</div>`;
  if (it.status === 'paused') return `
    <div class="panel">${head}
      <p class="side-text">${esc(firstName(owner))} has paused this listing for now. You can still send a message to ask when it'll be available.</p>
      <a class="btn ghost block" href="#/chat/${it.id}/${owner.id}">${icon('chat', 18)} Message ${esc(firstName(owner))}</a>
    </div>`;
  return `
    <div class="panel" id="book">
      ${head}
      <p class="h-sm">Choose your dates</p>
      <div id="cal"></div>
      <div class="cal-legend"><span><i></i>Available</span><span><i class="bk"></i>Booked</span><span><i class="sl"></i>Your dates</span></div>
      <p class="err" id="cal-err"></p>
      <div class="sum" id="sum"></div>
      <button class="btn block" id="req" disabled>Choose dates to continue</button>
      <a class="btn ghost block" href="#/chat/${it.id}/${owner.id}">${icon('chat', 18)} Message ${esc(firstName(owner))}</a>
      <p class="fine">Nothing is booked until ${esc(firstName(owner))} approves.</p>
    </div>`;
}

function summaryHTML(it, start, end) {
  const days = daysBetween(start, end) + 1;
  const cost = costOf(it, days);
  const lines = [`<div class="ln"><span>${fmtDay(start)} → ${fmtDay(end)}</span><span>${days} day${days > 1 ? 's' : ''}</span></div>`];
  if (it.type === 'paid') lines.push(`<div class="ln"><span>${it.unit === 'day' ? `RM${it.price} × ${days} day${days > 1 ? 's' : ''}` : 'Flat price per borrow'}</span><span>RM${cost}</span></div>`);
  if (it.deposit) lines.push(`<div class="ln"><span>Deposit (you get it back)</span><span>RM${it.deposit}</span></div>`);
  const total = cost + (it.deposit || 0);
  lines.push(`<div class="ln tot"><span>Pay at pickup</span><span>${total ? 'RM' + total : 'Nothing, it\'s free'}</span></div>`);
  if (it.deposit) lines.push(`<p class="sub">RM${it.deposit} of this comes back to you when you return the item.</p>`);
  return lines.join('');
}

function bindBookPanel(it, owner) {
  const btn = document.getElementById('req');
  const err = document.getElementById('cal-err');
  const sum = document.getElementById('sum');
  const mText = document.getElementById('mbar-dates');
  let sel = null;
  mountCal(document.getElementById('cal'), {
    booked: bookedDays(it.id), maxDays: it.maxDays || 7,
    onChange(s, e, msg) {
      err.textContent = msg;
      sel = s && e ? { s, e } : null;
      sum.innerHTML = sel ? summaryHTML(it, s, e) : '';
      btn.disabled = !sel;
      btn.textContent = sel ? 'Request to borrow' : s ? 'Now choose a return date' : 'Choose dates to continue';
      if (mText) mText.textContent = sel ? `${fmtRange(s, e)} · ${daysBetween(s, e) + 1} day${s === e ? '' : 's'}` : s ? 'Now choose a return date' : 'Choose dates above';
    }
  });
  const goReq = () => go(`#/request/${it.id}?start=${sel.s}&end=${sel.e}`);
  btn.onclick = goReq;
  document.getElementById('mreq').onclick = () => {
    if (sel) return goReq();
    document.getElementById('book').scrollIntoView({ behavior: 'smooth', block: 'start' });
    toast('Choose a pickup and return date first');
  };
}

function ownerPanel(it) {
  const bks = Store.db.bookings.filter(b => b.itemId === it.id && ['requested', 'approved', 'collected'].includes(b.status));
  return `
    <div class="panel">
      <p class="h-sm">Your listing</p>
      <div class="bp-price">${priceHTML(it)}${it.deposit ? `<span class="muted small">+ RM${it.deposit} deposit</span>` : ''}</div>
      <p class="side-text">${it.status === 'paused' ? 'Paused. Nobody can send new requests until you resume it.' : 'Visible to other students. New requests come to your Activity page.'}</p>
      ${bks.length ? `
        <p class="h-sm" style="margin-top:16px">Bookings</p>
        ${bks.map(b => `<a class="bk-row" href="#/booking/${b.id}"><div class="ri-body"><b>${esc(Store.user(b.borrowerId).name)}</b><span>${fmtRange(b.start, b.end)}</span></div>${statusTag(b)}</a>`).join('')}` : ''}
      <a class="btn ghost block" href="#/edit/${it.id}">Edit listing</a>
      <button class="btn ghost block" id="pause">${it.status === 'paused' ? 'Resume listing' : 'Pause listing'}</button>
      <p style="text-align:center;margin:14px 0 0"><button class="link-btn red" id="del">Delete listing</button></p>
    </div>`;
}

function bindOwnerPanel(it) {
  document.getElementById('pause').onclick = () => {
    it.status = it.status === 'paused' ? 'available' : 'paused';
    Store.save();
    toast(it.status === 'paused' ? 'Listing paused' : 'Listing is visible again');
    viewItem(it.id);
  };
  document.getElementById('del').onclick = () => {
    const active = Store.db.bookings.some(b => b.itemId === it.id && ['requested', 'approved', 'collected'].includes(b.status));
    if (active) {
      openSheet(`<h3>Can't delete yet</h3><p class="lead">This item has an open booking. Finish or decline it first, or pause the listing instead.</p><button class="btn block" onclick="closeSheet()">OK</button>`);
      return;
    }
    openSheet(`<h3>Delete “${esc(it.name)}”?</h3><p class="lead">The listing and its photo are removed. Past bookings and reviews stay.</p>
      <div class="sheet-actions"><button class="btn ghost" onclick="closeSheet()">Keep it</button><button class="btn danger" id="yes">Delete</button></div>`);
    document.getElementById('yes').onclick = () => {
      Store.db.items = Store.db.items.filter(i => i.id !== it.id);
      Store.save();
      closeSheet();
      toast('Listing deleted');
      go('#/profile');
    };
  };
}

function reportSheet(it) {
  const reasons = ['Photo or description is misleading', 'Item is not allowed (e.g. unsafe or illegal)', 'Owner did not turn up', 'Item was damaged or not as described', 'Something else'];
  openSheet(`
    <h3>Report this listing</h3>
    <p class="lead">The ShareShelf team reads every report. The owner won't see who sent it.</p>
    ${reasons.map((r, i) => `<label class="f-opt"><input type="radio" name="r" value="${esc(r)}" ${i === 0 ? 'checked' : ''}> ${esc(r)}</label>`).join('')}
    <textarea class="input" id="detail" placeholder="What happened? (optional)" style="margin:12px 0 0"></textarea>
    <div class="sheet-actions"><button class="btn ghost" onclick="closeSheet()">Cancel</button><button class="btn" id="send">Send report</button></div>`);
  document.getElementById('send').onclick = () => {
    Store.db.reports.push({
      id: Store.newId('rp'), reporterId: Store.me().id, itemId: it.id,
      reason: document.querySelector('input[name=r]:checked').value,
      detail: document.getElementById('detail').value, status: 'open', time: new Date().toISOString()
    });
    Store.save();
    closeSheet();
    toast('Report sent. Thanks for letting us know.');
  };
}

/* ================= request (check and send) ================= */

function viewRequest(id, params) {
  const it = Store.item(id);
  if (!it) return notFound('This listing was removed by its owner.');
  const start = params.get('start'), end = params.get('end');
  if (!start || !end || end < start || start < today()) return go('#/item/' + id);
  const me = Store.me();
  const owner = Store.user(it.ownerId);
  const name = esc(firstName(owner));
  setTop({ title: 'Check your request' });
  setTabs(null);

  $view.innerHTML = `
    <div class="wrap narrow" style="max-width:600px">
      ${crumb('Change dates', '#/item/' + id)}
      <h1 class="page-title sm desk" style="margin-bottom:18px">Check your request</h1>
      <a class="chat-item" href="#/item/${it.id}">${pic(it, 'sm')}<div><b>${esc(it.name)}</b><div class="muted small">from ${esc(owner.name)} · ${esc(shortLoc(it.location))}</div></div></a>

      <div class="sum" style="border:0;margin-top:16px">${summaryHTML(it, start, end)}</div>
      <dl class="terms" style="margin:18px 0 22px">
        <div><dt>Pickup</dt><dd>${esc(it.pickup || it.location)}</dd></div>
        <div><dt>Return by</dt><dd>${fmtDay(end)}</dd></div>
      </dl>

      <form id="f" novalidate>
        <label class="field"><span>Message to ${name}</span>
          <textarea class="input" name="note" placeholder="Hi ${name}, I need it for… Can I collect around…?"></textarea>
          <small>Say what it's for and when you can collect. ${name} sees this with your request.</small></label>
        <label class="check"><input type="checkbox" name="agree">I'll return it by ${fmtDay(end)} in the same condition${it.deposit ? `, and I understand the RM${it.deposit} deposit is returned only then` : ''}.</label>
        <p class="err" id="err"></p>
        <button class="btn block">Send request to ${name}</button>
      </form>
    </div>`;

  document.getElementById('f').onsubmit = e => {
    e.preventDefault();
    const err = document.getElementById('err');
    if (!e.target.agree.checked) { err.textContent = 'Please tick the box to confirm the return date.'; return; }
    if (!rangeIsFree(id, start, end)) { err.textContent = 'Someone else booked some of these days a moment ago. Go back and pick other dates.'; return; }
    const days = daysBetween(start, end) + 1;
    const total = costOf(it, days);
    const b = Store.addBooking({
      itemId: id, borrowerId: me.id, ownerId: owner.id, start, end,
      note: e.target.note.value.trim(), total, deposit: it.deposit || 0, payment: total ? 'pending' : 'none'
    });
    Store.notify(owner.id, `${me.name} asked to borrow your ${it.name}, ${fmtRange(start, end)}.`, '#/booking/' + b.id);
    if (b.note) Store.send(id, me.id, owner.id, b.note);
    go('#/sent/' + b.id);
  };
}

function viewSent(bid) {
  const b = Store.booking(bid);
  if (!b) return notFound();
  const it = Store.item(b.itemId);
  const owner = Store.user(b.ownerId);
  setTop({ title: 'Request sent', back: '#/home' });
  setTabs(null);
  $view.innerHTML = `
    <div class="wrap narrow done">
      <div class="done-mark">${icon('check', 28)}</div>
      <h1>Request sent to ${esc(firstName(owner))}</h1>
      <p><b>${esc(it ? it.name : 'Item')}</b>, ${fmtRange(b.start, b.end)}.</p>
      <p>You'll get a notification when ${esc(firstName(owner))} approves or declines. Nothing is booked until then, and you can cancel any time before pickup.</p>
      <div class="actions">
        <a class="btn" href="#/booking/${b.id}">View request</a>
        <a class="btn ghost" href="#/browse">Keep browsing</a>
      </div>
    </div>`;
}

/* ================= add / edit listing ================= */

function viewAdd(editId) {
  const editing = editId ? Store.item(editId) : null;
  if (editId && !editing) return notFound();
  const me = Store.me();
  const it = editing ? { ...editing } : {
    name: '', category: 'study', type: 'free', price: '', unit: 'day', condition: 'Good', desc: '',
    deposit: 0, maxDays: 7, location: me.location, pickup: '', photo: null, ownerId: me.id
  };
  if (editing) setTop({ title: 'Edit listing' }); else setTop();
  setTabs(editing ? null : 'add');

  $view.innerHTML = `
    <div class="wrap">
      ${editing ? crumb('Back to listing', '#/item/' + editing.id) : ''}
      <h1 class="page-title ${editing ? 'desk' : ''}" style="margin-bottom:4px">${editing ? 'Edit listing' : 'Lend an item'}</h1>
      ${editing ? '' : '<p class="muted" style="margin-bottom:18px">Other UiTM students will see this. You approve every request yourself.</p>'}
      <div class="add-layout">
        <form id="f" novalidate>
          <div class="fs">
            <h2>Photo</h2>
            <label class="photo-pick" id="pick">
              ${it.photo ? `<img src="${it.photo}" alt="">` : `<div>${icon('camera', 28)}<br><b>Add a photo of the actual item</b><br><span class="small">Natural light, whole item in frame</span></div>`}
              <input type="file" accept="image/*" id="file" hidden></label>
            <p class="err" id="photo-err"></p>
          </div>

          <div class="fs">
            <h2>What is it?</h2>
            <label class="field"><span>Item name</span><input class="input" name="name" value="${esc(it.name)}" placeholder="e.g. Casio fx-570EX calculator" maxlength="60"></label>
            <div class="row2">
              <label class="field"><span>Category</span>
                <select class="input" name="category">${CATEGORIES.map(c => `<option value="${c.id}" ${c.id === it.category ? 'selected' : ''}>${c.name}</option>`).join('')}</select></label>
              <label class="field"><span>Condition</span>
                <select class="input" name="condition">${['Like new', 'Good', 'Fair'].map(c => `<option ${c === it.condition ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
            </div>
            <label class="field"><span>Description</span>
              <textarea class="input" name="desc" placeholder="What's included? Any scratches, missing parts or quirks? Be honest, it saves arguments later.">${esc(it.desc)}</textarea></label>
          </div>

          <div class="fs">
            <h2>Price and terms</h2>
            <div class="field"><span style="display:block;font-size:14px;font-weight:600;margin-bottom:6px">Free or paid?</span>
              <div class="seg" id="type">
                <button type="button" data-v="free" class="${it.type === 'free' ? 'on' : ''}">Free to borrow</button>
                <button type="button" data-v="paid" class="${it.type === 'paid' ? 'on' : ''}">Charge a fee</button>
              </div>
            </div>
            <div id="paid" ${it.type === 'paid' ? '' : 'hidden'}>
              <div class="row2">
                <label class="field"><span>Price</span><div class="with-prefix"><b>RM</b><input class="input" type="number" name="price" min="1" max="50" step="1" value="${esc(it.price || '')}" inputmode="numeric"></div></label>
                <label class="field"><span>Charged</span>
                  <select class="input" name="unit"><option value="day" ${it.unit === 'day' ? 'selected' : ''}>per day</option><option value="borrow" ${it.unit === 'borrow' ? 'selected' : ''}>per borrow</option></select></label>
              </div>
              <p class="hint" style="margin:-8px 0 16px">Most items here are RM2–RM10. Borrowers pay you directly at pickup.</p>
            </div>
            <div class="row2">
              <label class="field"><span>Deposit (optional)</span><div class="with-prefix"><b>RM</b><input class="input" type="number" name="deposit" min="0" max="200" step="5" value="${it.deposit || ''}" placeholder="0" inputmode="numeric"></div>
                <small>Cash you hold until it's returned. Useful for pricier items.</small></label>
              <label class="field"><span>Longest borrow</span>
                <select class="input" name="maxDays">${[1, 2, 3, 5, 7, 14, 30].map(n => `<option value="${n}" ${n === (it.maxDays || 7) ? 'selected' : ''}>${n} day${n > 1 ? 's' : ''}</option>`).join('')}</select></label>
            </div>
          </div>

          <div class="fs">
            <h2>Pickup</h2>
            <label class="field"><span>Area</span>
              <select class="input" name="location">${LOCATIONS.map(l => `<option ${l === it.location ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>
            <label class="field"><span>Where and when exactly?</span><input class="input" name="pickup" value="${esc(it.pickup || '')}" placeholder="e.g. Block B lobby, weekdays after 5pm">
              <small>Pick a public spot like a lobby or guard house.</small></label>
          </div>

          <p class="err" id="err"></p>
          <button class="btn block" style="margin-top:8px">${editing ? 'Save changes' : 'Publish listing'}</button>
        </form>

        <aside class="preview desk">
          <p class="h-sm">Preview</p>
          <div id="prev"></div>
          <p class="small muted" style="margin-top:14px">This is how your listing appears in Browse.</p>
        </aside>
      </div>
    </div>`;

  let type = it.type, photo = it.photo;
  const form = document.getElementById('f');

  const draft = () => ({
    ...it, id: editing ? editing.id : null, photo, type,
    name: form.name.value.trim() || 'Your item name',
    category: form.category.value, condition: form.condition.value,
    price: Number(form.price.value) || 0, unit: form.unit.value,
    deposit: Number(form.deposit.value) || 0, location: form.location.value, status: 'available'
  });
  const preview = () => { document.getElementById('prev').innerHTML = listingCard({ ...draft(), id: draft().id || 'preview', created: new Date().toISOString() }); };
  form.oninput = preview;
  form.onchange = preview;

  document.querySelectorAll('#type button').forEach(b => b.onclick = () => {
    type = b.dataset.v;
    document.querySelectorAll('#type button').forEach(x => x.classList.toggle('on', x === b));
    document.getElementById('paid').hidden = type !== 'paid';
    preview();
  });
  document.getElementById('file').onchange = async e => {
    const file = e.target.files[0];
    const perr = document.getElementById('photo-err');
    if (!file) return;
    try {
      photo = await readPhoto(file);
      perr.textContent = '';
      const pick = document.getElementById('pick');
      pick.querySelector('div, img')?.remove();
      pick.insertAdjacentHTML('afterbegin', `<img src="${photo}" alt="">`);
      preview();
    } catch (ex) { perr.textContent = ex.message; }
  };

  form.onsubmit = e => {
    e.preventDefault();
    const err = document.getElementById('err');
    form.querySelectorAll('.bad').forEach(x => x.classList.remove('bad'));
    const bad = (el, msg) => { el.classList.add('bad'); el.scrollIntoView({ block: 'center' }); err.textContent = msg; };
    if (!form.name.value.trim()) return bad(form.name, 'Give your item a name.');
    if (form.desc.value.trim().length < 15) return bad(form.desc, 'Add a short description so borrowers know what to expect.');
    const price = Number(form.price.value);
    if (type === 'paid' && !(price >= 1 && price <= 50)) return bad(form.price, 'Set a price between RM1 and RM50.');
    if (!form.pickup.value.trim()) return bad(form.pickup, 'Say where people can collect it.');

    const data = {
      name: form.name.value.trim(), category: form.category.value, condition: form.condition.value,
      desc: form.desc.value.trim(), type, price: type === 'paid' ? price : 0, unit: form.unit.value,
      deposit: Number(form.deposit.value) || 0, maxDays: Number(form.maxDays.value),
      location: form.location.value, pickup: form.pickup.value.trim(), photo, ownerId: me.id
    };
    if (editing) {
      Object.assign(editing, data);
      Store.save();
      toast('Changes saved');
      go('#/item/' + editing.id);
    } else {
      const created = Store.addItem(data);
      toast('Your item is listed');
      go('#/item/' + created.id);
    }
  };
  preview();
}

/* ================= activity ================= */

function viewActivity(params) {
  setTop(); setTabs('activity');
  const me = Store.me();
  const tab = params.get('tab') === 'lend' ? 'lend' : 'borrow';
  const list = Store.db.bookings
    .filter(b => tab === 'borrow' ? b.borrowerId === me.id : b.ownerId === me.id)
    .sort((a, b) => a.start.localeCompare(b.start));
  const pending = Store.db.bookings.filter(b => b.ownerId === me.id && b.status === 'requested').length;
  const groups = tab === 'borrow'
    ? [['Waiting for the owner', ['requested']], ['Ready to collect', ['approved']], ['With you now', ['collected']], ['Past', ['returned', 'rejected', 'cancelled']]]
    : [['Requests to answer', ['requested']], ['Approved, not collected yet', ['approved']], ['Lent out now', ['collected']], ['Past', ['returned', 'rejected', 'cancelled']]];

  $view.innerHTML = `
    <div class="wrap narrow">
      <h1 class="page-title" style="margin-bottom:16px">Activity</h1>
      <div class="seg" role="tablist">
        <a href="#/activity?tab=borrow" class="${tab === 'borrow' ? 'on' : ''}" role="tab">Borrowing</a>
        <a href="#/activity?tab=lend" class="${tab === 'lend' ? 'on' : ''}" role="tab">Lending${pending ? ` (${pending})` : ''}</a>
      </div>
      ${list.length ? groups.map(([title, sts]) => {
        let rows = list.filter(b => sts.includes(b.status));
        if (sts.includes('returned')) rows = rows.reverse();
        return rows.length ? `<div class="sec-head"><h2>${title}</h2></div><div class="rows">${rows.map(bookingRow).join('')}</div>` : '';
      }).join('') : `
        <div class="empty">${icon('list', 30)}
          <h3>${tab === 'borrow' ? "You haven't borrowed anything yet" : 'No one has borrowed from you yet'}</h3>
          <p>${tab === 'borrow' ? 'Find something you need for a few days.' : 'Items you list show up in Browse for everyone on campus.'}</p>
          <a class="btn ghost sm" href="${tab === 'borrow' ? '#/browse' : '#/add'}">${tab === 'borrow' ? 'Browse items' : 'List an item'}</a>
        </div>`}
    </div>`;
}

function bookingRow(b) {
  const it = Store.item(b.itemId) || { name: '(deleted listing)', category: 'study' };
  const me = Store.me();
  const other = Store.user(b.borrowerId === me.id ? b.ownerId : b.borrowerId);
  return `
    <a class="row-item" href="#/booking/${b.id}">
      ${pic(it, 'sm')}
      <div class="ri-body">
        <b>${esc(it.name)}</b>
        <span class="muted">${b.borrowerId === me.id ? 'from' : 'to'} ${esc(other.name)} · ${fmtRange(b.start, b.end)}</span>
      </div>
      ${statusTag(b)}
    </a>`;
}

/* ================= booking (approve, QR handover, payment, rating) ================= */

function viewBooking(id) {
  const b = Store.booking(id);
  if (!b) return notFound();
  const me = Store.me();
  const it = Store.item(b.itemId) || { name: '(deleted listing)', category: 'study', type: b.total ? 'paid' : 'free' };
  const iAmOwner = b.ownerId === me.id;
  const other = Store.user(iAmOwner ? b.borrowerId : b.ownerId);
  const oName = esc(firstName(other));
  const days = daysBetween(b.start, b.end) + 1;
  const deposit = b.deposit || 0;
  setTop({ title: it.name, back: '#/activity' });
  setTabs(null);

  const stepIdx = { requested: 0, approved: 1, collected: 2, returned: 3 }[b.status] ?? 0;
  const closed = ['rejected', 'cancelled'].includes(b.status);
  const steps = ['Requested', 'Approved', 'Collected', 'Returned']
    .map((s, i) => `<li class="${!closed && i <= stepIdx ? 'done' : ''}">${s}</li>`).join('');

  let side = '';
  if (b.status === 'requested' && iAmOwner) {
    side = `<p class="side-title">${oName} wants to borrow this</p>
      <p class="side-text">Check the dates and message below. If you approve, these days are blocked on your calendar.</p>
      <div class="row2"><button class="btn danger" id="reject">Decline</button><button class="btn" id="approve">Approve</button></div>`;
  } else if (b.status === 'requested') {
    side = `<p class="side-title">Waiting for ${oName} to reply</p>
      <p class="side-text">You'll get a notification when ${oName} approves or declines.</p>
      <button class="btn ghost block" id="cancel">Cancel request</button>`;
  } else if (b.status === 'approved' && iAmOwner) {
    side = `<p class="side-title">Hand over on ${fmtDay(b.start)}</p>
      <p class="side-text">Meet ${oName} at your pickup point. Check it's really them, then scan the QR on their phone.${b.total || deposit ? ` Collect RM${b.total + deposit} in cash or DuitNow.` : ''}</p>
      <button class="btn block" id="scan">${icon('qr', 18)} Scan to confirm handover</button>`;
  } else if (b.status === 'approved') {
    side = `<p class="side-title">Collect on ${fmtDay(b.start)}</p>
      <p class="side-text">Show this to ${oName} at pickup. They scan it to confirm you've received the item.${b.total || deposit ? ` Bring RM${b.total + deposit}${deposit ? ` (RM${deposit} is the deposit)` : ''}.` : ''}</p>
      ${qrBox(b.code + '-C')}
      <button class="btn ghost block" id="cancel">Cancel booking</button>`;
  } else if (b.status === 'collected' && iAmOwner) {
    side = `<p class="side-title">Due back ${relDay(b.end)}</p>
      <p class="side-text">When ${oName} brings it back, check the condition first, then scan their QR.</p>
      <button class="btn block" id="scan">${icon('qr', 18)} Scan to confirm return</button>`;
  } else if (b.status === 'collected') {
    side = `<p class="side-title">Return by ${fmtDay(b.end)}</p>
      <p class="side-text">Show this to ${oName} when you hand the item back.</p>
      ${qrBox(b.code + '-R')}`;
  } else if (b.status === 'returned') {
    side = `<p class="side-title">All done</p><p class="side-text">Returned ${fmtDate(b.returnedAt)}${localDate(new Date(b.returnedAt)) <= b.end ? ', on time' : ', after the due date'}.</p>
      ${!b.reviewedBy.includes(me.id) ? `<button class="btn block" id="review">${icon('star', 18)} Rate ${oName}</button>` : '<p class="small muted">You rated this borrow. Thanks!</p>'}`;
  } else {
    side = `<p class="side-title">${b.status === 'rejected' ? `${oName} couldn't lend it this time` : 'This request was cancelled'}</p>
      ${b.status === 'rejected' && !iAmOwner && Store.item(b.itemId) ? `<a class="btn ghost block" href="#/item/${b.itemId}">Try other dates</a>` : ''}`;
  }

  const money = [];
  if (b.total) money.push(`<div><dt>Fee</dt><dd>RM${b.total} · ${b.payment === 'paid' ? 'paid' : 'not paid yet'}</dd></div>`);
  if (deposit) money.push(`<div><dt>Deposit</dt><dd>RM${deposit} · ${b.depositBack ? 'returned' : b.status === 'collected' || b.status === 'returned' ? `held by ${iAmOwner ? 'you' : oName}` : 'paid at pickup'}</dd></div>`);

  $view.innerHTML = `
    <div class="wrap">
      ${crumb('Back to activity', '#/activity')}
      <div class="bk-layout">
        <div class="bk-main">
          <a class="bk-item" href="#/item/${b.itemId}">${pic(it, 'sm')}<div><h1>${esc(it.name)}</h1><span class="muted small">Booking ${b.code} · ${statusTag(b)}</span></div></a>
          ${closed ? '' : `<ol class="steps">${steps}</ol>`}
          ${isOverdue(b) ? `<div class="alert red">${icon('clock', 20)}<div>This was due back ${relDay(b.end)}. ${iAmOwner ? `Message ${oName} to arrange the return.` : `Please return it to ${oName} as soon as you can.`}</div></div>` : ''}
          <dl class="kv" style="margin-top:12px">
            <div><dt>${iAmOwner ? 'Borrower' : 'Owner'}</dt><dd><a href="#/user/${other.id}">${esc(other.name)}</a></dd></div>
            <div><dt>Pickup</dt><dd>${fmtDay(b.start)}</dd></div>
            <div><dt>Return by</dt><dd>${fmtDay(b.end)} · ${days} day${days > 1 ? 's' : ''}</dd></div>
            ${Store.item(b.itemId)?.pickup ? `<div><dt>Where</dt><dd>${esc(Store.item(b.itemId).pickup)}</dd></div>` : ''}
            ${money.join('')}
            ${['approved', 'collected'].includes(b.status) && other.phone ? `<div><dt>Phone</dt><dd>${esc(other.phone)}</dd></div>` : ''}
            ${b.collectedAt ? `<div><dt>Handed over</dt><dd>${fmtDate(b.collectedAt)}</dd></div>` : ''}
            ${b.returnedAt ? `<div><dt>Returned</dt><dd>${fmtDate(b.returnedAt)}</dd></div>` : ''}
          </dl>
          ${b.note ? `<blockquote class="rev">“${esc(b.note)}”<footer>${esc(Store.user(b.borrowerId).name)}, with the request</footer></blockquote>` : ''}
          ${b.condBefore || b.condAfter ? `
            <p class="h-sm" style="margin-top:22px">Condition photos</p>
            <div class="cond-photos">
              ${b.condBefore ? `<figure><img src="${b.condBefore}" alt="At handover"><figcaption>At handover</figcaption></figure>` : ''}
              ${b.condAfter ? `<figure><img src="${b.condAfter}" alt="At return"><figcaption>At return</figcaption></figure>` : ''}
            </div>` : ''}
        </div>

        <aside class="bk-side">
          <div class="panel stack">
            ${side}
            ${b.total && b.payment === 'pending' && iAmOwner && ['collected', 'returned'].includes(b.status) ? `<button class="btn ghost block" id="paid">${icon('wallet', 18)} I've received RM${b.total}</button>` : ''}
            ${deposit && !b.depositBack && iAmOwner && b.status === 'returned' ? `<button class="btn ghost block" id="depback">I've given back the RM${deposit} deposit</button>` : ''}
            <a class="btn ghost block" href="#/chat/${b.itemId}/${other.id}">${icon('chat', 18)} Message ${oName}</a>
          </div>
        </aside>
      </div>
    </div>`;

  if (document.getElementById('qr')) drawQr(document.getElementById('qr').dataset.value);

  const on = (sel, fn) => { const el = document.getElementById(sel); if (el) el.onclick = fn; };
  on('approve', () => {
    if (!rangeIsFree(b.itemId, b.start, b.end)) { toast('You already approved someone else for these dates'); return; }
    b.status = 'approved';
    Store.save();
    Store.notify(b.borrowerId, `${me.name} approved your request for ${it.name}. Pickup ${fmtDate(b.start)}.`, '#/booking/' + b.id);
    toast(`Approved. ${firstName(other)} has been notified.`);
    viewBooking(id);
  });
  on('reject', () => {
    openSheet(`<h3>Decline this request?</h3><p class="lead">${oName} will be told you can't lend it for these dates. You can add a reason in the chat.</p>
      <div class="sheet-actions"><button class="btn ghost" onclick="closeSheet()">Go back</button><button class="btn danger" id="yes">Decline</button></div>`);
    document.getElementById('yes').onclick = () => {
      b.status = 'rejected';
      Store.save();
      Store.notify(b.borrowerId, `${me.name} can't lend ${it.name} for ${fmtRange(b.start, b.end)}.`, '#/booking/' + b.id);
      closeSheet();
      toast('Request declined');
      viewBooking(id);
    };
  });
  on('cancel', () => {
    openSheet(`<h3>Cancel this ${b.status === 'approved' ? 'booking' : 'request'}?</h3><p class="lead">${oName} will be notified and the dates are freed up.</p>
      <div class="sheet-actions"><button class="btn ghost" onclick="closeSheet()">Keep it</button><button class="btn danger" id="yes">Cancel ${b.status === 'approved' ? 'booking' : 'request'}</button></div>`);
    document.getElementById('yes').onclick = () => {
      b.status = 'cancelled';
      Store.save();
      Store.notify(b.ownerId, `${me.name} cancelled the request for ${it.name}.`, '#/booking/' + b.id);
      closeSheet();
      toast('Cancelled');
      viewBooking(id);
    };
  });
  on('scan', () => scanSheet(b, b.status === 'approved' ? 'C' : 'R'));
  on('paid', () => { b.payment = 'paid'; Store.save(); toast('Payment noted'); viewBooking(id); });
  on('depback', () => { b.depositBack = true; Store.save(); toast('Deposit marked as returned'); viewBooking(id); });
  on('review', () => reviewSheet(b, other));
}

function qrBox(value) {
  return `<div class="qr-box"><div id="qr" data-value="${value}"></div><div class="code">${value}</div>
    <div class="small muted">If their camera can't scan it, they can type this code</div></div>`;
}

function drawQr(value) {
  const el = document.getElementById('qr');
  if (window.QRCode) new QRCode(el, { text: value, width: 176, height: 176, colorDark: '#303632', colorLight: '#ffffff' });
  else el.innerHTML = '<p class="small muted">QR could not load (no internet?). Use the code below instead.</p>';
}

/* ---- QR scanning (owner side) ---- */
let scanner = null;
function stopScanner() {
  if (scanner) { scanner.stop().catch(() => {}); scanner = null; }
}

function scanSheet(b, stage) {
  const expected = b.code + '-' + stage;
  const label = stage === 'C' ? 'handover' : 'return';
  openSheet(`
    <h3>Confirm ${label}</h3>
    <p class="lead">${stage === 'C' ? 'Scan the QR on the borrower\'s phone.' : 'Check the item first, then scan the borrower\'s QR.'}</p>
    <div id="reader"></div>
    <p class="small muted" id="cam-msg">Starting camera…</p>
    <label class="field"><span>Or type the code under their QR</span>
      <input class="input" id="code" placeholder="SS-XXXX-${stage}" autocapitalize="characters" style="text-transform:uppercase;font-family:ui-monospace,Menlo,monospace"></label>
    <label class="field"><span>Condition photo (optional)</span>
      <input type="file" accept="image/*" capture="environment" id="cond" class="input" style="padding-top:9px">
      <small>A quick photo now helps if there's a disagreement later.</small></label>
    <p class="err" id="err"></p>
    <button class="btn block" id="confirm">Confirm ${label}</button>`);

  const err = document.getElementById('err');
  const done = async value => {
    if (!value.trim()) { err.textContent = 'Scan the QR or type the code first.'; return; }
    if (value.trim().toUpperCase() !== expected) { err.textContent = "That code doesn't match this booking. Check you're on the right booking."; return; }
    let photo = null;
    const f = document.getElementById('cond').files[0];
    if (f) { try { photo = await readPhoto(f, 600); } catch (ex) { err.textContent = ex.message; return; } }
    const it = Store.item(b.itemId);
    const name = it ? it.name : 'the item';
    if (stage === 'C') {
      b.status = 'collected'; b.collectedAt = new Date().toISOString(); b.condBefore = photo;
      Store.notify(b.borrowerId, `Handover of ${name} confirmed. Return by ${fmtDay(b.end)}.`, '#/booking/' + b.id);
    } else {
      b.status = 'returned'; b.returnedAt = new Date().toISOString(); b.condAfter = photo;
      Store.notify(b.borrowerId, `Return of ${name} confirmed. You can rate the owner now.`, '#/booking/' + b.id);
    }
    Store.save();
    closeSheet();
    toast(stage === 'C' ? 'Handover confirmed' : 'Return confirmed');
    viewBooking(b.id);
  };
  document.getElementById('confirm').onclick = () => done(document.getElementById('code').value);

  // camera scanning needs https (GitHub Pages) or localhost
  const msg = document.getElementById('cam-msg');
  if (!window.Html5Qrcode) { msg.textContent = 'Scanner could not load. Type the code instead.'; return; }
  scanner = new Html5Qrcode('reader');
  scanner.start({ facingMode: 'environment' }, { fps: 10, qrbox: 200 },
    text => { stopScanner(); document.getElementById('code').value = text; msg.textContent = 'QR scanned. Tap confirm.'; },
    () => {}
  ).then(() => { msg.textContent = 'Point the camera at the QR.'; })
   .catch(() => { scanner = null; msg.textContent = 'No camera access on this device. Type the code instead.'; });
}

/* ---- ratings ---- */
function reviewSheet(b, other) {
  let rating = 0;
  const words = ['', 'Bad', 'Not great', 'OK', 'Good', 'Great'];
  openSheet(`
    <h3>How was it with ${esc(firstName(other))}?</h3>
    <p class="lead">Your rating shows on ${esc(firstName(other))}'s profile.</p>
    <div class="star-pick">${[1, 2, 3, 4, 5].map(n => `<button data-n="${n}" aria-label="${n} star${n > 1 ? 's' : ''}">${icon('star', 34)}</button>`).join('')}</div>
    <p class="small muted" id="word" style="text-align:center;margin:-8px 0 12px">Tap to rate</p>
    <textarea class="input" id="c" placeholder="e.g. On time, item was clean"></textarea>
    <button class="btn block" id="go" style="margin-top:12px" disabled>Post rating</button>`);
  document.querySelectorAll('.star-pick button').forEach(btn => btn.onclick = () => {
    rating = Number(btn.dataset.n);
    document.querySelectorAll('.star-pick button').forEach(x => x.classList.toggle('on', Number(x.dataset.n) <= rating));
    document.getElementById('word').textContent = words[rating];
    document.getElementById('go').disabled = false;
  });
  document.getElementById('go').onclick = () => {
    const me = Store.me();
    Store.db.reviews.push({ id: Store.newId('r'), bookingId: b.id, from: me.id, to: other.id, rating, comment: document.getElementById('c').value.trim(), date: new Date().toISOString() });
    b.reviewedBy.push(me.id);
    Store.save();
    closeSheet();
    toast('Rating posted');
    viewBooking(b.id);
  };
}

/* ================= messages ================= */

function viewChats() {
  setTop({ title: 'Messages', back: '#/home' });
  setTabs(null);
  const me = Store.me();
  const threads = Store.threadsOf(me.id);
  $view.innerHTML = `
    <div class="wrap narrow">
      <h1 class="page-title desk" style="margin-bottom:10px">Messages</h1>
      ${threads.length ? threads.map(t => {
        const u = Store.user(t.other), it = Store.item(t.itemId);
        return `
          <a class="thread-row" href="#/chat/${t.itemId}/${t.other}">
            ${avatar(u)}
            <div class="body">
              <div class="between"><b>${esc(u.name)}</b><span class="small muted">${timeAgo(t.time)}</span></div>
              <div class="small muted">${esc(it ? it.name : 'Deleted listing')}</div>
              <p>${esc(t.last)}</p>
            </div>
          </a>`;
      }).join('') : `<div class="empty">${icon('chat', 30)}<h3>No messages yet</h3><p>Message an owner from any listing to ask about the item.</p></div>`}
    </div>`;
}

function viewChat(itemId, otherId) {
  const me = Store.me();
  const other = Store.user(otherId);
  if (!other) return notFound();
  Store.markThreadRead(itemId, me.id, otherId);
  const it = Store.item(itemId);
  setTop({ title: other.name, back: '#/chats' });
  setTabs(null);

  $view.innerHTML = `
    <div class="wrap narrow chat-page">
      ${crumb('All messages', '#/chats')}
      ${it ? `<a class="chat-item" href="#/item/${it.id}">${pic(it, 'xs')}<div style="flex:1;min-width:0"><b>${esc(it.name)}</b><div class="muted small">${it.type === 'free' ? 'Free' : `RM${it.price} ${unitText(it)}`} · ${esc(other.name)}</div></div></a>` : ''}
      <div class="bubbles" id="bubbles"></div>
      <form class="composer" id="send">
        <input class="input" name="t" placeholder="Message ${esc(firstName(other))}" autocomplete="off" aria-label="Message">
        <button class="btn" aria-label="Send">${icon('send', 18)}</button>
      </form>
    </div>`;

  const render = () => {
    const msgs = Store.thread(itemId, me.id, otherId);
    document.getElementById('bubbles').innerHTML = msgs.length
      ? msgs.map(m => `<div class="bubble ${m.from === me.id ? 'me' : ''}">${esc(m.text)}<time>${timeAgo(m.time)}</time></div>`).join('')
      : `<p class="small muted" style="text-align:center;margin:auto 0">Ask ${esc(firstName(other))} anything about the item, like when it's free or what's included.</p>`;
    window.scrollTo(0, document.body.scrollHeight);
  };
  render();

  document.getElementById('send').onsubmit = e => {
    e.preventDefault();
    const text = e.target.t.value.trim();
    if (!text) return;
    Store.send(itemId, me.id, otherId, text);
    e.target.t.value = '';
    render();
  };
}

/* ================= profile ================= */

function viewProfile(userId) {
  const me = Store.me();
  const u = userId ? Store.user(userId) : me;
  if (!u) return notFound();
  const own = u.id === me.id;
  if (!userId) { setTop(); setTabs('profile'); }
  else { setTop({ title: u.name }); setTabs(null); }

  const st = Store.statsOf(u.id);
  const rating = Store.ratingOf(u.id);
  const reviews = Store.reviewsFor(u.id);
  const listings = Store.db.items.filter(i => i.ownerId === u.id && (own || i.status !== 'paused'));
  const joined = toDate(u.joined);

  const manageRow = it => {
    const out = withBorrower(it.id);
    const state = it.status === 'paused' ? 'Paused' : out ? `With ${esc(firstName(Store.user(out.borrowerId)))} until ${fmtDate(out.end)}` : 'Visible in Browse';
    return `
      <div class="manage-row">
        <a href="#/item/${it.id}">${pic(it, 'sm')}</a>
        <a class="ri-body" href="#/item/${it.id}"><b>${esc(it.name)}</b><span>${it.type === 'free' ? 'Free' : `RM${it.price} ${unitText(it)}`} · ${state}</span></a>
        <div class="mr-actions">
          <a class="btn ghost sm" href="#/edit/${it.id}">Edit</a>
          <button class="btn ghost sm" data-pause="${it.id}">${it.status === 'paused' ? 'Resume' : 'Pause'}</button>
        </div>
      </div>`;
  };

  $view.innerHTML = `
    <div class="wrap narrow" style="max-width:860px">
      ${userId ? crumb('Back', '#/home') : ''}
      <header class="prof-head">
        ${avatar(u, 'lg')}
        <div>
          <h1>${esc(u.name)}</h1>
          <p class="muted">${esc(u.location)} · joined ${FULL_MONTHS[joined.getMonth()]} ${joined.getFullYear()}</p>
          ${u.verified ? `<p class="ok">${icon('check', 14)} UiTM email confirmed</p>` : ''}
        </div>
      </header>

      <ul class="stat-line">
        <li><b>${rating ? rating.toFixed(1) : '–'}</b><span>${reviews.length ? `rating from ${reviews.length} review${reviews.length > 1 ? 's' : ''}` : 'no ratings yet'}</span></li>
        <li><b>${st.onTimeRate == null ? '–' : st.onTimeRate + '%'}</b><span>${st.onTimeRate == null ? 'no borrows yet' : 'of borrows returned on time'}</span></li>
        <li><b>${st.borrowed + st.lent}</b><span>completed borrows and loans</span></li>
      </ul>

      <section>
        <div class="sec-head"><h2>${own ? 'Your listings' : `Items from ${esc(firstName(u))}`}</h2>${own ? '<a href="#/add">+ List an item</a>' : ''}</div>
        ${listings.length
          ? (own ? `<div class="manage">${listings.map(manageRow).join('')}</div>` : `<div class="grid g3">${listings.map(listingCard).join('')}</div>`)
          : `<p class="muted">${own ? "You haven't listed anything yet." : 'Nothing listed right now.'}</p>`}
      </section>

      <section>
        <div class="sec-head"><h2>Reviews</h2></div>
        ${reviews.length ? reviews.map(r => {
          const from = Store.user(r.from);
          const bk = Store.booking(r.bookingId);
          const role = bk ? (bk.borrowerId === u.id ? 'as borrower' : 'as lender') : '';
          return `<div class="review"><div class="between"><b>${esc(from.name)}</b><span class="stars">${'★'.repeat(r.rating)}<span style="color:var(--line-2)">${'★'.repeat(5 - r.rating)}</span></span></div>
            ${r.comment ? `<p>${esc(r.comment)}</p>` : ''}<span class="small muted">${timeAgo(r.date)} ${role ? '· ' + role : ''}</span></div>`;
        }).join('') : '<p class="muted">No reviews yet.</p>'}
      </section>

      ${own ? `
        <section class="account">
          <div class="sec-head"><h2>Account</h2></div>
          <dl class="kv">
            <div><dt>Email</dt><dd>${esc(u.email)}</dd></div>
            <div><dt>Phone</dt><dd>${esc(u.phone || 'Not added')}</dd></div>
          </dl>
          <div class="links">
            <button class="link-btn" id="switch">Switch demo account</button>
            <button class="link-btn" id="reset">Reset demo data</button>
            <button class="link-btn red" id="logout">Log out</button>
          </div>
        </section>` : ''}
    </div>`;

  if (own) {
    $view.querySelectorAll('[data-pause]').forEach(btn => btn.onclick = () => {
      const it = Store.item(btn.dataset.pause);
      it.status = it.status === 'paused' ? 'available' : 'paused';
      Store.save();
      toast(it.status === 'paused' ? `${it.name} paused` : `${it.name} is visible again`);
      viewProfile(userId);
    });
    document.getElementById('logout').onclick = () => { Store.db.session = null; Store.save(); go('#/login'); };
    document.getElementById('switch').onclick = () => { Store.db.session = null; Store.save(); go('#/login'); };
    document.getElementById('reset').onclick = () => {
      openSheet(`<h3>Reset demo data?</h3><p class="lead">All listings, bookings and messages go back to how the prototype started. Use this between test users.</p>
        <div class="sheet-actions"><button class="btn ghost" onclick="closeSheet()">Cancel</button><button class="btn" id="yes">Reset</button></div>`);
      document.getElementById('yes').onclick = () => { closeSheet(); Store.reset(); go('#/login'); toast('Demo data reset'); };
    };
  }
}

/* ================= notifications ================= */

function viewNotifications() {
  setTop({ title: 'Notifications', back: '#/home' });
  setTabs(null);
  const me = Store.me();
  const list = Store.db.notifs.filter(n => n.userId === me.id);
  $view.innerHTML = `
    <div class="wrap narrow">
      <h1 class="page-title desk" style="margin-bottom:10px">Notifications</h1>
      ${list.length ? list.map(n => `
        <a class="notif ${n.read ? '' : 'unread'}" href="${n.link || '#/home'}">${icon(n.text.startsWith('Reminder') ? 'clock' : 'bell', 20)}<div>${esc(n.text)}<time>${timeAgo(n.time)}</time></div></a>`).join('')
        : `<div class="empty">${icon('bell', 30)}<h3>You're all caught up</h3><p>Requests, approvals and return reminders show up here.</p></div>`}
    </div>`;
  list.forEach(n => n.read = true);
  Store.save();
}

// Return reminders: one notification per booking when it is due within a day
function checkReminders() {
  const me = Store.me();
  if (!me) return;
  Store.db.bookings
    .filter(b => b.borrowerId === me.id && b.status === 'collected' && daysBetween(today(), b.end) <= 1 && !b.reminded)
    .forEach(b => {
      const it = Store.item(b.itemId);
      const when = isOverdue(b) ? 'is overdue' : (b.end === today() ? 'is due back today' : 'is due back tomorrow');
      if (!Store.db.notifs.some(n => n.userId === me.id && n.link === '#/booking/' + b.id && n.text.startsWith('Reminder')))
        Store.notify(me.id, `Reminder: ${it ? it.name : 'Item'} ${when}.`, '#/booking/' + b.id);
      b.reminded = true;
    });
  Store.save();
}

function notFound(msg) {
  setTop({ title: '', back: '#/home' });
  setTabs(null);
  $view.innerHTML = `<div class="wrap empty"><h3>We can't find that page</h3><p>${esc(msg || 'The link may be old, or the item was removed.')}</p><a class="btn ghost sm" href="#/home">Go to home</a></div>`;
}

/* ================= router ================= */

function route() {
  closeSheet();
  const [path, query] = location.hash.replace(/^#/, '').split('?');
  const parts = path.split('/').filter(Boolean);
  const params = new URLSearchParams(query || '');

  if (!Store.me() && !['login', 'register'].includes(parts[0])) return go('#/login');
  if (Store.me() && (!parts[0] || parts[0] === 'login' || parts[0] === 'register')) return go('#/home');

  window.scrollTo(0, 0);
  switch (parts[0]) {
    case 'login': return viewLogin();
    case 'register': return viewRegister();
    case 'home': return viewHome();
    case 'browse': return viewBrowse(params);
    case 'item': return viewItem(parts[1]);
    case 'request': return viewRequest(parts[1], params);
    case 'sent': return viewSent(parts[1]);
    case 'add': return viewAdd();
    case 'edit': return viewAdd(parts[1]);
    case 'activity': return viewActivity(params);
    case 'booking': return viewBooking(parts[1]);
    case 'chats': return viewChats();
    case 'chat': return viewChat(parts[1], parts[2]);
    case 'profile': return viewProfile();
    case 'user': return viewProfile(parts[1]);
    case 'notifications': return viewNotifications();
    default: return notFound();
  }
}

Store.load();
checkReminders();
window.addEventListener('hashchange', route);
route();
