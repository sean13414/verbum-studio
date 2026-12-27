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

  function splitSentencesSafe(text) {
    var raw = String(text || '').trim();
    if (!raw) return [];
    var protectedTxt = raw.replace(/\b(c|v|vv|ch|chs|cf|st|dr|mr|e\.g|i\.e|gen|exo|psa|pro|rom|cor|eph|php|phil|col|heb|jas|rev)\./gi, '$1__DOT__');
    return (protectedTxt.match(/[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$/g) || [protectedTxt])
      .map(function (s) { return s.replace(/__DOT__/g, '.').trim(); })
      .filter(Boolean);
  }

  function firstSentence(text) {
    var parts = splitSentencesSafe(text);
    if (!parts.length) return '';
    // For Big Idea, prefer a declarative sentence over a rhetorical opener ending in '?'
    var decl = parts.find(function (s) { return s.slice(-1) !== '?' && s.length >= 25; });
    return decl || parts[0];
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

  /* Rich Theological Motif Analyzer — actually reads the verse wording so
   * uncurated chapters (like Romans 6:5-6) produce distinct, preachable exposition
   * instead of repeating the same generic sentence!
   */
  var THEOLOGY_MOTIFS = [
    {
      id: 'crucified_sin',
      pattern: /\b(crucif|old self|old man|slaves? to sin|body of sin|bondage|no longer be slaves)\b/i,
      heading: 'Broken Power of Sin: Crucified with Christ',
      exposition: 'Notice the decisive break declared here: sin does not merely get patched up or managed—the old self was crucified with Christ so sin loses its legal ownership and mastery over the believer. What once acted as a cruel master has been dethroned at the cross.',
      application: 'Name one recurring temptation where sin still speaks like your master, and answer it with the gospel reality stated in this verse today.',
      refs: ['Galatians 5:1', 'Romans 8:1', '2 Corinthians 5:17']
    },
    {
      id: 'united_resurrection',
      pattern: /\b(united|planted together|likeness of his death|resurrection|raised with|new life|live with him)\b/i,
      heading: 'Union with Christ in Death & Resurrection',
      exposition: 'Here is the miracle of union with Christ: faith joins the believer personally to both the death and the resurrection of Jesus. Because Christ died to sin and rose victorious, His resurrection life becomes the active power shaping our present identity and future hope.',
      application: 'Pause and ask: am I approaching this week trying to generate strength on my own, or resting in the resurrection life Christ already shares with me?',
      refs: ['Colossians 3:1', '2 Corinthians 5:17', 'Ephesians 2:5']
    },
    {
      id: 'grace_gift',
      pattern: /\b(grace|free gift|unmerited|rich in mercy|favour|favor)\b/i,
      heading: 'Grounded in God’s Generous Grace',
      exposition: 'Grace reverses human score-keeping: God gives freely what human effort could never buy. Rather than weakening moral resolve, grace anchors obedience in deep, thankful love rather than anxious fear.',
      application: 'Receive God’s kindness without trying to earn it back—then extend unearned gentleness to someone around you.',
      refs: ['Ephesians 2:8', '2 Corinthians 12:9', 'John 1:16']
    },
    {
      id: 'justify_righteous',
      pattern: /\b(justif|righteousness|righteous|condemnation|impute|reconcil)\b/i,
      heading: 'Declared Righteous Through Christ',
      exposition: 'Scripture uses courtroom certainty here: through faith in Christ’s finished work, guilty sinners are declared righteous and reconciled to God—replacing shame and trembling with settled standing before the Father.',
      application: 'Silence accusing self-condemnation by anchoring your identity in what Christ accomplished rather than yesterday’s failure.',
      refs: ['Romans 5:1', 'Romans 8:1', '2 Corinthians 5:21']
    },
    {
      id: 'faith_trust',
      pattern: /\b(faith|believe|trust|confident|rely)\b/i,
      heading: 'Stepping Forward in Trusting Faith',
      exposition: 'Biblical faith is never wishful blindness—it is trusting God’s proven character enough to act when the full road is still hidden. God honors dependent confidence far above self-reliant control.',
      application: 'Hand one outcome you have been gripping tightly over to God in prayer and take the next faithful step.',
      refs: ['Hebrews 11:1', 'Proverbs 3:5', '2 Corinthians 5:7']
    },
    {
      id: 'love_compassion',
      pattern: /\b(love|loved|charity|compassion|kindness|tender)\b/i,
      heading: 'Rooted in Costly Covenant Love',
      exposition: 'God defines love by self-giving action rather than fleeting feeling. When His covenant love captures the heart, it reshapes how we treat family, church, strangers, and even difficult enemies.',
      application: 'Practice one unhurried, sacrificial act of kindness today without expecting recognition or payback.',
      refs: ['1 John 4:19', '1 Corinthians 13:4', 'John 3:16']
    },
    {
      id: 'forgive_mercy',
      pattern: /\b(forgiv|mercy|mercies|pardon|transgress|iniquit|confess)\b/i,
      heading: 'Cleansed & Freed by Forgiving Mercy',
      exposition: 'God never minimizes the weight of sin; instead, He answers real guilt with greater mercy paid in full at the cross. Receiving His pardon softens bitterness and opens the door to genuine reconciliation.',
      application: 'Confess honestly what weighs on your conscience and ask God for strength to release one lingering grudge.',
      refs: ['Ephesians 4:32', 'Psalm 103:12', '1 John 1:9']
    },
    {
      id: 'peace_rest',
      pattern: /\b(peace|rest|still|calm|quiet|comfort)\b/i,
      heading: 'Entering Christ’s Deep Peace & Rest',
      exposition: 'Unlike fragile worldly calm that collapses when storms arrive, biblical peace (shalom) flows from reconciliation with God and guards the heart even inside demanding circumstances.',
      application: 'Set aside ten unhurried minutes today to lay down anxious rumination and sit quietly in God’s presence.',
      refs: ['John 14:27', 'Philippians 4:7', 'Psalm 46:10']
    },
    {
      id: 'fear_courage',
      pattern: /\b(fear|afraid|dismayed|courage|tremble|terror|anxious)\b/i,
      heading: 'Courage Rooted in God’s Presence',
      exposition: 'Whenever Scripture says “do not fear,” it never tells believers to pretend danger is small—it reminds them that God Himself stands closer and stronger than every threat in front of them.',
      application: 'Replace one looping “what if” anxiety with a direct promise from God’s Word spoken aloud in prayer.',
      refs: ['Isaiah 41:10', 'Joshua 1:9', '2 Timothy 1:7']
    },
    {
      id: 'spirit_power',
      pattern: /\b(spirit|holy ghost|power|strength|strengthen|weakness)\b/i,
      heading: 'Empowered by the Spirit of God',
      exposition: 'Christian transformation is never self-help powered by sheer willpower. The indwelling Spirit equips believers with strength precisely at the point where human stamina runs out.',
      application: 'Invite the Holy Spirit directly into one moment today where you normally react on autopilot.',
      refs: ['Acts 1:8', 'Galatians 5:22', '2 Corinthians 12:9']
    },
    {
      id: 'hope_glory',
      pattern: /\b(hope|glory|eternal|inheritance|new heaven|tears|forever|for ever)\b/i,
      heading: 'Anchored in Eternal Hope',
      exposition: 'Biblical hope is confident expectation grounded in God’s promise—not optimism about circumstances. Fixing our eyes on the glory ahead keeps present hardship in honest, resilient perspective.',
      application: 'Let God’s promised future re-frame one discouraging disappointment you are carrying right now.',
      refs: ['Romans 8:18', 'Revelation 21:4', 'Lamentations 3:22']
    },
    {
      id: 'prayer_seek',
      pattern: /\b(pray|prayer|call upon|seek me|ask of|supplicat|cry unto)\b/i,
      heading: 'Drawing Near Through Honest Prayer',
      exposition: 'Prayer invites us out of lonely self-sufficiency into face-to-face conversation with a Father who listens attentively and responds with wisdom, peace, and timely help.',
      application: 'Bring one unspoken burden honestly to God right now before turning to any distraction.',
      refs: ['Philippians 4:6', 'Matthew 6:9', 'Romans 8:26']
    },
    {
      id: 'blood_death_cross',
      pattern: /\b(blood|cross|suffer|die|died|death|buried|ransom|lamb)\b/i,
      heading: 'The Cost & Victory of the Cross',
      exposition: 'Death and sacrifice are never the tragic ending in the gospel—they are the exact doorway through which Christ conquered sin, absorbed judgment, and purchased everlasting life for His people.',
      application: 'Pause in gratitude for the price Christ paid rather than rushing past the cross to easy advice.',
      refs: ['Isaiah 53:5', 'Romans 5:8', 'John 10:11']
    },
    {
      id: 'obey_walk_command',
      pattern: /\b(obey|obedience|command|walk in|follow me|keep my|doers)\b/i,
      heading: 'Living Faith Expressed in Obedience',
      exposition: 'Scripture joins truth and action inseparably. Knowing what God says reaches its intended beauty only when gratitude translates into daily walking, speech, and faithfulness.',
      application: 'Write one simple “This week I will…” step directly aligned with this verse.',
      refs: ['James 1:22', 'John 15:5', 'Micah 6:8']
    },
    {
      id: 'light_truth_word',
      pattern: /\b(light|darkness|truth|word|scripture|lamp|wisdom|understanding)\b/i,
      heading: 'Illuminated by God’s Truth',
      exposition: 'Where confusion and shadow cloud judgment, God’s Word shines like a steady lamp—exposing falsehood gently and lighting the very next faithful step.',
      application: 'Test one assumption or cultural message this week directly against Scripture.',
      refs: ['Psalm 119:105', 'John 1:4', '2 Timothy 3:16']
    },
    {
      id: 'humble_serve',
      pattern: /\b(humble|humility|meek|lowly|pride|haughty|servant|serve)\b/i,
      heading: 'The Kingdom Way of Humility',
      exposition: 'In contrast to self-promotion, Christ’s kingdom elevates quiet service and lowliness of heart. Grace naturally pools in open, humble spirits rather than proud ones.',
      application: 'Do one unseen act of service today without mentioning it to anyone.',
      refs: ['Philippians 2:3', '1 Peter 5:6', 'Proverbs 16:18']
    },
    {
      id: 'bless_promise',
      pattern: /\b(bless|blessed|blessing|promise|covenant|heir)\b/i,
      heading: 'Covenant Promise & Shared Blessing',
      exposition: 'Every promise of God rests on His unchanging faithfulness rather than human merit—and God blesses His people specifically so His goodness overflows to the world around them.',
      application: 'Thank God for one specific blessing today and pass encouragement intentionally to someone else.',
      refs: ['Genesis 12:2', 'Ephesians 2:10', 'Psalm 23:6']
    },
    {
      id: 'trial_endure',
      pattern: /\b(trial|tribulation|afflict|temptation|patience|endur|persevere|sorrow|weary)\b/i,
      heading: 'God’s Sustaining Purpose in Hardship',
      exposition: 'Scripture never asks believers to pretend pain feels good; instead, it promises that God stays near inside trials and forges resilient endurance, depth, and hope.',
      application: 'Invite trusted Christian community into your struggle rather than carrying it in isolation.',
      refs: ['Romans 5:3', 'James 1:2', 'Romans 8:28']
    },
    {
      id: 'joy_praise',
      pattern: /\b(joy|rejoice|glad|praise|sing|thanksgiv|thankful)\b/i,
      heading: 'Joy Anchored in Who God Is',
      exposition: 'Biblical joy runs deeper than pleasant weather. Because God remains faithful and present, gratitude and praise become resilient acts of trust even on ordinary or heavy days.',
      application: 'Name three concrete evidences of God’s faithfulness before going to sleep tonight.',
      refs: ['Philippians 4:4', 'Psalm 103:1', 'Lamentations 3:23']
    },
    {
      id: 'baptism_new',
      pattern: /\b(baptis|baptiz|new creation|born again|newness of life|washed|clean heart)\b/i,
      heading: 'Stepping Into Newness of Life',
      exposition: 'Images of baptism, washing, and new birth celebrate total renewal: the old chapter closes decisively in Christ, and believers rise to walk in brand-new identity and purpose.',
      application: 'Live out of your new identity in Christ rather than rehearsing old labels He has already erased.',
      refs: ['2 Corinthians 5:17', 'Psalm 51:10', 'John 3:3']
    },
    {
      id: 'law_sin_freedom',
      pattern: /\b(law|sin|freedom|free|liberty|set free|debt|transgress)\b/i,
      heading: 'Freedom Beyond Condemnation',
      exposition: 'Where human rules expose our inability, the gospel announces real liberation: Christ fulfills righteousness in our place and sets believers free to love God from the heart.',
      application: 'Reflect on where guilt still tries to drive you—and let joyful gratitude take the wheel instead.',
      refs: ['Galatians 5:1', 'John 8:36', 'Romans 8:1']
    }
  ];

  function cleanQuote(txt) {
    return String(txt || '').replace(/--+/g, '—').replace(/\s+/g, ' ').trim();
  }

  function analyzeVerseTheology(verseText, rangeLabel, meta, usedMotifs, usedRefs) {
    var txt = cleanQuote(verseText);
    var matched = [];
    THEOLOGY_MOTIFS.forEach(function (m) {
      if (m.pattern.test(txt)) matched.push(m);
    });
    // Prefer a motif not yet used in an earlier sermon point
    var chosen = matched.find(function (m) { return !usedMotifs[m.id]; }) || matched[0] || null;
    if (chosen) {
      usedMotifs[chosen.id] = true;
      var extraRef = chosen.refs.filter(function (r) { return r !== rangeLabel && !usedRefs[r]; }).slice(0, 2);
      extraRef.forEach(function (r) { usedRefs[r] = true; });
      return {
        heading: chosen.heading + ' (' + rangeLabel + ')',
        exposition: chosen.exposition + (extraRef.length ? ' Compare directly with ' + extraRef.join(' and ') + '.' : ''),
        application: chosen.application,
        refs: extraRef
      };
    }
    // Clean, truly distinct fallback quoting a concrete clause from the actual verse itself
    var clauses = txt.split(/[;:.?!—]+/).map(function (c) { return c.trim(); }).filter(function (c) { return c.length >= 18; });
    var focus = clauses[0] ? ('“' + clauses[0].slice(0, 95) + (clauses[0].length > 95 ? '…' : '') + '”') : rangeLabel;
    var hasQuestion = /\?/.test(txt);
    var hasPromise = /\b(will|shall|gives?|promised?|never|always)\b/i.test(txt);
    return {
      heading: (hasQuestion ? 'A Piercing Question' : (hasPromise ? 'A Sure Promise to Hold' : 'Calling the Heart to Truth')) + ' (' + rangeLabel + ')',
      exposition: 'Pay close attention to the weight of ' + focus + ' in ' + rangeLabel + '. ' +
        (hasQuestion
          ? 'Scripture pauses to press this question home so we examine what truly governs our trust and loyalty.'
          : hasPromise
            ? 'The guarantee here rests squarely on God’s faithful character—calling listeners away from anxiety into steady confidence.'
            : 'Read in the flow of ' + meta.name + ', these words reshape how we see God, ourselves, and the daily choices ahead.'),
      application: hasQuestion
        ? 'Sit with the question in ' + rangeLabel + ' honestly for five quiet minutes and journal your sincere answer.'
        : 'Take the phrase ' + focus + ' into your week and pray it back to God in a moment of real need.',
      refs: []
    };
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

    var mapInfo = getChapterVersesMap(chKey, userImports, preferNiv);
    var vNums = Object.keys(mapInfo.verses).map(Number).sort(function (a, b) { return a - b; });
    var reading = getVerseRangeText(chKey, parsed.vStart, parsed.vEnd, userImports, preferNiv);
    reading.text = cleanQuote(reading.text);
    var primaryRefKey = chKey + ':' + (parsed.vStart || vNums[0] || 1);
    var primaryRefLabel = meta.name + ' ' + parsed.chapter + (parsed.vStart ? ':' + parsed.vStart + (parsed.vEnd && parsed.vEnd !== parsed.vStart ? '-' + parsed.vEnd : '') : '');
    var chTitle = ((global.SCRIPTURE_CORPUS || {})[chKey] || {}).title || meta.theme;
    var comm = (global.COMMENTARIES || {})[chKey] || {};
    var fullChapterText = Object.values(mapInfo.verses).join(' ').toLowerCase();
    var lexicon = findMatchingLexicon(chTitle + ' ' + reading.text, fullChapterText, null);

    var targetPts = lengthKey === 'devotional' ? 2 : (lengthKey === 'deep' ? 4 : 3);
    var slicePool = parsed.vStart ? reading.verseNums : vNums;
    var chunkSize = Math.max(1, Math.ceil(slicePool.length / targetPts));
    var movements = [];
    var usedNotes = {};
    var usedMotifs = {};
    var usedRefs = {};

    for (var i = 0; i < targetPts && i * chunkSize < slicePool.length; i++) {
      var group = slicePool.slice(i * chunkSize, (i + 1) * chunkSize);
      var firstV = group[0];
      var lastV = group[group.length - 1];
      var rangeLabel = meta.name + ' ' + parsed.chapter + ':' + firstV + (lastV !== firstV ? '-' + lastV : '');
      var quote = cleanQuote(group.slice(0, 2).map(function (n) { return mapInfo.verses[n]; }).join(' '));
      var cNote = commentarySnippetForPoint(chKey, firstV, usedNotes);
      var motif = analyzeVerseTheology(quote, rangeLabel, meta, usedMotifs, usedRefs);
      var curatedXrefs = global.getCrossReferences
        ? global.getCrossReferences(chKey + ':' + firstV).slice(0, 2).map(function (x) { return formatRefLabel(x.refKey); })
        : [];
      var extraXrefs = curatedXrefs.length ? curatedXrefs : motif.refs;

      var expo = cNote
        ? (cNote + ' ' + (extraXrefs.length ? 'Compare alongside ' + extraXrefs.join(' and ') + '.' : ''))
        : motif.exposition;

      movements.push({
        title: cNote ? ('The Text Unfolds (' + rangeLabel + ')') : motif.heading,
        refKey: chKey + ':' + firstV,
        refLabel: rangeLabel,
        verseText: quote.slice(0, 320),
        exposition: expo.trim(),
        application: motif.application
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
      : (movements[0] && movements[0].exposition
          ? firstSentence(movements[0].exposition)
          : ('In ' + primaryRefLabel + ', ' + meta.name + ' illuminates God’s truth (“' + meta.theme + '”) and calls believers into lived faith.'));

    var expOverview = (comm.expositors && comm.expositors.overview)
      ? comm.expositors.overview.replace(/^Original\s+[a-z\s]+synthesis:\s*/i, '').trim()
      : '';
    var intro = 'Opening ' + primaryRefLabel + ' in ' + meta.name + ' (' + meta.category + ', ' + meta.author + ', ' + meta.date + ') brings us straight into the book’s central message: “' + meta.theme + '.” ' +
      (expOverview ? expOverview + ' ' : '') +
      'For this ' + style.toLowerCase() + ' study with ' + audience.toLowerCase() + ', notice the core conviction rising from the text: ' + bigIdea;

    var supportRefs = gatherCrossRefs(primaryRefKey, 6);
    if (!supportRefs.length) {
      var motifRefs = Object.keys(usedRefs);
      supportRefs = motifRefs.length ? motifRefs.slice(0, 6) : ['Romans 8:1', 'Galatians 5:1', '2 Corinthians 5:17', 'Colossians 3:1'];
    }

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

  /* Attach model-style pacing schedule, titled pulpit bullets & paired supporting verses
   * matching the user's "30-Minute Sermon Outline" format (Introduction -> 1, 2, 3 -> Conclusion).
   */
  function enrichWithModelFormat(sermon, lengthKey, userImports, preferNiv) {
    var pts = sermon.points || [];
    var nPts = pts.length || 3;
    var schedule = lengthKey === 'devotional'
      ? { total: 10, intro: 2, pt: Math.max(2, Math.floor(6 / nPts)), concl: 2 }
      : lengthKey === 'deep'
        ? { total: 45, intro: 5, pt: Math.max(6, Math.floor(35 / nPts)), concl: 5 }
        : { total: 30, intro: 4, pt: nPts === 2 ? 10 : 7, concl: 5 };
    // Make sure sum matches displayed total cleanly
    var sumPts = schedule.pt * nPts;
    schedule.total = schedule.intro + sumPts + schedule.concl;

    var supportKeys = [];
    if (global.getCrossReferences && sermon.primaryRefKey) {
      supportKeys = global.getCrossReferences(sermon.primaryRefKey).map(function (x) { return x.refKey; });
    }

    var usedSup = {};
    pts.forEach(function (pt, idx) {
      pt.minutes = schedule.pt;
      // Pair a distinct supporting verse with real text
      var pairKey = supportKeys.find(function (rk) { return !usedSup[rk] && rk !== pt.refKey; });
      if (pairKey) {
        usedSup[pairKey] = true;
        var pTxt = getVerseText(pairKey, userImports, preferNiv);
        if (pTxt) {
          pt.supportRefKey = pairKey;
          pt.supportRefLabel = formatRefLabel(pairKey);
          pt.supportVerseText = cleanQuote(pTxt).slice(0, 290);
        }
      }
      // Break exposition + application into crisp bold-labeled pulpit bullets
      if (!pt.bullets || !pt.bullets.length) {
        var sentences = splitSentencesSafe(pt.exposition);
        var bullets = [];
        var labels = ['Core Truth', 'Scripture Connection', 'Key Insight'];
        if (sentences.length >= 2) {
          bullets.push({ label: labels[0], text: cleanQuote(sentences[0]) });
          bullets.push({ label: labels[1], text: cleanQuote(sentences.slice(1).join(' ')) });
        } else if (sentences.length === 1) {
          bullets.push({ label: labels[0], text: cleanQuote(sentences[0]) });
        }
        if (pt.application) {
          bullets.push({ label: 'Life Application', text: cleanQuote(pt.application) });
        }
        pt.bullets = bullets;
      }
    });

    sermon.introTitle = sermon.introTitle || ('Introduction: Entering ' + (sermon.primaryRefLabel || 'the Passage'));
    if (!sermon.introBullets || !sermon.introBullets.length) {
      var introSents = splitSentencesSafe(sermon.introduction).map(function (s) { return s.replace(/^["'\u201C\u201D]+\s*/, ''); });
      sermon.introBullets = [];
      if (introSents.length >= 2) {
        sermon.introBullets.push({ label: 'Context & Setting', text: cleanQuote(introSents[0]) });
        sermon.introBullets.push({ label: 'Transition', text: cleanQuote(introSents.slice(1).join(' ')) });
      } else if (introSents.length === 1) {
        sermon.introBullets.push({ label: 'Context & Setting', text: cleanQuote(introSents[0]) });
      }
    }

    // Closing Scripture block + titled conclusion bullets
    var closeKey = supportKeys.find(function (rk) { return !usedSup[rk] && rk !== sermon.primaryRefKey; });
    if (closeKey) {
      var cTxt = getVerseText(closeKey, userImports, preferNiv);
      if (cTxt) {
        sermon.conclusionRefLabel = formatRefLabel(closeKey);
        sermon.conclusionVerseText = cleanQuote(cTxt).slice(0, 290);
      }
    }
    sermon.conclusionTitle = sermon.conclusionTitle || 'Conclusion: Our Response';
    if (!sermon.conclusionBullets || !sermon.conclusionBullets.length) {
      sermon.conclusionBullets = [
        { label: 'Summary Verdict', text: cleanQuote(sermon.bigIdea || sermon.conclusion) },
        { label: 'Call to Worship', text: 'Bow before Christ today in grateful surrender—letting ' + (sermon.primaryRefLabel || 'this Word') + ' anchor your trust and awe.' },
        { label: 'Call to Action', text: (sermon.actionSteps && sermon.actionSteps[0]) ? cleanQuote(sermon.actionSteps[0]) : 'Live out this passage intentionally in your home, church, and daily work this week.' }
      ];
    }

    // Pacing overview table rows
    var tableRows = [
      { movement: sermon.introTitle, scripture: sermon.primaryRefLabel || '', pacing: schedule.intro + ' min' }
    ];
    pts.forEach(function (pt, idx) {
      var cleanTitle = String(pt.title || ('Point ' + (idx + 1))).replace(/^\d+\.\s*/, '');
      var sc = (pt.refLabel || '') + (pt.supportRefLabel ? '; ' + pt.supportRefLabel : '');
      tableRows.push({ movement: (idx + 1) + '. ' + cleanTitle, scripture: sc, pacing: pt.minutes + ' min' });
    });
    tableRows.push({
      movement: sermon.conclusionTitle,
      scripture: sermon.conclusionRefLabel || sermon.primaryRefLabel || '',
      pacing: schedule.concl + ' min'
    });

    sermon.pacing = {
      totalMinutes: schedule.total,
      introMin: schedule.intro,
      pointMin: schedule.pt,
      conclusionMin: schedule.concl,
      tableRows: tableRows
    };
    return sermon;
  }

  /* ==================== MAIN ENTRY: WORD, PHRASE, TOPIC, OR PASSAGE ==================== */
  function generateSermon(options) {
    var s = generateSermonCore(options);
    return enrichWithModelFormat(s, options.length || 'standard', options.userImports || {}, !!options.preferNiv);
  }

  /* Compact verse reference formatter: [{book:'Romans',chapter:6,verse:5},...] -> "Romans 6:5-8; John 1:1-3" */
  function formatSelectedVersesLabel(selected) {
    var groups = [];
    var byChap = {};
    (selected || []).forEach(function (sv) {
      var ck = sv.chapterKey || (sv.bookId + ':' + sv.chapter);
      if (!byChap[ck]) {
        byChap[ck] = { book: sv.book, chapter: sv.chapter, verses: [] };
        groups.push(byChap[ck]);
      }
      byChap[ck].verses.push(Number(sv.verse));
    });
    return groups.map(function (g) {
      g.verses.sort(function (a, b) { return a - b; });
      var uniq = g.verses.filter(function (v, idx, arr) { return idx === 0 || v !== arr[idx - 1]; });
      var ranges = [];
      var start = uniq[0], prev = uniq[0];
      for (var i = 1; i < uniq.length; i++) {
        if (uniq[i] === prev + 1) { prev = uniq[i]; }
        else { ranges.push(start === prev ? String(start) : start + '-' + prev); start = prev = uniq[i]; }
      }
      ranges.push(start === prev ? String(start) : start + '-' + prev);
      return g.book + ' ' + g.chapter + ':' + ranges.join(',');
    }).join('; ');
  }

  /* ==================== MODE 0: EXACT USER-SELECTED VERSES SERMON ==================== */
  function buildSelectedVersesSermon(selectedVerses, options) {
    var list = selectedVerses.slice().filter(function (sv) { return sv && sv.text; });
    if (!list.length) list = selectedVerses.slice();
    var first = list[0];
    var meta = getBookMeta(first.bookId) || { id: first.bookId, name: first.book, author: '', date: '', category: '', theme: first.book };
    var chKey = first.chapterKey || (first.bookId + ':' + first.chapter);
    var userImports = options.userImports || {};
    var preferNiv = !!options.preferNiv;
    var style = options.style || 'Expository';
    var lengthKey = options.length || 'standard';
    var audience = options.audience || 'General Congregation';

    var compactLabel = formatSelectedVersesLabel(list);
    var fullReadingText = list.map(function (sv) {
      return '[' + sv.verse + '] ' + cleanQuote(sv.text);
    }).join(' ');
    var comm = (global.COMMENTARIES || {})[chKey] || {};
    var lexicon = findMatchingLexicon(fullReadingText, fullReadingText.toLowerCase(), null);

    var targetPts = Math.min(list.length, lengthKey === 'devotional' ? 2 : (lengthKey === 'deep' ? 4 : 3));
    var chunkSize = Math.max(1, Math.ceil(list.length / targetPts));
    var movements = [];
    var usedNotes = {};
    var usedMotifs = {};
    var usedRefs = {};

    for (var i = 0; i < targetPts && i * chunkSize < list.length; i++) {
      var group = list.slice(i * chunkSize, (i + 1) * chunkSize);
      var gLabel = formatSelectedVersesLabel(group);
      var gQuote = cleanQuote(group.map(function (sv) { return sv.text; }).join(' '));
      var gMeta = getBookMeta(group[0].bookId) || meta;
      var gChKey = group[0].chapterKey || (group[0].bookId + ':' + group[0].chapter);
      var cNote = commentarySnippetForPoint(gChKey, group[0].verse, usedNotes);
      var motif = analyzeVerseTheology(gQuote, gLabel, gMeta, usedMotifs, usedRefs);
      var curatedXrefs = global.getCrossReferences
        ? global.getCrossReferences(group[0].refKey).slice(0, 2).map(function (x) { return formatRefLabel(x.refKey); })
        : [];
      var extraXrefs = curatedXrefs.length ? curatedXrefs : motif.refs;

      movements.push({
        title: cNote ? ('Unfolding ' + gLabel) : motif.heading,
        refKey: group[0].refKey,
        refLabel: gLabel,
        verseText: gQuote.slice(0, 340),
        exposition: cNote ? (cNote + (extraXrefs.length ? ' Compare alongside ' + extraXrefs.join(' and ') + '.' : '')) : motif.exposition,
        application: motif.application
      });
    }

    var bigIdea = (comm.matthewHenry && comm.matthewHenry.overview)
      ? firstSentence(comm.matthewHenry.overview)
      : (movements[0] ? firstSentence(movements[0].exposition) : ('Standing firmly on ' + compactLabel + ', God calls His people into faithful response.'));

    var expOverview = (comm.expositors && comm.expositors.overview)
      ? comm.expositors.overview.replace(/^Original\s+[a-z\s]+synthesis:\s*/i, '').trim()
      : '';
    var intro = 'This ' + style.toLowerCase() + ' outline is drawn directly from your selected Scripture: ' + compactLabel + ' (' + meta.name + ': “' + meta.theme + '”). ' +
      (expOverview ? expOverview + ' ' : '') +
      'For ' + audience.toLowerCase() + ', every movement below walks step by step through the verses you selected.';

    var supportRefs = Object.keys(usedRefs);
    if (supportRefs.length < 3) supportRefs = gatherCrossRefs(first.refKey, 6);

    return {
      primaryRefKey: first.refKey,
      primaryRefLabel: compactLabel,
      translation: preferNiv && userImports.niv && userImports.niv[chKey] ? 'NIV (Personal Import)' : 'KJV (Public Domain)',
      scriptureText: fullReadingText,
      title: 'Message from ' + compactLabel,
      subtitle: (/^[aeiou]/i.test(style) ? 'An ' : 'A ') + style + ' Outline on Your Selected Verses  •  ' + compactLabel,
      introTitle: 'Introduction: Opening ' + compactLabel,
      series: meta.name + ' Selected Study',
      bigIdea: bigIdea,
      introduction: intro,
      lexicon: lexicon,
      commentaries: collectCommentaries(chKey, userImports),
      points: movements,
      illustration: 'Holding ' + compactLabel + ' side by side keeps our teaching tethered tightly to the actual text—so application flows out of what God actually said rather than human opinion.',
      conclusion: bigIdea + ' Carry ' + compactLabel + ' into your week through worship, prayer, and concrete obedience.',
      actionSteps: [
        'Read your selected passage (' + compactLabel + ') slowly once each morning this week.',
        'Turn the central truth of ' + (movements[0] ? movements[0].refLabel : compactLabel) + ' into a daily prayer.',
        'Share one encouragement or insight from these verses with someone you love.'
      ],
      questions: [
        'Which phrase in ' + compactLabel + ' stood out most strongly to you?',
        'How do the verses you selected connect together to reveal God’s character and Christ’s work?',
        'What concrete change or encouragement does this passage invite right now?'
      ],
      prayer: 'Father, thank You for speaking through ' + compactLabel + '. Write these verses deeply on our hearts, give us understanding by Your Spirit, and strengthen us to live faithfully in Jesus’ name. Amen.',
      supportRefs: supportRefs.slice(0, 6)
    };
  }

  function generateSermonCore(options) {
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

    // --- PATH 0: Exact user-selected verses from Bible Reader ---
    if (Array.isArray(options.selectedVerses) && options.selectedVerses.length > 0) {
      var svs = buildSelectedVersesSermon(options.selectedVerses, options);
      return {
        id: 'sermon-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
        createdAt: new Date().toISOString(),
        query: svs.primaryRefLabel,
        title: svs.title,
        subtitle: svs.subtitle,
        introTitle: svs.introTitle,
        style: style,
        length: lengthKey,
        lengthLabel: lengthMap[lengthKey] || '25-30 min',
        audience: audience,
        tone: tone,
        preacher: preacher || 'Pastor / Study Leader',
        series: series || svs.series,
        date: today,
        primaryRefKey: svs.primaryRefKey,
        primaryRefLabel: svs.primaryRefLabel,
        translation: svs.translation,
        scriptureText: svs.scriptureText,
        bigIdea: svs.bigIdea,
        introduction: svs.introduction,
        wordStudy: incWordStudy ? svs.lexicon : null,
        commentaries: incCommentaries ? svs.commentaries : [],
        points: svs.points,
        illustration: incIllustrations ? svs.illustration : '',
        conclusion: svs.conclusion,
        actionSteps: svs.actionSteps,
        questions: incQuestions ? svs.questions : [],
        prayer: incPrayer ? svs.prayer : '',
        supportRefs: svs.supportRefs,
        customNotes: ''
      };
    }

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
