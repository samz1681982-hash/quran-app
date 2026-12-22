function updateHijriBanner() {
  try {
    var now = new Date();
    var hijriStr = new Intl.DateTimeFormat('ar-SA-u-ca-islamic', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' }).format(now);
    var dayNum = parseInt(new Intl.DateTimeFormat('en-u-ca-islamic', { day: 'numeric' }).format(now), 10);
    var wd = now.getDay();
    var extra = '';
    if (dayNum === 13 || dayNum === 14 || dayNum === 15) extra = ' • ✨ اليوم من الأيام البيض المستحب صيامها';
    else if (wd === 1 || wd === 4) extra = ' • ✨ اليوم يستحب صيامه (الإثنين / الخميس)';
    document.getElementById('hijriDateBanner').textContent = '📅 ' + hijriStr + extra;
  } catch (e) {
    document.getElementById('hijriDateBanner').textContent = '📅 المصحف والموسوعة الإسلامية الشاملة';
  }
}
updateHijriBanner();

function goPage(id) {
  document.querySelectorAll('.page').forEach(function(p) { p.classList.remove('active'); });
  document.getElementById('page_' + id).classList.add('active');
  document.querySelectorAll('.nav-item').forEach(function(n) { n.classList.remove('active'); });
  var nav = document.getElementById('nav_' + id);
  if (nav) nav.classList.add('active');
  if (id === 'favorites') renderFavorites();
  window.scrollTo(0, 0);
}

var quranData = window.OFFLINE_QURAN || [];
var tafsirData = window.OFFLINE_TAFSIR || [];
var lib = window.ISLAMIC_LIBRARY || {};
var curSurah = 1;
var fontSize = 28;

function getBookmark() {
  try { return JSON.parse(localStorage.getItem('quran_exact_bookmark') || 'null'); } catch (e) { return null; }
}
function refreshBookmarkUI() {
  var bm = getBookmark();
  var el = document.getElementById('bookmarkInfoText');
  if (bm && el) el.textContent = '🔖 العلامة: ' + bm.surahName + ' — آية (' + bm.ayahNum + ')';
}
function setExactBookmark(surahNum, surahName, ayahNum) {
  localStorage.setItem('quran_exact_bookmark', JSON.stringify({ surahNum: surahNum, surahName: surahName, ayahNum: ayahNum }));
  refreshBookmarkUI();
  openSurah(surahNum, ayahNum);
  document.getElementById('tafsirModal').style.display = 'none';
  alert('✅ تم حفظ العلامة المرجعية عند: ' + surahName + ' (آية ' + ayahNum + ')');
}
function saveSurahTopBookmark() {
  var s = quranData[curSurah - 1];
  if (s) setExactBookmark(curSurah, s.name, 1);
}
function goBookmark() {
  var bm = getBookmark();
  if (!bm) {
    alert('💡 لم تحفظ علامة بعد. افتح أي سورة واضغط على الآية التي توقفت عندها ثم اختر (حفظ كعلامة).');
    goPage('quran');
    return;
  }
  openSurah(bm.surahNum, bm.ayahNum);
}

function getFavs() {
  try { return JSON.parse(localStorage.getItem('quran_fav_ayahs') || '[]'); } catch (e) { return []; }
}
function addFavoriteAyah(surahNum, surahName, ayahNum, text) {
  var favs = getFavs();
  if (favs.some(function(f) { return f.surahNum === surahNum && f.ayahNum === ayahNum; })) {
    alert('⭐ هذه الآية محفوظة في المفضلة بالفعل.');
    return;
  }
  favs.push({ surahNum: surahNum, surahName: surahName, ayahNum: ayahNum, text: text });
  localStorage.setItem('quran_fav_ayahs', JSON.stringify(favs));
  alert('✅ تمت إضافة الآية إلى سجل المفضلة بنجاح!');
}
function renderFavorites() {
  var box = document.getElementById('favoritesListBox');
  var favs = getFavs();
  if (favs.length === 0) {
    box.innerHTML = '<div class="content-card" style="text-align:center;">لا توجد آيات مفضلة بعد. اضغط على أي آية أثناء القراءة واختر (إضافة للمفضلة).</div>';
    return;
  }
  box.innerHTML = '';
  favs.forEach(function(f, idx) {
    var div = document.createElement('div');
    div.className = 'content-card';
    div.innerHTML = '<div style="display:flex; justify-content:space-between;"><strong style="color:var(--primary);">' + f.surahName + ' — آية (' + f.ayahNum + ')</strong><button class="icon-btn" style="background:#b91c1c;" onclick="delFav(' + idx + ')">حذف</button></div><p style="font-family:Traditional Arabic,serif; font-size:23px; margin:8px 0;">' + f.text + '</p><button class="count-pill" style="margin:0;" onclick="openSurah(' + f.surahNum + ',' + f.ayahNum + ')">الذهاب للآية في المصحف</button>';
    box.appendChild(div);
  });
}
function delFav(idx) {
  var favs = getFavs();
  favs.splice(idx, 1);
  localStorage.setItem('quran_fav_ayahs', JSON.stringify(favs));
  renderFavorites();
}

function generateAyahImage(surahName, ayahNum, text) {
  var canvas = document.getElementById('cardCanvas');
  var ctx = canvas.getContext('2d');
  var grad = ctx.createLinearGradient(0, 0, 800, 500);
  grad.addColorStop(0, '#072617');
  grad.addColorStop(1, '#145335');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 800, 500);
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 10;
  ctx.strokeRect(20, 20, 760, 460);

  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 26px Tahoma';
  ctx.textAlign = 'center';
  ctx.fillText('﴿ ' + surahName + ' — آية ' + ayahNum + ' ﴾', 400, 75);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px Traditional Arabic, Tahoma';
  var words = text.split(' ');
  var lines = [], curLine = '';
  for (var i = 0; i < words.length; i++) {
    var test = curLine + words[i] + ' ';
    if (ctx.measureText(test).width > 680 && i > 0) {
      lines.push(curLine);
      curLine = words[i] + ' ';
    } else {
      curLine = test;
    }
  }
  lines.push(curLine);
  var startY = 230 - (lines.length * 22);
  lines.slice(0, 6).forEach(function(ln, idx) {
    ctx.fillText(ln.trim(), 400, startY + idx * 46);
  });

  ctx.fillStyle = '#d4af37';
  ctx.font = 'bold 18px Tahoma';
  ctx.fillText('🤲 صدقة جارية — تطبيق المصحف والموسوعة الإسلامية (أحمد صبري علي)', 400, 445);

  var a = document.createElement('a');
  a.href = canvas.toDataURL('image/png');
  a.download = 'ayah_card_' + ayahNum + '.png';
  a.click();
}

// قاعدة بيانات تخزين الصوتيات (التلاوات + الأذان) للعمل بدون نت
var audioDbPromise = new Promise(function(resolve) {
  var req = indexedDB.open('QuranAudioOfflineDB', 1);
  req.onupgradeneeded = function(e) { e.target.result.createObjectStore('audioStore'); };
  req.onsuccess = function(e) { resolve(e.target.result); };
  req.onerror = function() { resolve(null); };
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

// مشغل القراء + زر تحميل التلاوات بدون نت
function getCurrentAudioInfo() {
  var val = document.getElementById('reciterSelect').value;
  var parts = val.split('|');
  var padded = String(curSurah).padStart(3, '0');
  var url = 'https://' + parts[0] + '.mp3quran.net/' + parts[1] + '/' + padded + '.mp3';
  var key = parts[1] + '_' + padded;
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
      dlBtn.textContent = '✅ التلاوة محمّلة على هاتفك';
    } else {
      player.src = info.url;
      statusEl.textContent = '🌐 بث مباشر بالإنترنت';
      dlBtn.textContent = '📥 تحميل تلاوة هذه السورة بدون نت';
    }
  });
}

function downloadSurahAudioOffline() {
  var info = getCurrentAudioInfo();
  var dlBtn = document.getElementById('saveAudioOfflineBtn');
  dlBtn.disabled = true;
  dlBtn.textContent = '⏳ جاري تحميل التلاوة وحفظها...';

  fetch(info.url)
    .then(function(res) {
      if (!res.ok) throw new Error('Network error');
      return res.blob();
    })
    .then(function(blob) { return saveAudioBlob(info.key, blob); })
    .then(function() {
      dlBtn.disabled = false;
      updateReciterAudio();
      alert('✅ تم تحميل التلاوة وحفظها! يمكنك الآن سماعها في أي وقت بدون إنترنت.');
    })
    .catch(function() {
      dlBtn.disabled = false;
      dlBtn.textContent = '📥 إعادة محاولة التحميل';
      alert('⚠️ يرجى التأكد من الاتصال بالإنترنت أثناء تحميل التلاوة لأول مرة.');
    });
}

function buildSurahList(list) {
  var box = document.getElementById('surahListContainer');
  box.innerHTML = '';
  list.forEach(function(s) {
    var typeAr = s.revelationType === 'Meccan' ? 'مكية' : 'مدنية';
    var row = document.createElement('div');
    row.className = 'surah-row';
    row.innerHTML = '<div><span class="surah-badge">' + s.number + '</span><strong>' + s.name + '</strong></div><small>' + typeAr + ' • ' + s.ayahs.length + ' آية</small>';
    row.onclick = function() { openSurah(s.number, null); };
    box.appendChild(row);
  });
}

function filterSurahList() {
  var q = document.getElementById('surahSearch').value.trim();
  buildSurahList(quranData.filter(function(s) { return s.name.indexOf(q) !== -1 || String(s.number) === q; }));
}

function openSurah(num, highlightAyah) {
  curSurah = num;
  updateReciterAudio();
  var s = quranData[num - 1];
  var t = tafsirData[num - 1];
  if (!s) return;
  var bm = getBookmark();

  document.getElementById('readerSurahName').textContent = s.name;
  document.getElementById('readerSurahMeta').textContent = (s.revelationType === 'Meccan' ? 'مكية' : 'مدنية') + ' • ' + s.ayahs.length + ' آية • اضغط على أي آية للتفسير أو الخيارات';
  document.getElementById('readerBismillah').style.display = (num === 1 || num === 9) ? 'none' : 'block';

  var box = document.getElementById('readerAyahs');
  box.innerHTML = '';
  s.ayahs.forEach(function(a, i) {
    var txt = a.text;
    if (num !== 1 && a.numberInSurah === 1) {
      txt = txt.replace('بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ', '').replace('بِسۡمِ ٱللَّهِ ٱلرَّحۡمَـٰنِ ٱلرَّحِیمِ ', '');
    }
    var sp = document.createElement('span');
    var isBm = (bm && bm.surahNum === num && bm.ayahNum === a.numberInSurah) || (highlightAyah === a.numberInSurah);
    sp.className = 'ayah-item' + (isBm ? ' bookmarked-ayah' : '');
    sp.id = 'ayah_el_' + a.numberInSurah;
    sp.innerHTML = txt + ' <span class="ayah-num">' + a.numberInSurah + '</span> ';
    sp.onclick = function() {
      document.getElementById('mTitle').textContent = '📖 ' + s.name + ' — آية (' + a.numberInSurah + ')';
      document.getElementById('mAyah').textContent = txt;
      document.getElementById('mBody').textContent = (t && t.ayahs[i]) ? t.ayahs[i].text : '';
      document.getElementById('saveAyahBookmarkBtn').onclick = function() { setExactBookmark(num, s.name, a.numberInSurah); };
      document.getElementById('addFavAyahBtn').onclick = function() { addFavoriteAyah(num, s.name, a.numberInSurah, txt); };
      document.getElementById('downloadCardBtn').onclick = function() { generateAyahImage(s.name, a.numberInSurah, txt); };
      document.getElementById('shareAyahBtn').onclick = function() {
        var shareText = '﴿' + txt + '﴾ [' + s.name + ': ' + a.numberInSurah + ']\n\n🤲 من تطبيق المصحف والموسوعة الإسلامية (صدقة جارية — تطوير: أحمد صبري علي)';
        window.open('https://' + 'wa.me/?text=' + encodeURIComponent(shareText), '_blank');
      };
      document.getElementById('tafsirModal').style.display = 'flex';
    };
    box.appendChild(sp);
  });
  goPage('reader');
  if (highlightAyah) {
    setTimeout(function() {
      var target = document.getElementById('ayah_el_' + highlightAyah);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 150);
  }
}

function prevSurah() { if (curSurah > 1) openSurah(curSurah - 1, null); }
function nextSurah() { if (curSurah < 114) openSurah(curSurah + 1, null); }

// نظام المؤذن الكامل بدون نت (مع حفظ الأذان في ذاكرة الهاتف الدائمة)
var adhanEnabled = localStorage.getItem('adhan_alert_on') !== '0';
var savedMuezzin = localStorage.getItem('selected_muezzin_file') || 'makkah.mp3';
var todayPrayersList = [];
var lastAlertedPrayer = '';

var adhanRemoteUrls = {
  'makkah.mp3': 'https://islamcan.com',
  'madinah.mp3': 'https://islamcan.com',
  'refaat.mp3': 'https://islamcan.com'
};

var muezzinSel = document.getElementById('muezzinSelect');
if (muezzinSel) {
  muezzinSel.value = savedMuezzin;
  var dlAdhanBtn = document.createElement('button');
  dlAdhanBtn.id = 'downloadAdhanOfflineBtn';
  dlAdhanBtn.className = 'icon-btn';
  dlAdhanBtn.style.cssText = 'width:100%; margin-top:6px; background:#0f5132;';
  dlAdhanBtn.onclick = downloadCurrentAdhanOffline;
  muezzinSel.parentNode.appendChild(dlAdhanBtn);
}

function refreshAdhanOfflineStatus() {
  var btn = document.getElementById('downloadAdhanOfflineBtn');
  if (!btn) return;
  getAudioBlob('ADHAN_' + savedMuezzin).then(function(blob) {
    if (blob) {
      btn.textContent = '✅ صوت هذا المؤذن محفوظ ويعمل بدون نت 100%';
      btn.style.background = '#15803d';
    } else {
      btn.textContent = '📥 تحميل وحفظ صوت هذا المؤذن للعمل بدون نت';
      btn.style.background = '#b45309';
    }
  });
}

function downloadCurrentAdhanOffline() {
  var btn = document.getElementById('downloadAdhanOfflineBtn');
  var url = adhanRemoteUrls[savedMuezzin];
  btn.disabled = true;
  btn.textContent = '⏳ جاري تحميل وحفظ صوت الأذان الكامل...';

  fetch(url)
    .then(function(r) { if (!r.ok) throw new Error(); return r.blob(); })
    .then(function(blob) { return saveAudioBlob('ADHAN_' + savedMuezzin, blob); })
    .then(function() {
      btn.disabled = false;
      refreshAdhanOfflineStatus();
      alert('✅ تم حفظ صوت الأذان الكامل على هاتفك! سيؤذن الآن بدون نت في كل صلاة.');
    })
    .catch(function() {
      btn.disabled = false;
      refreshAdhanOfflineStatus();
      alert('⚠️ يرجى الاتصال بالإنترنت لمرة واحدة فقط لتحميل صوت الأذان.');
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
  if (adhanEnabled) {
    btn.textContent = '🔔 المؤذن: مُفعّل ✅';
    btn.style.background = '#15803d';
    btn.style.color = '#fff';
  } else {
    btn.textContent = '🔔 تفعيل تنبيه المؤذن';
    btn.style.background = 'var(--gold)';
    btn.style.color = '#072617';
  }
}

function toggleAdhanAlert() {
  adhanEnabled = !adhanEnabled;
  localStorage.setItem('adhan_alert_on', adhanEnabled ? '1' : '0');
  updateAdhanBtnUI();
  if (adhanEnabled) playAdhanSound();
}

function playAdhanSound() {
  var aud = document.getElementById('adhanAudioPlayer');
  if (!aud) return;
  getAudioBlob('ADHAN_' + savedMuezzin).then(function(blob) {
    if (blob) {
      aud.src = URL.createObjectURL(blob);
    } else {
      aud.src = adhanRemoteUrls[savedMuezzin] || adhanRemoteUrls['makkah.mp3'];
    }
    aud.currentTime = 0;
    aud.play().catch(function() {});
  });
}

function stopAdhanSound() {
  var aud = document.getElementById('adhanAudioPlayer');
  if (aud) { aud.pause(); aud.currentTime = 0; }
}

function calcPrayerTimes() {
  var coords = document.getElementById('citySelect').value.split('|');
  var lat = parseFloat(coords[0]);
  var lon = parseFloat(coords[1]);
  var now = new Date();
  var start = new Date(now.getFullYear(), 0, 0);
  var dayOfYear = Math.floor((now - start) / 86400000);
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
    var hr = Math.floor(h);
    var mn = Math.round((h - hr) * 60);
    if (mn === 60) { hr++; mn = 0; }
    var d = new Date();
    d.setHours(hr, mn, 0, 0);
    return d;
  }
  function fmt(d) {
    var hr = d.getHours(), mn = d.getMinutes();
    var ap = hr >= 12 ? 'م' : 'ص';
    var h12 = hr % 12 || 12;
    return String(h12).padStart(2, '0') + ':' + String(mn).padStart(2, '0') + ' ' + ap;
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

  var html = '';
  todayPrayersList.forEach(function(r) {
    html += '<div class="prayer-row"><span>' + r.icon + ' ' + r.name + '</span><span style="color:var(--primary);">' + fmt(r.time) + '</span></div>';
  });
  document.getElementById('prayerTimesBox').innerHTML = html;

  var mLat = 21.4225 * Math.PI / 180, mLon = 39.8262 * Math.PI / 180;
  var dLon = mLon - (lon * Math.PI / 180);
  var y = Math.sin(dLon) * Math.cos(mLat);
  var x = Math.cos(latRad) * Math.sin(mLat) - Math.sin(latRad) * Math.cos(mLat) * Math.cos(dLon);
  var brng = Math.round((Math.atan2(y, x) * 180 / Math.PI + 360) % 360);
  document.getElementById('qiblaAngleText').textContent = brng + '° من الشمال (باتجاه الجنوب الشرقي)';
}

function tickPrayerCountdown() {
  if (todayPrayersList.length === 0) return;
  var now = new Date();
  var nextP = null;
  for (var i = 0; i < todayPrayersList.length; i++) {
    if (todayPrayersList[i].isPrayer && todayPrayersList[i].time > now) {
      nextP = todayPrayersList[i];
      break;
    }
  }
  if (!nextP) {
    var tomorrowFajr = new Date(todayPrayersList[0].time.getTime() + 86400000);
    nextP = { name: 'الفجر', time: tomorrowFajr };
  }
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
    playAdhanSound();
  }
}
calcPrayerTimes();
updateAdhanBtnUI();
refreshAdhanOfflineStatus();
setInterval(tickPrayerCountdown, 1000);

var khatmahDone = JSON.parse(localStorage.getItem('khatmah_juz_done') || '{}');
function renderKhatmah() {
  var days = parseInt(document.getElementById('khatmahDays').value, 10);
  var perDay = (30 / days);
  var box = document.getElementById('khatmahListBox');
  box.innerHTML = '';
  var completedCount = 0;
  for (var j = 1; j <= 30; j++) {
    if (khatmahDone[j]) completedCount++;
    var dayLabel = Math.ceil(j / perDay);
    var div = document.createElement('div');
    div.className = 'khatmah-item';
    div.innerHTML = '<div><strong>الجزء (' + j + ')</strong> <small style="color:#64748b;">• ورد اليوم ' + dayLabel + '</small></div>';
    var btn = document.createElement('button');
    btn.className = 'count-pill' + (khatmahDone[j] ? ' completed' : '');
    btn.style.margin = '0';
    btn.textContent = khatmahDone[j] ? '✅ تمت القراءة' : 'تحديد كمقروء';
    (function(juzNum) {
      btn.onclick = function() {
        khatmahDone[juzNum] = !khatmahDone[juzNum];
        localStorage.setItem('khatmah_juz_done', JSON.stringify(khatmahDone));
        renderKhatmah();
      };
    })(j);
    div.appendChild(btn);
    box.appendChild(div);
  }
  document.getElementById('khatmahProgressText').textContent = 'نسبة الإنجاز: ' + completedCount + ' من 30 جزءاً (' + Math.round((completedCount/30)*100) + '%)';
}
renderKhatmah();

function calcZakat() {
  var money = parseFloat(document.getElementById('zakatMoney').value || '0');
  var gold = parseFloat(document.getElementById('goldPrice').value || '4000');
  var nisab = 85 * gold;
  var res = document.getElementById('zakatResultBox');
  if (money < nisab) {
    res.innerHTML = '💡 المبلغ أقل من نصاب الزكاة الحالي (' + nisab.toLocaleString() + ' جنيهاً)، فلا زكاة واجبة عليه.';
    res.style.color = '#64748b';
  } else {
    var zakat = money * 0.025;
    res.innerHTML = '✅ بلغ المال النصاب! مقدار الزكاة الواجب إخراجها (2.5%): <span style="color:#15803d; font-size:22px;">' + zakat.toLocaleString() + ' جنيهاً</span>';
    res.style.color = 'var(--primary)';
  }
}

function normalizeArabic(str) {
  return str.replace(/[\u064B-\u065F\u0670]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي');
}
function searchInQuran() {
  var q = normalizeArabic(document.getElementById('ayahSearchInput').value.trim());
  var resBox = document.getElementById('searchResultsBox');
  if (q.length < 2) { resBox.innerHTML = '<div class="content-card">اكتب حرفين أو أكثر للبحث.</div>'; return; }
  resBox.innerHTML = '';
  var found = 0;
  quranData.forEach(function(s) {
    s.ayahs.forEach(function(a) {
      if (normalizeArabic(a.text).indexOf(q) !== -1 && found < 80) {
        found++;
        var div = document.createElement('div');
        div.className = 'content-card';
        div.style.cursor = 'pointer';
        div.innerHTML = '<strong style="color:var(--primary);">' + s.name + ' — آية (' + a.numberInSurah + ')</strong><p style="font-family:Traditional Arabic,serif; font-size:22px; margin:6px 0 0 0;">' + a.text + '</p>';
        div.onclick = function() { openSurah(s.number, a.numberInSurah); };
        resBox.appendChild(div);
      }
    });
  });
  if (found === 0) resBox.innerHTML = '<div class="content-card">لم يتم العثور على نتائج مطابقة.</div>';
}

function loadAzkarCat(cat, btnEl) {
  if (btnEl) {
    document.querySelectorAll('.cat-btn').forEach(function(b) { b.classList.remove('active'); });
    btnEl.classList.add('active');
  }
  var box = document.getElementById('azkarCardsBox');
  box.innerHTML = '';
  var list = (lib.azkar && lib.azkar[cat]) ? lib.azkar[cat] : [];
  list.forEach(function(item) {
    var card = document.createElement('div');
    card.className = 'content-card';
    var pill = document.createElement('button');
    pill.className = 'count-pill';
    pill.textContent = 'التكرار المتبقي: ' + item.count;
    var rem = item.count;
    pill.onclick = function() {
      if (rem > 1) { rem--; pill.textContent = 'التكرار المتبقي: ' + rem; }
      else { pill.textContent = '✅ تم بحمد الله'; pill.classList.add('completed'); }
    };
    card.innerHTML = '<div style="font-size:18px; font-weight:bold;">' + item.text + '</div>' + (item.note ? '<small style="color:#64748b; display:block; margin-top:4px;">' + item.note + '</small>' : '');
    card.appendChild(pill);
    box.appendChild(card);
  });
}

if (lib.nawawi) {
  var hBox = document.getElementById('hadithBox');
  lib.nawawi.forEach(function(h) {
    hBox.innerHTML += '<div class="content-card"><h3 style="margin:0 0 8px 0; color:var(--primary);">' + h.num + '. ' + h.title + '</h3><p style="font-size:17px; font-weight:bold;">' + h.text + '</p><div style="background:rgba(212,175,55,0.14); padding:10px; border-radius:8px; font-size:14.5px;"><strong>الفائدة والشرح:</strong> ' + h.sharh + '</div></div>';
  });
}

if (lib.names99) {
  var nBox = document.getElementById('namesBox');
  var grid = '<div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(150px,1fr)); gap:10px;">';
  lib.names99.forEach(function(n, i) {
    grid += '<div class="content-card" style="text-align:center; margin:0; padding:12px;"><small style="color:var(--gold); font-weight:bold;">' + (i+1) + '</small><div style="font-size:21px; font-weight:bold; color:var(--primary); margin:4px 0;">' + n.name + '</div><small style="font-size:12px;">' + n.meaning + '</small></div>';
  });
  nBox.innerHTML = grid + '</div>';
}

if (lib.ruqyah) {
  var rBox = document.getElementById('ruqyahBox');
  lib.ruqyah.forEach(function(r) {
    rBox.innerHTML += '<div class="content-card"><h3 style="margin:0 0 8px 0; color:var(--primary);">' + r.title + '</h3><p style="font-size:18px; line-height:2;">' + r.text + '</p></div>';
  });
}

var tCur = 0;
var tTot = parseInt(localStorage.getItem('total_tasbih_all') || '0', 10);
document.getElementById('totalTasbih').textContent = tTot;
function addTasbih() {
  tCur++; tTot++;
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

if (quranData.length > 0) buildSurahList(quranData);
loadAzkarCat('sabah');
refreshBookmarkUI();
