// Public: the live portfolio data the website renders.
const { readData } = require('./_util');
module.exports = async (req, res) => {
  try { res.setHeader('Cache-Control', 'no-store'); res.setHeader('Content-Type', 'application/json'); res.status(200).send(await readData(req)); }
  catch (e) { res.status(502).json({ error: e.message }); }
};
