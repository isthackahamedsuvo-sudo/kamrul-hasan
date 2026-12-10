// Dashboard: progress card, and one tile per section found on the website.
const baseStats = renderStats;
renderStats = function () {
  baseStats();
  const items = Store.data.items;
  const checks = [
    ['3+ projects', items.length >= 3],
    ['Project designs', items.some(i => (i.gallery || []).length)],
    ['Project video', items.some(i => (i.videos || []).length)],
    ['All overviews', items.length > 0 && items.every(i => i.overview)],
    ['Categories', Store.data.categories.length > 1]
  ];
  const done = checks.filter(c => c[1]).length, pct = Math.round(done / checks.length * 100);
  document.getElementById('progress').innerHTML = `<div class="ring" style="background:conic-gradient(var(--brand) ${pct}%,var(--soft) 0)"><b>${pct}%</b></div>
    <div><h3>Portfolio progress</h3><small>${done} of ${checks.length} done</small></div>
    <div class="checks">${checks.map(([l, ok]) => `<span class="${ok ? '' : 'todo'}">${ok ? '✓' : '+'} ${l}</span>`).join('')}</div>`;
};

async function editSection(section) {
  if (!Store.data) return;
  try {
    if (!document.getElementById('site').children.length) await loadSite();
    const wanted = new Set(), walk = document.createTreeWalker(section, NodeFilter.SHOW_TEXT);
    const add = (type, v) => wanted.add(type + ': ' + v.slice(0, 80));
    while (walk.nextNode()) add('Text', walk.currentNode.nodeValue.trim());
    section.querySelectorAll('img[src]').forEach(e => add('Image', e.getAttribute('src')));
    section.querySelectorAll('a[href]').forEach(e => add('Link', e.getAttribute('href')));
    [...document.getElementById('site').children].forEach(row => row.hidden = !wanted.has(row.querySelector('label').textContent));
    document.getElementById('sitecard').scrollIntoView({ behavior: 'smooth' });
  } catch (e) { toast(e.message); }
}
document.getElementById('loadSite').addEventListener('click', () => {
  if (Store.data) loadSite().catch(e => toast(e.message));
});

(async () => {
  const html = await (await fetch('../index.html', { cache: 'no-store' })).text();
  const doc = new DOMParser().parseFromString(html, 'text/html');
  doc.querySelectorAll('script,style,svg,#projects-grid,#filter-bar,#project-modal').forEach(e => e.remove());
  doc.querySelectorAll('body > header, body > nav, section[id], body > footer').forEach(section => {
    const name = (section.id || section.tagName.toLowerCase()).replace(/[-_]/g, ' ');
    const link = document.createElement('a');
    link.textContent = name;
    link.onclick = () => editSection(section);
    document.getElementById('pages').appendChild(link);
    const tile = document.createElement('button');
    tile.className = 'tile';
    tile.innerHTML = '<i>✎</i>';
    tile.append(name);
    tile.onclick = () => editSection(section);
    document.getElementById('tiles').appendChild(tile);
  });
})().catch(() => toast('Could not read the website sections'));
