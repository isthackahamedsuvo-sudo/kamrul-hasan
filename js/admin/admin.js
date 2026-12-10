// Admin bootstrap: load data, wire buttons, publish through /api/save.
Auth.require();
function toast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.style.display = 'block'; clearTimeout(t._h); t._h = setTimeout(() => t.style.display = 'none', 3500); }

// Used to warn about unpublished changes. Empty site-edit maps do not count as a change.
const snapshot = () => JSON.stringify(Store.data, (k, v) => ['texts', 'images', 'links'].includes(k) && v && !Object.keys(v).length ? undefined : v);
let published = '';

// Moving a project while its editor is open would save the edits into the wrong project.
const baseMove = moveItem;
moveItem = (i, d) => Store.editing >= 0 ? toast('Press Apply or Cancel in the editor first') : baseMove(i, d);

// Keep the project list and progress card in step with category changes.
const baseCats = renderCats;
renderCats = () => {
  baseCats();
  document.querySelectorAll('[data-cat]').forEach(inp => inp.onchange = () => renderList());
};
const baseDelCat = delCat;
delCat = i => { baseDelCat(i); renderList(); };

async function load() {
  try {
    const f = await GH.getFile();
    Store.data = JSON.parse(f.text); published = snapshot(); renderCats(); renderList();
  } catch (e) { if (/401/.test(e.message)) { Auth.logout(); location.replace('../login/'); } else toast(e.message); }
}
async function saveAll() {
  if (!Store.data) return toast('Data has not loaded. Refresh the page.');
  if (Store.editing >= 0) return toast('Press Apply or Cancel in the project editor first');
  const btn = document.getElementById('save'); btn.disabled = true; btn.textContent = 'Publishing...';
  try {
    const sent = snapshot();
    await GH.putFile(JSON.stringify(Store.data, null, 2) + '\n');
    published = sent;
    toast('Saved! The website updates in about a minute.');
  } catch (e) { toast(e.message); }
  btn.disabled = false; btn.textContent = 'Publish changes';
}
addEventListener('beforeunload', e => {
  if (Store.data && Auth.get() && snapshot() !== published) { e.preventDefault(); e.returnValue = ''; }
});
document.getElementById('save').onclick = saveAll;
document.getElementById('addCat').onclick = () => addCat();
document.getElementById('addItem').onclick = () => addItem();
document.getElementById('logout').onclick = () => { Auth.logout(); location.replace('../login/'); };
load();
