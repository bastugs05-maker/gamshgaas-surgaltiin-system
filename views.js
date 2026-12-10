// HTML загварууд. Хэрэглэгчийн оруулсан бүх текстийг esc()-ээр дамжуулна.
const BRAND = 'Өөрийгөө Өөрчлөх 10 хоног групп';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + '₮';
const date = (ms) => { const d = new Date(ms); return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`; };
const daysLeft = (ms) => Math.max(0, Math.ceil((ms - Date.now()) / 86400000));

const PROGRAMS = {
  keto: { days: 10, name: 'Кето', color: '#3E6B3A', tint: '#E3EADB', desc: 'Нүүрс ус бага, эрүүл өөх тос ихтэй хоол.', meals: ['Өглөө', 'Өдөр', 'Орой', 'Зууш'] },
  carnivore: { days: 7, name: 'Карнивор', color: '#8E2B23', tint: '#F0DEDA', desc: 'Мах, өндөг, амьтны гаралтай хүнс дээр суурилсан хоол.', meals: ['Өглөө', 'Өдөр', 'Орой', 'Зууш'] },
  gut: { days: 1, name: 'Гэдэс цэвэрлэгээ', color: '#2F7F79', tint: '#DCECEA', desc: 'Ширхэглэг, исгэлэн хүнстэй, гэдсэнд хөнгөн хоол. Бонус.', meals: ['Өглөө', 'Өдөр', 'Орой', 'Ундаа'] },
};
const PLANS = {
  keto: { name: 'Кето', color: '#3E6B3A' },
  bundle: { name: 'Багц: Кето + Карнивор', color: '#B4432E' },
  carnivore: { name: 'Карнивор', color: '#8E2B23' },
};

function layout(title, body, { dark = false, user = null, admin = false } = {}) {
  const nav = admin
    ? `<a href="/admin">Гишүүд</a><a href="/admin/recipes">Жорууд</a><a href="/admin/stories">Түүхүүд</a><a href="/admin/advice">Зөвлөгөө</a><a href="/admin/days">Өдрүүд</a><a href="/admin/activity">Идэвх</a><a href="/admin/settings">Тохиргоо</a><a href="/admin/backup">Нөөц</a><form method="post" action="/admin/logout"><button class="linkbtn">Гарах</button></form>`
    : user
      ? `<a href="/app">Жорын сан</a><form method="post" action="/logout"><button class="linkbtn">Гарах</button></form>`
      : `<a href="/#programs">Хөтөлбөрүүд</a><a href="/#price">Үнэ</a><a class="pill" href="/login">Нэвтрэх</a>`;
  return `<!doctype html><html lang="mn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} — ${BRAND}</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;0,800;1,700&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/style.css">
${admin ? '<link rel="manifest" href="/admin.webmanifest"><meta name="theme-color" content="#b23a8f">' : '<link rel="manifest" href="/manifest.webmanifest"><meta name="theme-color" content="#e0407b">'}
<link rel="icon" type="image/png" href="/icon-192.png"><link rel="apple-touch-icon" href="/icon-180.png">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="${admin ? '10 хоног Админ' : '10 хоног'}"><meta name="apple-mobile-web-app-status-bar-style" content="default">
<script>if('serviceWorker' in navigator){window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){})})}</script></head><body>
<header class="top ${dark ? 'dark' : ''}"><div class="wrap row"><a class="brand" href="/">${BRAND}</a><nav>${nav}</nav></div></header>
${body}
<footer class="foot"><div class="wrap row"><span class="brand">${BRAND}</span><span>© ${new Date().getFullYear()}</span></div></footer>
</body></html>`;
}


// Эрүүл мэндийн анхааруулга
const HEALTH_TEXT = 'Энэ хөтөлбөр нь эрүүл, насанд хүрсэн хүмүүст зориулсан ерөнхий хоолны цэс бөгөөд эмчийн зөвлөгөө, оношлогоо, эмчилгээг орлохгүй. Жирэмсэн, хөхүүл, 18 нас хүрээгүй, чихрийн шижин, зүрх судас, бөөр, элэг, цөс, бамбай булчирхайн өвчтэй, хооллолтын эмгэгтэй эсвэл байнга эм хэрэглэдэг бол эхлэхээсээ өмнө эмчтэйгээ заавал зөвлөлдөнө үү. Хөтөлбөрийн явцад бие муудах, толгой хүчтэй эргэх, зүрх дэлсэх зэрэг шинж илэрвэл зогсоож, эмчид хандаарай.';
// Хөтөлбөр тус бүрийн онцгой анхааруулга
const progWarn = (prog) => ({ keto: 'КЕТО', carnivore: 'КАРНИВОР' }[prog]
  ? `<aside class="pwarn" role="note"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg><p>Жирэмсэн, архаг хууч өвчтэй, бага сартай хөхүүл эх <b>${{ keto: 'КЕТО', carnivore: 'КАРНИВОР' }[prog]}</b> дэглэмийг барихгүй байх, эмчээсээ зөвлөгөө авахыг <b>ОНЦГОЙЛОН</b> анхааруулж байна. Танд амжилт хүсье!</p></aside>` : '');
const healthBox = (cls = '') => `<aside class="health ${cls}" role="note"><b>Эрүүл мэндийн анхааруулга</b><p>${HEALTH_TEXT}</p></aside>`;

// Жорын мөрүүд ба орц («Мах — 50 гр» → нэр / хэмжээ)
const lines = (t) => String(t || '').split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
const splitIng = (l) => { const m = l.match(/^(.*?)\s+[—–-]\s+(.+)$/); return m ? [m[1], m[2]] : [l, '']; };
const ingList = (t) => `<ul class="dm-ing">${lines(t).map((l) => { const [n, a] = splitIng(l); return `<li><span>${esc(n)}</span><span class="dm-amt">${esc(a)}</span></li>`; }).join('')}</ul>`;
const MEAL_TIMES = {
  keto: { 'Ундаа': 'Босоод', 'Өглөө': '08–10', 'Өдөр': '12–14', 'Зууш': '14–15', 'Орой': '16–18' },
  carnivore: { 'Ундаа': 'Босоод', 'Өглөө': '08–10', 'Өдөр': '12–14', 'Зууш': '14–15', 'Орой': '16–18' },
};
// Өдөр бүрийн уриа, шим тэжээл, зөвлөмж (хөтөлбөр → цэс → өдөр)
const DAY_INFO = {
  carnivore: {
    tip: 'Өдөрт 3.5 литр ус ууна. Хэрэв ядрах мэдрэмж төрвөл шөлтэй хоолны өдрийн тосыг 5–10 граммаар нэмж хэрэглээрэй.',
    menus: {
      1: {
        1: { title: 'Эхлэл бол зориг', fat: 75, protein: 65, carb: 5 },
        2: { title: 'Тэвчээр бол хүч', fat: 90, protein: 70, carb: 2 },
        3: { title: 'Хяналт бол ялалт', fat: 75, protein: 80, carb: 2 },
        4: { title: 'Тэвчээрийн шагнал', fat: 60, protein: 70, carb: 1 },
        5: { title: 'Зөв тайлалт + тогтвортой шаталт', fat: 70, protein: 60, carb: 1 },
        6: { title: 'Шагнал + хяналт', fat: 60, protein: 80, carb: 3 },
        7: { title: 'Reset + гэдэс амраах', fat: 55, protein: 55, carb: 3 },
      },
      2: {
        1: { title: 'Эхлэл бол зориг', fat: 68.7, protein: 74.6, carb: 2.3, quote: 'Өнөөдөр бол таны өөрийгөө өөрчлөхөөр шийдвэр гаргасан ЭХНИЙ ӨДӨР. Та зоригтойгоор эхэлж байна, цаашид хэрхэхийг цаг хугацаа, таны тэсвэр тэвчээр харуулна. Өнөөдрийн алхам бага байж болох ч том өөрчлөлтийн эхлэл юм шүү… Та ЧАДНА!' },
        2: { title: 'Тэвчээр бол хүч', fat: 63.2, protein: 82.3, carb: 3.8, quote: 'Хэдий бага өөрчлөгдөж байгаа мэт санагдаж болох ч бие тань өдөр бүр дотроосоо ЭРҮҮЛЖИЖ, ЗАЛУУЖИЖ байгаа шүү. Өнөөдрийг шантрахгүй өнгөрөөснөөр маргаашийн үр дүнгээ үзэж, өөрөөрөө БАХАРХАХ болно.' },
        3: { title: 'Хямралтай өглөөг даваад гарна аа', fat: 47.6, protein: 49.1, carb: 3.2, quote: 'Хайртай хүмүүсээ хайрлаж, халамжилдаг шигээ өөрийгөө ч гэсэн ХАЙРЛАЖ, ХАЛАМЖЛАХАА битгий мартаарай…' },
        4: { title: 'Бие тань ХӨНГӨРЧ байгааг мэдрээрэй', fat: 47.6, protein: 49.1, carb: 3.2, quote: 'Өөртөө итгэх итгэлээ хэзээ ч АЛДАЖ болохгүй шүү…' },
        5: { title: 'Өөрийгөө ТОЛИНД нэг хараарай', fat: 47.6, protein: 49.1, carb: 3.2 },
        6: { title: 'Өөрчлөлтөд БЭЛЭН үү', fat: 48.3, protein: 50.1, carb: 2.8 },
        7: { title: 'Илүү хөнгөн, илүү итгэлтэй, илүү хүчтэй', fat: 48.3, protein: 49.3, carb: 1.9, quote: 'Та өнөөдөр илүү хөнгөн, илүү итгэлтэй, илүү хүчтэй болсноо анзаарч байна уу? 7 хоногийн энэ аялал бол төгс төгөлдөрт хүрэх биш, өөрийгөө илүү хайрлах аялал юм шүү. Өөрчлөлт чинь бусдад биш, өөрт чинь илт мэдрэгдэж буйг АНЗААРААРАЙ.' },
      },
    },
  },
};
// Админ хэсгээс засдаг өдрийн мэдээлэл (мэдээллийн сангаас ачаална). Байхгүй бол дээрх анхны утга.
let DAY_DB = null;
const setDayInfo = (rows) => { DAY_DB = {}; for (const r of rows) DAY_DB[`${r.program}:${r.menu}:${r.day}`] = r; };
const dayInfoDefaults = () => {
  const out = [];
  for (const [prog, p] of Object.entries(DAY_INFO)) for (const [m, days] of Object.entries(p.menus)) for (const [d, x] of Object.entries(days)) out.push({ program: prog, menu: +m, day: +d, title: x.title || '', quote: x.quote || '', fat: x.fat ?? null, protein: x.protein ?? null, carb: x.carb ?? null });
  return out;
};
const dayInfo = (prog, menu, day) => {
  if (DAY_DB) { const r = DAY_DB[`${prog}:${menu}:${day}`]; return r && (r.title || r.quote || r.fat != null) ? r : null; }
  return (DAY_INFO[prog] && DAY_INFO[prog].menus[menu] && DAY_INFO[prog].menus[menu][day]) || null;
};
const menuLabel = (prog, m) => `${m}-р цэс`;
function daySummary(prog, day, recipes, menu = 1) {
  const info = DAY_INFO[prog] || {};
  const d = dayInfo(prog, menu, day) || {};
  if (!recipes.length || (!info.tip && d.fat == null)) return '';
  const kcal = recipes.reduce((a, r) => a + (r.kcal || 0), 0);
  return `<div class="day-sum">${kcal ? `<div><span>Өдрийн нийт илчлэг</span><b>${kcal} ккал</b></div>` : ''}${d.fat != null ? `<div><span>Өөх тос</span><b>${d.fat} гр</b></div><div><span>Уураг</span><b>${d.protein} гр</b></div><div><span>Нүүрс ус</span><b>${d.carb} гр</b></div>` : ''}</div>
${info.tip ? `<div class="day-tip"><b>⚠️ Анхаарах зүйл:</b> ${esc(info.tip)}</div>` : ''}`;
}

function mealCard(r, P, num, pub) {
  const MEAL_TIME = MEAL_TIMES[r.program] || {};
  const hasIng = lines(r.ingredients).length > 0;
  const steps = lines(r.steps).map(esc).join(' ');
  const meta = [r.minutes ? `${r.minutes} мин` : '', r.kcal ? `${r.kcal} ккал` : ''].filter(Boolean).join(' · ');
  return `<article class="dm-card">
<div class="dm-time">${num ? `<span>Жор</span><b>№${num}</b>` : `<span>${esc(r.meal)}</span>${MEAL_TIME[r.meal] ? `<b>${MEAL_TIME[r.meal]}</b>` : ''}`}</div>
<div class="dm-body"><h3>${pub ? esc(r.name) : `<a href="/app/recipe/${r.id}">${esc(r.name)}</a>`}</h3>${meta ? `<span class="muted small">${meta}</span>` : ''}
<div class="dm-cols${r.image ? ' has-img' : ''}${hasIng ? '' : ' no-ing'}">${hasIng ? `<div><h4>Орц</h4>${ingList(r.ingredients)}</div><div><h4>Хийх заавар</h4><p>${steps}</p></div>` : `<div><ul class="dm-notes">${lines(r.steps).map((l) => `<li>${esc(l)}</li>`).join('')}</ul></div>`}${r.image ? `<img class="dm-img" src="${esc(r.image)}" alt="${esc(r.name)}">` : ''}</div></div></article>`;
}

// Утсандаа апп болгож суулгах санал (суулгасан бол харагдахгүй)
const installBar = `<div class="dm-install" id="dmInstall" hidden><span>📱 <b>Утсандаа апп болгож суулгаарай</b> — жороо нэг товшилтоор нээнэ.</span><button type="button" id="dmInstallBtn">Суулгах</button><button type="button" class="x" id="dmInstallX" aria-label="Хаах">✕</button><p id="dmIos" hidden>iPhone: доод талын <b>Share ⬆︎</b> товч → <b>«Add to Home Screen»</b> дарна.</p></div>
<script>(function(){var b=document.getElementById('dmInstall');if(!b)return;var st=window.matchMedia('(display-mode: standalone)').matches||navigator.standalone;try{if(st||localStorage.getItem('dmInstallX'))return}catch(e){}var ev=null,btn=document.getElementById('dmInstallBtn');
window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();ev=e;b.hidden=false});
if(/iphone|ipad|ipod/i.test(navigator.userAgent)){b.hidden=false;btn.hidden=true;document.getElementById('dmIos').hidden=false}
btn.onclick=function(){if(ev){ev.prompt();ev.userChoice.then(function(){b.hidden=true})}};
document.getElementById('dmInstallX').onclick=function(){b.hidden=true;try{localStorage.setItem('dmInstallX','1')}catch(e){}}})();</script>`;

const bonus = `<div class="bonus"><span>БОНУС</span>Гэдэс цэвэрлэгээний жор</div>`;

function priceCard(plan, s, featured) {
  const p = PLANS[plan];
  const sep = s.prices.keto + s.prices.carnivore;
  const lines = plan === 'bundle'
    ? `<li>Кето ${PROGRAMS.keto.days} өдөр + Карнивор ${PROGRAMS.carnivore.days} өдрийн бэлэн цэс</li><li>Кето хөтөлбөрийн бүх жор</li><li>Карнивор хөтөлбөрийн бүх жор</li><li class="strike">Тусдаа авбал ${money(sep)}</li>`
    : `<li>${PROGRAMS[plan].days} өдрийн бэлэн цэс</li><li>${p.name} хөтөлбөрийн бүх жор</li>`;
  return `<div class="price-card ${featured ? 'featured' : ''}" style="border-top-color:${p.color}">
${featured ? `<span class="ribbon">Хамгийн ашигтай · ${money(sep - s.prices.bundle)} хэмнэнэ</span>` : ''}
<h3>${plan === 'bundle' ? 'Багц' : p.name}</h3>
<div class="amount">${money(s.prices[plan])}</div>${s.regular && s.prices[plan] < s.regular[plan] ? `<div class="was"><s>${money(s.regular[plan])}</s> <span class="tag ok">−${Math.round(100 - (100 * s.prices[plan]) / s.regular[plan])}%</span></div>` : ''}<div class="muted">${s.days} хоногийн эрх</div>
<ul class="checks">${lines}</ul>${bonus}
<a class="btn" style="background:${p.color}" href="/buy?plan=${plan}">${plan === 'bundle' ? 'Багц' : p.name} авах</a></div>`;
}

function landing(s, user, stories = []) {
  const progCards = Object.entries(PROGRAMS).map(([k, p], i) => `<div class="prog" style="background:${p.color}">
<div class="row"><b>0${i + 1}</b><span class="chip">${k === 'gut' ? 'Бонус' : money(s.prices[k])}</span></div>
<div><h3>${p.name}</h3><p>${esc(p.desc)}</p></div><a class="arrow" href="${k === 'gut' ? '#price' : `/buy?plan=${k}`}">${k === 'gut' ? 'Аль ч хөтөлбөрт дагалдана' : 'Авах →'}</a></div>`).join('');
  return layout('Нүүр', `${promoBar(s)}
<section class="hero"><div class="wrap hero-in">
<div class="hero-text"><div class="eyebrow">10 ХОНОГИЙН ХӨТӨЛБӨР</div>
<h1>10 хоногт <em>өөрийгөө</em> өөрчил.</h1>
<p>Кето эсвэл карнивор — бонус гэдэс цэвэрлэгээний жортой, өдөр бүр юу идэхээ бэлэн цэсээр мэдэх 10 хоногийн хөтөлбөр. Монголд олдоцтой хүнсээр.</p>
<div class="row gap"><a class="btn big" href="#price">Хөтөлбөрт нэгдэх — ${money(Math.min(s.prices.keto, s.prices.carnivore))}-өөс</a>${user ? '<a class="ghost" href="/app">Жорын сан руу →</a>' : (s.trialDays ? `<a class="ghost" href="/buy?plan=bundle">🎁 ${s.trialDays} хоног үнэгүй эхлэх →</a>` : '<a class="ghost" href="/try">1-р өдрийг үнэгүй үзэх →</a>')}</div></div>
<div class="plate" aria-hidden="true"><i></i><b class="a"></b><b class="b"></b><b class="c"></b><span>10 хоног</span></div>
</div></section>
<div class="band">Кето <span>✦</span> Карнивор <span>✦</span> Гэдэс цэвэрлэгээ</div>
${!user && s.trialDays ? `<section class="wrap section-sm"><a class="trial-cta" href="/buy?plan=bundle"><span class="tc-gift" aria-hidden="true">🎁</span><span class="tc-txt"><b>${s.trialDays} хоног ҮНЭГҮЙ туршаад үзээрэй</b><small>Утас, нууц үгээрээ бүртгүүлэхэд апп шууд нээгдэнэ. Одоо төлбөр төлөх шаардлагагүй — таалагдвал үргэлжлүүлнэ.</small></span><span class="btn tc-btn">Үнэгүй эхлэх →</span></a></section>` : ''}
<section class="wrap section-sm"><div class="hooks">
<a class="hook" href="/try"><span>👀</span><b>1-р өдрийн цэсийг үнэгүй үз</b><small>Бүртгэлгүйгээр жорын чанарыг өөрөө хараарай</small></a>
<a class="hook" href="/quiz"><span>🧭</span><b>Танд аль нь тохирох вэ?</b><small>5 асуулт · 1 минутын тест</small></a></div></section>
${stories.length ? `<section class="wrap section"><h2>Гишүүдийн <em>үр дүн</em></h2><div class="stories">${storyCards(stories)}</div><p class="note">Гишүүдийн группт бичсэн сэтгэгдлүүд. Үр дүн хүн бүрийн биеийн онцлог, дэглэмээ хэр мөрдсөнөөс хамаарч харилцан адилгүй.</p></section>` : ''}
<section id="programs" class="wrap section"><h2>Таны зорилгод тохирсон <em>хөтөлбөрүүд</em></h2>
<p class="lead">Кето ${PROGRAMS.keto.days} өдөр, карнивор ${PROGRAMS.carnivore.days} өдрийн бэлэн цэстэй: өглөө, өдөр, орой.</p><div class="grid3">${progCards}</div></section>
<section class="steps-bg"><div class="wrap section"><h2>Хэрхэн ажилладаг вэ?</h2><div class="grid3">
<div class="step"><em>01</em><h3>Төлбөрөө төлнө</h3><p>Хөтөлбөрөө сонгоод утасны дугаар, нууц үгээ оруулж, банкны апп-аараа QR уншуулж төлнө.</p></div>
<div class="step"><em>02</em><h3>Эрх нээгдэнэ</h3><p>Төлбөр баталгаажмагц ${s.days} хоногийн эрх нээгдэнэ.</p></div>
<div class="step"><em>03</em><h3>Өдөр бүрийн цэсээ дагана</h3><p>1-р өдрөөс эхлээд жороо утас, компьютер дээрээс үзнэ.</p></div>
</div></div></section>
<section id="price" class="wrap section center"><h2>Хөтөлбөрөө сонго</h2>
<div class="prices">${priceCard('keto', s)}${priceCard('bundle', s, true)}${priceCard('carnivore', s)}</div>
<p class="note">Эрх төлсөн өдрөөс ${s.days} хоног хүчинтэй. Хугацаа дуусахад автоматаар хаагдана — сунгахдаа дахин төлбөр төлнө.</p></section>
<section class="wrap section faq"><h2>Түгээмэл асуулт</h2>
<details><summary>Жорыг хаанаас үзэх вэ?</summary><p>Энэ сайт руу утасны дугаар, нууц үгээрээ нэвтэрч, утас, компьютер дээрээс үзнэ.</p></details>
<details><summary>Гэдэс цэвэрлэгээний жор тусдаа үнэтэй юу?</summary><p>Үгүй. Кето эсвэл карнивор хөтөлбөрийн аль нэгийг авахад бонусаар дагалдана.</p></details>
<details><summary>Төлсний дараа хэзээ эрх нээгдэх вэ?</summary><p>${s.payMode === 'qpay' ? 'QPay-ээр төлбөр баталгаажмагц шууд нээгдэнэ.' : 'Төлбөр шалгагдмагц нээгдэнэ — ихэвчлэн хэдхэн минутын дотор.'}</p></details>
<details><summary>Эрх хэр удаан хүчинтэй вэ?</summary><p>Төлсөн өдрөөс ${s.days} хоног. Хугацаа дуусахад автоматаар хаагдах ба дахин төлж сунгана. Хугацаа дуусахаас өмнө сунгавал үлдсэн хоног дээр нэмэгдэнэ.</p></details>
</section>
<section class="wrap section-sm">${healthBox()}</section>`, { dark: true, user });
}

function buyForm(plan, s, user, error) {
  const opts = Object.entries(PLANS).map(([k, p]) => `<label class="plan"><input type="radio" name="plan" value="${k}" ${k === plan ? 'checked' : ''}><span><b>${p.name}</b><small>${s.days} хоног · + Бонус гэдэс цэвэрлэгээ</small></span><b>${money(s.prices[k])}${s.regular && s.prices[k] < s.regular[k] ? ` <s class="muted small">${money(s.regular[k])}</s>` : ''}</b></label>`).join('');
  const creds = user
    ? `<p class="muted">Таны дугаар: <b>${esc(user.phone)}</b></p>`
    : `<label for="phone">Утасны дугаар</label><input id="phone" name="phone" type="tel" inputmode="numeric" pattern="[0-9]{8}" placeholder="99000000" required>
<label for="password">Нууц үг</label><input id="password" name="password" type="password" minlength="6" required>
<p class="muted small">Шинэ бол энэ дугаар, нууц үгээр бүртгэл үүснэ. Өмнө нь бүртгүүлсэн бол хуучин нууц үгээ оруулна.</p>`;
  const tr = !user && s.trialDays;
  const cr = user && user.ref_credit > 0 ? user.ref_credit : 0;
  return layout('Эрх авах', `<div class="card narrow"><h1>Эрх авах</h1>${tr ? `<div class="trial-note">🎁 <b>Шинээр бүртгүүлбэл ${s.trialDays} хоног ҮНЭГҮЙ.</b> Одоо төлбөр төлөх шаардлагагүй — бүртгүүлэнгүүт апп шууд нээгдэнэ. Багц сонговол Кето, Карнивор хоёуланг нь туршина.</div>` : ''}${cr ? `<div class="trial-note">🎁 Танд найз урьсны <b>${money(cr)}</b> урамшуулал бий — төлбөрөөс автоматаар хасагдана (үнийн 50% хүртэл).</div>` : ''}${error ? `<p class="error">${esc(error)}</p>` : ''}
<form method="post" action="/buy" class="form"><span class="label">Хөтөлбөр сонгох</span><div class="plans">${opts}</div>${creds}
${healthBox('sm')}${progWarn('keto')}${progWarn('carnivore')}<label class="check"><input type="checkbox" name="health_ok" required> Эрүүл мэндийн анхааруулгыг уншсан, ойлгосон</label>
<button class="btn">${tr ? `Бүртгүүлээд ${s.trialDays} хоног үнэгүй эхлэх` : s.payMode === 'qpay' ? 'QPay нэхэмжлэх үүсгэх' : 'Төлбөр төлөх'}</button></form></div>`, { user });
}

function payPage(o, mock, manual) {
  if (manual) {
    const ref = `${manual.phone || ''} #${o.id}`.trim();
    return layout('Төлбөр', `${manual.trial ? `<div class="card narrow center trial-ok"><div class="big-emoji" aria-hidden="true">🎁</div><h1>Танд ${manual.trial} хоног үнэгүй эрх нээгдлээ!</h1><p><b>Одоо төлбөр төлөх шаардлагагүй.</b> Жор, цэс, сануулга бүгдийг шууд ашиглаарай. Таалагдвал туршилтын дараа доорх данс руу төлбөрөө шилжүүлээд үргэлжлүүлнэ.</p><a class="btn big" href="/app">Апп руу орох →</a></div>` : ''}<div class="card narrow center"><h1>Төлбөр төлөх</h1>
<p class="muted">${esc(PLANS[o.plan].name)} · ${o.days} хоног</p><div class="amount">${money(o.amount)}</div>${o.credit_used ? `<p class="trial-note">🎁 Найз урьсан урамшуулал <b>−${money(o.credit_used)}</b> хасагдсан</p>` : ''}
${manual.bank && manual.bank.account ? `<div class="xfer"><h2>Дансаар шилжүүлэх</h2>
<div class="xrow"><span>Банк</span><b>${esc(manual.bank.name)}</b></div>
<div class="xrow"><span>Хүлээн авагч</span><b>${esc(manual.bank.holder)}</b></div>
<div class="xrow"><span>Данс</span><b>${esc(manual.bank.account)}</b><button type="button" class="cp" data-cp="${esc(manual.bank.account)}">Хуулах</button></div>
${manual.bank.iban ? `<div class="xrow"><span>IBAN</span><b>${esc(manual.bank.iban)}</b><button type="button" class="cp" data-cp="${esc(manual.bank.iban)}">Хуулах</button></div>` : ''}
<div class="xrow"><span>Дүн</span><b>${money(o.amount)}</b><button type="button" class="cp" data-cp="${o.amount}">Хуулах</button></div>
<div class="xrow"><span>Гүйлгээний утга</span><b class="ref">${esc(ref)}</b><button type="button" class="cp" data-cp="${esc(ref)}">Хуулах</button></div>
<p class="muted small">Банкныхаа апп-ыг нээж, дээрх данс руу шилжүүлнэ. Гүйлгээний утгыг заавал бичээрэй — тэгвэл таны төлбөрийг шууд танина.</p></div>` : ''}
${manual.qr ? `<p class="muted small qr-cap">${manual.bank && manual.bank.account ? 'Эсвэл банкны апп-аараа QR уншуулна' : 'Банкны апп-аараа QR уншуулна'}</p><img class="qr" src="${esc(manual.qr)}" alt="Банкны QR">` : ''}
${manual.bank && manual.bank.account ? '' : `<ol class="pay-steps"><li>Банкны апп-аараа QR-ыг уншуулна.</li>
<li>Дүн: <b>${money(o.amount)}</b></li>
<li>Гүйлгээний утга: <b class="ref">${esc(ref)}</b> <button type="button" class="cp" data-cp="${esc(ref)}">Хуулах</button></li></ol>`}
${manual.note ? `<p class="muted small">${esc(manual.note)}</p>` : ''}
<button type="button" class="btn big" id="claimBtn" ${o.claimed_at ? 'hidden' : ''}>✓ Би төлбөрөө төлсөн</button>
<p id="status" class="pay-wait" aria-live="polite" ${o.claimed_at ? '' : 'hidden'}>⏳ Таны төлбөрийг шалгаж байна. Админ баталгаажуулмагц эрх автоматаар нээгдэнэ (ихэвчлэн хэдхэн минут). Энэ хуудсыг хааж болно — дараа нь нэвтрэхэд нээгдсэн байна.</p>
${manual.contact ? `<a class="linkbtn" href="${esc(manual.contact)}" target="_blank" rel="noopener">Асуух зүйл байвал админд бичих</a>` : ''}
</div>
<script>
document.querySelectorAll('.cp').forEach(function(b){b.onclick=function(){var t=b.getAttribute('data-cp');function ok(){document.querySelectorAll('.cp').forEach(function(x){x.textContent='Хуулах'});b.textContent='Хуулагдлаа ✓'}if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(ok,function(){fallback()})}else fallback();function fallback(){var a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();try{document.execCommand('copy');ok()}catch(e){}a.remove()}}});
(function(){var cb=document.getElementById('claimBtn');if(cb)cb.onclick=function(){cb.disabled=true;fetch('/pay/${o.id}/claim',{method:'POST'}).then(function(){cb.hidden=true;document.getElementById('status').hidden=false}).catch(function(){cb.disabled=false})}})();
(function(){var n=0;function t(){fetch('/pay/${o.id}/status').then(function(r){return r.json()}).then(function(j){if(j.paid){document.getElementById('status').textContent='✅ Төлбөр баталгаажлаа! Шилжүүлж байна…';location.href='/app?welcome=1';}else if(++n<1200){setTimeout(t,5000);}}).catch(function(){setTimeout(t,8000)});}setTimeout(t,5000);})();
</script>`);
  }
  let urls = [];
  try { urls = JSON.parse(o.bank_urls || '[]'); } catch { /* ignore */ }
  const banks = urls.map((u) => `<a class="bank" href="${esc(u.link)}">${u.logo ? `<img src="${esc(u.logo)}" alt="">` : ''}<span>${esc(u.description || u.name)}</span></a>`).join('');
  const qr = o.qr_image ? `<img class="qr" src="data:image/png;base64,${esc(o.qr_image)}" alt="QPay QR код">` : `<div class="qr placeholder">QR (тест горим)</div>`;
  return layout('Төлбөр', `<div class="card narrow center"><h1>QPay-ээр төлөх</h1>
<p class="muted">${esc(PLANS[o.plan].name)} · ${o.days} хоног</p>${qr}<div class="amount">${money(o.amount)}</div>
<p class="muted small">Компьютер дээр: банкны апп-аараа QR уншуулна. Утсан дээр: доорх банкаа сонгоно.</p>
${banks ? `<div class="banks">${banks}</div>` : ''}
<p id="status" class="muted" aria-live="polite">Төлбөр хүлээж байна…</p>
${mock ? `<form method="post" action="/pay/${o.id}/mock"><button class="btn">Тест: төлсөн болгох</button></form>` : ''}
</div>
<script>
(function(){var n=0;function t(){fetch('/pay/${o.id}/status').then(function(r){return r.json()}).then(function(j){if(j.paid){document.getElementById('status').textContent='Төлбөр амжилттай! Шилжүүлж байна…';location.href='/app?welcome=1';}else if(++n<200){setTimeout(t,3000);}}).catch(function(){setTimeout(t,5000)});}setTimeout(t,3000);})();
</script>`);
}

function login(error) {
  return layout('Нэвтрэх', `<div class="card narrow"><h1>Нэвтрэх</h1>${error ? `<p class="error">${esc(error)}</p>` : ''}
<form method="post" action="/login" class="form"><label for="phone">Утасны дугаар</label><input id="phone" name="phone" type="tel" inputmode="numeric" required>
<label for="password">Нууц үг</label><input id="password" name="password" type="password" required><button class="btn">Нэвтрэх</button></form>
<p class="center muted">Эрх байхгүй юу? <a href="/#price">Эрх авах</a></p>
<p class="center muted small">Нууц үгээ мартсан бол бидэнтэй холбогдоно уу — админ шинэчилж өгнө.</p></div>`);
}

function expired(s, user, pend) {
  const plans = ['keto', 'bundle', 'carnivore'].map((k) => `<a class="renew ${k === 'bundle' ? 'dark' : ''}" style="border-color:${PLANS[k].color}" href="/buy?plan=${k}"><span>${k === 'bundle' ? 'Багц' : PLANS[k].name} сунгах</span><b>${money(s.prices[k])}</b></a>`).join('');
  const was = Math.max(user.keto_until, user.carnivore_until);
  const tr = !was && user.trial_until;
  return layout('Эрх дууссан', `<div class="card narrow center"><div class="lock" aria-hidden="true">🔒</div><h1>${tr ? 'Үнэгүй туршилт дууслаа' : was ? 'Таны эрх дууссан байна' : 'Танд идэвхтэй эрх алга'}</h1>${tr ? '<p>Таны явц, тэмдэглэл бүгд хадгалагдсан. Төлбөрөө төлөөд яг үлдсэн газраасаа үргэлжлүүлээрэй 💚</p>' : ''}
${pend ? `<a class="btn big" style="margin:14px 0 6px" href="/pay/${pend.id}">${esc(PLANS[pend.plan] ? PLANS[pend.plan].name : '')} — ${money(pend.amount)} үнээр үргэлжлүүлэх →</a><p class="muted small">Таны захиалгын үнэ хадгалагдсан байна.</p><p class="muted" style="margin-top:18px">Эсвэл өөр хөтөлбөр сонгох:</p>` : `<p class="muted">${was ? `${date(was)}-нд таны эрх хаагдсан. ` : ''}Жорууд руугаа орохын тулд хөтөлбөрөө сонгож төлнө үү.</p>`}<div class="renews">${plans}</div></div>`, { user });
}

// Өнөөдөр: цуваа, зурхай, урмын үг
const streakBadge = (n) => (n >= 30 ? '🏆' : n >= 14 ? '🏅' : n >= 7 ? '⭐' : '🔥');
const adminAsk = (url) => (url ? `<p class="ask">Илүү их мэдээлэл, зөвлөгөө авахыг хүсвэл <a href="${esc(url)}" target="_blank" rel="noopener">админтай холбогдоно уу →</a></p>` : '');
function waterRow(w) {
  const drops = Array.from({ length: w.goal }, (_, i) => `<span class="wd ${i < w.cups ? 'on' : ''}">💧</span>`).join('');
  return `<div class="td-water"><div class="tw-top"><b>Ус: ${w.cups}/${w.goal} аяга</b>${w.cups >= w.goal ? '<span class="td-ok">🎉 Зорилгодоо хүрлээ!</span>' : ''}</div>
<div class="tw-drops" aria-hidden="true">${drops}</div>
<div class="tw-act"><form method="post" action="/app/water"><button class="btn td-btn">+ 1 аяга уулаа</button></form>${w.cups ? '<form method="post" action="/app/water"><input type="hidden" name="op" value="minus"><button class="linkbtn" aria-label="Хасах">−1</button></form>' : ''}
<form method="post" action="/app/water/reminder" class="tw-rem"><input type="hidden" name="on" value="${w.on ? 0 : 1}"><button class="linkbtn">${w.on ? '🔔 Ус уух сануулга: асаалттай (унтраах)' : '🔕 2 цаг тутам ус уух сануулга асаах'}</button></form></div></div>`;
}

function todayCard(t, trainingUrl, back = '/app#today') {
  const st = t.streak;
  const bk = `<input type="hidden" name="back" value="${esc(back)}">`;
  const opts = t.zodiacs.map((z) => `<option value="${z.k}" ${t.sign && t.sign.k === z.k ? 'selected' : ''}>${z.s} ${z.n} (${z.from.replace('-', '.')}–${z.to.replace('-', '.')})</option>`).join('');
  const pick = `<form method="post" action="/app/zodiac" class="zpick">${bk}<select name="zodiac" aria-label="Ордоо сонгох" required><option value="">Ордоо сонгох…</option>${opts}</select><button class="btn">Хадгалах</button></form>`;
  const tb = t.trial ? `<div class="trial-bar"><span>🎁 Үнэгүй туршилт: <b>${t.trial.left} хоног</b> үлдлээ</span><a class="btn td-btn" href="${esc(t.trial.pay)}">Төлбөр төлөх →</a></div>` : '';
  return `<section class="today" id="today">${tb}
<div class="td-top"><span class="td-streak">${streakBadge(st.n)} <b>${st.n}</b> хоног дараалан</span>
${st.today ? '<span class="td-ok">✓ Өнөөдөр тэмдэглэсэн</span>' : '<form method="post" action="/app/checkin"><button class="btn td-btn">✓ Өнөөдөр дэглэмээ барьсан</button></form>'}</div>
<p class="td-quote">💪 ${esc(t.quote)}</p>
${t.water ? waterRow(t.water) : ''}
${t.sign ? `<div class="td-horo"><b>${t.sign.s} ${esc(t.sign.n)} — өнөөдрийн зурхай</b><p>${esc(t.horo)}</p><details><summary>Ордоо солих</summary>${pick}</details></div>`
    : `<div class="td-horo"><b>🔮 Өдөр бүрийн зурхай</b><p class="muted small">Ордоо сонговол өглөө бүр утсандаа зурхай, урмын үг хүлээн авна.</p>${pick}</div>`}
<p class="muted small">Зурхай нь зугаа цэнгэлийн зориулалттай.</p>${adminAsk(trainingUrl)}</section>`;
}

function zodiacCard(t) {
  const opts = t.zodiacs.map((z) => `<option value="${z.k}" ${t.sign && t.sign.k === z.k ? 'selected' : ''}>${z.s} ${z.n} (${z.from.replace('-', '.')}–${z.to.replace('-', '.')})</option>`).join('');
  const pick = `<form method="post" action="/app/zodiac" class="zpick"><input type="hidden" name="back" value="/app/advice#zodiac"><select name="zodiac" aria-label="Ордоо сонгох" required><option value="">Ордоо сонгох…</option>${opts}</select><button class="btn">Хадгалах</button></form>`;
  return `<section class="today" id="zodiac"><div class="td-horo">${t.sign
    ? `<b>🔮 ${t.sign.s} ${esc(t.sign.n)} — өнөөдрийн зурхай</b><p>${esc(t.horo)}</p><details><summary>Ордоо солих</summary>${pick}</details>`
    : `<b>🔮 Өнөөдрийн зурхай</b><p class="muted small">Ордоо сонговол өдөр бүрийн зурхай энд гарч, өглөө бүр утсандаа мэдэгдэл хүлээн авна.</p>${pick}`}</div>
<p class="td-quote">💪 ${esc(t.quote)}</p><p class="muted small">Зурхай нь зугаа цэнгэлийн зориулалттай.</p></section>`;
}

function library(user, acc, prog, day, recipes, welcome, menus = [], menu = 1, done = [], kcalByMenu = {}, trainingUrl = '', today = null) {
  const tabs = Object.entries(PROGRAMS).map(([k, p]) => acc[k]
    ? `<a class="tab ${k === prog ? 'on' : ''}" style="--c:${p.color}" href="/app?program=${k}&day=1">${p.name}${k === 'gut' ? ' · Бонус' : ''}</a>`
    : `<a class="tab locked" href="/buy?plan=${k === 'keto' ? 'keto' : 'carnivore'}" title="Түгжээтэй">${p.name} 🔒</a>`).join('');
  const P = PROGRAMS[prog];
  const days = Array.from({ length: P.days }, (_, i) => i + 1).map((d) => `<a class="dm-day ${d === day ? 'on' : ''} ${done.includes(d) ? 'done' : ''}" href="/app?program=${prog}&menu=${menu}&day=${d}">${done.includes(d) ? '✓ ' : ''}${d}-р өдөр</a>`).join('');
  const paidUntil = prog === 'gut' ? 0 : user[`${prog}_until`] || 0;
  const onTrial = prog !== 'gut' && paidUntil < Date.now() && acc.trial;
  const until = prog === 'gut' ? acc.until : onTrial ? acc.trialUntil : paidUntil;
  const noDays = prog === 'gut';
  const cards = recipes.length ? recipes.map((r, i) => mealCard(r, P, noDays ? i + 1 : null)).join('')
    : `<p class="muted">${noDays ? 'Жор удахгүй нэмэгдэнэ.' : 'Энэ өдрийн жор удахгүй нэмэгдэнэ.'}</p>`;
  return layout('Жорын сан', `
<div class="expiry"><div class="wrap row"><span>${onTrial ? '🎁 Үнэгүй туршилт дуусах' : 'Эрх дуусах'}: <b>${date(until)}</b> · <b class="warn">${daysLeft(until)} хоног үлдсэн</b></span><a href="${onTrial && today && today.trial ? esc(today.trial.pay) : `/buy?plan=${prog === 'gut' ? 'bundle' : prog}`}">${onTrial ? 'Үргэлжлүүлэх →' : 'Сунгах →'}</a></div></div>
<div class="dm-page"><div class="wrap section-sm">${welcome ? '<p class="welcome">Төлбөр амжилттай! Таны эрх нээгдлээ.</p>' : ''}${memberNav('/app')}${installBar}${pushBox}${today ? todayCard(today, trainingUrl) : ''}<div class="tabs">${tabs}</div>
<div class="prog-head dm-hero"><h1>${P.name}</h1><p>${esc(P.desc)}</p></div>${progWarn(prog)}
${noDays ? `<header class="dm-dh"><h2>Цэвэрлэгээний <span>ундаа</span></h2></header>` : `${prog === 'carnivore' ? `<div class="kcal-note"><span>🔥 Энэ бол өдөрт <b>~${kcalByMenu[menu] || 1000} ккал</b>-ын суурь цэс. Таны жин, зорилгод тохируулсан хувийн калорын цэсийг <b>админтай хамт сургалтад</b> тооцож гаргана.</span>${trainingUrl ? `<a class="btn" href="${esc(trainingUrl)}" target="_blank" rel="noopener">Админтай холбогдох</a>` : ''}</div>` : ''}${menus.length > 1 ? `<nav class="dm-menus">${menus.map((m) => `<a class="dm-menu ${m === menu ? 'on' : ''}" href="/app?program=${prog}&menu=${m}&day=${day}">${menuLabel(prog, m, kcalByMenu)}</a>`).join('')}</nav>` : ''}<nav class="dm-days">${days}</nav>
<header class="dm-dh"><h2><span>${day}</span>-р өдөр${dayInfo(prog, menu, day) && dayInfo(prog, menu, day).title ? ` <small class="dm-motto">«${esc(dayInfo(prog, menu, day).title)}»</small>` : ''}</h2></header>${dayInfo(prog, menu, day) && dayInfo(prog, menu, day).quote ? `<p class="dm-quote">💗 ${esc(dayInfo(prog, menu, day).quote)}</p>` : ''}`}
<div class="dm-list">${cards}</div>${noDays ? '' : daySummary(prog, day, recipes, menu)}<p class="health-mini">Эмчийн зөвлөгөөг орлохгүй. Бие муудвал хөтөлбөрөө зогсоож эмчид хандаарай.</p>
${!noDays && recipes.length ? `<form method="post" action="/app/done" class="done-box"><input type="hidden" name="program" value="${prog}"><input type="hidden" name="menu" value="${menu}"><input type="hidden" name="day" value="${day}">
${done.includes(day) ? `<p>🎉 <b>${day}-р өдрөө дуусгасан!</b> ${done.length}/${P.days}</p><button class="linkbtn" name="undo" value="1">Буцаах</button>` : `<button class="btn big">✓ ${day}-р өдрөө дуусгалаа</button><p class="muted small">Дуусгасан өдрөө тэмдэглээд явцаа хянаарай · ${done.length}/${P.days}</p>`}</form>` : ''}</div></div>`, { user });
}

function recipe(r) {
  const P = PROGRAMS[r.program];
  return layout(r.name, `<div class="wrap narrow-wide section-sm"><a href="/app?program=${r.program}&day=${r.day}">← ${r.program === 'gut' ? 'Гэдэс цэвэрлэгээ' : `${r.day}-р өдөр`}</a>
${r.image ? `<img class="hero-img" src="${esc(r.image)}" alt="">` : ''}
<span class="meal" style="color:${P.color}">${P.name.toUpperCase()}${r.program === 'gut' ? '' : ` · ${r.day}-Р ӨДӨР · ${esc(r.meal).toUpperCase()}`}</span><h1 class="rtitle">${esc(r.name)}</h1>
<div class="row gap wrapflex">${r.minutes ? `<span class="chip light">${r.minutes} мин</span>` : ''}${r.kcal ? `<span class="chip light">${r.kcal} ккал</span>` : ''}</div>
<div class="recipe-cols"><div class="card"><h2>Орц</h2>${ingList(r.ingredients)}</div>
<div><h2>Хийх арга</h2><ol>${lines(r.steps).map((l) => `<li>${esc(l)}</li>`).join('')}</ol></div></div></div>`, { user: true });
}

// ---------- Админ ----------
function adminLogin(error) {
  return layout('Админ', `<div class="card narrow"><h1>Админ нэвтрэх</h1>${error ? `<p class="error">${esc(error)}</p>` : ''}
<form method="post" action="/admin/login" class="form"><label for="pw">Админ нууц үг</label><input id="pw" name="password" type="password" required><button class="btn">Нэвтрэх</button></form></div>`);
}

// Хэрэглэгчийн одоогийн хөтөлбөр (сунгах сонголтод урьдчилан сонгох)
const curPlan = (u) => { const n = Date.now(), k = u.keto_until > n, c = u.carnivore_until > n; return k && c ? 'bundle' : c ? 'carnivore' : 'keto'; };
function adminMembers(rows, q, stats, s, msg, pending = []) {
  const now = Date.now();
  const tr = rows.map((u) => {
    const st = (until) => until > now ? `<span class="tag ok">${date(until)} · ${daysLeft(until)} хоног</span>` : until ? `<span class="tag off">Хаагдсан</span>` : '—';
    return `<tr><td><b>${esc(u.phone)}</b><br><span class="muted small">${date(u.created_at)}</span></td><td>${st(u.keto_until)}</td><td>${st(u.carnivore_until)}</td><td>${money(u.total_paid || 0)}${(u.paid || []).length ? `<ul class="paidlist">${u.paid.map((o) => `<li>#${o.id} ${esc(PLANS[o.plan].name.split(':')[0])} ${money(o.amount)} <span class="muted small">${date(o.paid_at)}</span>${u.paid.length > 1 ? `<form method="post" action="/admin/orders/${o.id}/void" class="inline" onsubmit="return confirm('#${o.id} төлбөрийг давхардсан гэж буцаах уу? Эрхээс нь ${o.days} хоног хасагдана.')"><button class="danger">Давхар — буцаах</button></form>` : ''}</li>`).join('')}</ul>` : ''}</td>
<td><form method="post" action="/admin/users/${u.id}/extend" class="inline"><span class="muted small">Сунгах:</span><select name="plan" aria-label="Сунгах хөтөлбөр">${[['keto', 'Кето'], ['carnivore', 'Карнивор'], ['bundle', 'Багц']].map(([k, n]) => `<option value="${k}" ${k === curPlan(u) ? 'selected' : ''}>${n}</option>`).join('')}</select><input name="days" type="number" value="${s.days}" min="1" aria-label="Хоног" style="width:70px"><button>Сунгах</button></form>
<form method="post" action="/admin/users/${u.id}/revoke" class="inline" onsubmit="return confirm('Эрхийг хаах уу?')"><button>Эрх хаах</button></form>
${!(u.keto_until > now || u.carnivore_until > now) && !u.total_paid ? `<form method="post" action="/admin/users/${u.id}/delete" class="inline" onsubmit="return confirm('${esc(u.phone)} бүртгэлийг бүр мөсөн устгах уу? Буцаах боломжгүй.')"><button class="danger">Устгах</button></form>` : ''}
<form method="post" action="/admin/users/${u.id}/password" class="inline"><input name="password" type="text" minlength="6" placeholder="Шинэ нууц үг" aria-label="Шинэ нууц үг" style="width:130px"><button>Солих</button></form></td></tr>`;
  }).join('');
  return layout('Гишүүд', `<div class="wrap section-sm"><h1>Гишүүд ба төлбөр</h1>${msg ? `<p class="welcome">${esc(msg)}</p>` : ''}${installBar.replace('Утсандаа апп болгож суулгаарай</b> — жороо нэг товшилтоор нээнэ.', 'Админ хэсгийг утсандаа тусдаа апп болгоорой</b> — гишүүдийн апп-аас тусдаа нээгдэнэ.').replace(/dmInstall/g, 'admInstall').replace(/dmIos/g, 'admIos')}${pushBoxFor('/admin/push', '💰 <b>Төлбөрийн мэдэгдэл</b> — хэн нэгэн «Би төлбөрөө төлсөн» гэж дармагц утсанд тань мэдэгдэнэ.', 'admPush')}
<div class="stats"><div><span>Нийт гишүүн</span><b>${stats.users}</b></div><div><span>Идэвхтэй эрх</span><b>${stats.active}</b></div><div><span>Энэ сарын орлого</span><b>${money(stats.month)}</b></div><div><span>7 хоногт дуусах</span><b>${stats.soon}</b></div></div>
${pending.length ? `<div class="card pend"><h2>💰 Төлсөн гэж мэдэгдсэн (${pending.length})</h2><p class="muted small">Банкны апп-аасаа гүйлгээний утга (утас + #дугаар), дүнг тулгаад «Төлсөн ✓» дарна.</p>
<div class="tablebox"><table><thead><tr><th>#</th><th>Утас</th><th>Хөтөлбөр</th><th>Дүн</th><th>Огноо</th><th></th></tr></thead><tbody>${pending.map((o) => `<tr><td>#${o.id}</td><td><b>${esc(o.phone)}</b></td><td>${esc(PLANS[o.plan].name)}</td><td>${money(o.amount)}</td><td class="small">${date(o.created_at)} ${new Date(o.created_at + 8 * 3600000).toISOString().slice(11, 16)}</td>
<td><form method="post" action="/admin/orders/${o.id}/confirm" class="inline"><button class="ok">Төлсөн ✓</button></form> <form method="post" action="/admin/orders/${o.id}/cancel" class="inline" onsubmit="return confirm('Цуцлах уу?')"><button>Цуцлах</button></form></td></tr>`).join('')}</tbody></table></div></div>` : ''}
${pending.trials && pending.trials.length ? `<details class="card" open><summary>🎁 Үнэгүй туршилтын гишүүд (${pending.trials.length})</summary><p class="muted small">Бүртгүүлээд үнэгүй туршиж байгаа, эсвэл туршилт нь сүүлийн 14 хоногт дууссан, төлбөр баталгаажаагүй хүмүүс. Утсаар холбогдож урамшуулаарай.</p>
<div class="tablebox"><table><tbody>${pending.trials.map((u) => { const left = Math.ceil((u.trial_until - Date.now()) / 86400000); return `<tr><td><b><a href="tel:${esc(u.phone)}">${esc(u.phone)}</a></b><br>${smsLink(u.phone, left <= 0 ? 'trialOver' : left <= 1 ? 'trialEnd' : 'welcome')}</td><td>${esc((PLANS[u.trial_plan] || PLANS.keto).name)}</td><td>${left > 0 ? `<span class="tag ok">${left} хоног үлдсэн</span>` : '<span class="tag off">Дууссан</span>'}</td><td>${u.claimed ? '<span class="tag ok">Төлсөн гэж мэдэгдсэн</span>' : ''}</td><td class="small">${date(u.created_at)}</td></tr>`; }).join('')}</tbody></table></div></details>` : ''}
${pending.unclaimed && pending.unclaimed.length ? `<details class="card"><summary>Төлбөрийн хуудас нээсэн ч төлсөн гэж мэдэгдээгүй (${pending.unclaimed.length})</summary><p class="muted small">Ихэнхдээ бүртгүүлээд төлөөгүй хүмүүс. Дансанд мөнгө орсон байвал эндээс баталгаажуулж болно.</p>
<div class="tablebox"><table><tbody>${pending.unclaimed.map((o) => `<tr><td>#${o.id}</td><td><b><a href="tel:${esc(o.phone)}">${esc(o.phone)}</a></b><br>${smsLink(o.phone, 'unpaid')}</td><td>${esc(PLANS[o.plan].name)}</td><td>${money(o.amount)}</td><td class="small">${date(o.created_at)}</td>
<td><form method="post" action="/admin/orders/${o.id}/confirm" class="inline"><button class="ok">Төлсөн ✓</button></form> <form method="post" action="/admin/orders/${o.id}/cancel" class="inline"><button>Цуцлах</button></form></td></tr>`).join('')}</tbody></table></div></details>` : ''}
${stats.incomplete ? `<form method="post" action="/admin/users/cleanup" class="cleanup" onsubmit="return confirm('Эрхгүй, төлбөр төлөөгүй ${stats.incomplete} бүртгэлийг бүр мөсөн устгах уу? Буцаах боломжгүй.')"><span>Эрхгүй, төлбөр төлөөгүй дутуу бүртгэл: <b>${stats.incomplete}</b></span><button class="danger">Бүгдийг устгах</button></form>` : ''}
<form class="row gap" method="get" action="/admin"><input name="q" value="${esc(q)}" placeholder="Утасны дугаараар хайх" aria-label="Хайх" style="flex:1"><button class="btn">Хайх</button></form>
<details class="card add"><summary>+ Гараар гишүүн нэмэх (бэлнээр төлсөн гэх мэт)</summary><form method="post" action="/admin/users" class="form"><label for="np">Утас</label><input id="np" name="phone" required><label for="npw">Нууц үг</label><input id="npw" name="password" minlength="6" required>
<label for="npl">Хөтөлбөр</label><select id="npl" name="plan"><option value="keto">Кето</option><option value="carnivore">Карнивор</option><option value="bundle">Багц</option></select><label for="nd">Хоног</label><input id="nd" name="days" type="number" value="${s.days}"><button class="btn">Нэмэх</button></form></details>
<div class="tablebox"><table><thead><tr><th>Утас</th><th>Кето</th><th>Карнивор</th><th>Нийт төлсөн</th><th>Үйлдэл</th></tr></thead><tbody>${tr || '<tr><td colspan="5" class="muted">Гишүүн алга</td></tr>'}</tbody></table></div></div>`, { admin: true });
}

function adminRecipes(list) {
  const tr = list.map((r) => `<tr><td>${PROGRAMS[r.program].name}</td><td>${r.program === 'gut' ? '—' : `${r.menu || 1}-р цэс`}</td><td>${r.program === 'gut' ? '—' : r.day}</td><td>${esc(r.meal)}</td><td><b>${esc(r.name)}</b>${r.published ? '' : ' <span class="tag off">Ноорог</span>'}</td>
<td><a href="/admin/recipes/${r.id}">Засах</a> <form method="post" action="/admin/recipes/${r.id}/delete" class="inline" onsubmit="return confirm('Устгах уу?')"><button>Устгах</button></form></td></tr>`).join('');
  return layout('Жорууд', `<div class="wrap section-sm"><div class="row"><h1>Жорууд</h1><a class="btn" href="/admin/recipes/new">+ Жор нэмэх</a></div>
<div class="tablebox"><table><thead><tr><th>Хөтөлбөр</th><th>Цэс</th><th>Өдөр</th><th>Хоол</th><th>Нэр</th><th></th></tr></thead><tbody>${tr || '<tr><td colspan="6" class="muted">Жор алга — эхний жороо нэмээрэй</td></tr>'}</tbody></table></div></div>`, { admin: true });
}

function adminRecipeForm(r) {
  r = r || { program: 'keto', menu: 1, day: 1, meal: 'Өглөө', published: 1 };
  const sel = (name, opts, cur) => `<select id="${name}" name="${name}">${opts.map(([v, l]) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${l}</option>`).join('')}</select>`;
  return layout('Жор', `<div class="card narrow-wide"><h1>${r.id ? 'Жор засах' : 'Жор нэмэх'}</h1>
<form method="post" enctype="multipart/form-data" action="${r.id ? `/admin/recipes/${r.id}` : '/admin/recipes'}" class="form">
<div class="grid3"><div><label for="program">Хөтөлбөр</label>${sel('program', Object.entries(PROGRAMS).map(([k, p]) => [k, p.name]), r.program)}</div>
<div id="menuBox"><label for="menu">Цэс <span class="muted small">(карнивор: калорын түвшин)</span></label>${sel('menu', [1, 2, 3, 4, 5].map((m) => [m, `${m}-р цэс`]), r.menu || 1)}</div>
<div id="dayBox"><label for="day">Өдөр</label>${sel('day', Array.from({ length: 10 }, (_, i) => [i + 1, `${i + 1}-р өдөр`]), r.day)}</div>
<div><label for="meal">Хоол</label>${sel('meal', ['Өглөө', 'Өдөр', 'Орой', 'Зууш', 'Ундаа'].map((m) => [m, m]), r.meal)}</div></div>
<label for="name">Жорын нэр</label><input id="name" name="name" value="${esc(r.name)}" required>
<div class="grid3"><div><label for="minutes">Хугацаа (мин)</label><input id="minutes" name="minutes" type="number" value="${esc(r.minutes)}"></div><div><label for="kcal">Илчлэг (ккал)</label><input id="kcal" name="kcal" type="number" value="${esc(r.kcal)}"></div></div>
<label for="ingredients">Орц (мөр бүрт нэг)</label><textarea id="ingredients" name="ingredients" rows="6">${esc(r.ingredients)}</textarea>
<label for="steps">Хийх арга (мөр бүрт нэг алхам)</label><textarea id="steps" name="steps" rows="7">${esc(r.steps)}</textarea>
<label for="image">Зураг ${r.image ? '(шинээр сонговол солигдоно)' : ''}</label><input id="image" name="image" type="file" accept="image/*">
<label class="check"><input type="checkbox" name="published" ${r.published ? 'checked' : ''}> Нийтлэх (гишүүдэд харагдана)</label>
<button class="btn">Хадгалах</button></form></div>
<script>(function(){var p=document.getElementById('program'),b=document.getElementById('dayBox'),m=document.getElementById('menuBox');function f(){var g=p.value==='gut';b.style.display=g?'none':'';m.style.display=g?'none':'';}p.addEventListener('change',f);f();})();</script>`, { admin: true });
}

function adminSettings(s, msg, pushInfo) {
  const P = s.promo;
  return layout('Тохиргоо', `<div class="card narrow"><h1>Тохиргоо</h1>${msg ? `<p class="welcome">${esc(msg)}</p>` : ''}
<form method="post" action="/admin/settings" class="form" enctype="multipart/form-data">
<h2 class="h-sm">Төлбөр авах арга</h2>
<label class="check"><input type="radio" name="pay_mode" value="manual" ${s.payMode === 'manual' ? 'checked' : ''}> Банкны QR (гараар баталгаажуулна)</label>
<label class="check"><input type="radio" name="pay_mode" value="qpay" ${s.payMode === 'qpay' ? 'checked' : ''}> QPay мерчант (автомат) — Railway-д QPAY_* тохиргоо хийсний дараа</label>
${s.manualQr ? `<img src="${esc(s.manualQr)}" alt="QR" style="width:140px;border:1px solid #ddd;border-radius:8px">` : ''}
<label for="mq">Банкны QR зураг ${s.manualQr ? '(шинээр сонговол солигдоно)' : ''}</label><input id="mq" name="manual_qr" type="file" accept="image/*">
<label for="bn">Банк</label><input id="bn" name="bank_name" value="${esc(s.bank.name)}">
<label for="bh">Хүлээн авагчийн нэр</label><input id="bh" name="bank_holder" value="${esc(s.bank.holder)}">
<label for="ba">Дансны дугаар</label><input id="ba" name="bank_account" value="${esc(s.bank.account)}" inputmode="numeric">
<label for="bi">IBAN</label><input id="bi" name="bank_iban" value="${esc(s.bank.iban)}">
<label for="mn">Нэмэлт тайлбар (заавал биш)</label><input id="mn" name="manual_note" value="${esc(s.manualNote)}" placeholder="Жишээ: Хас банк · Л.Бастөгс">
<h2 class="h-sm">Үнэ</h2>
<label for="pk">Кето үнэ (₮)</label><input id="pk" name="price_keto" type="number" value="${s.regular.keto}">
<label for="pc">Карнивор үнэ (₮)</label><input id="pc" name="price_carnivore" type="number" value="${s.regular.carnivore}">
<label for="pb">Багц үнэ (₮)</label><input id="pb" name="price_bundle" type="number" value="${s.regular.bundle}">
<label for="dd">Эрхийн хугацаа</label><select id="dd" name="duration_days"><option value="30" ${s.days === 30 ? 'selected' : ''}>30 хоног</option><option value="14" ${s.days === 14 ? 'selected' : ''}>14 хоног</option></select>
<p class="muted small">Шинэ хугацаа зөвхөн үүнээс хойших төлбөрт үйлчилнэ.</p>
<h2 class="h-sm">Хямдрал ${P.active ? '<span class="tag ok">Идэвхтэй</span>' : P.on ? '<span class="tag off">Хугацаа дууссан</span>' : ''}</h2>
<label class="check"><input type="checkbox" name="promo_on" ${P.on ? 'checked' : ''}> Хямдрал асаах</label>
<label for="pl">Хямдралын нэр (нүүр хуудсанд гарна)</label><input id="pl" name="promo_label" value="${esc(P.label)}" placeholder="Онцгой хямдрал">
<div class="grid3"><div><label for="ppk">Кето хямдралтай үнэ</label><input id="ppk" name="promo_keto" type="number" value="${esc(P.keto)}"></div>
<div><label for="ppc">Карнивор хямдралтай үнэ</label><input id="ppc" name="promo_carnivore" type="number" value="${esc(P.carnivore)}"></div>
<div><label for="ppb">Багц хямдралтай үнэ</label><input id="ppb" name="promo_bundle" type="number" value="${esc(P.bundle)}"></div></div>
<label for="pu">Хямдрал дуусах өдөр (энэ өдрийн 23:59 хүртэл)</label><input id="pu" name="promo_until" type="date" value="${esc(P.untilText)}">
<p class="muted small">Хоосон үлдээсэн үнэ хямдрахгүй. Дуусах өдөр хоосон бол унтраах хүртэл үргэлжилнэ.</p>
<h2 class="h-sm">Админтай хамт сургалт</h2>
<label for="tu">Facebook групп / Messenger холбоос</label><input id="tu" name="training_url" type="url" value="${esc(s.trainingUrl)}" placeholder="https://m.me/...">
<h2 class="h-sm">Найзаа урих</h2>
<label for="rd">Найзаа урих: уригдсан найзад нэмэх хоног (0 = унтраах)</label><input id="rd" name="ref_days" type="number" min="0" value="${s.refDays}">
<label for="rc">Найзаа урих: урьсан хүнд өгөх урамшуулал, ₮ (дараагийн төлбөрөөс хасагдана, үнийн 50% хүртэл; 0 бол урьсан хүнд мөн хоног нэмнэ)</label><input id="rc" name="ref_cash" type="number" min="0" step="100" value="${s.refCash}">
<label for="td">Шинэ бүртгэлд өгөх үнэгүй туршилтын хоног (0 = унтраах)</label><input id="td" name="trial_days" type="number" min="0" max="14" value="${s.trialDays}">
<h2 class="h-sm">Өдөр тутмын сануулга</h2>
<label class="check"><input type="checkbox" name="push_on" ${s.pushOn ? 'checked' : ''}> Автомат сануулга илгээх (07:30, 08:00, 12:00, 16:00)</label>
<button class="btn">Хадгалах</button></form></div>
<div class="card narrow"><h2>Бүх гишүүнд мэдэгдэл илгээх</h2><p class="muted small">Сануулга асаасан идэвхтэй гишүүд: <b>${pushInfo ? pushInfo.subs : 0}</b></p>
<form method="post" action="/admin/push" class="form"><label for="pt">Гарчиг</label><input id="pt" name="title" required maxlength="60" placeholder="Шинэ жор нэмэгдлээ!">
<label for="pbd">Текст</label><textarea id="pbd" name="body" rows="3" required maxlength="200"></textarea><button class="btn">Илгээх</button></form></div>`, { admin: true });
}

// ---------- Өсөлтийн боломжууд ----------
const storyCards = (stories) => stories.map((x) => `<figure class="story">${x.image ? `<img src="${esc(x.image)}" alt="${esc(x.name)}">` : ''}
<figcaption>${x.result ? `<b class="story-res">${esc(x.result)}</b>` : ''}<p>${esc(x.text)}</p><span>— ${esc(x.name)}</span></figcaption></figure>`).join('');

function promoBar(s) {
  if (!s.promo.active) return '';
  return `<div class="promo"><div class="wrap row"><span>🔥 <b>${esc(s.promo.label || 'Хямдрал')}</b> — Багц <b>${money(s.prices.bundle)}</b> <s>${money(s.regular.bundle)}</s></span>
${s.promo.until ? `<span class="promo-cd" data-until="${s.promo.until}">Дуусахад: <b>…</b></span>
<script>(function(){var e=document.querySelector('.promo-cd'),u=+e.dataset.until,b=e.querySelector('b');function t(){var d=u-Date.now();if(d<0){b.textContent='дууслаа';return}var D=Math.floor(d/864e5),H=Math.floor(d%864e5/36e5),M=Math.floor(d%36e5/6e4),S=Math.floor(d%6e4/1e3);b.textContent=(D?D+' өдөр ':'')+String(H).padStart(2,'0')+':'+String(M).padStart(2,'0')+':'+String(S).padStart(2,'0');setTimeout(t,1000)}t()})();</script>` : ''}</div></div>`;
}

// Нээлттэй: 1-р өдрийн цэс
function tryPage(prog, recipes, s) {
  const P = PROGRAMS[prog];
  const tabs = ['keto', 'carnivore'].map((k) => `<a class="tab ${k === prog ? 'on' : ''}" href="/try?program=${k}">${PROGRAMS[k].name}</a>`).join('');
  const cards = recipes.length ? recipes.map((r) => mealCard(r, P, null, true)).join('') : '<p class="muted">Энэ хөтөлбөрийн жор удахгүй нэмэгдэнэ.</p>';
  return layout('1-р өдөр үнэгүй', `${promoBar(s)}<div class="dm-page"><div class="wrap section-sm"><div class="tabs">${tabs}</div>
<div class="prog-head dm-hero"><span class="eyebrow-w">ҮНЭГҮЙ ТУРШИЛТ</span><h1>${P.name} · 1-р өдөр</h1><p>Хөтөлбөрийн эхний өдрийн цэсийг бүтнээр нь үзээрэй. Үлдсэн ${P.days - 1} өдөр эрх авсны дараа нээгдэнэ.</p></div>${progWarn(prog)}
<header class="dm-dh"><h2><span>1</span>-р өдөр${dayInfo(prog, 1, 1) && dayInfo(prog, 1, 1).title ? ` <small class="dm-motto">«${esc(dayInfo(prog, 1, 1).title)}»</small>` : ''}</h2></header><div class="dm-list">${cards}</div>${daySummary(prog, 1, recipes, 1)}
<div class="locked-days">${Array.from({ length: P.days - 1 }, (_, i) => `<span>🔒 ${i + 2}-р өдөр</span>`).join('')}</div>
<div class="cta-box"><h2>Үлдсэн ${P.days - 1} өдрийн цэсийг нээх</h2><p>${s.days} хоногийн эрх · гэдэс цэвэрлэгээний жор бонусаар</p>
<a class="btn big" href="/buy?plan=${prog}">${P.name} авах — ${money(s.prices[prog])}</a> <a class="btn big ghost-pk" href="/buy?plan=bundle">Багц — ${money(s.prices.bundle)}</a></div></div></div>`);
}

// Тест: кето эсвэл карнивор?
const QUIZ = [
  { q: 'Та ногоо, салатанд дуртай юу?', a: [['Тийм, өдөр бүр идэж болно', 'k'], ['Тийм ч дургүй', 'c']] },
  { q: 'Хоолны олон янз байдал танд хэр чухал вэ?', a: [['Маш чухал — өөр өөр амт хэрэгтэй', 'k'], ['Мах, өндөг л байхад болно', 'c']] },
  { q: 'Аль дүрэм танд амар санагдах вэ?', a: [['Нүүрс усаа хасаад бусдыг тааруулах', 'k'], ['Зөвхөн амьтны гаралтай хүнс — энгийн, тодорхой', 'c']] },
  { q: 'Бяслаг, майонез, самар идэх үү?', a: [['Тийм, дуртай', 'k'], ['Заавал биш', 'c']] },
  { q: 'Таны гол зорилго?', a: [['Жингээ тогтвортой хасах', 'k'], ['Хурдан үр дүн, хоолны дуршлаа дарах', 'c']] },
];
function quiz(s) {
  const qs = QUIZ.map((x, i) => `<fieldset class="qz" data-i="${i}"><legend><span>${i + 1}/${QUIZ.length}</span>${esc(x.q)}</legend>${x.a.map(([t, v]) => `<label><input type="radio" name="q${i}" value="${v}"> ${esc(t)}</label>`).join('')}</fieldset>`).join('');
  const res = (k, title, text) => `<div class="qz-res" id="res-${k}" hidden><span class="eyebrow-pk">ТАНЫ ХАРИУ</span><h2>${title}</h2><p>${text}</p>
<div class="row gap wrapflex"><a class="btn big" href="/buy?plan=${k}">${k === 'bundle' ? 'Багц' : PROGRAMS[k].name} авах — ${money(s.prices[k])}</a><a class="btn big ghost-pk" href="/try?program=${k === 'bundle' ? 'keto' : k}">1-р өдрийг үнэгүй үзэх</a></div>
<button type="button" class="linkbtn share">Найздаа хуваалцах ↗</button></div>`;
  return layout('Танд аль нь тохирох вэ?', `${promoBar(s)}<div class="dm-page"><div class="wrap narrow-wide section-sm">
<div class="prog-head dm-hero"><span class="eyebrow-w">5 АСУУЛТ · 1 МИНУТ</span><h1>Танд кето тохирох уу, карнивор уу?</h1><p>Асуултад хариулаад өөрт тохирох хөтөлбөрөө олоорой.</p></div>
<form id="qzf" class="qzf">${qs}<button class="btn big" type="submit">Хариугаа харах</button><p class="error" id="qzErr" hidden>Бүх асуултад хариулна уу.</p></form>
${res('keto', 'Кето танд тохирно 🥑', 'Та олон төрлийн хоолонд дуртай, ногоо, сүүн бүтээгдэхүүн иддэг тул нүүрс усаа багасгаж, эрүүл өөх тос нэмэх кето хөтөлбөр таны амьдралын хэв маягт хамгийн амархан шингэнэ.')}
${res('carnivore', 'Карнивор танд тохирно 🥩', 'Та энгийн, тодорхой дүрэмд дуртай, мах өндөг л байхад хангалттай гэж үздэг. Карнивор хөтөлбөр хоолны сонголтыг хамгийн энгийн болгож, хурдан үр дүнд хүрэхэд тусална.')}
${res('bundle', 'Хоёулаа танд тохирно ✨', 'Таны хариулт кето, карнивор хоёрын дунд байна. Багцаар авбал хоёр хөтөлбөрийг хоёуланг нь туршаад өөрт тохирохыг нь сонгох боломжтой — тусад нь авахаас хямд.')}
</div></div>
<script>(function(){var f=document.getElementById('qzf');f.onsubmit=function(e){e.preventDefault();var k=0,c=0;for(var i=0;i<${QUIZ.length};i++){var x=f.querySelector('input[name=q'+i+']:checked');if(!x){document.getElementById('qzErr').hidden=false;return}x.value==='k'?k++:c++}
var r=k>=4?'keto':c>=4?'carnivore':k-c>=1?'keto':c-k>=1?'carnivore':'bundle';if(k===3||c===3)r=k>c?'keto':'carnivore';f.hidden=true;var el=document.getElementById('res-'+r);el.hidden=false;el.scrollIntoView({behavior:'smooth'})};
document.querySelectorAll('.share').forEach(function(b){b.onclick=function(){var u=location.origin+'/quiz',t='Надад кето/карнивор аль нь тохирохыг 1 минутад олсон. Чи ч гэсэн шалгаад үз!';if(navigator.share)navigator.share({title:'10 хоногийн тест',text:t,url:u}).catch(function(){});else{navigator.clipboard&&navigator.clipboard.writeText(t+' '+u);b.textContent='Холбоос хуулагдлаа ✓'}}})})();</script>`);
}

// Гишүүний доод цэс
function memberNav(active) {
  const items = [['/app', 'Жорын сан'], ['/app/progress', 'Миний явц'], ['/app/advice', 'Зөвлөгөө'], ['/app/cycle', 'Мөчлөг'], ['/app/shopping', 'Худалдан авах'], ['/app/invite', 'Найзаа урих']];
  return `<nav class="mnav">${items.map(([h, t]) => `<a href="${h}" class="${h === active ? 'on' : ''}">${t}</a>`).join('')}</nav>`;
}

// Сануулга асаах товч
const pushBoxFor = (base, label, id) => `<div class="pushbox" id="${id}" hidden><span>${label}</span><button type="button" id="${id}Btn">Асаах</button><p class="muted small" id="${id}Msg" hidden></p></div>
<script>(function(){var box=document.getElementById('${id}');if(!box||!('serviceWorker' in navigator)||!('PushManager' in window)){var ios=/iphone|ipad|ipod/i.test(navigator.userAgent);if(box&&ios&&!navigator.standalone){box.hidden=false;document.getElementById('${id}Btn').hidden=true;var m=document.getElementById('${id}Msg');m.hidden=false;m.textContent='iPhone дээр сануулга авахын тулд эхлээд сайтыг апп болгож суулгана (Share ⬆︎ → Add to Home Screen), дараа нь апп-аас асаана.'}return}
var btn=document.getElementById('${id}Btn'),msg=document.getElementById('${id}Msg');function b64(s){s=s.replace(/-/g,'+').replace(/_/g,'/');var p='='.repeat((4-s.length%4)%4),r=atob(s+p),a=new Uint8Array(r.length);for(var i=0;i<r.length;i++)a[i]=r.charCodeAt(i);return a}
function show(on){box.hidden=false;btn.textContent=on?'Унтраах':'Асаах';btn.dataset.on=on?'1':''}
navigator.serviceWorker.ready.then(function(reg){return reg.pushManager.getSubscription().then(function(s){show(!!s);
btn.onclick=function(){btn.disabled=true;if(btn.dataset.on){reg.pushManager.getSubscription().then(function(s){if(!s)return;return fetch('${base}/unsubscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({endpoint:s.endpoint})}).then(function(){return s.unsubscribe()})}).then(function(){show(false);btn.disabled=false})}
else{Notification.requestPermission().then(function(p){if(p!=='granted'){msg.hidden=false;msg.textContent='Мэдэгдэл зөвшөөрөгдөөгүй байна. Утасныхаа тохиргооноос энэ сайт/апп-д мэдэгдэл зөвшөөрнө үү.';btn.disabled=false;return}
return fetch('${base}/key').then(function(r){return r.text()}).then(function(k){return reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64(k)})}).then(function(s){return fetch('${base}/subscribe',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(s)})}).then(function(){show(true);msg.hidden=false;msg.textContent='Сануулга асаалаа ✓';btn.disabled=false})}).catch(function(){msg.hidden=false;msg.textContent='Асаахад алдаа гарлаа. Дахин оролдоно уу.';btn.disabled=false})}}})})})();</script>`;
const pushBox = pushBoxFor('/push', '🔔 <b>Өдөр тутмын сануулга</b> — ус уух, хоолны цагийг утсандаа мэдэгдлээр авна.', 'pushBox');

function progressPage(user, rows, weights, s, measures = [], streak = null) {
  const progs = rows.map((x) => `<div class="pg-card"><b>${esc(x.label)}</b><div class="pg-bar"><i style="width:${Math.round((x.done * 100) / PROGRAMS[x.program].days)}%"></i></div><span>${x.done}/${PROGRAMS[x.program].days} өдөр дууссан</span>${x.done >= PROGRAMS[x.program].days ? `<a class="btn cert-btn" href="/app/certificate?program=${x.program}&menu=${x.menu}">🎓 Гэрчилгээ авах</a>` : ''}
<div class="pg-days">${Array.from({ length: PROGRAMS[x.program].days }, (_, i) => `<a href="/app?program=${x.program}&menu=${x.menu}&day=${i + 1}" class="${x.days.includes(i + 1) ? 'ok' : ''}">${x.days.includes(i + 1) ? '✓' : i + 1}</a>`).join('')}</div></div>`).join('') || '<p class="muted">Өдрөө дуусгаад «✓ Өдрөө дуусгалаа» товчийг дарахад энд харагдана.</p>';
  let chart = '<p class="muted">Жингээ бичээд явцаа графикаар хараарай.</p>';
  if (weights.length) {
    const W = 600, H = 200, pad = 30, kg = weights.map((w) => w.kg);
    const min = Math.min(...kg) - 1, max = Math.max(...kg) + 1;
    const x = (i) => weights.length === 1 ? W / 2 : pad + (i * (W - 2 * pad)) / (weights.length - 1);
    const y = (k) => H - pad - ((k - min) / (max - min)) * (H - 2 * pad);
    const pts = weights.map((w, i) => `${x(i).toFixed(1)},${y(w.kg).toFixed(1)}`).join(' ');
    const diff = kg[kg.length - 1] - kg[0];
    chart = `<div class="wt-sum"><div><span>Эхэнд</span><b>${kg[0]} кг</b></div><div><span>Одоо</span><b>${kg[kg.length - 1]} кг</b></div><div><span>Өөрчлөлт</span><b class="${diff <= 0 ? 'good' : ''}">${diff > 0 ? '+' : ''}${Math.round(diff * 10) / 10} кг</b></div></div>
<svg viewBox="0 0 ${W} ${H}" class="wt-chart" role="img" aria-label="Жингийн график"><polyline points="${pts}" fill="none" stroke="#e0407b" stroke-width="3" stroke-linejoin="round"/>
${weights.map((w, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(w.kg).toFixed(1)}" r="5" fill="#fff" stroke="#e0407b" stroke-width="3"><title>${date(w.at)}: ${w.kg} кг</title></circle><text x="${x(i).toFixed(1)}" y="${(y(w.kg) - 12).toFixed(1)}" text-anchor="middle" font-size="12" fill="#7a6f80">${w.kg}</text>`).join('')}</svg>
<ul class="wt-list">${weights.slice().reverse().slice(0, 7).map((w) => `<li><span>${date(w.at)}</span><b>${w.kg} кг</b></li>`).join('')}</ul>`;
  }
  return layout('Миний явц', `<div class="dm-page"><div class="wrap narrow-wide section-sm">${memberNav('/app/progress')}${pushBox}
${streak ? `<div class="today td-mini"><span class="td-streak">${streakBadge(streak.n)} <b>${streak.n}</b> хоног дараалан</span><span class="muted small">Нийт ${streak.total} өдөр тэмдэглэсэн</span></div>` : ''}<header class="dm-dh"><h2>Миний <span>явц</span></h2></header><div class="pg-grid">${progs}</div>
<header class="dm-dh"><h2>Жин</h2></header><form method="post" action="/app/weight" class="wt-form"><input name="kg" type="number" step="0.1" min="20" max="300" placeholder="Өнөөдрийн жин (кг)" required inputmode="decimal"><button class="btn">Хадгалах</button></form>${chart}
<header class="dm-dh" id="measure"><h2>Биеийн <span>хэмжээ</span></h2></header>
<form method="post" action="/app/measure" class="ms-form"><label>Бэлхүүс<input name="waist" type="number" step="0.1" min="20" max="250" inputmode="decimal" placeholder="см"></label><label>Ташаа<input name="hip" type="number" step="0.1" min="20" max="250" inputmode="decimal" placeholder="см"></label><label>Гуя<input name="thigh" type="number" step="0.1" min="20" max="250" inputmode="decimal" placeholder="см"></label><button class="btn">Хадгалах</button></form>
${measureSummary(measures)}
${adminAsk(s.trainingUrl)}</div></div>`, { user });
}

function measureSummary(ms) {
  if (!ms.length) return '<p class="muted">Бэлхүүс, ташаа, гуяныхаа тойргийг 3–4 хоног тутам хэмжээд бичээрэй. Жин удаан буурсан ч сантиметр буурч байдаг.</p>';
  const F = [['waist', 'Бэлхүүс'], ['hip', 'Ташаа'], ['thigh', 'Гуя']];
  const first = (k) => ms.find((m) => m[k] != null), last = (k) => ms.slice().reverse().find((m) => m[k] != null);
  const cards = F.filter(([k]) => first(k)).map(([k, n]) => { const a = first(k)[k], b = last(k)[k], d = Math.round((b - a) * 10) / 10;
    return `<div><span>${n}</span><b>${b} см</b><small class="${d <= 0 ? 'good' : ''}">${d > 0 ? '+' : ''}${d} см</small></div>`; }).join('');
  const rows = ms.slice().reverse().slice(0, 7).map((m) => `<li><span>${date(m.at)}</span><b>${F.map(([k, n]) => (m[k] != null ? `${n.slice(0, 1)} ${m[k]}` : '')).filter(Boolean).join(' · ')}</b></li>`).join('');
  return `<div class="wt-sum ms-sum">${cards}</div><ul class="wt-list">${rows}</ul>`;
}

function shoppingPage(user, prog, menu, menus, items, progs, kcalByMenu = {}) {
  const P = PROGRAMS[prog];
  const tabs = progs.map((k) => `<a class="tab ${k === prog ? 'on' : ''}" href="/app/shopping?program=${k}">${PROGRAMS[k].name}</a>`).join('');
  const mtabs = menus.length > 1 ? `<nav class="dm-menus">${menus.map((m) => `<a class="dm-menu ${m === menu ? 'on' : ''}" href="/app/shopping?program=${prog}&menu=${m}">${menuLabel(prog, m, kcalByMenu)}</a>`).join('')}</nav>` : '';
  const list = items.map((it, i) => `<li><label><input type="checkbox" data-k="${esc(prog + menu + it.name)}"><span class="sh-n">${esc(it.name)}</span><span class="sh-a">${esc(it.amount)}</span></label></li>`).join('');
  const data = JSON.stringify({ t: `${P.name} ${menuLabel(prog, menu, kcalByMenu)} — ${P.days} хоногийн худалдан авах жагсаалт`, i: items.map((it) => `${it.name} — ${it.amount}`) }).replace(/</g, '\\u003c');
  return layout('Худалдан авах жагсаалт', `<div class="dm-page"><div class="wrap narrow-wide section-sm">${memberNav('/app/shopping')}<div class="tabs">${tabs}</div>${mtabs}
<header class="dm-dh"><h2>Худалдан авах <span>жагсаалт</span></h2></header><p class="muted">${P.name} · ${menuLabel(prog, menu, kcalByMenu)} цэсийн ${P.days} өдрийн бүх орцыг нэгтгэсэн. Авсан зүйлээ чагтлаарай.</p>
${items.length ? `<ul class="shop">${list}</ul><div class="row gap wrapflex"><button class="btn" id="shShare" type="button">Хуваалцах / хуулах</button><button class="btn ghost-pk" type="button" onclick="window.print()">Хэвлэх</button></div>` : '<p class="muted">Энэ цэсэд жор алга.</p>'}</div></div>
<script>(function(){document.querySelectorAll('.shop input').forEach(function(c){try{c.checked=localStorage.getItem('sh:'+c.dataset.k)==='1'}catch(e){}c.onchange=function(){try{localStorage.setItem('sh:'+c.dataset.k,c.checked?'1':'0')}catch(e){}}});
var b=document.getElementById('shShare'),D=${data};if(b)b.onclick=function(){var t=D.t+String.fromCharCode(10)+D.i.map(function(x){return '• '+x}).join(String.fromCharCode(10));if(navigator.share)navigator.share({text:t}).catch(function(){});else if(navigator.clipboard){navigator.clipboard.writeText(t);b.textContent='Хуулагдлаа ✓'}}})();</script>`, { user });
}

function invitePage(user, link, count, s) {
  const cash = s.refCash, days = s.refDays;
  const head = cash ? `Найзаа урь — ${money(cash)} урамшуулал ав 🎁` : `Найзаа урь — хоёулаа ${days} хоног бэлэглэ 🎁`;
  const sub = cash ? `Доорх холбоосоор бүртгүүлсэн найз тань эрх авах бүрт танд <b>${money(cash)}</b> урамшуулал хуримтлагдаж, дараагийн төлбөрөөс тань автоматаар хасагдана (үнийн 50% хүртэл).${days ? ` Найзад тань ${days} хоногийн нэмэлт эрх бэлэг.` : ''}` : `Доорх холбоосоор найз тань эрх авбал танд болон найзад тань ${days} хоногийн нэмэлт эрх автоматаар нэмэгдэнэ.`;
  return layout('Найзаа урих', `<div class="dm-page"><div class="wrap narrow-wide section-sm">${memberNav('/app/invite')}
<div class="prog-head dm-hero"><span class="eyebrow-w">НАЙЗАА УРИХ</span><h1>${head}</h1><p>${sub}</p></div>
<div class="card inv"><label for="refl">Таны урилгын холбоос</label><div class="row gap"><input id="refl" value="${esc(link)}" readonly><button class="btn" type="button" id="refCopy">Хуулах</button></div>
<button class="btn big" type="button" id="refShare">Найздаа илгээх ↗</button>
<p class="muted">Таны урьж нэгдсэн найз: <b>${count}</b></p>${cash ? `<p class="trial-note">💰 Таны урамшуулал: <b>${money(user.ref_credit || 0)}</b>${user.ref_credit ? ' — дараагийн төлбөрөөс хасагдана' : ''}</p>` : ''}</div></div></div>
<script>(function(){var l=document.getElementById('refl').value,t='Би 10 хоногийн кето/карнивор хөтөлбөрт хамрагдаж байна.${days ? ` Энэ холбоосоор нэгдвэл чамд ${days} хоног бэлэг!` : ' Чи ч бас нэгдээрэй!'}';
document.getElementById('refCopy').onclick=function(){navigator.clipboard&&navigator.clipboard.writeText(l);this.textContent='Хуулагдлаа ✓'};
document.getElementById('refShare').onclick=function(){if(navigator.share)navigator.share({title:'Өөрийгөө Өөрчлөх 10 хоног',text:t,url:l}).catch(function(){});else{navigator.clipboard&&navigator.clipboard.writeText(t+' '+l);this.textContent='Холбоос хуулагдлаа ✓'}}})();</script>`, { user });
}

function adminDays(prog, menu, rows, msg) {
  const P = PROGRAMS[prog];
  const by = {}; for (const r of rows) by[r.day] = r;
  const tabs = ['keto', 'carnivore'].map((k) => `<a class="tab ${k === prog ? 'on' : ''}" href="/admin/days?program=${k}&menu=${menu}">${PROGRAMS[k].name}</a>`).join('');
  const mt = [1, 2, 3, 4, 5].map((m) => `<a class="dm-menu ${m === menu ? 'on' : ''}" href="/admin/days?program=${prog}&menu=${m}">${m}-р цэс</a>`).join('');
  const f = Array.from({ length: P.days }, (_, i) => i + 1).map((d) => { const r = by[d] || {}; return `<fieldset class="dayrow"><legend>${d}-р өдөр</legend>
<label>Уриа<input name="title_${d}" value="${esc(r.title)}" maxlength="120"></label>
<label>Урам өгөх үг<textarea name="quote_${d}" rows="2" maxlength="600">${esc(r.quote)}</textarea></label>
<div class="grid3"><label>Өөх тос (гр)<input name="fat_${d}" type="number" step="0.1" value="${r.fat ?? ''}"></label><label>Уураг (гр)<input name="protein_${d}" type="number" step="0.1" value="${r.protein ?? ''}"></label><label>Нүүрс ус (гр)<input name="carb_${d}" type="number" step="0.1" value="${r.carb ?? ''}"></label></div></fieldset>`; }).join('');
  return layout('Өдрийн мэдээлэл', `<div class="wrap narrow-wide section-sm"><h1>Өдрийн мэдээлэл</h1>${msg ? `<p class="welcome">${esc(msg)}</p>` : ''}
<p class="muted">Өдөр бүрийн уриа, урам өгөх үг, шим тэжээлийг энд оруулна. Хоосон үлдээсэн зүйл гишүүдэд харагдахгүй. Нийт илчлэгийг жоруудын ккал-аас автоматаар тооцно.</p>
<div class="tabs">${tabs}</div><nav class="dm-menus">${mt}</nav>
<form method="post" action="/admin/days?program=${prog}&menu=${menu}" class="form">${f}<button class="btn">Хадгалах</button></form></div>`, { admin: true });
}

function adminStories(list, msg) {
  const rows = list.map((x) => `<tr><td>${x.image ? `<img src="${esc(x.image)}" alt="" style="width:56px;height:56px;object-fit:cover;border-radius:8px">` : '—'}</td><td><b>${esc(x.name)}</b><br><span class="muted small">${esc(x.result)}</span></td><td>${esc(x.text).slice(0, 120)}</td><td>${x.published ? '<span class="tag ok">Нийтэлсэн</span>' : '<span class="tag off">Нуусан</span>'}</td>
<td><form method="post" action="/admin/stories/${x.id}/toggle" class="inline"><button>${x.published ? 'Нуух' : 'Нийтлэх'}</button></form> <form method="post" action="/admin/stories/${x.id}/delete" class="inline" onsubmit="return confirm('Устгах уу?')"><button>Устгах</button></form></td></tr>`).join('');
  return layout('Түүхүүд', `<div class="wrap section-sm"><h1>Гишүүдийн үр дүн</h1>${msg ? `<p class="welcome">${esc(msg)}</p>` : ''}<p class="muted">Нийтэлсэн түүхүүд нүүр хуудсанд харагдана. Зөвхөн гишүүний зөвшөөрлөөр бодит зураг, сэтгэгдэл оруулна уу.</p>
<details class="card add" open><summary>+ Түүх нэмэх</summary><form method="post" action="/admin/stories" enctype="multipart/form-data" class="form">
<label for="sn">Нэр (жишээ: Сараа, 34)</label><input id="sn" name="name" required maxlength="60">
<label for="sr">Үр дүн (жишээ: 10 хоногт −4.2 кг)</label><input id="sr" name="result" maxlength="60">
<label for="st">Сэтгэгдэл</label><textarea id="st" name="text" rows="4" maxlength="600" required></textarea>
<label for="si">Зураг (өмнө/дараа)</label><input id="si" name="image" type="file" accept="image/*"><button class="btn">Нэмэх</button></form></details>
<div class="tablebox"><table><thead><tr><th>Зураг</th><th>Нэр</th><th>Сэтгэгдэл</th><th>Төлөв</th><th></th></tr></thead><tbody>${rows || '<tr><td colspan="5" class="muted">Түүх алга</td></tr>'}</tbody></table></div></div>`, { admin: true });
}


// Админаас гишүүнд SMS: утасны мессеж апп бэлэн тексттэй нээгдэнэ (iPhone, Android аль алинд ажиллана)
const SIGN = ' — Admin L.Bastugs';
const SMS_TEXT = {
  welcome: 'Сайн байна уу 💜 Өөрийгөө Өөрчлөх 10 хоногт тавтай морил! Таны үнэгүй эрх нээгдсэн. 10honog.com-оо утасныхаа нүүрэнд суулгаад өнөөдрөөс 1-р өдрийн цэсээ эхлээрэй. Асуулт байвал энэ дугаар руу бичээрэй.',
  trialEnd: 'Сайн байна уу 💜 Таны үнэгүй туршилт удахгүй дуусна. Урамшууллын үнэ тань хадгалагдсан — 10honog.com → «Төлбөр төлөх» дарж үргэлжлүүлээрэй. Асуух зүйл байвал бичээрэй!',
  trialOver: 'Сайн байна уу 💜 Таны үнэгүй туршилт дууссан. Хөтөлбөрөө үргэлжлүүлэх бол 10honog.com → «Төлбөр төлөх». Таны явц, тэмдэглэл бүгд хадгалагдсан 💚',
  idle: 'Сайн байна уу 💜 Хэдэн өдөр апп-даа ороогүй байна. Өнөөдрийн цэсээ нээгээд нэг өдрөө тэмдэглээрэй — жижиг алхам ч чухал 🌱 Тусламж хэрэгтэй бол бичээрэй.',
  checkin: 'Сайн байна уу 💜 Хөтөлбөр тань хэр явж байна? Жингээ «Явц» хэсэгт бичээд өөрчлөлтөө хараарай. Асуух зүйл байвал бичээрэй!',
  unpaid: 'Сайн байна уу 💜 Таны захиалга төлбөр хүлээж байна. Шилжүүлэхэд асуудал гарсан бол хэлээрэй, тусалъя. 10honog.com',
};
const smsLink = (phone, kind) => `<a class="sms-btn" href="sms:${esc(phone)}?&body=${encodeURIComponent(SMS_TEXT[kind] + SIGN)}">💬 SMS</a>`;

function adminActivity(rows, st, all, msg) {
  const ago = (r) => (r.idle === null ? 'Огт ороогүй' : r.idle === 0 ? 'Өнөөдөр' : r.idle === 1 ? 'Өчигдөр' : `${r.idle} хоногийн өмнө`);
  const dot = (r) => (r.idle === null ? '⚪' : r.idle <= 1 ? '🟢' : r.idle <= 3 ? '🟡' : '🔴');
  const diff = (a, b, unit) => (a && b ? (b < a ? `<b class="act-good">−${(Math.round((a - b) * 10) / 10)} ${unit}</b>` : b > a ? `+${(Math.round((b - a) * 10) / 10)} ${unit}` : `0 ${unit}`) : '—');
  const card = (r) => `<div class="act-row${r.active ? '' : ' act-off'}">
<div class="act-top"><span class="act-dot">${dot(r)}</span><div class="act-who"><a href="tel:${esc(r.phone)}"><b>${esc(r.phone)}</b></a> ${smsLink(r.phone, r.trialLeft !== null && r.trialLeft <= 1 ? 'trialEnd' : r.idle === null ? (Date.now() - r.joined < 2 * 86400000 ? 'welcome' : 'idle') : r.idle >= 2 ? 'idle' : 'checkin')}${r.name ? ` <span class="muted small">${esc(r.name)}</span>` : ''}<div class="muted small">${esc(r.plan)} · бүртгүүлсэн ${date(r.joined)}</div></div><span class="act-ago">${ago(r)}</span></div>
<div class="act-grid">
<div><small>Дуусгасан өдөр</small><b>${r.days}</b></div>
<div><small>Цуваа</small><b>${r.streak ? '🔥 ' + r.streak : '—'}</b></div>
<div><small>Жин</small><b>${r.kg1 ? r.kg1 + ' кг' : '—'}</b><small>${diff(r.kg0, r.kg1, 'кг')}</small></div>
<div><small>Бүсэлхий</small><b>${r.w1 ? r.w1 + ' см' : '—'}</b><small>${diff(r.w0, r.w1, 'см')}</small></div>
<div><small>Өнөөдөр ус</small><b>💧 ${r.water}</b></div>
</div>
<div class="act-push">${r.push ? '🔔 Мэдэгдэл асаалттай' : '🔕 Мэдэгдэл асаагаагүй — утсаар залгана'}${r.nudged ? ` · сүүлд сануулсан ${date(r.nudged)}` : ''}${r.push && r.active && (r.idle === null || r.idle >= 2) ? `<form method="post" action="/admin/activity/nudge/${r.id}${all ? '?all=1' : ''}"><button class="linkbtn">🔔 Одоо сануулах</button></form>` : ''}</div></div>`;
  const groups = [
    ['🔴 Анхаарал хэрэгтэй — 4+ хоног ороогүй, эсвэл огт ороогүй', rows.filter((r) => r.idle === null || r.idle > 3)],
    ['🟡 2–3 хоног ороогүй', rows.filter((r) => r.idle !== null && r.idle >= 2 && r.idle <= 3)],
    ['🟢 Идэвхтэй — өнөөдөр эсвэл өчигдөр орсон', rows.filter((r) => r.idle !== null && r.idle <= 1)],
  ];
  return layout('Идэвх', `<div class="card"><h1>Гишүүдийн идэвх</h1>
${msg ? `<p class="trial-note">${esc(msg)}</p>` : ''}<p class="muted">Хэн хөтөлбөрөө барьж байгааг эндээс харна: өдөр дуусгасан, «Өнөөдөр» картаа тэмдэглэсэн, жин/хэмжээ/ус бичсэн бүхэн идэвх гэж тооцогдоно. Утасны дугаар дээр дарж шууд залгана.</p>
<p class="muted small">🔔 Автомат сануулга: орой бүр 19:00-д 2+ хоног ороогүй, эсвэл бүртгүүлээд эхлээгүй гишүүдэд (нэг хүнд 2 хоногт нэг удаа) очно. Зөвхөн апп дээрээ мэдэгдэл асаасан хүмүүст очдог.</p>
<div class="act-stats">
<div><b>${st.total}</b><small>${all ? 'Сүүлийн 30 хоногийн' : 'Эрхтэй'} гишүүн</small></div>
<div><b>${st.today}</b><small>Өнөөдөр орсон</small></div>
<div><b>${st.week}</b><small>7 хоногт орсон</small></div>
<div><b>${st.idle}</b><small>4+ хоног ороогүй</small></div>
<div><b>${st.lost} кг</b><small>Нийт хассан жин (${st.withKg} хүн)</small></div>
</div>
<p class="small"><a href="/admin/activity${all ? '' : '?all=1'}">${all ? '← Зөвхөн эрхтэй гишүүд' : 'Эрх нь сүүлийн 30 хоногт дууссан хүмүүсийг ч харуулах →'}</a></p></div>
${groups.map(([t, list]) => `<details class="card" ${list.length ? 'open' : ''}><summary>${t} (${list.length})</summary>${list.length ? list.map(card).join('') : '<p class="muted small">Одоогоор хүн алга.</p>'}</details>`).join('')}
<p class="muted small center">Жин, хэмжээг гишүүн өөрөө апп-д бичсэн үед л харагдана. Энэ мэдээллийг зөвхөн та харна — гишүүдийн хувийн мэдээллийг бусдад бүү дамжуулаарай.</p>`, { admin: true });
}

function adminBackup(info) {
  const mb = (b) => (b < 104858 ? '0.1' : (b / 1048576).toFixed(b < 10485760 ? 1 : 0)) + ' MB';
  const last = info.last ? (() => { const d = Math.floor((Date.now() - info.last) / 86400000); return `${date(info.last)} (${d ? d + ' хоногийн өмнө' : 'өнөөдөр'})`; })() : 'Одоогоор татаж аваагүй';
  const late = !info.last || Date.now() - info.last > 7 * 86400000;
  return layout('Нөөц', `<div class="card narrow"><h1>Нөөц татах</h1>
<p class="muted">Гишүүд, төлбөр, жор, тохиргоо бүгд нэг файлд хадгалагдана. Долоо хоногт нэг удаа татаж, Google Drive эсвэл утсандаа хадгалаарай.</p>
<p class="${late ? 'error' : 'muted'}">Сүүлд татсан: <b>${esc(last)}</b>${late ? ' — шинэ нөөц татах цаг болжээ.' : ''}</p>
<a class="btn big" href="/admin/backup/db" style="display:block;text-align:center;margin:18px 0 6px">⬇ Мэдээллийн сан татах (${mb(info.dbSize)})</a>
<p class="muted small">Хамгийн чухал нь энэ. Гишүүд, төлбөр, эрхийн хугацаа, жорын бичвэрүүд бүгд орно. Жижиг тул хурдан татагдана.</p>
<a class="btn" href="/admin/backup/full" style="display:block;text-align:center;margin:22px 0 6px;background:#3A1238">⬇ Бүгдийг зурагтай нь татах (~${mb(info.dbSize + info.upSize)})</a>
<p class="muted small">Жорын зургууд (${info.upCount} файл) мөн орно. Том файл тул Wi-Fi-тай үед татаарай. Сар бүр нэг удаа хангалттай.</p>
<p class="muted small">Файлыг нээх шаардлагагүй — асуудал гарвал энэ файлаар бүх мэдээллийг сэргээнэ.</p></div>`, { admin: true });
}

// ---------- Мөчлөг ----------
const fmtD = (d) => d.replace(/^(\d{4})-(\d{2})-(\d{2})$/, '$1.$2.$3');
function cyclePage(user, c, s) {
  const cur = c.cur;
  const phaseTxt = !cur ? '' : cur.phase === 'period'
    ? '🩸 Сарын тэмдгийн үе. Ус сайн ууж, хүнд дасгалаас татгалзаж, өөртөө зөөлөн хандаарай.'
    : cur.phase === 'pms'
      ? '⚖️ Сарын тэмдгийн өмнөх үе. Энэ үед бие ус хуримтлуулж жин 1–2 кг нэмэгдэх нь хэвийн — санаа бүү зов, сарын тэмдэг дууссаны дараа буурна.'
      : '🌿 Тогтвортой үе. Дэглэм барих, дасгал хийхэд хамгийн тохиромжтой өдрүүд.';
  const head = cur
    ? `<div class="cy-hero"><div class="cy-ring"><b>${cur.day}</b><span>-р өдөр</span></div><div><p class="cy-next">Дараагийн сарын тэмдэг: <b>${fmtD(cur.next)}</b> ${cur.until === 0 ? '(өнөөдөр)' : `(${cur.until} хоногийн дараа)`}</p><p class="muted small">Дундаж мөчлөг: ${c.avgCycle} хоног${c.guessed ? ' (2-оос дээш удаа тэмдэглэхэд илүү нарийвчлалтай болно)' : ''} · Үргэлжлэх: ~${c.avgLen} хоног</p></div></div><p class="cy-phase">${phaseTxt}</p>`
    : '<p class="muted">Сарын тэмдэг эхэлсэн өдрөө тэмдэглэвэл дараагийнх хэзээ ирэх, жин хэзээ хэлбэлзэхийг урьдчилан харуулна.</p>';
  const actions = cur && cur.ongoing
    ? `<form method="post" action="/app/cycle/end" class="cy-form"><label>Дууссан өдөр<input type="date" name="date" value="${c.today}" max="${c.today}"></label><button class="btn">✓ Сарын тэмдэг дууслаа</button></form>`
    : `<form method="post" action="/app/cycle/start" class="cy-form"><label>Эхэлсэн өдөр<input type="date" name="date" value="${c.today}" max="${c.today}"></label><button class="btn">🩸 Сарын тэмдэг эхэллээ</button></form>`;
  const hist = c.list.map((p) => `<li><span>${fmtD(p.start)} → ${p.end ? fmtD(p.end) : '…'}</span><form method="post" action="/app/cycle/${p.id}/delete" class="inline"><button class="linkbtn" aria-label="Устгах">✕</button></form></li>`).join('');
  return layout('Мөчлөг', `<div class="dm-page"><div class="wrap narrow-wide section-sm">${memberNav('/app/cycle')}
<header class="dm-dh"><h2>Миний <span>мөчлөг</span></h2></header>
<section class="today">${head}${actions}</section>
${hist ? `<header class="dm-dh"><h2>Түүх</h2></header><ul class="wt-list cy-list">${hist}</ul>` : ''}
<p class="muted small">🔒 Зөвхөн огноо хадгалагдах бөгөөд үүнийг зөвхөн та харна. Мөчлөг тогтворгүй, хэт өвдөлттэй, удаан үргэлжилбэл эмэгтэйчүүдийн эмчид хандаарай.</p>
${hist ? `<form method="post" action="/app/cycle/clear" onsubmit="return confirm('Бүх тэмдэглэлээ устгах уу? Буцаах боломжгүй.')"><button class="linkbtn danger-link">Бүх тэмдэглэлээ устгах</button></form>` : ''}
${adminAsk(s.trainingUrl)}</div></div>`, { user });
}

// ---------- Зөвлөгөөний булан ----------
function renderBody(t) {
  return String(t).split(/\n{2,}/).map((blk) => {
    const lines = blk.split('\n'); let out = '', ul = [];
    const flush = () => { if (ul.length) { out += `<ul>${ul.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>`; ul = []; } };
    const para = [];
    for (const l of lines) {
      if (/^\s*[•\-]\s+/.test(l)) { if (para.length) { out += `<p>${para.map(esc).join('<br>')}</p>`; para.length = 0; } ul.push(l.replace(/^\s*[•\-]\s+/, '')); }
      else { flush(); if (l.trim()) para.push(l); }
    }
    if (para.length) out += `<p>${para.map(esc).join('<br>')}</p>`;
    flush(); return out;
  }).join('');
}
function adviceList(user, list, cat, CATS, s, today = null) {
  const tabs = `<a class="tab ${!cat ? 'on' : ''}" href="/app/advice">Бүгд</a>` + Object.entries(CATS).map(([k, n]) => `<a class="tab ${k === cat ? 'on' : ''}" href="/app/advice?cat=${k}">${n}</a>`).join('');
  const cards = list.map((a) => `<a class="adv-card" href="/app/advice/${a.id}"><small>${esc(CATS[a.category] || '')}</small><b>${esc(a.title)}</b><p>${esc(a.excerpt.replace(/\s+/g, ' '))}…</p></a>`).join('') || '<p class="muted">Энэ ангилалд нийтлэл алга.</p>';
  return layout('Зөвлөгөө', `<div class="dm-page"><div class="wrap narrow-wide section-sm">${memberNav('/app/advice')}
<header class="dm-dh"><h2>Зөвлөгөөний <span>булан</span></h2></header>${today ? zodiacCard(today) : ''}<div class="tabs">${tabs}</div><div class="adv-grid">${cards}</div>${adminAsk(s.trainingUrl)}</div></div>`, { user });
}
function adviceArticle(user, a, CATS, s) {
  return layout(a.title, `<div class="dm-page"><div class="wrap narrow-wide section-sm">${memberNav('/app/advice')}
<p><a href="/app/advice?cat=${esc(a.category)}">← ${esc(CATS[a.category] || 'Зөвлөгөө')}</a></p>
<article class="adv-art"><h1>${esc(a.title)}</h1>${renderBody(a.body)}</article>
<p class="muted small">Энэхүү зөвлөгөө нь ерөнхий мэдээлэл бөгөөд эмчийн зөвлөгөөг орлохгүй.</p>${adminAsk(s.trainingUrl)}</div></div>`, { user });
}
function adminAdvice(list, CATS, msg) {
  const opts = Object.entries(CATS).map(([k, n]) => `<option value="${k}">${n}</option>`).join('');
  const rows = list.map((a) => `<tr><td>${esc(CATS[a.category] || a.category)}</td><td><a href="/admin/advice/${a.id}"><b>${esc(a.title)}</b></a></td><td>${a.published ? '<span class="tag ok">Нийтэлсэн</span>' : '<span class="tag off">Нуусан</span>'}</td>
<td><a href="/admin/advice/${a.id}">Засах</a> <form method="post" action="/admin/advice/${a.id}/toggle" class="inline"><button>${a.published ? 'Нуух' : 'Нийтлэх'}</button></form> <form method="post" action="/admin/advice/${a.id}/delete" class="inline" onsubmit="return confirm('Устгах уу?')"><button>Устгах</button></form></td></tr>`).join('');
  return layout('Зөвлөгөө', `<div class="wrap section-sm"><h1>Зөвлөгөөний булан</h1>${msg ? `<p class="welcome">${esc(msg)}</p>` : ''}<p class="muted">Гишүүд апп-ын «Зөвлөгөө» хэсгээс уншина. Мөр «• »-ээр эхэлбэл жагсаалт болж харагдана, хоосон мөрөөр догол мөр тусгаарлана.</p>
<details class="card add"><summary>+ Нийтлэл нэмэх</summary><form method="post" action="/admin/advice" class="form">
<label for="ac">Ангилал</label><select id="ac" name="category">${opts}</select>
<label for="at">Гарчиг</label><input id="at" name="title" required maxlength="140">
<label for="ab">Агуулга</label><textarea id="ab" name="body" rows="12" required></textarea><button class="btn">Нэмэх</button></form></details>
<div class="tablebox"><table><thead><tr><th>Ангилал</th><th>Гарчиг</th><th>Төлөв</th><th></th></tr></thead><tbody>${rows || '<tr><td colspan="4" class="muted">Нийтлэл алга</td></tr>'}</tbody></table></div></div>`, { admin: true });
}
function adminAdviceForm(a, CATS) {
  const opts = Object.entries(CATS).map(([k, n]) => `<option value="${k}" ${k === a.category ? 'selected' : ''}>${n}</option>`).join('');
  return layout('Нийтлэл засах', `<div class="wrap section-sm"><p><a href="/admin/advice">← Буцах</a></p><h1>Нийтлэл засах</h1>
<form method="post" action="/admin/advice/${a.id}" class="form card"><label for="ac">Ангилал</label><select id="ac" name="category">${opts}</select>
<label for="at">Гарчиг</label><input id="at" name="title" required maxlength="140" value="${esc(a.title)}">
<label for="ab">Агуулга</label><textarea id="ab" name="body" rows="18" required>${esc(a.body)}</textarea><button class="btn">Хадгалах</button></form></div>`, { admin: true });
}

// ---------- Төгсөлтийн гэрчилгээ ----------
function certificatePage(user, c) {
  const P = PROGRAMS[c.prog];
  const name = user.display_name || '';
  const data = JSON.stringify({ name, prog: P.name, days: c.days, kg: c.kg, cm: c.cm, date: date(c.at || Date.now()) }).replace(/</g, '\\u003c');
  return layout('Гэрчилгээ', `<div class="dm-page"><div class="wrap narrow-wide section-sm">${memberNav('/app/progress')}
<header class="dm-dh"><h2>🎓 Баяр <span>хүргэе!</span></h2></header>
<p>Та ${P.name} хөтөлбөрийн ${c.days} өдрийг амжилттай дуусгалаа. Гэрчилгээгээ татаж аваад найз нөхөдтэйгөө хуваалцаарай!</p>
<form method="post" action="/app/name" class="cy-form"><input type="hidden" name="back" value="/app/certificate?program=${c.prog}&menu=${c.menu}"><label>Гэрчилгээнд гарах нэр<input name="name" maxlength="40" value="${esc(name)}" placeholder="Жишээ: Сараа" required></label><button class="btn">Хадгалах</button></form>
<canvas id="cert" width="1080" height="1350" class="cert-canvas" aria-label="Гэрчилгээ"></canvas>
<div class="row gap wrapflex"><button class="btn" id="certDl" type="button">⬇ Зураг татах</button><button class="btn ghost-pk" id="certShare" type="button">Хуваалцах ↗</button></div>
<p class="muted small">Жин, бэлхүүсний өөрчлөлт нь «Миний явц» хэсэгт бичсэн хэмжилтээс тооцогдоно.</p></div></div>
<script>(function(){var D=${data},cv=document.getElementById('cert'),x=cv.getContext('2d'),W=1080,H=1350;
function wrap(t,y,max,lh){var w=t.split(' '),l='',ys=y;for(var i=0;i<w.length;i++){var tt=l?l+' '+w[i]:w[i];if(x.measureText(tt).width>max&&l){x.fillText(l,W/2,ys);l=w[i];ys+=lh}else l=tt}x.fillText(l,W/2,ys);return ys}
function draw(logo){var g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#fff0f6');g.addColorStop(1,'#efe4ff');x.fillStyle=g;x.fillRect(0,0,W,H);
x.strokeStyle='#c2185b';x.lineWidth=6;x.strokeRect(40,40,W-80,H-80);x.strokeStyle='#e8b4cb';x.lineWidth=2;x.strokeRect(60,60,W-120,H-120);
if(logo){x.save();x.beginPath();x.arc(W/2,210,108,0,Math.PI*2);x.clip();x.drawImage(logo,W/2-110,100,220,220);x.restore()}x.textAlign='center';x.fillStyle='#c2185b';x.font='800 34px system-ui, sans-serif';x.fillText('ГЭРЧИЛГЭЭ',W/2,380);
x.fillStyle='#3a1238';x.font='italic 700 84px Georgia, serif';x.fillText(D.name||'Гишүүн',W/2,500);
x.fillStyle='#5b3a57';x.font='500 36px system-ui, sans-serif';var y=wrap('«Өөрийгөө Өөрчлөх 10 хоног» '+D.prog+' хөтөлбөрийн '+D.days+' өдрийг амжилттай дуусгав',580,820,50);
var st=[[D.days+' өдөр','дуусгасан']];if(D.kg!==null&&D.kg<0)st.push([D.kg+' кг','жин']);if(D.cm!==null&&D.cm<0)st.push([D.cm+' см','бэлхүүс']);
var bw=260,gap=30,tw=st.length*bw+(st.length-1)*gap,sx=W/2-tw/2,by=y+80;st.forEach(function(s,i){var bx=sx+i*(bw+gap);x.fillStyle='#fff';x.beginPath();if(x.roundRect)x.roundRect(bx,by,bw,170,28);else x.rect(bx,by,bw,170);x.fill();x.fillStyle='#e0407b';x.font='800 56px system-ui, sans-serif';x.fillText(s[0],bx+bw/2,by+90);x.fillStyle='#7a6f80';x.font='500 28px system-ui, sans-serif';x.fillText(s[1],bx+bw/2,by+135)});
x.fillStyle='#3a1238';x.font='italic 700 40px Georgia, serif';x.fillText('Чи чадлаа! 💪',W/2,by+290);
x.fillStyle='#7a6f80';x.font='500 28px system-ui, sans-serif';x.fillText(D.date,W/2,H-180);x.fillStyle='#3a1238';x.font='700 30px system-ui, sans-serif';x.fillText('Админ Л.Бастөгс',W/2,H-130)}
var img=new Image();img.onload=function(){draw(img)};img.onerror=function(){draw(null)};img.src='/icon-512.png';
function file(cb){cv.toBlob(function(b){cb(new File([b],'gerchilgee.png',{type:'image/png'}))},'image/png')}
document.getElementById('certDl').onclick=function(){var a=document.createElement('a');a.href=cv.toDataURL('image/png');a.download='gerchilgee.png';document.body.appendChild(a);a.click();a.remove()};
var sh=document.getElementById('certShare');sh.onclick=function(){file(function(f){if(navigator.canShare&&navigator.canShare({files:[f]}))navigator.share({files:[f],text:'Би «Өөрийгөө Өөрчлөх 10 хоног» хөтөлбөрөө дуусгалаа! 🎉'}).catch(function(){});else document.getElementById('certDl').click()})}})();</script>`, { user });
}

module.exports = { adminActivity, cyclePage, adviceList, adviceArticle, adminAdvice, adminAdviceForm, certificatePage, adminBackup, landing, buyForm, payPage, login, expired, library, recipe, adminLogin, adminMembers, adminRecipes, adminRecipeForm, adminSettings, tryPage, quiz, progressPage, shoppingPage, invitePage, adminStories, adminDays, setDayInfo, dayInfoDefaults, PROGRAMS, PLANS, layout, esc };
