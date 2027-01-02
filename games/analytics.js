// Google Analytics 4 for the arcade and the games hosted with it.
// Ad personalization and Google signals stay off. No username, email or player id is sent.
(() => {
  const ID = 'G-K7VKBV6KKN';
  const KEY = 'lga-visit';
  const ua = navigator.userAgent || '';
  // CI, Lighthouse and local servers must not count as players.
  const quiet = location.hostname !== 'jvea03.github.io' || navigator.webdriver === true || /Lighthouse|HeadlessChrome/.test(ua);
  // First page of this tab decides where the visit came from. Later pages reuse it.
  try {
    if (!sessionStorage.getItem(KEY)) {
      const utm = (new URLSearchParams(location.search).get('utm_source') || '').trim().slice(0, 80);
      let source = utm;
      if (!source && document.referrer) {
        try {
          const host = new URL(document.referrer).hostname.replace(/^www\./, '');
          if (host && host !== location.hostname) source = host.slice(0, 80);
        } catch {}
      }
      sessionStorage.setItem(KEY, JSON.stringify({ source: source || 'direct', landing: location.pathname }));
    }
  } catch {}
  window.lgaVisit = () => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(KEY) || 'null');
      if (saved && saved.source && saved.landing) return saved;
    } catch {}
    return { source: 'direct', landing: location.pathname };
  };
  if (quiet) return;
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function gtag() { window.dataLayer.push(arguments); };
  // Set privacy flags before js/config so the first page_view is covered too.
  gtag('set', 'allow_google_signals', false);
  gtag('set', 'allow_ad_personalization_signals', false);
  gtag('js', new Date());
  gtag('config', ID, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
  });
  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.googletagmanager.com/gtag/js?id=' + ID;
  document.head.appendChild(s);
  document.addEventListener('click', e => {
    const link = e.target.closest && e.target.closest('a[data-discord]');
    if (link) gtag('event', 'discord_click', { transport_type: 'beacon' });
  });
})();
