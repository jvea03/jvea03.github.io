// Shared Firebase App Check helper for the arcade, the kit, teacher pages and games.
// Fetches a reCAPTCHA Enterprise token, caches it, and refreshes before the TTL.
// If a token cannot be fetched, callers still send the request so play continues until enforcement is on.
(() => {
  if (window.LGAAppCheck) return;
  // The badge covers game titles on phones. Google's notice is printed on the page instead.
  if (!document.querySelector('link[data-lga-recaptcha]')) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = '/games/recaptcha.css';
    link.dataset.lgaRecaptcha = '1';
    document.head.appendChild(link);
  }
  const cfg = () => window.ARCADE || {};
  const local = () => /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  const emu = () => !!(cfg().emulator || (local() && new URLSearchParams(location.search).get('emulator') === '1'));
  let token = '', until = 0, wait = null;

  function loadScript(src) {
    return new Promise((ok, no) => {
      if ([...document.scripts].some(s => s.src === src || s.src.startsWith(src.split('?')[0]))) {
        if (window.grecaptcha && grecaptcha.enterprise) return ok();
      }
      const s = document.createElement('script');
      s.src = src;
      s.onload = ok;
      s.onerror = no;
      document.head.appendChild(s);
    });
  }

  async function ensureConfig() {
    if (cfg().apiKey) return;
    if ([...document.scripts].some(s => /\/games\/config\.js|config\.js/.test(s.src))) {
      await new Promise(r => setTimeout(r, 0));
      if (cfg().apiKey) return;
    }
    await loadScript('/games/config.js').catch(() => {});
  }

  async function fetchToken() {
    await ensureConfig();
    const c = cfg();
    if (emu()) return 'lga-emulator';
    if (!c.appCheckSiteKey || !c.appId || !c.projectId || !c.apiKey) return '';
    try {
      await loadScript('https://www.google.com/recaptcha/enterprise.js?render=' + encodeURIComponent(c.appCheckSiteKey));
      await new Promise(r => grecaptcha.enterprise.ready(r));
      const recaptcha = await grecaptcha.enterprise.execute(c.appCheckSiteKey, { action: 'arcade' });
      const r = await fetch(`https://firebaseappcheck.googleapis.com/v1/projects/${c.projectId}/apps/${c.appId}:exchangeRecaptchaEnterpriseToken?key=${c.apiKey}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recaptchaEnterpriseToken: recaptcha }),
      });
      const d = await r.json();
      if (!r.ok || !d.token) return '';
      token = d.token;
      const ttl = /^(\d+)s$/.exec(d.ttl || '');
      const seconds = ttl ? +ttl[1] : 3600;
      // Refresh a minute before expiry, and never keep a token for a full hour without renewing.
      until = Date.now() + Math.max(60, Math.min(seconds, 3600) - 60) * 1000;
      return token;
    } catch {
      return '';
    }
  }

  async function getToken() {
    if (token && Date.now() < until) return token;
    if (wait) return wait;
    wait = Promise.race([
      fetchToken(),
      new Promise(resolve => setTimeout(() => resolve(''), 4000)),
    ]).finally(() => { wait = null; });
    return wait;
  }

  async function headers(extra = {}) {
    const out = { ...extra };
    const t = await getToken();
    if (t) out['X-Firebase-AppCheck'] = t;
    return out;
  }

  async function fetchChecked(url, opts = {}) {
    const next = { ...opts, headers: await headers(opts.headers || {}) };
    return fetch(url, next);
  }

  window.LGAAppCheck = { getToken, headers, fetch: fetchChecked };
})();
