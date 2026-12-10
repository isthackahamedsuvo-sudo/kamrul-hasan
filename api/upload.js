const { guard, put } = require('./_util');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!guard(req, res)) return;
  const { name, base64 } = req.body || {};
  if (!/^[a-z0-9][a-z0-9._-]{0,80}\.(jpg|jpeg|png|webp|gif)$/.test(name || '') || !base64) return res.status(400).json({ error: 'Invalid image' });
  try {
    const b = await put('images/' + name, Buffer.from(base64, 'base64'), { access: 'public', addRandomSuffix: true, contentType: 'image/jpeg' });
    res.json({ path: b.url });
  } catch (e) { res.status(502).json({ error: 'Upload failed: ' + e.message }); }
};
