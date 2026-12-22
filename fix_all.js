(function() {
  var CDN_F = 'https://' + 'cdn.jsdelivr.net' + '/gh/google/fonts@main/ofl/';
  var style = document.createElement('style');
  style.textContent = [
    "@font-face { font-family: 'MushafOthmani'; src: url('" + CDN_F + "amiriquran/AmiriQuran-Regular.ttf') format('truetype'); font-display: swap; }",
    "@font-face { font-family: 'MushafNaskh'; src: url('" + CDN_F + "scheherazadenew/ScheherazadeNew-Bold.ttf') format('truetype'); font-display: swap; }",
    "@font-face { font-family: 'MushafModern'; src: url('" + CDN_F + "cairo/Cairo%5Bslnt%2Cwght%5D.ttf') format('truetype'); font-display: swap; }"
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
  setTimeout(function() { window.setQuranFont('othmani'); }, 300);

  var EA_BASE = 'https://' + 'everyayah.com' + '/data/';
  var everyAyahFolders = {
    'ar.husary': 'Husary_128kbps',
    'ar.minshawi': 'Minshawy_Murattal_128kbps',
    'ar.abdulbasitmurattal': 'Abdul_Basit_Murattal_192kbps',
    'ar.alafasy': 'Alafasy_128kbps',
    'ar.mahermuaiqly': 'MaherAlMuaiqly128kbps'
  };

  var ayahPlayIndex = 1;

  function getAyahUrl(reciterKey, surahNum, ayahNum) {
    var folder = everyAyahFolders[reciterKey] || 'Husary_128kbps';
    var s3 = String(surahNum).padStart(3, '0');
    var a3 = String(ayahNum).padStart(3, '0');
    return EA_BASE + folder + '/' + s3 + a3 + '.mp3';
  }

  window.updateReciterAudio = function() {
    var reciter = document.getElementById('reciterSelect').value;
    var player = document.getElementById('surahAudioPlayer');
    var statusEl = document.getElementById('offlineAudioStatus');
    var dlBtn = document.getElementById('saveAudioOfflineBtn');
    if (!player) return;

    ayahPlayIndex = 1;
    var firstKey = 'AYAH_' + reciter + '_' + curSurah + '_1';

    getAudioBlob(firstKey).then(function(blob) {
      if (blob) {
        player.src = URL.createObjectURL(blob);
        statusEl.textContent = '✅ السورة محفوظة بدون نت';
        dlBtn.textContent = '✅ التلاوة محمّلة داخل التطبيق';
        dlBtn.style.background = '#063723';
      } else {
        player.src = getAyahUrl(reciter, curSurah, 1);
        statusEl.textContent = '🌐 بث مباشر (آية بآية)';
        dlBtn.textContent = '📥 تحميل تلاوة السورة كاملة (بدون نت)';
        dlBtn.style.background = '#15803d';
      }
    });

    player.onended = function() {
      var sObj = quranData[curSurah - 1];
      if (!sObj || ayahPlayIndex >= sObj.ayahs.length) return;
      ayahPlayIndex++;
      var nextKey = 'AYAH_' + reciter + '_' + curSurah + '_' + ayahPlayIndex;
      getAudioBlob(nextKey).then(function(blob) {
        player.src = blob ? URL.createObjectURL(blob) : getAyahUrl(reciter, curSurah, ayahPlayIndex);
        player.play().catch(function() {});
      });
    };
  };

  window.downloadSurahAudioOffline = function() {
    var reciter = document.getElementById('reciterSelect').value;
    var sObj = quranData[curSurah - 1];
    if (!sObj) return;
    var totalAyahs = sObj.ayahs.length;
    var dlBtn = document.getElementById('saveAudioOfflineBtn');
    dlBtn.disabled = true;

    var current = 1;
    function downloadNextAyah() {
      if (current > totalAyahs) {
        dlBtn.disabled = false;
        window.updateReciterAudio();
        alert('✅ تم تحميل السورة كاملة (' + totalAyahs + ' آية) داخل التطبيق! تعمل الآن بدون نت 100%.');
        return;
      }
      var pct = Math.round(((current - 1) / totalAyahs) * 100);
      dlBtn.textContent = '⏳ جاري حفظ الآيات... ' + pct + '% (' + current + '/' + totalAyahs + ')';
      var url = getAyahUrl(reciter, curSurah, current);
      var key = 'AYAH_' + reciter + '_' + curSurah + '_' + current;

      fetch(url)
        .then(function(r) { if (!r.ok) throw new Error(); return r.blob(); })
        .then(function(b) { return saveAudioBlob(key, b); })
        .then(function() {
          current++;
          downloadNextAyah();
        })
        .catch(function() {
          dlBtn.disabled = false;
          dlBtn.textContent = '📥 إعادة محاولة التحميل';
          alert('⚠️ توقف التحميل عند الآية ' + current + '، تأكد من الشبكة وأعد المحاولة.');
        });
    }
    downloadNextAyah();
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
