const { guard, saveData } = require('./_util');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!guard(req, res)) return;
  const { text } = req.body || {};
  try { const d = JSON.parse(text); if (!Array.isArray(d.items) || !Array.isArray(d.categories)) throw 0; } catch (e) { return res.status(400).json({ error: 'Invalid portfolio data' }); }
  try { await saveData(text); res.json({ sha: null }); } catch (e) { res.status(502).json({ error: 'Save failed: ' + e.message }); }
};
