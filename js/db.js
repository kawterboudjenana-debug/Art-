// Data layer used by both the public site and the admin panel.
// With Supabase keys in config.js it talks to Supabase; without them it runs in
// "demo mode" and keeps everything in this browser's localStorage.
import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
import { DEFAULT_SITE, DEFAULT_MURALS, DEFAULT_STEPS } from './defaults.js';

export const isDemo = !(SUPABASE_URL && SUPABASE_ANON_KEY);
const BUCKET = 'media';

let sbPromise;
function sb() {
  if (!sbPromise) {
    sbPromise = import('./vendor/supabase.js').then(({ createClient }) =>
      createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, detectSessionInUrl: true } }));
  }
  return sbPromise;
}
export const supabase = sb;

// ---------- helpers ----------
const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
export function mergeDeep(base, over) {
  if (!isObj(over)) return structuredClone(base);
  const out = structuredClone(base);
  for (const [k, v] of Object.entries(over)) {
    out[k] = isObj(v) && isObj(base?.[k]) ? mergeDeep(base[k], v) : v;
  }
  return out;
}
const bySort = (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0);
function check({ data, error }) {
  if (error) throw new Error(error.message || String(error));
  return data;
}

// ---------- demo (localStorage) backend ----------
const DEMO_KEY = 'ka-demo-v2';
function demoLoad() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(DEMO_KEY)); } catch {}
  if (!s) s = { site: {}, murals: structuredClone(DEFAULT_MURALS), steps: structuredClone(DEFAULT_STEPS), enquiries: [] };
  return s;
}
function demoSave(s) {
  try { localStorage.setItem(DEMO_KEY, JSON.stringify(s)); }
  catch { throw new Error('Demo storage is full. Try smaller images, or connect Supabase.'); }
}
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()));

// ---------- site content ----------
export async function getSite() {
  if (isDemo) return mergeDeep(DEFAULT_SITE, demoLoad().site);
  const c = await sb();
  const row = check(await c.from('site_settings').select('content').eq('id', 1).maybeSingle());
  return mergeDeep(DEFAULT_SITE, row?.content || {});
}
export async function saveSite(content) {
  if (isDemo) { const s = demoLoad(); s.site = content; demoSave(s); return; }
  const c = await sb();
  check(await c.from('site_settings').upsert({ id: 1, content, updated_at: new Date().toISOString() }));
}

// ---------- murals ----------
export async function listMurals({ includeHidden = false } = {}) {
  if (isDemo) {
    const m = demoLoad().murals.sort(bySort);
    return includeHidden ? m : m.filter((x) => x.published);
  }
  const c = await sb();
  let q = c.from('murals').select('*').order('sort_order').order('created_at');
  if (!includeHidden) q = q.eq('published', true);
  return check(await q);
}
export async function saveMural(m) {
  const row = {
    title: m.title, location: m.location || '', year: m.year ? Number(m.year) : null,
    category: m.category || '', description: m.description || '', images: m.images || [],
    featured: !!m.featured, published: !!m.published, sort_order: m.sort_order ?? 0,
  };
  if (isDemo) {
    const s = demoLoad();
    if (m.id) { const i = s.murals.findIndex((x) => x.id === m.id); s.murals[i] = { ...s.murals[i], ...row }; }
    else s.murals.push({ id: uid(), ...row, sort_order: Math.max(0, ...s.murals.map((x) => x.sort_order)) + 1 });
    demoSave(s); return;
  }
  const c = await sb();
  if (m.id) check(await c.from('murals').update(row).eq('id', m.id));
  else {
    const all = check(await c.from('murals').select('sort_order').order('sort_order', { ascending: false }).limit(1));
    row.sort_order = (all[0]?.sort_order || 0) + 1;
    check(await c.from('murals').insert(row));
  }
}
export async function deleteMural(m) {
  if (isDemo) { const s = demoLoad(); s.murals = s.murals.filter((x) => x.id !== m.id); demoSave(s); return; }
  const c = await sb();
  check(await c.from('murals').delete().eq('id', m.id));
  await removeImages(m.images || []);
}

// ---------- process steps ----------
export async function listSteps() {
  if (isDemo) return demoLoad().steps.sort(bySort);
  const c = await sb();
  return check(await c.from('process_steps').select('*').order('sort_order'));
}
export async function saveStep(st) {
  const row = { title: st.title, body: st.body || '', sort_order: st.sort_order ?? 0 };
  if (isDemo) {
    const s = demoLoad();
    if (st.id) { const i = s.steps.findIndex((x) => x.id === st.id); s.steps[i] = { ...s.steps[i], ...row }; }
    else s.steps.push({ id: uid(), ...row });
    demoSave(s); return;
  }
  const c = await sb();
  if (st.id) check(await c.from('process_steps').update(row).eq('id', st.id));
  else check(await c.from('process_steps').insert(row));
}
export async function deleteStep(id) {
  if (isDemo) { const s = demoLoad(); s.steps = s.steps.filter((x) => x.id !== id); demoSave(s); return; }
  const c = await sb();
  check(await c.from('process_steps').delete().eq('id', id));
}

// Set sort_order = position for a list of {id} in a table ('murals' | 'process_steps')
export async function reorder(table, ids) {
  if (isDemo) {
    const s = demoLoad(); const key = table === 'murals' ? 'murals' : 'steps';
    ids.forEach((id, i) => { const x = s[key].find((y) => y.id === id); if (x) x.sort_order = i + 1; });
    demoSave(s); return;
  }
  const c = await sb();
  await Promise.all(ids.map((id, i) => c.from(table).update({ sort_order: i + 1 }).eq('id', id).then(check)));
}

// ---------- enquiries ----------
export async function submitEnquiry({ name, email, message }) {
  if (isDemo) {
    const s = demoLoad();
    s.enquiries.unshift({ id: uid(), name, email, message, status: 'new', created_at: new Date().toISOString() });
    demoSave(s); return;
  }
  const c = await sb();
  check(await c.from('enquiries').insert({ name, email, message }));
}
export async function listEnquiries() {
  if (isDemo) return demoLoad().enquiries;
  const c = await sb();
  return check(await c.from('enquiries').select('*').order('created_at', { ascending: false }));
}
export async function setEnquiryStatus(id, status) {
  if (isDemo) { const s = demoLoad(); const e = s.enquiries.find((x) => x.id === id); if (e) e.status = status; demoSave(s); return; }
  const c = await sb();
  check(await c.from('enquiries').update({ status }).eq('id', id));
}
export async function deleteEnquiry(id) {
  if (isDemo) { const s = demoLoad(); s.enquiries = s.enquiries.filter((x) => x.id !== id); demoSave(s); return; }
  const c = await sb();
  check(await c.from('enquiries').delete().eq('id', id));
}

// ---------- images ----------
// Resizes in the browser before upload so phone photos don't slow the site down.
async function resize(file, max) {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return { blob: file, ext: (file.name.split('.').pop() || 'img').toLowerCase(), type: file.type };
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * scale); canvas.height = Math.round(bmp.height * scale);
  canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.85));
  return { blob, ext: 'jpg', type: 'image/jpeg' };
}
export async function uploadImage(file) {
  if (isDemo) {
    const { blob } = await resize(file, 1000);
    return await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(blob); });
  }
  const { blob, ext, type } = await resize(file, 2200);
  const c = await sb();
  const path = `${new Date().getFullYear()}/${uid()}.${ext}`;
  check(await c.storage.from(BUCKET).upload(path, blob, { contentType: type, cacheControl: '31536000' }));
  return c.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
}
export async function removeImages(urls) {
  if (isDemo || !urls.length) return;
  const marker = `/storage/v1/object/public/${BUCKET}/`;
  const paths = urls.filter((u) => u && u.includes(marker)).map((u) => decodeURIComponent(u.split(marker)[1]));
  if (!paths.length) return;
  try { const c = await sb(); await c.storage.from(BUCKET).remove(paths); } catch (e) { console.warn('Could not remove images', e); }
}

// ---------- auth (admin) ----------
const DEMO_AUTH = 'ka-demo-auth';
export async function currentUser() {
  if (isDemo) return sessionStorage.getItem(DEMO_AUTH) ? { email: sessionStorage.getItem(DEMO_AUTH) } : null;
  const c = await sb();
  const { data } = await c.auth.getSession();
  return data.session?.user || null;
}
export async function isAdmin(user) {
  if (isDemo) return !!user;
  const c = await sb();
  const rows = check(await c.from('admins').select('user_id').eq('user_id', user.id));
  return rows.length > 0;
}
export async function signIn(email, password) {
  if (isDemo) { sessionStorage.setItem(DEMO_AUTH, email || 'demo'); return { email }; }
  const c = await sb();
  return check(await c.auth.signInWithPassword({ email, password })).user;
}
export async function signOut() {
  if (isDemo) { sessionStorage.removeItem(DEMO_AUTH); return; }
  const c = await sb(); await c.auth.signOut();
}
export async function sendReset(email) {
  if (isDemo) return;
  const c = await sb();
  check(await c.auth.resetPasswordForEmail(email, { redirectTo: location.origin + '/admin/' }));
}
export async function setPassword(password) {
  if (isDemo) return;
  const c = await sb();
  check(await c.auth.updateUser({ password }));
}
export async function onRecovery(cb) {
  if (isDemo) return;
  const c = await sb();
  c.auth.onAuthStateChange((event) => { if (event === 'PASSWORD_RECOVERY') cb(); });
}
export function resetDemo() { localStorage.removeItem(DEMO_KEY); }
