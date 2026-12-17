// Starting data for the prototype. Dates are relative to "today" so the demo never goes stale.

const CATEGORIES = [
  { id: 'study', name: 'Study' },
  { id: 'household', name: 'Household' },
  { id: 'electronics', name: 'Electronics' },
  { id: 'event', name: 'Event' },
  { id: 'sports', name: 'Sports' },
  { id: 'kitchen', name: 'Kitchen' }
];

const LOCATIONS = [
  'Kolej Mawar', 'Kolej Melati', 'Kolej Delima', 'Kolej Teratai',
  'Seksyen 7 (rented house)', 'Seksyen 2 (rented house)'
];

// YYYY-MM-DD in the phone's own timezone (toISOString would give UTC)
function localDate(d = new Date()) {
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function daysFromNow(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return localDate(d);
}

function hoursAgo(h) {
  return new Date(Date.now() - h * 3600 * 1000).toISOString();
}

function seedData() {
  const users = [
    { id: 'u1', name: 'Nurul Aina', nick: 'Aina', email: '2025162001@student.uitm.edu.my', location: 'Kolej Mawar', phone: '012-345 6781', joined: daysFromNow(-60), verified: true },
    { id: 'u2', name: 'Hakim Rosli', email: '2025158002@student.uitm.edu.my', location: 'Kolej Delima', phone: '013-222 4410', joined: daysFromNow(-45), verified: true },
    { id: 'u3', name: 'Farah Izzati', email: '2025140003@student.uitm.edu.my', location: 'Kolej Melati', phone: '017-889 0021', joined: daysFromNow(-30), verified: true },
    { id: 'u4', name: 'Danial Haziq', email: '2025119004@student.uitm.edu.my', location: 'Seksyen 7 (rented house)', phone: '011-5566 7788', joined: daysFromNow(-20), verified: true },
    { id: 'u5', name: 'Siti Hajar', nick: 'Hajar', email: '2025300005@student.uitm.edu.my', location: 'Kolej Teratai', phone: '019-310 4455', joined: daysFromNow(-12), verified: true },
    { id: 'u6', name: 'Amirul Hafiz', email: '2025171006@student.uitm.edu.my', location: 'Kolej Mawar', phone: '018-204 7731', joined: daysFromNow(-50), verified: true }
  ];

  const items = [
    { id: 'i1', pickup: 'Kolej Delima, Block B lobby. Weekdays after 5pm.', deposit: 0, maxDays: 7, ownerId: 'u2', name: 'Casio fx-570EX calculator', category: 'study', type: 'free', price: 0, unit: 'day', condition: 'Good', desc: 'Used for 2 sems. All buttons ok, battery just changed. Can borrow for exam week, just return after paper.', location: 'Kolej Delima', status: 'available', created: hoursAgo(80) },
    { id: 'i2', pickup: 'Kolej Melati, Block C ground floor. Text first.', deposit: 0, maxDays: 14, ownerId: 'u3', name: 'Philips rice cooker 1.8L', category: 'kitchen', type: 'paid', price: 3, unit: 'day', condition: 'Good', desc: 'Inner pot no scratches. Please wash before return. Comes with measuring cup.', location: 'Kolej Melati', status: 'available', created: hoursAgo(50) },
    { id: 'i3', pickup: 'Seksyen 7, Jalan Plumbum 7/102. Or I can bring to FSKM after class.', deposit: 0, maxDays: 3, ownerId: 'u4', name: 'Tripod 1.6m + phone holder', category: 'event', type: 'paid', price: 5, unit: 'borrow', condition: 'Like new', desc: 'Bought for FYP video, only used twice. Phone clip included. Good for presentation recording or event.', location: 'Seksyen 7 (rented house)', status: 'available', created: hoursAgo(30) },
    { id: 'i4', pickup: 'Kolej Delima, Block B lobby. Weekdays after 5pm.', deposit: 0, maxDays: 5, ownerId: 'u2', name: 'Panasonic iron', category: 'household', type: 'free', price: 0, unit: 'day', condition: 'Fair', desc: 'Dry iron, heats up fast. Cable a bit short so need extension.', location: 'Kolej Delima', status: 'available', created: hoursAgo(200) },
    { id: 'i5', pickup: 'Kolej Teratai cafe area. Weekends only.', deposit: 0, maxDays: 2, ownerId: 'u5', name: 'Yonex badminton racket (x2)', category: 'sports', type: 'free', price: 0, unit: 'day', condition: 'Good', desc: '2 rackets + 3 shuttlecocks. Strings ok. Usually free on weekends.', location: 'Kolej Teratai', status: 'available', created: hoursAgo(20) },
    { id: 'i6', pickup: 'Kolej Melati, Block C ground floor. Text first.', deposit: 0, maxDays: 7, ownerId: 'u3', name: 'Power bank 20000mAh', category: 'electronics', type: 'paid', price: 2, unit: 'day', condition: 'Good', desc: 'Xiaomi, fast charge, has USB-C cable. Fully charged before handover.', location: 'Kolej Melati', status: 'available', created: hoursAgo(10) },
    { id: 'i7', pickup: 'Kolej Mawar main gate guard house.', deposit: 0, maxDays: 7, ownerId: 'u1', name: 'Extension plug 4-way (3m)', category: 'household', type: 'free', price: 0, unit: 'day', condition: 'Good', desc: 'SIRIM approved, has on/off switch per socket.', location: 'Kolej Mawar', status: 'available', created: hoursAgo(100) },
    { id: 'i8', pickup: 'Seksyen 7, Jalan Plumbum 7/102. Evenings.', deposit: 50, maxDays: 3, ownerId: 'u4', name: 'Mini projector', category: 'electronics', type: 'paid', price: 10, unit: 'day', condition: 'Good', desc: 'HDMI + USB. Ok for movie night or club meeting, not very bright in daylight. Remote included.', location: 'Seksyen 7 (rented house)', status: 'available', created: hoursAgo(140) },
    { id: 'i9', pickup: 'Kolej Teratai cafe area. Weekends only.', deposit: 0, maxDays: 3, ownerId: 'u5', name: 'Pensonic blender', category: 'kitchen', type: 'paid', price: 3, unit: 'day', condition: 'Fair', desc: 'Small blender, ok for smoothies and sambal. Jug has small crack line on top but no leak.', location: 'Kolej Teratai', status: 'available', created: hoursAgo(60) },
    { id: 'i10', pickup: 'Kolej Delima, Block B lobby. Weekdays after 5pm.', deposit: 30, maxDays: 3, ownerId: 'u2', name: 'Graduation robe (degree)', category: 'event', type: 'paid', price: 15, unit: 'borrow', condition: 'Like new', desc: 'Size M. Already dry cleaned. For convo photoshoot or actual convo.', location: 'Kolej Delima', status: 'available', created: hoursAgo(15) },
    { id: 'i11', pickup: 'Kolej Mawar main gate guard house.', deposit: 0, maxDays: 7, ownerId: 'u1', name: 'Yoga mat 6mm', category: 'sports', type: 'free', price: 0, unit: 'day', condition: 'Good', desc: 'Purple, non-slip. I wipe it after every use.', location: 'Kolej Mawar', status: 'available', created: hoursAgo(5) },
    { id: 'i12', pickup: 'Kolej Melati, Block C ground floor. Text first.', deposit: 0, maxDays: 30, ownerId: 'u3', name: 'Technology Entrepreneurship textbook', category: 'study', type: 'free', price: 0, unit: 'day', condition: 'Fair', desc: 'Some highlights inside. Borrow for the whole sem if you want.', location: 'Kolej Melati', status: 'available', created: hoursAgo(300) },
    { id: 'i13', pickup: 'Kolej Teratai cafe area. Weekends only.', deposit: 30, maxDays: 14, ownerId: 'u5', name: 'Cabin luggage 20"', category: 'household', type: 'paid', price: 5, unit: 'day', condition: 'Good', desc: 'Hard case, 4 wheels, TSA lock. Good for semester break balik kampung.', location: 'Kolej Teratai', status: 'available', created: hoursAgo(40) },
    { id: 'i14', pickup: 'Kolej Mawar, Block A room 2-14. Knock or WhatsApp.', deposit: 0, maxDays: 3, ownerId: 'u6', name: 'HDMI to USB-C adapter', category: 'electronics', type: 'free', price: 0, unit: 'day', condition: 'Good', desc: 'Ugreen brand. Works with MacBook and most Android phones. For presentations in class or connecting to the TV room.', location: 'Kolej Mawar', status: 'available', created: hoursAgo(26) },
    { id: 'i15', pickup: 'Kolej Mawar, Block A room 2-14. Knock or WhatsApp.', deposit: 0, maxDays: 2, ownerId: 'u6', name: 'Folding table 4ft (for booths)', category: 'event', type: 'paid', price: 5, unit: 'borrow', condition: 'Fair', desc: 'Used for our club booth at Hari Kokurikulum. Some scratches on top, legs lock properly. You need to carry it yourself, about 8kg.', location: 'Kolej Mawar', status: 'available', created: hoursAgo(70) }
  ];

  const bookings = [
    // Aina (u1) borrowing Hakim's iron, currently with her
    { id: 'b1', itemId: 'i4', borrowerId: 'u1', ownerId: 'u2', start: daysFromNow(-2), end: daysFromNow(1), status: 'collected', note: 'Need it for interview tomorrow', total: 0, payment: 'none', code: 'SS-4K7Q', created: hoursAgo(60), collectedAt: hoursAgo(44), returnedAt: null, condBefore: null, condAfter: null, reviewedBy: [] },
    // Danial asks Aina for her extension plug, waiting for her approval
    { id: 'b2', itemId: 'i7', borrowerId: 'u4', ownerId: 'u1', start: daysFromNow(1), end: daysFromNow(3), status: 'requested', note: 'For group discussion at my house, plug points not enough', total: 0, payment: 'none', code: 'SS-9DX2', created: hoursAgo(3), collectedAt: null, returnedAt: null, condBefore: null, condAfter: null, reviewedBy: [] },
    // Aina's textbook request to Farah, approved
    { id: 'b3', itemId: 'i12', borrowerId: 'u1', ownerId: 'u3', start: daysFromNow(0), end: daysFromNow(14), status: 'approved', note: 'For ENT600 assignment', total: 0, payment: 'none', code: 'SS-T6M8', created: hoursAgo(26), collectedAt: null, returnedAt: null, condBefore: null, condAfter: null, reviewedBy: [] },
    // past completed ones (history + ratings)
    { id: 'b4', itemId: 'i6', borrowerId: 'u1', ownerId: 'u3', start: daysFromNow(-15), end: daysFromNow(-13), status: 'returned', note: '', total: 6, payment: 'paid', code: 'SS-P2W5', created: hoursAgo(400), collectedAt: hoursAgo(360), returnedAt: hoursAgo(312), condBefore: null, condAfter: null, reviewedBy: ['u1', 'u3'] },
    { id: 'b5', itemId: 'i5', borrowerId: 'u2', ownerId: 'u5', start: daysFromNow(-9), end: daysFromNow(-8), status: 'returned', note: '', total: 0, payment: 'none', code: 'SS-B8R1', created: hoursAgo(240), collectedAt: hoursAgo(216), returnedAt: hoursAgo(190), condBefore: null, condAfter: null, reviewedBy: ['u2', 'u5'] },
    { id: 'b6', itemId: 'i11', borrowerId: 'u3', ownerId: 'u1', start: daysFromNow(-7), end: daysFromNow(-4), status: 'returned', note: '', total: 0, payment: 'none', code: 'SS-Y3N4', created: hoursAgo(200), collectedAt: hoursAgo(168), returnedAt: hoursAgo(98), condBefore: null, condAfter: null, reviewedBy: ['u3', 'u1'] },
    { id: 'b7', itemId: 'i3', borrowerId: 'u2', ownerId: 'u4', start: daysFromNow(-20), end: daysFromNow(-19), status: 'returned', note: '', total: 5, payment: 'paid', code: 'SS-H5C9', created: hoursAgo(520), collectedAt: hoursAgo(480), returnedAt: hoursAgo(470), condBefore: null, condAfter: null, reviewedBy: ['u2', 'u4'] }
  ];

  bookings.push({ id: 'b8', itemId: 'i2', borrowerId: 'u5', ownerId: 'u3', start: daysFromNow(3), end: daysFromNow(6), status: 'approved', note: 'Housemate going back kampung, need for a few days', total: 12, payment: 'pending', code: 'SS-R7K3', created: hoursAgo(30), collectedAt: null, returnedAt: null, condBefore: null, condAfter: null, reviewedBy: [] });

  const reviews = [
    { id: 'r1', bookingId: 'b4', from: 'u1', to: 'u3', rating: 5, comment: 'Power bank fully charged, Farah very friendly.', date: hoursAgo(300) },
    { id: 'r2', bookingId: 'b4', from: 'u3', to: 'u1', rating: 5, comment: 'Returned on time and paid straight away. Thanks!', date: hoursAgo(300) },
    { id: 'r3', bookingId: 'b5', from: 'u2', to: 'u5', rating: 4, comment: 'Rackets ok, one grip a bit worn.', date: hoursAgo(180) },
    { id: 'r4', bookingId: 'b5', from: 'u5', to: 'u2', rating: 5, comment: 'Returned early, shuttles all there.', date: hoursAgo(180) },
    { id: 'r5', bookingId: 'b6', from: 'u3', to: 'u1', rating: 4, comment: 'Mat clean. Collection was a bit late but ok.', date: hoursAgo(90) },
    { id: 'r6', bookingId: 'b6', from: 'u1', to: 'u3', rating: 5, comment: 'Returned in good condition.', date: hoursAgo(90) },
    { id: 'r7', bookingId: 'b7', from: 'u2', to: 'u4', rating: 5, comment: 'Tripod very stable, recommended.', date: hoursAgo(460) },
    { id: 'r8', bookingId: 'b7', from: 'u4', to: 'u2', rating: 4, comment: 'Ok, came 10 min late to return.', date: hoursAgo(460) }
  ];

  const messages = [
    { id: 'm1', itemId: 'i4', from: 'u1', to: 'u2', text: 'Assalamualaikum, can I borrow the iron until Friday? Got interview', time: hoursAgo(62) },
    { id: 'm2', itemId: 'i4', from: 'u2', to: 'u1', text: 'Waalaikumsalam, boleh. I approve already. Can collect at Delima lobby after 5pm', time: hoursAgo(58) },
    { id: 'm3', itemId: 'i4', from: 'u1', to: 'u2', text: 'Okay thank you! See you at 5.30', time: hoursAgo(57) },
    { id: 'm4', itemId: 'i12', from: 'u3', to: 'u1', text: 'Hi Aina, approved. I am at Melati block C, just text me when you reach', time: hoursAgo(20), read: false },
    { id: 'm5', itemId: 'i7', from: 'u4', to: 'u1', text: 'Hi, is the extension still available this weekend?', time: hoursAgo(3), read: false }
  ];

  const notifs = [
    { id: 'n1', userId: 'u1', text: 'Danial Haziq requested to borrow your Extension plug 4-way (3m).', link: '#/booking/b2', time: hoursAgo(3), read: false },
    { id: 'n2', userId: 'u1', text: 'Farah Izzati approved your request for Technology Entrepreneurship textbook.', link: '#/booking/b3', time: hoursAgo(20), read: false },
    { id: 'n3', userId: 'u1', text: 'Reminder: Panasonic iron is due back tomorrow.', link: '#/booking/b1', time: hoursAgo(1), read: false }
  ];

  return { users, items, bookings, reviews, messages, notifs, reports: [], session: null, version: 2 };
}
