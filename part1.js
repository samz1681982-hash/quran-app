function goPage(id) {
  var pages = document.querySelectorAll('.page');
  for (var i = 0; i < pages.length; i++) pages[i].classList.remove('active');
  var target = document.getElementById('page_' + id);
  if (target) target.classList.add('active');
  var navs = document.querySelectorAll('.nav-item');
  for (var j = 0; j < navs.length; j++) navs[j].classList.remove('active');
  var nav = document.getElementById('nav_' + id);
  if (nav) nav.classList.add('active');
  if (id === 'favorites' && window.renderFavorites) window.renderFavorites();
  window.scrollTo(0, 0);
}

try {
  var hStr = new Intl.DateTimeFormat('ar-SA-u-ca-islamic', { day: 'numeric', month: 'long', year: 'numeric', weekday: 'long' }).format(new Date());
  document.getElementById('hijriDateBanner').textContent = '📅 ' + hStr;
} catch (e) {}

var quranData = window.OFFLINE_QURAN || [];
var tafsirData = window.OFFLINE_TAFSIR || [];
var lib = window.ISLAMIC_LIBRARY || {};
var curSurah = 1;
var fontSize = 27;

function setPaperTheme(mode) {
  document.body.classList.remove('sepia-mode', 'dark-mode');
  if (mode === 'sepia') document.body.classList.add('sepia-mode');
  if (mode === 'dark') document.body.classList.add('dark-mode');
}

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
  for (var i = 0; i < favs.length; i++) {
    if (favs[i].surahNum === surahNum && favs[i].ayahNum === ayahNum) { alert('⭐ الآية محفوظة بالفعل.'); return; }
  }
  favs.push({ surahNum: surahNum, surahName: surahName, ayahNum: ayahNum, text: text });
  localStorage.setItem('quran_fav_ayahs', JSON.stringify(favs));
  alert('✅ تمت الإضافة للمفضلة!');
}
function renderFavorites() {
  var box = document.getElementById('favoritesListBox');
  var favs = getFavs();
  if (favs.length === 0) {
    box.innerHTML = '<div class="content-card" style="text-align:center;">لا توجد آيات مفضلة بعد.</div>';
    return;
  }
  box.innerHTML = '';
  favs.forEach(function(f, idx) {
    var div = document.createElement('div');
    div.className = 'content-card';
    div.innerHTML = '<div style="display:flex; justify-content:space-between;"><strong style="color:var(--primary);">' + f.surahName + ' — آية (' + f.ayahNum + ')</strong><button class="icon-btn" style="background:#b91c1c;" onclick="delFav(' + idx + ')">حذف</button></div><p style="font-family:Amiri Quran,Traditional Arabic,serif; font-size:23px; margin:8px 0;">' + f.text + '</p><button class="count-pill" style="margin:0;" onclick="openSurah(' + f.surahNum + ',' + f.ayahNum + ')">الذهاب للآية</button>';
    box.appendChild(div);
  });
}
function delFav(idx) {
  var favs = getFavs();
  favs.splice(idx, 1);
  localStorage.setItem('quran_fav_ayahs', JSON.stringify(favs));
  renderFavorites();
}

function buildSurahList(list) {
  var box = document.getElementById('surahListContainer');
  if (!box) return;
  box.innerHTML = '';
  list.forEach(function(s) {
    var typeAr = s.revelationType === 'Meccan' ? 'مكية' : 'مدنية';
    var row = document.createElement('div');
    row.className = 'surah-row';
    row.innerHTML = '<div class="surah-left"><div class="surah-star-badge"><span>' + s.number + '</span></div><div><div class="surah-name-ar">' + s.name + '</div><small style="color:#64748b;">ترتيبها: ' + s.number + ' • ' + typeAr + '</small></div></div><span class="surah-meta-tag">' + s.ayahs.length + ' آية</span>';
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
  if (window.updateReciterAudio) window.updateReciterAudio();
  var s = quranData[num - 1];
  var t = tafsirData[num - 1];
  if (!s) return;
  var bm = getBookmark();
  document.getElementById('readerSurahName').textContent = s.name;
  document.getElementById('readerSurahMeta').textContent = 'سورة رقم (' + s.number + ') • ' + (s.revelationType === 'Meccan' ? 'مكية' : 'مدنية') + ' • عدد آياتها: ' + s.ayahs.length;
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
    sp.innerHTML = txt + ' <span class="ayah-ornament">﴿' + a.numberInSurah + '﴾</span> ';
    sp.onclick = function() {
      document.getElementById('mTitle').textContent = '📖 ' + s.name + ' — آية (' + a.numberInSurah + ')';
      document.getElementById('mAyah').textContent = txt;
      document.getElementById('mBody').textContent = (t && t.ayahs[i]) ? t.ayahs[i].text : '';
      document.getElementById('saveAyahBookmarkBtn').onclick = function() { setExactBookmark(num, s.name, a.numberInSurah); };
      document.getElementById('addFavAyahBtn').onclick = function() { addFavoriteAyah(num, s.name, a.numberInSurah, txt); };
      document.getElementById('shareAyahBtn').onclick = function() {
        var shareText = '﴿' + txt + '﴾ [' + s.name + ': ' + a.numberInSurah + ']\n🤲 صدقة جارية — المصحف والموسوعة الإسلامية';
        window.open('https://wa.me' + encodeURIComponent(shareText), '_blank');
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
