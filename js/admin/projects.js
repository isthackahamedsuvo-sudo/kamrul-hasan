// Projects + categories editor UI. State lives in Store.data ({categories, items}).
const Store = { data: null, sha: null, editing: -1 };
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function renderCats() {
  const el = document.getElementById('cats');
  el.innerHTML = Store.data.categories.map((c, i) => `
    <div class="item"><div style="flex:1"><input data-cat="${i}" value="${esc(c.label)}"><small>id: ${esc(c.id)}</small></div>
    ${c.id === 'all' ? '' : `<button class="danger sm" onclick="delCat(${i})">Delete</button>`}</div>`).join('');
  el.querySelectorAll('[data-cat]').forEach(inp => inp.oninput = () => Store.data.categories[inp.dataset.cat].label = inp.value);
}
function addCat() {
  const label = prompt('Category name?'); if (!label) return;
  const id = label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'cat' + Date.now();
  Store.data.categories.push({ id, label }); renderCats(); renderList();
}
function delCat(i) {
  if (confirm('Delete this category? Projects keep their data but will not show under it.')) { Store.data.categories.splice(i, 1); renderCats(); }
}
function catLabel(id) { return (Store.data.categories.find(c => c.id === id) || {}).label || id; }
function renderStats() {
  const d = Store.data, withImg = d.items.filter(i => i.image).length;
  document.getElementById('stats').innerHTML = [['Projects', d.items.length], ['Categories', d.categories.length - 1], ['With cover photo', withImg]]
    .map(([l, n]) => `<div class="stat"><b>${n}</b><span>${l}</span></div>`).join('');
}
function renderList() {
  renderStats();
  document.getElementById('list').innerHTML = Store.data.items.map((it, i) => `
    <div class="item"><div><b>${esc(it.headline)}</b><br><span class="pill">${esc(catLabel(it.category))}</span> <small>${esc(it.platform)}</small></div>
    <div class="actions"><button class="alt sm" onclick="moveItem(${i},-1)">↑</button><button class="alt sm" onclick="moveItem(${i},1)">↓</button>
    <button class="sm" onclick="editItem(${i})">Edit</button><button class="danger sm" onclick="delItem(${i})">Delete</button></div></div>`).join('') || '<small>No projects yet.</small>';
}
function moveItem(i, d) {
  const a = Store.data.items, j = i + d; if (j < 0 || j >= a.length) return;
  [a[i], a[j]] = [a[j], a[i]]; renderList();
}
function delItem(i) { if (confirm('Delete this project?')) { Store.data.items.splice(i, 1); closeEditor(); renderList(); } }
function addItem() {
  Store.data.items.push({ id: 'project-' + Date.now(), category: Store.data.categories[1]?.id || 'all', badge: 'NEW', platform: '', headline: 'New project', context: '', overview: '', deliverables: [], tools: [], image: '' });
  renderList(); editItem(Store.data.items.length - 1);
}
function closeEditor() { Store.editing = -1; document.getElementById('editor').style.display = 'none'; }
function editItem(i) {
  Store.editing = i; const it = Store.data.items[i], ed = document.getElementById('editor');
  const cats = Store.data.categories.filter(c => c.id !== 'all').map(c => `<option value="${esc(c.id)}" ${c.id === it.category ? 'selected' : ''}>${esc(c.label)}</option>`).join('');
  ed.style.display = 'block';
  ed.innerHTML = `<h3>Edit project</h3>
    <label>Headline</label><input id="f-headline" value="${esc(it.headline)}">
    <div class="row"><div><label>Category</label><select id="f-category">${cats}</select></div><div><label>Badge text</label><input id="f-badge" value="${esc(it.badge)}"></div></div>
    <div class="row"><div><label>Sub-title (platform)</label><input id="f-platform" value="${esc(it.platform)}"></div><div><label>Context / years</label><input id="f-context" value="${esc(it.context)}"></div></div>
    <label>Overview</label><textarea id="f-overview">${esc(it.overview)}</textarea>
    <label>Deliverables (one per line)</label><textarea id="f-deliverables">${esc((it.deliverables || []).join('\n'))}</textarea>
    <label>Tools / skills (comma separated)</label><input id="f-tools" value="${esc((it.tools || []).join(', '))}">
    <label>Cover image (replaces the default graphic)</label><input type="file" id="f-file" accept="image/*">
    ${it.image ? `<img class="thumb" src="${it.image.startsWith('http') ? esc(it.image) : '../' + esc(it.image)}"> <button class="alt" onclick="Store.data.items[${i}].image='';editItem(${i})">Remove image</button>` : ''}
    <div class="actions" style="margin-top:14px"><button onclick="applyItem(${i})">Apply</button><button class="alt" onclick="closeEditor()">Cancel</button></div>`;
  ed.scrollIntoView({ behavior: 'smooth' });
}
async function applyItem(i) {
  const it = Store.data.items[i], v = id => document.getElementById(id).value;
  it.headline = v('f-headline'); it.category = v('f-category'); it.badge = v('f-badge'); it.platform = v('f-platform');
  it.context = v('f-context'); it.overview = v('f-overview');
  it.deliverables = v('f-deliverables').split('\n').map(s => s.trim()).filter(Boolean);
  it.tools = v('f-tools').split(',').map(s => s.trim()).filter(Boolean);
  const f = document.getElementById('f-file').files[0];
  if (f) { toast('Uploading image...'); try { it.image = await GH.uploadImage(f); } catch (e) { return toast(e.message); } }
  closeEditor(); renderList(); toast('Applied. Press "Publish changes" to go live.');
}
