// Shared server helpers. Env vars: ADMIN_PASSWORD (you set), BLOB_READ_WRITE_TOKEN (Vercel sets it when a Blob store is connected).
const crypto = require('crypto');
const { put, list } = require('@vercel/blob');
const DATA_KEY = 'portfolio.json';

const secret = () => process.env.SESSION_SECRET || (process.env.ADMIN_PASSWORD || '') + (process.env.BLOB_READ_WRITE_TOKEN || '');
const sign = s => crypto.createHmac('sha256', secret()).update(s).digest('base64url');
function makeSession() {
  const p = Buffer.from(JSON.stringify({ exp: Date.now() + 12 * 3600 * 1000 })).toString('base64url');
  return p + '.' + sign(p);
}
function checkSession(req) {
  const [p, sig] = (req.headers.authorization || '').replace('Bearer ', '').split('.');
  if (!p || !sig) return false;
  const good = sign(p);
  if (sig.length !== good.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good))) return false;
  try { return JSON.parse(Buffer.from(p, 'base64url').toString()).exp > Date.now(); } catch (e) { return false; }
}
function passwordOk(pw) {
  const a = crypto.createHash('sha256').update(String(pw || '')).digest();
  const b = crypto.createHash('sha256').update(String(process.env.ADMIN_PASSWORD || '\u0000never')).digest();
  return !!process.env.ADMIN_PASSWORD && crypto.timingSafeEqual(a, b);
}
function configured() { return !!process.env.ADMIN_PASSWORD && !!process.env.BLOB_READ_WRITE_TOKEN; }
function guard(req, res) {
  if (!configured()) { res.status(500).json({ error: 'Server not configured: set ADMIN_PASSWORD and connect a Blob store' }); return false; }
  if (!checkSession(req)) { res.status(401).json({ error: 'Not signed in' }); return false; }
  return true;
}
// Current portfolio JSON text: from Blob if saved before, otherwise the bundled data/portfolio.json.
async function readData(req) {
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { blobs } = await list({ prefix: DATA_KEY, limit: 1 });
    const b = blobs.find(x => x.pathname === DATA_KEY);
    if (b) { const r = await fetch(b.url + '?t=' + Date.now(), { cache: 'no-store' }); if (r.ok) return r.text(); }
  }
  const r = await fetch(`https://${req.headers.host}/data/portfolio.json`);
  if (!r.ok) throw new Error('No portfolio data found');
  return r.text();
}
function saveData(text) {
  return put(DATA_KEY, text, { access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json', cacheControlMaxAge: 60 });
}
module.exports = { makeSession, passwordOk, guard, configured, readData, saveData, put };
