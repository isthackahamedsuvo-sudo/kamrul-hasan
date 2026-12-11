// Supabase Auth login. Only users with app_metadata.role = 'admin' can write (enforced by database policies).
const SB_URL = 'https://gxnjvdkzmuxyupeltecl.supabase.co';
const SB_KEY = 'sb_publishable_D0-fQ4M_VJ6S0opZu3W69g_fVlpCvIW'; // public by design
const Auth = {
  sessKey: 'khk_sb_session',
  read() { try { return JSON.parse(sessionStorage.getItem(this.sessKey)) || {}; } catch (e) { return {}; } },
  get() { return this.read().access_token || ''; },
  require() { if (!this.get()) location.replace('../login/'); },
  logout() { try { sessionStorage.removeItem(this.sessKey); } catch (e) {} },
  async grant(type, body) {
    const r = await fetch(SB_URL + '/auth/v1/token?grant_type=' + type, { method: 'POST', headers: { apikey: SB_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.msg || j.error_description || 'Login failed');
    if ((j.user.app_metadata || {}).role !== 'admin') throw new Error('This account is not an admin');
    sessionStorage.setItem(this.sessKey, JSON.stringify(j));
  },
  login(email, password) { return this.grant('password', { email, password }); },
  // Access tokens expire (about an hour), so refresh shortly before that.
  async token() {
    const s = this.read();
    if (s.expires_at && s.expires_at * 1000 < Date.now() + 60000) await this.grant('refresh_token', { refresh_token: s.refresh_token });
    return this.get();
  }
};
