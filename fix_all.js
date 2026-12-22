(function() {
  var style = document.createElement('style');
  style.textContent = [
    "@font-face { font-family: 'MushafOthmani'; src: url('https://jsdelivr.net') format('woff2'); font-display: swap; }",
    "@font-face { font-family: 'MushafNaskh'; src: url('https://jsdelivr.net') format('woff2'); font-display: swap; }",
    "@font-face { font-family: 'MushafModern'; src: url('https://jsdelivr.net') format('woff2'); font-display: swap; }"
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

  var openAudioFolders = {
    'ar.husary': 'Mahmood_Khaleel_Al-Husary_128kbps',
    'ar.minshawi': 'Minshawy_Murattal_128kbps',
    'ar.abdulbasitmurattal': 'Abdul_Basit_Murattal_192kbps',
    'ar.alafasy': 'Alafasy_128kbps',
    'ar.mahermuaiqly': 'MaherAlMuaiqly128kbps'
  };

  var streamServers = {
    'ar.husary': 'https://mp3quran.net',
    'ar.minshawi': 'https://server10.mp3quran.net/minsh/',
    'ar.abdulbasitmurattal': 'https://server7.mp3quran.net/basit/',
    'ar.alafasy': 'https://mp3quran.net',
    'ar.mahermuaiqly': 'https://mp3quran.net'
  };

  window.getCurrentAudioInfo = function() {
    var reciter = document.getElementById('reciterSelect').value;
    var num3 = String(curSurah).padStart(3, '0');
    var streamUrl = (streamServers[reciter] || 'https://mp3quran.net') + num3 + '.mp3';
    var downloadUrl = 'https://quranicaudio.com' + (openAudioFolders[reciter] || 'mahmood_khaleel_al-husary') + '/' + num3 + '.mp3';
    return {
      url: streamUrl,
      dlUrl: downloadUrl,
      key: reciter + '_' + num3
    };
  };

  window.downloadSurahAudioOffline = function() {
    var info = window.getCurrentAudioInfo();
    var dlBtn = document.getElementById('saveAudioOfflineBtn');
    dlBtn.disabled = true;
    dlBtn.textContent = '⏳ جاري التحميل داخل التطبيق... 0%';

    var xhr = new XMLHttpRequest();
    xhr.open('GET', info.dlUrl, true);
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
          updateReciterAudio();
          alert('✅ تم تحميل السورة وحفظها داخل التطبيق بنجاح! تعمل الآن بدون نت.');
        });
      } else {
        dlBtn.disabled = false;
        dlBtn.textContent = '📥 إعادة محاولة التحميل';
        alert('⚠️ لم يكتمل التحميل، حاول مرة أخرى أو استخدم مشغل البث المباشر.');
      }
    };
    xhr.onerror = function() {
      dlBtn.disabled = false;
      dlBtn.textContent = '📥 إعادة محاولة التحميل';
      alert('⚠️ تعذر الاتصال بسيرفر التحميل، تأكد من الشبكة وحاول مجدداً.');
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

  if (typeof updateReciterAudio === 'function') updateReciterAudio();
  if (typeof refreshAdhanOfflineStatus === 'function') refreshAdhanOfflineStatus();
})();
