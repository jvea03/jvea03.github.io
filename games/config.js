// The arcade's own Firebase project. Leave both blank to run without the global leaderboard.
// These two values are public by design; firestore.rules is what protects the data.
// App Check uses the reCAPTCHA Enterprise (Google Cloud Fraud Defense) site key. Enforcement stays off until it is turned on in the console.
window.ARCADE = { projectId: 'little-guy-arcade', apiKey: 'AIzaSyBejzGF2S_I44CPo8Rsd_u3I4rgAOQTmCo', appId: '1:47599050278:web:9e8e8185ba9522329290e7', appCheckSiteKey: '6LfGjVUuAAAAABQ0lDaCg8lxILc9x_ng4MWt9bV-' };
// Local smoke tests talk to the Firebase emulator. This never turns on for the live host.
(() => {
  const local = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  if (local && new URLSearchParams(location.search).get('emulator') === '1') {
    window.ARCADE.emulator = true;
    window.ARCADE.authHost = '127.0.0.1:9099';
    window.ARCADE.storeHost = '127.0.0.1:8080';
  }
})();
