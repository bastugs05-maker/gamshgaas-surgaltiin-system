require('dotenv').config();
const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');
const express = require('express');
const cookieSession = require('cookie-session');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const { db, DATA_DIR, getSettings, setSetting, access, extend, fulfill, refCode, creditFor } = require('./db');
const push = require('./push');
const { shoppingList } = require('./shop');
const qpay = require('./qpay');
const daily = require('./daily');
const advice = require('./advice');
const V = require('./views');

// Өдрийн мэдээлэл: анх удаа бол анхны утгаар дүүргээд ачаална
if (!db.prepare('SELECT COUNT(*) c FROM day_info').get().c) {
  const ins = db.prepare('INSERT OR IGNORE INTO day_info (program, menu, day, title, quote, fat, protein, carb) VALUES (@program, @menu, @day, @title, @quote, @fat, @protein, @carb)');
  for (const r of V.dayInfoDefaults()) ins.run(r);
}
const reloadDayInfo = () => V.setDayInfo(db.prepare('SELECT * FROM day_info').all());
reloadDayInfo();

const app = express();
const PROD = process.env.NODE_ENV === 'production';
if (PROD) app.set('trust proxy', 1);

if (!process.env.SESSION_SECRET && PROD) throw new Error('SESSION_SECRET тохируулаагүй байна');
if (!process.env.ADMIN_PASSWORD) console.warn('АНХААР: ADMIN_PASSWORD тохируулаагүй — админ хэсэг нээгдэхгүй.');

app.use(express.urlencoded({ extended: false }));
app.use(express.json());
app.use(cookieSession({
  name: 'sess',
  keys: [process.env.SESSION_SECRET || 'dev-only-secret'],
  maxAge: 60 * 24 * 60 * 60 * 1000,
  sameSite: 'lax',
  httpOnly: true,
  secure: PROD,
}));
app.get('/style.css', (req, res) => res.sendFile(path.join(__dirname, 'style.css')));
// Утасны апп (PWA)
app.get('/manifest.webmanifest', (req, res) => res.type('application/manifest+json').sendFile(path.join(__dirname, 'manifest.webmanifest')));
// Админы тусдаа апп
app.get('/admin.webmanifest', (req, res) => res.type('application/manifest+json').send(JSON.stringify({
  id: '/admin', name: 'Өөрийгөө Өөрчлөх 10 хоног · Админ', short_name: '10 хоног Админ', lang: 'mn',
  start_url: '/admin', scope: '/admin', display: 'standalone', background_color: '#f6f1e7', theme_color: '#b23a8f',
  icons: [
    { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
})));
app.get('/sw.js', (req, res) => { res.set('Cache-Control', 'no-cache'); res.type('application/javascript').sendFile(path.join(__dirname, 'sw.js')); });
app.get(/^\/icon-(180|192|512|maskable-512)\.png$/, (req, res) => res.sendFile(path.join(__dirname, `icon-${req.params[0]}.png`)));
app.use('/uploads', express.static(path.join(DATA_DIR, 'uploads')));

const upload = multer({
  storage: multer.diskStorage({
    destination: path.join(DATA_DIR, 'uploads'),
    filename: (req, file, cb) => cb(null, crypto.randomBytes(12).toString('hex') + (path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, '') || '.jpg')),
  }),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, /^image\/(jpeg|png|webp|gif)$/.test(file.mimetype)),
});

const normPhone = (p) => String(p || '').replace(/\D/g, '');
const currentUser = (req) => (req.session.uid ? db.prepare('SELECT * FROM users WHERE id = ?').get(req.session.uid) : null);
const requireUser = (req, res, next) => { req.user = currentUser(req); if (!req.user) return res.redirect('/login'); next(); };
const requireAdmin = (req, res, next) => (req.session.admin ? next() : res.redirect('/admin/login'));
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// ---------- Нийтийн хуудас ----------
// Гишүүдийн үр дүн — нэг удаа автоматаар нэмнэ (2026-12-05)
(() => {
  if (db.prepare("SELECT value FROM settings WHERE key='stories_seed_1205'").get()) return;
  const S = [ // [нэр, үр дүн, сэтгэгдэл] — эхнийх нь хамгийн дээр харагдана
    ['Гишүүн', '−6.2 кг · 14 хоног', 'Өглөөний мэндээ. 14 хоногт нийтдээ жин −6.2 кг, бэлхүүсний тойрог −4 см, гуяны тойрог −4 см-ээр багасжээ.'],
    ['Гишүүн', '86 → 72 кг · 2 сар', 'Нээх алдаагүй 2 сар явсан. 86 кг-тай орж байсан, өнөөдрийн жин 72 кг болжээ. Гурил, будаа, амттан бол үнэхээр тоохоо больсон.'],
    ['Гишүүн', '−15 кг · 50 хоног', 'Танд баярлаж байгаа шүү. 50 хоногт 15 кг хассан ❤️'],
    ['Гишүүн', 'Эрч хүч нэмэгдсэн', 'Бие хөнгөрөөд, эрч хүч нэмэгдсэн, ядралт багассан, мэдрэмж үнэхээр гоё байна 💯❤️ Баярлалаа багшаа 🥰'],
    ['Гишүүн', '−5 кг · 14 хоног', 'Энэ сайхан группт хамрагдаад 14 хоногт 5 кг хасаж чадлаа. Маш их баярлалаа, цаашид ч жингээ бууруулах санаатай байна 🥰'],
    ['Гишүүн', 'Шинэ дадал', 'Дадал болгосон зүйлс маш их байлаа. Өглөө 640 мл ус уудаг болсон. Хоолныхоо порцыг байнга ихдүүлдэг байсан бол одоо хоолоо сайн зажилж иддэг болсон. Өлсөхөө больсон. Өдөрт уух усаа 1 литр орчмоор нэмэгдүүлсэн.'],
    ['Гишүүн', '−6 кг', 'Баярлалаа багшаа 🥰 6 кг хаяж чадсан байна 🤭'],
    ['Гишүүн', 'Нийт −10 кг', 'Энэ удаа 3 кг хассан, нийтдээ 10 кг. Сүүлийн 4 хоног жаахан завхарсан ч дахиад үргэлжлүүлнэ дээ.'],
    ['Гишүүн', '−4.8 кг', 'Бие өвдөөд 3 хоног алдсан ч гэсэн 4.8 кг хассан. Ханиад эдгэчихвэл 6 кг-д хүрэх байх. Багшдаа баярлалаа 💕'],
    ['Гишүүн', '−4.4 кг · 14 хоног', 'Өглөөний мэнд, 14 хоногт 4.4 кг хасчээ. Баярлалаа багшаа.'],
    ['Гишүүн', '−3.8 кг · 14 хоног', '14 хоногт 3.8 кг болж байна шүү. Багшдаа баярлалаа.'],
    ['Гишүүн', '−3.6 кг · 14 хоног', '3.6 кг хаслаа. Ойрын бараг 3 жилдээ мэдрээгүй мэдрэмж, хүрч чадахгүй байсан зорилго маань байлаа. Зөвлөгөө, зөвлөмжүүдээс маш их зүйл мэдэж авлаа. Дахин орж үлдсэн зорилгоо биелүүлнэ.'],
    ['Гишүүн', '−3.6 кг · 14 хоног', 'Өдрийн мэнд, 14 хоногт 3.6 кг хасчээ. Багшдаа баярлалаа 🥰'],
    ['Гишүүн', 'Урам зориг', 'Маш их урам авдаг юм байна. Өглөө жин дээрээ зогсох гээд л догдлоод… жаргаж турна гэдэг нь болж байна даа.'],
  ];
  const ins = db.prepare('INSERT INTO stories (name, result, text, image, published, created_at) VALUES (?, ?, ?, NULL, 1, ?)');
  const now = Date.now();
  db.transaction(() => { S.slice().reverse().forEach(([n, r, t], i) => ins.run(n, r, t, now + i)); setSetting('stories_seed_1205', '1'); })();
})();

app.get('/', (req, res) => res.send(V.landing(getSettings(), currentUser(req), db.prepare('SELECT * FROM stories WHERE published = 1 ORDER BY id DESC LIMIT 20').all())));

// Найзын урилгын холбоос
app.get('/r/:code', (req, res) => {
  const ref = db.prepare('SELECT id FROM users WHERE ref_code = ?').get(String(req.params.code || '').toLowerCase());
  if (ref) req.session.ref = ref.id;
  res.redirect('/');
});

// Нээлттэй: 1-р өдрийн цэс
const MEAL_ORDER = "CASE meal WHEN 'Ундаа' THEN 0 WHEN 'Өглөө' THEN 1 WHEN 'Өдөр' THEN 2 WHEN 'Зууш' THEN 3 WHEN 'Орой' THEN 4 ELSE 5 END";
app.get('/try', (req, res) => {
  const prog = req.query.program === 'carnivore' ? 'carnivore' : 'keto';
  const first = db.prepare('SELECT MIN(menu) m FROM recipes WHERE program = ? AND published = 1').get(prog).m || 1;
  const recipes = db.prepare(`SELECT * FROM recipes WHERE program = ? AND menu = ? AND day = 1 AND published = 1 ORDER BY ${MEAL_ORDER}, id`).all(prog, first);
  res.send(V.tryPage(prog, recipes, getSettings()));
});
app.get('/quiz', (req, res) => res.send(V.quiz(getSettings())));

app.get('/buy', (req, res) => {
  const plan = V.PLANS[req.query.plan] ? req.query.plan : 'bundle';
  res.send(V.buyForm(plan, getSettings(), currentUser(req)));
});

app.post('/buy', wrap(async (req, res) => {
  const s = getSettings();
  const plan = V.PLANS[req.body.plan] ? req.body.plan : null;
  let user = currentUser(req);
  const fail = (msg) => res.status(400).send(V.buyForm(plan || 'bundle', s, user, msg));
  if (!plan) return fail('Хөтөлбөрөө сонгоно уу.');
  if (!req.body.health_ok) return fail('Эрүүл мэндийн анхааруулгыг уншаад чагтална уу.');

  if (!user) {
    const phone = normPhone(req.body.phone);
    const pw = String(req.body.password || '');
    if (phone.length !== 8) return fail('Утасны дугаараа 8 оронтойгоор оруулна уу.');
    if (pw.length < 6) return fail('Нууц үг хамгийн багадаа 6 тэмдэгт байна.');
    user = db.prepare('SELECT * FROM users WHERE phone = ?').get(phone);
    if (user) {
      if (!bcrypt.compareSync(pw, user.password_hash)) return fail('Энэ дугаар бүртгэлтэй байна. Нууц үг буруу байна.');
    } else {
      const refBy = req.session.ref && db.prepare('SELECT id FROM users WHERE id = ?').get(req.session.ref) ? req.session.ref : null;
      const tDays = s.trialDays;
      const id = db.prepare('INSERT INTO users (phone, password_hash, created_at, referred_by, trial_until, trial_plan) VALUES (?, ?, ?, ?, ?, ?)').run(phone, bcrypt.hashSync(pw, 10), Date.now(), refBy, tDays ? Date.now() + tDays * 86400000 : 0, tDays ? plan : null).lastInsertRowid;
      if (tDays) req.session.trialNew = 1;
      user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
    }
    req.session.uid = user.id;
  }

  const credit = creditFor(user, s.prices[plan]);
  const amount = s.prices[plan] - credit;
  const orderId = db.prepare('INSERT INTO orders (user_id, plan, amount, days, created_at, credit_used) VALUES (?, ?, ?, ?, ?, ?)').run(user.id, plan, amount, s.days, Date.now(), credit).lastInsertRowid;
  // Банкны QR-аар гараар төлөх горим: админ шалгаад баталгаажуулна
  if (s.payMode === 'manual') {
    const t = req.session.trialNew; delete req.session.trialNew;
    return res.redirect(`/pay/${orderId}${t ? '?trial=1' : ''}`);
  }
  try {
    const inv = await qpay.createInvoice({ orderId, amount, phone: user.phone, description: `${V.PLANS[plan].name} — ${s.days} хоног` });
    db.prepare('UPDATE orders SET invoice_id = ?, qr_image = ?, short_url = ?, bank_urls = ? WHERE id = ?')
      .run(inv.invoice_id, inv.qr_image, inv.qPay_shortUrl || null, JSON.stringify(inv.urls || []), orderId);
  } catch (e) {
    console.error(e);
    return fail('QPay нэхэмжлэх үүсгэхэд алдаа гарлаа. Дахин оролдоно уу.');
  }
  res.redirect(`/pay/${orderId}`);
}));

const ownOrder = (req) => {
  const o = db.prepare('SELECT * FROM orders WHERE id = ?').get(Number(req.params.id));
  return o && o.user_id === req.session.uid ? o : null;
};

app.get('/pay/:id', (req, res) => {
  const o = ownOrder(req);
  if (!o) return res.redirect('/login');
  if (o.status === 'paid') return res.redirect('/app');
  const s = getSettings();
  res.send(V.payPage(o, qpay.MOCK, s.payMode === 'manual' ? { qr: s.manualQr, bank: s.bank, note: s.manualNote, contact: s.trainingUrl, trial: req.query.trial ? s.trialDays : 0, phone: req.session.uid && db.prepare('SELECT phone FROM users WHERE id = ?').get(req.session.uid).phone } : null));
});

// Худалдан авагч «Төлбөрөө төлсөн» гэж мэдэгдэнэ → админд мэдэгдэл
app.post('/pay/:id/claim', (req, res) => {
  const o = ownOrder(req);
  if (!o) return res.status(404).json({ ok: false });
  if (o.status === 'pending' && !o.claimed_at) {
    db.prepare('UPDATE orders SET claimed_at = ? WHERE id = ?').run(Date.now(), o.id);
    const u = db.prepare('SELECT phone FROM users WHERE id = ?').get(o.user_id);
    push.sendAdmin({ title: '💰 Төлбөр төлсөн', body: `${u.phone} · ${V.PLANS[o.plan].name} · ${String(o.amount).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}₮ · #${o.id} — шалгаад баталгаажуулна уу`, url: '/admin' }).catch(() => {});
  }
  res.json({ ok: true });
});
app.get('/pay/:id/status', wrap(async (req, res) => {
  const o = ownOrder(req);
  if (!o) return res.status(404).json({ paid: false });
  if (o.status === 'paid') return res.json({ paid: true });
  if (o.invoice_id && !String(o.invoice_id).startsWith('MOCK') && await qpay.isPaid(o.invoice_id, o.amount)) fulfill(o.id);
  res.json({ paid: db.prepare('SELECT status FROM orders WHERE id = ?').get(o.id).status === 'paid' });
}));

// Зөвхөн QPAY_MOCK=1 үед (турших). Бодит ажиллагаанд идэвхгүй.
app.post('/pay/:id/mock', (req, res) => {
  if (!qpay.MOCK) return res.status(404).end();
  const o = ownOrder(req);
  if (o) fulfill(o.id);
  res.redirect('/app?welcome=1');
});

// QPay төлбөр орсны дараа энэ хаяг руу мэдэгдэнэ. Бид QPay-ээс дахин шалгаж баталгаажуулна.
app.all('/qpay/callback', wrap(async (req, res) => {
  if (process.env.CALLBACK_SECRET && req.query.key !== process.env.CALLBACK_SECRET) return res.status(403).send('forbidden');
  const o = db.prepare('SELECT * FROM orders WHERE id = ?').get(Number(req.query.order));
  if (o && o.status === 'pending' && o.invoice_id && await qpay.isPaid(o.invoice_id, o.amount)) fulfill(o.id);
  res.send('SUCCESS');
}));

// ---------- Нэвтрэх ----------
app.get('/login', (req, res) => res.send(V.login()));
app.post('/login', (req, res) => {
  const u = db.prepare('SELECT * FROM users WHERE phone = ?').get(normPhone(req.body.phone));
  if (!u || !bcrypt.compareSync(String(req.body.password || ''), u.password_hash)) return res.status(401).send(V.login('Утас эсвэл нууц үг буруу байна.'));
  req.session.uid = u.id;
  res.redirect('/app');
});
app.post('/logout', (req, res) => { req.session.uid = null; res.redirect('/'); });

// ---------- Гишүүний хэсэг ----------
// Өдөр тутмын тэмдэглэл (цуваа / streak)
const checkin = (uid) => db.prepare('INSERT OR IGNORE INTO checkins (user_id, d) VALUES (?, ?)').run(uid, daily.ubDate());
function streakOf(uid) {
  const ds = new Set(db.prepare('SELECT d FROM checkins WHERE user_id = ? ORDER BY d DESC LIMIT 400').all(uid).map((r) => r.d));
  const today = daily.ubDate();
  let t = Date.parse(today + 'T00:00:00Z');
  if (!ds.has(today)) t -= 86400000; // өнөөдөр хараахан тэмдэглээгүй бол өчигдрөөс тоолно
  let n = 0;
  while (ds.has(new Date(t).toISOString().slice(0, 10))) { n++; t -= 86400000; }
  return { n, today: ds.has(today), total: ds.size };
}
const waterOf = (uid) => (db.prepare('SELECT cups FROM water WHERE user_id = ? AND d = ?').get(uid, daily.ubDate()) || { cups: 0 }).cups;
const lastPending = (uid) => db.prepare("SELECT id FROM orders WHERE user_id = ? AND status = 'pending' ORDER BY id DESC").get(uid);
const trialInfo = (user) => { const a = access(user); if (!a.trial) return null; const p = lastPending(user.id); return { left: Math.max(1, Math.ceil((a.trialUntil - Date.now()) / 86400000)), pay: p ? `/pay/${p.id}` : `/buy?plan=${user.trial_plan || 'keto'}` }; };
const todayInfo = (user) => ({ trial: trialInfo(user), ...daily.today(user.zodiac), streak: streakOf(user.id), zodiacs: daily.ZODIAC, water: { cups: waterOf(user.id), goal: push.WATER_GOAL, on: !!user.water_on } });

app.get('/app', requireUser, (req, res) => {
  const acc = access(req.user);
  if (!acc.any) return res.send(V.expired(getSettings(), req.user, db.prepare("SELECT id, plan, amount FROM orders WHERE user_id = ? AND status = 'pending' ORDER BY id DESC").get(req.user.id)));
  let prog = V.PROGRAMS[req.query.program] && acc[req.query.program] ? req.query.program : (acc.keto ? 'keto' : 'carnivore');
  const day = Math.min(V.PROGRAMS[prog].days, Math.max(1, parseInt(req.query.day, 10) || 1));
  const menus = prog === 'gut' ? [] : db.prepare('SELECT DISTINCT menu FROM recipes WHERE program = ? AND published = 1 ORDER BY menu').all(prog).map((x) => x.menu);
  const menu = menus.includes(parseInt(req.query.menu, 10)) ? parseInt(req.query.menu, 10) : (menus[0] || 1);
  const order = MEAL_ORDER;
  // Гэдэс цэвэрлэгээ өдөргүй: бүх заврыг нэг жагсаалтаар харуулна
  const recipes = prog === 'gut'
    ? db.prepare('SELECT * FROM recipes WHERE program = ? AND published = 1 ORDER BY day, id').all(prog)
    : db.prepare(`SELECT * FROM recipes WHERE program = ? AND day = ? AND menu = ? AND published = 1 ORDER BY ${order}, id`).all(prog, day, menu);
  const done = prog === 'gut' ? [] : db.prepare('SELECT day FROM progress WHERE user_id = ? AND program = ? AND menu = ?').all(req.user.id, prog, menu).map((x) => x.day);
  res.send(V.library(req.user, acc, prog, day, recipes, req.query.welcome, menus, menu, done, kcalByMenu(prog), getSettings().trainingUrl, todayInfo(req.user)));
});

// Цэс бүрийн өдрийн дундаж илчлэг (карниворын калорын түвшинг тодорхойлно)
const kcalByMenu = (prog) => {
  const out = {};
  for (const r of db.prepare('SELECT menu, ROUND(AVG(t) / 100) * 100 k FROM (SELECT menu, day, SUM(kcal) t FROM recipes WHERE program = ? AND published = 1 AND kcal > 0 GROUP BY menu, day) GROUP BY menu').all(prog)) out[r.menu] = r.k;
  return out;
};

// Өдрөө дуусгасан тэмдэглэл
app.post('/app/done', requireUser, (req, res) => {
  const prog = ['keto', 'carnivore'].includes(req.body.program) ? req.body.program : null;
  const menu = Math.min(9, Math.max(1, parseInt(req.body.menu, 10) || 1));
  const day = prog ? Math.min(V.PROGRAMS[prog].days, Math.max(1, parseInt(req.body.day, 10) || 1)) : 1;
  if (!prog || !access(req.user)[prog]) return res.redirect('/app');
  if (req.body.undo) db.prepare('DELETE FROM progress WHERE user_id = ? AND program = ? AND menu = ? AND day = ?').run(req.user.id, prog, menu, day);
  else { db.prepare('INSERT OR IGNORE INTO progress (user_id, program, menu, day, done_at) VALUES (?, ?, ?, ?, ?)').run(req.user.id, prog, menu, day, Date.now()); checkin(req.user.id); }
  const next = !req.body.undo && day < V.PROGRAMS[prog].days ? day + 1 : day;
  res.redirect(`/app?program=${prog}&menu=${menu}&day=${next}`);
});

// Миний явц: дуусгасан өдрүүд + жин
app.get('/app/progress', requireUser, (req, res) => {
  if (!access(req.user).any) return res.redirect('/app');
  const groups = db.prepare('SELECT program, menu, GROUP_CONCAT(day) days FROM progress WHERE user_id = ? GROUP BY program, menu ORDER BY program, menu').all(req.user.id);
  const rows = groups.map((g) => ({ program: g.program, menu: g.menu, label: `${V.PROGRAMS[g.program].name} · ${g.menu}-р цэс`, days: String(g.days).split(',').map(Number), done: String(g.days).split(',').length }));
  const weights = db.prepare('SELECT kg, at FROM weights WHERE user_id = ? ORDER BY at').all(req.user.id);
  const measures = db.prepare('SELECT waist, hip, thigh, at FROM measures WHERE user_id = ? ORDER BY at').all(req.user.id);
  res.send(V.progressPage(req.user, rows, weights, getSettings(), measures, streakOf(req.user.id)));
});
app.post('/app/weight', requireUser, (req, res) => {
  const kg = Math.round(parseFloat(String(req.body.kg).replace(',', '.')) * 10) / 10;
  if (kg >= 20 && kg <= 300) {
    // Өдөрт нэг бичлэг: өнөөдрийнхийг шинэчилнэ
    const dayStart = new Date(); dayStart.setHours(0, 0, 0, 0);
    const today = db.prepare('SELECT id FROM weights WHERE user_id = ? AND at >= ?').get(req.user.id, dayStart.getTime());
    if (today) db.prepare('UPDATE weights SET kg = ?, at = ? WHERE id = ?').run(kg, Date.now(), today.id);
    else db.prepare('INSERT INTO weights (user_id, kg, at) VALUES (?, ?, ?)').run(req.user.id, kg, Date.now());
  }
  if (kg >= 20 && kg <= 300) checkin(req.user.id);
  res.redirect('/app/progress');
});

// Биеийн хэмжээ (см)
app.post('/app/measure', requireUser, (req, res) => {
  const cm = (v) => { const n = Math.round(parseFloat(String(v || '').replace(',', '.')) * 10) / 10; return n >= 20 && n <= 250 ? n : null; };
  const m = { waist: cm(req.body.waist), hip: cm(req.body.hip), thigh: cm(req.body.thigh) };
  if (m.waist || m.hip || m.thigh) {
    const dayStart = Date.parse(daily.ubDate() + 'T00:00:00Z') - 8 * 3600000;
    const today = db.prepare('SELECT id FROM measures WHERE user_id = ? AND at >= ?').get(req.user.id, dayStart);
    if (today) db.prepare('UPDATE measures SET waist = COALESCE(?, waist), hip = COALESCE(?, hip), thigh = COALESCE(?, thigh), at = ? WHERE id = ?').run(m.waist, m.hip, m.thigh, Date.now(), today.id);
    else db.prepare('INSERT INTO measures (user_id, waist, hip, thigh, at) VALUES (?, ?, ?, ?, ?)').run(req.user.id, m.waist, m.hip, m.thigh, Date.now());
    checkin(req.user.id);
  }
  res.redirect('/app/progress#measure');
});
// Өнөөдөр дэглэмээ барьсан тэмдэглэл
app.post('/app/checkin', requireUser, (req, res) => { if (access(req.user).any) checkin(req.user.id); res.redirect('/app#today'); });
// Ус уух тоолуур ба сануулга
app.post('/app/water', requireUser, (req, res) => {
  const d = daily.ubDate(), delta = req.body.op === 'minus' ? -1 : 1;
  db.prepare('INSERT INTO water (user_id, d, cups) VALUES (?, ?, 0) ON CONFLICT(user_id, d) DO NOTHING').run(req.user.id, d);
  db.prepare('UPDATE water SET cups = MIN(15, MAX(0, cups + ?)) WHERE user_id = ? AND d = ?').run(delta, req.user.id, d);
  res.redirect('/app#today');
});
app.post('/app/water/reminder', requireUser, (req, res) => {
  db.prepare('UPDATE users SET water_on = ? WHERE id = ?').run(req.body.on === '1' ? 1 : 0, req.user.id);
  res.redirect('/app#today');
});
// Ордоо сонгох
app.post('/app/zodiac', requireUser, (req, res) => {
  const z = daily.SIGN[req.body.zodiac] ? req.body.zodiac : null;
  db.prepare('UPDATE users SET zodiac = ? WHERE id = ?').run(z, req.user.id);
  const back = String(req.body.back || '');
  res.redirect(/^\/app(\/advice)?(#\w+)?$/.test(back) ? back : '/app#today');
});

// ---------- Мөчлөг (сарын тэмдэг) — зөвхөн огноо хадгална ----------
const isDate = (x) => /^\d{4}-\d{2}-\d{2}$/.test(String(x || '')) && !Number.isNaN(Date.parse(x));
const dDiff = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
const dAdd = (a, n) => new Date(Date.parse(a) + n * 86400000).toISOString().slice(0, 10);
function cycleInfo(uid) {
  const list = db.prepare('SELECT id, start, end FROM periods WHERE user_id = ? ORDER BY start DESC LIMIT 24').all(uid);
  const today = daily.ubDate();
  const gaps = []; for (let i = 0; i + 1 < list.length && gaps.length < 6; i++) { const g = dDiff(list[i + 1].start, list[i].start); if (g >= 18 && g <= 45) gaps.push(g); }
  const lens = list.filter((p) => p.end).slice(0, 6).map((p) => dDiff(p.start, p.end) + 1).filter((n) => n >= 1 && n <= 12);
  const avgCycle = gaps.length ? Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length) : 28;
  const avgLen = lens.length ? Math.round(lens.reduce((a, b) => a + b, 0) / lens.length) : 5;
  const last = list[0] || null;
  let cur = null;
  if (last) {
    const day = dDiff(last.start, today) + 1;
    let next = dAdd(last.start, avgCycle);
    while (dDiff(today, next) < 0) next = dAdd(next, avgCycle); // хоцорсон бол дараагийнх
    const until = dDiff(today, next);
    const ongoing = !last.end && day <= 12;
    cur = { day, next, until, ongoing, phase: ongoing || (last.end && today <= last.end) ? 'period' : until <= 7 ? 'pms' : 'normal' };
  }
  return { list, avgCycle, avgLen, cur, today, guessed: !gaps.length };
}
const needAcc = (req, res) => { if (!access(req.user).any) { res.redirect('/app'); return false; } return true; };
app.get('/app/cycle', requireUser, (req, res) => { if (!needAcc(req, res)) return; res.send(V.cyclePage(req.user, cycleInfo(req.user.id), getSettings())); });
app.post('/app/cycle/start', requireUser, (req, res) => {
  if (!needAcc(req, res)) return;
  const today = daily.ubDate(); const d = isDate(req.body.date) ? req.body.date : today;
  if (d <= today && dDiff(d, today) <= 366) {
    const open = db.prepare('SELECT id, start FROM periods WHERE user_id = ? AND end IS NULL').get(req.user.id);
    // Өмнөх дуусгаагүй тэмдэглэлийг хаана (хамгийн ихдээ 7 хоног гэж үзнэ)
    if (open && open.start < d) db.prepare('UPDATE periods SET end = ? WHERE id = ?').run([dAdd(d, -1), dAdd(open.start, 6)].sort()[0], open.id);
    if (!db.prepare('SELECT 1 FROM periods WHERE user_id = ? AND start = ?').get(req.user.id, d)) db.prepare('INSERT INTO periods (user_id, start) VALUES (?, ?)').run(req.user.id, d);
  }
  res.redirect('/app/cycle');
});
app.post('/app/cycle/end', requireUser, (req, res) => {
  if (!needAcc(req, res)) return;
  const today = daily.ubDate(); const d = isDate(req.body.date) ? req.body.date : today;
  const open = db.prepare('SELECT id, start FROM periods WHERE user_id = ? AND end IS NULL ORDER BY start DESC').get(req.user.id);
  if (open && d >= open.start && d <= today) db.prepare('UPDATE periods SET end = ? WHERE id = ?').run(d, open.id);
  res.redirect('/app/cycle');
});
app.post('/app/cycle/:id/delete', requireUser, (req, res) => { db.prepare('DELETE FROM periods WHERE id = ? AND user_id = ?').run(Number(req.params.id), req.user.id); res.redirect('/app/cycle'); });
app.post('/app/cycle/clear', requireUser, (req, res) => { db.prepare('DELETE FROM periods WHERE user_id = ?').run(req.user.id); res.redirect('/app/cycle'); });

// ---------- Зөвлөгөөний булан ----------
(() => {
  if (db.prepare("SELECT value FROM settings WHERE key='advice_seed_1'").get()) return;
  const ins = db.prepare('INSERT INTO articles (category, title, body, published, created_at) VALUES (?, ?, ?, 1, ?)');
  const now = Date.now();
  db.transaction(() => { advice.SEED.forEach(([c, t, b], i) => ins.run(c, t, b, now - i * 1000)); setSetting('advice_seed_1', '1'); })();
})();
app.get('/app/advice', requireUser, (req, res) => {
  if (!needAcc(req, res)) return;
  const cat = advice.CATS[req.query.cat] ? req.query.cat : '';
  const list = db.prepare(`SELECT id, category, title, substr(body, 1, 160) excerpt FROM articles WHERE published = 1 ${cat ? 'AND category = ?' : ''} ORDER BY created_at DESC`).all(...(cat ? [cat] : []));
  res.send(V.adviceList(req.user, list, cat, advice.CATS, getSettings(), cat ? null : todayInfo(req.user)));
});
app.get('/app/advice/:id', requireUser, (req, res) => {
  if (!needAcc(req, res)) return;
  const a = db.prepare('SELECT * FROM articles WHERE id = ? AND published = 1').get(Number(req.params.id));
  if (!a) return res.redirect('/app/advice');
  res.send(V.adviceArticle(req.user, a, advice.CATS, getSettings()));
});

// ---------- Төгсөлтийн гэрчилгээ ----------
app.get('/app/certificate', requireUser, (req, res) => {
  if (!needAcc(req, res)) return;
  const prog = ['keto', 'carnivore'].includes(req.query.program) ? req.query.program : null;
  const menu = parseInt(req.query.menu, 10) || 1;
  if (!prog) return res.redirect('/app/progress');
  const done = db.prepare('SELECT COUNT(*) c, MAX(done_at) t FROM progress WHERE user_id = ? AND program = ? AND menu = ?').get(req.user.id, prog, menu);
  if (done.c < V.PROGRAMS[prog].days) return res.redirect('/app/progress');
  const w = db.prepare('SELECT kg FROM weights WHERE user_id = ? ORDER BY at').all(req.user.id).map((x) => x.kg);
  const ms = db.prepare('SELECT waist FROM measures WHERE user_id = ? AND waist IS NOT NULL ORDER BY at').all(req.user.id).map((x) => x.waist);
  res.send(V.certificatePage(req.user, { prog, menu, days: V.PROGRAMS[prog].days, at: done.t, kg: w.length > 1 ? Math.round((w[w.length - 1] - w[0]) * 10) / 10 : null, cm: ms.length > 1 ? Math.round((ms[ms.length - 1] - ms[0]) * 10) / 10 : null }));
});
app.post('/app/name', requireUser, (req, res) => {
  const n = String(req.body.name || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  db.prepare('UPDATE users SET display_name = ? WHERE id = ?').run(n || null, req.user.id);
  res.redirect(String(req.body.back || '').startsWith('/app/') ? req.body.back : '/app/progress');
});

// Худалдан авах жагсаалт
app.get('/app/shopping', requireUser, (req, res) => {
  const acc = access(req.user);
  const progs = ['keto', 'carnivore'].filter((k) => acc[k]);
  if (!progs.length) return res.redirect('/app');
  const prog = progs.includes(req.query.program) ? req.query.program : progs[0];
  const menus = db.prepare('SELECT DISTINCT menu FROM recipes WHERE program = ? AND published = 1 ORDER BY menu').all(prog).map((x) => x.menu);
  const menu = menus.includes(parseInt(req.query.menu, 10)) ? parseInt(req.query.menu, 10) : (menus[0] || 1);
  const recipes = db.prepare('SELECT day, ingredients FROM recipes WHERE program = ? AND menu = ? AND published = 1').all(prog, menu);
  res.send(V.shoppingPage(req.user, prog, menu, menus, shoppingList(recipes), progs, kcalByMenu(prog)));
});

// Найзаа урих
app.get('/app/invite', requireUser, (req, res) => {
  const base = (process.env.BASE_URL && !/uurchlult10\.mn/.test(process.env.BASE_URL) ? process.env.BASE_URL : `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
  const count = db.prepare('SELECT COUNT(*) c FROM users WHERE referred_by = ? AND ref_rewarded = 1').get(req.user.id).c;
  req.user.ref_credit = db.prepare('SELECT ref_credit FROM users WHERE id = ?').get(req.user.id).ref_credit;
  res.send(V.invitePage(req.user, `${base}/r/${refCode(req.user)}`, count, getSettings()));
});

// Сануулга (push)
app.get('/push/key', requireUser, (req, res) => res.type('text/plain').send(push.publicKey()));
app.post('/push/subscribe', requireUser, (req, res) => res.json({ ok: push.save(req.user.id, req.body) }));
app.post('/push/unsubscribe', requireUser, (req, res) => { push.remove(req.body && req.body.endpoint); res.json({ ok: true }); });

app.get('/app/recipe/:id', requireUser, (req, res) => {
  const r = db.prepare('SELECT * FROM recipes WHERE id = ? AND published = 1').get(Number(req.params.id));
  const acc = access(req.user);
  if (!acc.any) return res.redirect('/app');
  if (!r || !acc[r.program]) return res.status(404).send(V.layout('Олдсонгүй', '<div class="card narrow center"><h1>Жор олдсонгүй</h1><p><a href="/app">Жорын сан руу буцах</a></p></div>'));
  res.send(V.recipe(r));
});

// ---------- Админ ----------
app.get('/admin/login', (req, res) => res.send(V.adminLogin()));
app.post('/admin/login', (req, res) => {
  const ok = process.env.ADMIN_PASSWORD && String(req.body.password || '').length === process.env.ADMIN_PASSWORD.length
    && crypto.timingSafeEqual(Buffer.from(String(req.body.password)), Buffer.from(process.env.ADMIN_PASSWORD));
  if (!ok) return res.status(401).send(V.adminLogin('Нууц үг буруу.'));
  req.session.admin = true;
  res.redirect('/admin');
});
app.post('/admin/logout', (req, res) => { req.session.admin = null; res.redirect('/'); });

app.get('/admin', requireAdmin, (req, res) => {
  const q = normPhone(req.query.q);
  const now = Date.now();
  const rows = db.prepare(`SELECT u.*, (SELECT SUM(amount) FROM orders WHERE user_id = u.id AND status = 'paid') AS total_paid
    FROM users u ${q ? 'WHERE phone LIKE ?' : ''} ORDER BY MAX(keto_until, carnivore_until) DESC, created_at DESC LIMIT 300`).all(...(q ? [`%${q}%`] : []));
  const paidQ = db.prepare("SELECT id, plan, amount, days, paid_at FROM orders WHERE user_id = ? AND status = 'paid' ORDER BY id");
  for (const u of rows) u.paid = paidQ.all(u.id);
  const d = new Date(); const monthStart = new Date(d.getFullYear(), d.getMonth(), 1).getTime();
  const stats = {
    users: db.prepare('SELECT COUNT(*) c FROM users').get().c,
    active: db.prepare('SELECT COUNT(*) c FROM users WHERE keto_until > ? OR carnivore_until > ?').get(now, now).c,
    month: db.prepare("SELECT COALESCE(SUM(amount),0) s FROM orders WHERE status = 'paid' AND paid_at >= ?").get(monthStart).s,
    soon: db.prepare('SELECT COUNT(*) c FROM users WHERE MAX(keto_until, carnivore_until) BETWEEN ? AND ?').get(now, now + 7 * 86400000).c,
    incomplete: db.prepare(INCOMPLETE_SQL.replace('SELECT id', 'SELECT COUNT(*) c')).get(now, now, now - 3600000, now - 14 * 86400000).c,
  };
  // Тухайн хөтөлбөрийн эрх аль хэдийн идэвхтэй бол жагсаалтад гаргахгүй
  const notCovered = (o) => { const u = db.prepare('SELECT keto_until, carnivore_until FROM users WHERE id = ?').get(o.user_id) || {}; const k = u.keto_until > now, c = u.carnivore_until > now; return !(o.plan === 'bundle' ? k && c : o.plan === 'keto' ? k : c); };
  const pending = db.prepare(`SELECT o.*, u.phone FROM orders o JOIN users u ON u.id = o.user_id WHERE o.status = 'pending' AND o.invoice_id IS NULL AND o.claimed_at IS NOT NULL AND o.created_at > ? ORDER BY o.claimed_at DESC LIMIT 50`).all(now - 14 * 86400000).filter(notCovered);
  pending.unclaimed = db.prepare(`SELECT o.*, u.phone FROM orders o JOIN users u ON u.id = o.user_id WHERE o.status = 'pending' AND o.invoice_id IS NULL AND o.claimed_at IS NULL AND o.created_at > ? ORDER BY o.id DESC LIMIT 50`).all(now - 3 * 86400000).filter(notCovered);
  // Туршилтын гишүүд (идэвхтэй эсвэл сүүлийн 14 хоногт дууссан, төлбөр баталгаажаагүй) — утсаар холбогдоход
  pending.trials = db.prepare(`SELECT u.id, u.phone, u.trial_until, u.trial_plan, u.created_at,
    (SELECT o.id FROM orders o WHERE o.user_id = u.id AND o.status = 'pending' AND o.claimed_at IS NOT NULL LIMIT 1) claimed
    FROM users u WHERE u.trial_until > ? AND NOT EXISTS (SELECT 1 FROM orders o WHERE o.user_id = u.id AND o.status = 'paid') ORDER BY u.trial_until DESC LIMIT 100`).all(now - 14 * 86400000);
  res.send(V.adminMembers(rows, req.query.q || '', stats, getSettings(), req.query.msg, pending));
});

app.post('/admin/users', requireAdmin, (req, res) => {
  const phone = normPhone(req.body.phone);
  if (phone.length !== 8 || String(req.body.password || '').length < 6) return res.redirect('/admin?msg=' + encodeURIComponent('Утас 8 оронтой, нууц үг 6+ тэмдэгт байна.'));
  let u = db.prepare('SELECT * FROM users WHERE phone = ?').get(phone);
  if (!u) u = { id: db.prepare('INSERT INTO users (phone, password_hash, created_at) VALUES (?, ?, ?)').run(phone, bcrypt.hashSync(req.body.password, 10), Date.now()).lastInsertRowid };
  if (V.PLANS[req.body.plan]) { extend(u.id, req.body.plan, Math.max(1, parseInt(req.body.days, 10) || getSettings().days)); closePending(u.id); }
  res.redirect('/admin?msg=' + encodeURIComponent(`${phone} нэмэгдлээ.`));
});
// Дутуу бүртгэл: эрхгүй, хэзээ ч төлөөгүй, «төлсөн» гэж мэдэгдээгүй, 1 цагаас өмнө үүссэн
const INCOMPLETE_SQL = `SELECT id FROM users u WHERE u.keto_until <= ? AND u.carnivore_until <= ?
  AND NOT EXISTS (SELECT 1 FROM orders o WHERE o.user_id = u.id AND (o.status = 'paid' OR (o.status = 'pending' AND o.claimed_at IS NOT NULL)))
  AND u.created_at < ? AND u.trial_until < ?`;
const deleteUser = db.transaction((id) => {
  for (const t of ['orders', 'progress', 'weights', 'push_subs', 'measures', 'checkins', 'periods', 'water']) db.prepare(`DELETE FROM ${t} WHERE user_id = ?`).run(id);
  db.prepare('UPDATE users SET referred_by = NULL WHERE referred_by = ?').run(id);
  return db.prepare('DELETE FROM users WHERE id = ?').run(id).changes;
});
app.post('/admin/users/cleanup', requireAdmin, (req, res) => {
  const now = Date.now();
  const ids = db.prepare(INCOMPLETE_SQL).all(now, now, now - 3600000, now - 14 * 86400000).map((r) => r.id);
  let n = 0; for (const id of ids) n += deleteUser(id);
  res.redirect('/admin?msg=' + encodeURIComponent(`${n} дутуу бүртгэл устгагдлаа.`));
});
app.post('/admin/users/:id/delete', requireAdmin, (req, res) => {
  const id = Number(req.params.id); const now = Date.now();
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  const paid = db.prepare("SELECT COUNT(*) c FROM orders WHERE user_id = ? AND status = 'paid'").get(id).c;
  if (!u || u.keto_until > now || u.carnivore_until > now || paid) return res.redirect('/admin?msg=' + encodeURIComponent('Эрхтэй эсвэл төлбөр төлсөн хүнийг устгах боломжгүй.'));
  deleteUser(id);
  res.redirect('/admin?msg=' + encodeURIComponent(`${u.phone} устгагдлаа.`));
});
// Админ гараар эрх өгвөл тэр хүний хүлээгдэж буй захиалгуудыг хаана
const closePending = (userId) => db.prepare("UPDATE orders SET status = 'cancelled' WHERE user_id = ? AND status = 'pending'").run(userId);
// Гараар төлсөн захиалгыг баталгаажуулах / цуцлах
app.post('/admin/orders/:id/confirm', requireAdmin, (req, res) => {
  const ok = fulfill(Number(req.params.id));
  const o = db.prepare('SELECT o.*, u.phone FROM orders o JOIN users u ON u.id = o.user_id WHERE o.id = ?').get(Number(req.params.id));
  if (ok && o) push.send({ title: 'Төлбөр баталгаажлаа ✅', body: 'Таны эрх нээгдлээ. Жорын сангаа нээгээрэй!', url: '/app' }, { userId: o.user_id }).catch(() => {});
  res.redirect('/admin?msg=' + encodeURIComponent(ok && o ? `${o.phone} — эрх нээгдлээ.` : 'Аль хэдийн баталгаажсан эсвэл олдсонгүй.'));
});
// Давхар баталгаажсан төлбөрийг буцаах: эрхээс тэр хоногийг хасна
app.post('/admin/orders/:id/void', requireAdmin, (req, res) => {
  const o = db.prepare("SELECT * FROM orders WHERE id = ? AND status = 'paid'").get(Number(req.params.id));
  if (!o) return res.redirect('/admin?msg=' + encodeURIComponent('Захиалга олдсонгүй.'));
  db.transaction(() => {
    db.prepare("UPDATE orders SET status = 'void' WHERE id = ?").run(o.id);
    const u = db.prepare('SELECT * FROM users WHERE id = ?').get(o.user_id);
    const cut = (x) => (x ? x - o.days * 86400000 : x);
    db.prepare('UPDATE users SET keto_until = ?, carnivore_until = ? WHERE id = ?').run(
      o.plan === 'keto' || o.plan === 'bundle' ? cut(u.keto_until) : u.keto_until,
      o.plan === 'carnivore' || o.plan === 'bundle' ? cut(u.carnivore_until) : u.carnivore_until, o.user_id);
  })();
  res.redirect('/admin?msg=' + encodeURIComponent(`#${o.id} буцаагдлаа — ${o.days} хоног хасагдлаа.`));
});
app.post('/admin/orders/:id/cancel', requireAdmin, (req, res) => {
  db.prepare("UPDATE orders SET status = 'cancelled' WHERE id = ? AND status = 'pending'").run(Number(req.params.id));
  res.redirect('/admin?msg=' + encodeURIComponent('Захиалга цуцлагдлаа.'));
});
app.post('/admin/users/:id/extend', requireAdmin, (req, res) => {
  if (V.PLANS[req.body.plan]) { extend(Number(req.params.id), req.body.plan, Math.max(1, parseInt(req.body.days, 10) || 1)); closePending(Number(req.params.id)); }
  res.redirect('/admin?msg=' + encodeURIComponent('Эрх сунгагдлаа.'));
});
app.post('/admin/users/:id/revoke', requireAdmin, (req, res) => {
  db.prepare('UPDATE users SET keto_until = 0, carnivore_until = 0 WHERE id = ?').run(Number(req.params.id));
  res.redirect('/admin?msg=' + encodeURIComponent('Эрх хаагдлаа.'));
});
app.post('/admin/users/:id/password', requireAdmin, (req, res) => {
  const pw = String(req.body.password || '');
  if (pw.length < 6) return res.redirect('/admin?msg=' + encodeURIComponent('Нууц үг 6+ тэмдэгт байх ёстой.'));
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(bcrypt.hashSync(pw, 10), Number(req.params.id));
  res.redirect('/admin?msg=' + encodeURIComponent('Нууц үг солигдлоо.'));
});

app.get('/admin/recipes', requireAdmin, (req, res) => res.send(V.adminRecipes(db.prepare('SELECT * FROM recipes ORDER BY program, menu, day, id').all())));
app.get('/admin/recipes/new', requireAdmin, (req, res) => res.send(V.adminRecipeForm()));
app.get('/admin/recipes/:id', requireAdmin, (req, res) => {
  const r = db.prepare('SELECT * FROM recipes WHERE id = ?').get(Number(req.params.id));
  if (!r) return res.redirect('/admin/recipes');
  res.send(V.adminRecipeForm(r));
});
const recipeFields = (b) => ({
  program: V.PROGRAMS[b.program] ? b.program : 'keto',
  day: Math.min(10, Math.max(1, parseInt(b.day, 10) || 1)),
  meal: ['Өглөө', 'Өдөр', 'Орой', 'Зууш', 'Ундаа'].includes(b.meal) ? b.meal : 'Өглөө',
  name: String(b.name || '').trim().slice(0, 200) || 'Нэргүй жор',
  minutes: parseInt(b.minutes, 10) || null,
  kcal: parseInt(b.kcal, 10) || null,
  ingredients: String(b.ingredients || ''),
  steps: String(b.steps || ''),
  published: b.published ? 1 : 0,
  menu: Math.min(9, Math.max(1, parseInt(b.menu, 10) || 1)),
});
app.post('/admin/recipes', requireAdmin, upload.single('image'), (req, res) => {
  const f = recipeFields(req.body);
  db.prepare(`INSERT INTO recipes (program, menu, day, meal, name, minutes, kcal, ingredients, steps, image, published, created_at)
    VALUES (@program, @menu, @day, @meal, @name, @minutes, @kcal, @ingredients, @steps, @image, @published, @created_at)`)
    .run({ ...f, image: req.file ? `/uploads/${req.file.filename}` : null, created_at: Date.now() });
  res.redirect('/admin/recipes');
});
app.post('/admin/recipes/:id', requireAdmin, upload.single('image'), (req, res) => {
  const f = recipeFields(req.body);
  db.prepare(`UPDATE recipes SET program=@program, menu=@menu, day=@day, meal=@meal, name=@name, minutes=@minutes, kcal=@kcal, ingredients=@ingredients, steps=@steps, published=@published
    ${req.file ? ', image=@image' : ''} WHERE id=@id`).run({ ...f, image: req.file ? `/uploads/${req.file.filename}` : null, id: Number(req.params.id) });
  res.redirect('/admin/recipes');
});
app.post('/admin/recipes/:id/delete', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM recipes WHERE id = ?').run(Number(req.params.id));
  res.redirect('/admin/recipes');
});

app.get('/admin/settings', requireAdmin, (req, res) => {
  const now = Date.now();
  const subs = db.prepare('SELECT COUNT(DISTINCT p.user_id) c FROM push_subs p JOIN users u ON u.id = p.user_id WHERE u.keto_until > ? OR u.carnivore_until > ?').get(now, now).c;
  res.send(V.adminSettings(getSettings(), req.query.msg, { subs }));
});
app.post('/admin/settings', requireAdmin, upload.single('manual_qr'), (req, res) => {
  for (const k of ['price_keto', 'price_carnivore', 'price_bundle']) {
    const v = parseInt(req.body[k], 10);
    if (v > 0) setSetting(k, v);
  }
  if (['14', '30'].includes(req.body.duration_days)) setSetting('duration_days', req.body.duration_days);
  setSetting('promo_on', req.body.promo_on ? '1' : '0');
  setSetting('promo_label', String(req.body.promo_label || '').trim().slice(0, 60));
  for (const k of ['promo_keto', 'promo_carnivore', 'promo_bundle']) { const v = parseInt(req.body[k], 10); setSetting(k, v > 0 ? v : ''); }
  setSetting('promo_until', /^\d{4}-\d{2}-\d{2}$/.test(req.body.promo_until || '') ? req.body.promo_until : '');
  setSetting('ref_days', Math.min(60, Math.max(0, parseInt(req.body.ref_days, 10) || 0)));
  setSetting('ref_cash', Math.min(100000, Math.max(0, parseInt(req.body.ref_cash, 10) || 0)));
  setSetting('trial_days', Math.min(14, Math.max(0, parseInt(req.body.trial_days, 10) || 0)));
  setSetting('push_on', req.body.push_on ? '1' : '0');
  setSetting('pay_mode', req.body.pay_mode === 'qpay' ? 'qpay' : 'manual');
  setSetting('manual_note', String(req.body.manual_note || '').trim().slice(0, 300));
  setSetting('manual_qr_text', String(req.body.manual_qr_text || '').replace(/\s+$/,'').replace(/^\s+/,'').slice(0, 1000));
  for (const k of ['bank_name', 'bank_account', 'bank_iban', 'bank_holder']) if (k in req.body) setSetting(k, String(req.body[k] || '').trim().slice(0, 80));
  if (req.file) setSetting('manual_qr', `/uploads/${req.file.filename}`);
  setSetting('training_url', /^https?:\/\//.test(String(req.body.training_url || '').trim()) ? String(req.body.training_url).trim().slice(0, 300) : '');
  res.redirect('/admin/settings?msg=' + encodeURIComponent('Хадгалагдлаа.'));
});

// Нөөц татах (Railway Hobby-д автомат нөөц байхгүй тул админ гараар татна)
const dirStat = (dir) => { let size = 0, count = 0; try { for (const f of fs.readdirSync(dir)) { const st = fs.statSync(path.join(dir, f)); if (st.isFile()) { size += st.size; count++; } } } catch { /* ignore */ } return { size, count }; };
const stamp = () => new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 16).replace(/[-:T]/g, '');
async function dbSnapshot() {
  const tmp = path.join(os.tmpdir(), `app-${crypto.randomBytes(6).toString('hex')}.db`);
  await db.backup(tmp);
  return tmp;
}
function tarHeader(name, size, mtime) {
  const h = Buffer.alloc(512);
  let prefix = '';
  if (Buffer.byteLength(name) > 99) { const i = name.lastIndexOf('/'); prefix = name.slice(0, i); name = name.slice(i + 1); }
  const put = (str, off, len) => h.write(str, off, len, 'utf8');
  put(name, 0, 100); put('0000644\0', 100, 8); put('0000000\0', 108, 8); put('0000000\0', 116, 8);
  put(size.toString(8).padStart(11, '0') + '\0', 124, 12); put(Math.floor(mtime / 1000).toString(8).padStart(11, '0') + '\0', 136, 12);
  put('        ', 148, 8); put('0', 156, 1); put('ustar\0', 257, 6); put('00', 263, 2); put(prefix, 345, 155);
  let sum = 0; for (const b of h) sum += b;
  put(sum.toString(8).padStart(6, '0') + '\0 ', 148, 8);
  return h;
}
function tarFile(res, name, file) {
  return new Promise((resolve, reject) => {
    const st = fs.statSync(file);
    res.write(tarHeader(name, st.size, st.mtimeMs));
    const rs = fs.createReadStream(file);
    rs.on('error', reject);
    rs.on('end', () => { const pad = (512 - (st.size % 512)) % 512; if (pad) res.write(Buffer.alloc(pad)); resolve(); });
    rs.pipe(res, { end: false });
  });
}
// Гишүүдийн идэвх — хэн хөтөлбөрөө барьж байгааг харах
app.get('/admin/activity', requireAdmin, (req, res) => {
  const now = Date.now();
  const all = req.query.all === '1';
  const since = all ? now - 30 * 86400000 : now;
  const users = db.prepare(`SELECT * FROM users WHERE keto_until > ? OR carnivore_until > ? OR trial_until > ? ORDER BY created_at DESC LIMIT 500`).all(since, since, since);
  const q = {
    sub: db.prepare('SELECT COUNT(*) n FROM push_subs WHERE user_id = ?'),
    prog: db.prepare('SELECT COUNT(*) n, MAX(done_at) last FROM progress WHERE user_id = ?'),
    w: db.prepare('SELECT kg, at FROM weights WHERE user_id = ? ORDER BY at'),
    m: db.prepare('SELECT waist, at FROM measures WHERE user_id = ? AND waist IS NOT NULL ORDER BY at'),
  };
  const rows = users.map((u) => {
    const a = access(u);
    const pr = q.prog.get(u.id);
    const ws = q.w.all(u.id); const ms = q.m.all(u.id);
    const last = push.lastActive(u.id);
    const idle = push.idleDays(u.id);
    return {
      id: u.id, phone: u.phone, name: u.display_name || '',
      plan: a.trial ? `🎁 Туршилт · ${(V.PLANS[u.trial_plan] || V.PLANS.keto).name}` : [a.keto && 'Кето', a.carnivore && 'Карнивор'].filter(Boolean).join(' + ') || 'Дууссан',
      active: a.any, days: pr.n, last, idle, streak: streakOf(u.id).n,
      kg0: ws.length ? ws[0].kg : null, kg1: ws.length ? ws[ws.length - 1].kg : null,
      w0: ms.length ? ms[0].waist : null, w1: ms.length ? ms[ms.length - 1].waist : null,
      water: waterOf(u.id), joined: u.created_at, push: q.sub.get(u.id).n > 0, nudged: u.nudge_at, trialLeft: a.trial ? Math.ceil((u.trial_until - now) / 86400000) : null,
    };
  });
  const lvl = (r) => (r.idle === null ? 3 : r.idle <= 1 ? 0 : r.idle <= 3 ? 1 : 2);
  rows.sort((x, y) => lvl(y) - lvl(x) || (x.last || 0) - (y.last || 0));
  const lost = rows.reduce((t, r) => t + (r.kg0 && r.kg1 && r.kg0 > r.kg1 ? r.kg0 - r.kg1 : 0), 0);
  const stats = {
    total: rows.length,
    today: rows.filter((r) => r.idle === 0).length,
    week: rows.filter((r) => r.idle !== null && r.idle < 7).length,
    idle: rows.filter((r) => lvl(r) >= 2).length,
    lost: Math.round(lost * 10) / 10,
    withKg: rows.filter((r) => r.kg0 && r.kg1 && r.kg0 !== r.kg1).length,
  };
  res.send(V.adminActivity(rows, stats, all, req.query.msg));
});
app.post('/admin/activity/nudge/:id', requireAdmin, wrap(async (req, res) => {
  const n = await push.nudgeUser(Number(req.params.id));
  res.redirect('/admin/activity?msg=' + encodeURIComponent(n ? '🔔 Сануулга илгээгдлээ' : 'Мэдэгдэл очсонгүй (утсан дээрээ мэдэгдэл унтраасан байж магадгүй) — утсаар залгаарай') + (req.query.all ? '&all=1' : ''));
}));

app.get('/admin/backup', requireAdmin, (req, res) => {
  const dbSize = fs.statSync(path.join(DATA_DIR, 'app.db')).size;
  const up = dirStat(path.join(DATA_DIR, 'uploads'));
  res.send(V.adminBackup({ last: Number(db.prepare("SELECT value FROM settings WHERE key='last_backup'").get()?.value || 0), dbSize, upSize: up.size, upCount: up.count }));
});
app.get('/admin/backup/db', requireAdmin, wrap(async (req, res) => {
  const tmp = await dbSnapshot();
  setSetting('last_backup', Date.now());
  res.download(tmp, `uurchlult-nooc-${stamp()}.db`, () => fs.unlink(tmp, () => {}));
}));
app.get('/admin/backup/full', requireAdmin, wrap(async (req, res) => {
  const tmp = await dbSnapshot();
  setSetting('last_backup', Date.now());
  res.setHeader('Content-Type', 'application/x-tar');
  res.setHeader('Content-Disposition', `attachment; filename="uurchlult-buren-nooc-${stamp()}.tar"`);
  try {
    await tarFile(res, 'uurchlult-backup/app.db', tmp);
    const dir = path.join(DATA_DIR, 'uploads');
    for (const f of fs.readdirSync(dir)) {
      const p = path.join(dir, f);
      if (fs.statSync(p).isFile()) await tarFile(res, `uurchlult-backup/uploads/${f}`, p);
    }
    res.end(Buffer.alloc(1024));
  } catch (e) { console.error('backup failed', e); res.destroy(e); } finally { fs.unlink(tmp, () => {}); }
}));

// Админы утасны мэдэгдэл
app.get('/admin/push/key', requireAdmin, (req, res) => res.type('text/plain').send(push.publicKey()));
app.post('/admin/push/subscribe', requireAdmin, (req, res) => res.json({ ok: push.saveAdmin(req.body) }));
app.post('/admin/push/unsubscribe', requireAdmin, (req, res) => { push.removeAdmin(req.body && req.body.endpoint); res.json({ ok: true }); });

// Админ: бүх гишүүнд мэдэгдэл
app.post('/admin/push', requireAdmin, wrap(async (req, res) => {
  const title = String(req.body.title || '').trim().slice(0, 60);
  const body = String(req.body.body || '').trim().slice(0, 200);
  if (!title || !body) return res.redirect('/admin/settings?msg=' + encodeURIComponent('Гарчиг, текстээ бичнэ үү.'));
  const r = await push.send({ title, body, url: '/app' });
  res.redirect('/admin/settings?msg=' + encodeURIComponent(`Мэдэгдэл илгээлээ: ${r.sent}/${r.total}`));
}));

// Админ: өдрийн мэдээлэл (уриа, урам өгөх үг, шим тэжээл)
app.get('/admin/days', requireAdmin, (req, res) => {
  const prog = req.query.program === 'keto' ? 'keto' : 'carnivore';
  const menu = Math.min(9, Math.max(1, parseInt(req.query.menu, 10) || 1));
  res.send(V.adminDays(prog, menu, db.prepare('SELECT * FROM day_info WHERE program = ? AND menu = ?').all(prog, menu), req.query.msg));
});
app.post('/admin/days', requireAdmin, (req, res) => {
  const prog = req.query.program === 'keto' ? 'keto' : 'carnivore';
  const menu = Math.min(9, Math.max(1, parseInt(req.query.menu, 10) || 1));
  const num = (x) => { const n = parseFloat(String(x ?? '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
  const up = db.prepare('INSERT INTO day_info (program, menu, day, title, quote, fat, protein, carb) VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT(program, menu, day) DO UPDATE SET title = excluded.title, quote = excluded.quote, fat = excluded.fat, protein = excluded.protein, carb = excluded.carb');
  for (let d = 1; d <= V.PROGRAMS[prog].days; d++) {
    up.run(prog, menu, d, String(req.body[`title_${d}`] || '').trim().slice(0, 120), String(req.body[`quote_${d}`] || '').trim().slice(0, 600), num(req.body[`fat_${d}`]), num(req.body[`protein_${d}`]), num(req.body[`carb_${d}`]));
  }
  reloadDayInfo();
  res.redirect(`/admin/days?program=${prog}&menu=${menu}&msg=` + encodeURIComponent('Хадгалагдлаа.'));
});

// Админ: гишүүдийн үр дүнгийн түүх
// Админ: зөвлөгөөний нийтлэлүүд
const artFields = (b) => ({ category: advice.CATS[b.category] ? b.category : 'food', title: String(b.title || '').trim().slice(0, 140), body: String(b.body || '').replace(/\r\n/g, '\n').trim().slice(0, 12000) });
app.get('/admin/advice', requireAdmin, (req, res) => res.send(V.adminAdvice(db.prepare('SELECT id, category, title, published, created_at FROM articles ORDER BY created_at DESC').all(), advice.CATS, req.query.msg)));
app.get('/admin/advice/:id', requireAdmin, (req, res) => {
  const a = db.prepare('SELECT * FROM articles WHERE id = ?').get(Number(req.params.id));
  if (!a) return res.redirect('/admin/advice');
  res.send(V.adminAdviceForm(a, advice.CATS));
});
app.post('/admin/advice', requireAdmin, (req, res) => {
  const f = artFields(req.body);
  if (!f.title || !f.body) return res.redirect('/admin/advice?msg=' + encodeURIComponent('Гарчиг, агуулгаа бичнэ үү.'));
  db.prepare('INSERT INTO articles (category, title, body, published, created_at) VALUES (?, ?, ?, 1, ?)').run(f.category, f.title, f.body, Date.now());
  res.redirect('/admin/advice?msg=' + encodeURIComponent('Нийтлэл нэмэгдлээ.'));
});
app.post('/admin/advice/:id', requireAdmin, (req, res) => {
  const f = artFields(req.body);
  if (f.title && f.body) db.prepare('UPDATE articles SET category = ?, title = ?, body = ? WHERE id = ?').run(f.category, f.title, f.body, Number(req.params.id));
  res.redirect('/admin/advice?msg=' + encodeURIComponent('Хадгалагдлаа.'));
});
app.post('/admin/advice/:id/toggle', requireAdmin, (req, res) => { db.prepare('UPDATE articles SET published = 1 - published WHERE id = ?').run(Number(req.params.id)); res.redirect('/admin/advice'); });
app.post('/admin/advice/:id/delete', requireAdmin, (req, res) => { db.prepare('DELETE FROM articles WHERE id = ?').run(Number(req.params.id)); res.redirect('/admin/advice?msg=' + encodeURIComponent('Устгагдлаа.')); });

app.get('/admin/stories', requireAdmin, (req, res) => res.send(V.adminStories(db.prepare('SELECT * FROM stories ORDER BY id DESC').all(), req.query.msg)));
app.post('/admin/stories', requireAdmin, upload.single('image'), (req, res) => {
  const name = String(req.body.name || '').trim().slice(0, 60);
  const text = String(req.body.text || '').trim().slice(0, 600);
  if (!name || !text) return res.redirect('/admin/stories?msg=' + encodeURIComponent('Нэр, сэтгэгдлээ бичнэ үү.'));
  db.prepare('INSERT INTO stories (name, result, text, image, published, created_at) VALUES (?, ?, ?, ?, 1, ?)')
    .run(name, String(req.body.result || '').trim().slice(0, 60), text, req.file ? `/uploads/${req.file.filename}` : null, Date.now());
  res.redirect('/admin/stories?msg=' + encodeURIComponent('Нэмэгдлээ.'));
});
app.post('/admin/stories/:id/toggle', requireAdmin, (req, res) => {
  db.prepare('UPDATE stories SET published = 1 - published WHERE id = ?').run(Number(req.params.id));
  res.redirect('/admin/stories');
});
app.post('/admin/stories/:id/delete', requireAdmin, (req, res) => {
  db.prepare('DELETE FROM stories WHERE id = ?').run(Number(req.params.id));
  res.redirect('/admin/stories');
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).send(V.layout('Алдаа', '<div class="card narrow center"><h1>Алдаа гарлаа</h1><p>Түр хүлээгээд дахин оролдоно уу.</p></div>'));
});

const PORT = process.env.PORT || 3000;
push.startScheduler();
app.listen(PORT, () => console.log(`Сайт ажиллаж байна: http://localhost:${PORT}${qpay.MOCK ? '  (QPAY тест горим)' : ''}`));
