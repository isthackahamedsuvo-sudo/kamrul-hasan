// Public: the data the website renders.
// Order: what the admin panel last published (Blob) -> the older Supabase copy -> the bundled data/portfolio.json.
const { list } = require('@vercel/blob');
const { readData } = require('./_util');
const URL_ = 'https://gxnjvdkzmuxyupeltecl.supabase.co/rest/v1/portfolio?id=eq.1&select=data';
const KEY = 'sb_publishable_D0-fQ4M_VJ6S0opZu3W69g_fVlpCvIW';

async function published() {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return null;
  const { blobs } = await list({ prefix: 'portfolio.json', limit: 1 });
  const b = blobs.find(x => x.pathname === 'portfolio.json');
  if (!b) return null;
  const r = await fetch(b.url + '?t=' + Date.now(), { cache: 'no-store' });
  return r.ok ? r.text() : null;
}
async function legacy() {
  const r = await fetch(URL_, { headers: { apikey: KEY } });
  if (!r.ok) return null;
  const rows = await r.json();
  return rows.length ? JSON.stringify(rows[0].data) : null;
}
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json');
  try {
    const text = (await published()) || (await legacy().catch(() => null)) || (await readData(req));
    res.status(200).send(text);
  } catch (e) { res.status(502).json({ error: e.message }); }
};
