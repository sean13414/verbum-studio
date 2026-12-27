/* Homiletic Sermon Drafting Engine + Optional BYOK AI Enhancement
 * Drafts genuine, Scripture-driven, preachable sermons for:
 *  1. Direct Bible references (e.g., "Genesis 12", "Psalm 23", "John 3:16", "Rom 8:28")
 *     -> Expository verse-by-verse movements anchored in real verses, book context,
 *        all 4 commentaries, cross-references, and Strong's word study.
 *  2. Curated major biblical topics (grace, love, fear, faith, peace, forgiveness, hope, etc.)
 *  3. ANY custom word or phrase -> Full-Bible concordance search (all 31,102 verses when
 *     Full KJV or NIV is loaded!), organized into OT -> Gospel/NT -> Practice movements
 *     with real commentary insights & cross-references (zero generic boilerplate!).
 */
(function (global) {
  'use strict';

  var STOP_WORDS = {
    a: 1, an: 1, and: 1, are: 1, as: 1, at: 1, be: 1, by: 1, for: 1, from: 1,
    has: 1, have: 1, how: 1, i: 1, in: 1, into: 1, is: 1, it: 1, my: 1, of: 1,
    on: 1, or: 1, our: 1, over: 1, sermon: 1, about: 1, the: 1, their: 1,
    this: 1, that: 1, to: 1, us: 1, we: 1, what: 1, when: 1, who: 1, why: 1, with: 1, your: 1
  };

  function getBookMeta(bookId) {
    return (global.BIBLE_META || []).find(function (b) { return b.id === bookId; }) || null;
  }

  function parseRefKey(refKey) {
    if (!refKey) return null;
    var parts = String(refKey).split(':');
    if (parts.length < 2) return null;
    return {
      chapterKey: parts[0] + ':' + parts[1],
      bookId: parts[0],
      chapter: Number(parts[1]),
      verse: parts[2] ? Number(parts[2]) : null
    };
  }

  function formatRefLabel(refKey) {
    var p = parseRefKey(refKey);
    if (!p) return refKey || '';
    var meta = getBookMeta(p.bookId);
    var name = meta ? meta.name : p.bookId.toUpperCase();
    return name + ' ' + p.chapter + (p.verse ? ':' + p.verse : '');
  }

  /* Detect user queries like "Genesis 12", "1 Cor 13:4", "Ps 23", "John 3:16-18" */
  function parseBibleQuery(query) {
    var q = String(query || '').trim();
    var m = q.match(/^([1-3]?\s*[A-Za-z][A-Za-z\s\.]+?)\s+(\d{1,3})(?::(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?)?$/);
    if (!m) return null;
    var rawBook = m[1].toLowerCase().replace(/\./g, '').replace(/\s+/g, ' ').trim();
    var ch = Number(m[2]);
    var vStart = m[3] ? Number(m[3]) : null;
    var vEnd = m[4] ? Number(m[4]) : vStart;

    var alias = {
      ps: 'psa', psalm: 'psa', psalms: 'psa', gen: 'gen', ex: 'exo', exod: 'exo',
      deut: 'deu', josh: 'jos', judg: 'jdg', '1sam': '1sa', '2sam': '2sa',
      '1kgs': '1ki', '2kgs': '2ki', '1chr': '1ch', '2chr': '2ch', prov: 'pro',
      eccl: 'ecc', song: 'sng', isa: 'isa', jer: 'jer', lam: 'lam', ezek: 'ezk',
      dan: 'dan', hos: 'hos', mic: 'mic', hab: 'hab', zech: 'zec', mal: 'mal',
      matt: 'mat', mt: 'mat', mk: 'mrk', lk: 'luk', jn: 'jhn', rom: 'rom',
      '1cor': '1co', '2cor': '2co', gal: 'gal', eph: 'eph', phil: 'php', php: 'php',
      col: 'col', '1thess': '1th', '2thess': '2th', '1tim': '1ti', '2tim': '2ti',
      phlm: 'phm', heb: 'heb', jas: 'jas', jam: 'jas', '1pet': '1pe', '2pet': '2pe',
      '1jn': '1jn', '2jn': '2jn', '3jn': '3jn', rev: 'rev'
    };

    var compact = rawBook.replace(/\s+/g, '');
    var bookId = alias[rawBook] || alias[compact] || null;
    if (!bookId) {
      var found = (global.BIBLE_META || []).find(function (b) {
        return b.name.toLowerCase() === rawBook ||
               b.abbr.toLowerCase().replace(/\s+/g, '') === compact ||
               b.name.toLowerCase().replace(/\s+/g, '') === compact ||
               (rawBook.length >= 4 && b.name.toLowerCase().indexOf(rawBook) === 0);
      });
      if (found) bookId = found.id;
    }
    if (!bookId) return null;
    var meta = getBookMeta(bookId);
    if (!meta || ch < 1 || ch > meta.chapters) return null;
    return { bookId: bookId, meta: meta, chapter: ch, chapterKey: bookId + ':' + ch, vStart: vStart, vEnd: vEnd };
  }

  function getChapterVersesMap(chapterKey, userImports, preferNiv) {
    if (preferNiv && userImports && userImports.niv && userImports.niv[chapterKey] && Object.keys(userImports.niv[chapterKey]).length) {
      return { verses: userImports.niv[chapterKey], translation: 'NIV (Personal Import)' };
    }
    if (userImports && userImports.full_kjv && userImports.full_kjv[chapterKey] && Object.keys(userImports.full_kjv[chapterKey]).length) {
      return { verses: userImports.full_kjv[chapterKey], translation: 'KJV (Public Domain)' };
    }
    var ch = (global.SCRIPTURE_CORPUS || {})[chapterKey];
    if (ch && ch.verses) {
      return { verses: ch.verses, translation: 'KJV (Public Domain)' };
    }
    if (userImports && userImports.niv && userImports.niv[chapterKey] && Object.keys(userImports.niv[chapterKey]).length) {
      return { verses: userImports.niv[chapterKey], translation: 'NIV (Personal Import)' };
    }
    return { verses: {}, translation: 'KJV (Public Domain)' };
  }

  function getVerseText(refKey, userImports, preferNiv) {
    var p = parseRefKey(refKey);
    if (!p) return '';
    if (preferNiv && userImports && userImports.niv && userImports.niv[p.chapterKey] && p.verse && userImports.niv[p.chapterKey][p.verse]) {
      return userImports.niv[p.chapterKey][p.verse];
    }
    if (userImports && userImports.full_kjv && userImports.full_kjv[p.chapterKey] && p.verse && userImports.full_kjv[p.chapterKey][p.verse]) {
      return userImports.full_kjv[p.chapterKey][p.verse];
    }
    var ch = (global.SCRIPTURE_CORPUS || {})[p.chapterKey];
    if (ch && ch.verses) {
      if (p.verse && ch.verses[p.verse]) return ch.verses[p.verse];
      var keys = Object.keys(ch.verses).sort(function (a, b) { return Number(a) - Number(b); });
      return keys.length ? ch.verses[keys[0]] : '';
    }
    if (userImports && userImports.niv && userImports.niv[p.chapterKey] && p.verse && userImports.niv[p.chapterKey][p.verse]) {
      return userImports.niv[p.chapterKey][p.verse];
    }
    return '';
  }

  function getVerseRangeText(chapterKey, vStart, vEnd, userImports, preferNiv) {
    var mapInfo = getChapterVersesMap(chapterKey, userImports, preferNiv);
    var verses = mapInfo.verses || {};
    var nums = Object.keys(verses).map(Number).sort(function (a, b) { return a - b; });
    if (!nums.length) return { text: '', translation: mapInfo.translation, verseNums: [] };
    var picked = nums;
    if (vStart) {
      picked = nums.filter(function (n) { return n >= vStart && n <= (vEnd || vStart); });
      if (!picked.length) picked = nums.slice(0, 4);
    } else if (nums.length > 6) {
      picked = nums.slice(0, 5);
    }
    var txt = picked.map(function (n) {
      return picked.length > 1 ? '[' + n + '] ' + verses[n] : verses[n];
    }).join(' ');
    return { text: txt, translation: mapInfo.translation, verseNums: picked };
  }

  function titleCase(str) {
    var minor = { a: 1, an: 1, and: 1, as: 1, at: 1, but: 1, by: 1, for: 1, in: 1, of: 1, on: 1, or: 1, the: 1, to: 1, with: 1 };
    return String(str || '').trim().split(/\s+/).map(function (w, idx) {
      var lw = w.toLowerCase();
      if (idx > 0 && minor[lw]) return lw;
      return lw.charAt(0).toUpperCase() + lw.slice(1);
    }).join(' ');
  }

  function findBestTopic(query) {
    var q = query.toLowerCase().trim();
    var topics = global.SERMON_TOPICS || {};
    var bestKey = null;
    var bestScore = 0;

    Object.keys(topics).forEach(function (key) {
      var t = topics[key];
      var score = 0;
      if (key === q) score += 14;
      if (t.label.toLowerCase().indexOf(q) !== -1 && q.length >= 3) score += 7;
      (t.keywords || []).forEach(function (kw) {
        if (q === kw) score += 12;
        else if (q.indexOf(kw) !== -1) score += 6 + Math.min(kw.length, 6) * 0.2;
        else if (kw.indexOf(q) !== -1 && q.length >= 3) score += 3;
      });
      q.split(/\s+/).forEach(function (token) {
        if (token.length < 3 || STOP_WORDS[token]) return;
        (t.keywords || []).forEach(function (kw) {
          if (kw === token) score += 4;
          else if (kw.indexOf(token) !== -1) score += 2;
        });
      });
      if (score > bestScore) {
        bestScore = score;
        bestKey = key;
      }
    });
    return { key: bestKey, topic: bestKey ? topics[bestKey] : null, score: bestScore };
  }

  function findMatchingLexicon(query, chapterText, fallbackStrong) {
    var q = String(query || '').toLowerCase().trim();
    var list = global.CONCORDANCE_LEXICON || [];
    var best = null;
    var bestScore = 0;
    list.forEach(function (entry) {
      var score = 0;
      if (entry.english.toLowerCase().indexOf(q) !== -1 && q.length >= 3) score += 9;
      if (entry.term.toLowerCase().indexOf(q) !== -1 && q.length >= 3) score += 9;
      if (entry.strongs.toLowerCase() === q) score += 14;
      (entry.keywords || []).forEach(function (kw) {
        if (q.indexOf(kw) !== -1) score += 5;
        else if (q.length >= 3 && kw.indexOf(q) !== -1) score += 3;
        if (chapterText && chapterText.indexOf(kw) !== -1) score += 1.5;
      });
      if (score > bestScore) {
        bestScore = score;
        best = entry;
      }
    });
    if (best && bestScore >= 3) return best;
    if (fallbackStrong) {
      return list.find(function (e) { return e.strongs === fallbackStrong; }) || null;
    }
    return null;
  }

  /* Search ALL available verses (full_kjv 31,102 verses -> niv -> bundled corpus) */
  function searchCorpusVerses(query, limit, userImports, preferNiv) {
    var q = String(query || '').toLowerCase().trim();
    var tokens = q.split(/\s+/).filter(function (t) { return t.length >= 3 && !STOP_WORDS[t]; });
    if (!tokens.length && q.length >= 2) tokens = [q];
    var tokenRegexes = tokens.map(function (tk) {
      return new RegExp('\\b' + tk.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    });

    // Combine sources without duplicating chapters
    var sources = {};
    var bundled = global.SCRIPTURE_CORPUS || {};
    Object.keys(bundled).forEach(function (ck) { sources[ck] = bundled[ck].verses; });
    if (userImports && userImports.full_kjv) {
      Object.keys(userImports.full_kjv).forEach(function (ck) {
        if (userImports.full_kjv[ck] && Object.keys(userImports.full_kjv[ck]).length) sources[ck] = userImports.full_kjv[ck];
      });
    }
    if (preferNiv && userImports && userImports.niv) {
      Object.keys(userImports.niv).forEach(function (ck) {
        if (userImports.niv[ck] && Object.keys(userImports.niv[ck]).length) sources[ck] = userImports.niv[ck];
      });
    }

    var hits = [];
    Object.keys(sources).forEach(function (chKey) {
      var verses = sources[chKey];
      var parts = chKey.split(':');
      var meta = getBookMeta(parts[0]);
      if (!meta) return;
      var hasComm = !!(global.COMMENTARIES && global.COMMENTARIES[chKey]);

      Object.keys(verses).forEach(function (vNum) {
        var txt = String(verses[vNum] || '');
        if (txt.length < 18) return;
        var low = txt.toLowerCase();
        var score = 0;
        if (q.length >= 3 && low.indexOf(q) !== -1) score += 16;
        var matchedTokens = 0;
        for (var i = 0; i < tokenRegexes.length; i++) {
          if (tokenRegexes[i].test(low)) { matchedTokens++; score += 5; }
        }
        if (matchedTokens > 1) score += matchedTokens * 4;
        if (score > 0) {
          if (hasComm) score += 2.5; // mildly prefer rich commentary-backed passages
          if (txt.length >= 50 && txt.length <= 260) score += 1.5; // crisp preachable length
          hits.push({
            refKey: chKey + ':' + vNum,
            chapterKey: chKey,
            bookId: parts[0],
            testament: meta.testament,
            category: meta.category,
            refLabel: meta.name + ' ' + parts[1] + ':' + vNum,
            text: txt,
            score: score
          });
        }
      });
    });

    hits.sort(function (a, b) { return b.score - a.score; });

    // Pick diverse books so points span OT -> Gospel/NT -> Epistles when possible
    var picked = [];
    var usedChapters = {};
    for (var h = 0; h < hits.length && picked.length < (limit || 10); h++) {
      if (!usedChapters[hits[h].chapterKey]) {
        usedChapters[hits[h].chapterKey] = true;
        picked.push(hits[h]);
      }
    }
    if (picked.length < (limit || 10)) {
      for (var j = 0; j < hits.length && picked.length < (limit || 10); j++) {
        if (!picked.some(function (x) { return x.refKey === hits[j].refKey; })) {
          picked.push(hits[j]);
        }
      }
    }
    return picked;
  }

  function collectCommentaries(chapterKey, userImports) {
    var base = (global.COMMENTARIES || {})[chapterKey] || {};
    var meta = global.COMMENTARY_META || {};
    var out = [];
    ['jfb', 'matthewHenry', 'macarthur', 'expositors'].forEach(function (id) {
      var imported = userImports && userImports[id] && userImports[id][chapterKey];
      if (imported) {
        out.push({
          id: id,
          name: meta[id].name,
          badge: 'Your Imported Licensed Text',
          text: typeof imported === 'string' ? imported : (imported.overview || JSON.stringify(imported))
        });
      } else if (base[id]) {
        var noteSnippet = base[id].overview;
        var noteKeys = Object.keys(base[id].notes || {});
        if (noteKeys.length) {
          noteSnippet += ' (' + noteKeys[0] + ': ' + base[id].notes[noteKeys[0]] + ')';
        }
        out.push({
          id: id,
          name: meta[id].name,
          badge: meta[id].licenseType === 'public-domain' ? 'Public Domain Summary' : 'Original Synthesis (Not Licensed Quote)',
          text: noteSnippet
        });
      }
    });
    return out;
  }

  function firstSentence(text) {
    var s = String(text || '').trim();
    if (!s) return '';
    // Avoid splitting on biblical abbreviations like "v.", "vv.", "ch.", "cf.", "e.g."
    var m = s.match(/^(.{25,}?[.!?])(?:\s+|$)/);
    if (!m) return s;
    var candidate = m[1];
    if (/(?:\b(?:v|vv|ch|chs|cf|e\.g|i\.e|st|dr|mr|gen|exo|psa|rom|cor|eph|php|col|heb|jas|rev)\.)\s*$/i.test(candidate)) {
      var rest = s.slice(candidate.length).trim();
      var m2 = rest.match(/^(.+?[.!?])(?:\s+|$)/);
      return m2 ? (candidate + ' ' + m2[1]) : s;
    }
    return candidate;
  }

  /* Extract a distinct real commentary sentence for a specific chapter/point */
  function commentarySnippetForPoint(chapterKey, verseNum, usedNotes) {
    var ch = (global.COMMENTARIES || {})[chapterKey];
    if (!ch) return '';
    var sources = [ch.jfb, ch.matthewHenry, ch.macarthur, ch.expositors].filter(Boolean);
    if (!sources.length) return '';
    usedNotes = usedNotes || {};
    // 1. Prefer an unused exact/range verse note
    for (var s = 0; s < sources.length; s++) {
      var notes = sources[s].notes || {};
      var keys = Object.keys(notes);
      for (var k = 0; k < keys.length; k++) {
        var range = keys[k];
        var val = notes[range];
        if (usedNotes[val]) continue;
        if (verseNum && (range === String(verseNum) || range.indexOf(String(verseNum)) !== -1)) {
          usedNotes[val] = true;
          return val;
        }
      }
    }
    // 2. Otherwise pick the first unused note or overview across the 4 commentaries
    for (var s2 = 0; s2 < sources.length; s2++) {
      var n2 = sources[s2].notes || {};
      var ks2 = Object.keys(n2);
      for (var k2 = 0; k2 < ks2.length; k2++) {
        if (!usedNotes[n2[ks2[k2]]]) {
          usedNotes[n2[ks2[k2]]] = true;
          return n2[ks2[k2]];
        }
      }
      if (sources[s2].overview && !usedNotes[sources[s2].overview]) {
        usedNotes[sources[s2].overview] = true;
        return sources[s2].overview;
      }
    }
    return '';
  }

  function gatherCrossRefs(refKey, limit) {
    if (!global.getCrossReferences) return [];
    return global.getCrossReferences(refKey).slice(0, limit || 6).map(function (x) { return formatRefLabel(x.refKey); });
  }

  /* ==================== MODE 1: PASSAGE-BASED EXPOSITORY SERMON ==================== */
  function buildPassageSermon(parsed, options) {
    var meta = parsed.meta;
    var chKey = parsed.chapterKey;
    var userImports = options.userImports || {};
    var preferNiv = !!options.preferNiv;
    var style = options.style || 'Expository';
    var lengthKey = options.length || 'standard';
    var audience = options.audience || 'General Congregation';
    var tone = options.tone || 'Warm & Pastoral';

    var mapInfo = getChapterVersesMap(chKey, userImports, preferNiv);
    var vNums = Object.keys(mapInfo.verses).map(Number).sort(function (a, b) { return a - b; });
    var reading = getVerseRangeText(chKey, parsed.vStart, parsed.vEnd, userImports, preferNiv);
    var primaryRefKey = chKey + ':' + (parsed.vStart || vNums[0] || 1);
    var primaryRefLabel = meta.name + ' ' + parsed.chapter + (parsed.vStart ? ':' + parsed.vStart + (parsed.vEnd && parsed.vEnd !== parsed.vStart ? '-' + parsed.vEnd : '') : '');
    var chTitle = ((global.SCRIPTURE_CORPUS || {})[chKey] || {}).title || meta.theme;
    var comm = (global.COMMENTARIES || {})[chKey] || {};
    var fullChapterText = Object.values(mapInfo.verses).join(' ').toLowerCase();
    var lexicon = findMatchingLexicon(chTitle, fullChapterText, null);

    // Split verses into 2–4 genuine exegetical movements
    var targetPts = lengthKey === 'devotional' ? 2 : (lengthKey === 'deep' ? 4 : 3);
    var slicePool = parsed.vStart ? reading.verseNums : vNums;
    var chunkSize = Math.max(1, Math.ceil(slicePool.length / targetPts));
    var movements = [];
    var movementTitles = [
      'Setting the Scene: The Call & Context',
      'The Heart of the Passage: God’s Truth Revealed',
      'Responding in Faith: What This Demands Today',
      'Echoes Across Scripture: Christ-Centered Fulfillment'
    ];
    var usedNotes = {};
    for (var i = 0; i < targetPts && i * chunkSize < slicePool.length; i++) {
      var group = slicePool.slice(i * chunkSize, (i + 1) * chunkSize);
      var firstV = group[0];
      var lastV = group[group.length - 1];
      var rangeLabel = meta.name + ' ' + parsed.chapter + ':' + firstV + (lastV !== firstV ? '-' + lastV : '');
      var quote = group.slice(0, 2).map(function (n) { return mapInfo.verses[n]; }).join(' ');
      var cNote = commentarySnippetForPoint(chKey, firstV, usedNotes);
      var xrefs = global.getCrossReferences ? global.getCrossReferences(chKey + ':' + firstV).slice(0, 2).map(function (x) { return formatRefLabel(x.refKey); }) : [];

      var expo = (cNote ? cNote + ' ' : '') +
        'Notice the progression inside ' + rangeLabel + ' within the broader message of ' + meta.name + ' (“' + meta.theme + '”). ' +
        (xrefs.length ? 'Compare this alongside ' + xrefs.join(' and ') + ' to see how Scripture reinforces this truth across the canon.' : '');

      var app = i === 0
        ? 'Pause and read ' + rangeLabel + ' aloud slowly. Ask: what does God reveal here about His character before asking anything of me?'
        : i === 1
          ? 'Identify the central promise or command in ' + rangeLabel + ' and place one current worry or decision directly under its authority.'
          : 'Turn ' + rangeLabel + ' into one concrete habit of obedience, mercy, or prayer with someone in your life this week.';

      movements.push({
        title: (i === 0 && comm.jfb) ? 'The Text Unfolds (' + meta.name + ' ' + parsed.chapter + ':' + firstV + (lastV !== firstV ? '-' + lastV : '') + ')' : (movementTitles[i] || ('Movement ' + (i + 1))),
        refKey: chKey + ':' + firstV,
        refLabel: rangeLabel,
        verseText: quote.slice(0, 320),
        exposition: expo.trim(),
        application: app
      });
    }

    if (!movements.length) {
      movements.push({
        title: 'Opening the Passage in Context',
        refKey: chKey + ':1',
        refLabel: primaryRefLabel,
        verseText: '',
        exposition: meta.name + ' (' + meta.author + ', ' + meta.date + ') unfolds the theme: “' + meta.theme + '.” Tap Full Chapter in Bible Study (or Download Full KJV in Sources & Import) so every verse of ' + primaryRefLabel + ' pulls straight into this sermon.',
        application: 'Read the full chapter carefully and highlight the repeated words and turning points.'
      });
    }

    var bigIdea = (comm.matthewHenry && comm.matthewHenry.overview)
      ? firstSentence(comm.matthewHenry.overview)
      : ('In ' + primaryRefLabel + ', ' + meta.name + ' reveals how God’s faithfulness (“' + meta.theme + '”) calls His people to wholehearted trust and obedient response.');

    var intro = 'In ' + meta.name + ' (' + meta.category + ', ' + meta.author + ', ' + meta.date + '), the overarching message centers on "' + meta.theme + '." ' +
      ((comm.expositors && comm.expositors.overview) ? comm.expositors.overview + ' ' : '') +
      'As we open ' + primaryRefLabel + ' together for this ' + style.toLowerCase() + ' study with ' + audience.toLowerCase() + ', one truth steadies our hearts: ' + bigIdea;

    var supportRefs = gatherCrossRefs(primaryRefKey, 6);
    if (!supportRefs.length) supportRefs = ['Romans 8:28', 'Psalm 23:1', 'Proverbs 3:5', 'John 14:27'];

    return {
      primaryRefKey: primaryRefKey,
      primaryRefLabel: primaryRefLabel,
      translation: reading.translation,
      scriptureText: reading.text,
      title: chTitle !== meta.theme ? (chTitle + ' — ' + primaryRefLabel) : ('Walking Through ' + primaryRefLabel + ': ' + meta.name),
      subtitle: (/^[aeiou]/i.test(style) ? 'An ' : 'A ') + style + ' Exposition of ' + primaryRefLabel + '  •  ' + meta.category,
      series: meta.name + ' Study Series',
      bigIdea: bigIdea,
      introduction: intro,
      lexicon: lexicon,
      commentaries: collectCommentaries(chKey, userImports),
      points: movements,
      illustration: 'Think of reading ' + primaryRefLabel + ' like stepping inside a cathedral through a bright stained-glass window: zoom out to see the whole architecture of ' + meta.name + ' (“' + meta.theme + '”), then zoom in to let the light of each verse fall directly on today’s path.',
      conclusion: bigIdea + ' Whether you came into this ' + audience.toLowerCase() + ' gathering carrying joy or fatigue, ' + primaryRefLabel + ' leaves us not with vague sentiment, but with God’s solid Word to trust and live out this week.',
      actionSteps: [
        'Re-read all of ' + primaryRefLabel + ' twice this week, marking repeated words or promises.',
        'Pray one sentence back to God based directly on ' + (movements[0] ? movements[0].refLabel : primaryRefLabel) + '.',
        'Share one truth from ' + primaryRefLabel + ' with a friend, family member, or small group.'
      ],
      questions: [
        'How does knowing the historical setting of ' + meta.name + ' (' + meta.date + ') sharpen what jumps out in ' + primaryRefLabel + '?',
        'Which verse in ' + primaryRefLabel + ' challenges your assumptions or brings the deepest comfort right now?',
        'Where do you see God’s faithfulness connecting ' + primaryRefLabel + ' to the person and work of Jesus Christ?'
      ],
      prayer: 'Father, thank You for preserving ' + primaryRefLabel + ' for our instruction and hope. Open our eyes to behold the truth of Your Word clearly, soften our hearts where we resist You, and empower us by Your Spirit to walk faithfully in the light of Christ. In Jesus’ name we pray. Amen.',
      supportRefs: supportRefs
    };
  }

  /* ==================== MAIN ENTRY: WORD, PHRASE, TOPIC, OR PASSAGE ==================== */
  function generateSermon(options) {
    var query = (options.query || '').trim() || 'Grace';
    var style = options.style || 'Expository';
    var lengthKey = options.length || 'standard';
    var audience = options.audience || 'General Congregation';
    var tone = options.tone || 'Warm & Pastoral';
    var preacher = options.preacher || '';
    var series = options.series || '';
    var incWordStudy = options.includeWordStudy !== false;
    var incCommentaries = options.includeCommentaries !== false;
    var incIllustrations = options.includeIllustrations !== false;
    var incQuestions = options.includeQuestions !== false;
    var incPrayer = options.includePrayer !== false;
    var userImports = options.userImports || {};
    var preferNiv = !!options.preferNiv;

    var lengthMap = { devotional: '5-10 min', standard: '25-30 min', deep: '40-45 min' };
    var today = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

    // --- PATH A: Direct Bible Passage Reference ("Genesis 12", "Psalm 23", "John 3:16") ---
    var parsedRef = parseBibleQuery(query);
    if (parsedRef) {
      var ps = buildPassageSermon(parsedRef, options);
      return {
        id: 'sermon-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
        createdAt: new Date().toISOString(),
        query: query,
        title: ps.title,
        subtitle: ps.subtitle,
        style: style,
        length: lengthKey,
        lengthLabel: lengthMap[lengthKey] || '25-30 min',
        audience: audience,
        tone: tone,
        preacher: preacher || 'Pastor / Study Leader',
        series: series || ps.series,
        date: today,
        primaryRefKey: ps.primaryRefKey,
        primaryRefLabel: ps.primaryRefLabel,
        translation: ps.translation,
        scriptureText: ps.scriptureText,
        bigIdea: ps.bigIdea,
        introduction: ps.introduction,
        wordStudy: incWordStudy ? ps.lexicon : null,
        commentaries: incCommentaries ? ps.commentaries : [],
        points: ps.points,
        illustration: incIllustrations ? ps.illustration : '',
        conclusion: ps.conclusion,
        actionSteps: ps.actionSteps,
        questions: incQuestions ? ps.questions : [],
        prayer: incPrayer ? ps.prayer : '',
        supportRefs: ps.supportRefs,
        customNotes: ''
      };
    }

    // --- PATH B: Curated Major Biblical Topic ---
    var topicMatch = findBestTopic(query);
    var topic = topicMatch.score >= 5 ? topicMatch.topic : null;
    var corpusHits = searchCorpusVerses(query, 10, userImports, preferNiv);

    if (topic) {
      var parsedPrimary = parseRefKey(topic.primaryRef);
      var primaryRefLabel = formatRefLabel(topic.primaryRef);
      var readingT = getVerseRangeText(parsedPrimary.chapterKey, parsedPrimary.verse, parsedPrimary.verse, userImports, preferNiv);
      var lexiconT = findMatchingLexicon(query, readingT.text, topic.lexicon);

      var tPoints = topic.points.map(function (p) {
        var pk = parseRefKey(p.ref);
        var extraComm = commentarySnippetForPoint(pk.chapterKey, pk.verse);
        return {
          title: p.title,
          refKey: p.ref,
          refLabel: formatRefLabel(p.ref),
          verseText: getVerseText(p.ref, userImports, preferNiv),
          exposition: p.insight + (extraComm && lengthKey !== 'devotional' ? ' (' + firstSentence(extraComm) + ')' : ''),
          application: p.application
        };
      });
      if (lengthKey === 'devotional') tPoints = tPoints.slice(0, 2);
      if (lengthKey === 'deep' && topic.supportRefs && topic.supportRefs[0]) {
        var extraR = topic.supportRefs.find(function (r) { return !tPoints.some(function (pt) { return pt.refKey === r; }); });
        if (extraR) {
          var erp = parseRefKey(extraR);
          tPoints.push({
            title: 'Wider Biblical Witness & Application',
            refKey: extraR,
            refLabel: formatRefLabel(extraR),
            verseText: getVerseText(extraR, userImports, preferNiv),
            exposition: commentarySnippetForPoint(erp.chapterKey, erp.verse) || ('Seen across the full arc of Scripture, ' + formatRefLabel(extraR) + ' reinforces how God’s promises culminate in Christ.'),
            application: 'Share this perspective with someone navigating questions about ' + query.toLowerCase() + ' this week.'
          });
        }
      }

      var styleTitles = {
        Expository: 'Unpacking ' + topic.label + ' — ' + primaryRefLabel,
        Topical: titleCase(query) + ': ' + topic.label,
        Textual: 'Anchored in ' + primaryRefLabel + ': ' + titleCase(query),
        Devotional: 'Meditations on ' + titleCase(query) + ' (' + primaryRefLabel + ')',
        'Small Group': 'Living Out ' + titleCase(query) + ' Together',
        Youth: 'Real Faith & ' + titleCase(query) + ' (' + primaryRefLabel + ')'
      };

      var introLead = tone === 'Scholarly & Expository'
        ? 'Opening ' + primaryRefLabel + ' in its historical context clarifies what Scripture truly teaches about ' + topic.label.toLowerCase() + '. '
        : tone === 'Evangelistic & Urgent'
          ? 'The gospel speaks with unmistakable clarity on ' + topic.label.toLowerCase() + ', inviting every hearer to respond personally to Jesus Christ. '
          : 'Scripture never treats ' + topic.label.toLowerCase() + ' as an abstract theory — in ' + primaryRefLabel + ', God speaks directly into the hopes, struggles, and decisions we face today. ';

      return {
        id: 'sermon-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
        createdAt: new Date().toISOString(),
        query: query,
        title: styleTitles[style] || topic.label,
        subtitle: (/^[aeiou]/i.test(style) ? 'An ' : 'A ') + style + ' Study on "' + titleCase(query) + '"  •  ' + primaryRefLabel,
        style: style,
        length: lengthKey,
        lengthLabel: lengthMap[lengthKey] || '25-30 min',
        audience: audience,
        tone: tone,
        preacher: preacher || 'Pastor / Study Leader',
        series: series || topic.label,
        date: today,
        primaryRefKey: topic.primaryRef,
        primaryRefLabel: primaryRefLabel,
        translation: readingT.translation,
        scriptureText: readingT.text,
        bigIdea: topic.bigIdea,
        introduction: introLead + topic.bigIdea,
        wordStudy: incWordStudy ? lexiconT : null,
        commentaries: incCommentaries ? collectCommentaries(parsedPrimary.chapterKey, userImports) : [],
        points: tPoints,
        illustration: incIllustrations ? topic.illustration : '',
        conclusion: topic.bigIdea + ' Choose one concrete response from our ' + audience.toLowerCase() + ' study below to practice over the next seven days.',
        actionSteps: [
          'Re-read ' + primaryRefLabel + ' twice this week and underline one promise or command.',
          'Pray honestly about how ' + topic.label.toLowerCase() + ' reshapes one decision in front of you.',
          'Encourage one friend or family member with a verse from this message.'
        ],
        questions: incQuestions ? topic.questions.slice() : [],
        prayer: incPrayer ? 'Heavenly Father, thank You for speaking through ' + primaryRefLabel + '. Deepen our understanding of ' + topic.label.toLowerCase() + ', strengthen our hearts by Your Spirit, and shape us into faithful witnesses of Jesus Christ. Amen.' : '',
        supportRefs: topic.supportRefs.map(formatRefLabel),
        customNotes: ''
      };
    }

    // --- PATH C: Custom Word / Phrase — True Multi-Book Concordance Synthesis (NO Generic Filler!) ---
    if (corpusHits.length > 0) {
      var otHit = corpusHits.find(function (h) { return h.testament === 'OT'; });
      var ntGospelHit = corpusHits.find(function (h) { return h.category === 'Gospels'; });
      var epistleHit = corpusHits.find(function (h) { return h.testament === 'NT' && h.category !== 'Gospels'; });
      var chosen = [corpusHits[0]];
      [otHit, ntGospelHit, epistleHit].forEach(function (h) {
        if (h && !chosen.some(function (c) { return c.chapterKey === h.chapterKey; })) chosen.push(h);
      });
      for (var fi = 1; fi < corpusHits.length && chosen.length < (lengthKey === 'deep' ? 4 : 3); fi++) {
        if (!chosen.some(function (c) { return c.chapterKey === corpusHits[fi].chapterKey; })) chosen.push(corpusHits[fi]);
      }
      if (lengthKey === 'devotional') chosen = chosen.slice(0, 2);

      var anchor = chosen[0];
      var anchorParsed = parseRefKey(anchor.refKey);
      var anchorMeta = getBookMeta(anchorParsed.bookId);
      var lexC = findMatchingLexicon(query, chosen.map(function (c) { return c.text; }).join(' ').toLowerCase(), null);
      var cPoints = chosen.map(function (hit, idx) {
        var bMeta = getBookMeta(hit.bookId);
        var cInsight = commentarySnippetForPoint(hit.chapterKey, Number(hit.refKey.split(':')[2]));
        var roleLabel = hit.testament === 'OT'
          ? 'Old Testament Foundation'
          : (hit.category === 'Gospels' ? 'The Voice of Christ' : 'Walking It Out in Daily Life');
        return {
          title: roleLabel + ' (' + hit.refLabel + ')',
          refKey: hit.refKey,
          refLabel: hit.refLabel,
          verseText: hit.text,
          exposition: (cInsight ? cInsight + ' ' : '') +
            'From ' + bMeta.name + ' (“' + bMeta.theme + '”), this passage directly illuminates "' + query + '" — grounding our response in God’s revealed Word rather than mere opinion.',
          application: idx === 0
            ? 'Read ' + hit.refLabel + ' alongside its surrounding paragraph to see how God defines "' + query + '."'
            : 'Bring ' + hit.refLabel + ' into one real conversation, choice, or prayer moment this week.'
        };
      });

      var supportList = corpusHits.slice(chosen.length, chosen.length + 5).map(function (h) { return h.refLabel; });
      if (supportList.length < 3) supportList = gatherCrossRefs(anchor.refKey, 5);

      return {
        id: 'sermon-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
        createdAt: new Date().toISOString(),
        query: query,
        title: titleCase(query) + ': What Scripture Says Across the Bible',
        subtitle: (/^[aeiou]/i.test(style) ? 'An ' : 'A ') + style + ' Concordance Study  •  ' + anchor.refLabel + ' (+ ' + (cPoints.length - 1) + ' passages)',
        style: style,
        length: lengthKey,
        lengthLabel: lengthMap[lengthKey] || '25-30 min',
        audience: audience,
        tone: tone,
        preacher: preacher || 'Pastor / Study Leader',
        series: series || ('Biblical Word Study: ' + titleCase(query)),
        date: today,
        primaryRefKey: anchor.refKey,
        primaryRefLabel: anchor.refLabel,
        translation: (preferNiv && userImports && userImports.niv && userImports.niv[anchorParsed.chapterKey]) ? 'NIV (Personal Import)' : 'KJV (Public Domain)',
        scriptureText: anchor.text,
        bigIdea: 'Tracing "' + query + '" from ' + chosen.map(function (c) { return c.refLabel; }).join(' to ') + ' reveals how God’s Word addresses our real lives with truth, grace, and clear direction.',
        introduction: 'Our search across Scripture located ' + corpusHits.length + '+ relevant passage(s) directly addressing "' + query + '," anchored by ' + anchor.refLabel + ' in ' + anchorMeta.name + '. Rather than relying on human guesswork, let us trace how the Bible itself builds a complete, Christ-centered picture across ' + cPoints.length + ' key texts.',
        wordStudy: incWordStudy ? lexC : null,
        commentaries: incCommentaries ? collectCommentaries(anchorParsed.chapterKey, userImports) : [],
        points: cPoints,
        illustration: incIllustrations ? 'Studying a single verse in isolation is like glancing at one tile; tracing "' + query + '" across ' + chosen.map(function (c) { return c.refLabel; }).join(', ') + ' steps back so the whole mosaic of God’s wisdom comes into focus.' : '',
        conclusion: 'Across ' + chosen.map(function (c) { return c.refLabel; }).join(', ') + ', God meets us honestly around "' + query + '" and calls us to trust and obey what He has spoken.',
        actionSteps: chosen.map(function (c) {
          return 'Meditate on ' + c.refLabel + ' and write one sentence answering: “What step does this invite me to take?”';
        }),
        questions: incQuestions ? [
          'Compare ' + chosen[0].refLabel + (chosen[1] ? ' and ' + chosen[1].refLabel : '') + ' — how do they reinforce each other on "' + query + '"?',
          'Which phrase inside these verses challenges popular thinking about "' + query + '" today?',
          'What one step will you take this week to live out what you saw in ' + anchor.refLabel + '?'
        ] : [],
        prayer: incPrayer ? 'Lord, thank You that Your Word speaks directly to every season, including "' + query.toLowerCase() + '." Write ' + anchor.refLabel + ' deeply on our hearts, give us discernment and courage to follow Christ faithfully, and turn our study into humble love. Amen.' : '',
        supportRefs: supportList,
        customNotes: ''
      };
    }

    // --- PATH D: Zero verse hits in currently loaded corpus (tell the user honestly!) ---
    return {
      id: 'sermon-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      createdAt: new Date().toISOString(),
      query: query,
      title: 'Sermon Outline: ' + titleCase(query) + ' (Full Bible Recommended)',
      subtitle: 'No exact match found in the currently loaded sample verses',
      style: style,
      length: lengthKey,
      lengthLabel: lengthMap[lengthKey] || '25-30 min',
      audience: audience,
      tone: tone,
      preacher: preacher || 'Pastor / Study Leader',
      series: series || 'Custom Study',
      date: today,
      primaryRefKey: '2ti:3:16',
      primaryRefLabel: '2 Timothy 3:16',
      translation: 'KJV (Public Domain)',
      scriptureText: getVerseText('2ti:3:16', userImports, preferNiv),
      bigIdea: 'No exact match for "' + query + '" was found in the offline starter pack yet. Open Sources & Import and tap "Download Full KJV" (31,102 verses) — or enter a Bible passage like "Genesis 12" or "Psalm 23" — so this draft pulls exact matching verses and real commentaries.',
      introduction: 'Your search term "' + query + '" did not appear verbatim inside the bundled starter chapters. Once you download the Full KJV Bible (Sources & Import → Download Full KJV) or import your personal NIV PDF, Verbum Studio searches all 31,102 verses automatically to build a Scripture-rich sermon.',
      wordStudy: null,
      commentaries: incCommentaries ? collectCommentaries('2ti:3', userImports) : [],
      points: [
        {
          title: 'Step 1: Anchor on a Specific Passage',
          refKey: '2ti:3:16',
          refLabel: '2 Timothy 3:16',
          verseText: getVerseText('2ti:3:16', userImports, preferNiv),
          exposition: 'Try entering a direct reference (e.g., "Genesis 12", "Psalm 51", "Romans 8", "James 1") or a broader biblical keyword (e.g., "grace", "forgiveness", "prayer", "fear", "wisdom", "trials").',
          application: 'Tap Sources & Import → Download Full KJV once so every word in the entire Bible matches.'
        },
        {
          title: 'Step 2: Optional AI Drafting (BYOK)',
          refKey: 'psa:119:105',
          refLabel: 'Psalm 119:105',
          verseText: getVerseText('psa:119:105', userImports, preferNiv),
          exposition: 'For niche modern topics not spelled out by a single Bible keyword, you can optionally paste an OpenAI-compatible API key inside Sources & Import to unlock custom AI-written sermon drafts.',
          application: 'Review every generated point carefully against the surrounding biblical context.'
        }
      ],
      illustration: '',
      conclusion: 'Enter a Bible passage or load the complete KJV Bible in Sources & Import to generate a full Scripture-grounded sermon on "' + query + '."',
      actionSteps: ['Download Full KJV in Sources & Import (1 tap, ~4.3 MB).', 'Try drafting directly from a passage like "Psalm 23" or "Genesis 12".'],
      questions: [],
      prayer: '',
      supportRefs: ['2 Timothy 3:16', 'Psalm 119:105'],
      customNotes: ''
    };
  }

  function sermonToMarkdown(s) {
    var lines = [];
    lines.push('# ' + s.title);
    if (s.subtitle) lines.push('*' + s.subtitle + '*');
    lines.push('');
    lines.push('- **Primary Text:** ' + s.primaryRefLabel + ' (' + (s.translation || 'KJV') + ')');
    lines.push('- **Style / Length:** ' + s.style + ' | ' + s.lengthLabel);
    lines.push('- **Audience / Tone:** ' + s.audience + ' | ' + s.tone);
    lines.push('- **Preacher / Date:** ' + s.preacher + ' — ' + s.date);
    if (s.series) lines.push('- **Series:** ' + s.series);
    lines.push('');
    lines.push('> **Big Idea:** ' + s.bigIdea);
    lines.push('');
    if (s.scriptureText) {
      lines.push('## Scripture Reading');
      lines.push('> "' + s.scriptureText + '" — *' + s.primaryRefLabel + '*');
      lines.push('');
    }
    lines.push('## Introduction');
    lines.push(s.introduction);
    lines.push('');
    if (s.wordStudy) {
      lines.push('## Concordance Word Study: ' + s.wordStudy.english + ' (*' + s.wordStudy.term + '*, ' + s.wordStudy.strongs + ')');
      lines.push('**Definition:** ' + s.wordStudy.definition);
      lines.push('');
      lines.push('**Theology:** ' + s.wordStudy.theology);
      lines.push('');
    }
    if (s.commentaries && s.commentaries.length) {
      lines.push('## Commentary Perspectives');
      s.commentaries.forEach(function (c) {
        lines.push('### ' + c.name + (c.badge ? ' *(' + c.badge + ')*' : ''));
        lines.push(c.text);
        lines.push('');
      });
    }
    lines.push('## Main Points');
    (s.points || []).forEach(function (p, i) {
      lines.push('### ' + (i + 1) + '. ' + p.title);
      if (p.refLabel) lines.push('*' + p.refLabel + (p.verseText ? ' — "' + p.verseText + '"' : '') + '*');
      lines.push(p.exposition);
      if (p.application) lines.push('**Application:** ' + p.application);
      lines.push('');
    });
    if (s.illustration) {
      lines.push('## Illustration');
      lines.push(s.illustration);
      lines.push('');
    }
    lines.push('## Conclusion & Action Steps');
    lines.push(s.conclusion);
    lines.push('');
    (s.actionSteps || []).forEach(function (a) { lines.push('- ' + a); });
    lines.push('');
    if (s.questions && s.questions.length) {
      lines.push('## Small Group Discussion Questions');
      s.questions.forEach(function (q, i) { lines.push((i + 1) + '. ' + q); });
      lines.push('');
    }
    if (s.prayer) {
      lines.push('## Closing Prayer');
      lines.push('*' + s.prayer + '*');
      lines.push('');
    }
    if (s.supportRefs && s.supportRefs.length) {
      lines.push('**Cross-References:** ' + s.supportRefs.join(', '));
    }
    return lines.join('\n');
  }

  global.SERMON_ENGINE = {
    generateSermon: generateSermon,
    sermonToMarkdown: sermonToMarkdown,
    parseBibleQuery: parseBibleQuery,
    parseRefKey: parseRefKey,
    formatRefLabel: formatRefLabel,
    getVerseText: getVerseText,
    searchCorpusVerses: searchCorpusVerses
  };
})(typeof window !== 'undefined' ? window : globalThis);
