// Admin bootstrap: load data, wire buttons, publish through /api/save.
Auth.require();
function toast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.style.display = 'block'; clearTimeout(t._h); t._h = setTimeout(() => t.style.display = 'none', 3500); }
async function load() {
  try {
    const f = await GH.getFile();
    Store.data = JSON.parse(f.text); renderCats(); renderList();
  } catch (e) { if (/401/.test(e.message)) { Auth.logout(); location.replace('../login/'); } else toast(e.message); }
}
async function saveAll() {
  const btn = document.getElementById('save'); btn.disabled = true; btn.textContent = 'Publishing...';
  try {
    await GH.putFile(JSON.stringify(Store.data, null, 2) + '\n');
    toast('Saved! The website updates in about a minute.');
  } catch (e) { toast(e.message); }
  btn.disabled = false; btn.textContent = 'Publish changes';
}
document.getElementById('save').onclick = saveAll;
document.getElementById('addCat').onclick = addCat;
document.getElementById('addItem').onclick = addItem;
document.getElementById('logout').onclick = () => { Auth.logout(); location.replace('../login/'); };
load();
