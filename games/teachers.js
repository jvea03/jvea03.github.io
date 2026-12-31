(() => {
  const $ = id => document.getElementById(id);
  const pack = window.TEACHER_PACK || {};
  $('price').textContent = pack.priceLabel || 'Price coming soon';
  if (pack.checkoutUrl) $('buy').textContent = 'Buy the Teacher Pack';
  else $('buy').textContent = pack.priceLabel || 'Price coming soon';

  $('buy').onclick = () => {
    const r = TeacherPack.startCheckout();
    $('buy-note').textContent = r.ok ? '' : r.message;
  };

  async function showStatus() {
    const who = TeacherPack.player();
    $('logout').hidden = !who;
    if (TeacherPack.mockOn()) {
      $('login-status').textContent = 'Local test entitlement is on. Teacher mode is unlocked in the included games.';
      return;
    }
    if (!who) { $('login-status').textContent = 'Not logged in.'; return; }
    $('login-status').textContent = 'Checking the Teacher Pack…';
    const state = await TeacherPack.entitled();
    if (state.ok) $('login-status').textContent = `Logged in as ${who.user || who.login}. Teacher Pack is active.`;
    else $('login-status').textContent = `Logged in as ${who.user || who.login}. This account does not have the Teacher Pack yet.`;
  }

  $('login-form').onsubmit = async e => {
    e.preventDefault();
    $('login-oops').textContent = '';
    try {
      await TeacherPack.login($('login-user').value.trim(), $('login-pass').value);
      $('login-pass').value = '';
      await showStatus();
    } catch (err) {
      $('login-oops').textContent = err.message || 'Could not log in.';
    }
  };
  $('logout').onclick = () => { TeacherPack.logout(); showStatus(); };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', showStatus);
  else showStatus();
})();
