(function() {
  window.setQuranFont = function(type) {
    var el = document.getElementById('readerAyahs');
    if (!el) return;
    if (type === 'othmani') {
      el.style.fontFamily = "'Traditional Arabic', 'Amiri', serif";
      el.style.letterSpacing = "0px";
      el.style.wordSpacing = "3px";
    } else if (type === 'scheherazade') {
      el.style.fontFamily = "'Sakkal Majalla', 'Arabic Typesetting', 'Traditional Arabic', serif";
      el.style.letterSpacing = "0px";
      el.style.wordSpacing = "2px";
    } else {
      el.style.fontFamily = "'Segoe UI', Tahoma, Arial, sans-serif";
      el.style.wordSpacing = "1px";
    }
  };

  window.adhanFiles = {
    makkah: './adhan_makkah.mp3',
    madinah: './adhan_madinah.mp3',
    refaat: './adhan_refaat.mp3'
  };

  window.playAdhanSound = function() {
    var aud = document.getElementById('adhanAudioPlayer');
    if (!aud) return;
    getAudioBlob('ADHAN_' + savedMuezzin).then(function(blob) {
      aud.src = blob ? URL.createObjectURL(blob) : window.adhanFiles[savedMuezzin];
      aud.currentTime = 0;
      aud.play().catch(function() {
        if (typeof playOfflineBackupTone === 'function') playOfflineBackupTone();
      });
    });
  };

  window.downloadCurrentAdhanOffline = function() {
    var btn = document.getElementById('downloadAdhanOfflineBtn');
    btn.disabled = true;
    btn.textContent = '⏳ جاري حفظ صوت المؤذن...';
    fetch(window.adhanFiles[savedMuezzin])
      .then(function(r) { return r.blob(); })
      .then(function(blob) { return saveAudioBlob('ADHAN_' + savedMuezzin, blob); })
      .then(function() {
        btn.disabled = false;
        refreshAdhanOfflineStatus();
        alert('✅ تم حفظ صوت المؤذن بنجاح! سيعمل الآن بدون نت 100%.');
      })
      .catch(function() {
        btn.disabled = false;
        refreshAdhanOfflineStatus();
      });
  };

  if (typeof refreshAdhanOfflineStatus === 'function') refreshAdhanOfflineStatus();
})();
