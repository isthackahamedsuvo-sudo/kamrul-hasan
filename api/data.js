const { guard, readData } = require('./_util');
module.exports = async (req, res) => {
  if (!guard(req, res)) return;
  try { res.json({ text: await readData(req), sha: null }); } catch (e) { res.status(502).json({ error: e.message }); }
};
