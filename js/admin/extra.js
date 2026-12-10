// Extra editors: design gallery, videos, and site-wide text / image / link editing.
const baseEdit = editItem, baseApply = applyItem;
const src = u => /^(https?:|data:)/.test(u) ? u : '../' + u.replace(/^\//, '');

editItem = function (i) {
  baseEdit(i);
  const it = Store.data.items[i], box = document.createElement('div');
  box.innerHTML = `<label>Designs (select several images)</label><input type="file" id="f-gallery" accept="image/*" multiple>
    <div id="g-list">${(it.gallery || []).map(u => `<span data-url="${esc(u)}"><img class="thumb" src="${esc(src(u))}"><button class="danger sm">Remove</button></span>`).join('')}</div>
    <label>Video links, one per line (YouTube, Vimeo, Google Drive, .mp4)</label><textarea id="f-videos">${esc((it.videos || []).join('\n'))}</textarea>`;
  const ed = document.getElementById('editor');
  ed.insertBefore(box, ed.lastElementChild);
  box.querySelectorAll('[data-url] button').forEach(b => b.onclick = () => {
    it.gallery.splice(it.gallery.indexOf(b.parentNode.dataset.url), 1); b.parentNode.remove();
  });
};

applyItem = async function (i) {
  const it = Store.data.items[i];
  it.videos = document.getElementById('f-videos').value.split('\n').map(s => s.trim()).filter(Boolean);
  const input = document.getElementById('f-gallery');
  try {
    for (const f of input.files) { toast('Uploading ' + f.name); (it.gallery = it.gallery || []).push(await GH.uploadImage(f)); }
  } catch (e) { return toast(e.message); }
  input.value = '';
  return baseApply(i);
};

async function loadSite() {
  const doc = new DOMParser().parseFromString(await (await fetch('../index.html', { cache: 'no-store' })).text(), 'text/html');
  doc.querySelectorAll('script,style,svg,#projects-grid,#filter-bar,#project-modal').forEach(e => e.remove());
  const texts = new Set(), walk = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) { const t = walk.currentNode.nodeValue.trim(); if (t) texts.add(t); }
  const attrs = (sel, a) => new Set([...doc.querySelectorAll(sel)].map(e => e.getAttribute(a)));
  const el = document.getElementById('site');
  el.innerHTML = '';
  [['texts', 'Text', texts], ['images', 'Image', attrs('img[src]', 'src')], ['links', 'Link', attrs('a[href]', 'href')]].forEach(([key, title, set]) => {
    const map = Store.data[key] = Store.data[key] || {};
    set.forEach(orig => {
      const row = document.createElement('div');
      row.innerHTML = `<label>${title}: ${esc(orig.slice(0, 80))}</label><textarea rows="2">${esc(map[orig] ?? orig)}</textarea>`;
      const box = row.querySelector('textarea');
      const set1 = v => { if (v === orig) delete map[orig]; else map[orig] = v; };
      box.oninput = () => set1(box.value);
      if (key === 'images') {
        const file = document.createElement('input'); file.type = 'file'; file.accept = 'image/*';
        file.onchange = async () => {
          try { toast('Uploading...'); box.value = await GH.uploadImage(file.files[0]); set1(box.value); toast('Uploaded'); } catch (e) { toast(e.message); }
        };
        row.appendChild(file);
      }
      el.appendChild(row);
    });
  });
}
document.getElementById('loadSite').onclick = () => Store.data && loadSite().catch(e => toast(e.message));
