/* Verbum Studio — Interactive Application Controller */
(function () {
  'use strict';

  var STORAGE_KEY = 'verbum_studio_state_v1';

  var defaultState = {
    theme: 'light',
    readerSize: 17,
    translation: 'KJV',
    currentBookId: 'psa',
    currentChapter: 23,
    selectedVerse: 1,
    activeCommentary: 'jfb',
    testamentFilter: 'ALL',
    concFilter: 'ALL',
    bookmarks: [], // { refKey, refLabel, text, savedAt }
    highlights: {}, // refKey -> 'gold'|'sage'|'sky'|'rose'
    notes: {},      // refKey -> { refLabel, text, updatedAt }
    savedSermons: [],
    onlineCache: {}, // chapterKey -> { bookId, book, chapter, translation, title, verses }
    userImports: { full_kjv: {}, full_telugu: {}, telugu_fixes: {}, full_comm_cache: {}, niv: {}, jfb: {}, matthewHenry: {}, macarthur: {}, expositors: {} },
    apiSettings: { apiBibleKey: '', apiBibleId: '', aiEndpoint: '', aiModel: 'gpt-4o-mini', aiKey: '' }
  };

  var pendingFetches = {};
  var failedFetches = {};
  var pendingTeluguFetches = {};
  var failedTeluguFetches = {};
  var expandedTruncVerses = {};
  var idbHydrated = false;

  var TELUGU_TRANSLATIONS = {
    TEL_IRV: { id: 'tel_irv', label: 'IRV తెలుగు (2019)' },
    TEL_OTSA: { id: 'tel_otsa', label: 'Biblica Open తెలుగు' },
    TEL_WP: { id: 'tel_wp', label: 'పవిత్ర బైబిల్ (Classic)' },
    PARALLEL_TE: { id: 'tel_irv', label: 'IRV తెలుగు (2019)' }
  };

  function isTeluguMode(trans) {
    return trans === 'TEL_IRV' || trans === 'TEL_OTSA' || trans === 'TEL_WP' || trans === 'PARALLEL_TE';
  }

  /* Universal Telugu Unicode normalizer fixing legacy encoding quirks (e.g., tel_wp Classic) */
  function cleanTeluguText(raw) {
    if (!raw) return '';
    var s = String(raw)
      // 1. Strip invisible zero-width spaces/joiners & soft hyphens (U+200B, U+200C, U+200D, U+FEFF, U+00AD)
      .replace(/[\u200B\u200C\u200D\uFEFF\u00AD]/g, '')
      // 2. Rejoin orphaned Telugu dependent vowel signs / anusvara / visarga separated by space
      .replace(/\s+([\u0C01-\u0C03\u0C3E-\u0C4C\u0C55\u0C56])/g, '$1');
    // 3. Reorder backwards vowel-sign-before-conjunct-virama (twice for stacked clusters; e.g. "మీ్మ"->"మ్మీ", "మి్మ"->"మ్మి")
    for (var pass = 0; pass < 2; pass++) {
      s = s.replace(/([\u0C15-\u0C39])([\u0C3E-\u0C4C\u0C55\u0C56])(\u0C4D[\u0C15-\u0C39])/g, '$1$3$2');
    }
    return s
      // 4. Fix legacy font-split double vowel corruption (e.g. "తివిు" -> "తిమి", "వీు" -> "మీ")
      .replace(/\u0C35\u0C3F\u0C41/g, '\u0C2E\u0C3F')
      .replace(/\u0C35\u0C40\u0C41/g, '\u0C2E\u0C40')
      // 5. Fix verified mojibake word in JHN 3:4 ("గర్బ éమందు" -> "గర్భమందు")
      .replace(/గర్బ\s*é\s*మందు/g, 'గర్భమందు')
      // 6. Join virama split by accidental space (e.g. "మ్ మ" -> "మ్మ")
      .replace(/([\u0C15-\u0C39]\u0C4D)\s+([\u0C15-\u0C39])/g, '$1$2')
      // 7. Strip stray embedded footnote digits glued to Telugu letters/marks (e.g. "యేసు2"->"యేసు", "మీద1"->"మీద")
      .replace(/([\u0C00-\u0C7F])\d+/g, '$1')
      // 8. Remove stray single 'ఒ' artifact immediately following comma/semicolon/colon (e.g. "కనెను,ఒ "->"కనెను, ")
      .replace(/([,;:])\s*ఒ\s+/g, '$1 ')
      // 9. Remove stray space before punctuation (e.g. after stripping inline {noteId} objects)
      .replace(/\s+([,;:.!?])/g, '$1')
      // 10. Ensure clean spacing after punctuation (incl. before opening curly quotes “ ‘)
      .replace(/([,;:])([\u0C00-\u0C7FA-Za-z“‘])/g, '$1 $2')
      .replace(/([.?!])([\u0C00-\u0C7F“‘])/g, '$1 $2')
      // 11. Ensure space after closing curly double quote before Telugu word (e.g. "”అన్నాడు."->"” అన్నాడు.")
      .replace(/”([\u0C00-\u0C7F])/g, '” $1')
      // 12. Restore collapsed word boundaries observed in Classic Telugu (tel_wp)
      .replace(/వచ్చిబోధకుడా/g, 'వచ్చి బోధకుడా')
      .replace(/నీకొదేముముసలివాడైన/g, 'నీకొదేము ముసలివాడైన')
      .replace(/చెప్పునదేమనగాతన/g, 'చెప్పునదేమనగా తన')
      .replace(/చెప్పునదేమనగాఎంతమాత్రము/g, 'చెప్పునదేమనగా ఎంతమాత్రము')
      .replace(/నడువకపాపుల/g, 'నడువక పాపుల')
      .replace(/సింహాసనాసీనుడైయున్నవాడుఇదిగో/g, 'సింహాసనాసీనుడైయున్నవాడు ఇదిగో')
      .replace(/అప్పుడుఇదిగో/g, 'అప్పుడు ఇదిగో')
      .replace(/దేవుడుచూచెను/g, 'దేవుడు చూచెను')
      .replace(/ఎట్లనగామీరు/g, 'ఎట్లనగా మీరు')
      // 13. Rejoin verified PDF line-break word splits & biblical names (preserving traditional BSI "నయస్సోనును")
      .replace(/అరా\s+మును/g, 'అరామును')
      .replace(/అమ్మీ\s+నాదాబు/g, 'అమ్మీనాదాబు')
      .replace(/అమ్మ\s+నాదాబు/g, 'అమ్మీనాదాబు')
      .replace(/అమ్మనాదాబు/g, 'అమ్మీనాదాబు')
      .replace(/సల్\s+మోను/g, 'సల్మోను')
      .replace(/యెహోషా\s+పాతు/g, 'యెహోషాపాతు')
      .replace(/షయల్తీ\s+యేలు/g, 'షయల్తీయేలు')
      .replace(/ఎల్యా\s+కీము/g, 'ఎల్యాకీము')
      .replace(/యాకో\s+బు/g, 'యాకోబు')
      .replace(/తరము\s+లన్నియు/g, 'తరములన్నియు')
      .replace(/పదు\s+నాలుగు/g, 'పదునాలుగు')
      .replace(/మొదలు\s+కొని/g, 'మొదలుకొని')
      .replace(/ద్వేషిం\s+చును/g, 'ద్వేషించును')
      .replace(/వెలు\s+గిచ్చుటకును/g, 'వెలుగిచ్చుటకును')
      .replace(/సమృ\s+ద్ధిగా/g, 'సమృద్ధిగా')
      .replace(/ఆశీర్వ\s+దించెను/g, 'ఆశీర్వదించెను')
      .replace(/అస్తమయ\s+మును/g, 'అస్తమయమును')
      .replace(/ప్రకార\s+మాయెను/g, 'ప్రకారమాయెను')
      .replace(/వృక్ష\s+మును/g, 'వృక్షమును')
      .replace(/నామ\s+మును/g, 'నామమును')
      .replace(/పరీక్షించుట\s+కును/g, 'పరీక్షించుటకును')
      .replace(/పట్టుకొం\s+దురు/g, 'పట్టుకొందురు')
      .replace(/కాపా\s+డును/g, 'కాపాడును')
      .replace(/ప్రాణ\s+మును/g, 'ప్రాణమును')
      .replace(/చేర్చు\s+కొనుటక/g, 'చేర్చుకొనుటక')
      .replace(/కుమా\s+రుని/g, 'కుమారుని')
      .replace(/యెరూష\s+లేము/g, 'యెరూషలేము')
      .replace(/సహో\s+దరుని/g, 'సహోదరుని')
      .replace(/కాచుకొను\s+చుండగా/g, 'కాచుకొనుచుండగా')
      .replace(/కృపాసత్యసంపూర్ణు\s+డుగా/g, 'కృపాసత్యసంపూర్ణుడుగా')
      .replace(/బోధ\s+కుడవని/g, 'బోధకుడవని')
      .replace(/మే\s+మెరుగుదుము/g, 'మేమెరుగుదుము')
      .replace(/మాంత్రి\s+కులును/g, 'మాంత్రికులును')
      .replace(/ఇశ్రా\s+యేలీయుల/g, 'ఇశ్రాయేలీయుల')
      .replace(/సర్వాధి\s+కారియైన/g, 'సర్వాధికారియైన')
      .replace(/గుమ్మము\s+లున్నవి/g, 'గుమ్మములున్నవి')
      .replace(/సువర్ణల\s+శునీయము/g, 'సువర్ణలశునీయము')
      .replace(/సంపా\s+దించిన/g, 'సంపాదించిన')
      .replace(/మహా\s+సభకు/g, 'మహాసభకు')
      .replace(/తోడన\s+వద్దు/g, 'తోడనవద్దు')
      .replace(/రక్షించు\s+ను/g, 'రక్షించును')
      .replace(/సమస్తవంశ\s+ములు/g, 'సమస్తవంశములు')
      .replace(/వ్యాధి\s+ననుభవించినవాడు\s+గాను/g, 'వ్యాధి ననుభవించినవాడుగాను')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /* High-confidence detector for upstream truncated verses in Classic Telugu (tel_wp) */
  function isTeluguWpTruncated(text) {
    if (!text) return false;
    var t = String(text).trim();
    if (!t) return false;
    // Ends in stray Latin-1 mojibake (e.g., JHN 3:2 "సూచకక్రి¸")
    if (/[\u0080-\u00A8\u00AA-\u00AF\u00B2-\u00B8\u00BC-\u00FF]$/.test(t)) return true;
    // Ends with bare virama (never a complete Telugu verse)
    if (/\u0C4D$/.test(t)) return true;
    // Ends with verified mid-word cut-offs from tel_wp
    if (/(కొనుటక|బలిపీఠవ|రప్పించుచు|సూచకక్రి)$/.test(t)) return true;
    // Ends with a dangling 1-syllable Telugu consonant fragment after space (e.g. " దె", " చె", " చూ")
    var m = t.match(/\s([\u0C15-\u0C39][\u0C3E-\u0C4C]?)$/);
    if (m && !/^(రా|పో|నీ|నా|మీ|లే|యే|తో|లో)$/.test(m[1])) return true;
    return false;
  }

  function getTeluguVerseOverride(transId, refKey) {
    var fixes = state.userImports && state.userImports.telugu_fixes;
    var entry = fixes && fixes[transId + '|' + refKey];
    if (!entry) return null;
    if (typeof entry === 'string') return { text: entry };
    return (typeof entry.text === 'string' && entry.text.trim()) ? entry : null;
  }

  function updateTeluguFixesStatus() {
    var el = $('teluguFixesCountText');
    if (!el) return;
    var fixes = (state.userImports && state.userImports.telugu_fixes) || {};
    var count = Object.keys(fixes).length;
    el.textContent = count > 0
      ? (count + ' saved local Telugu verse ' + (count === 1 ? 'fix' : 'fixes') + ' stored on this device.')
      : 'No local Telugu verse fixes saved yet.';
  }

  function resolvePreferredTeluguTrans() {
    if (state.translation === 'TEL_WP' || state.translation === 'TEL_IRV' || state.translation === 'TEL_OTSA') {
      return { id: TELUGU_TRANSLATIONS[state.translation].id, label: TELUGU_TRANSLATIONS[state.translation].label };
    }
    var fixes = (state.userImports && state.userImports.telugu_fixes) || {};
    var hasWpFixes = Object.keys(fixes).some(function (k) { return k.indexOf('tel_wp|') === 0; });
    if (hasWpFixes) return { id: 'tel_wp', label: TELUGU_TRANSLATIONS.TEL_WP.label };
    return { id: 'tel_irv', label: TELUGU_TRANSLATIONS.TEL_IRV.label };
  }

  function fetchTeluguChapterPromise(transId, meta, chNum) {
    var chKey = meta.id + ':' + chNum;
    var ck = transId + '|' + chKey;
    var cached = getCachedTeluguChapter(transId, chKey);
    if (cached && cached.verses && Object.keys(cached.verses).length) {
      return Promise.resolve(cached);
    }
    var usfm = toUsfmCode(meta.id);
    var url = 'https://bible.helloao.org/api/' + encodeURIComponent(transId) + '/' + encodeURIComponent(usfm) + '/' + chNum + '.json';
    return fetch(url)
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (data) {
        var ch = data && data.chapter;
        var verses = {};
        ((ch && ch.content) || []).forEach(function (item) {
          if (!item || item.type !== 'verse' || !item.number) return;
          var parts = Array.isArray(item.content) ? item.content : [item.content];
          var txt = parts.map(function (p) {
            if (typeof p === 'string') return p;
            if (p && typeof p === 'object' && p.text) return p.text;
            return '';
          }).join(' ').replace(/\s+/g, ' ').trim();
          if (txt) verses[String(item.number)] = cleanTeluguText(txt);
        });
        if (!Object.keys(verses).length) throw new Error('No verses returned');
        var entry = { bookName: (data.book && data.book.name) || meta.name, verses: verses };
        if (!state.userImports.full_telugu) state.userImports.full_telugu = {};
        state.userImports.full_telugu[ck] = entry;
        Promise.resolve(window.VERBUM_IDB ? window.VERBUM_IDB.setSlot('full_telugu', state.userImports.full_telugu) : true);
        return entry;
      })
      .catch(function () { return null; });
  }

  function parseBibleRefSegments(refStr) {
    if (!refStr || !Array.isArray(window.BIBLE_META)) return [];
    var books = window.BIBLE_META.slice().sort(function (a, b) { return b.name.length - a.name.length; });
    var segments = String(refStr).split(/\s*;\s*/);
    var out = [];
    segments.forEach(function (seg) {
      var s = seg.replace(/\([^)]*\)/g, '').trim();
      if (!s) return;
      var matchedMeta = null;
      var rest = '';
      for (var i = 0; i < books.length; i++) {
        var b = books[i];
        var names = [b.name];
        if (b.id === 'psa') names.push('Psalm');
        if (b.id === 'sng') names.push('Song of Songs');
        for (var j = 0; j < names.length; j++) {
          var esc = names[j].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
          var re = new RegExp('^' + esc + '\\s+(.+)$', 'i');
          var m = s.match(re);
          if (m) { matchedMeta = b; rest = m[1].trim(); break; }
        }
        if (matchedMeta) break;
      }
      if (!matchedMeta) return;
      var cm = rest.match(/^(\d+)(?:\s*:\s*([\d,\s\u2013\u2014\-]+))?/);
      if (!cm) return;
      var chNum = parseInt(cm[1], 10);
      if (!chNum || chNum < 1 || chNum > matchedMeta.chapters) return;
      var vList = [];
      if (cm[2]) {
        cm[2].split(',').forEach(function (part) {
          var p = part.trim();
          if (!p) return;
          var rm = p.match(/^(\d+)\s*[\u2013\u2014\-]\s*(\d+)$/);
          if (rm) {
            var a = parseInt(rm[1], 10), z = parseInt(rm[2], 10);
            if (a > z) { var t = a; a = z; z = t; }
            for (var n = a; n <= Math.min(z, a + 40); n++) vList.push(String(n));
          } else if (/^\d+$/.test(p)) {
            vList.push(String(parseInt(p, 10)));
          }
        });
      }
      out.push({ meta: matchedMeta, chapter: chNum, verses: vList });
    });
    return out;
  }

  function resolveDirectTeluguVerseText(refStr, transId) {
    var segs = parseBibleRefSegments(refStr);
    if (!segs.length) return Promise.resolve('');
    return Promise.all(segs.map(function (seg) {
      return fetchTeluguChapterPromise(transId, seg.meta, seg.chapter).then(function (chData) {
        if (!chData || !chData.verses) return '';
        var chKey = seg.meta.id + ':' + seg.chapter;
        var nums = seg.verses.length
          ? seg.verses
          : Object.keys(chData.verses).sort(function (a, b) { return Number(a) - Number(b); }).slice(0, 6);
        var parts = [];
        nums.forEach(function (vn) {
          var ov = getTeluguVerseOverride(transId, chKey + ':' + vn);
          var txt = ov ? ov.text : (chData.verses[vn] ? cleanTeluguText(chData.verses[vn]) : '');
          if (txt) parts.push(txt);
        });
        return parts.join(' ').trim();
      });
    })).then(function (chunks) {
      return chunks.filter(Boolean).join(' ').trim();
    });
  }

  function resolveDirectTeluguVersesForSermon(sermon) {
    var trans = resolvePreferredTeluguTrans();
    var result = {
      transId: trans.id,
      transLabel: trans.label,
      scriptureText: '',
      points: [],
      conclusionVerseText: ''
    };
    var jobs = [];
    if (sermon.primaryRefLabel) {
      jobs.push(resolveDirectTeluguVerseText(sermon.primaryRefLabel, trans.id).then(function (txt) {
        if (txt) result.scriptureText = txt;
      }));
    }
    if (sermon.conclusionRefLabel) {
      jobs.push(resolveDirectTeluguVerseText(sermon.conclusionRefLabel, trans.id).then(function (txt) {
        if (txt) result.conclusionVerseText = txt;
      }));
    }
    (sermon.points || []).forEach(function (pt, idx) {
      var slot = { verseText: '', supportVerseText: '' };
      result.points[idx] = slot;
      if (pt.refLabel) {
        jobs.push(resolveDirectTeluguVerseText(pt.refLabel, trans.id).then(function (txt) {
          if (txt) slot.verseText = txt;
        }));
      }
      if (pt.supportRefLabel) {
        jobs.push(resolveDirectTeluguVerseText(pt.supportRefLabel, trans.id).then(function (txt) {
          if (txt) slot.supportVerseText = txt;
        }));
      }
    });
    return Promise.all(jobs).then(function () { return result; });
  }

  function getCachedTeluguChapter(transId, chKey) {
    var slot = state.userImports && state.userImports.full_telugu;
    return (slot && slot[transId + '|' + chKey]) || null;
  }

  function fetchTeluguChapterOnline(transId, meta, chNum, userInitiated) {
    var chKey = meta.id + ':' + chNum;
    var ck = transId + '|' + chKey;
    if (pendingTeluguFetches[ck]) return;
    pendingTeluguFetches[ck] = true;
    delete failedTeluguFetches[ck];
    var usfm = toUsfmCode(meta.id);
    var url = 'https://bible.helloao.org/api/' + encodeURIComponent(transId) + '/' + encodeURIComponent(usfm) + '/' + chNum + '.json';
    if (userInitiated) toast('Loading Telugu chapter: ' + meta.name + ' ' + chNum + '...');
    fetch(url)
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (data) {
        var ch = data && data.chapter;
        var verses = {};
        ((ch && ch.content) || []).forEach(function (item) {
          if (!item || item.type !== 'verse' || !item.number) return;
          var parts = Array.isArray(item.content) ? item.content : [item.content];
          var txt = parts.map(function (p) {
            if (typeof p === 'string') return p;
            if (p && typeof p === 'object' && p.text) return p.text;
            return '';
          }).join(' ').replace(/\s+/g, ' ').trim();
          if (txt) verses[String(item.number)] = cleanTeluguText(txt);
        });
        if (!Object.keys(verses).length) throw new Error('No verses returned');
        if (!state.userImports.full_telugu) state.userImports.full_telugu = {};
        state.userImports.full_telugu[ck] = {
          bookName: (data.book && data.book.name) || meta.name,
          verses: verses
        };
        Promise.resolve(window.VERBUM_IDB ? window.VERBUM_IDB.setSlot('full_telugu', state.userImports.full_telugu) : true);
        delete pendingTeluguFetches[ck];
        if (state.currentBookId === meta.id && state.currentChapter === chNum) renderReader();
        if (editingTeluguFix && editingTeluguFix.chKey === chKey && transId === 'tel_irv') {
          renderTeluguFixIrvBox();
        }
        if (userInitiated) toast('Loaded Telugu ' + meta.name + ' ' + chNum + ' (' + Object.keys(verses).length + ' verses)!');
      })
      .catch(function (err) {
        delete pendingTeluguFetches[ck];
        failedTeluguFetches[ck] = err.message || 'Unavailable';
        if (state.currentBookId === meta.id && state.currentChapter === chNum) renderReader();
        if (userInitiated) toast('Could not load Telugu chapter: ' + err.message);
      });
  }

  var state = loadState();
  var currentSermon = null;
  var originalEnglishSermon = null;
  var editingNoteRef = null;
  var editingTeluguFix = null;
  var selectMode = false;
  var sermonSelectedVerses = []; // [{ refKey, refLabel, bookId, book, chapter, chapterKey, verse, text }]

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return JSON.parse(JSON.stringify(defaultState));
      var parsed = JSON.parse(raw);
      return Object.assign({}, JSON.parse(JSON.stringify(defaultState)), parsed, {
        userImports: Object.assign({ niv: {}, jfb: {}, matthewHenry: {}, macarthur: {}, expositors: {} }, parsed.userImports || {}),
        apiSettings: Object.assign({}, defaultState.apiSettings, parsed.apiSettings || {})
      });
    } catch (e) {
      return JSON.parse(JSON.stringify(defaultState));
    }
  }

  function saveState() {
    try {
      // Keep large imported Bibles/commentaries ONLY in IndexedDB, never localStorage
      var slim = Object.assign({}, state);
      delete slim.userImports;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(slim));
    } catch (e) {
      toast('Storage limit reached. Consider exporting a backup.');
    }
  }

  function hydrateImportsFromIDB() {
    if (!window.VERBUM_IDB) return Promise.resolve();
    var legacyImports = state.userImports || {};
    var hasLegacy = Object.keys(legacyImports).some(function (k) {
      return legacyImports[k] && Object.keys(legacyImports[k]).length > 0;
    });
    return window.VERBUM_IDB.getAllSlots().then(function (idbSlots) {
      var migrations = [];
      ['full_kjv', 'full_telugu', 'telugu_fixes', 'full_comm_cache', 'niv', 'jfb', 'matthewHenry', 'macarthur', 'expositors'].forEach(function (slot) {
        var existing = idbSlots[slot] || {};
        var legacy = legacyImports[slot] || {};
        if (hasLegacy && Object.keys(legacy).length > 0 && Object.keys(existing).length === 0) {
          idbSlots[slot] = legacy;
          migrations.push(window.VERBUM_IDB.setSlot(slot, legacy));
        }
      });
      state.userImports = idbSlots;
      return Promise.all(migrations).then(function () {
        if (migrations.length) saveState(); // drop legacy copy from localStorage
      });
    });
  }

  function $(id) { return document.getElementById(id); }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  var toastTimer = null;
  function toast(msg) {
    var el = $('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2800);
  }

  function getBookMeta(bookId) {
    return window.BIBLE_META.find(function (b) { return b.id === bookId; }) || window.BIBLE_META[0];
  }

  function getChapterData(chapterKey) {
    // 1. Prefer complete KJV stored in IndexedDB (from 1-tap full Bible download or auto-fetch)
    var full = state.userImports && state.userImports.full_kjv && state.userImports.full_kjv[chapterKey];
    var bundled = window.SCRIPTURE_CORPUS[chapterKey];
    if (full && Object.keys(full).length > 0) {
      var parts = chapterKey.split(':');
      var bMeta = getBookMeta(parts[0]);
      return {
        bookId: parts[0],
        book: bMeta.name,
        chapter: Number(parts[1]),
        translation: 'KJV',
        title: (bundled && bundled.title) || (bMeta.name + ' ' + parts[1]),
        verses: full,
        isComplete: true
      };
    }
    // 2. Fallback to onlineCache (if any) or curated offline sample
    var cached = state.onlineCache[chapterKey];
    if (cached && (!bundled || Object.keys(cached.verses || {}).length >= Object.keys(bundled.verses || {}).length)) {
      return cached;
    }
    return bundled || cached || null;
  }

  function bookHasOfflineChapters(bookId) {
    return Object.keys(window.SCRIPTURE_CORPUS).some(function (k) { return k.startsWith(bookId + ':'); }) ||
           Object.keys(state.onlineCache).some(function (k) { return k.startsWith(bookId + ':'); }) ||
           Object.keys((state.userImports && state.userImports.full_kjv) || {}).some(function (k) { return k.startsWith(bookId + ':'); }) ||
           Object.keys((state.userImports && state.userImports.niv) || {}).some(function (k) { return k.startsWith(bookId + ':'); });
  }

  function applyThemeAndFont() {
    document.documentElement.setAttribute('data-theme', state.theme);
    document.documentElement.style.setProperty('--reader-size', state.readerSize + 'px');
    var tc = $('themeColorMeta');
    if (tc) tc.setAttribute('content', state.theme === 'dark' ? '#141210' : '#7c2d12');
  }

  function closeMobileDrawers() {
    var sb = $('studySidebar');
    var sc = $('studyCommentary');
    var bd = $('drawerBackdrop');
    if (sb) sb.classList.remove('drawer-open');
    if (sc) sc.classList.remove('drawer-open');
    if (bd) bd.classList.remove('open');
  }

  function openMobileDrawer(kind) {
    closeMobileDrawers();
    var bd = $('drawerBackdrop');
    if (bd) bd.classList.add('open');
    if (kind === 'books' && $('studySidebar')) $('studySidebar').classList.add('drawer-open');
    if (kind === 'commentary' && $('studyCommentary')) $('studyCommentary').classList.add('drawer-open');
  }

  function switchTab(tabName) {
    closeMobileDrawers();
    document.querySelectorAll('.nav-tab, .mobile-tab').forEach(function (btn) {
      btn.classList.toggle('active', btn.dataset.tab === tabName);
    });
    document.querySelectorAll('.tab-panel').forEach(function (panel) {
      panel.classList.toggle('active', panel.id === 'tab-' + tabName);
    });
    if (tabName === 'concordance') renderConcordance();
    if (tabName === 'library') renderLibrary();
    if (tabName === 'sources') renderSourcesSettings();
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function updateLibraryBadge() {
    var count = state.savedSermons.length + state.bookmarks.length + Object.keys(state.notes).length;
    $('libraryCountBadge').textContent = String(count);
    var mb = $('mobileLibraryBadge');
    if (mb) {
      mb.textContent = String(count);
      mb.classList.toggle('hidden', count === 0);
    }
  }

  /* ==================== BIBLE STUDY TAB ==================== */
  function renderBookList() {
    var filterText = ($('bookSearchInput').value || '').toLowerCase().trim();
    var test = state.testamentFilter;
    var container = $('bookList');
    var html = '';
    window.BIBLE_META.forEach(function (b) {
      if (test !== 'ALL' && b.testament !== test) return;
      if (filterText && b.name.toLowerCase().indexOf(filterText) === -1 && b.abbr.toLowerCase().indexOf(filterText) === -1) return;
      var hasOffline = bookHasOfflineChapters(b.id);
      var active = b.id === state.currentBookId ? ' active' : '';
      html += '<button type="button" class="book-item' + active + '" data-book="' + b.id + '">' +
        '<span>' + escapeHtml(b.name) + '</span>' +
        '<span style="display:inline-flex;align-items:center;gap:5px;">' +
        (hasOffline ? '<span class="book-dot" title="Offline chapters ready"></span>' : '') +
        '<span class="book-ch-count">' + b.chapters + '</span>' +
        '</span></button>';
    });
    container.innerHTML = html || '<p class="muted-sm" style="padding:10px;">No matching books.</p>';
    container.querySelectorAll('.book-item').forEach(function (btn) {
      btn.addEventListener('click', function () {
        openBook(btn.dataset.book);
      });
    });
  }

  function openBook(bookId, chapterNum, verseNum) {
    var meta = getBookMeta(bookId);
    state.currentBookId = meta.id;
    if (!chapterNum) {
      // Prefer first bundled or imported chapter in this book for immediate reading
      var match = Object.keys(window.SCRIPTURE_CORPUS).find(function (k) { return k.startsWith(meta.id + ':'); }) ||
                  Object.keys((state.userImports && state.userImports.niv) || {}).find(function (k) { return k.startsWith(meta.id + ':'); });
      chapterNum = match ? Number(match.split(':')[1]) : 1;
    }
    state.currentChapter = Math.min(Math.max(1, chapterNum), meta.chapters);
    state.selectedVerse = verseNum || null;
    saveState();
    renderBookList();
    renderReader();
    renderCommentary();
    closeMobileDrawers();
  }

  function renderChapterStrip(meta) {
    var strip = $('chapterPickerStrip');
    var html = '';
    for (var c = 1; c <= meta.chapters; c++) {
      var key = meta.id + ':' + c;
      var offline = !!getChapterData(key) || !!getImportedNivVerses(key);
      var active = c === state.currentChapter ? ' active' : '';
      html += '<button type="button" class="ch-pill' + (offline ? ' offline' : '') + active + '" data-ch="' + c + '">' + c + '</button>';
    }
    strip.innerHTML = html;
    strip.querySelectorAll('.ch-pill').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.currentChapter = Number(btn.dataset.ch);
        state.selectedVerse = null;
        saveState();
        renderReader();
        renderCommentary();
      });
    });
  }

  function getImportedNivVerses(chapterKey) {
    return (state.userImports.niv && state.userImports.niv[chapterKey]) || null;
  }

  function renderReader() {
    var meta = getBookMeta(state.currentBookId);
    var chKey = meta.id + ':' + state.currentChapter;
    $('readerBookHeading').textContent = meta.name + ' ' + state.currentChapter;
    $('readerBookMeta').textContent = meta.author + '  •  ' + meta.date + '  •  ' + meta.category;
    $('translationSelect').value = state.translation;
    renderChapterStrip(meta);

    var notice = $('translationNotice');
    var bgUrl = 'https://www.biblegateway.com/passage/?search=' + encodeURIComponent(meta.name + ' ' + state.currentChapter) + '&version=NIV';
    var nivVerses = getImportedNivVerses(chKey);
    var chData = getChapterData(chKey);
    var teluguMode = isTeluguMode(state.translation);
    var telMeta = teluguMode ? TELUGU_TRANSLATIONS[state.translation] : null;
    var telCacheKey = telMeta ? (telMeta.id + '|' + chKey) : null;
    var telData = telMeta ? getCachedTeluguChapter(telMeta.id, chKey) : null;
    var isOnlineFull = teluguMode
      ? !!telData
      : !!(chData && (chData.isComplete || state.onlineCache[chKey] === chData));
    var loadBtn = $('loadFullChapterBtn');
    if (loadBtn) {
      loadBtn.textContent = isOnlineFull ? 'Full ✓' : ((pendingFetches[chKey] || (telCacheKey && pendingTeluguFetches[telCacheKey])) ? 'Loading...' : 'Full Chapter');
      loadBtn.disabled = isOnlineFull || !!pendingFetches[chKey] || !!(telCacheKey && pendingTeluguFetches[telCacheKey]);
      loadBtn.style.opacity = isOnlineFull ? '0.6' : '1';
    }

    if (telData && telData.bookName && teluguMode) {
      $('readerBookHeading').textContent = telData.bookName + ' ' + state.currentChapter + (state.translation === 'PARALLEL_TE' ? ' (' + meta.name + ')' : '');
    }

    if (teluguMode) {
      if (telData) {
        notice.classList.add('hidden');
        notice.innerHTML = '';
      } else if (telCacheKey && pendingTeluguFetches[telCacheKey]) {
        notice.classList.remove('hidden');
        notice.innerHTML = '<span>Loading <strong>' + escapeHtml(telMeta.label) + '</strong> for ' + escapeHtml(meta.name + ' ' + state.currentChapter) + '…</span>';
      } else {
        notice.classList.remove('hidden');
        notice.innerHTML = '<span>Tap to load <strong>' + escapeHtml(telMeta.label) + '</strong>' + (failedTeluguFetches[telCacheKey] ? ' (' + escapeHtml(failedTeluguFetches[telCacheKey]) + ')' : '') + '.</span>' +
          '<button type="button" id="inlineLoadTelBtn" class="btn-chip accent">Load Telugu Chapter</button>';
        var ilt = $('inlineLoadTelBtn');
        if (ilt) ilt.addEventListener('click', function () { fetchTeluguChapterOnline(telMeta.id, meta, state.currentChapter, true); });
      }
      if (idbHydrated && !telData && !pendingTeluguFetches[telCacheKey] && !failedTeluguFetches[telCacheKey]) {
        fetchTeluguChapterOnline(telMeta.id, meta, state.currentChapter, false);
      }
    } else if (state.translation === 'NIV' || state.translation === 'PARALLEL') {
      notice.classList.remove('hidden');
      if (nivVerses) {
        notice.innerHTML = '<span>Showing your <strong>locally imported NIV text</strong> for ' + escapeHtml(meta.name + ' ' + state.currentChapter) + '.</span>' +
          '<a href="' + bgUrl + '" target="_blank" rel="noopener">Open on BibleGateway &nearr;</a>';
      } else {
        notice.innerHTML = '<span><strong>NIV is copyrighted by Biblica</strong> and not bundled verbatim. Import your licensed NIV JSON in <em>Sources &amp; Import</em> (or add an API.Bible key) — displaying Public Domain KJV alongside.</span>' +
          '<a href="' + bgUrl + '" target="_blank" rel="noopener">Read NIV on BibleGateway &nearr;</a>';
      }
    } else if (!isOnlineFull && pendingFetches[chKey]) {
      notice.classList.remove('hidden');
      notice.innerHTML = '<span>Loading <strong>all verses</strong> of ' + escapeHtml(meta.name + ' ' + state.currentChapter) + ' (KJV)...</span>';
    } else if (chData && !isOnlineFull) {
      var shownCount = Object.keys(chData.verses || {}).length;
      notice.classList.remove('hidden');
      notice.innerHTML = '<span>Showing <strong>' + shownCount + ' offline sample verses</strong> of ' + escapeHtml(meta.name + ' ' + state.currentChapter) + '.</span>' +
        '<div style="display:flex;gap:6px;flex-wrap:wrap;">' +
        '<button type="button" id="inlineLoadFullBtn" class="btn-chip accent">Load All Verses</button>' +
        '<button type="button" id="inlineGoOfflineAllBtn" class="btn-chip">Download Full Bible</button>' +
        '</div>';
      var inBtn = $('inlineLoadFullBtn');
      if (inBtn) inBtn.addEventListener('click', function () { fetchChapterOnline(meta, state.currentChapter, true); });
      var dlBtn = $('inlineGoOfflineAllBtn');
      if (dlBtn) dlBtn.addEventListener('click', function () { switchTab('sources'); });
    } else {
      notice.classList.add('hidden');
    }

    // Automatically fetch full chapter once hydrated from IndexedDB if incomplete (no extra click!)
    if (idbHydrated && !isOnlineFull && !pendingFetches[chKey] && !failedFetches[chKey]) {
      fetchChapterOnline(meta, state.currentChapter, false);
    }

    var body = $('readerBody');
    body.classList.toggle('telugu-mode', teluguMode && state.translation !== 'PARALLEL_TE');
    if (teluguMode && !telData && state.translation !== 'PARALLEL_TE') {
      body.innerHTML = '<div class="empty-chapter-state">' +
        '<h3>' + escapeHtml(meta.name + ' ' + state.currentChapter) + ' — తెలుగు బైబిల్</h3>' +
        '<p>Fetching <em>' + escapeHtml(telMeta.label) + '</em> from Free Use Bible API and saving it offline inside IndexedDB.</p>' +
        '<button id="fetchTelEmptyBtn" class="btn-primary" type="button">Load Telugu Chapter</button></div>';
      var ftb = $('fetchTelEmptyBtn');
      if (ftb) ftb.addEventListener('click', function () { fetchTeluguChapterOnline(telMeta.id, meta, state.currentChapter, true); });
      $('verseActionBar').classList.add('hidden');
      return;
    }
    if (!chData && !nivVerses && !telData) {
      body.innerHTML = '<div class="empty-chapter-state">' +
        '<h3>' + escapeHtml(meta.name + ' ' + state.currentChapter) + ' is not in the offline sample pack</h3>' +
        '<p>Theme: <em>' + escapeHtml(meta.theme) + '</em>.<br/>Fetch the full Public Domain chapter online (KJV/WEB) or read NIV on BibleGateway.</p>' +
        '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">' +
        '<button id="fetchOnlineBtn" class="btn-primary" type="button">Fetch Chapter Online (KJV)</button>' +
        '<a class="btn-secondary" href="' + bgUrl + '" target="_blank" rel="noopener" style="text-decoration:none;">Read NIV Online &nearr;</a>' +
        '</div></div>';
      var fetchBtn = $('fetchOnlineBtn');
      if (fetchBtn) fetchBtn.addEventListener('click', function () { fetchChapterOnline(meta, state.currentChapter); });
      $('verseActionBar').classList.add('hidden');
      return;
    }

    var kjvVerses = (chData && chData.verses) || {};
    var telVerses = {};
    var telEditedMap = {};
    if (telData && telData.verses) {
      Object.keys(telData.verses).forEach(function (vn) {
        var ov = getTeluguVerseOverride(telMeta.id, chKey + ':' + vn);
        if (ov) {
          telVerses[vn] = ov.text;
          telEditedMap[vn] = true;
        } else {
          telVerses[vn] = cleanTeluguText(telData.verses[vn]);
        }
      });
    }
    var verseNums = Array.from(new Set(
      Object.keys(kjvVerses)
        .concat(nivVerses ? Object.keys(nivVerses) : [])
        .concat(Object.keys(telVerses))
    )).sort(function (a, b) { return Number(a) - Number(b); });

    var html = '';
    if (chData && chData.title && !teluguMode) {
      html += '<div class="chapter-subtitle">' + escapeHtml(chData.title) + '</div>';
    }
    if (state.translation === 'PARALLEL_TE') {
      html += '<div class="parallel-grid"><div class="parallel-col-label telugu-text">' + escapeHtml(telMeta.label) + '</div><div class="parallel-col-label">KJV (English)</div></div>';
      verseNums.forEach(function (v) {
        var rKey = chKey + ':' + v;
        var cls = verseRowClass(rKey, v);
        var flags = verseFlagsHtml(rKey);
        var chk = selectMode ? '<span class="select-check" aria-hidden="true">&#10003;</span>' : '';
        var edBadge = telEditedMap[v] ? '<span class="verse-edited-badge" title="Saved local fix">&#10003; edited</span>' : '';
        html += '<div class="verse-row' + cls + '" data-v="' + v + '"><div class="parallel-grid">' +
          '<div class="telugu-text">' + chk + '<span class="verse-num">' + v + '</span>' + escapeHtml(telVerses[v] || '…') + edBadge + flags + '</div>' +
          '<div style="color:var(--text-secondary)"><span class="verse-num">' + v + '</span>' + escapeHtml(kjvVerses[v] || '—') + '</div>' +
          '</div></div>';
      });
    } else if (state.translation === 'PARALLEL') {
      html += '<div class="parallel-grid"><div class="parallel-col-label">KJV (Public Domain)</div><div class="parallel-col-label">' + (nivVerses ? 'NIV (Your Licensed Import)' : 'NIV Slot (Not Imported)') + '</div></div>';
      verseNums.forEach(function (v) {
        var rKey = chKey + ':' + v;
        var cls = verseRowClass(rKey, v);
        var flags = verseFlagsHtml(rKey);
        var chk = selectMode ? '<span class="select-check" aria-hidden="true">&#10003;</span>' : '';
        html += '<div class="verse-row' + cls + '" data-v="' + v + '"><div class="parallel-grid">' +
          '<div>' + chk + '<span class="verse-num">' + v + '</span>' + escapeHtml(kjvVerses[v] || '—') + flags + '</div>' +
          '<div style="color:var(--text-secondary)"><span class="verse-num">' + v + '</span>' + escapeHtml((nivVerses && nivVerses[v]) || 'Import licensed NIV text in Sources & Import') + '</div>' +
          '</div></div>';
      });
    } else {
      var activeMap = teluguMode ? telVerses : ((state.translation === 'NIV' && nivVerses) ? nivVerses : kjvVerses);
      var irvCompareData = (state.translation === 'TEL_WP') ? getCachedTeluguChapter('tel_irv', chKey) : null;
      var irvCompareKey = 'tel_irv|' + chKey;
      verseNums.forEach(function (v) {
        if (!activeMap[v]) return;
        var rKey = chKey + ':' + v;
        var cls = verseRowClass(rKey, v);
        var flags = verseFlagsHtml(rKey);
        var chk = selectMode ? '<span class="select-check" aria-hidden="true">&#10003;</span>' : '';
        var edBadgeSingle = (teluguMode && telEditedMap[v]) ? '<span class="verse-edited-badge" title="Saved local fix">&#10003; edited</span>' : '';
        var truncBadge = '';
        var compareBox = '';
        if (state.translation === 'TEL_WP' && !telEditedMap[v] && isTeluguWpTruncated(activeMap[v])) {
          var isExp = !!expandedTruncVerses[rKey];
          truncBadge = ' <button type="button" class="verse-trunc-badge" data-trunc-key="' + escapeHtml(rKey) + '" title="Truncated in upstream Wordproject source — tap to compare IRV 2019">' +
            (isExp ? 'Hide IRV' : '&#9888; Incomplete &middot; Compare IRV') + '</button>';
          if (isExp) {
            if (irvCompareData && irvCompareData.verses && irvCompareData.verses[v]) {
              compareBox = '<div class="verse-irv-compare telugu-text"><strong>IRV 2019 (complete reference):</strong> ' + escapeHtml(cleanTeluguText(irvCompareData.verses[v])) + '</div>';
            } else if (pendingTeluguFetches[irvCompareKey]) {
              compareBox = '<div class="verse-irv-compare">Loading IRV 2019 verse for comparison&hellip;</div>';
            } else if (failedTeluguFetches[irvCompareKey]) {
              compareBox = '<div class="verse-irv-compare">Could not load IRV 2019 right now (' + escapeHtml(failedTeluguFetches[irvCompareKey]) + ').</div>';
            }
          }
        }
        html += '<div class="verse-row' + cls + '" data-v="' + v + '">' + chk + '<span class="verse-num">' + v + '</span>' + escapeHtml(activeMap[v]) + edBadgeSingle + flags + truncBadge + compareBox + '</div>';
      });
    }
    if (chData && chData.note) {
      html += '<p class="muted-sm" style="margin-top:12px;">' + escapeHtml(chData.note) + '</p>';
    }

    body.innerHTML = html;
    body.querySelectorAll('.verse-trunc-badge').forEach(function (btn) {
      btn.addEventListener('click', function (ev) {
        ev.stopPropagation();
        var tk = btn.dataset.truncKey;
        expandedTruncVerses[tk] = !expandedTruncVerses[tk];
        if (expandedTruncVerses[tk] && !getCachedTeluguChapter('tel_irv', chKey) && !pendingTeluguFetches['tel_irv|' + chKey]) {
          fetchTeluguChapterOnline('tel_irv', meta, state.currentChapter, false);
        }
        renderReader();
      });
    });
    body.querySelectorAll('.verse-row').forEach(function (row) {
      row.addEventListener('click', function (ev) {
        if (ev.target && ev.target.classList && ev.target.classList.contains('verse-xref-badge')) {
          ev.stopPropagation();
          state.selectedVerse = Number(ev.target.dataset.xrefV);
          state.activeCommentary = 'xref';
          saveState();
          renderReader();
          renderCommentary();
          if (window.innerWidth <= 1024) openMobileDrawer('commentary');
          return;
        }
        var vNum = Number(row.dataset.v);
        if (selectMode) {
          toggleVerseInSermonSelection(meta, state.currentChapter, vNum);
          renderReader();
          return;
        }
        state.selectedVerse = vNum;
        renderReader();
        renderVerseActionBar();
        if (state.activeCommentary === 'xref' || commTabToHelloAoId(state.activeCommentary)) renderCommentary();
      });
    });
    renderVerseActionBar();
    renderMultiSelectBar();
  }

  function isVerseInSelection(refKey) {
    return sermonSelectedVerses.some(function (sv) { return sv.refKey === refKey; });
  }

  function toggleVerseInSermonSelection(meta, chNum, vNum) {
    var chKey = meta.id + ':' + chNum;
    var refKey = chKey + ':' + vNum;
    var idx = sermonSelectedVerses.findIndex(function (sv) { return sv.refKey === refKey; });
    if (idx >= 0) {
      sermonSelectedVerses.splice(idx, 1);
    } else {
      var preferNiv = state.translation === 'NIV' || state.translation === 'PARALLEL';
      var text = '';
      if (isTeluguMode(state.translation)) {
        var tm = TELUGU_TRANSLATIONS[state.translation];
        var ov = getTeluguVerseOverride(tm.id, refKey);
        if (ov) text = ov.text;
        else {
          var td = getCachedTeluguChapter(tm.id, chKey);
          if (td && td.verses && td.verses[vNum]) text = cleanTeluguText(td.verses[vNum]);
        }
      }
      if (!text) text = window.SERMON_ENGINE.getVerseText(refKey, state.userImports, preferNiv);
      if (!text) {
        var ch = getChapterData(chKey);
        text = (ch && ch.verses && ch.verses[vNum]) || '';
      }
      sermonSelectedVerses.push({
        refKey: refKey,
        refLabel: meta.name + ' ' + chNum + ':' + vNum,
        bookId: meta.id,
        book: meta.name,
        chapter: chNum,
        chapterKey: chKey,
        verse: vNum,
        text: text
      });
    }
    updateSermonSelectedBanner();
  }

  function renderMultiSelectBar() {
    var bar = $('multiSelectBar');
    var toggleBtn = $('selectVersesModeBtn');
    if (toggleBtn) {
      toggleBtn.classList.toggle('active-toggle', selectMode);
      toggleBtn.textContent = selectMode ? 'Done Selecting' : 'Select Verses';
    }
    if (!bar) return;
    if (sermonSelectedVerses.length > 0) {
      bar.classList.remove('hidden');
      $('multiSelectCount').textContent = sermonSelectedVerses.length + (sermonSelectedVerses.length === 1 ? ' verse selected' : ' verses selected');
      var preview = sermonSelectedVerses.slice(0, 4).map(function (s) { return s.refLabel; }).join(', ') +
        (sermonSelectedVerses.length > 4 ? ' +' + (sermonSelectedVerses.length - 4) + ' more' : '');
      $('multiSelectSummary').textContent = preview;
      if ($('verseActionBar') && selectMode) $('verseActionBar').classList.add('hidden');
    } else {
      bar.classList.add('hidden');
    }
  }

  function updateSermonSelectedBanner() {
    var box = $('sermonSelectedVersesBox');
    if (!box) return;
    if (sermonSelectedVerses.length > 0) {
      box.classList.remove('hidden');
      $('sermonSelLabel').textContent = sermonSelectedVerses.length + ' selected verse(s) attached';
      $('sermonSelPreview').textContent = sermonSelectedVerses.slice(0, 5).map(function (s) { return s.refLabel; }).join('; ') +
        (sermonSelectedVerses.length > 5 ? '…' : '');
    } else {
      box.classList.add('hidden');
    }
  }

  function verseRowClass(refKey, vNum) {
    var cls = '';
    if (state.selectedVerse && Number(vNum) === state.selectedVerse && !selectMode) cls += ' selected';
    if (isVerseInSelection(refKey)) cls += ' in-sermon-select';
    if (state.highlights[refKey]) cls += ' hl-' + state.highlights[refKey];
    return cls;
  }

  function verseFlagsHtml(refKey) {
    var f = '';
    if (state.bookmarks.some(function (b) { return b.refKey === refKey; })) f += ' ★';
    if (state.notes[refKey]) f += ' ✎';
    var vNum = refKey.split(':')[2];
    var curatedCount = (window.CROSS_REFERENCES && window.CROSS_REFERENCES[refKey]) ? window.CROSS_REFERENCES[refKey].length : 0;
    var badge = curatedCount ? '<span class="verse-xref-badge" data-xref-v="' + vNum + '" title="View cross-references">&#8599; ' + curatedCount + '</span>' : '';
    return (f ? '<span class="verse-flags">' + f + '</span>' : '') + badge;
  }

  function renderVerseActionBar() {
    var bar = $('verseActionBar');
    if (selectMode || !state.selectedVerse) { bar.classList.add('hidden'); return; }
    var refKey = state.currentBookId + ':' + state.currentChapter + ':' + state.selectedVerse;
    var label = window.SERMON_ENGINE.formatRefLabel(refKey);
    $('verseActionRef').textContent = label;
    var isBm = state.bookmarks.some(function (b) { return b.refKey === refKey; });
    $('verseBookmarkBtn').textContent = isBm ? 'Bookmarked ★' : 'Bookmark';
    var addBtn = $('verseAddToSelBtn');
    if (addBtn) addBtn.textContent = isVerseInSelection(refKey) ? '✓ Selected' : '+ Select';
    var editTelBtn = $('verseEditTeluguBtn');
    if (editTelBtn) {
      var inTel = isTeluguMode(state.translation);
      editTelBtn.classList.toggle('hidden', !inTel);
      if (inTel) {
        var tm = TELUGU_TRANSLATIONS[state.translation];
        editTelBtn.textContent = getTeluguVerseOverride(tm.id, refKey) ? 'Edit Fix' : 'Fix Verse';
      }
    }
    bar.classList.remove('hidden');
  }

  function fetchChapterOnline(meta, chNum, userInitiated) {
    var key = meta.id + ':' + chNum;
    if (pendingFetches[key]) return;
    pendingFetches[key] = true;
    delete failedFetches[key];
    if (userInitiated) toast('Loading full chapter: ' + meta.name + ' ' + chNum + '...');
    renderReader();

    var slug = meta.name.toLowerCase().replace(/\s+/g, '');
    var urlPrimary = 'https://bible-api.com/' + encodeURIComponent(meta.name + ' ' + chNum) + '?translation=kjv';
    var urlFallback = 'https://cdn.jsdelivr.net/gh/wldeh/bible-api/bibles/en-kjv/books/' + encodeURIComponent(slug) + '/chapters/' + chNum + '.json';

    function parseBibleApiResponse(data) {
      var verses = {};
      if (Array.isArray(data.verses)) {
        data.verses.forEach(function (v) {
          verses[v.verse] = String(v.text || '').replace(/\s+/g, ' ').trim();
        });
      } else if (Array.isArray(data.data)) {
        data.data.forEach(function (v) {
          var vn = String(v.verse);
          if (!verses[vn] && v.text) verses[vn] = String(v.text).replace(/\s+/g, ' ').trim();
        });
      }
      return verses;
    }

    fetch(urlPrimary)
      .then(function (r) { if (!r.ok) throw new Error('primary failed'); return r.json(); })
      .catch(function () {
        return fetch(urlFallback).then(function (r) { if (!r.ok) throw new Error('fallback failed'); return r.json(); });
      })
      .then(function (data) {
        var verses = parseBibleApiResponse(data);
        var count = Object.keys(verses).length;
        if (!count) throw new Error('empty chapter');
        if (!state.userImports.full_kjv) state.userImports.full_kjv = {};
        state.userImports.full_kjv[key] = verses;
        // Persist in IndexedDB so full chapter is available offline forever (never eats localStorage!)
        Promise.resolve(window.VERBUM_IDB ? window.VERBUM_IDB.setSlot('full_kjv', state.userImports.full_kjv) : true);
        delete pendingFetches[key];
        renderBookList();
        if (state.currentBookId === meta.id && state.currentChapter === chNum) {
          renderReader();
          if (state.activeCommentary === 'xref' || state.activeCommentary === 'concordance') renderCommentary();
        }
        if (userInitiated) toast('Loaded all ' + count + ' verses of ' + meta.name + ' ' + chNum + '!');
      })
      .catch(function () {
        delete pendingFetches[key];
        failedFetches[key] = true;
        if (state.currentBookId === meta.id && state.currentChapter === chNum) renderReader();
        if (userInitiated) toast('Offline or unable to reach Bible API right now.');
      });
  }

  function downloadFullKjvOffline() {
    var btn = $('downloadFullKjvBtn');
    var statusEl = $('fullKjvStatusText');
    var wrap = $('fullKjvProgressWrap');
    var bar = $('fullKjvProgressBar');
    if (btn) { btn.disabled = true; btn.textContent = 'Downloading...'; }
    if (wrap) wrap.classList.remove('hidden');
    if (bar) bar.style.width = '20%';
    if (statusEl) statusEl.textContent = 'Downloading complete KJV Bible (~4.3 MB) from public-domain CDN...';

    var primary = 'https://cdn.jsdelivr.net/gh/thiagobodruk/bible@master/json/en_kjv.json';
    var fallback = 'https://raw.githubusercontent.com/thiagobodruk/bible/master/json/en_kjv.json';

    fetch(primary)
      .then(function (r) { if (!r.ok) throw new Error('CDN error'); return r.text(); })
      .catch(function () { return fetch(fallback).then(function (r) { if (!r.ok) throw new Error('Raw error'); return r.text(); }); })
      .then(function (rawText) {
        if (bar) bar.style.width = '68%';
        if (statusEl) statusEl.textContent = 'Indexing all 66 books & 1,189 chapters into IndexedDB...';
        var clean = rawText.replace(/^\uFEFF/, '').trim();
        var booksArr = JSON.parse(clean);
        var fullMap = {};
        var totalVerses = 0;
        var bookCount = Math.min(booksArr.length, window.BIBLE_META.length);
        for (var b = 0; b < bookCount; b++) {
          var meta = window.BIBLE_META[b];
          var chapters = booksArr[b].chapters || [];
          for (var c = 0; c < chapters.length; c++) {
            var vArr = chapters[c] || [];
            var vObj = {};
            for (var v = 0; v < vArr.length; v++) {
              vObj[String(v + 1)] = String(vArr[v] || '').replace(/\s+/g, ' ').trim();
              totalVerses++;
            }
            fullMap[meta.id + ':' + (c + 1)] = vObj;
          }
        }
        state.userImports.full_kjv = fullMap;
        return window.VERBUM_IDB.setSlot('full_kjv', fullMap).then(function () {
          if (bar) bar.style.width = '100%';
          var chTotal = Object.keys(fullMap).length;
          if (btn) { btn.disabled = false; btn.textContent = 'Offline Ready ✓'; }
          if (statusEl) statusEl.innerHTML = '<strong>Complete KJV saved offline!</strong> ' + bookCount + ' books, ' + chTotal.toLocaleString() + ' chapters, and ' + totalVerses.toLocaleString() + ' verses are stored inside your device’s IndexedDB.';
          renderBookList();
          renderReader();
          renderCommentary();
          renderSourcesSettings();
          toast('All ' + totalVerses.toLocaleString() + ' KJV verses saved offline!');
        });
      })
      .catch(function (err) {
        if (btn) { btn.disabled = false; btn.textContent = 'Retry Download'; }
        if (statusEl) statusEl.textContent = 'Download failed (' + err.message + '). Check your internet connection and tap Retry.';
        toast('Could not download full KJV Bible.');
      });
  }

  /* ==================== COMMENTARY & STUDY DESK ==================== */
  var pendingCommFetches = {};
  var failedCommFetches = {};
  var commViewMode = 'full'; // 'full' | 'summary'
  var TAB_TO_HELLOAO = {
    jfb: 'jamieson-fausset-brown',
    matthewHenry: 'matthew-henry',
    adamClarke: 'adam-clarke',
    johnGill: 'john-gill',
    johnCalvin: 'john-calvin',
    keilDelitzsch: 'keil-delitzsch',
    barnes: 'barnes',
    scofield: 'scofield',
    tsk: 'tsk'
  };

  /* Exact USFM 3-letter codes expected by bible.helloao.org */
  function toUsfmCode(bookId) {
    var overrides = { joe: 'JOL', nah: 'NAM' };
    return overrides[bookId] || String(bookId || '').toUpperCase();
  }

  function commTabToHelloAoId(tab) {
    return TAB_TO_HELLOAO[tab] || null;
  }

  function fetchOpenSourceCommentary(helloaoId, meta, chNum, userInitiated) {
    var cacheKey = helloaoId + '|' + meta.id + ':' + chNum;
    if (pendingCommFetches[cacheKey]) return;
    pendingCommFetches[cacheKey] = true;
    delete failedCommFetches[cacheKey];
    if (userInitiated) toast('Loading full commentary for ' + meta.name + ' ' + chNum + '...');
    renderCommentary();

    var usfm = toUsfmCode(meta.id);
    var url = 'https://bible.helloao.org/api/c/' + encodeURIComponent(helloaoId) + '/' + encodeURIComponent(usfm) + '/' + chNum + '.json';

    fetch(url)
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (data) {
        var ch = data && data.chapter;
        if (!ch || (!ch.introduction && (!Array.isArray(ch.content) || !ch.content.length))) {
          throw new Error('Empty commentary for this chapter');
        }
        var intro = '';
        if (typeof ch.introduction === 'string') intro = ch.introduction.trim();
        else if (Array.isArray(ch.introduction)) intro = ch.introduction.map(function (x) { return typeof x === 'string' ? x : (x.text || ''); }).join('\n').trim();

        var entries = [];
        (ch.content || []).forEach(function (item) {
          if (!item || !item.content) return;
          var txt = Array.isArray(item.content)
            ? item.content.map(function (p) { return typeof p === 'string' ? p : (p && p.text ? p.text : ''); }).join('\n').trim()
            : String(item.content || '').trim();
          if (!txt) return;
          entries.push({ number: item.number || null, text: txt });
        });

        if (!state.userImports.full_comm_cache) state.userImports.full_comm_cache = {};
        state.userImports.full_comm_cache[cacheKey] = {
          id: helloaoId,
          name: (data.commentary && data.commentary.name) || helloaoId,
          intro: intro,
          entries: entries
        };
        Promise.resolve(window.VERBUM_IDB ? window.VERBUM_IDB.setSlot('full_comm_cache', state.userImports.full_comm_cache) : true);
        delete pendingCommFetches[cacheKey];
        if (state.currentBookId === meta.id && state.currentChapter === chNum) renderCommentary();
        if (userInitiated) toast('Loaded full unabridged commentary (' + entries.length + ' sections)!');
      })
      .catch(function (err) {
        delete pendingCommFetches[cacheKey];
        failedCommFetches[cacheKey] = err.message || 'Unavailable';
        if (state.currentBookId === meta.id && state.currentChapter === chNum) renderCommentary();
        if (userInitiated) toast('Could not load commentary for this chapter (' + (err.message || 'offline') + ').');
      });
  }

  function renderCommentary() {
    var tab = state.activeCommentary;
    document.querySelectorAll('.c-tab').forEach(function (b) { b.classList.toggle('active', b.dataset.ctab === tab); });
    var meta = getBookMeta(state.currentBookId);
    var chKey = meta.id + ':' + state.currentChapter;
    var container = $('commentaryContent');

    if (tab === 'xref') {
      renderChapterCrossRefs(chKey, container);
      return;
    }
    if (tab === 'concordance') {
      renderChapterConcordance(chKey, container);
      return;
    }
    if (tab === 'notes') {
      renderChapterNotes(chKey, container);
      return;
    }

    var cMeta = window.COMMENTARY_META[tab];
    var imported = state.userImports[tab] && state.userImports[tab][chKey];
    var bundled = (window.COMMENTARIES[chKey] || {})[tab];
    var helloaoId = commTabToHelloAoId(tab);
    var cacheKey = helloaoId ? (helloaoId + '|' + chKey) : null;
    var fullCached = cacheKey && state.userImports.full_comm_cache && state.userImports.full_comm_cache[cacheKey];
    var isClassicView = !!helloaoId;
    // Testament-specific hints for OT-only / NT-only commentaries
    var testamentMismatch = (tab === 'keilDelitzsch' && meta.testament !== 'OT')
      ? 'Keil & Delitzsch covers the Old Testament (Genesis–Malachi). Open any Old Testament book to read full notes.'
      : (tab === 'barnes' && meta.testament !== 'NT')
        ? 'Barnes’ NT Notes covers the New Testament (Matthew–Revelation). Open any New Testament book to read full notes.'
        : null;

    var badgeClass = imported ? 'badge-imported' : (fullCached ? 'badge-pd' : (cMeta.licenseType === 'public-domain' ? 'badge-pd' : 'badge-licensed'));
    var badgeText = imported ? 'Your Imported Licensed Text' : (fullCached ? 'Full Public-Domain Edition (Cached Offline)' : cMeta.status);

    var html = '<div class="comm-head">' +
      '<h4>' + escapeHtml(cMeta.fullName) + '</h4>' +
      '<span class="' + badgeClass + '">' + escapeHtml(badgeText) + '</span>' +
      '</div>';

    if (testamentMismatch) {
      html += '<div class="comm-overview">' + escapeHtml(testamentMismatch) + '</div>' +
        '<p class="comm-desc">' + escapeHtml(cMeta.description) + '</p>';
      container.innerHTML = html;
      return;
    }

    // Toggle Full / Summary for tabs that also have bundled concise notes (JFB & Matthew Henry)
    if (helloaoId && !imported) {
      html += '<div class="comm-full-bar">' +
        (bundled
          ? '<div style="display:flex;gap:5px;">' +
            '<button type="button" class="btn-chip' + (commViewMode === 'full' ? ' accent' : '') + '" id="commModeFullBtn">Full Unabridged</button>' +
            '<button type="button" class="btn-chip' + (commViewMode === 'summary' ? ' accent' : '') + '" id="commModeSumBtn">Concise Summary</button>' +
            '</div>'
          : '<span class="muted-sm">Full Unabridged Edition</span>') +
        (!fullCached ? '<button type="button" class="btn-chip" id="commReloadFullBtn">' + (pendingCommFetches[cacheKey] ? 'Loading...' : 'Load Full') + '</button>' : '') +
        '</div>';
    }

    // Auto-fetch full unabridged commentary silently when online on JFB / Matthew Henry
    if (helloaoId && !imported && commViewMode === 'full' && idbHydrated && !fullCached && !pendingCommFetches[cacheKey] && !failedCommFetches[cacheKey]) {
      fetchOpenSourceCommentary(helloaoId, meta, state.currentChapter, false);
    }

    if (imported) {
      var impText = typeof imported === 'string' ? imported : (imported.overview || JSON.stringify(imported, null, 2));
      html += '<div class="comm-overview">' + escapeHtml(impText) + '</div>';
      if (imported.notes) {
        Object.keys(imported.notes).forEach(function (vr) {
          html += '<div class="comm-note-card"><div class="comm-vref">Verse ' + escapeHtml(vr) + '</div><div>' + escapeHtml(imported.notes[vr]) + '</div></div>';
        });
      }
    } else if (helloaoId && commViewMode === 'full' && fullCached) {
      if (fullCached.intro) {
        html += '<div class="comm-overview"><strong>Chapter Introduction</strong><div class="comm-full-text" style="margin-top:4px;">' + escapeHtml(fullCached.intro) + '</div></div>';
      }
      (fullCached.entries || []).forEach(function (en) {
        var isActive = state.selectedVerse && en.number && Number(en.number) === Number(state.selectedVerse);
        html += '<div class="comm-note-card' + (isActive ? ' active-verse-note' : '') + '">' +
          (en.number ? '<div class="comm-vref">Verse ' + escapeHtml(en.number) + (isActive ? ' &bull; Selected' : '') + '</div>' : '') +
          '<div class="comm-full-text">' + escapeHtml(en.text) + '</div></div>';
      });
    } else {
      if (helloaoId && commViewMode === 'full' && pendingCommFetches[cacheKey]) {
        html += '<p class="muted-sm" style="margin-bottom:8px;"><em>Loading full unabridged ' + escapeHtml(cMeta.name) + ' commentary from bible.helloao.org…</em></p>';
      } else if (helloaoId && commViewMode === 'full' && failedCommFetches[cacheKey]) {
        html += '<p class="muted-sm" style="margin-bottom:8px;"><em>Full online commentary unavailable (' + escapeHtml(failedCommFetches[cacheKey]) + ') — showing concise summary below.</em></p>';
      }

      if (bundled) {
        html += '<div class="comm-overview">' + escapeHtml(bundled.overview) + '</div>';
        Object.keys(bundled.notes || {}).forEach(function (vr) {
          html += '<div class="comm-note-card"><div class="comm-vref">Verse(s) ' + escapeHtml(vr) + '</div><div>' + escapeHtml(bundled.notes[vr]) + '</div></div>';
        });
      } else {
        var angle = {
          jfb: 'Historical & exegetical focus: examine who is speaking, the covenant setting in ' + meta.date + ', and how surrounding verses clarify the main idea.',
          matthewHenry: 'Pastoral & devotional focus: pause to ask what this chapter teaches about God’s character, what sin to confess, and what mercy invites thankfulness.',
          macarthur: 'Original expository synthesis: trace the primary theological theme (“' + meta.theme + '”) and cross-reference parallel passages before drawing application.',
          expositors: 'Original literary synthesis: notice genre (' + meta.category + '), repeated keywords, and how ' + meta.name + ' fits inside the broader redemptive story.'
        }[tab] || '';
        html += '<div class="comm-overview">' +
          '<strong>' + escapeHtml(meta.name + ' ' + state.currentChapter) + ' — Book Study Guide</strong><br/>' +
          '<em>Theme:</em> ' + escapeHtml(meta.theme) + '<br/>' +
          '<em>Author / Date / Genre:</em> ' + escapeHtml(meta.author + ' • ' + meta.date + ' • ' + meta.category) +
          '<br/><br/>' + escapeHtml(angle) +
          '</div>';
      }
    }

    html += '<p class="comm-desc">' + escapeHtml(cMeta.description) + (helloaoId ? ' Full public-domain text powered by Free Use Bible API (bible.helloao.org) & cached offline in IndexedDB.' : '') + '</p>';
    container.innerHTML = html;

    var mf = $('commModeFullBtn');
    var ms = $('commModeSumBtn');
    var mr = $('commReloadFullBtn');
    if (mf) mf.addEventListener('click', function () { commViewMode = 'full'; renderCommentary(); });
    if (ms) ms.addEventListener('click', function () { commViewMode = 'summary'; renderCommentary(); });
    if (mr) mr.addEventListener('click', function () { if (helloaoId) fetchOpenSourceCommentary(helloaoId, meta, state.currentChapter, true); });
  }

  function renderChapterCrossRefs(chKey, container) {
    var focusRef = state.selectedVerse ? (chKey + ':' + state.selectedVerse) : null;
    var items = [];
    if (focusRef && window.getCrossReferences) {
      items = window.getCrossReferences(focusRef);
    } else if (window.CROSS_REFERENCES) {
      var prefix = chKey + ':';
      var seen = {};
      Object.keys(window.CROSS_REFERENCES).forEach(function (k) {
        if (k.startsWith(prefix)) {
          window.CROSS_REFERENCES[k].forEach(function (r) {
            if (!seen[r]) { seen[r] = true; items.push({ refKey: r, source: 'From v.' + k.split(':')[2] }); }
          });
        }
      });
      if (!items.length) {
        var chData = getChapterData(chKey);
        var txt = chData ? Object.values(chData.verses).join(' ').toLowerCase() : '';
        (window.CONCORDANCE_LEXICON || []).forEach(function (lx) {
          if (lx.keywords.some(function (kw) { return txt.indexOf(kw) !== -1; })) {
            lx.refs.forEach(function (r) {
              if (!seen[r] && !r.startsWith(prefix) && items.length < 10) {
                seen[r] = true;
                items.push({ refKey: r, source: lx.english.split('/')[0].trim() });
              }
            });
          }
        });
      }
    }

    var heading = focusRef ? ('Cross-References for ' + window.SERMON_ENGINE.formatRefLabel(focusRef)) : ('Cross-References in ' + window.SERMON_ENGINE.formatRefLabel(chKey));
    var html = '<div class="comm-head"><h4>' + escapeHtml(heading) + '</h4>' +
      '<span class="badge-pd">' + items.length + ' linked passages</span></div>';
    if (!focusRef) {
      html += '<p class="muted-sm" style="margin-bottom:10px;">Tap any verse in the reader to view targeted cross-references for that verse.</p>';
    }
    if (!items.length) {
      html += '<p class="muted-sm">No curated cross-references matched this chapter yet. Try loading the full chapter or tapping a key verse.</p>';
    } else {
      items.slice(0, 12).forEach(function (it) {
        var label = window.SERMON_ENGINE.formatRefLabel(it.refKey);
        var preview = window.SERMON_ENGINE.getVerseText(it.refKey, state.userImports, state.translation === 'NIV' || state.translation === 'PARALLEL');
        html += '<div class="xref-card" data-jump-ref="' + escapeHtml(it.refKey) + '">' +
          '<div class="xref-head"><span class="comm-vref" style="margin:0;">' + escapeHtml(label) + ' &rarr;</span>' +
          '<span class="pill-subtle">' + escapeHtml(it.source) + '</span></div>' +
          '<div class="xref-text">' + escapeHtml(preview || 'Tap to open & load passage in the reader.') + '</div>' +
          '</div>';
      });
    }
    container.innerHTML = html;
    container.querySelectorAll('[data-jump-ref]').forEach(function (card) {
      card.addEventListener('click', function () {
        var p = window.SERMON_ENGINE.parseRefKey(card.dataset.jumpRef);
        if (!p) return;
        openBook(p.bookId, p.chapter, p.verse);
        closeMobileDrawers();
        toast('Opened ' + window.SERMON_ENGINE.formatRefLabel(card.dataset.jumpRef));
      });
    });
  }

  function renderChapterConcordance(chKey, container) {
    var chData = getChapterData(chKey);
    var chapterText = chData ? Object.values(chData.verses).join(' ').toLowerCase() : '';
    var matches = window.CONCORDANCE_LEXICON.filter(function (entry) {
      if (entry.refs.some(function (r) { return r.startsWith(chKey + ':'); })) return true;
      return entry.keywords.some(function (kw) { return chapterText.indexOf(kw) !== -1; });
    });

    var html = '<div class="comm-head"><h4>Chapter Concordance &amp; Key Words</h4>' +
      '<span class="badge-pd">Strong’s Hebrew / Greek Index</span></div>';
    if (!matches.length) {
      html += '<p class="muted-sm">Open the full <strong>Concordance</strong> tab to search any word across the entire bundled Bible corpus.</p>';
    } else {
      matches.slice(0, 6).forEach(function (e) {
        html += '<div class="comm-note-card">' +
          '<div class="lex-term-line"><span class="lex-english">' + escapeHtml(e.english) + '</span> ' +
          '<span class="lex-original">' + escapeHtml(e.original) + '</span> ' +
          '<span class="lex-strongs">' + escapeHtml(e.strongs) + '</span></div>' +
          '<div class="muted-sm" style="margin:2px 0 4px;">' + escapeHtml(e.lang + ' • ' + e.term + ' (' + e.pron + ')') + '</div>' +
          '<div style="font-size:0.83rem;">' + escapeHtml(e.definition) + '</div>' +
          '<button class="btn-chip" style="margin-top:6px;" data-draft-word="' + escapeHtml(e.english.split('/')[0].trim()) + '">Draft Sermon on ' + escapeHtml(e.english.split('/')[0].trim()) + '</button>' +
          '</div>';
      });
    }
    container.innerHTML = html;
    container.querySelectorAll('[data-draft-word]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        launchSermonDraft(btn.dataset.draftWord);
      });
    });
  }

  function renderChapterNotes(chKey, container) {
    var keys = Object.keys(state.notes).filter(function (k) { return k.startsWith(chKey + ':'); });
    var html = '<div class="comm-head"><h4>Personal Study Notes</h4><span class="pill-subtle">' + keys.length + ' in this chapter</span></div>';
    if (!keys.length) {
      html += '<p class="muted-sm">Click any verse in the Bible Reader and press <strong>Add Note</strong> to save your personal reflections here.</p>';
    } else {
      keys.forEach(function (k) {
        var n = state.notes[k];
        html += '<div class="comm-note-card"><div class="comm-vref">' + escapeHtml(n.refLabel) + '</div>' +
          '<div>' + escapeHtml(n.text) + '</div>' +
          '<button class="btn-chip" style="margin-top:6px;" data-edit-note="' + k + '">Edit</button></div>';
      });
    }
    container.innerHTML = html;
    container.querySelectorAll('[data-edit-note]').forEach(function (btn) {
      btn.addEventListener('click', function () { openNoteModal(btn.dataset.editNote); });
    });
  }

  /* ==================== NOTE MODAL ==================== */
  function openNoteModal(refKey) {
    editingNoteRef = refKey;
    var label = window.SERMON_ENGINE.formatRefLabel(refKey);
    $('noteModalRef').textContent = label;
    $('noteModalText').value = state.notes[refKey] ? state.notes[refKey].text : '';
    $('deleteNoteBtn').style.visibility = state.notes[refKey] ? 'visible' : 'hidden';
    $('noteModal').classList.remove('hidden');
    $('noteModalText').focus();
  }
  function closeNoteModal() {
    editingNoteRef = null;
    $('noteModal').classList.add('hidden');
  }

  /* ==================== TELUGU VERSE FIX MODAL ==================== */
  function renderTeluguFixIrvBox() {
    var box = $('teluguFixIrvRef');
    if (!box || !editingTeluguFix) return;
    if (editingTeluguFix.transId !== 'tel_wp') {
      box.classList.add('hidden');
      box.innerHTML = '';
      return;
    }
    var irvData = getCachedTeluguChapter('tel_irv', editingTeluguFix.chKey);
    var irvCk = 'tel_irv|' + editingTeluguFix.chKey;
    if (irvData && irvData.verses && irvData.verses[editingTeluguFix.verse]) {
      box.classList.remove('hidden');
      box.innerHTML = '<strong>IRV 2019 reference:</strong> ' + escapeHtml(cleanTeluguText(irvData.verses[editingTeluguFix.verse]));
    } else if (pendingTeluguFetches[irvCk]) {
      box.classList.remove('hidden');
      box.textContent = 'Loading IRV 2019 reference…';
    } else if (failedTeluguFetches[irvCk]) {
      box.classList.add('hidden');
    } else {
      box.classList.remove('hidden');
      box.textContent = 'Loading IRV 2019 reference…';
      var meta = getBookMeta(editingTeluguFix.bookId);
      fetchTeluguChapterOnline('tel_irv', meta, editingTeluguFix.chapter, false);
    }
  }

  function openTeluguFixModal(bookId, chNum, vNum) {
    if (!isTeluguMode(state.translation)) return;
    var telMeta = TELUGU_TRANSLATIONS[state.translation];
    var chKey = bookId + ':' + chNum;
    var refKey = chKey + ':' + vNum;
    var telData = getCachedTeluguChapter(telMeta.id, chKey);
    var ov = getTeluguVerseOverride(telMeta.id, refKey);
    var currentText = ov
      ? ov.text
      : ((telData && telData.verses && telData.verses[vNum]) ? cleanTeluguText(telData.verses[vNum]) : '');
    editingTeluguFix = {
      transId: telMeta.id,
      label: telMeta.label,
      refKey: refKey,
      chKey: chKey,
      bookId: bookId,
      chapter: chNum,
      verse: String(vNum)
    };
    $('teluguFixModalRef').textContent = window.SERMON_ENGINE.formatRefLabel(refKey) + '  •  ' + telMeta.label;
    $('teluguFixText').value = currentText;
    $('revertTeluguFixBtn').style.visibility = ov ? 'visible' : 'hidden';
    renderTeluguFixIrvBox();
    $('teluguFixModal').classList.remove('hidden');
    $('teluguFixText').focus();
  }

  function closeTeluguFixModal() {
    editingTeluguFix = null;
    $('teluguFixModal').classList.add('hidden');
  }

  /* ==================== CONCORDANCE TAB ==================== */
  function renderConcordance() {
    var q = ($('concSearchInput').value || '').toLowerCase().trim();
    var filter = state.concFilter;

    var lexMatches = window.CONCORDANCE_LEXICON.filter(function (e) {
      if ((filter === 'Hebrew' || filter === 'Greek') && e.lang !== filter) return false;
      if (!q) return true;
      return e.english.toLowerCase().indexOf(q) !== -1 ||
             e.term.toLowerCase().indexOf(q) !== -1 ||
             e.strongs.toLowerCase().indexOf(q) !== -1 ||
             e.definition.toLowerCase().indexOf(q) !== -1 ||
             e.keywords.some(function (k) { return k.indexOf(q) !== -1 || q.indexOf(k) !== -1; });
    });

    // Search all verses in bundled + full_kjv (IndexedDB) + onlineCache + imported NIV corpus
    var combined = Object.assign({}, window.SCRIPTURE_CORPUS, state.onlineCache);
    var fullKjv = (state.userImports && state.userImports.full_kjv) || {};
    Object.keys(fullKjv).forEach(function (chKey) {
      var parts = chKey.split(':');
      var bMeta = getBookMeta(parts[0]);
      combined[chKey] = {
        bookId: parts[0],
        book: bMeta.name,
        chapter: Number(parts[1]),
        translation: 'KJV',
        verses: fullKjv[chKey]
      };
    });
    var nivImports = (state.userImports && state.userImports.niv) || {};
    Object.keys(nivImports).forEach(function (chKey) {
      var parts = chKey.split(':');
      var bMeta = getBookMeta(parts[0]);
      if (state.translation === 'NIV' || !combined[chKey]) {
        combined[chKey] = {
          bookId: parts[0],
          book: bMeta.name,
          chapter: Number(parts[1]),
          translation: 'NIV',
          verses: nivImports[chKey]
        };
      }
    });
    var verseHits = [];
    var bookCounts = {};
    Object.keys(combined).forEach(function (chKey) {
      var ch = combined[chKey];
      var bMeta = getBookMeta(ch.bookId);
      if (filter === 'OT' && bMeta.testament !== 'OT') return;
      if (filter === 'NT' && bMeta.testament !== 'NT') return;
      Object.keys(ch.verses || {}).forEach(function (vNum) {
        var txt = ch.verses[vNum];
        if (!q || txt.toLowerCase().indexOf(q) !== -1) {
          verseHits.push({ refKey: chKey + ':' + vNum, refLabel: ch.book + ' ' + ch.chapter + ':' + vNum, book: ch.book, text: txt });
          bookCounts[ch.book] = (bookCounts[ch.book] || 0) + 1;
        }
      });
    });

    $('concStats').textContent = lexMatches.length + ' lexical entries  •  ' + (q ? verseHits.length + ' matching verses' : 'Browse ' + verseHits.length + ' bundled verses');

    var lexHtml = lexMatches.map(function (e) {
      var refButtons = e.refs.map(function (r) {
        return '<button class="ref-pill" data-open-ref="' + r + '">' + escapeHtml(window.SERMON_ENGINE.formatRefLabel(r)) + '</button>';
      }).join('');
      return '<div class="card lex-card">' +
        '<div class="lex-top"><div class="lex-term-line">' +
        '<span class="lex-english">' + escapeHtml(e.english) + '</span>' +
        '<span class="lex-original">' + escapeHtml(e.original) + '</span>' +
        '<span class="lex-strongs">' + escapeHtml(e.strongs) + '</span></div>' +
        '<button class="btn-chip accent" data-draft-word="' + escapeHtml(e.english.split('/')[0].trim()) + '">Draft Sermon</button></div>' +
        '<div class="lex-meta">' + escapeHtml(e.lang + ' • Transliteration: ' + e.term + ' (' + e.pron + ') • ' + e.partOfSpeech + ' • ' + (e.countNT ? e.countNT + 'x in NT' : e.countOT + 'x in OT')) + '</div>' +
        '<p class="lex-def">' + escapeHtml(e.definition) + '</p>' +
        '<p class="lex-theo">' + escapeHtml(e.theology) + '</p>' +
        '<div class="lex-refs">' + refButtons + '</div>' +
        '</div>';
    }).join('') || '<div class="card" style="padding:16px;"><p class="muted">No matching Strong’s entry found for "' + escapeHtml(q) + '". Verse matches appear on the right.</p></div>';

    $('concLexiconList').innerHTML = lexHtml;
    $('concLexiconList').querySelectorAll('[data-open-ref]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = window.SERMON_ENGINE.parseRefKey(b.dataset.openRef);
        openBook(p.bookId, p.chapter, p.verse);
        switchTab('study');
      });
    });
    $('concLexiconList').querySelectorAll('[data-draft-word]').forEach(function (b) {
      b.addEventListener('click', function () { launchSermonDraft(b.dataset.draftWord); });
    });

    // Distribution chart
    var sortedBooks = Object.keys(bookCounts).sort(function (a, b) { return bookCounts[b] - bookCounts[a]; }).slice(0, 7);
    var maxCount = sortedBooks.length ? bookCounts[sortedBooks[0]] : 1;
    $('concDistribution').innerHTML = sortedBooks.length
      ? sortedBooks.map(function (bName) {
          var pct = Math.max(6, Math.round((bookCounts[bName] / maxCount) * 100));
          return '<div class="dist-bar-row"><span>' + escapeHtml(bName) + '</span>' +
            '<div class="dist-track"><div class="dist-fill" style="width:' + pct + '%"></div></div>' +
            '<span style="text-align:right;font-weight:700;">' + bookCounts[bName] + '</span></div>';
        }).join('')
      : '<p class="muted-sm">No matching verse distribution.</p>';

    // Verse results (cap at 30 for crisp rendering)
    var shown = verseHits.slice(0, 30);
    var vHtml = shown.map(function (v) {
      var snippet = escapeHtml(v.text);
      if (q && q.length >= 2) {
        var re = new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig');
        snippet = snippet.replace(re, '<mark class="hit">$1</mark>');
      }
      return '<div class="card conc-verse-card" data-open-ref="' + v.refKey + '">' +
        '<div class="comm-vref">' + escapeHtml(v.refLabel) + '</div>' +
        '<p>' + snippet + '</p></div>';
    }).join('') || '<div class="card" style="padding:16px;"><p class="muted">No bundled verses matched "' + escapeHtml(q) + '".</p></div>';

    $('concVerseResults').innerHTML = vHtml;
    $('concVerseResults').querySelectorAll('[data-open-ref]').forEach(function (card) {
      card.addEventListener('click', function () {
        var p = window.SERMON_ENGINE.parseRefKey(card.dataset.openRef);
        openBook(p.bookId, p.chapter, p.verse);
        switchTab('study');
      });
    });
  }

  /* ==================== SERMON MAKER TAB ==================== */
  function launchSermonDraft(queryText) {
    $('sermonQueryInput').value = queryText;
    switchTab('sermon');
    handleGenerateSermon();
  }

  function handleGenerateSermon() {
    var sermon = window.SERMON_ENGINE.generateSermon({
      query: $('sermonQueryInput').value.trim() || 'Grace',
      style: $('sermonStyleSelect').value,
      length: $('sermonLengthSelect').value,
      audience: $('sermonAudienceSelect').value,
      tone: $('sermonToneSelect').value,
      preacher: $('sermonPreacherInput').value.trim(),
      series: $('sermonSeriesInput').value.trim(),
      includeWordStudy: $('optWordStudy').checked,
      includeCommentaries: $('optCommentaries').checked,
      includeIllustrations: $('optIllustrations').checked,
      includeQuestions: $('optQuestions').checked,
      includePrayer: $('optPrayer').checked,
      userImports: state.userImports,
      preferNiv: (state.translation === 'NIV' || state.translation === 'PARALLEL'),
      selectedVerses: sermonSelectedVerses.length ? sermonSelectedVerses.slice() : null
    });
    currentSermon = sermon;
    originalEnglishSermon = JSON.parse(JSON.stringify(sermon));
    if ($('sermonLangSelect')) $('sermonLangSelect').value = 'en';
    renderSermonManuscript(sermon);
    toast('Sermon drafted! Edit inline or click Download PDF.');
    if (window.innerWidth <= 1024 && $('sermonManuscript')) {
      setTimeout(function () {
        $('sermonManuscript').scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  }

  function handleEnhanceWithAI() {
    var cfg = state.apiSettings;
    if (!cfg.aiKey) {
      // Jump straight to the Gemini AI Spotlight card so user can paste key effortlessly
      switchTab('sources');
      setTimeout(function () {
        var card = $('geminiSettingsCard');
        if (card) card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        var inp = $('aiKeyInput');
        if (inp) inp.focus();
      }, 120);
      toast('Paste your free Google Gemini API key here to enable AI drafting.');
      return;
    }
    var topic = $('sermonQueryInput').value.trim() || 'Grace';
    var verseCtx = '';
    if (sermonSelectedVerses.length) {
      verseCtx = ' Selected Scripture verses:\n' + sermonSelectedVerses.map(function (sv) { return sv.refLabel + ': "' + sv.text + '"'; }).join('\n');
    } else if (currentSermon && currentSermon.scriptureText) {
      verseCtx = ' Primary text (' + currentSermon.primaryRefLabel + '): "' + currentSermon.scriptureText.slice(0, 900) + '"';
    }
    var totalMin = $('sermonLengthSelect').value === 'devotional' ? 10 : ($('sermonLengthSelect').value === 'deep' ? 45 : 30);
    var prompt = 'Draft a rich, seminary-grade, biblically faithful ' + totalMin + '-minute ' + $('sermonStyleSelect').value +
      ' sermon outline on "' + topic + '" for ' + $('sermonAudienceSelect').value +
      ' in a ' + $('sermonToneSelect').value + ' tone.' + verseCtx +
      '\nFollow this exact pulpit outline format with NO generic filler. Return valid JSON ONLY with keys: ' +
      'title, primaryRefLabel, supportRefs (array of 3-4 refs), bigIdea, introTitle, introBullets (array of {label, text}), ' +
      'points (array of 3 {title, refLabel, verseText, supportRefLabel, supportVerseText, minutes, bullets: [{label, text}]}), ' +
      'conclusionTitle, conclusionRefLabel, conclusionVerseText, conclusionBullets (array of {label, text}), questions (array of strings), prayer.';

    var endpoint = (cfg.aiEndpoint || '').trim();
    var isGemini = !endpoint || /generativelanguage\.googleapis\.com/i.test(endpoint) || /^gemini/i.test(cfg.aiModel || '');
    toast(isGemini ? 'Drafting bespoke sermon with Gemini...' : 'Drafting bespoke sermon with AI...');

    var reqPromise;
    if (isGemini) {
      var geminiPrompt = 'You are a careful biblical scholar and pastor. Return pure JSON only.\n\n' + prompt;
      if (window.SERMON_TRANSLATOR && window.SERMON_TRANSLATOR.callGeminiJSON) {
        reqPromise = window.SERMON_TRANSLATOR.callGeminiJSON(geminiPrompt, cfg.aiKey, cfg.aiModel, 0.7)
          .then(function (res) { return res && res.text; });
      } else {
        var gUrl = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-latest:generateContent?key=' + encodeURIComponent(cfg.aiKey);
        reqPromise = fetch(gUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: geminiPrompt }] }],
            generationConfig: { temperature: 0.7, responseMimeType: 'application/json' }
          })
        }).then(function (r) { if (!r.ok) throw new Error('Gemini HTTP ' + r.status); return r.json(); })
          .then(function (data) {
            return data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts && data.candidates[0].content.parts[0] && data.candidates[0].content.parts[0].text;
          });
      }
    } else {
      reqPromise = fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + cfg.aiKey },
        body: JSON.stringify({
          model: cfg.aiModel || 'gpt-4o-mini',
          messages: [
            { role: 'system', content: 'You are a careful biblical scholar and pastor. Return pure JSON only.' },
            { role: 'user', content: prompt }
          ],
          temperature: 0.7
        })
      }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function (data) {
          return data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
        });
    }

    reqPromise
      .then(function (text) {
        if (!text) throw new Error('Empty AI response');
        var clean = String(text).replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
        var ai = JSON.parse(clean);
        if (!currentSermon) handleGenerateSermon();
        Object.assign(currentSermon, {
          title: ai.title || currentSermon.title,
          primaryRefLabel: ai.primaryRefLabel || currentSermon.primaryRefLabel,
          supportRefs: Array.isArray(ai.supportRefs) && ai.supportRefs.length ? ai.supportRefs : currentSermon.supportRefs,
          bigIdea: ai.bigIdea || currentSermon.bigIdea,
          introTitle: ai.introTitle || currentSermon.introTitle,
          introBullets: Array.isArray(ai.introBullets) && ai.introBullets.length ? ai.introBullets : currentSermon.introBullets,
          points: Array.isArray(ai.points) && ai.points.length ? ai.points : currentSermon.points,
          conclusionTitle: ai.conclusionTitle || currentSermon.conclusionTitle,
          conclusionRefLabel: ai.conclusionRefLabel || currentSermon.conclusionRefLabel,
          conclusionVerseText: ai.conclusionVerseText || currentSermon.conclusionVerseText,
          conclusionBullets: Array.isArray(ai.conclusionBullets) && ai.conclusionBullets.length ? ai.conclusionBullets : currentSermon.conclusionBullets,
          questions: Array.isArray(ai.questions) ? ai.questions : currentSermon.questions,
          prayer: ai.prayer || currentSermon.prayer
        });
        renderSermonManuscript(currentSermon);
        originalEnglishSermon = JSON.parse(JSON.stringify(currentSermon));
        if ($('sermonLangSelect')) $('sermonLangSelect').value = 'en';
        toast('AI sermon draft ready! Review & download PDF.');
      })
      .catch(function (err) {
        toast('AI request failed: ' + err.message);
      });
  }

  function renderSermonManuscript(s) {
    var el = $('sermonManuscript');
    el.setAttribute('dir', s.isRtl ? 'rtl' : 'ltr');
    el.setAttribute('lang', s.lang || 'en');
    var isTranslated = s.lang && s.lang !== 'en';
    var pacing = s.pacing || { totalMinutes: 30, introMin: 4, pointMin: 7, conclusionMin: 5, tableRows: [] };
    var L = (s.uiLabels) || (window.SERMON_TRANSLATOR ? window.SERMON_TRANSLATOR.getUiLabels(s.lang || 'en') : null) || {
      outlineSuffix: 'MINUTE SERMON OUTLINE', primaryText: 'Primary Text', supporting: 'Supporting',
      movement: 'Movement', scriptureFocus: 'Scripture Focus', pacing: 'Pacing',
      primaryReading: 'PRIMARY READING', bigIdea: 'Big Idea', minutes: 'Minutes', minShort: 'min',
      discussion: 'Discussion Questions', closingPrayer: 'Closing Prayer', wordStudy: 'Word Study',
      commentaries: 'Commentary Perspectives', illustration: 'Sermon Illustration', notes: 'Additional Preacher Notes',
      optional: 'Optional', studyDesk: 'Study Desk', smallGroup: 'Small Group', benediction: 'Benediction',
      crossRefsLabel: 'Cross-References (tap to read):',
      notesPlaceholder: 'Add personal stories, local announcements, or delivery cues (included in PDF download)...',
      applicationLabel: 'Application', transTag: ''
    };
    var transTag = (isTranslated && L.transTag) ? L.transTag : (String(s.translation || 'KJV').indexOf('NIV') !== -1 ? 'NIV' : 'KJV');
    var langBadge = isTranslated ? '<span class="ms-lang-pill">' + escapeHtml(s.langNative || s.langName || s.lang) + '</span>' : '';

    var html = '<div class="ms-banner model-banner">' +
      '<div class="ms-kicker">' + escapeHtml(pacing.totalMinutes + ' ' + L.outlineSuffix) + langBadge + '</div>' +
      '<h1 class="ms-title editable" contenteditable="true" data-bind="title">' + escapeHtml(s.title) + '</h1>' +
      '<p class="ms-inline-meta"><strong>' + escapeHtml(L.primaryText) + ':</strong> ' + escapeHtml(s.primaryRefLabel + ' (' + transTag + ')') +
      (s.supportRefs && s.supportRefs.length ? ' <span class="ms-sep">|</span> <strong>' + escapeHtml(L.supporting) + ':</strong> ' + escapeHtml(s.supportRefs.slice(0, 4).join('; ')) : '') +
      '</p></div>';

    // Pacing Overview Table
    if (pacing.tableRows && pacing.tableRows.length) {
      html += '<div class="ms-table-wrap"><table class="ms-pacing-table"><thead><tr>' +
        '<th>' + escapeHtml(L.movement) + '</th><th>' + escapeHtml(L.scriptureFocus) + '</th><th>' + escapeHtml(L.pacing) + '</th></tr></thead><tbody>' +
        pacing.tableRows.map(function (r) {
          var localizedMin = String(r.pacing || '').replace(/\bmin\b/i, L.minShort);
          return '<tr><td>' + escapeHtml(r.movement) + '</td><td class="ms-pt-script">' + escapeHtml(r.scripture) +
            '</td><td class="ms-pt-min">' + escapeHtml(localizedMin) + '</td></tr>';
        }).join('') +
        '</tbody></table></div>';
    }

    // Primary Reading Callout
    if (s.scriptureText) {
      html += '<div class="ms-callout burgundy"><div class="ms-callout-label">' + escapeHtml(L.primaryReading) + ' &mdash; ' +
        escapeHtml(s.primaryRefLabel + ' (' + transTag + ')') + '</div>' +
        '<div style="font-style:italic;">' + escapeHtml(s.scriptureText) + '</div></div>';
    }

    // Introduction
    html += '<div class="ms-section"><div class="ms-move-head">' +
      '<h3>' + escapeHtml(s.introTitle || 'Introduction: Opening the Text') + '</h3>' +
      '<span class="ms-min-label">' + escapeHtml(pacing.introMin + ' ' + L.minutes) + '</span></div>' +
      '<p><strong>' + escapeHtml(L.bigIdea) + ':</strong> <span class="editable" contenteditable="true" data-bind="bigIdea">' + escapeHtml(s.bigIdea) + '</span></p>' +
      (s.introBullets && s.introBullets.length
        ? '<ul class="ms-model-bullets">' + s.introBullets.map(function (b) {
            return '<li><strong>' + escapeHtml(b.label) + ':</strong> ' + escapeHtml(b.text) + '</li>';
          }).join('') + '</ul>'
        : '<p class="editable" contenteditable="true" data-bind="introduction">' + escapeHtml(s.introduction) + '</p>') +
      '</div>';

    // Numbered Sermon Movements
    (s.points || []).forEach(function (p, i) {
      var cleanTitle = String(p.title || ('Point ' + (i + 1))).replace(/^\d+\.\s*/, '');
      html += '<div class="ms-section"><div class="ms-move-head">' +
        '<h3>' + (i + 1) + '. <span class="editable" contenteditable="true" data-pt-idx="' + i + '" data-pt-field="title">' + escapeHtml(cleanTitle) + '</span></h3>' +
        '<span class="ms-min-label">' + escapeHtml((p.minutes || pacing.pointMin || 7) + ' ' + L.minutes) + '</span></div>';

      if (p.verseText || p.supportVerseText) {
        html += '<div class="ms-quote-stack">';
        if (p.verseText) {
          html += '<div class="ms-quote-ref">' + escapeHtml((p.refLabel || '') + ' (' + transTag + ')') + '</div>' +
            '<div class="ms-quote-txt">&ldquo;' + escapeHtml(p.verseText) + '&rdquo;</div>';
        }
        if (p.supportVerseText && p.supportRefLabel) {
          html += '<div class="ms-quote-ref" style="margin-top:6px;">' + escapeHtml(p.supportRefLabel + ' (' + transTag + ')') + '</div>' +
            '<div class="ms-quote-txt">&ldquo;' + escapeHtml(p.supportVerseText) + '&rdquo;</div>';
        }
        html += '</div>';
      }

      if (p.bullets && p.bullets.length) {
        html += '<ul class="ms-model-bullets">' + p.bullets.map(function (b) {
          return '<li><strong>' + escapeHtml(b.label) + ':</strong> ' + escapeHtml(b.text) + '</li>';
        }).join('') + '</ul>';
      } else {
        html += '<p class="editable" contenteditable="true" data-pt-idx="' + i + '" data-pt-field="exposition">' + escapeHtml(p.exposition) + '</p>';
        if (p.application) html += '<div class="ms-point-app"><strong>' + escapeHtml(L.applicationLabel || 'Application') + ':</strong> ' + escapeHtml(p.application) + '</div>';
      }
      html += '</div>';
    });

    // Conclusion
    html += '<div class="ms-section"><div class="ms-move-head">' +
      '<h3>' + escapeHtml(s.conclusionTitle || L.conclusion) + '</h3>' +
      '<span class="ms-min-label">' + escapeHtml(pacing.conclusionMin + ' ' + L.minutes) + '</span></div>';
    if (s.conclusionVerseText && s.conclusionRefLabel) {
      html += '<div class="ms-quote-stack"><div class="ms-quote-ref">' + escapeHtml(s.conclusionRefLabel + ' (' + transTag + ')') + '</div>' +
        '<div class="ms-quote-txt">&ldquo;' + escapeHtml(s.conclusionVerseText) + '&rdquo;</div></div>';
    }
    html += (s.conclusionBullets && s.conclusionBullets.length
      ? '<ul class="ms-model-bullets">' + s.conclusionBullets.map(function (b) {
          return '<li><strong>' + escapeHtml(b.label) + ':</strong> ' + escapeHtml(b.text) + '</li>';
        }).join('') + '</ul>'
      : '<p class="editable" contenteditable="true" data-bind="conclusion">' + escapeHtml(s.conclusion) + '</p>') + '</div>';

    // Optional Study Appendix
    if (s.illustration) {
      html += '<div class="ms-section"><div class="ms-move-head"><h3>' + escapeHtml(L.illustration) + '</h3><span class="ms-min-label">' + escapeHtml(L.optional || 'Optional') + '</span></div>' +
        '<div class="ms-callout"><div class="editable" contenteditable="true" data-bind="illustration" style="font-style:italic;">' + escapeHtml(s.illustration) + '</div></div></div>';
    }
    if (s.wordStudy) {
      var ws = s.wordStudy;
      html += '<div class="ms-section"><div class="ms-move-head"><h3>' + escapeHtml(L.wordStudy) + ': ' + escapeHtml(ws.english) + ' (' + escapeHtml(ws.strongs) + ')</h3><span class="ms-min-label">' + escapeHtml(ws.lang) + '</span></div>' +
        '<ul class="ms-model-bullets"><li><strong>' + escapeHtml(ws.term + ' ' + ws.original + ' (' + ws.pron + ')') + ':</strong> ' + escapeHtml(ws.definition + ' ' + ws.theology) + '</li></ul></div>';
    }
    if (s.commentaries && s.commentaries.length) {
      html += '<div class="ms-section"><div class="ms-move-head"><h3>' + escapeHtml(L.commentaries) + '</h3><span class="ms-min-label">' + escapeHtml(L.studyDesk || 'Study Desk') + '</span></div>';
      s.commentaries.forEach(function (c) {
        html += '<div class="ms-comm-item"><div class="ms-comm-head">' + escapeHtml(c.name) +
          ' <span class="muted-sm">[' + escapeHtml(c.badge) + ']</span></div>' +
          '<div>' + escapeHtml(c.text) + '</div></div>';
      });
      html += '</div>';
    }
    if (s.questions && s.questions.length) {
      html += '<div class="ms-section"><div class="ms-move-head"><h3>' + escapeHtml(L.discussion) + '</h3><span class="ms-min-label">' + escapeHtml(L.smallGroup || 'Small Group') + '</span></div><ol>' +
        s.questions.map(function (q) { return '<li>' + escapeHtml(q) + '</li>'; }).join('') + '</ol></div>';
    }
    if (s.prayer) {
      html += '<div class="ms-section"><div class="ms-move-head"><h3>' + escapeHtml(L.closingPrayer) + '</h3><span class="ms-min-label">' + escapeHtml(L.benediction || 'Benediction') + '</span></div>' +
        '<div class="ms-callout burgundy"><div style="font-style:italic;" class="editable" contenteditable="true" data-bind="prayer">' + escapeHtml(s.prayer) + '</div></div></div>';
    }

    html += '<div class="ms-section"><h3>' + escapeHtml(L.notes) + '</h3>' +
      '<textarea id="sermonCustomNotes" class="ms-notes-box" rows="3" placeholder="' + escapeHtml(L.notesPlaceholder || 'Add personal stories, local announcements, or delivery cues (included in PDF download)...') + '">' + escapeHtml(s.customNotes || '') + '</textarea></div>';

    if (s.supportRefs && s.supportRefs.length) {
      var rawRefs = (Array.isArray(s.supportRefsRaw) && s.supportRefsRaw.length === s.supportRefs.length) ? s.supportRefsRaw : s.supportRefs;
      html += '<div style="margin-top:18px;border-top:1px solid var(--border);padding-top:10px;">' +
        '<div class="muted-sm" style="margin-bottom:6px;"><strong>' + escapeHtml(L.crossRefsLabel || 'Cross-References (tap to read):') + '</strong></div>' +
        s.supportRefs.map(function (r, idx) {
          return '<button type="button" class="ms-xref-pill" data-sermon-ref="' + escapeHtml(rawRefs[idx] || r) + '">' + escapeHtml(r) + ' &rarr;</button>';
        }).join('') + '</div>';
    }

    el.innerHTML = html;

    el.querySelectorAll('[data-sermon-ref]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var raw = btn.dataset.sermonRef || '';
        var m = raw.match(/^(.+?)\s+(\d+)(?::(\d+))?$/);
        if (!m) return;
        var bMeta = window.BIBLE_META.find(function (b) { return b.name.toLowerCase() === m[1].toLowerCase(); });
        if (!bMeta) return;
        openBook(bMeta.id, Number(m[2]), m[3] ? Number(m[3]) : null);
        switchTab('study');
      });
    });

    // Live edit binding back to currentSermon object
    el.querySelectorAll('[data-bind]').forEach(function (node) {
      node.addEventListener('input', function () {
        if (currentSermon) currentSermon[node.dataset.bind] = node.innerText.trim();
      });
    });
    el.querySelectorAll('[data-pt-idx]').forEach(function (node) {
      node.addEventListener('input', function () {
        if (currentSermon && currentSermon.points[Number(node.dataset.ptIdx)]) {
          currentSermon.points[Number(node.dataset.ptIdx)][node.dataset.ptField] = node.innerText.trim();
        }
      });
    });
    var notesEl = $('sermonCustomNotes');
    if (notesEl) {
      notesEl.addEventListener('input', function () {
        if (currentSermon) currentSermon.customNotes = notesEl.value;
      });
    }
  }

  /* ==================== LIBRARY TAB ==================== */
  function renderLibrary() {
    $('savedSermonsCount').textContent = String(state.savedSermons.length);
    $('savedBookmarksCount').textContent = String(state.bookmarks.length + Object.keys(state.highlights).length);
    $('savedNotesCount').textContent = String(Object.keys(state.notes).length);

    $('savedSermonsList').innerHTML = state.savedSermons.length
      ? state.savedSermons.map(function (s, idx) {
          return '<div class="lib-item"><div class="lib-item-title">' + escapeHtml(s.title) + '</div>' +
            '<div class="lib-item-sub">' + escapeHtml(s.primaryRefLabel + ' • ' + s.style + ' • ' + s.date) + '</div>' +
            '<div class="lib-item-actions">' +
            '<button class="btn-chip accent" data-load-sermon="' + idx + '">Open</button>' +
            '<button class="btn-chip" data-pdf-sermon="' + idx + '">PDF</button>' +
            '<button class="btn-chip" data-del-sermon="' + idx + '">Delete</button>' +
            '</div></div>';
        }).join('')
      : '<p class="muted-sm">No saved sermons yet. Draft one in <strong>Sermon Maker</strong> and click <strong>Save to Library</strong>.</p>';

    $('savedSermonsList').querySelectorAll('[data-load-sermon]').forEach(function (b) {
      b.addEventListener('click', function () {
        currentSermon = JSON.parse(JSON.stringify(state.savedSermons[Number(b.dataset.loadSermon)]));
        renderSermonManuscript(currentSermon);
        switchTab('sermon');
      });
    });
    $('savedSermonsList').querySelectorAll('[data-pdf-sermon]').forEach(function (b) {
      b.addEventListener('click', function () {
        var s = state.savedSermons[Number(b.dataset.pdfSermon)];
        window.PDF_GEN.downloadPDF(s);
        toast('Downloaded PDF: ' + s.title);
      });
    });
    $('savedSermonsList').querySelectorAll('[data-del-sermon]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.savedSermons.splice(Number(b.dataset.delSermon), 1);
        saveState();
        updateLibraryBadge();
        renderLibrary();
        toast('Sermon removed.');
      });
    });

    // Bookmarks & highlights
    var bmHtml = state.bookmarks.map(function (b, idx) {
      return '<div class="lib-item"><div class="lib-item-title">★ ' + escapeHtml(b.refLabel) + '</div>' +
        '<div class="lib-item-sub">' + escapeHtml((b.text || '').slice(0, 110)) + '...</div>' +
        '<div class="lib-item-actions"><button class="btn-chip accent" data-go-ref="' + b.refKey + '">Read</button>' +
        '<button class="btn-chip" data-del-bm="' + idx + '">Remove</button></div></div>';
    }).join('');
    var hlKeys = Object.keys(state.highlights);
    if (hlKeys.length) {
      bmHtml += hlKeys.map(function (k) {
        return '<div class="lib-item"><div class="lib-item-title">Highlight (' + escapeHtml(state.highlights[k]) + '): ' + escapeHtml(window.SERMON_ENGINE.formatRefLabel(k)) + '</div>' +
          '<div class="lib-item-actions"><button class="btn-chip accent" data-go-ref="' + k + '">Read</button></div></div>';
      }).join('');
    }
    $('savedBookmarksList').innerHTML = bmHtml || '<p class="muted-sm">Click any verse in Bible Study to bookmark or highlight it.</p>';
    $('savedBookmarksList').querySelectorAll('[data-go-ref]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = window.SERMON_ENGINE.parseRefKey(b.dataset.goRef);
        openBook(p.bookId, p.chapter, p.verse);
        switchTab('study');
      });
    });
    $('savedBookmarksList').querySelectorAll('[data-del-bm]').forEach(function (b) {
      b.addEventListener('click', function () {
        state.bookmarks.splice(Number(b.dataset.delBm), 1);
        saveState();
        updateLibraryBadge();
        renderLibrary();
      });
    });

    // Notes
    var noteKeys = Object.keys(state.notes);
    $('savedNotesList').innerHTML = noteKeys.length
      ? noteKeys.map(function (k) {
          var n = state.notes[k];
          return '<div class="lib-item"><div class="lib-item-title">✎ ' + escapeHtml(n.refLabel) + '</div>' +
            '<div class="lib-item-sub">' + escapeHtml(n.text) + '</div>' +
            '<div class="lib-item-actions"><button class="btn-chip accent" data-go-ref="' + k + '">Open Verse</button>' +
            '<button class="btn-chip" data-edit-note="' + k + '">Edit</button></div></div>';
        }).join('')
      : '<p class="muted-sm">No personal notes saved yet.</p>';
    $('savedNotesList').querySelectorAll('[data-go-ref]').forEach(function (b) {
      b.addEventListener('click', function () {
        var p = window.SERMON_ENGINE.parseRefKey(b.dataset.goRef);
        openBook(p.bookId, p.chapter, p.verse);
        switchTab('study');
      });
    });
    $('savedNotesList').querySelectorAll('[data-edit-note]').forEach(function (b) {
      b.addEventListener('click', function () { openNoteModal(b.dataset.editNote); });
    });
  }

  /* ==================== SOURCES & IMPORT TAB ==================== */
  function renderSourcesSettings() {
    var statusEl = $('importStatusList');
    var labels = { full_kjv: 'Full KJV Offline', niv: 'NIV Bible', jfb: 'JFB Commentary', matthewHenry: 'Matthew Henry', macarthur: 'MacArthur Notes', expositors: 'Expositor’s Series' };
    var fullKjvCount = Object.keys((state.userImports && state.userImports.full_kjv) || {}).length;
    var kjvBtn = $('downloadFullKjvBtn');
    var kjvTxt = $('fullKjvStatusText');
    if (fullKjvCount >= 1189) {
      if (kjvBtn) kjvBtn.textContent = 'Offline Ready ✓';
      if (kjvTxt) kjvTxt.innerHTML = '<strong>Complete KJV saved offline!</strong> All 66 books &amp; ' + fullKjvCount.toLocaleString() + ' chapters are ready in IndexedDB — zero missing verses.';
    } else if (fullKjvCount > 0 && kjvTxt) {
      kjvTxt.innerHTML = '<strong>' + fullKjvCount.toLocaleString() + ' of 1,189</strong> full KJV chapters cached offline so far. Tap <strong>Download Full KJV</strong> to grab every remaining chapter at once.';
    }
    statusEl.innerHTML = Object.keys(labels).map(function (k) {
      var slotObj = state.userImports[k] || {};
      var cnt = Object.keys(slotObj).length;
      var approxKb = cnt ? Math.max(1, Math.round(JSON.stringify(slotObj).length / 1024)) : 0;
      var sizeLabel = approxKb >= 1024 ? (approxKb / 1024).toFixed(2) + ' MB' : approxKb + ' KB';
      return '<div class="import-slot-row">' +
        '<span><strong>' + labels[k] + '</strong> — ' +
        (cnt ? '<span class="badge-imported">' + cnt + ' chapters (' + sizeLabel + ')</span>' : '<span class="muted-sm">Empty</span>') +
        '</span>' +
        (cnt ? '<button type="button" class="btn-chip" data-clear-slot="' + k + '">Clear</button>' : '') +
        '</div>';
    }).join('');
    statusEl.querySelectorAll('[data-clear-slot]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var slot = btn.dataset.clearSlot;
        state.userImports[slot] = {};
        Promise.resolve(window.VERBUM_IDB ? window.VERBUM_IDB.clearSlot(slot) : true).then(function () {
          renderSourcesSettings();
          renderBookList();
          renderReader();
          renderCommentary();
          toast('Cleared ' + slot.toUpperCase() + ' slot.');
        });
      });
    });

    $('apiBibleKeyInput').value = state.apiSettings.apiBibleKey || '';
    $('apiBibleIdInput').value = state.apiSettings.apiBibleId || '';
    $('aiEndpointInput').value = state.apiSettings.aiEndpoint || '';
    $('aiModelInput').value = state.apiSettings.aiModel || 'gpt-4o-mini';
    $('aiKeyInput').value = state.apiSettings.aiKey || '';

    var aiReady = !!state.apiSettings.aiKey;
    var gBadge = $('geminiKeyStatusBadge');
    if (gBadge) {
      gBadge.textContent = aiReady ? 'Key Saved ✓' : 'Not Configured';
      gBadge.className = aiReady ? 'badge-pd' : 'pill-subtle';
    }
    var aiBtn = $('generateWithAIBtn');
    if (aiBtn) {
      aiBtn.classList.remove('hidden');
      aiBtn.innerHTML = aiReady ? '&#10024; Draft with Gemini AI' : '&#10024; Set Up Free Gemini AI';
    }
    var aiNote = $('aiHelperStatus');
    if (aiNote && aiReady) {
      aiNote.innerHTML = '<strong>Gemini AI ready!</strong> Tap <em>Draft with Gemini AI</em> for a custom AI-written outline on your selected verses or topic.';
    }
    $('engineModeBadge').textContent = aiReady ? 'Offline + Gemini AI' : 'Offline Engine';
  }

  function applyImportedJson(raw) {
    try {
      var obj = JSON.parse(raw);
      var target = $('importTargetSelect').value;
      var keys = Object.keys(obj);
      if (!keys.length) { toast('JSON object is empty.'); return; }
      var merged = Object.assign({}, state.userImports[target] || {}, obj);
      state.userImports[target] = merged;
      Promise.resolve(window.VERBUM_IDB ? window.VERBUM_IDB.setSlot(target, merged) : true).then(function () {
        if (target === 'niv') {
          state.translation = 'NIV';
          saveState();
        }
        renderSourcesSettings();
        renderBookList();
        renderReader();
        renderCommentary();
        toast('Imported ' + keys.length + ' chapter(s) into ' + target.toUpperCase() + ' (IndexedDB)!');
      }).catch(function (err) {
        toast('Could not save to IndexedDB: ' + err.message);
      });
    } catch (e) {
      toast('Invalid JSON format. Download the template to see expected structure.');
    }
  }

  function handlePdfBibleUpload(file) {
    if (!file || !window.PDF_BIBLE_IMPORTER) return;
    var startPage = Math.max(1, Number($('pdfStartPageInput').value) || 1);
    var target = $('pdfTargetSelect').value || 'niv';
    var wrap = $('pdfImportProgressWrap');
    var bar = $('pdfImportProgressBar');
    var txt = $('pdfImportProgressText');
    wrap.classList.remove('hidden');
    bar.style.width = '2%';
    txt.textContent = 'Loading PDF engine & analyzing 2-column layout...';

    window.PDF_BIBLE_IMPORTER.parseFile(file, {
      startPage: startPage,
      onProgress: function (page, total, chCount) {
        var pct = Math.max(3, Math.round((page / total) * 100));
        bar.style.width = pct + '%';
        txt.textContent = 'Scanning page ' + page + ' of ' + total + ' (' + chCount + ' chapters detected)...';
      }
    }).then(function (result) {
      var stats = result.stats;
      if (!stats.chapters) {
        txt.textContent = 'No structured chapters detected. Try setting Start Page past TOC, or run tools/convert_2col_bible_pdf.py.';
        toast('No chapters detected in PDF.');
        return;
      }
      var merged = Object.assign({}, state.userImports[target] || {}, result.data);
      state.userImports[target] = merged;
      return window.VERBUM_IDB.setSlot(target, merged).then(function () {
        bar.style.width = '100%';
        txt.textContent = 'Done! Imported ' + stats.books + ' books, ' + stats.chapters + ' chapters, ' + stats.verses.toLocaleString() + ' verses into ' + target.toUpperCase() + '.';
        if (target === 'niv') {
          state.translation = 'NIV';
          saveState();
        }
        renderSourcesSettings();
        renderBookList();
        renderReader();
        renderCommentary();
        toast('NIV PDF imported locally into IndexedDB (' + stats.chapters + ' chapters)!');
      });
    }).catch(function (err) {
      txt.textContent = 'Error: ' + err.message;
      toast('PDF import error — see status message.');
    });
  }

  /* ==================== WIRE EVENTS ==================== */
  var deferredInstallPrompt = null;

  function initEvents() {
    // Primary desktop & mobile nav tabs
    document.querySelectorAll('.nav-tab, .mobile-tab').forEach(function (btn) {
      btn.addEventListener('click', function () { switchTab(btn.dataset.tab); });
    });
    document.querySelector('.brand').addEventListener('click', function () { switchTab('study'); });

    // Mobile drawers (Books & Commentaries)
    var ob = $('openBooksDrawerBtn');
    var oc = $('openCommentaryDrawerBtn');
    var cb = $('closeBooksDrawerBtn');
    var cc = $('closeCommentaryDrawerBtn');
    var db = $('drawerBackdrop');
    if (ob) ob.addEventListener('click', function () { openMobileDrawer('books'); });
    if (oc) oc.addEventListener('click', function () { openMobileDrawer('commentary'); });
    if (cb) cb.addEventListener('click', closeMobileDrawers);
    if (cc) cc.addEventListener('click', closeMobileDrawers);
    if (db) db.addEventListener('click', closeMobileDrawers);

    // PWA Install Prompt (Android Chrome / Desktop Chromium)
    var installBtn = $('installPwaBtn');
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      deferredInstallPrompt = e;
      if (installBtn) installBtn.classList.remove('hidden');
    });
    if (installBtn) {
      installBtn.addEventListener('click', function () {
        if (!deferredInstallPrompt) return;
        deferredInstallPrompt.prompt();
        deferredInstallPrompt.userChoice.then(function (res) {
          if (res && res.outcome === 'accepted') {
            installBtn.classList.add('hidden');
            toast('Verbum Studio installed!');
          }
          deferredInstallPrompt = null;
        });
      });
    }
    window.addEventListener('appinstalled', function () {
      if (installBtn) installBtn.classList.add('hidden');
      var card = $('installMobileCard');
      if (card) card.classList.add('hidden');
    });

    // Global search -> smart route (topic -> draft sermon, Strong's -> concordance, else draft)
    $('globalSearchForm').addEventListener('submit', function (e) {
      e.preventDefault();
      var q = $('globalSearchInput').value.trim();
      if (!q) return;
      if (/^[GH]\d{1,5}$/i.test(q)) {
        $('concSearchInput').value = q;
        switchTab('concordance');
        renderConcordance();
      } else {
        launchSermonDraft(q);
      }
    });

    // Theme & font controls
    $('themeToggleBtn').addEventListener('click', function () {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      applyThemeAndFont();
      saveState();
    });
    $('fontIncBtn').addEventListener('click', function () {
      state.readerSize = Math.min(26, state.readerSize + 1.5);
      applyThemeAndFont();
      saveState();
    });
    $('fontDecBtn').addEventListener('click', function () {
      state.readerSize = Math.max(13, state.readerSize - 1.5);
      applyThemeAndFont();
      saveState();
    });

    // Book list filters
    $('bookSearchInput').addEventListener('input', renderBookList);
    $('testamentFilter').querySelectorAll('button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        $('testamentFilter').querySelectorAll('button').forEach(function (x) { x.classList.remove('active'); });
        btn.classList.add('active');
        state.testamentFilter = btn.dataset.val;
        renderBookList();
      });
    });

    // Reader controls
    $('prevChapterBtn').addEventListener('click', function () {
      if (state.currentChapter > 1) openBook(state.currentBookId, state.currentChapter - 1);
    });
    $('nextChapterBtn').addEventListener('click', function () {
      var meta = getBookMeta(state.currentBookId);
      if (state.currentChapter < meta.chapters) openBook(state.currentBookId, state.currentChapter + 1);
    });
    $('translationSelect').addEventListener('change', function () {
      state.translation = this.value;
      saveState();
      renderReader();
    });
    var selModeBtn = $('selectVersesModeBtn');
    if (selModeBtn) {
      selModeBtn.addEventListener('click', function () {
        selectMode = !selectMode;
        if (selectMode) state.selectedVerse = null;
        renderReader();
        if (selectMode) toast('Tap verses to select them (across chapters too!), then tap Draft Sermon.');
      });
    }
    var verseAddBtn = $('verseAddToSelBtn');
    if (verseAddBtn) {
      verseAddBtn.addEventListener('click', function () {
        if (!state.selectedVerse) return;
        var meta = getBookMeta(state.currentBookId);
        toggleVerseInSermonSelection(meta, state.currentChapter, state.selectedVerse);
        renderReader();
      });
    }
    var selAllBtn = $('selAllChapterBtn');
    if (selAllBtn) {
      selAllBtn.addEventListener('click', function () {
        var meta = getBookMeta(state.currentBookId);
        var chKey = meta.id + ':' + state.currentChapter;
        var chData = getChapterData(chKey);
        var nivV = getImportedNivVerses(chKey);
        var vMap = (state.translation === 'NIV' && nivV) ? nivV : ((chData && chData.verses) || {});
        Object.keys(vMap).sort(function (a, b) { return Number(a) - Number(b); }).forEach(function (v) {
          var rk = chKey + ':' + v;
          if (!isVerseInSelection(rk)) toggleVerseInSermonSelection(meta, state.currentChapter, Number(v));
        });
        renderReader();
      });
    }
    var selClearBtn = $('selClearBtn');
    if (selClearBtn) {
      selClearBtn.addEventListener('click', function () {
        sermonSelectedVerses = [];
        updateSermonSelectedBanner();
        renderReader();
      });
    }
    var selDraftBtn = $('selDraftSermonBtn');
    if (selDraftBtn) {
      selDraftBtn.addEventListener('click', function () {
        if (!sermonSelectedVerses.length) return;
        selectMode = false;
        $('sermonQueryInput').value = sermonSelectedVerses.map(function (s) { return s.refLabel; }).slice(0, 3).join('; ');
        updateSermonSelectedBanner();
        switchTab('sermon');
        handleGenerateSermon();
      });
    }
    var clearSelInSermon = $('sermonClearSelBtn');
    if (clearSelInSermon) {
      clearSelInSermon.addEventListener('click', function () {
        sermonSelectedVerses = [];
        updateSermonSelectedBanner();
        renderReader();
      });
    }
    var saveBibleApiBtn = $('saveBibleApiBtn');
    if (saveBibleApiBtn) {
      saveBibleApiBtn.addEventListener('click', function () {
        state.apiSettings.apiBibleKey = $('apiBibleKeyInput').value.trim();
        state.apiSettings.apiBibleId = $('apiBibleIdInput').value.trim();
        saveState();
        toast('Bible API settings saved locally.');
      });
    }
    var openTeluguBtn = $('openTeluguReaderBtn');
    if (openTeluguBtn) {
      openTeluguBtn.addEventListener('click', function () {
        state.translation = 'TEL_IRV';
        saveState();
        switchTab('study');
        renderReader();
        toast('Switched to Telugu Bible (IRV 2019) — use A+ for big print!');
      });
    }
    var dlFullKjvBtn = $('downloadFullKjvBtn');
    if (dlFullKjvBtn) {
      dlFullKjvBtn.addEventListener('click', downloadFullKjvOffline);
    }
    var loadFullBtn = $('loadFullChapterBtn');
    if (loadFullBtn) {
      loadFullBtn.addEventListener('click', function () {
        var meta = getBookMeta(state.currentBookId);
        if (isTeluguMode(state.translation)) {
          fetchTeluguChapterOnline(TELUGU_TRANSLATIONS[state.translation].id, meta, state.currentChapter, true);
        } else {
          fetchChapterOnline(meta, state.currentChapter, true);
        }
      });
    }
    $('draftFromChapterBtn').addEventListener('click', function () {
      var meta = getBookMeta(state.currentBookId);
      launchSermonDraft(meta.name + ' ' + state.currentChapter);
    });

    // Verse actions
    document.querySelectorAll('.hl-swatches .swatch').forEach(function (sw) {
      sw.addEventListener('click', function () {
        if (!state.selectedVerse) return;
        var key = state.currentBookId + ':' + state.currentChapter + ':' + state.selectedVerse;
        if (sw.dataset.hl === 'none') delete state.highlights[key];
        else state.highlights[key] = sw.dataset.hl;
        saveState();
        updateLibraryBadge();
        renderReader();
      });
    });
    $('verseBookmarkBtn').addEventListener('click', function () {
      if (!state.selectedVerse) return;
      var key = state.currentBookId + ':' + state.currentChapter + ':' + state.selectedVerse;
      var idx = state.bookmarks.findIndex(function (b) { return b.refKey === key; });
      if (idx >= 0) {
        state.bookmarks.splice(idx, 1);
        toast('Bookmark removed.');
      } else {
        state.bookmarks.unshift({
          refKey: key,
          refLabel: window.SERMON_ENGINE.formatRefLabel(key),
          text: window.SERMON_ENGINE.getVerseText(key),
          savedAt: new Date().toISOString()
        });
        toast('Verse bookmarked!');
      }
      saveState();
      updateLibraryBadge();
      renderReader();
    });
    var xrefBtn = $('verseXrefBtn');
    if (xrefBtn) {
      xrefBtn.addEventListener('click', function () {
        if (!state.selectedVerse) return;
        state.activeCommentary = 'xref';
        saveState();
        renderCommentary();
        if (window.innerWidth <= 1024) openMobileDrawer('commentary');
      });
    }
    $('verseNoteBtn').addEventListener('click', function () {
      if (!state.selectedVerse) return;
      openNoteModal(state.currentBookId + ':' + state.currentChapter + ':' + state.selectedVerse);
    });
    var verseEditTelBtn = $('verseEditTeluguBtn');
    if (verseEditTelBtn) {
      verseEditTelBtn.addEventListener('click', function () {
        if (!state.selectedVerse) return;
        openTeluguFixModal(state.currentBookId, state.currentChapter, state.selectedVerse);
      });
    }
    $('verseDraftBtn').addEventListener('click', function () {
      if (!state.selectedVerse) return;
      var key = state.currentBookId + ':' + state.currentChapter + ':' + state.selectedVerse;
      launchSermonDraft(window.SERMON_ENGINE.formatRefLabel(key));
    });

    // Commentary tabs
    document.querySelectorAll('.c-tab').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.activeCommentary = btn.dataset.ctab;
        saveState();
        renderCommentary();
      });
    });

    // Note modal
    $('closeNoteModalBtn').addEventListener('click', closeNoteModal);
    $('cancelNoteBtn').addEventListener('click', closeNoteModal);
    $('saveNoteBtn').addEventListener('click', function () {
      if (!editingNoteRef) return;
      var txt = $('noteModalText').value.trim();
      if (!txt) { delete state.notes[editingNoteRef]; }
      else {
        state.notes[editingNoteRef] = {
          refLabel: window.SERMON_ENGINE.formatRefLabel(editingNoteRef),
          text: txt,
          updatedAt: new Date().toISOString()
        };
      }
      saveState();
      updateLibraryBadge();
      renderReader();
      renderCommentary();
      if ($('tab-library').classList.contains('active')) renderLibrary();
      closeNoteModal();
      toast('Note saved.');
    });
    $('deleteNoteBtn').addEventListener('click', function () {
      if (!editingNoteRef) return;
      delete state.notes[editingNoteRef];
      saveState();
      updateLibraryBadge();
      renderReader();
      renderCommentary();
      if ($('tab-library').classList.contains('active')) renderLibrary();
      closeNoteModal();
      toast('Note deleted.');
    });

    // Telugu verse fix modal
    if ($('closeTeluguFixModalBtn')) $('closeTeluguFixModalBtn').addEventListener('click', closeTeluguFixModal);
    if ($('cancelTeluguFixBtn')) $('cancelTeluguFixBtn').addEventListener('click', closeTeluguFixModal);
    if ($('saveTeluguFixBtn')) {
      $('saveTeluguFixBtn').addEventListener('click', function () {
        if (!editingTeluguFix) return;
        var txt = $('teluguFixText').value.replace(/\s+/g, ' ').trim();
        if (!state.userImports.telugu_fixes) state.userImports.telugu_fixes = {};
        var key = editingTeluguFix.transId + '|' + editingTeluguFix.refKey;
        if (!txt) {
          delete state.userImports.telugu_fixes[key];
          toast('Fix cleared (reverted to original).');
        } else {
          state.userImports.telugu_fixes[key] = {
            text: txt,
            updatedAt: new Date().toISOString()
          };
          toast('Telugu verse fix saved locally!');
        }
        Promise.resolve(window.VERBUM_IDB ? window.VERBUM_IDB.setSlot('telugu_fixes', state.userImports.telugu_fixes) : true);
        updateTeluguFixesStatus();
        renderReader();
        closeTeluguFixModal();
      });
    }
    if ($('revertTeluguFixBtn')) {
      $('revertTeluguFixBtn').addEventListener('click', function () {
        if (!editingTeluguFix) return;
        var key = editingTeluguFix.transId + '|' + editingTeluguFix.refKey;
        if (state.userImports.telugu_fixes) delete state.userImports.telugu_fixes[key];
        Promise.resolve(window.VERBUM_IDB ? window.VERBUM_IDB.setSlot('telugu_fixes', state.userImports.telugu_fixes || {}) : true);
        updateTeluguFixesStatus();
        renderReader();
        closeTeluguFixModal();
        toast('Reverted to original verse.');
      });
    }
    if ($('exportTeluguFixesBtn')) {
      $('exportTeluguFixesBtn').addEventListener('click', function () {
        var fixes = (state.userImports && state.userImports.telugu_fixes) || {};
        var count = Object.keys(fixes).length;
        if (!count) { toast('No Telugu verse fixes saved yet.'); return; }
        var payload = JSON.stringify({
          format: 'verbum-telugu-fixes-v1',
          exportedAt: new Date().toISOString(),
          fixes: fixes
        }, null, 2);
        var blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'verbum-telugu-fixes.json';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        toast('Exported ' + count + ' Telugu verse fixes.');
      });
    }
    if ($('importTeluguFixesInput')) {
      $('importTeluguFixesInput').addEventListener('change', function (e) {
        var file = e.target.files && e.target.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          try {
            var parsed = JSON.parse(String(reader.result || '{}'));
            var src = (parsed && typeof parsed.fixes === 'object' && parsed.fixes) ? parsed.fixes : parsed;
            if (!src || typeof src !== 'object' || Array.isArray(src)) throw new Error('Invalid JSON structure');
            if (!state.userImports.telugu_fixes) state.userImports.telugu_fixes = {};
            var added = 0;
            Object.keys(src).forEach(function (k) {
              var v = src[k];
              if (k.indexOf('|') === -1 || k.indexOf(':') === -1) return;
              if (typeof v === 'string' && v.trim()) {
                state.userImports.telugu_fixes[k] = { text: v.trim(), updatedAt: new Date().toISOString() };
                added++;
              } else if (v && typeof v === 'object' && typeof v.text === 'string' && v.text.trim()) {
                state.userImports.telugu_fixes[k] = { text: v.text.trim(), updatedAt: v.updatedAt || new Date().toISOString() };
                added++;
              }
            });
            if (!added) throw new Error('No valid verse fixes found');
            Promise.resolve(window.VERBUM_IDB ? window.VERBUM_IDB.setSlot('telugu_fixes', state.userImports.telugu_fixes) : true);
            updateTeluguFixesStatus();
            renderReader();
            toast('Imported ' + added + ' Telugu verse fixes!');
          } catch (err) {
            toast('Import failed: ' + err.message);
          }
          e.target.value = '';
        };
        reader.readAsText(file);
      });
    }

    // Concordance
    $('concSearchBtn').addEventListener('click', renderConcordance);
    $('concSearchInput').addEventListener('keydown', function (e) { if (e.key === 'Enter') renderConcordance(); });
    $('concClearBtn').addEventListener('click', function () { $('concSearchInput').value = ''; renderConcordance(); });
    $('concDraftBtn').addEventListener('click', function () { launchSermonDraft($('concSearchInput').value.trim() || 'Grace'); });
    $('concFilters').querySelectorAll('button').forEach(function (btn) {
      btn.addEventListener('click', function () {
        $('concFilters').querySelectorAll('button').forEach(function (x) { x.classList.remove('active'); });
        btn.classList.add('active');
        state.concFilter = btn.dataset.filter;
        renderConcordance();
      });
    });

    // Sermon Maker
    $('quickTopicChips').querySelectorAll('button').forEach(function (chip) {
      chip.addEventListener('click', function () {
        $('sermonQueryInput').value = chip.dataset.topic;
        handleGenerateSermon();
      });
    });
    $('generateSermonBtn').addEventListener('click', handleGenerateSermon);
    $('sermonQueryInput').addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleGenerateSermon();
      }
    });
    $('generateWithAIBtn').addEventListener('click', handleEnhanceWithAI);

    var translateBtn = $('translateSermonBtn');
    if (translateBtn) {
      translateBtn.addEventListener('click', function () {
        if (!currentSermon || !window.SERMON_TRANSLATOR) return;
        var targetCode = ($('sermonLangSelect') && $('sermonLangSelect').value) || 'en';
        var base = originalEnglishSermon || currentSermon;
        var langInfo = window.SERMON_TRANSLATOR.getLangInfo(targetCode);
        if (targetCode === 'en') {
          currentSermon = JSON.parse(JSON.stringify(base));
          currentSermon.lang = 'en';
          currentSermon.isRtl = false;
          renderSermonManuscript(currentSermon);
          toast('Restored original English sermon.');
          return;
        }
        translateBtn.disabled = true;
        translateBtn.textContent = 'Translating...';
        var directPromise = (targetCode === 'te')
          ? resolveDirectTeluguVersesForSermon(base)
          : Promise.resolve(null);
        if (targetCode === 'te') {
          toast('Loading verbatim Telugu Bible verses & translating sermon...');
        } else {
          toast('Translating sermon into ' + langInfo.name + '...');
        }
        directPromise.then(function (directVerses) {
          return window.SERMON_TRANSLATOR.translateSermon(base, targetCode, state.apiSettings, function (done, total) {
            translateBtn.textContent = Math.round((done / total) * 100) + '%';
          }, directVerses);
        }).then(function (res) {
          currentSermon = res.sermon;
          renderSermonManuscript(currentSermon);
          translateBtn.disabled = false;
          translateBtn.textContent = 'Translate';
          toast('Translated to ' + langInfo.name + ' via ' + res.engine + '!');
        }).catch(function (err) {
          translateBtn.disabled = false;
          translateBtn.textContent = 'Translate';
          toast('Translation failed: ' + err.message);
        });
      });
    }

    $('downloadPdfBtn').addEventListener('click', function () {
      if (!currentSermon) handleGenerateSermon();
      if (currentSermon.lang && currentSermon.lang !== 'en') {
        toast('Using Print-to-PDF so ' + (currentSermon.langName || 'Indian script') + ' renders crisply — select "Save as PDF".');
        setTimeout(function () { window.print(); }, 250);
        return;
      }
      var bytes = window.PDF_GEN.downloadPDF(currentSermon);
      toast('PDF downloaded (' + Math.round(bytes / 1024) + ' KB)!');
    });
    $('printSermonBtn').addEventListener('click', function () {
      window.print();
    });
    $('saveSermonBtn').addEventListener('click', function () {
      if (!currentSermon) return;
      var copy = JSON.parse(JSON.stringify(currentSermon));
      copy.savedAt = new Date().toISOString();
      state.savedSermons.unshift(copy);
      saveState();
      updateLibraryBadge();
      toast('Sermon saved to My Library!');
    });
    $('exportMdBtn').addEventListener('click', function () {
      if (!currentSermon) return;
      var md = window.SERMON_ENGINE.sermonToMarkdown(currentSermon);
      var blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = (currentSermon.title || 'sermon').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 50) + '.md';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 250);
      toast('Markdown exported!');
    });
    $('copySermonBtn').addEventListener('click', function () {
      if (!currentSermon) return;
      var md = window.SERMON_ENGINE.sermonToMarkdown(currentSermon);
      navigator.clipboard.writeText(md).then(function () { toast('Sermon copied to clipboard!'); });
    });

    // Library backup/restore
    $('backupLibraryBtn').addEventListener('click', function () {
      var data = JSON.stringify({
        savedSermons: state.savedSermons,
        bookmarks: state.bookmarks,
        highlights: state.highlights,
        notes: state.notes
      }, null, 2);
      var blob = new Blob([data], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'verbum-studio-library-backup.json';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 250);
      toast('Backup JSON downloaded.');
    });
    $('restoreLibraryInput').addEventListener('change', function (e) {
      var file = e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var parsed = JSON.parse(reader.result);
          if (parsed.savedSermons) state.savedSermons = parsed.savedSermons;
          if (parsed.bookmarks) state.bookmarks = parsed.bookmarks;
          if (parsed.highlights) state.highlights = parsed.highlights;
          if (parsed.notes) state.notes = parsed.notes;
          saveState();
          updateLibraryBadge();
          renderLibrary();
          toast('Library restored!');
        } catch (err) {
          toast('Could not parse backup JSON.');
        }
      };
      reader.readAsText(file);
    });

    // Import & API Settings
    var pdfInput = $('pdfBibleFileInput');
    if (pdfInput) {
      pdfInput.addEventListener('change', function (e) {
        var file = e.target.files[0];
        if (file) handlePdfBibleUpload(file);
        e.target.value = '';
      });
    }
    $('importApplyBtn').addEventListener('click', function () {
      var raw = $('importJsonArea').value.trim();
      if (!raw) { toast('Paste JSON data first or pick a file.'); return; }
      applyImportedJson(raw);
    });
    $('importFileInput').addEventListener('change', function (e) {
      var file = e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        $('importJsonArea').value = reader.result;
        applyImportedJson(reader.result);
      };
      reader.readAsText(file);
    });
    $('downloadTemplateBtn').addEventListener('click', function () {
      var target = $('importTargetSelect').value;
      var sample = target === 'niv'
        ? { "psa:23": { "1": "(Paste your licensed NIV verse 1 here)", "2": "(Verse 2 here)" } }
        : { "psa:23": { "overview": "(Paste your licensed commentary overview here)", "notes": { "1": "(Verse 1 note)" } } };
      var blob = new Blob([JSON.stringify(sample, null, 2)], { type: 'application/json' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = target + '-import-template.json';
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 250);
    });
    $('saveApiSettingsBtn').addEventListener('click', function () {
      state.apiSettings = {
        apiBibleKey: $('apiBibleKeyInput').value.trim(),
        apiBibleId: $('apiBibleIdInput').value.trim(),
        aiEndpoint: $('aiEndpointInput').value.trim(),
        aiModel: $('aiModelInput').value.trim() || 'gpt-4o-mini',
        aiKey: $('aiKeyInput').value.trim()
      };
      saveState();
      renderSourcesSettings();
      toast('Settings saved locally in browser.');
    });
    $('clearApiSettingsBtn').addEventListener('click', function () {
      state.apiSettings = { apiBibleKey: '', apiBibleId: '', aiEndpoint: '', aiModel: 'gpt-4o-mini', aiKey: '' };
      saveState();
      renderSourcesSettings();
      toast('API keys cleared.');
    });
  }

  /* ==================== BOOTSTRAP ==================== */
  applyThemeAndFont();
  initEvents();
  renderBookList();
  renderReader();
  renderCommentary();
  renderSourcesSettings();
  updateLibraryBadge();

  // Pre-seed a welcoming initial sermon draft so the Sermon Maker looks rich immediately
  $('sermonQueryInput').value = 'grace';
  currentSermon = window.SERMON_ENGINE.generateSermon({
    query: 'grace',
    style: 'Expository',
    length: 'standard',
    audience: 'General Congregation',
    tone: 'Warm & Pastoral',
    userImports: state.userImports,
    preferNiv: (state.translation === 'NIV' || state.translation === 'PARALLEL')
  });
  originalEnglishSermon = JSON.parse(JSON.stringify(currentSermon));
  renderSermonManuscript(currentSermon);

  // Handle PWA Home Screen shortcut hash (#sermon, #concordance, #library, #sources)
  var initHash = (location.hash || '').replace('#', '').toLowerCase();
  if (['study', 'concordance', 'sermon', 'library', 'sources'].indexOf(initHash) !== -1) {
    switchTab(initHash);
  }

  // Register Service Worker safely only on HTTPS / localhost (never throws on desktop file://)
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('sw.js').catch(function () { /* ignore in restricted webviews */ });
  }

  // Hide install instructions banner if already running standalone as an installed app
  if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true) {
    var ic = $('installMobileCard');
    if (ic) ic.classList.add('hidden');
  }

  // Hydrate large imported Bibles/commentaries asynchronously from IndexedDB
  hydrateImportsFromIDB().then(function () {
    idbHydrated = true;
    renderBookList();
    renderReader();
    renderCommentary();
    renderSourcesSettings();
    updateTeluguFixesStatus();
  });
})();
