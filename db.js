// Мэдээллийн сан (SQLite). Бүх өгөгдөл DATA_DIR/app.db файлд хадгалагдана.
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
fs.mkdirSync(path.join(DATA_DIR, 'uploads'), { recursive: true });

const db = new Database(path.join(DATA_DIR, 'app.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY,
  phone TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  keto_until INTEGER NOT NULL DEFAULT 0,       -- эрх дуусах хугацаа (ms)
  carnivore_until INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  plan TEXT NOT NULL,                          -- keto | carnivore | bundle
  amount INTEGER NOT NULL,
  days INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',      -- pending | paid
  invoice_id TEXT,
  qr_image TEXT,
  short_url TEXT,
  bank_urls TEXT,
  created_at INTEGER NOT NULL,
  paid_at INTEGER
);
CREATE TABLE IF NOT EXISTS recipes (
  id INTEGER PRIMARY KEY,
  program TEXT NOT NULL,                       -- keto | carnivore | gut
  day INTEGER NOT NULL,                        -- 1..10
  meal TEXT NOT NULL,                          -- Өглөө | Өдөр | Орой | Зууш | Ундаа
  name TEXT NOT NULL,
  minutes INTEGER,
  kcal INTEGER,
  ingredients TEXT NOT NULL DEFAULT '',
  steps TEXT NOT NULL DEFAULT '',
  image TEXT,
  published INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_recipes_prog_day ON recipes(program, day);
CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
`);

// Цэс (1-р цэс, 2-р цэс…) — хуучин баазад багана нэмнэ
try { db.exec('ALTER TABLE recipes ADD COLUMN menu INTEGER NOT NULL DEFAULT 1'); } catch (e) { /* аль хэдийн байгаа */ }

// ---------- Нэмэлт хүснэгтүүд (өсөлтийн боломжууд) ----------
db.exec(`
CREATE TABLE IF NOT EXISTS stories (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  result TEXT NOT NULL DEFAULT '',
  text TEXT NOT NULL DEFAULT '',
  image TEXT,
  published INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS progress (
  user_id INTEGER NOT NULL REFERENCES users(id),
  program TEXT NOT NULL,
  menu INTEGER NOT NULL,
  day INTEGER NOT NULL,
  done_at INTEGER NOT NULL,
  PRIMARY KEY (user_id, program, menu, day)
);
CREATE TABLE IF NOT EXISTS weights (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  kg REAL NOT NULL,
  at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS push_subs (
  endpoint TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  data TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_weights_user ON weights(user_id, at);
CREATE TABLE IF NOT EXISTS day_info (
  program TEXT NOT NULL,
  menu INTEGER NOT NULL,
  day INTEGER NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  quote TEXT NOT NULL DEFAULT '',
  fat REAL,
  protein REAL,
  carb REAL,
  PRIMARY KEY (program, menu, day)
);
CREATE TABLE IF NOT EXISTS measures (
  id INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id),
  waist REAL, hip REAL, thigh REAL,
  at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_measures_user ON measures(user_id, at);
CREATE TABLE IF NOT EXISTS checkins (
  user_id INTEGER NOT NULL REFERENCES users(id),
  d TEXT NOT NULL,
  PRIMARY KEY (user_id, d)
);
CREATE TABLE IF NOT EXISTS admin_push (
  endpoint TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
`);
for (const sql of [
  'ALTER TABLE users ADD COLUMN ref_code TEXT',
  'ALTER TABLE users ADD COLUMN referred_by INTEGER',
  'ALTER TABLE users ADD COLUMN ref_rewarded INTEGER NOT NULL DEFAULT 0',
  'ALTER TABLE orders ADD COLUMN claimed_at INTEGER',
  'ALTER TABLE users ADD COLUMN zodiac TEXT',
  'ALTER TABLE users ADD COLUMN renew_notified INTEGER NOT NULL DEFAULT 0',
]) { try { db.exec(sql); } catch (e) { /* аль хэдийн байгаа */ } }
try { db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_users_ref ON users(ref_code)'); } catch (e) { /* ignore */ }

const DEFAULTS = { price_keto: '29999', price_carnivore: '33333', price_bundle: '49999', duration_days: '30', promo_on: '0', promo_keto: '', promo_carnivore: '', promo_bundle: '', promo_until: '', promo_label: 'Онцгой хямдрал', ref_days: '3', push_on: '1', bank_name: 'Хас банк', bank_account: '5002622733', bank_iban: 'MN480032005002622733', bank_holder: 'Л.Бастөгс' };
const ins = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
for (const [k, v] of Object.entries(DEFAULTS)) ins.run(k, v);

function getSettings() {
  const out = {};
  for (const r of db.prepare('SELECT key, value FROM settings').all()) out[r.key] = r.value;
  const regular = { keto: +out.price_keto, carnivore: +out.price_carnivore, bundle: +out.price_bundle };
  // Хямдрал: асаалттай, хугацаа нь дуусаагүй бол хямдралтай үнэ хүчинтэй
  const until = out.promo_until ? new Date(out.promo_until + 'T23:59:59+08:00').getTime() : 0;
  const promoActive = out.promo_on === '1' && (!until || until > Date.now());
  const prices = { ...regular };
  if (promoActive) for (const k of Object.keys(prices)) { const p = +out['promo_' + k]; if (p > 0 && p < prices[k]) prices[k] = p; }
  return {
    prices,
    regular,
    days: +out.duration_days,
    promo: { on: out.promo_on === '1', active: promoActive && Object.keys(prices).some((k) => prices[k] < regular[k]), until, untilText: out.promo_until || '', label: out.promo_label || '', keto: out.promo_keto, carnivore: out.promo_carnivore, bundle: out.promo_bundle },
    refDays: Math.max(0, +out.ref_days || 0),
    pushOn: out.push_on !== '0',
    trainingUrl: out.training_url || '',
    payMode: out.pay_mode === 'qpay' ? 'qpay' : 'manual',
    manualQr: out.manual_qr || '',
    manualNote: out.manual_note || '',
    manualQrText: out.manual_qr_text || '',
    bank: { name: out.bank_name || '', account: out.bank_account || '', iban: out.bank_iban || '', holder: out.bank_holder || '' },
    vapid: out.vapid_public ? { publicKey: out.vapid_public, privateKey: out.vapid_private } : null,
  };
}
function setSetting(key, value) {
  db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value').run(key, String(value));
}

const DAY = 24 * 60 * 60 * 1000;

// Аль хөтөлбөрүүд нээлттэй вэ. Гэдэс цэвэрлэгээ = аль нэг эрх идэвхтэй бол бонус.
function access(user, now = Date.now()) {
  if (!user) return { keto: false, carnivore: false, gut: false, any: false, until: 0 };
  const keto = user.keto_until > now;
  const carnivore = user.carnivore_until > now;
  return { keto, carnivore, gut: keto || carnivore, any: keto || carnivore, until: Math.max(user.keto_until, user.carnivore_until) };
}

// Эрх сунгах: дуусаагүй бол үлдсэн хугацаан дээр нэмнэ, дууссан бол өнөөдрөөс.
function extend(userId, plan, days) {
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  const now = Date.now();
  const add = (cur) => Math.max(cur, now) + days * DAY;
  const keto = plan === 'keto' || plan === 'bundle' ? add(u.keto_until) : u.keto_until;
  const carn = plan === 'carnivore' || plan === 'bundle' ? add(u.carnivore_until) : u.carnivore_until;
  db.prepare('UPDATE users SET keto_until = ?, carnivore_until = ? WHERE id = ?').run(keto, carn, userId);
}

// Төлбөр баталгаажсан захиалгыг нэг л удаа биелүүлнэ (давхар сунгахгүй).
const fulfill = db.transaction((orderId) => {
  const res = db.prepare("UPDATE orders SET status = 'paid', paid_at = ? WHERE id = ? AND status = 'pending'").run(Date.now(), orderId);
  if (res.changes !== 1) return false;
  const o = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId);
  extend(o.user_id, o.plan, o.days);
  rewardReferral(o.user_id, o.plan);
  // Нэг хүний давхардсан бусад хүлээгдэж буй захиалгыг хаана
  db.prepare("UPDATE orders SET status = 'cancelled' WHERE user_id = ? AND status = 'pending' AND id <> ?").run(o.user_id, o.id);
  return true;
});

// Найзаа урих: урьсан хүн анх төлбөр төлөхөд хоёуланд нь нэмэлт хоног
function rewardReferral(userId, plan) {
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  if (!u || !u.referred_by || u.ref_rewarded) return;
  const days = getSettings().refDays;
  db.prepare('UPDATE users SET ref_rewarded = 1 WHERE id = ?').run(userId);
  if (!days) return;
  extend(userId, plan, days);
  const r = db.prepare('SELECT * FROM users WHERE id = ?').get(u.referred_by);
  if (!r) return;
  const now = Date.now();
  const rk = r.keto_until > now, rc = r.carnivore_until > now;
  extend(r.id, rk && rc ? 'bundle' : rc ? 'carnivore' : 'keto', days);
}

// Хэрэглэгч бүрийн урих код (анх хэрэгтэй үед үүсгэнэ)
function refCode(user) {
  if (user.ref_code) return user.ref_code;
  const abc = 'abcdefghjkmnpqrstuvwxyz23456789';
  for (;;) {
    let c = ''; for (let i = 0; i < 6; i++) c += abc[Math.floor(Math.random() * abc.length)];
    try { db.prepare('UPDATE users SET ref_code = ? WHERE id = ?').run(c, user.id); user.ref_code = c; return c; } catch (e) { /* давхцвал дахин */ }
  }
}

module.exports = { db, DATA_DIR, DAY, getSettings, setSetting, access, extend, fulfill, refCode };
