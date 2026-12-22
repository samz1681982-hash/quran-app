(function() {
  var css = document.createElement('link');
  css.rel = 'stylesheet';
  css.href = 'https://' + 'googleapis.com';
  document.head.appendChild(css);

  var mp3Servers = {
    'ar.husary': 'https://' + 'server13.mp3quran.net/husr/',
    'ar.minshawi': 'https://' + 'server10.mp3quran.net/minsh/',
    'ar.abdulbasitmurattal': 'https://' + 'server7.mp3quran.net/basit/',
    'ar.alafasy': 'https://' + 'server8.mp3quran.net/afs/',
    'ar.mahermuaiqly': 'https://' + 'server12.mp3quran.net/maher/'
  };

  window.getCurrentAudioInfo = function() {
    var reciter = document.getElementById('reciterSelect').value;
    var base = mp3Servers[reciter] || ('https://' + 'server13.mp3quran.net/husr/');
    var num3 = String(curSurah).padStart(3, '0');
    return {
      url: base + num3 + '.mp3',
      key: reciter + '_' + num3
    };
  };

  window.downloadSurahAudioOffline = function() {
    var info = window.getCurrentAudioInfo();
    var dlBtn = document.getElementById('saveAudioOfflineBtn');
    dlBtn.disabled = true;
    dlBtn.textContent = '⏳ جاري التحميل داخل التطبيق...';

    fetch(info.url)
      .then(function(res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.blob();
      })
      .then(function(blob) {
        return saveAudioBlob(info.key, blob);
      })
      .then(function() {
        dlBtn.disabled = false;
        updateReciterAudio();
        alert('✅ تم حفظ السورة داخل التطبيق بنجاح! ستعمل الآن بدون إنترنت.');
      })
      .catch(function() {
        dlBtn.disabled = false;
        dlBtn.textContent = '📥 تحميل التلاوة داخل التطبيق (بدون نت)';
        alert('⚠️ هذا القارئ يمنع التحميل المباشر، يمكنك سماعه من المشغل بالأعلى أو اختيار الشيخ الحصري/العفاسي.');
      });
  };

  window.adhanFiles = {
    makkah: './adhan_makkah.mp3',
    madinah: './adhan_madinah.mp3',
    refaat: './adhan_refaat.mp3'
  };

  window.downloadCurrentAdhanOffline = function() {
    var btn = document.getElementById('downloadAdhanOfflineBtn');
    btn.disabled = true;
    btn.textContent = '⏳ جاري حفظ صوت المؤذن من مستودعك...';
    fetch(window.adhanFiles[savedMuezzin])
      .then(function(r) {
        if (!r.ok) throw new Error();
        return r.blob();
      })
      .then(function(blob) {
        return saveAudioBlob('ADHAN_' + savedMuezzin, blob);
      })
      .then(function() {
        btn.disabled = false;
        refreshAdhanOfflineStatus();
        alert('✅ تم حفظ صوت المؤذن الكامل داخل التطبيق! سيؤذن الآن بدون نت 100%.');
      })
      .catch(function() {
        btn.disabled = false;
        refreshAdhanOfflineStatus();
        alert('⚠️ تأكد من وجود ملفات الأذان في مستودع GitHub.');
      });
  };

  window.playAdhanSound = function(prayerName) {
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

  if (typeof updateReciterAudio === 'function') updateReciterAudio();
  if (typeof refreshAdhanOfflineStatus === 'function') refreshAdhanOfflineStatus();
})();
