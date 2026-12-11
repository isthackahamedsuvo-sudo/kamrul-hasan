// Loads live data (/api/portfolio, falling back to data/portfolio.json), applies site edits, renders filters, cards and the modal.
let portfolioItems = [];
const grid = document.getElementById('projects-grid');
const modal = document.getElementById('project-modal');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function renderPortfolio(filter = 'all') {
  const items = filter === 'all' ? portfolioItems : portfolioItems.filter(i => i.category === filter);
  grid.innerHTML = items.map(item => {
    const cover = item.image || (item.gallery || [])[0];
    return `
    <article onclick="openModal('${esc(item.id)}')" class="group cursor-pointer rounded-3xl bg-white border border-slate-200/90 p-5 shadow-card hover:shadow-card-hover hover:-translate-y-1 transition-all flex flex-col justify-between">
      <div>
        ${cover ? `<img src="${esc(cover)}" alt="${esc(item.headline)}" loading="lazy" class="h-44 w-full rounded-2xl object-cover">` : item.graphic || '<div class="h-44 w-full rounded-2xl bg-slate-100"></div>'}
        <div class="mt-5 px-1">
          <div class="text-xs font-bold text-brand-indigo mb-1">${esc(item.platform)}</div>
          <h3 class="font-display font-bold text-lg text-slate-900 group-hover:text-brand-indigo transition-colors leading-snug">${esc(item.headline)}</h3>
          <p class="text-xs text-slate-500 mt-1.5">${esc(item.context)}</p>
        </div>
      </div>
      <div class="mt-5 pt-4 px-1 border-t border-slate-100 flex items-center justify-between">
        <div class="flex flex-wrap gap-1.5">${(item.tools || []).slice(0, 2).map(t => `<span class="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold">${esc(t)}</span>`).join('')}</div>
        <span class="text-xs font-bold text-brand-indigo">Details &rarr;</span>
      </div>
    </article>`;
  }).join('');
}

function setActiveFilter(filter) {
  document.querySelectorAll('.filter-btn').forEach(btn => {
    const on = btn.dataset.filter === filter;
    btn.classList.toggle('bg-slate-900', on);
    btn.classList.toggle('text-white', on);
    ['bg-white', 'border', 'border-slate-200', 'text-slate-600'].forEach(c => btn.classList.toggle(c, !on));
  });
  renderPortfolio(filter);
}
function filterFromService(category) { setActiveFilter(category); }

function videoHtml(url) {
  let m;
  const frame = s => `<iframe src="${s}" class="w-full rounded-xl" style="aspect-ratio:16/9" allow="fullscreen; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
  if ((m = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/))([\w-]{11})/))) return frame('https://www.youtube.com/embed/' + m[1]);
  if ((m = url.match(/vimeo\.com\/(\d+)/))) return frame('https://player.vimeo.com/video/' + m[1]);
  if ((m = url.match(/drive\.google\.com\/file\/d\/([\w-]+)/))) return frame('https://drive.google.com/file/d/' + m[1] + '/preview');
  if (!/^https:\/\//.test(url)) return '';
  if (/\.(mp4|webm)(\?|$)/i.test(url)) return `<video src="${esc(url)}" controls class="w-full rounded-xl"></video>`;
  return `<a href="${esc(url)}" target="_blank" rel="noopener" class="text-brand-indigo underline">Watch video</a>`;
}

function openModal(id) {
  const item = portfolioItems.find(p => p.id === id);
  if (!item) return;
  document.getElementById('modal-badge').textContent = `${item.badge} • ${item.platform}`;
  document.getElementById('modal-title').textContent = item.headline;
  const body = document.getElementById('modal-body');
  body.style.maxHeight = '65vh';
  body.style.overflowY = 'auto';
  body.innerHTML = `
    <div class="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200/80 text-xs font-semibold text-slate-700">${esc(item.context)}</div>
    <p>${esc(item.overview)}</p>
    ${(item.videos || []).map(videoHtml).join('')}
    ${(item.gallery || []).map(u => `<a href="${esc(u)}" target="_blank" rel="noopener" style="display:block"><img src="${esc(u)}" alt="${esc(item.headline)}" loading="lazy" class="w-full rounded-xl"></a>`).join('')}
    <ul class="list-disc pl-5 space-y-1.5">${(item.deliverables || []).map(d => `<li>${esc(d)}</li>`).join('')}</ul>
    <div class="flex flex-wrap gap-1.5">${(item.tools || []).map(t => `<span class="px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-brand-indigo">${esc(t)}</span>`).join('')}</div>`;
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  modal.classList.add('hidden');
  modal.classList.remove('flex');
  document.body.style.overflow = '';
  document.getElementById('modal-body').innerHTML = ''; // stops playing videos
}
modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.classList.contains('hidden')) closeModal(); });

function applySiteEdits({ texts = {}, images = {}, links = {} }) {
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) {
    const node = walk.currentNode, t = node.nodeValue.trim();
    if (own(texts, t)) node.nodeValue = node.nodeValue.replace(t, () => texts[t]);
  }
  document.querySelectorAll('img[src]').forEach(e => { const k = e.getAttribute('src'); if (own(images, k)) e.src = images[k]; });
  document.querySelectorAll('a[href]').forEach(e => {
    const k = e.getAttribute('href');
    if (own(links, k) && !/^\s*javascript:/i.test(links[k])) e.setAttribute('href', links[k]);
  });
}

// Profile photo, CV button, accent colour and hidden sections set in the admin panel.
function applyProfileSettings({ photo, cv, color, hidden = [] }) {
  if (/^https:\/\//.test(photo || '')) {
    const show = () => {
      document.querySelectorAll('.khk-av').forEach(e => { e.style.backgroundImage = `url("${photo}")`; e.textContent = ''; });
      const hero = document.getElementById('hero-photo');
      if (hero) { hero.hidden = false; hero.className = 'khk-photo'; hero.innerHTML = `<img src="${esc(photo)}" alt="Md. Kamrul Hasan Khan">`; }
    };
    show();
    setTimeout(show, 1500); // the page's own photo script may run after us
  }
  // When a CV is uploaded, the hero's second button becomes the CV download (it replaces "Let's talk").
  // With no CV, "Let's talk" stays as it is.
  const cta = document.querySelector('.khk-cta');
  if (cta && /^https:\/\//.test(cv || '')) {
    cta.querySelector('a.g')?.remove();
    cta.insertAdjacentHTML('beforeend', `<a class="g" href="${esc(cv)}" target="_blank" rel="noopener">⬇ Download CV</a>`);
  }
  if (/^#[0-9a-f]{6}$/i.test(color || '')) {
    const style = document.createElement('style');
    style.textContent = `.text-brand-indigo,.khk-copy h1 em,.khk-stat b{color:${color}!important}.bg-brand-indigo,.khk-cta .p,.khk-chip{background:${color}!important}.khk-frame{border-color:${color}}`;
    document.head.appendChild(style);
  }
  hidden.filter(id => /^[a-z]+$/.test(id)).forEach(id => document.querySelectorAll(`section#${id}, a[href="#${id}"]`).forEach(e => e.style.setProperty('display', 'none', 'important')));
}

function renderFilters(categories) {
  document.getElementById('filter-bar').innerHTML = categories.map(c => `<button data-filter="${esc(c.id)}" class="filter-btn px-4 py-2 rounded-full text-xs font-semibold transition-colors ${c.id === 'all' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:text-brand-indigo'}">${esc(c.label)}</button>`).join('');
  document.querySelectorAll('.filter-btn').forEach(btn => btn.addEventListener('click', () => setActiveFilter(btn.dataset.filter)));
}

async function initPortfolio() {
  try {
    let res = await fetch('/api/portfolio', { cache: 'no-store' }).catch(() => null);
    if (!res || !res.ok) res = await fetch('data/portfolio.json', { cache: 'no-cache' });
    const data = await res.json();
    applySiteEdits(data);
    applyProfileSettings(data);
    portfolioItems = data.items;
    renderFilters(data.categories);
    renderPortfolio('all');
  } catch (err) {
    grid.innerHTML = '<p class="text-sm text-slate-500 col-span-full">Portfolio could not be loaded. Please open the site through a web server.</p>';
  }
}
initPortfolio();
