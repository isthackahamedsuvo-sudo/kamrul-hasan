const { makeSession, passwordOk, configured } = require('./_util');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  if (!configured()) return res.status(500).json({ error: 'Server not configured: set ADMIN_PASSWORD and connect a Blob store' });
  if (!passwordOk((req.body || {}).password)) { await new Promise(r => setTimeout(r, 900)); return res.status(401).json({ error: 'Wrong password' }); }
  res.json({ token: makeSession() });
};
