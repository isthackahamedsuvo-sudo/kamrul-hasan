// Portfolio: loads the live data (/api/portfolio, falling back to data/portfolio.json), renders filters, cards and the detail modal.
// To add/edit work, use the admin panel (/admin) or change data/portfolio.json (optional "image" field shows a photo instead of "graphic").
let portfolioItems = [];
const grid = document.getElementById('projects-grid');

// Escape text coming from the data file so it can never be interpreted as HTML.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function renderPortfolio(filter = 'all') {
  const items = filter === 'all' ? portfolioItems : portfolioItems.filter(i => i.category === filter);
  grid.innerHTML = items.map(item => `
    <article
      onclick="openModal('${esc(item.id)}')"
      class="group cursor-pointer rounded-3xl bg-white border border-slate-200/90 p-5 shadow-card hover:shadow-card-hover hover:-translate-y-1 transition-all flex flex-col justify-between"
    >
      <div>
        ${item.image ? `<img src="${esc(item.image)}" alt="${esc(item.headline)}" loading="lazy" class="h-44 w-full rounded-2xl object-cover">` : item.graphic}
        <div class="mt-5 px-1">
          <div class="text-xs font-bold text-brand-indigo mb-1">${esc(item.platform)}</div>
          <h3 class="font-display font-bold text-lg text-slate-900 group-hover:text-brand-indigo transition-colors leading-snug">
            ${esc(item.headline)}
          </h3>
          <p class="text-xs text-slate-500 mt-1.5">${esc(item.context)}</p>
        </div>
      </div>

      <div class="mt-5 pt-4 px-1 border-t border-slate-100 flex items-center justify-between">
        <div class="flex flex-wrap gap-1.5">
          ${(item.tools || []).slice(0, 2).map(t => `<span class="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-semibold">${esc(t)}</span>`).join('')}
        </div>
        <span class="text-xs font-bold text-brand-indigo group-hover:translate-x-0.5 transition-transform">Details &rarr;</span>
      </div>
    </article>
  `).join('');
}

function setActiveFilter(filter) {
  document.querySelectorAll('.filter-btn').forEach(btn => {
    const isMatch = btn.dataset.filter === filter;
    btn.classList.toggle('bg-slate-900', isMatch);
    btn.classList.toggle('text-white', isMatch);
    btn.classList.toggle('bg-white', !isMatch);
    btn.classList.toggle('border', !isMatch);
    btn.classList.toggle('border-slate-200', !isMatch);
    btn.classList.toggle('text-slate-600', !isMatch);
  });
  renderPortfolio(filter);
}

document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => setActiveFilter(btn.dataset.filter));
});

function filterFromService(category) {
  setActiveFilter(category);
}

const modal = document.getElementById('project-modal');
function openModal(id) {
  const item = portfolioItems.find(p => p.id === id);
  if (!item) return;
  document.getElementById('modal-badge').textContent = `${item.badge} • ${item.platform}`;
  document.getElementById('modal-title').textContent = item.headline;
  document.getElementById('modal-body').innerHTML = `
    <div class="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200/80 text-xs font-semibold text-slate-700">
      ${esc(item.context)}
    </div>
    <p>${esc(item.overview)}</p>
    <div>
      <h4 class="font-display font-bold text-xs uppercase tracking-wider text-slate-900 mb-2">Key Deliverables &amp; Highlights</h4>
      <ul class="list-disc pl-5 space-y-1.5">
        ${(item.deliverables || []).map(d => `<li>${esc(d)}</li>`).join('')}
      </ul>
    </div>
    <div>
      <h4 class="font-display font-bold text-xs uppercase tracking-wider text-slate-900 mb-2">Software &amp; Design Skills</h4>
      <div class="flex flex-wrap gap-1.5">
        ${(item.tools || []).map(t => `<span class="px-3 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-brand-indigo">${esc(t)}</span>`).join('')}
      </div>
    </div>
  `;
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  modal.classList.add('hidden');
  modal.classList.remove('flex');
  document.body.style.overflow = '';
}

modal.addEventListener('click', (e) => {
  if (e.target === modal) closeModal();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !modal.classList.contains('hidden')) closeModal();
});


async function initPortfolio() {
  try {
    let res = await fetch('/api/portfolio', { cache: 'no-store' }).catch(() => null);
    if (!res || !res.ok) res = await fetch('data/portfolio.json', { cache: 'no-cache' });
    const data = await res.json();
    portfolioItems = data.items;
    renderFilters(data.categories);
    renderPortfolio('all');
  } catch (err) {
    grid.innerHTML = '<p class="text-sm text-slate-500 col-span-full">Portfolio could not be loaded. Please open the site through a web server.</p>';
  }
}

function renderFilters(categories) {
  document.getElementById('filter-bar').innerHTML = categories.map(c => `<button data-filter="${esc(c.id)}" class="filter-btn px-4 py-2 rounded-full text-xs font-semibold transition-colors ${c.id === 'all' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-600 hover:text-brand-indigo'}">${esc(c.label)}</button>`).join('');
  document.querySelectorAll('.filter-btn').forEach(btn => btn.addEventListener('click', () => setActiveFilter(btn.dataset.filter)));
}

initPortfolio();
