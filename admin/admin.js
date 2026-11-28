import * as db from '/js/db.js';

const root = document.getElementById('root');
const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const clone = (x) => structuredClone(x);
const get = (o, path) => path.split('.').reduce((a, k) => (a == null ? a : a[k]), o);
function set(o, path, v) { const ks = path.split('.'); const last = ks.pop(); ks.reduce((a, k) => (a[k] ??= /^\d+$/.test(k) ? [] : {}), o)[last] = v; }

function toast(msg, bad = false) {
  const el = document.createElement('div'); el.textContent = msg; if (bad) el.className = 'bad';
  document.getElementById('toast').append(el); setTimeout(() => el.remove(), bad ? 6000 : 2800);
}
// In-page confirmation (browser confirm() boxes are blocked in some embedded views)
function ask(message, okLabel = 'Yes, continue') {
  return new Promise((resolve) => {
    const dlg = document.createElement('dialog'); dlg.className = 'modal'; dlg.style.width = 'min(440px, 92vw)';
    dlg.innerHTML = `<div class="mb"><p style="font-size:17px;line-height:1.5">${esc(message)}</p></div>
      <div class="mf" style="justify-content:flex-end"><button class="btn ghost" data-no>Cancel</button><button class="btn terra" data-yes>${esc(okLabel)}</button></div>`;
    const done = (v) => { resolve(v); dlg.close(); };
    dlg.addEventListener('click', (e) => { if (e.target.closest('[data-yes]')) done(true); else if (e.target.closest('[data-no]') || e.target === dlg) done(false); });
    dlg.addEventListener('cancel', () => resolve(false));
    dlg.addEventListener('close', () => dlg.remove());
    document.body.append(dlg); dlg.showModal(); dlg.querySelector('[data-yes]').focus();
  });
}
async function busy(btn, fn) {
  const label = btn?.innerHTML; if (btn) { btn.disabled = true; btn.innerHTML = 'Saving…'; }
  try { return await fn(); } catch (e) { console.error(e); toast(e.message || 'Something went wrong', true); }
  finally { if (btn) { btn.disabled = false; btn.innerHTML = label; } }
}

// ---------------------------------------------------------------- page text forms
const HINT_STAR = 'Put *stars* around a word to colour it terracotta.';
const TABS = [
  { id: 'murals', label: 'Murals', intro: 'Add, edit and order the murals shown on the site. Starred murals appear on the homepage.' },
  { id: 'hero', label: 'Homepage top', intro: 'The first thing visitors see: headline, intro and the three arched pictures.' },
  { id: 'about', label: 'About', intro: 'Your story, portrait and the numbers under it.' },
  { id: 'process', label: 'Process', intro: 'The steps of working with you.' },
  { id: 'contact', label: 'Commissions', intro: 'The enquiry form and how people can reach you.' },
  { id: 'footer', label: 'Footer & SEO', intro: 'Your name, social links, and how the site appears on Google.' },
  { id: 'enquiries', label: 'Enquiries', intro: 'Messages sent from the commission form.' },
];
const FORMS = {
  murals: [{ title: 'Section texts', fields: [
    { p: 'murals.title', label: 'Homepage section title', hint: HINT_STAR },
    { p: 'murals.button', label: 'Button to all murals' },
    { p: 'murals.pageTitle', label: 'Title on the "All murals" page', hint: HINT_STAR },
    { p: 'murals.pageText', label: 'Intro on the "All murals" page', type: 'textarea', full: true },
  ] }],
  hero: [{ title: 'Texts', fields: [
    { p: 'hero.kicker', label: 'Small line above the headline', full: true },
    { p: 'hero.title', label: 'Headline', hint: HINT_STAR, full: true },
    { p: 'hero.text', label: 'Intro paragraph', type: 'textarea', full: true },
    { p: 'hero.primary', label: 'Main button' },
    { p: 'hero.secondary', label: 'Second button' },
  ] }, { title: 'Arched pictures', fields: [
    { p: 'hero.images.0', label: 'Left arch', type: 'image' },
    { p: 'hero.images.1', label: 'Middle arch (largest)', type: 'image' },
    { p: 'hero.images.2', label: 'Right arch', type: 'image' },
  ] }],
  about: [{ title: 'About you', fields: [
    { p: 'about.title', label: 'Title', hint: HINT_STAR, full: true },
    { p: 'about.text', label: 'Your story', type: 'textarea', hint: 'Leave an empty line between paragraphs.', full: true },
    { p: 'about.image', label: 'Portrait or studio photo', type: 'image', full: true },
  ] }, { title: 'Numbers', fields: [
    { p: 'about.stats', type: 'list', full: true, add: 'Add a number', item: { value: '', label: '' },
      cols: [{ k: 'value', ph: 'e.g. 62' }, { k: 'label', ph: 'e.g. murals' }] },
  ] }],
  process: [{ title: 'Section', fields: [{ p: 'process.title', label: 'Section title', hint: HINT_STAR, full: true }] }],
  contact: [{ title: 'Commission section', fields: [
    { p: 'contact.title', label: 'Title', hint: HINT_STAR, full: true },
    { p: 'contact.text', label: 'Text', type: 'textarea', full: true },
    { p: 'nav.cta', label: 'Top menu button', hint: 'The terracotta button in the menu bar.' },
    { p: 'contact.button', label: 'Form send button' },
    { p: 'contact.namePlaceholder', label: 'Name box hint' },
    { p: 'contact.emailPlaceholder', label: 'Email box hint' },
    { p: 'contact.messagePlaceholder', label: 'Message box hint', full: true },
    { p: 'contact.success', label: 'Thank-you message after sending', full: true },
  ] }, { title: 'Contact details', fields: [
    { p: 'footer.email', label: 'Email', type: 'email' },
    { p: 'footer.phone', label: 'Phone (optional)' },
  ] }],
  footer: [{ title: 'Your name', fields: [
    { p: 'brand.first', label: 'First part', hint: 'Shown in dark ink.' },
    { p: 'brand.last', label: 'Second part', hint: 'Shown in terracotta italics.' },
  ] }, { title: 'Social links', fields: [
    { p: 'footer.socials', type: 'list', full: true, add: 'Add a link', item: { label: '', url: 'https://' },
      cols: [{ k: 'label', ph: 'Instagram' }, { k: 'url', ph: 'https://instagram.com/…' }] },
    { p: 'footer.copyright', label: 'Copyright line', hint: '{year} becomes the current year.', full: true },
  ] }, { title: 'Google & sharing', fields: [
    { p: 'seo.title', label: 'Page title', full: true },
    { p: 'seo.description', label: 'Description', type: 'textarea', hint: 'About 150 characters. Shown under your name in Google results.', full: true },
  ] }],
};

function fieldHtml(f) {
  const v = get(S.site, f.p);
  const hint = f.hint ? `<small>${esc(f.hint)}</small>` : '';
  const cls = `field${f.full ? ' full' : ''}`;
  if (f.type === 'textarea') return `<label class="${cls}"><span>${esc(f.label)}</span><textarea data-path="${f.p}">${esc(v)}</textarea>${hint}</label>`;
  if (f.type === 'image') return `<div class="${cls}"><span>${esc(f.label)}</span>${imgPicker(v, `data-img="${f.p}"`)}${hint}</div>`;
  if (f.type === 'list') {
    const items = v || [];
    return `<div class="${cls}"><div class="sub-list">${items.map((it, i) => `<div class="sub-row">
        ${f.cols.map((c) => `<input type="text" aria-label="${esc(c.k)}" placeholder="${esc(c.ph)}" value="${esc(it[c.k])}" data-list="${f.p}" data-i="${i}" data-k="${c.k}">`).join('')}
        <button class="icon-btn" title="Remove" data-list-del="${f.p}" data-i="${i}">✕</button></div>`).join('')}
      </div><div><button class="btn ghost sm" data-list-add="${f.p}" data-item='${esc(JSON.stringify(f.item))}'>+ ${esc(f.add)}</button></div></div>`;
  }
  return `<label class="${cls}"><span>${esc(f.label)}</span><input type="${f.type || 'text'}" data-path="${f.p}" value="${esc(v)}">${hint}</label>`;
}
function imgPicker(url, attr) {
  return `<div class="imgpick"><div class="prev" style="${url ? `background-image:url('${esc(url)}')` : ''}">${url ? '' : 'Placeholder<br>art shown'}</div>
    <div class="acts"><label class="btn ghost sm file-btn">${url ? 'Replace' : 'Upload'} photo<input type="file" accept="image/*" ${attr}></label>
    ${url ? `<button class="btn danger sm" data-img-clear ${attr}>Remove</button>` : ''}</div></div>`;
}
const formsHtml = (tab) => (FORMS[tab] || []).map((g) => `<section class="box"><h2>${esc(g.title)}</h2><div class="fields">${g.fields.map(fieldHtml).join('')}</div></section>`).join('');

// ---------------------------------------------------------------- state
const S = { user: null, tab: 'murals', site: null, saved: '', steps: [], savedSteps: '', murals: [], enquiries: [], enqFilter: 'new' };
const dirty = () => JSON.stringify(S.site) !== S.saved || JSON.stringify(S.steps) !== S.savedSteps;
window.addEventListener('beforeunload', (e) => { if (S.site && dirty()) { e.preventDefault(); e.returnValue = ''; } });

async function loadAll() {
  const [site, steps, murals, enquiries] = await Promise.all([db.getSite(), db.listSteps(), db.listMurals({ includeHidden: true }), db.listEnquiries()]);
  Object.assign(S, { site, saved: JSON.stringify(site), steps, savedSteps: JSON.stringify(steps), murals, enquiries });
}

// ---------------------------------------------------------------- views
function shell() {
  const newCount = S.enquiries.filter((e) => e.status === 'new').length;
  const t = TABS.find((x) => x.id === S.tab);
  root.innerHTML = `<div class="shell">
    <aside>
      <div class="tile strip"></div>
      <div class="brand">${esc(S.site.brand.first)} <i>${esc(S.site.brand.last)}</i><small>Studio admin</small></div>
      <nav aria-label="Sections">${TABS.map((x) => `<button data-tab="${x.id}" ${x.id === S.tab ? 'aria-current="page"' : ''}>${x.label}${x.id === 'enquiries' && newCount ? `<span class="badge">${newCount}</span>` : ''}</button>`).join('')}</nav>
      <div class="foot"><a href="/" target="_blank" rel="noopener">View the site ↗</a><span class="who">${esc(S.user.email || '')}</span><button data-signout>Sign out</button></div>
    </aside>
    <main class="panel">
      ${db.isDemo ? `<div class="demo"><b>Demo mode.</b> Supabase isn't connected yet, so changes are saved only in this browser. <button data-reset-demo>Reset sample content</button></div>` : ''}
      <div class="ph"><div><h1>${esc(t.label)}</h1><p>${esc(t.intro)}</p></div>${S.tab === 'murals' ? '<button class="btn terra" data-mural-new>+ Add a mural</button>' : ''}</div>
      <div id="view">${view()}</div>
    </main>
  </div>
  <div class="savebar" ${dirty() ? '' : 'hidden'}><span>You have unsaved changes</span><button class="btn ghost sm" style="color:var(--cream);border-color:#5a463c" data-discard>Discard</button><button class="btn terra sm" data-save>Save changes</button></div>`;
}
const refreshSavebar = () => { const b = root.querySelector('.savebar'); if (b) b.hidden = !dirty(); };
const rerender = () => { const y = scrollY; shell(); scrollTo(0, y); };

function view() {
  if (S.tab === 'murals') return muralList() + formsHtml('murals');
  if (S.tab === 'process') return formsHtml('process') + stepsHtml();
  if (S.tab === 'enquiries') return enquiriesHtml();
  return formsHtml(S.tab);
}

function muralList() {
  if (!S.murals.length) return `<div class="empty" style="margin-bottom:20px">No murals yet. Click “Add a mural” to upload your first one.</div>`;
  return `<section class="list" style="margin-bottom:24px">${S.murals.map((m, i) => `<div class="row">
      <div class="thumb" style="${m.images?.[0] ? `background-image:url('${esc(m.images[0])}')` : ''}">${m.images?.[0] ? '' : 'No photo'}</div>
      <div class="meta"><b>${esc(m.title)}</b><small>${esc([m.location, m.year].filter(Boolean).join(' · '))}</small>
        <div class="tags">${m.category ? `<span class="tag">${esc(m.category)}</span>` : ''}${m.featured ? '<span class="tag star">★ On homepage</span>' : ''}${m.published ? '' : '<span class="tag off">Hidden</span>'}<span class="tag">${(m.images || []).length} photo${(m.images || []).length === 1 ? '' : 's'}</span></div></div>
      <div class="acts">
        <button class="icon-btn" title="Move up" data-mural-move="-1" data-i="${i}" ${i === 0 ? 'disabled' : ''}>↑</button>
        <button class="icon-btn" title="Move down" data-mural-move="1" data-i="${i}" ${i === S.murals.length - 1 ? 'disabled' : ''}>↓</button>
        <button class="icon-btn" title="${m.featured ? 'Remove from homepage' : 'Show on homepage'}" data-mural-star="${i}">${m.featured ? '★' : '☆'}</button>
        <button class="btn ghost sm" data-mural-edit="${i}">Edit</button>
      </div></div>`).join('')}</section>`;
}

function stepsHtml() {
  return `<section class="box"><h2>Steps</h2><div class="list">${S.steps.map((s, i) => `<div class="step">
      <div class="n"><span>${i + 1}</span></div>
      <div class="f"><input type="text" aria-label="Step title" placeholder="Step title" value="${esc(s.title)}" data-step="${i}" data-k="title">
        <textarea aria-label="Step text" placeholder="A short sentence" data-step="${i}" data-k="body">${esc(s.body)}</textarea></div>
      <div class="acts"><button class="icon-btn" title="Move up" data-step-move="-1" data-i="${i}" ${i === 0 ? 'disabled' : ''}>↑</button>
        <button class="icon-btn" title="Move down" data-step-move="1" data-i="${i}" ${i === S.steps.length - 1 ? 'disabled' : ''}>↓</button>
        <button class="icon-btn" title="Delete step" data-step-del="${i}">✕</button></div></div>`).join('')}</div>
    <div style="margin-top:14px"><button class="btn ghost sm" data-step-add>+ Add a step</button></div>
    <p class="muted" style="margin-top:12px;font-size:14px">Four steps fit best on one row.</p></section>`;
}

function enquiriesHtml() {
  const f = S.enqFilter;
  const list = S.enquiries.filter((e) => (f === 'all' ? true : f === 'new' ? e.status === 'new' : e.status === f));
  const count = (s) => S.enquiries.filter((e) => e.status === s).length;
  const seg = [['new', `New (${count('new')})`], ['read', 'Read'], ['archived', 'Archived'], ['all', 'All']];
  return `<div style="margin-bottom:18px" class="seg" role="group">${seg.map(([k, l]) => `<button data-enq-filter="${k}" aria-pressed="${k === f}">${l}</button>`).join('')}</div>
    <div class="list">${list.length ? list.map((e) => `<article class="enq ${e.status === 'new' ? 'new' : ''}">
      <div class="top"><b>${esc(e.name)}</b><small>${new Date(e.created_at).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}</small></div>
      <a href="mailto:${esc(e.email)}?subject=${encodeURIComponent('Your mural enquiry')}">${esc(e.email)}</a>
      <p>${esc(e.message)}</p>
      <div class="acts">
        <a class="btn sm" href="mailto:${esc(e.email)}?subject=${encodeURIComponent('Your mural enquiry')}" data-enq-reply="${e.id}">Reply by email</a>
        ${e.status !== 'read' ? `<button class="btn ghost sm" data-enq-status="read" data-id="${e.id}">Mark as read</button>` : ''}
        ${e.status !== 'archived' ? `<button class="btn ghost sm" data-enq-status="archived" data-id="${e.id}">Archive</button>` : `<button class="btn ghost sm" data-enq-status="new" data-id="${e.id}">Move back to new</button>`}
        <button class="btn danger sm" data-enq-del="${e.id}">Delete</button>
      </div></article>`).join('') : `<div class="empty">Nothing here yet.</div>`}</div>`;
}

// ---------------------------------------------------------------- mural editor
function muralEditor(existing) {
  const m = existing ? clone(existing) : { title: '', location: '', year: new Date().getFullYear(), category: '', description: '', images: [], featured: true, published: true };
  const cats = [...new Set(S.murals.map((x) => x.category).filter(Boolean))];
  const dlg = document.createElement('dialog'); dlg.className = 'modal';
  const draw = () => {
    dlg.innerHTML = `<form method="dialog" novalidate>
      <div class="mh"><h2>${existing ? 'Edit mural' : 'New mural'}</h2><button type="button" class="icon-btn" data-close aria-label="Close">✕</button></div>
      <div class="mb">
        <div class="field"><span>Photos</span><small>The first photo is the cover. Upload several to show details and before/after.</small>
          <div class="gallery">${m.images.map((u, i) => `<div class="g" style="background-image:url('${esc(u)}')">${i === 0 ? '<span class="cov">Cover</span>' : ''}
            <div class="tools">${i > 0 ? `<button type="button" title="Make cover / move left" data-g-left="${i}">←</button>` : ''}<button type="button" title="Remove photo" data-g-del="${i}">✕</button></div></div>`).join('')}
            <label class="add">+ Add photos<input type="file" accept="image/*" multiple data-g-add></label></div></div>
        <div class="fields">
          <label class="field full"><span>Title *</span><input type="text" name="title" value="${esc(m.title)}" required></label>
          <label class="field"><span>Place</span><input type="text" name="location" value="${esc(m.location)}" placeholder="e.g. Restaurant, Marrakesh"></label>
          <label class="field"><span>Year</span><input type="number" name="year" value="${esc(m.year ?? '')}" min="1990" max="2100"></label>
          <label class="field"><span>Type</span><input type="text" name="category" value="${esc(m.category)}" list="cats" placeholder="e.g. Courtyard, Interior, Street"><datalist id="cats">${cats.map((c) => `<option value="${esc(c)}">`).join('')}</datalist><small>Used for the filter buttons on the murals page.</small></label>
          <div class="field" style="justify-content:center;gap:12px">
            <label class="check"><input type="checkbox" name="featured" ${m.featured ? 'checked' : ''}> Show on the homepage</label>
            <label class="check"><input type="checkbox" name="published" ${m.published ? 'checked' : ''}> Visible on the site</label></div>
          <label class="field full"><span>Story</span><textarea name="description" placeholder="Where it is, what inspired it, how long it took…">${esc(m.description)}</textarea></label>
        </div>
      </div>
      <div class="mf">${existing ? '<button type="button" class="btn danger" data-del>Delete mural</button>' : '<span></span>'}
        <div style="display:flex;gap:10px"><button type="button" class="btn ghost" data-close>Cancel</button><button type="button" class="btn terra" data-ok>${existing ? 'Save mural' : 'Add mural'}</button></div></div>
    </form>`;
  };
  const readForm = () => {
    const f = dlg.querySelector('form');
    for (const k of ['title', 'location', 'year', 'category', 'description']) m[k] = f.elements[k].value.trim();
    m.featured = f.elements.featured.checked; m.published = f.elements.published.checked;
  };
  const added = [];
  draw();
  dlg.addEventListener('click', async (e) => {
    const t = e.target;
    if (t.closest('[data-close]')) { await db.removeImages(added.filter((u) => !m.images.includes(u))); return dlg.close(); }
    if (t.closest('[data-g-del]')) { readForm(); m.images.splice(+t.closest('[data-g-del]').dataset.gDel, 1); return draw(); }
    if (t.closest('[data-g-left]')) { readForm(); const i = +t.closest('[data-g-left]').dataset.gLeft; [m.images[i - 1], m.images[i]] = [m.images[i], m.images[i - 1]]; return draw(); }
    if (t.closest('[data-del]')) {
      if (!await ask(`Delete “${m.title}” and its photos? This can't be undone.`)) return;
      await busy(t.closest('button'), async () => { await db.deleteMural(existing); S.murals = await db.listMurals({ includeHidden: true }); toast('Mural deleted'); dlg.close(); rerender(); });
    }
    if (t.closest('[data-ok]')) {
      readForm();
      if (!m.title) { toast('Please give the mural a title', true); dlg.querySelector('[name=title]').focus(); return; }
      await busy(t.closest('button'), async () => {
        const removed = (existing?.images || []).filter((u) => !m.images.includes(u));
        await db.saveMural(m); await db.removeImages(removed);
        S.murals = await db.listMurals({ includeHidden: true });
        toast(existing ? 'Mural saved' : 'Mural added'); dlg.close(); rerender();
      });
    }
  });
  dlg.addEventListener('change', async (e) => {
    if (!e.target.matches('[data-g-add]')) return;
    readForm();
    const files = [...e.target.files]; const lbl = dlg.querySelector('.add'); lbl.firstChild.textContent = `Uploading ${files.length}…`;
    for (const file of files) {
      try { const u = await db.uploadImage(file); m.images.push(u); added.push(u); } catch (err) { console.error(err); toast(`Could not upload ${file.name}: ${err.message}`, true); }
    }
    draw();
  });
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg); dlg.showModal();
}

// ---------------------------------------------------------------- events
async function saveAll(btn) {
  await busy(btn, async () => {
    if (JSON.stringify(S.site) !== S.saved) await db.saveSite(S.site);
    if (JSON.stringify(S.steps) !== S.savedSteps) {
      const before = JSON.parse(S.savedSteps);
      const keep = new Set(S.steps.map((s) => s.id).filter(Boolean));
      for (const s of before) if (!keep.has(s.id)) await db.deleteStep(s.id);
      for (const [i, s] of S.steps.entries()) await db.saveStep({ ...s, sort_order: i + 1 });
      S.steps = await db.listSteps();
    }
    S.saved = JSON.stringify(S.site); S.savedSteps = JSON.stringify(S.steps);
    toast('Saved. The site is updated.'); rerender();
  });
}

function wire() {
  root.addEventListener('input', (e) => {
    const t = e.target;
    if (t.dataset.path) set(S.site, t.dataset.path, t.value);
    else if (t.dataset.list) get(S.site, t.dataset.list)[+t.dataset.i][t.dataset.k] = t.value;
    else if (t.dataset.step) S.steps[+t.dataset.step][t.dataset.k] = t.value;
    else return;
    refreshSavebar();
  });
  root.addEventListener('change', async (e) => {
    const t = e.target;
    if (t.type === 'file' && t.dataset.img && t.files[0]) {
      const lbl = t.closest('label'); lbl.firstChild.textContent = 'Uploading…';
      try { set(S.site, t.dataset.img, await db.uploadImage(t.files[0])); rerender(); toast('Photo uploaded. Remember to save.'); }
      catch (err) { console.error(err); toast('Upload failed: ' + err.message, true); rerender(); }
    }
  });
  root.addEventListener('click', async (e) => {
    const t = e.target.closest('button, a'); if (!t) return;
    const d = t.dataset;
    if (d.tab) { S.tab = d.tab; shell(); scrollTo(0, 0); if (d.tab === 'enquiries') S.enquiries = await db.listEnquiries().catch(() => S.enquiries), rerender(); return; }
    if ('save' in d) return saveAll(t);
    if ('discard' in d) { S.site = JSON.parse(S.saved); S.steps = JSON.parse(S.savedSteps); return rerender(); }
    if ('signout' in d) { if (dirty() && !await ask('You have unsaved changes. Sign out anyway?')) return; await db.signOut(); S.site = null; return loginView(); }
    if ('resetDemo' in d) { if (await ask('Reset all demo content to the samples?')) { db.resetDemo(); await loadAll(); rerender(); } return; }
    if ('imgClear' in d) { set(S.site, d.img, ''); return rerender(); }
    if (d.listAdd) { const arr = get(S.site, d.listAdd) || []; arr.push(JSON.parse(d.item)); set(S.site, d.listAdd, arr); return rerender(); }
    if (d.listDel) { get(S.site, d.listDel).splice(+d.i, 1); return rerender(); }
    // steps
    if ('stepAdd' in d) { S.steps.push({ title: '', body: '' }); rerender(); root.querySelectorAll('[data-k=title][data-step]').forEach((x, i, a) => i === a.length - 1 && x.focus()); return; }
    if (d.stepDel) { S.steps.splice(+d.stepDel, 1); return rerender(); }
    if (d.stepMove) { const i = +d.i, j = i + +d.stepMove; [S.steps[i], S.steps[j]] = [S.steps[j], S.steps[i]]; return rerender(); }
    // murals
    if ('muralNew' in d) return muralEditor(null);
    if (d.muralEdit) return muralEditor(S.murals[+d.muralEdit]);
    if (d.muralStar) { const m = S.murals[+d.muralStar]; await busy(null, async () => { await db.saveMural({ ...m, featured: !m.featured }); m.featured = !m.featured; rerender(); }); return; }
    if (d.muralMove) {
      const i = +d.i, j = i + +d.muralMove; [S.murals[i], S.murals[j]] = [S.murals[j], S.murals[i]]; rerender();
      await busy(null, () => db.reorder('murals', S.murals.map((m) => m.id))); return;
    }
    // enquiries
    if (d.enqFilter) { S.enqFilter = d.enqFilter; return rerender(); }
    if (d.enqStatus) { await busy(null, async () => { await db.setEnquiryStatus(d.id, d.enqStatus); S.enquiries.find((x) => x.id === d.id).status = d.enqStatus; rerender(); }); return; }
    if (d.enqReply) { const en = S.enquiries.find((x) => x.id === d.enqReply); if (en?.status === 'new') db.setEnquiryStatus(en.id, 'read').then(() => { en.status = 'read'; rerender(); }); return; }
    if (d.enqDel) { if (!await ask('Delete this enquiry for good?')) return; await busy(null, async () => { await db.deleteEnquiry(d.enqDel); S.enquiries = S.enquiries.filter((x) => x.id !== d.enqDel); rerender(); }); }
  });
  document.addEventListener('keydown', (e) => { if ((e.metaKey || e.ctrlKey) && e.key === 's' && S.site) { e.preventDefault(); if (dirty()) saveAll(root.querySelector('[data-save]')); } });
}

// ---------------------------------------------------------------- auth views
function loginView(mode = 'login', msg = '') {
  const titles = { login: 'Welcome <i>back</i>', forgot: 'Reset your <i>password</i>', newpass: 'Choose a new <i>password</i>' };
  root.innerHTML = `<div class="login tile"><div class="card"><div class="in">
    <h1>${titles[mode]}</h1>
    <p class="hint">${mode === 'login' ? (db.isDemo ? 'Demo mode: any email and password will do.' : 'Sign in to edit your website.') : mode === 'forgot' ? "Enter your email and we'll send you a link." : 'Pick something at least 8 characters long.'}</p>
    <form class="fields" style="grid-template-columns:1fr" novalidate>
      ${mode !== 'newpass' ? '<label class="field"><span>Email</span><input type="email" name="email" autocomplete="username" required></label>' : ''}
      ${mode !== 'forgot' ? `<label class="field"><span>${mode === 'newpass' ? 'New password' : 'Password'}</span><input type="password" name="password" autocomplete="${mode === 'newpass' ? 'new-password' : 'current-password'}" required></label>` : ''}
      <button class="btn terra" type="submit">${mode === 'login' ? 'Sign in' : mode === 'forgot' ? 'Send reset link' : 'Save password'}</button>
    </form>
    <p class="err" role="alert">${esc(msg)}</p>
    <div class="row">${mode === 'login' && !db.isDemo ? '<button class="linkish" data-mode="forgot">Forgot password?</button>' : mode === 'forgot' ? '<button class="linkish" data-mode="login">Back to sign in</button>' : '<span></span>'}<a href="/">← Back to the site</a></div>
  </div></div></div>`;
  root.querySelector('[data-mode]')?.addEventListener('click', (e) => loginView(e.target.dataset.mode));
  const form = root.querySelector('form');
  form.querySelector('input').focus();
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button'); const err = root.querySelector('.err'); err.textContent = '';
    const email = form.elements.email?.value.trim(), password = form.elements.password?.value;
    btn.disabled = true;
    try {
      if (mode === 'forgot') { await db.sendReset(email); err.style.color = 'var(--teal)'; err.textContent = 'Check your inbox for the reset link.'; return; }
      if (mode === 'newpass') { if (password.length < 8) throw new Error('Use at least 8 characters.'); await db.setPassword(password); toast('Password updated'); return boot(); }
      await db.signIn(email, password); await boot();
    } catch (ex) { err.textContent = /invalid login/i.test(ex.message) ? 'That email and password don’t match.' : ex.message; }
    finally { btn.disabled = false; }
  });
}

async function boot() {
  try {
    const user = await db.currentUser();
    if (!user) return loginView();
    if (!(await db.isAdmin(user))) { await db.signOut(); return loginView('login', 'This account is not allowed to edit the site.'); }
    S.user = user;
    await loadAll();
    shell();
  } catch (e) {
    console.error(e);
    root.innerHTML = `<div class="login"><div class="empty">Could not reach the database: ${esc(e.message)}<br><br><button class="btn" onclick="location.reload()">Try again</button></div></div>`;
  }
}

wire();
let recovering = false;
db.onRecovery(() => { recovering = true; loginView('newpass'); });
// Give Supabase a moment to read a password-reset link before showing the normal screen.
setTimeout(() => { if (!recovering) boot(); }, location.hash.includes('type=recovery') ? 600 : 0);
