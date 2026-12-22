(function() {
  var fontLink = document.createElement('link');
  fontLink.rel = 'stylesheet';
  fontLink.href = 'https://googleapis.com';
  document.head.appendChild(fontLink);

  window.CDN_AUDIO = 'https://islamic.network';
  window.adhanFiles = {
    makkah: 'https://islamcan.com',
    madinah: 'https://islamcan.com',
    refaat: 'https://islamcan.com'
  };

  if (typeof updateReciterAudio === 'function') updateReciterAudio();
  if (typeof refreshAdhanOfflineStatus === 'function') refreshAdhanOfflineStatus();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(function() {});
  }
})();
