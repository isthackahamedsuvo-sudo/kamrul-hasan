// Data and images live in Supabase. (The name GH is kept so the other admin scripts do not change.)
const GH = {
  async call(path, options = {}) {
    const headers = { apikey: SB_KEY, Authorization: 'Bearer ' + await Auth.token(), ...options.headers };
    const r = await fetch(SB_URL + path, { ...options, headers });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(r.status === 401 ? '401 session expired' : j.message || 'Request failed (' + r.status + ')');
    return j;
  },
  async getFile() {
    const rows = await this.call('/rest/v1/portfolio?id=eq.1&select=data');
    if (rows.length) return { text: JSON.stringify(rows[0].data) };
    // First run: start from the data the site shows now. The first Publish copies it into Supabase.
    const r = await fetch('/api/portfolio', { cache: 'no-store' });
    if (!r.ok) throw new Error('Could not load the current site data');
    return { text: await r.text() };
  },
  putFile(text) {
    return this.call('/rest/v1/portfolio', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=representation' },
      body: JSON.stringify({ id: 1, data: JSON.parse(text), updated_at: new Date().toISOString() })
    });
  },
  // Resize big photos in the browser (max 1600px JPEG) so uploads stay small.
  async resize(file) {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Not a readable image')); i.src = URL.createObjectURL(file); });
    const k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); // transparent PNGs get white, not black
    x.drawImage(img, 0, 0, c.width, c.height);
    return new Promise(res => c.toBlob(res, 'image/jpeg', 0.85));
  },
  async uploadImage(file) {
    const name = Date.now() + '-' + file.name.toLowerCase().replace(/\.[^.]+$/, '').replace(/[^a-z0-9]+/g, '-').slice(0, 40) + '.jpg';
    await this.call('/storage/v1/object/media/' + name, { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: await this.resize(file) });
    return SB_URL + '/storage/v1/object/public/media/' + name;
  }
};
