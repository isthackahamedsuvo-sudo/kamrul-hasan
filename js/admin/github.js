// Talks to our own /api/* functions (the GitHub token stays on the server).
const GH = {
  async call(url, body) {
    const r = await fetch(url, { method: body ? 'POST' : 'GET', headers: { Authorization: 'Bearer ' + Auth.get(), 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(r.status === 401 ? '401 session expired' : j.error || 'Request failed (' + r.status + ')');
    return j;
  },
  b64(str) { return str; },
  getFile() { return this.call('/api/data'); },
  async putFile(path, text, message, sha) { return (await this.call('/api/save', { text, sha })).sha; },
  // Resize big photos in the browser (max 1600px JPEG) so uploads stay small.
  async resize(file) {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = URL.createObjectURL(file); });
    const k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.85).split(',')[1];
  },
  async uploadImage(file) {
    const name = Date.now() + '-' + file.name.toLowerCase().replace(/\.[^.]+$/, '').replace(/[^a-z0-9]+/g, '-').slice(0, 40) + '.jpg';
    return (await this.call('/api/upload', { name, base64: await this.resize(file) })).path;
  }
};
