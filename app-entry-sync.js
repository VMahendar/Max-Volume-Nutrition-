// Installed app uses the canonical live storefront, not a separately maintained catalogue.
(() => {
  const installed = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const native = window.Capacitor?.isNativePlatform?.() === true;
  const androidWebView = /Android/i.test(navigator.userAgent) && /\bwv\b/i.test(navigator.userAgent);
  if (!installed && !native && !androidWebView) return;
  const target = ({'#shop':'/#shop','#offers':'/offers.html','#brands':'/shop.html','#certificate':'/about.html#certificate'})[location.hash] || '/';
  location.replace(target);
})();
