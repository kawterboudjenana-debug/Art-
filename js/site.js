import { getSite, listMurals, listSteps, submitEnquiry, isDemo } from './db.js';
import { facade, room } from './scene.js';

const PAL = ['#B9502B', '#1F5F5B', '#D9A441', '#E8A27C', '#F6ECDD', '#2E1C14'];
const SKY = { sky: ['#F2C9A5', '#F8E7D2'], tone: '#E3CDB2' };
const page = document.body.dataset.page || 'index';
const app = document.getElementById('app');
const CACHE = 'ka-cache-v1';

// ---------- helpers ----------
const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// *word* → <i>word</i> (the terracotta accent), after escaping
const rich = (s = '') => esc(s).replace(/\*([^*]+)\*/g, '<i>$1</i>');
const plain = (s = '') => String(s).replace(/\*/g, '');
const paras = (s = '') => String(s).split(/\n\s*\n/).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
const safeUrl = (u = '') => (/^(https?:|mailto:|tel:|data:image\/|\/(?!\/)|img\/)/i.test(u) ? u : '');
const hash = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

// Placeholder scene for anything that has no photo yet
function placeholder(key, fallbackSeed) {
  let [kind, seed, style] = (key || '').split(',');
  if (!kind) { const h = hash(fallbackSeed); kind = h % 3 ? 'f' : 'r'; seed = (h % 90) + 5; style = h % 4; }
  const o = { style: Number(style), paint: kind === 'r', left: Number(seed) % 2 === 0, ...SKY };
  return kind === 'r' ? room(Number(seed), PAL, o) : facade(Number(seed), PAL, o);
}
function media(url, alt, phKey, seed, eager = false) {
  const u = safeUrl(url);
  if (u) return `<img class="media" src="${esc(u)}" alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
  return `<div class="media" role="img" aria-label="${esc(alt)}">${placeholder(phKey, seed)}</div>`;
}
const cover = (m) => media(m.images?.[0], m.title, m.placeholder, m.id + m.title);

// ---------- pieces ----------
function header(site) {
  const home = page === 'index' ? '' : '/';
  return `
  ${isDemo ? `<div class="demo-bar">Preview mode: content is sample data. <a href="/admin/">Open the admin</a> to try editing.</div>` : ''}
  <header class="top">
    <div class="tile strip" aria-hidden="true"></div>
    <nav class="main" aria-label="Main">
      <a class="logo" href="/">${esc(site.brand.first)} <i>${esc(site.brand.last)}</i></a>
      <button class="menu-btn" aria-label="Menu" aria-expanded="false" aria-controls="navlinks"><span></span><span></span><span></span></button>
      <ul id="navlinks">
        <li><a href="/murals.html">Murals</a></li>
        <li><a href="${home}#studio">Studio</a></li>
        <li><a href="${home}#process">Process</a></li>
        <li><a href="${home}#contact">Contact</a></li>
      </ul>
      <a class="btn" href="${home}#contact">${esc(site.nav.cta)}</a>
    </nav>
  </header>`;
}

function footer(site) {
  const f = site.footer;
  const year = new Date().getFullYear();
  const socials = (f.socials || []).filter((s) => s.label).map((s) =>
    safeUrl(s.url) ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a>` : `<span>${esc(s.label)}</span>`).join('');
  return `
  <footer>
    <a class="logo" href="/">${esc(site.brand.first)} <i>${esc(site.brand.last)}</i></a>
    ${f.email ? `<a href="mailto:${esc(f.email)}">${esc(f.email)}</a>` : ''}
    ${f.phone ? `<a href="tel:${esc(f.phone.replace(/\s/g, ''))}">${esc(f.phone)}</a>` : ''}
    <span class="soc">${socials}</span>
    <span>${esc((f.copyright || '').replace('{year}', year))}</span>
  </footer>
  <div class="tile strip" aria-hidden="true"></div>`;
}

function card(m) {
  const meta = [m.location, m.year].filter(Boolean).join(' · ');
  return `<button class="c" data-mural="${esc(m.id)}" aria-label="Open ${esc(m.title)}">
    <div class="img">${cover(m)}</div>
    <div class="b"><div><h3>${esc(m.title)}</h3><small>${esc(meta)}</small></div>${m.category ? `<span class="pill">${esc(m.category)}</span>` : ''}</div>
  </button>`;
}

function homePage(site, murals, steps) {
  const h = site.hero, a = site.about, c = site.contact, f = site.footer;
  const featured = murals.filter((m) => m.featured).slice(0, 6);
  const shown = featured.length ? featured : murals.slice(0, 3);
  const gate = (i, cls, ph) => `<div class="gate tile ${cls}"><div class="img">${media(h.images?.[i], `${plain(site.brand.first)} ${plain(site.brand.last)} mural`, ph, 'gate' + i, i === 1)}</div></div>`;
  return `
  <main>
  <section class="hero" aria-labelledby="hero-title">
    <div class="kicker">✦ ${esc(h.kicker)} ✦</div>
    <h1 id="hero-title">${rich(h.title)}</h1>
    <p class="lead">${esc(h.text)}</p>
    <div class="ctas"><a class="btn" href="#murals">${esc(h.primary)}</a><a class="btn o" href="#studio">${esc(h.secondary)}</a></div>
    <div class="gates" aria-hidden="false">${gate(0, '', 'r,3,2')}${gate(1, 'mid', 'f,8,3')}${gate(2, '', 'f,17,0')}</div>
  </section>
  <div class="tile strip" aria-hidden="true"></div>

  <section class="sec" id="murals" aria-labelledby="murals-title">
    <div class="sh"><h2 id="murals-title">${rich(site.murals.title)}</h2><a class="btn o" href="/murals.html">${esc(site.murals.button)} →</a></div>
    ${shown.length ? `<div class="grid">${shown.map(card).join('')}</div>` : `<p class="empty">New murals coming soon.</p>`}
  </section>

  <section class="about" id="studio" aria-labelledby="about-title">
    <div class="tx">
      <h2 id="about-title">${rich(a.title)}</h2>
      ${paras(a.text)}
      ${(a.stats || []).length ? `<div class="stats">${a.stats.map((s) => `<div><b>${esc(s.value)}</b>${esc(s.label)}</div>`).join('')}</div>` : ''}
    </div>
    <div class="r">${media(a.image, `Portrait of ${plain(site.brand.first)}`, 'f,55,1', 'about')}</div>
  </section>

  <section class="sec" id="process" aria-labelledby="process-title">
    <div class="sh"><h2 id="process-title">${rich(site.process.title)}</h2></div>
    <ol class="steps" style="list-style:none">${steps.map((s, i) => `<li class="s"><div class="n" aria-hidden="true"><span>${i + 1}</span></div><h4>${esc(s.title)}</h4><p>${esc(s.body)}</p></li>`).join('')}</ol>
  </section>

  <section class="cta tile" id="contact" aria-labelledby="contact-title">
    <div class="in">
      <div>
        <h2 id="contact-title">${rich(c.title)}</h2>
        <p>${esc(c.text)}</p>
        <div class="contact-lines">
          ${f.email ? `<a href="mailto:${esc(f.email)}">${esc(f.email)}</a>` : ''}
          ${f.phone ? `<a href="tel:${esc(f.phone.replace(/\s/g, ''))}">${esc(f.phone)}</a>` : ''}
        </div>
      </div>
      <form class="enq" novalidate>
        <label class="hp" aria-hidden="true">Leave empty <input name="website" tabindex="-1" autocomplete="off"></label>
        <input name="name" required maxlength="120" placeholder="${esc(c.namePlaceholder)}" aria-label="${esc(c.namePlaceholder)}" autocomplete="name">
        <input name="email" type="email" required maxlength="200" placeholder="${esc(c.emailPlaceholder)}" aria-label="${esc(c.emailPlaceholder)}" autocomplete="email">
        <textarea name="message" required maxlength="4000" placeholder="${esc(c.messagePlaceholder)}" aria-label="${esc(c.messagePlaceholder)}"></textarea>
        <button class="btn t" type="submit">${esc(c.button)}</button>
        <p class="form-msg" role="status"></p>
      </form>
    </div>
  </section>
  </main>`;
}

function muralsPage(site, murals, filter = 'All') {
  const cats = ['All', ...new Set(murals.map((m) => m.category).filter(Boolean))];
  const list = filter === 'All' ? murals : murals.filter((m) => m.category === filter);
  return `
  <main>
  <section class="sec" aria-labelledby="all-title">
    <div class="kicker">✦ ${esc(site.hero.kicker)} ✦</div>
    <div class="sh" style="margin-top:18px"><div><h2 id="all-title">${rich(site.murals.pageTitle)}</h2><p class="sub">${esc(site.murals.pageText)}</p></div></div>
    ${cats.length > 2 ? `<div class="filters" role="group" aria-label="Filter by type">${cats.map((c) => `<button class="pill" data-filter="${esc(c)}" aria-pressed="${c === filter}">${esc(c)}</button>`).join('')}</div>` : ''}
    ${list.length ? `<div class="grid">${list.map(card).join('')}</div>` : `<p class="empty">New murals coming soon.</p>`}
  </section>
  <section class="cta tile" aria-label="Commission">
    <div class="in"><div><h2>${rich(site.contact.title)}</h2><p>${esc(site.contact.text)}</p></div><div><a class="btn" href="/#contact">${esc(site.nav.cta)}</a></div></div>
  </section>
  </main>`;
}

// ---------- lightbox ----------
function lightbox(m) {
  let idx = 0;
  const imgs = (m.images || []).filter(safeUrl);
  const dlg = document.createElement('dialog');
  dlg.className = 'lb';
  dlg.setAttribute('aria-label', m.title);
  const draw = () => {
    const meta = [m.location, m.year].filter(Boolean).join(' · ');
    dlg.innerHTML = `<div class="box">
      <div class="pic">
        <button class="close" aria-label="Close">×</button>
        ${imgs.length ? `<img src="${esc(imgs[idx])}" alt="${esc(m.title)}, photo ${idx + 1} of ${imgs.length}">` : cover(m)}
        ${imgs.length > 1 ? `<button class="arrow prev" aria-label="Previous photo">‹</button><button class="arrow next" aria-label="Next photo">›</button>` : ''}
      </div>
      <div class="info">
        ${m.category ? `<span class="pill" style="width:fit-content">${esc(m.category)}</span>` : ''}
        <h3>${esc(m.title)}</h3>
        <small style="color:#8A6A58">${esc(meta)}</small>
        ${paras(m.description)}
        ${imgs.length > 1 ? `<div class="thumbs">${imgs.map((u, i) => `<button data-i="${i}" aria-label="Photo ${i + 1}" aria-current="${i === idx}"><img src="${esc(u)}" alt=""></button>`).join('')}</div>` : ''}
      </div></div>`;
  };
  const go = (d) => { idx = (idx + d + imgs.length) % imgs.length; draw(); };
  draw();
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg || e.target.closest('.close')) return dlg.close();
    if (e.target.closest('.prev')) go(-1);
    if (e.target.closest('.next')) go(1);
    const t = e.target.closest('[data-i]'); if (t) { idx = +t.dataset.i; draw(); }
  });
  dlg.addEventListener('keydown', (e) => { if (imgs.length > 1 && e.key === 'ArrowLeft') go(-1); if (imgs.length > 1 && e.key === 'ArrowRight') go(1); });
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
}

// ---------- render ----------
let state;
function render(filter) {
  const { site, murals, steps } = state;
  document.title = page === 'murals' ? `Murals · ${plain(site.seo.title)}` : plain(site.seo.title);
  document.querySelector('meta[name=description]').setAttribute('content', site.seo.description);
  const body = page === 'murals' ? muralsPage(site, murals, filter) : homePage(site, murals, steps);
  app.innerHTML = header(site) + body + footer(site);
  app.classList.add('ready');
}

function wire() {
  app.addEventListener('click', (e) => {
    const card = e.target.closest('[data-mural]');
    if (card) { const m = state.murals.find((x) => String(x.id) === card.dataset.mural); if (m) lightbox(m); return; }
    const f = e.target.closest('[data-filter]');
    if (f) { render(f.dataset.filter); return; }
    const mb = e.target.closest('.menu-btn');
    if (mb) { const ul = app.querySelector('#navlinks'); const open = ul.classList.toggle('open'); mb.setAttribute('aria-expanded', open); return; }
    if (e.target.closest('#navlinks a')) app.querySelector('#navlinks').classList.remove('open');
  });
  app.addEventListener('submit', async (e) => {
    const form = e.target.closest('form.enq'); if (!form) return;
    e.preventDefault();
    const msg = form.querySelector('.form-msg'), btn = form.querySelector('button');
    const d = Object.fromEntries(new FormData(form));
    if (d.website) return; // bot
    msg.className = 'form-msg';
    if (!d.name.trim() || !/^\S+@\S+\.\S+$/.test(d.email) || !d.message.trim()) {
      msg.classList.add('err'); msg.textContent = 'Please add your name, a valid email and a few words about your wall.'; return;
    }
    btn.disabled = true;
    try {
      await submitEnquiry({ name: d.name.trim(), email: d.email.trim(), message: d.message.trim() });
      form.reset(); msg.classList.add('ok'); msg.textContent = state.site.contact.success;
    } catch (err) {
      console.error(err); msg.classList.add('err');
      msg.textContent = `Sorry, that didn't send. Please email ${state.site.footer.email || 'us'} directly.`;
    } finally { btn.disabled = false; }
  });
}

async function load() {
  const [site, murals, steps] = await Promise.all([getSite(), listMurals(), listSteps()]);
  return { site, murals, steps };
}

(async function start() {
  wire();
  // Show the last-seen content instantly, then refresh from the database.
  let cached = null;
  if (!isDemo) { try { cached = JSON.parse(localStorage.getItem(CACHE)); } catch {} }
  if (cached) { state = cached; render(); }
  try {
    state = await load();
    if (!isDemo) try { localStorage.setItem(CACHE, JSON.stringify(state)); } catch {}
    render();
    if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
  } catch (err) {
    console.error(err);
    if (!cached) app.innerHTML = '<p style="padding:60px;text-align:center">The site could not load right now. Please refresh in a moment.</p>', app.classList.add('ready');
  }
})();
