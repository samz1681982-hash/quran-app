var audioDbPromise = new Promise(function(resolve) {
  try {
    var req = indexedDB.open('QuranAudioOfflineDB', 1);
    req.onupgradeneeded = function(e) { e.target.result.createObjectStore('audioStore'); };
    req.onsuccess = function(e) { resolve(e.target.result); };
    req.onerror = function() { resolve(null); };
  } catch (e) { resolve(null); }
});

function saveAudioBlob(key, blob) {
  return audioDbPromise.then(function(db) {
    if (!db) return;
    return new Promise(function(res) {
      var tx = db.transaction('audioStore', 'readwrite');
      tx.objectStore('audioStore').put(blob, key);
      tx.oncomplete = function() { res(); };
    });
  });
}

function getAudioBlob(key) {
  return audioDbPromise.then(function(db) {
    if (!db) return null;
    return new Promise(function(res) {
      var tx = db.transaction('audioStore', 'readonly');
      var r = tx.objectStore('audioStore').get(key);
      r.onsuccess = function() { res(r.result); };
      r.onerror = function() { res(null); };
    });
  });
}

var CDN_AUDIO = 'https://islamic.network';
var ADHAN_CDN = 'https://aladhan.com';

var cachedAdhanObjectUrl = null;

function getCurrentAudioInfo() {
  var reciter = document.getElementById('reciterSelect').value;
  var url = CDN_AUDIO + reciter + '/' + curSurah + '.mp3';
  var key = reciter + '_' + curSurah;
  return { url: url, key: key };
}

function updateReciterAudio() {
  var info = getCurrentAudioInfo();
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
}

function downloadFileWithProgress(url, onProgress) {
  return new Promise(function(resolve, reject) {
    var xhr = new XMLHttpRequest();
    xhr.open('GET', url, true);
    xhr.responseType = 'blob';
    xhr.onprogress = function(e) {
      if (e.lengthComputable && onProgress) {
        onProgress(Math.round((e.loaded / e.total) * 100));
      }
    };
    xhr.onload = function() {
      if (xhr.status === 200 && xhr.response) resolve(xhr.response);
      else reject(new Error('HTTP ' + xhr.status));
    };
    xhr.onerror = function() { reject(new Error('Network error')); };
    xhr.send();
  });
}

function downloadSurahAudioOffline() {
  var info = getCurrentAudioInfo();
  var dlBtn = document.getElementById('saveAudioOfflineBtn');
  dlBtn.disabled = true;
  dlBtn.textContent = '⏳ جاري التحميل داخل التطبيق... 0%';

  downloadFileWithProgress(info.url, function(pct) {
    dlBtn.textContent = '⏳ جاري التحميل داخل التطبيق... ' + pct + '%';
  })
    .then(function(blob) { return saveAudioBlob(info.key, blob); })
    .then(function() {
      dlBtn.disabled = false;
      updateReciterAudio();
      alert('✅ تم حفظ السورة داخل التطبيق بنجاح! يمكنك سماعها الآن بدون إنترنت.');
    })
    .catch(function() {
      dlBtn.disabled = false;
      dlBtn.textContent = '📥 إعادة محاولة التحميل داخل التطبيق';
      alert('⚠️ تعذر التحميل، تأكد من اتصال الإنترنت وحاول مرة أخرى.');
    });
}

var adhanEnabled = localStorage.getItem('adhan_alert_on') !== '0';
var savedMuezzin = localStorage.getItem('selected_muezzin_file') || 'makkah';
var todayPrayersList = [];
var lastAlertedPrayer = '';
var adhanFiles = {
  makkah: ADHAN_CDN + 'a1.mp3',
  madinah: ADHAN_CDN + 'a2.mp3',
  refaat: ADHAN_CDN + 'a4.mp3'
};
document.getElementById('muezzinSelect').value = savedMuezzin;

function preloadSavedAdhan() {
  cachedAdhanObjectUrl = null;
  getAudioBlob('ADHAN_' + savedMuezzin).then(function(blob) {
    if (blob) {
      cachedAdhanObjectUrl = URL.createObjectURL(blob);
    }
  });
}

function refreshAdhanOfflineStatus() {
  var btn = document.getElementById('downloadAdhanOfflineBtn');
  if (!btn) return;
  preloadSavedAdhan();
  getAudioBlob('ADHAN_' + savedMuezzin).then(function(blob) {
    btn.textContent = blob ? '✅ صوت هذا المؤذن محفوظ داخل التطبيق (بدون نت)' : '📥 تحميل صوت هذا المؤذن داخل التطبيق';
    btn.style.background = blob ? '#15803d' : '#b45309';
  });
}

function downloadCurrentAdhanOffline() {
  var btn = document.getElementById('downloadAdhanOfflineBtn');
  btn.disabled = true;
  btn.textContent = '⏳ جاري حفظ صوت الأذان داخل التطبيق...';
  downloadFileWithProgress(adhanFiles[savedMuezzin], function(pct) {
    btn.textContent = '⏳ جاري التحميل... ' + pct + '%';
  })
    .then(function(blob) { return saveAudioBlob('ADHAN_' + savedMuezzin, blob); })
    .then(function() {
      btn.disabled = false;
      refreshAdhanOfflineStatus();
      alert('✅ تم حفظ صوت الأذان داخل التطبيق! سيؤذن الآن بدون نت.');
    })
    .catch(function() {
      btn.disabled = false;
      refreshAdhanOfflineStatus();
      alert('⚠️ تعذر التحميل، تم تفعيل نغمة الأذان المدمجة بدون نت تلقائياً.');
    });
}

function saveMuezzinChoice() {
  savedMuezzin = document.getElementById('muezzinSelect').value;
  localStorage.setItem('selected_muezzin_file', savedMuezzin);
  refreshAdhanOfflineStatus();
}

function updateAdhanBtnUI() {
  var btn = document.getElementById('adhanToggleBtn');
  if (!btn) return;
  btn.textContent = adhanEnabled ? '🔔 المؤذن: مُفعّل ✅' : '🔔 تفعيل تنبيه المؤذن';
  btn.style.background = adhanEnabled ? '#15803d' : 'var(--gold)';
  btn.style.color = adhanEnabled ? '#fff' : '#042115';
}

function requestAllAppPermissions() {
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
  }
  if ('wakeLock' in navigator) {
    navigator.wakeLock.request('screen').catch(function() {});
  }
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(function(pos) {
      customLat = pos.coords.latitude;
      customLon = pos.coords.longitude;
      localStorage.setItem('user_gps_lat', customLat);
      localStorage.setItem('user_gps_lon', customLon);
      calcPrayerTimes(customLat, customLon);
    }, function() {});
  }
}

function toggleAdhanAlert() {
  adhanEnabled = !adhanEnabled;
  localStorage.setItem('adhan_alert_on', adhanEnabled ? '1' : '0');
  updateAdhanBtnUI();
  if (adhanEnabled) {
    requestAllAppPermissions();
    playAdhanSound();
  }
}

function playOfflineBackupTone() {
  try {
    var AudioCtx = window.AudioContext || window.webkitAudioContext;
    var ctx = new AudioCtx();
    var melody = [
      { f: 349.23, d: 0.45 }, { f: 440.00, d: 0.45 }, { f: 466.16, d: 0.55 },
      { f: 440.00, d: 0.45 }, { f: 392.00, d: 0.45 }, { f: 349.23, d: 0.70 }
    ];
    var t = ctx.currentTime;
    melody.forEach(function(n) {
      var osc = ctx.createOscillator();
      var gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n.f, t);
      gain.gain.setValueAtTime(0.35, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + n.d);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + n.d);
      t += n.d + 0.05;
    });
  } catch (e) {}
}

function playAdhanSound(prayerName) {
  var aud = document.getElementById('adhanAudioPlayer');
  if (aud) {
    aud.pause();
    aud.src = cachedAdhanObjectUrl ? cachedAdhanObjectUrl : adhanFiles[savedMuezzin];
    aud.currentTime = 0;
    var playPromise = aud.play();
    if (playPromise !== undefined) {
      playPromise.catch(function() {
        playOfflineBackupTone();
      });
    }
  } else {
    playOfflineBackupTone();
  }
  if ('Notification' in window && Notification.permission === 'granted' && prayerName) {
    new Notification('🕌 حان الآن موعد أذان ' + prayerName, {
      body: 'المصحف والموسوعة الإسلامية — صدقة جارية'
    });
  }
}

function stopAdhanSound() {
  var aud = document.getElementById('adhanAudioPlayer');
  if (aud) { aud.pause(); aud.currentTime = 0; }
}

var customLat = parseFloat(localStorage.getItem('user_gps_lat') || '0');
var customLon = parseFloat(localStorage.getItem('user_gps_lon') || '0');

function detectUserGPS() {
  if (!navigator.geolocation) {
    alert('⚠️ جهازك لا يدعم تحديد الموقع التلقائي، اختر محافظتك من القائمة.');
    return;
  }
  navigator.geolocation.getCurrentPosition(function(pos) {
    customLat = pos.coords.latitude;
    customLon = pos.coords.longitude;
    localStorage.setItem('user_gps_lat', customLat);
    localStorage.setItem('user_gps_lon', customLon);
    calcPrayerTimes(customLat, customLon);
    alert('✅ تم تحديد موقعك الجغرافي (' + customLat.toFixed(2) + ', ' + customLon.toFixed(2) + ') وضبط المواقيت!');
  }, function() {
    alert('⚠️ يرجى السماح بصلاحية الموقع (Location) من إعدادات الهاتف أو المتصفح.');
  }, { enableHighAccuracy: true, timeout: 10000 });
}

function calcPrayerTimes(overrideLat, overrideLon) {
  var coords = document.getElementById('citySelect').value.split('|');
  var lat = overrideLat || customLat || parseFloat(coords[0]);
  var lon = overrideLon || customLon || parseFloat(coords[1]);
  var now = new Date();
  var dayOfYear = Math.floor((now - new Date(now.getFullYear(), 0, 0)) / 86400000);
  var decl = 23.45 * Math.sin((2 * Math.PI / 365) * (dayOfYear - 81)) * (Math.PI / 180);
  var latRad = lat * (Math.PI / 180);
  var eqTime = 9.87 * Math.sin(2 * (2 * Math.PI / 365) * (dayOfYear - 81)) - 7.53 * Math.cos((2 * Math.PI / 365) * (dayOfYear - 81)) - 1.5 * Math.sin((2 * Math.PI / 365) * (dayOfYear - 81));
  var solarNoon = 12 + (30 - lon) / 15 - eqTime / 60;

  function hourAngle(angle) {
    var cosH = (Math.sin(angle * Math.PI / 180) - Math.sin(latRad) * Math.sin(decl)) / (Math.cos(latRad) * Math.cos(decl));
    return Math.acos(Math.max(-1, Math.min(1, cosH))) * (180 / Math.PI) / 15;
  }
  function toDateObj(h) {
    h = (h + 24) % 24;
    var hr = Math.floor(h), mn = Math.round((h - hr) * 60);
    if (mn === 60) { hr++; mn = 0; }
    var d = new Date();
    d.setHours(hr, mn, 0, 0);
    return d;
  }
  function fmt(d) {
    var hr = d.getHours(), mn = d.getMinutes();
    return String(hr % 12 || 12).padStart(2, '0') + ':' + String(mn).padStart(2, '0') + ' ' + (hr >= 12 ? 'م' : 'ص');
  }

  var asrAngle = Math.atan(1 / (1 + Math.tan(Math.abs(latRad - decl)))) * (180 / Math.PI);
  todayPrayersList = [
    { name: 'الفجر', icon: '🌅', time: toDateObj(solarNoon - hourAngle(-19.5)), isPrayer: true },
    { name: 'الشروق', icon: '☀️', time: toDateObj(solarNoon - hourAngle(-0.833)), isPrayer: false },
    { name: 'الظهر', icon: '🕛', time: toDateObj(solarNoon + 0.03), isPrayer: true },
    { name: 'العصر', icon: '🌤️', time: toDateObj(solarNoon + hourAngle(asrAngle)), isPrayer: true },
    { name: 'المغرب', icon: '🌇', time: toDateObj(solarNoon + hourAngle(-0.833)), isPrayer: true },
    { name: 'العشاء', icon: '🌙', time: toDateObj(solarNoon + hourAngle(-17.5)), isPrayer: true }
  ];

  var html = '<button class="count-pill" style="width:100%; text-align:center; margin-bottom:10px;" onclick="detectUserGPS()">📍 طلب صلاحية الموقع وتحديد مكاني (GPS)</button>';
  todayPrayersList.forEach(function(r) {
    html += '<div class="prayer-row"><span>' + r.icon + ' ' + r.name + '</span><span style="color:var(--primary);">' + fmt(r.time) + '</span></div>';
  });
  document.getElementById('prayerTimesBox').innerHTML = html;
}

function tickPrayerCountdown() {
  if (todayPrayersList.length === 0) return;
  var now = new Date(), nextP = null;
  for (var i = 0; i < todayPrayersList.length; i++) {
    if (todayPrayersList[i].isPrayer && todayPrayersList[i].time > now) { nextP = todayPrayersList[i]; break; }
  }
  if (!nextP) nextP = { name: 'الفجر', time: new Date(todayPrayersList[0].time.getTime() + 86400000) };
  var diff = Math.max(0, Math.floor((nextP.time - now) / 1000));
  var hh = String(Math.floor(diff / 3600)).padStart(2, '0');
  var mm = String(Math.floor((diff % 3600) / 60)).padStart(2, '0');
  var ss = String(diff % 60).padStart(2, '0');
  document.getElementById('nextPrayerName').textContent = nextP.name;
  document.getElementById('prayerCountdown').textContent = hh + ':' + mm + ':' + ss;
  var homeLbl = document.getElementById('homeNextPrayerLabel');
  if (homeLbl) homeLbl.textContent = '🕌 الصلاة القادمة (' + nextP.name + ') بعد ' + hh + ':' + mm + ':' + ss;
  if (diff <= 1 && adhanEnabled && lastAlertedPrayer !== nextP.name) {
    lastAlertedPrayer = nextP.name;
    playAdhanSound(nextP.name);
  }
}

var khatmahDone = JSON.parse(localStorage.getItem('khatmah_juz_done') || '{}');
function renderKhatmah() {
  var days = parseInt(document.getElementById('khatmahDays').value, 10), perDay = 30 / days, box = document.getElementById('khatmahListBox'), completedCount = 0;
  box.innerHTML = '';
  for (var j = 1; j <= 30; j++) {
    if (khatmahDone[j]) completedCount++;
    var div = document.createElement('div');
    div.className = 'khatmah-item';
    div.innerHTML = '<div><strong>الجزء (' + j + ')</strong> <small>• يوم ' + Math.ceil(j / perDay) + '</small></div>';
    var btn = document.createElement('button');
    btn.className = 'count-pill' + (khatmahDone[j] ? ' completed' : '');
    btn.style.margin = '0';
    btn.textContent = khatmahDone[j] ? '✅ تمت' : 'تحديد';
    (function(jn) {
      btn.onclick = function() {
        khatmahDone[jn] = !khatmahDone[jn];
        localStorage.setItem('khatmah_juz_done', JSON.stringify(khatmahDone));
        renderKhatmah();
      };
    })(j);
    div.appendChild(btn);
    box.appendChild(div);
  }
  document.getElementById('khatmahProgressText').textContent = 'الإنجاز: ' + completedCount + ' من 30 جزءاً';
}

function calcZakat() {
  var m = parseFloat(document.getElementById('zakatMoney').value || '0');
  var g = parseFloat(document.getElementById('goldPrice').value || '4000');
  var nisab = 85 * g;
  document.getElementById('zakatResultBox').innerHTML = m < nisab ? '💡 أقل من النصاب (' + nisab.toLocaleString() + ' ج)' : '✅ الزكاة الواجبة: ' + (m * 0.025).toLocaleString() + ' جنيهاً';
}

function normalizeArabic(s) {
  return s.replace(/[\u064B-\u065F\u0670]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي');
}

function searchInQuran() {
  var q = normalizeArabic(document.getElementById('ayahSearchInput').value.trim());
  var resBox = document.getElementById('searchResultsBox');
  if (q.length < 2) return;
  resBox.innerHTML = '';
  var found = 0;
  quranData.forEach(function(s) {
    s.ayahs.forEach(function(a) {
      if (normalizeArabic(a.text).indexOf(q) !== -1 && found < 80) {
        found++;
        var div = document.createElement('div');
        div.className = 'content-card';
        div.innerHTML = '<strong>' + s.name + ' (' + a.numberInSurah + ')</strong><p style="font-family:Amiri Quran,Traditional Arabic,serif; font-size:22px;">' + a.text + '</p>';
        div.onclick = function() { openSurah(s.number, a.numberInSurah); };
        resBox.appendChild(div);
      }
    });
  });
}

function loadAzkarCat(cat, btnEl) {
  if (btnEl) {
    document.querySelectorAll('.cat-btn').forEach(function(b) { b.classList.remove('active'); });
    btnEl.classList.add('active');
  }
  var box = document.getElementById('azkarCardsBox');
  box.innerHTML = '';
  ((lib.azkar && lib.azkar[cat]) || []).forEach(function(item) {
    var card = document.createElement('div');
    card.className = 'content-card';
    var pill = document.createElement('button');
    pill.className = 'count-pill';
    pill.textContent = 'المتبقي: ' + item.count;
    var rem = item.count;
    pill.onclick = function() {
      if (rem > 1) { rem--; pill.textContent = 'المتبقي: ' + rem; }
      else { pill.textContent = '✅ تم'; pill.classList.add('completed'); }
    };
    card.innerHTML = '<div style="font-size:18px; font-weight:bold;">' + item.text + '</div>';
    card.appendChild(pill);
    box.appendChild(card);
  });
}

if (lib.nawawi) {
  lib.nawawi.forEach(function(h) {
    document.getElementById('hadithBox').innerHTML += '<div class="content-card"><h3>' + h.num + '. ' + h.title + '</h3><p>' + h.text + '</p><small>' + h.sharh + '</small></div>';
  });
}

if (lib.names99) {
  var grid = '<div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(145px,1fr)); gap:8px;">';
  lib.names99.forEach(function(n, i) {
    grid += '<div class="content-card" style="text-align:center; margin:0;"><small>' + (i + 1) + '</small><div style="font-size:20px; font-weight:bold; color:var(--primary);">' + n.name + '</div><small>' + n.meaning + '</small></div>';
  });
  document.getElementById('namesBox').innerHTML = grid + '</div>';
}

if (lib.ruqyah) {
  lib.ruqyah.forEach(function(r) {
    document.getElementById('ruqyahBox').innerHTML += '<div class="content-card"><h3>' + r.title + '</h3><p>' + r.text + '</p></div>';
  });
}

var tCur = 0, tTot = parseInt(localStorage.getItem('total_tasbih_all') || '0', 10);
document.getElementById('totalTasbih').textContent = tTot;
function addTasbih() {
  tCur++;
  tTot++;
  localStorage.setItem('total_tasbih_all', tTot);
  document.getElementById('tasbihCounter').textContent = tCur;
  document.getElementById('totalTasbih').textContent = tTot;
}
function zeroTasbih() { tCur = 0; document.getElementById('tasbihCounter').textContent = '0'; }
function changeFont(d) {
  fontSize = Math.min(46, Math.max(18, fontSize + d));
  document.getElementById('readerAyahs').style.fontSize = fontSize + 'px';
}
function toggleDark() { document.body.classList.toggle('dark-mode'); }

function setQuranFont(type) {
  var el = document.getElementById('readerAyahs');
  if (!el) return;
  if (type === 'othmani') el.style.fontFamily = "'Amiri Quran', serif";
  else if (type === 'scheherazade') el.style.fontFamily = "'Scheherazade New', 'Traditional Arabic', serif";
  else el.style.fontFamily = "'Cairo', sans-serif";
}

calcPrayerTimes();
updateAdhanBtnUI();
refreshAdhanOfflineStatus();
renderKhatmah();
if (quranData.length > 0) buildSurahList(quranData);
loadAzkarCat('sabah');
refreshBookmarkUI();
requestAllAppPermissions();
setInterval(tickPrayerCountdown, 1000);
