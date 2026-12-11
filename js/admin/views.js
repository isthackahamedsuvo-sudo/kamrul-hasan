// One page per menu item, search boxes, a live "unpublished changes" indicator and the sidebar photo.
document.querySelector('[data-view=profile]').appendChild(document.getElementById('profile'));

function showView() {
  const links = [...document.querySelectorAll('#menu a')];
  const link = links.find(a => a.hash === location.hash) || links[0];
  const name = link.hash.slice(3);
  links.forEach(a => a.classList.toggle('active', a === link));
  document.querySelectorAll('.view').forEach(v => v.hidden = v.dataset.view !== name);
  document.getElementById('title').textContent = link.textContent.slice(2);
  scrollTo(0, 0);
}
addEventListener('hashchange', showView);
showView();

document.querySelectorAll('[data-go]').forEach(b => b.onclick = () => location.hash = 'v-' + b.dataset.go);
document.getElementById('q-new').onclick = () => {
  if (!Store.data) return;
  location.hash = 'v-projects';
  setTimeout(() => addItem(), 50);
};

document.querySelectorAll('[data-search]').forEach(input => {
  const box = document.getElementById(input.dataset.search);
  const filter = () => {
    const q = input.value.trim().toLowerCase();
    [...box.children].forEach(row => {
      const field = row.querySelector('textarea');
      row.style.display = (row.textContent + (field ? field.value : '')).toLowerCase().includes(q) ? '' : 'none';
    });
  };
  input.oninput = filter;
  new MutationObserver(filter).observe(box, { childList: true });
});

// The round "K" in the sidebar becomes the profile photo.
function showAvatar(photo) {
  const logo = document.querySelector('.brand .logo');
  if (logo.dataset.photo === photo) return;
  logo.dataset.photo = photo;
  logo.style.cssText = photo ? `width:48px;height:48px;flex-shrink:0;border-radius:50%;background:url("${encodeURI(photo)}") center 20%/cover` : '';
  logo.textContent = photo ? '' : 'K';
}

setInterval(() => {
  if (!Store.data) return;
  showAvatar(Store.data.photo || '');
  const dirty = snapshot() !== published;
  const state = document.getElementById('state');
  state.textContent = dirty ? '● Unpublished changes' : '✓ Everything is published';
  state.className = dirty ? 'dirty' : '';
}, 800);
