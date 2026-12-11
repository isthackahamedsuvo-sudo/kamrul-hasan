const { guard, put } = require('./_util');
const TYPES = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', pdf: 'application/pdf' };
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!guard(req, res)) return;
  const { name, base64 } = req.body || {};
  const m = /^[a-z0-9][a-z0-9._-]{0,80}\.(jpg|jpeg|png|webp|gif|pdf)$/.exec(name || '');
  if (!m || !base64) return res.status(400).json({ error: 'Invalid file' });
  const ext = m[1], buf = Buffer.from(base64, 'base64');
  if (ext === 'pdf' && buf.slice(0, 4).toString() !== '%PDF') return res.status(400).json({ error: 'That file is not a PDF' });
  try {
    const b = await put((ext === 'pdf' ? 'files/' : 'images/') + name, buf, { access: 'public', addRandomSuffix: true, contentType: TYPES[ext] });
    res.json({ path: b.url });
  } catch (e) { res.status(502).json({ error: 'Upload failed: ' + e.message }); }
};
