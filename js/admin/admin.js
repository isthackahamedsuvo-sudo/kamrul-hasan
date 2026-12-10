// Admin bootstrap: load data, wire buttons, save to GitHub.
Auth.require();
function toast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.style.display = 'block'; clearTimeout(t._h); t._h = setTimeout(() => t.style.display = 'none', 3500); }
async function load() {
  try {
    const f = await GH.getFile("data");
    Store.data = JSON.parse(f.text); Store.sha = f.sha; renderCats(); renderList();
  } catch (e) { if (/401/.test(e.message)) { Auth.logout(); location.replace('../login/'); } else toast(e.message); }
}
async function saveAll() {
  const btn = document.getElementById('save'); btn.disabled = true; btn.textContent = 'Publishing...';
  try {
    Store.sha = await GH.putFile("data", GH.b64(JSON.stringify(Store.data, null, 2) + '\n'), 'Admin: update portfolio content', Store.sha);
    toast('Saved! The website updates in about a minute.');
  } catch (e) { toast(e.message); }
  btn.disabled = false; btn.textContent = 'Publish changes';
}
document.getElementById('save').onclick = saveAll;
document.getElementById('addCat').onclick = addCat;
document.getElementById('addItem').onclick = addItem;
document.getElementById('logout').onclick = () => { Auth.logout(); location.replace('../login/'); };
load();
