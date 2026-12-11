// Public: the data the website renders. Supabase first; the old Blob data until the first publish.
const { readData } = require('./_util');
const URL_ = 'https://gxnjvdkzmuxyupeltecl.supabase.co/rest/v1/portfolio?id=eq.1&select=data';
const KEY = 'sb_publishable_D0-fQ4M_VJ6S0opZu3W69g_fVlpCvIW';
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const r = await fetch(URL_, { headers: { apikey: KEY } });
    if (!r.ok) throw new Error('Database unavailable');
    const rows = await r.json();
    if (rows.length) return res.status(200).json(rows[0].data);
    res.setHeader('Content-Type', 'application/json');
    res.status(200).send(await readData(req));
  } catch (e) { res.status(502).json({ error: e.message }); }
};
