// Password login against /api/login (server checks the password). Session token lives in sessionStorage.
const Auth = {
  sessKey: 'khk_session',
  get() { try { return sessionStorage.getItem(this.sessKey) || ''; } catch (e) { return ''; } },
  require() { if (!this.get()) location.replace('../login/'); },
  logout() { try { sessionStorage.removeItem(this.sessKey); } catch (e) {} },
  async login(password) {
    const r = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error || 'Login failed');
    sessionStorage.setItem(this.sessKey, j.token);
  }
};
