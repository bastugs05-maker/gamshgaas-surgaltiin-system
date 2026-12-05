// Өдөр тутмын сануулга (утасны апп руу push мэдэгдэл).
// VAPID түлхүүрийг анх ажиллахад автоматаар үүсгэж мэдээллийн санд хадгална.
const webpush = require('web-push');
const { db, getSettings, setSetting } = require('./db');
const daily = require('./daily');

let ready = false;
function init() {
  let s = getSettings();
  if (!s.vapid) {
    const k = webpush.generateVAPIDKeys();
    setSetting('vapid_public', k.publicKey);
    setSetting('vapid_private', k.privateKey);
    s = getSettings();
  }
  webpush.setVapidDetails('mailto:admin@uurchlult.mn', s.vapid.publicKey, s.vapid.privateKey);
  ready = true;
  return s.vapid.publicKey;
}
const publicKey = () => (ready ? getSettings().vapid.publicKey : init());

function save(userId, sub) {
  if (!sub || !sub.endpoint) return false;
  db.prepare('INSERT INTO push_subs (endpoint, user_id, data, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(endpoint) DO UPDATE SET user_id = excluded.user_id, data = excluded.data')
    .run(String(sub.endpoint), userId, JSON.stringify(sub), Date.now());
  return true;
}
function remove(endpoint) { db.prepare('DELETE FROM push_subs WHERE endpoint = ?').run(String(endpoint || '')); }

// Идэвхтэй эрхтэй гишүүдэд (эсвэл тодорхой хэрэглэгчид) илгээнэ
async function send(payload, { userId = null } = {}) {
  if (!ready) init();
  const now = Date.now();
  const rows = userId
    ? db.prepare('SELECT * FROM push_subs WHERE user_id = ?').all(userId)
    : db.prepare('SELECT p.* FROM push_subs p JOIN users u ON u.id = p.user_id WHERE u.keto_until > ? OR u.carnivore_until > ?').all(now, now);
  let ok = 0;
  for (const r of rows) {
    try {
      await webpush.sendNotification(JSON.parse(r.data), JSON.stringify(payload), { TTL: 3600 });
      ok++;
    } catch (e) {
      if (e.statusCode === 404 || e.statusCode === 410) remove(r.endpoint); // унтраасан/устгасан
      else console.error('push алдаа', e.statusCode || e.message);
    }
  }
  return { sent: ok, total: rows.length };
}

// Админы утас руу (шинэ төлбөр гэх мэт)
function saveAdmin(sub) {
  if (!sub || !sub.endpoint) return false;
  db.prepare('INSERT INTO admin_push (endpoint, data, created_at) VALUES (?, ?, ?) ON CONFLICT(endpoint) DO UPDATE SET data = excluded.data').run(String(sub.endpoint), JSON.stringify(sub), Date.now());
  return true;
}
function removeAdmin(endpoint) { db.prepare('DELETE FROM admin_push WHERE endpoint = ?').run(String(endpoint || '')); }
async function sendAdmin(payload) {
  if (!ready) init();
  for (const r of db.prepare('SELECT * FROM admin_push').all()) {
    try { await webpush.sendNotification(JSON.parse(r.data), JSON.stringify(payload), { TTL: 86400 }); }
    catch (e) { if (e.statusCode === 404 || e.statusCode === 410) removeAdmin(r.endpoint); else console.error('admin push алдаа', e.statusCode || e.message); }
  }
}

// Улаанбаатарын цагаар өдөр бүр
const SCHEDULE = [
  { at: '07:30', kind: 'morning', title: 'Өглөөний мэнд ☀️', body: 'Өлөн элгэн дээрээ 640 мл бүлээн усаа уугаарай.' },
  { at: '08:00', title: 'Өглөөний хоол 🍳', body: 'Өглөөний хоолны цаг (08–10). Өнөөдрийн жороо нээгээрэй.' },
  { at: '12:00', title: 'Өдрийн хоол 🥗', body: 'Өдрийн хоолны цаг (12–14). Жороо нээгээрэй.' },
  { at: '16:00', title: 'Оройн хоол 🍲', body: 'Оройн хоол эсвэл мацаг (16–18) — цэсээ шалгаарай. Өдрөө дуусгасан бол ✓ тэмдэглээрэй!' },
  { at: '10:00', kind: 'renew' },
];

async function sendRows(rows, payload) {
  let ok = 0;
  for (const r of rows) {
    try { await webpush.sendNotification(JSON.parse(r.data), JSON.stringify(payload), { TTL: 3600 }); ok++; }
    catch (e) { if (e.statusCode === 404 || e.statusCode === 410) remove(r.endpoint); else console.error('push алдаа', e.statusCode || e.message); }
  }
  return ok;
}
// Өглөө: гишүүн бүрт өөрийн ордны зурхай + урмын үг + усны сануулга
async function sendMorning(item) {
  if (!ready) init();
  const now = Date.now();
  const rows = db.prepare('SELECT p.*, u.zodiac FROM push_subs p JOIN users u ON u.id = p.user_id WHERE u.keto_until > ? OR u.carnivore_until > ?').all(now, now);
  const d = daily.ubDate();
  for (const r of rows) {
    const t = daily.today(r.zodiac, d);
    const body = (t.sign ? `${t.sign.s} ${t.sign.n}: ${t.horo}\n` : '') + `💪 ${t.quote}\n💧 ${item.body}`;
    await sendRows([r], { title: item.title, body, url: '/app' });
  }
}
// Эрх дуусахаас 2 хоногийн өмнө нэг удаа сануулна
async function sendRenew() {
  if (!ready) init();
  const now = Date.now(), soon = now + 2.5 * 86400000;
  const users = db.prepare('SELECT id, keto_until, carnivore_until, renew_notified FROM users WHERE (keto_until > ? AND keto_until <= ?) OR (carnivore_until > ? AND carnivore_until <= ?)').all(now, soon, now, soon);
  for (const u of users) {
    const ends = [['keto', u.keto_until], ['carnivore', u.carnivore_until]].filter(([, t]) => t > now && t <= soon).sort((a, b) => a[1] - b[1]);
    const [prog, until] = ends[0];
    if (u.renew_notified === until) continue;
    // Нөгөө хөтөлбөр нь удаан хүчинтэй бол сануулахгүй (багц гэх мэт)
    const other = prog === 'keto' ? u.carnivore_until : u.keto_until;
    db.prepare('UPDATE users SET renew_notified = ? WHERE id = ?').run(until, u.id);
    const days = Math.max(1, Math.ceil((until - now) / 86400000));
    const subs = db.prepare('SELECT * FROM push_subs WHERE user_id = ?').all(u.id);
    if (!subs.length) continue;
    await sendRows(subs, { title: '⏳ Таны эрх удахгүй дуусна', body: `${prog === 'keto' ? 'Кето' : 'Карнивор'} хөтөлбөрийн эрх ${days} хоногийн дараа дуусна. Одоо сунгавал үлдсэн хоног дээр чинь нэмэгдэнэ.`, url: other > until ? '/app' : `/buy?plan=${prog}` });
  }
}
function ubNow() {
  const d = new Date(Date.now() + 8 * 3600 * 1000); // UTC+8
  return { date: d.toISOString().slice(0, 10), hm: d.toISOString().slice(11, 16) };
}
function startScheduler() {
  try { init(); } catch (e) { console.error('VAPID алдаа', e); return; }
  setInterval(() => {
    const s = getSettings();
    if (!s.pushOn) return;
    const { date, hm } = ubNow();
    for (const item of SCHEDULE) {
      if (hm < item.at) continue;
      const key = `push_sent_${item.at}`;
      const last = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
      if (last && last.value === date) continue;
      // 30 минутаас хоцорсон бол (сервер унтарч байсан) тухайн өдөр алгасна
      const [h, m] = item.at.split(':').map(Number);
      const [nh, nm] = hm.split(':').map(Number);
      setSetting(key, date);
      if (nh * 60 + nm - (h * 60 + m) > 30) continue;
      const job = item.kind === 'morning' ? sendMorning(item) : item.kind === 'renew' ? sendRenew() : send({ title: item.title, body: item.body, url: '/app' });
      job.catch((e) => console.error(e));
    }
  }, 60 * 1000);
}

module.exports = { sendMorning, sendRenew, publicKey, save, remove, send, saveAdmin, removeAdmin, sendAdmin, startScheduler, SCHEDULE };
