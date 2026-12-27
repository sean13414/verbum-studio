/* Offline Sermon Drafting Engine + Optional BYOK AI Enhancement
 * Drafts rich, structured sermons for ANY word, phrase, or topic using the bundled
 * Scripture corpus, Strong's-style Concordance, Topic Taxonomy, and Commentaries
 * (plus any licensed notes imported by the user into localStorage).
 */
(function (global) {
  'use strict';

  function parseRefKey(refKey) {
    // e.g. "eph:2:8" -> { chapterKey: "eph:2", bookId: "eph", chapter: 2, verse: 8 }
    if (!refKey) return null;
    var parts = refKey.split(':');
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
    var meta = (global.BIBLE_META || []).find(function (b) { return b.id === p.bookId; });
    var name = meta ? meta.name : p.bookId.toUpperCase();
    return name + ' ' + p.chapter + (p.verse ? ':' + p.verse : '');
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
    if (!ch || !ch.verses) {
      if (userImports && userImports.niv && userImports.niv[p.chapterKey] && p.verse && userImports.niv[p.chapterKey][p.verse]) {
        return userImports.niv[p.chapterKey][p.verse];
      }
      return '';
    }
    if (p.verse && ch.verses[p.verse]) return ch.verses[p.verse];
    var keys = Object.keys(ch.verses).sort(function (a, b) { return Number(a) - Number(b); });
    return keys.length ? ch.verses[keys[0]] : '';
  }

  function getChapterVersesText(chapterKey, maxVerses) {
    var ch = (global.SCRIPTURE_CORPUS || {})[chapterKey];
    if (!ch || !ch.verses) return '';
    var keys = Object.keys(ch.verses).sort(function (a, b) { return Number(a) - Number(b); }).slice(0, maxVerses || 5);
    return keys.map(function (v) { return '[' + v + '] ' + ch.verses[v]; }).join(' ');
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
      if (key === q) score += 12;
      if (t.label.toLowerCase().indexOf(q) !== -1) score += 6;
      (t.keywords || []).forEach(function (kw) {
        if (q === kw) score += 10;
        else if (q.indexOf(kw) !== -1) score += 5 + Math.min(kw.length, 6) * 0.2;
        else if (kw.indexOf(q) !== -1 && q.length >= 3) score += 3;
      });
      // Word-level overlap
      q.split(/\s+/).forEach(function (token) {
        if (token.length < 3) return;
        (t.keywords || []).forEach(function (kw) {
          if (kw.indexOf(token) !== -1) score += 2;
        });
      });
      if (score > bestScore) {
        bestScore = score;
        bestKey = key;
      }
    });
    return { key: bestKey, topic: bestKey ? topics[bestKey] : null, score: bestScore };
  }

  function findMatchingLexicon(query, fallbackStrong) {
    var q = query.toLowerCase().trim();
    var list = global.CONCORDANCE_LEXICON || [];
    var best = null;
    var bestScore = 0;
    list.forEach(function (entry) {
      var score = 0;
      if (entry.english.toLowerCase().indexOf(q) !== -1) score += 8;
      if (entry.term.toLowerCase().indexOf(q) !== -1) score += 8;
      if (entry.strongs.toLowerCase() === q) score += 12;
      (entry.keywords || []).forEach(function (kw) {
        if (q.indexOf(kw) !== -1 || (q.length >= 3 && kw.indexOf(q) !== -1)) score += 4;
      });
      if (score > bestScore) {
        bestScore = score;
        best = entry;
      }
    });
    if (best && bestScore >= 4) return best;
    if (fallbackStrong) {
      return list.find(function (e) { return e.strongs === fallbackStrong; }) || null;
    }
    return null;
  }

  function searchCorpusVerses(query, limit) {
    var q = query.toLowerCase().trim();
    var tokens = q.split(/\s+/).filter(function (t) { return t.length >= 3; });
    var corpus = global.SCRIPTURE_CORPUS || {};
    var hits = [];

    Object.keys(corpus).forEach(function (chKey) {
      var ch = corpus[chKey];
      var refMatch = ch.book.toLowerCase() + ' ' + ch.chapter;
      Object.keys(ch.verses).forEach(function (vNum) {
        var txt = ch.verses[vNum];
        var low = txt.toLowerCase();
        var score = 0;
        if (q.length >= 3 && low.indexOf(q) !== -1) score += 12;
        if (q.length >= 3 && refMatch.indexOf(q) !== -1) score += 10;
        if (q.length >= 3 && (ch.title || '').toLowerCase().indexOf(q) !== -1) score += 6;
        tokens.forEach(function (tk) {
          if (low.indexOf(tk) !== -1) score += 3;
        });
        if (score > 0) {
          hits.push({
            refKey: chKey + ':' + vNum,
            refLabel: ch.book + ' ' + ch.chapter + ':' + vNum,
            text: txt,
            score: score
          });
        }
      });
    });

    hits.sort(function (a, b) { return b.score - a.score; });
    return hits.slice(0, limit || 8);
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

  function pickTitle(queryClean, topic, style) {
    var cap = titleCase(queryClean);
    if (topic) {
      var variants = {
        Expository: 'Unpacking ' + topic.label + ': Lessons from Scripture',
        Topical: cap + ' — Walking in God’s Truth',
        Textual: 'Anchored in ' + cap + ': A Close Look at the Text',
        Devotional: 'Quiet Reflections on ' + cap,
        'Small Group': 'Living Out ' + cap + ' Together',
        Youth: 'Real Faith & ' + cap + ': What the Bible Actually Says'
      };
      return variants[style] || (cap + ': ' + topic.label);
    }
    return cap + ' — A Biblical Perspective';
  }

  function buildToneIntro(queryClean, bigIdea, style, audience, tone, primaryRefLabel) {
    var open = '';
    if (tone === 'Warm & Pastoral') {
      open = 'Every week, ordinary people carry heavy questions about "' + queryClean + '." Whether this season finds you encouraged or stretched thin, God’s Word meets us gently right where we stand. ';
    } else if (tone === 'Scholarly & Expository') {
      open = 'To understand "' + queryClean + '" accurately, we must read Scripture in its historical, literary, and canonical setting rather than importing assumptions from modern culture. ';
    } else if (tone === 'Evangelistic & Urgent') {
      open = 'Few subjects touch the human heart more urgently than "' + queryClean + '." Eternity hangs not on vague wishes, but on how we respond to the living voice of God in Christ. ';
    } else {
      open = 'Pause for a moment and let the word "' + queryClean + '" settle quietly in your mind. Scripture invites us to slow down, listen deeply, and notice how God speaks directly into the texture of our days. ';
    }
    return open + 'Today, turning to ' + primaryRefLabel + ' for our ' + style.toLowerCase() + ' study with ' + audience.toLowerCase() + ', we discover one unifying truth: ' + bigIdea;
  }

  function buildConclusion(queryClean, bigIdea, audience, tone) {
    var closing = tone === 'Evangelistic & Urgent'
      ? 'Do not merely admire this truth from a distance—respond to Jesus Christ today with an open heart and surrendered faith.'
      : 'As we leave this study on "' + queryClean + '," let us move from hearing the Word to living it patiently, joyfully, and humbly before others.';
    return bigIdea + ' ' + closing + ' Designed especially for ' + audience.toLowerCase() + ', choose one simple step below to put into practice over the next seven days.';
  }

  function generateSermon(options) {
    var query = (options.query || '').trim();
    if (!query) query = 'Grace';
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

    var lengthMap = {
      devotional: '5-10 min',
      standard: '25-30 min',
      deep: '40-45 min'
    };

    var topicMatch = findBestTopic(query);
    var topic = topicMatch.score >= 3 ? topicMatch.topic : null;
    var corpusHits = searchCorpusVerses(query, 8);
    var lexicon = findMatchingLexicon(query, topic ? topic.lexicon : null);

    // Determine primary & supporting references
    var preferNiv = !!options.preferNiv;
    var primaryRefKey = topic ? topic.primaryRef : (corpusHits.length ? corpusHits[0].refKey : 'pro:3:5');
    var parsedPrimary = parseRefKey(primaryRefKey);
    var primaryRefLabel = formatRefLabel(primaryRefKey);
    var usedNiv = preferNiv && userImports && userImports.niv && userImports.niv[parsedPrimary.chapterKey] && userImports.niv[parsedPrimary.chapterKey][parsedPrimary.verse];
    var scriptureText = getVerseText(primaryRefKey, userImports, preferNiv) || getChapterVersesText(parsedPrimary.chapterKey, 3);

    var supportRefKeys = topic
      ? topic.supportRefs.slice()
      : corpusHits.slice(1, 6).map(function (h) { return h.refKey; });
    if (!supportRefKeys.length) supportRefKeys = ['psa:23:1', 'rom:8:28', 'php:4:7', 'jhn:14:27'];

    var bigIdea = topic
      ? topic.bigIdea
      : 'Viewed through the lens of ' + primaryRefLabel + ', "' + query + '" invites us to anchor our hearts in God’s unchanging character, Word, and redeeming grace in Jesus Christ.';

    var rawPoints = [];
    if (topic) {
      rawPoints = topic.points.map(function (p) {
        return {
          title: p.title,
          refKey: p.ref,
          refLabel: formatRefLabel(p.ref),
          verseText: getVerseText(p.ref, userImports, preferNiv),
          exposition: p.insight + (lengthKey === 'deep' ? ' Read alongside the wider canon, this passage shows how Old Testament covenant promise and New Testament fulfillment reinforce one another with remarkable unity.' : ''),
          application: p.application
        };
      });
    } else {
      // Custom phrase/word fallback built dynamically from corpus matches
      var candidates = corpusHits.length >= 2
        ? corpusHits.slice(0, 3)
        : [
            { refKey: primaryRefKey, refLabel: primaryRefLabel, text: scriptureText },
            { refKey: 'pro:3:5', refLabel: 'Proverbs 3:5', text: getVerseText('pro:3:5') },
            { refKey: 'rom:8:28', refLabel: 'Romans 8:28', text: getVerseText('rom:8:28') }
          ];
      var labels = [
        'What Scripture Reveals About ' + titleCase(query),
        'Understanding ' + titleCase(query) + ' in Christ',
        'Living Out ' + titleCase(query) + ' Daily'
      ];
      var apps = [
        'Reflect on this passage slowly today and write one sentence describing what it reveals about God’s heart.',
        'Bring your honest questions about "' + query + '" to Jesus in prayer and trust His faithfulness.',
        'Share one encouraging insight or act of service rooted in this truth with someone in your circle this week.'
      ];
      rawPoints = candidates.map(function (c, idx) {
        return {
          title: labels[idx] || ('Point ' + (idx + 1)),
          refKey: c.refKey,
          refLabel: c.refLabel,
          verseText: c.text,
          exposition: 'In ' + c.refLabel + ', God’s Word directly frames our understanding of "' + query + '." Notice how Scripture moves beyond abstract speculation into concrete promise and faithful discipleship.',
          application: apps[idx] || 'Apply this Scripture prayerfully in one relationship or decision this week.'
        };
      });
    }

    // For deep teaching, optionally add a 4th canonical point
    if (lengthKey === 'deep' && rawPoints.length < 4 && supportRefKeys[0]) {
      var extraRef = supportRefKeys.find(function (r) {
        return !rawPoints.some(function (pt) { return pt.refKey === r; });
      });
      if (extraRef) {
        rawPoints.push({
          title: 'Canonical Hope & Witness Moving Forward',
          refKey: extraRef,
          refLabel: formatRefLabel(extraRef),
          verseText: getVerseText(extraRef),
          exposition: 'Connecting this message to the wider arc of redemptive history reminds us that "' + query + '" finds its fullest clarity in Christ—who equips His church to embody hope until He returns.',
          application: 'Carry this truth beyond personal comfort into compassionate service and witness.'
        });
      }
    }

    if (lengthKey === 'devotional') {
      rawPoints = rawPoints.slice(0, 2);
    }

    var today = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
    var sermon = {
      id: 'sermon-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
      createdAt: new Date().toISOString(),
      query: query,
      title: pickTitle(query, topic, style),
      subtitle: (/^[aeiou]/i.test(style) ? 'An ' : 'A ') + style + ' Study on "' + titleCase(query) + '"  •  ' + primaryRefLabel,
      style: style,
      length: lengthKey,
      lengthLabel: lengthMap[lengthKey] || '25-30 min',
      audience: audience,
      tone: tone,
      preacher: preacher || 'Pastor / Study Leader',
      series: series || (topic ? topic.label : 'Topical Study'),
      date: today,
      primaryRefKey: primaryRefKey,
      primaryRefLabel: primaryRefLabel,
      translation: usedNiv ? 'NIV (Personal Import)' : 'KJV (Public Domain)',
      scriptureText: scriptureText,
      bigIdea: bigIdea,
      introduction: buildToneIntro(query, bigIdea, style, audience, tone, primaryRefLabel),
      wordStudy: incWordStudy && lexicon ? lexicon : null,
      commentaries: incCommentaries ? collectCommentaries(parsedPrimary.chapterKey, userImports) : [],
      points: rawPoints,
      illustration: incIllustrations
        ? (topic ? topic.illustration : 'Just as a compass needle steadily finds north regardless of how thick the fog grows, God’s Word keeps our perspective true whenever we examine "' + query + '" through the lens of Christ.')
        : '',
      conclusion: buildConclusion(query, bigIdea, audience, tone),
      actionSteps: [
        'Re-read ' + primaryRefLabel + ' twice this week, underlining one phrase that speaks directly to you.',
        'Pray honestly about one area where "' + query + '" challenges your current habits or attitude.',
        'Share one encouragement or truth from this message with a friend, family member, or small group.'
      ],
      questions: incQuestions
        ? (topic ? topic.questions.slice() : [
            'What stood out most to you in ' + primaryRefLabel + ' regarding "' + query + '"?',
            'Where do modern perspectives on "' + query + '" differ from the biblical vision?',
            'What concrete step of obedience is God inviting you to take this week?'
          ])
        : [],
      prayer: incPrayer
        ? 'Heavenly Father, thank You for speaking clearly through Your Word. As we reflect on ' + primaryRefLabel + ' and the truth of ' + query.toLowerCase() + ', open our hearts to receive Your grace, deepen our trust in Your promises, and strengthen us by Your Spirit to walk in humble obedience. Make us doers of the Word and faithful witnesses of Your love. In Jesus’ precious name we pray. Amen.'
        : '',
      supportRefs: supportRefKeys.map(formatRefLabel),
      customNotes: ''
    };

    return sermon;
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
    parseRefKey: parseRefKey,
    formatRefLabel: formatRefLabel,
    getVerseText: getVerseText,
    searchCorpusVerses: searchCorpusVerses
  };
})(typeof window !== 'undefined' ? window : globalThis);
