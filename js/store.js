// Data layer. The prototype keeps everything in the browser (localStorage).
// In the full version this part would be replaced by Firebase (Firestore + Auth + Storage).

const STORE_KEY = 'shareshelf-data-v2';

const Store = {
  db: null,

  load() {
    const raw = localStorage.getItem(STORE_KEY);
    this.db = raw ? JSON.parse(raw) : seedData();
    this.save();
  },

  save() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(this.db));
    } catch (e) {
      // usually happens when too many big photos are stored
      alert('Storage is full. Try using smaller photos, or reset the demo data in Profile.');
    }
  },

  reset() {
    localStorage.removeItem(STORE_KEY);
    this.load();
  },

  newId(prefix) {
    return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  },

  // ---- users ----
  me() {
    return this.user(this.db.session);
  },
  user(id) {
    return this.db.users.find(u => u.id === id);
  },
  userByEmail(email) {
    return this.db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
  },
  addUser(u) {
    u.id = this.newId('u');
    u.joined = localDate();
    u.verified = true;
    this.db.users.push(u);
    this.save();
    return u;
  },

  // ---- items ----
  item(id) {
    return this.db.items.find(i => i.id === id);
  },
  addItem(it) {
    it.id = this.newId('i');
    it.created = new Date().toISOString();
    it.status = 'available';
    this.db.items.unshift(it);
    this.save();
    return it;
  },

  // ---- bookings ----
  booking(id) {
    return this.db.bookings.find(b => b.id === id);
  },
  addBooking(b) {
    b.id = this.newId('b');
    b.created = new Date().toISOString();
    b.status = 'requested';
    b.code = 'SS-' + Math.random().toString(36).slice(2, 6).toUpperCase();
    b.collectedAt = b.returnedAt = b.condBefore = b.condAfter = null;
    b.depositBack = false;
    b.reviewedBy = [];
    this.db.bookings.unshift(b);
    this.save();
    return b;
  },


  // ---- reviews / reputation ----
  reviewsFor(userId) {
    return this.db.reviews.filter(r => r.to === userId).sort((a, b) => b.date.localeCompare(a.date));
  },
  ratingOf(userId) {
    const rs = this.reviewsFor(userId);
    if (!rs.length) return null;
    return rs.reduce((s, r) => s + r.rating, 0) / rs.length;
  },
  // Survey suggestion: show objective numbers, not only stars
  statsOf(userId) {
    const asBorrower = this.db.bookings.filter(b => b.borrowerId === userId && b.status === 'returned');
    const onTime = asBorrower.filter(b => localDate(new Date(b.returnedAt)) <= b.end).length;
    const lent = this.db.bookings.filter(b => b.ownerId === userId && b.status === 'returned').length;
    return {
      borrowed: asBorrower.length,
      lent,
      onTimeRate: asBorrower.length ? Math.round((onTime / asBorrower.length) * 100) : null
    };
  },

  // ---- messages ----
  thread(itemId, a, b) {
    return this.db.messages
      .filter(m => m.itemId === itemId && ((m.from === a && m.to === b) || (m.from === b && m.to === a)))
      .sort((x, y) => x.time.localeCompare(y.time));
  },
  threadsOf(userId) {
  const map = {};
  this.db.messages
    .filter(m => m.from === userId || m.to === userId)
    .forEach(m => {
      const other = m.from === userId ? m.to : m.from;
      const key = m.itemId + '|' + other;

      if (!map[key]) map[key] = { itemId: m.itemId, other, unread: 0 };

      if (!map[key].time || map[key].time < m.time) {
        Object.assign(map[key], { last: m.text, time: m.time });
      }

      if (m.to === userId && m.read === false) map[key].unread++;
    });

  return Object.values(map).sort((a, b) => b.time.localeCompare(a.time));
  },

  send(itemId, from, to, text) {
    this.db.messages.push({
      id: this.newId('m'),
      itemId,
      from,
      to,
      text,
      time: new Date().toISOString(),
      read: false
    });
    this.save();
  },

  unreadMessages(userId) {
    return this.db.messages.filter(
      m => m.to === userId && m.read === false
    ).length;
  },

  markThreadRead(itemId, userId, otherId) {
    let changed = false;

    this.db.messages.forEach(m => {
      if (m.itemId === itemId && m.to === userId &&
          m.from === otherId && m.read === false) {
        m.read = true;
        changed = true;
      }
    });

    if (changed) this.save();
  },
  // ---- notifications ----
  notify(userId, text, link) {
    this.db.notifs.unshift({ id: this.newId('n'), userId, text, link, time: new Date().toISOString(), read: false });
    this.save();
  },
  unread(userId) {
    return this.db.notifs.filter(n => n.userId === userId && !n.read).length;
  }
};
