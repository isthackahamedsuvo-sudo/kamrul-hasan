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
    if (window.applySiteContent) applySiteContent(data); // text sections from the admin panel
    applyProfileSettings(data);
    portfolioItems = data.items;
    renderFilters(data.categories);
    renderPortfolio('all');
  } catch (err) {
    grid.innerHTML = '<p class="text-sm text-slate-500 col-span-full">Portfolio could not be loaded. Please open the site through a web server.</p>';
  }
}

/* ---- Text sections edited in the admin panel ---- */
// Applies the text sections saved in the admin panel (data.site.*) to the live page.
// Called from js/portfolio.js as applySiteContent(data). A section that has no saved data is left exactly as written in index.html.
(function () {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rich = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<strong class="text-slate-900 font-semibold">$1</strong>');
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const str = v => (typeof v === 'string' ? v.trim() : '');
  const rowsOf = o => (o && Array.isArray(o.rows) ? o.rows.filter(r => r && typeof r === 'object') : null);
  const setText = (el, v) => { v = str(v); if (el && v) el.textContent = v; };
  const safeUrl = u => { u = str(u); if (!u) return ''; if (/^(https?:)?\/\//i.test(u)) return u.replace(/^\/\//, 'https://'); return /^[\w.-]+\.[a-z]{2,}/i.test(u) ? 'https://' + u : ''; };
  const digits = s => String(s || '').replace(/[^\d+]/g, '');

  function header(h) {
    if (!h) return;
    setText($('header a.group span'), h.brand);
    setText($('header a[href="#contact"] span'), h.button);
    setText($('footer p:last-child'), h.footer);
  }

  function hero(h) {
    if (!h) return;
    setText($('.khk-copy h1 em'), h.name);
    setText($('.khk-copy h1 span'), h.role);
    const pill = $('.khk-pill');
    if (pill && str(h.badge)) { const t = [...pill.childNodes].find(n => n.nodeType === 3); if (t) t.nodeValue = h.badge; else pill.append(h.badge); }
    const sub = $('.khk-sub');
    if (sub && str(h.description)) { const t = [...sub.childNodes].find(n => n.nodeType === 3 && n.nodeValue.trim()); if (t) t.nodeValue = h.description; }
    const tools = rowsOf(h);
    const box = $('.khk-tools');
    if (box && tools) box.innerHTML = tools.filter(r => str(r.tool)).map(r => `<span>${esc(r.tool)}</span>`).join('');
  }

  function about(a, stats, exp, edu) {
    const sec = $('#about'); if (!sec) return;
    if (a) {
      setText($('h2', sec), a.heading);
      if (str(a.story)) {
        const skills = $('.flex.flex-wrap.gap-2.pt-1', sec);
        $$('p.text-slate-600.leading-relaxed.text-base', sec).forEach(p => p.remove());
        const paras = a.story.split(/\n\s*\n/).map(s => s.trim()).filter(Boolean);
        if (skills) skills.insertAdjacentHTML('beforebegin', paras.map(p => `<p class="text-slate-600 leading-relaxed text-base">${rich(p)}</p>`).join(''));
      }
      const sk = rowsOf(a), box = $('.flex.flex-wrap.gap-2.pt-1', sec);
      if (sk && box) box.innerHTML = sk.filter(r => str(r.skill)).map(r => `<span class="px-3.5 py-1.5 rounded-full bg-slate-100 text-slate-800 text-xs font-semibold">${esc(r.skill)}</span>`).join('');
    }
    const st = rowsOf(stats), grid = $('[class*="sm:grid-cols-4"]', sec);
    if (st && grid) {
      const tone = ['text-brand-indigo', 'text-slate-900', 'text-emerald-600', 'text-amber-600'];
      grid.innerHTML = st.map((r, i) => `<div class="p-4 rounded-2xl bg-slate-50 border border-slate-200/80"><div class="font-display font-extrabold text-2xl ${tone[i % 4]}">${esc(r.value)}</div><div class="text-xs font-medium text-slate-600 mt-0.5">${esc(r.label)}</div></div>`).join('');
    }
    const col = $$('.reveal > div', sec)[1];
    if (!col) return;
    const jobs = rowsOf(exp);
    if (jobs) {
      const tone = [['bg-indigo-100 text-brand-indigo', 'text-brand-indigo'], ['bg-emerald-100 text-emerald-700', 'text-emerald-700'], ['bg-amber-100 text-amber-700', 'text-amber-700'], ['bg-rose-100 text-rose-700', 'text-rose-700']];
      const html = jobs.map((r, i) => `<div class="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 hover:border-brand-indigo/40 transition-colors"><div class="flex flex-wrap items-center justify-between gap-2 mb-1.5"><span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold ${tone[i % 4][0]}">${esc(r.date)}</span><span class="text-xs font-semibold text-slate-500">${esc(r.place)}</span></div><h3 class="font-display font-bold text-lg text-slate-900">${esc(r.title)}</h3><p class="text-sm font-semibold ${tone[i % 4][1]} mb-2">${esc(r.company)}</p><p class="text-xs sm:text-sm text-slate-600 leading-relaxed">${esc(r.details)}</p></div>`).join('');
      $$(':scope > .bg-slate-50', col).forEach(n => n.remove());
      col.insertAdjacentHTML('afterbegin', html);
    }
    const degrees = rowsOf(edu);
    if (edu && degrees) {
      const card = $(':scope > .bg-gradient-to-br', col);
      const chips = Array.isArray(edu.credentials) ? edu.credentials.filter(Boolean) : [];
      const html = `<div class="p-6 rounded-2xl bg-gradient-to-br from-indigo-50/80 to-violet-50/60 border border-indigo-100"><div class="flex items-center justify-between gap-2 mb-1"><span class="text-xs font-bold uppercase tracking-wider text-brand-indigo">Education &amp; Credentials</span><span class="text-xs font-semibold text-slate-600">${esc(edu.cgpa)}</span></div>${degrees.map(r => `<h3 class="font-display font-bold text-base text-slate-900 mt-1">${esc(r.degree)}</h3><p class="text-xs text-slate-600 mt-0.5">${esc(r.institute)}</p>`).join('')}${chips.length ? `<div class="mt-3 pt-3 border-t border-indigo-200/60 flex flex-wrap gap-2 text-[11px] font-semibold text-slate-700">${chips.map(c => `<span class="px-2.5 py-1 rounded-lg bg-white/90 border border-indigo-100">${esc(c)}</span>`).join('')}</div>` : ''}</div>`;
      if (card) card.outerHTML = html; else col.insertAdjacentHTML('beforeend', html);
    }
  }

  const SVC = [
    ['indigo-50', 'text-brand-indigo', 'group-hover:bg-brand-indigo', 'indigo-200', '<path d="M12 19l7-7 3 3-7 7-3-3z"></path><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18l5-5z"></path><circle cx="11" cy="11" r="2"></circle>'],
    ['rose-50', 'text-rose-600', 'group-hover:bg-rose-600', 'rose-200', '<rect x="3" y="3" width="18" height="18" rx="3"></rect><circle cx="8.5" cy="8.5" r="1.5"></circle><polyline points="21 15 16 10 5 21"></polyline>'],
    ['violet-50', 'text-brand-violet', 'group-hover:bg-brand-violet', 'violet-200', '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path>'],
    ['blue-50', 'text-blue-600', 'group-hover:bg-blue-600', 'blue-200', '<polygon points="23 7 16 12 23 17 23 7"></polygon><rect x="1" y="5" width="15" height="14" rx="2"></rect>'],
    ['emerald-50', 'text-emerald-600', 'group-hover:bg-emerald-600', 'emerald-200', '<rect x="3" y="3" width="18" height="18" rx="2"></rect><path d="M3 9h18"></path><path d="M9 21V9"></path>'],
    ['amber-50', 'text-amber-600', 'group-hover:bg-amber-500', 'amber-200', '<path d="M22 10v6M2 10l10-5 10 5-10 5z"></path><path d="M6 12v5c3 3 9 3 12 0v-5"></path>']
  ];

  function head(sec, d) {
    if (!sec || !d) return;
    setText($('h2', sec), d.heading);
    setText($('.reveal p', sec), d.intro);
  }

  function services(s) {
    const sec = $('#services'); if (!sec || !s) return;
    head(sec, s);
    const list = rowsOf(s), grid = $('.grid', sec);
    if (!list || !grid) return;
    grid.innerHTML = list.map((r, i) => {
      const c = SVC[i % SVC.length], n = String(i + 1).padStart(2, '0');
      return `<div class="reveal group rounded-3xl bg-white border border-slate-200/90 p-7 shadow-card hover:shadow-card-hover hover:-translate-y-1 transition-all flex flex-col justify-between visible"><div><div class="flex items-center justify-between mb-6"><div class="w-12 h-12 rounded-2xl bg-${c[0]} ${c[1]} flex items-center justify-center ${c[2]} group-hover:text-white transition-colors"><svg class="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">${c[4]}</svg></div><span class="font-display font-extrabold text-2xl text-slate-200 group-hover:text-${c[3]} transition-colors">${n}</span></div><h3 class="font-display font-bold text-xl text-slate-900 mb-2.5">${esc(r.title)}</h3><p class="text-sm text-slate-600 leading-relaxed mb-6">${esc(r.description)}</p></div><a href="#portfolio" data-cat="${esc(/^[\w-]+$/.test(r.category || '') ? r.category : '')}" class="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-indigo group-hover:gap-2.5 transition-all"><span>See my work</span><span aria-hidden="true">→</span></a></div>`;
    }).join('');
    $$('a[data-cat]', grid).forEach(a => a.addEventListener('click', () => { if (a.dataset.cat && typeof filterFromService === 'function') filterFromService(a.dataset.cat); }));
  }

  function process(p) {
    // The process section has no id in index.html, so find it and give it one (the admin's show/hide switch needs it).
    const sec = $('#process') || $$('main > section').find(x => !x.id && /how i work/i.test(x.textContent));
    if (sec && !sec.id) sec.id = 'process';
    if (!sec || !p) return;
    head(sec, p);
    const list = rowsOf(p), grid = $('.grid', sec);
    if (!list || !grid) return;
    const bg = ['bg-brand-indigo', 'bg-brand-violet', 'bg-rose-500', 'bg-emerald-600'];
    grid.innerHTML = list.map((r, i) => `<div class="reveal rounded-3xl bg-slate-50 border border-slate-200/80 p-6 relative visible"><div class="w-10 h-10 rounded-full ${bg[i % 4]} text-white font-display font-extrabold text-sm flex items-center justify-center mb-5 shadow-sm">${String(i + 1).padStart(2, '0')}</div><h3 class="font-display font-bold text-lg text-slate-900 mb-2">${esc(r.step)}</h3><p class="text-sm text-slate-600 leading-relaxed">${esc(r.description)}</p></div>`).join('');
  }

  function contact(c) {
    if (!c) return;
    const phone = str(c.phone), email = /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(str(c.email)) ? str(c.email) : '';
    const wa = digits(c.whatsapp).replace(/^\+/, ''), li = safeUrl(c.linkedin);
    const sec = $('#contact');
    if (sec) {
      setText($('.lg\\:col-span-5 p', sec), c.intro);
      const items = $$('.space-y-4 > *', sec);
      const label = n => n && $('.font-display', n);
      if (phone && items[0]) { items[0].href = 'tel:' + digits(phone); setText(label(items[0]), phone); }
      if (email && items[1]) setText(label(items[1]), email);
      if (li && items[2]) { items[2].href = li; setText(label(items[2]), str(c.linkedin).replace(/^https?:\/\//i, '').replace(/\/$/, '')); }
      if (items[3]) setText(label(items[3]), c.address);
    }
    const info = $('.khk-info');
    if (info) {
      if (phone) { const a = $('a[href^="tel:"]', info); if (a) { a.href = 'tel:' + digits(phone); a.textContent = phone; } }
      if (email) setText($('button', info), email);
    }
    if (wa) { const w = $('.khk-wa'); if (w) w.href = 'https://wa.me/' + wa; }
    if (email) {
      window.copyEmail = function () {
        const done = () => typeof showToast === 'function' && showToast('Copied ' + email);
        if (navigator.clipboard) navigator.clipboard.writeText(email).then(done, () => typeof showToast === 'function' && showToast('Email: ' + email));
        else typeof showToast === 'function' && showToast('Email: ' + email);
      };
      window.handleContactSubmit = function (e) {
        e.preventDefault();
        const v = id => document.getElementById(id).value.trim();
        const name = v('sender-name'), from = v('sender-email'), tel = v('sender-phone'), msg = v('sender-message');
        const subject = encodeURIComponent('Graphic Design Inquiry from ' + name);
        const body = encodeURIComponent(`Name: ${name}\nEmail: ${from}\nPhone: ${tel || 'N/A'}\n\nMessage:\n${msg}`);
        if (typeof showToast === 'function') showToast(`Thank you, ${name}! Preparing your message...`);
        setTimeout(() => { window.location.href = `mailto:${email}?subject=${subject}&body=${body}`; }, 500);
        e.target.reset();
      };
    }
  }

  window.applySiteContent = function (data) {
    const s = (data && data.site) || {};
    try {
      header(s.header); hero(s.hero); about(s.about, s.stats, s.experience, s.education);
      services(s.services); process(s.process); contact(s.contact);
    } catch (err) { console.error('Site content could not be applied', err); }
  };
})();

initPortfolio();
