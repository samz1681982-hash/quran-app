(function() {
  var style = document.createElement('style');
  style.textContent = [
    "@font-face { font-family: 'MushafOthmani'; src: url('https://jsdelivr.net') format('truetype'); font-display: swap; }",
    "@font-face { font-family: 'MushafNaskh'; src: url('https://jsdelivr.net') format('truetype'); font-display: swap; }",
    "@font-face { font-family: 'MushafModern'; src: url('https://jsdelivr.net') format('truetype'); font-display: swap; }"
  ].join('\n');
  document.head.appendChild(style);

  window.setQuranFont = function(type) {
    var el = document.getElementById('readerAyahs');
    if (!el) return;
    if (type === 'othmani') {
      el.style.fontFamily = "'MushafOthmani', serif";
      el.style.lineHeight = "2.7";
      el.style.wordSpacing = "4px";
    } else if (type === 'scheherazade') {
      el.style.fontFamily = "'MushafNaskh', serif";
      el.style.lineHeight = "2.6";
      el.style.wordSpacing = "3px";
    } else {
      el.style.fontFamily = "'MushafModern', sans-serif";
      el.style.lineHeight = "2.2";
      el.style.wordSpacing = "1px";
    }
  };

  setTimeout(function() { window.setQuranFont('othmani'); }, 400);

  var AUDIO_HOST = 'cdn.islamic.network';
  var AUDIO_PATH = '/quran/audio-surah/128/';

  window.getCurrentAudioInfo = function() {
    var reciter = document.getElementById('reciterSelect').value;
    var fullUrl = 'https://' + AUDIO_HOST + AUDIO_PATH + reciter + '/' + curSurah + '.mp3';
    return {
      url: fullUrl,
      key: reciter + '_' + curSurah
    };
  };

  window.updateReciterAudio = function() {
    var info = window.getCurrentAudioInfo();
    var player = document.getElementById('surahAudioPlayer');
    var statusEl = document.getElementById('offlineAudioStatus');
    var dlBtn = document.getElementById('saveAudioOfflineBtn');
    if (!player) return;

    getAudioBlob(info.key).then(function(blob) {
      if (blob) {
        player.src = URL.createObjectURL(blob);
        statusEl.textContent = '✅ محفوظة بدون نت';
        dlBtn.textContent = '✅ التلاوة محمّلة داخل التطبيق';
        dlBtn.style.background = '#063723';
      } else {
        player.src = info.url;
        statusEl.textContent = '🌐 بث مباشر';
        dlBtn.textContent = '📥 تحميل التلاوة داخل التطبيق (بدون نت)';
        dlBtn.style.background = '#15803d';
      }
    });
  };

  window.downloadSurahAudioOffline = function() {
    var info = window.getCurrentAudioInfo();
    var dlBtn = document.getElementById('saveAudioOfflineBtn');
    dlBtn.disabled = true;
    dlBtn.textContent = '⏳ جاري التحميل داخل التطبيق... 0%';

    var xhr = new XMLHttpRequest();
    xhr.open('GET', info.url, true);
    xhr.responseType = 'blob';
    xhr.onprogress = function(e) {
      if (e.lengthComputable) {
        var pct = Math.round((e.loaded / e.total) * 100);
        dlBtn.textContent = '⏳ جاري التحميل داخل التطبيق... ' + pct + '%';
      }
    };
    xhr.onload = function() {
      if (xhr.status === 200 && xhr.response) {
        saveAudioBlob(info.key, xhr.response).then(function() {
          dlBtn.disabled = false;
          window.updateReciterAudio();
          alert('✅ تم تحميل السورة وحفظها داخل التطبيق بنجاح! تعمل الآن بدون نت.');
        });
      } else {
        dlBtn.disabled = false;
        dlBtn.textContent = '📥 إعادة محاولة التحميل';
        alert('⚠️ تعذر التحميل (رمز الخطأ: ' + xhr.status + ')، حاول مرة أخرى.');
      }
    };
    xhr.onerror = function() {
      dlBtn.disabled = false;
      dlBtn.textContent = '📥 إعادة محاولة التحميل';
      alert('⚠️ تعذر الاتصال بالسيرفر، تأكد من الشبكة وحاول مجدداً.');
    };
    xhr.send();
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

  if (typeof window.updateReciterAudio === 'function') window.updateReciterAudio();
  if (typeof refreshAdhanOfflineStatus === 'function') refreshAdhanOfflineStatus();
})();
