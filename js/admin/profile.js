// Profile photo, CV, accent colour and section visibility.
const profileCard = document.createElement('div');
profileCard.className = 'card';
profileCard.id = 'profile';
document.getElementById('progress').after(profileCard);

function renderProfile() {
  const d = Store.data, hidden = d.hidden || [];
  profileCard.innerHTML = `<h3>Profile, CV and appearance</h3>
    <label>Profile photo</label>${d.photo ? `<img class="thumb" src="${esc(d.photo)}"> <button class="danger sm" data-del="photo">Remove</button>` : ''}<input type="file" id="p-photo" accept="image/*">
    <label>CV (PDF, up to 10 MB)</label>${d.cv ? `<a href="${esc(d.cv)}" target="_blank">View current CV</a> <button class="danger sm" data-del="cv">Remove</button>` : ''}<input type="file" id="p-cv" accept="application/pdf">
    <label>Website accent colour</label><input type="color" id="p-color" value="${esc(d.color || '#d1346f')}">
    <label>Show these sections</label>${['about', 'services', 'portfolio', 'contact'].map(s => `<label><input type="checkbox" data-sec="${s}" ${hidden.includes(s) ? '' : 'checked'} style="width:auto"> ${s}</label>`).join('')}
    <small>Press Publish changes after editing.</small>`;
  const upload = (id, key, send) => document.getElementById(id).onchange = async e => {
    const file = e.target.files[0];
    if (!file) return;
    try { toast('Uploading...'); d[key] = await send(file); renderProfile(); toast('Uploaded. Now press Publish changes.'); } catch (err) { toast(err.message); }
  };
  upload('p-photo', 'photo', f => GH.uploadImage(f));
  upload('p-cv', 'cv', async f => {
    if (f.type !== 'application/pdf') throw new Error('Choose a PDF file');
    const name = Date.now() + '-cv.pdf';
    await GH.call('/storage/v1/object/media/' + name, { method: 'POST', headers: { 'Content-Type': 'application/pdf' }, body: f });
    return SB_URL + '/storage/v1/object/public/media/' + name;
  });
  profileCard.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { delete d[b.dataset.del]; renderProfile(); });
  document.getElementById('p-color').onchange = e => d.color = e.target.value;
  profileCard.querySelectorAll('[data-sec]').forEach(c => c.onchange = () => {
    d.hidden = [...profileCard.querySelectorAll('[data-sec]')].filter(x => !x.checked).map(x => x.dataset.sec);
  });
}
const statsBeforeProfile = renderStats;
renderStats = function () { statsBeforeProfile(); renderProfile(); };
