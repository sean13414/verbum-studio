/* Indian Language Sermon Translator
 * Supports 11 major Indian languages: Hindi, Telugu, Tamil, Kannada, Malayalam,
 * Bengali, Marathi, Gujarati, Punjabi, Odia, and Urdu (RTL).
 *
 * Uses your configured Google Gemini / OpenAI key when available for natural,
 * pastoral-quality translation in a single JSON call.
 * Falls back automatically to the free MyMemory Translation API (no key required)
 * so translation works immediately for every user online.
 */
(function (global) {
  'use strict';

  var LANGUAGES = [
    { code: 'en', name: 'English', native: 'English (Original)', rtl: false },
    { code: 'hi', name: 'Hindi', native: 'हिन्दी (Hindi)', rtl: false },
    { code: 'te', name: 'Telugu', native: 'తెలుగు (Telugu)', rtl: false },
    { code: 'ta', name: 'Tamil', native: 'தமிழ் (Tamil)', rtl: false },
    { code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ (Kannada)', rtl: false },
    { code: 'ml', name: 'Malayalam', native: 'മലയാളം (Malayalam)', rtl: false },
    { code: 'bn', name: 'Bengali', native: 'বাংলা (Bengali)', rtl: false },
    { code: 'mr', name: 'Marathi', native: 'मराठी (Marathi)', rtl: false },
    { code: 'gu', name: 'Gujarati', native: 'ગુજરાતી (Gujarati)', rtl: false },
    { code: 'pa', name: 'Punjabi', native: 'ਪੰਜਾਬੀ (Punjabi)', rtl: false },
    { code: 'or', name: 'Odia', native: 'ଓଡ଼ିଆ (Odia)', rtl: false },
    { code: 'ur', name: 'Urdu', native: 'اردو (Urdu)', rtl: true }
  ];

  function getLangInfo(code) {
    return LANGUAGES.find(function (l) { return l.code === code; }) || LANGUAGES[0];
  }

  function extractTranslatablePayload(sermon) {
    return {
      title: sermon.title || '',
      subtitle: sermon.subtitle || '',
      bigIdea: sermon.bigIdea || '',
      introTitle: sermon.introTitle || '',
      introBullets: (sermon.introBullets || []).map(function (b) { return { label: b.label, text: b.text }; }),
      points: (sermon.points || []).map(function (p) {
        return {
          title: p.title || '',
          verseText: p.verseText || '',
          supportVerseText: p.supportVerseText || '',
          bullets: (p.bullets || []).map(function (b) { return { label: b.label, text: b.text }; })
        };
      }),
      scriptureText: (sermon.scriptureText || '').slice(0, 1200),
      conclusionTitle: sermon.conclusionTitle || '',
      conclusionVerseText: sermon.conclusionVerseText || '',
      conclusionBullets: (sermon.conclusionBullets || []).map(function (b) { return { label: b.label, text: b.text }; }),
      illustration: sermon.illustration || '',
      questions: sermon.questions || [],
      prayer: sermon.prayer || ''
    };
  }

  function applyTranslatedPayload(baseSermon, tr, langInfo) {
    var clone = JSON.parse(JSON.stringify(baseSermon));
    clone.lang = langInfo.code;
    clone.langName = langInfo.name;
    clone.langNative = langInfo.native;
    clone.isRtl = !!langInfo.rtl;

    if (tr.title) clone.title = tr.title;
    if (tr.subtitle) clone.subtitle = tr.subtitle;
    if (tr.bigIdea) clone.bigIdea = tr.bigIdea;
    if (tr.introTitle) clone.introTitle = tr.introTitle;
    if (tr.scriptureText) clone.scriptureText = tr.scriptureText;
    if (Array.isArray(tr.introBullets) && tr.introBullets.length) clone.introBullets = tr.introBullets;
    if (Array.isArray(tr.points) && tr.points.length) {
      clone.points = clone.points.map(function (orig, idx) {
        var tp = tr.points[idx];
        if (!tp) return orig;
        return Object.assign({}, orig, {
          title: tp.title || orig.title,
          verseText: tp.verseText || orig.verseText,
          supportVerseText: tp.supportVerseText || orig.supportVerseText,
          bullets: Array.isArray(tp.bullets) && tp.bullets.length ? tp.bullets : orig.bullets
        });
      });
    }
    if (tr.conclusionTitle) clone.conclusionTitle = tr.conclusionTitle;
    if (tr.conclusionVerseText) clone.conclusionVerseText = tr.conclusionVerseText;
    if (Array.isArray(tr.conclusionBullets) && tr.conclusionBullets.length) clone.conclusionBullets = tr.conclusionBullets;
    if (tr.illustration) clone.illustration = tr.illustration;
    if (Array.isArray(tr.questions) && tr.questions.length) clone.questions = tr.questions;
    if (tr.prayer) clone.prayer = tr.prayer;

    // Update pacing overview movement titles to match translated headings
    if (clone.pacing && Array.isArray(clone.pacing.tableRows)) {
      var rows = clone.pacing.tableRows;
      if (rows[0]) rows[0].movement = clone.introTitle || rows[0].movement;
      (clone.points || []).forEach(function (p, i) {
        if (rows[i + 1]) rows[i + 1].movement = (i + 1) + '. ' + String(p.title || '').replace(/^\d+\.\s*/, '');
      });
      if (rows.length >= 2) rows[rows.length - 1].movement = clone.conclusionTitle || rows[rows.length - 1].movement;
    }
    return clone;
  }

  function translateViaAI(sermon, langInfo, apiSettings) {
    var payload = extractTranslatablePayload(sermon);
    var prompt = 'Translate the following Christian sermon outline JSON faithfully into natural, warm, church-ready ' +
      langInfo.name + ' (' + langInfo.native + '). Use reverent biblical/pastoral vocabulary familiar to ' + langInfo.name + '-speaking congregations. ' +
      'Preserve the EXACT JSON structure and keys; translate ONLY the string values. Return valid JSON ONLY.\n\n' +
      JSON.stringify(payload);

    var endpoint = (apiSettings.aiEndpoint || '').trim();
    var isGemini = !endpoint || /generativelanguage\.googleapis\.com/i.test(endpoint) || /^gemini/i.test(apiSettings.aiModel || '');

    var req;
    if (isGemini) {
      var model = apiSettings.aiModel && /gemini/i.test(apiSettings.aiModel) ? apiSettings.aiModel : 'gemini-2.0-flash';
      var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(apiSettings.aiKey);
      req = fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.3, responseMimeType: 'application/json' }
        })
      }).then(function (r) { if (!r.ok) throw new Error('Gemini HTTP ' + r.status); return r.json(); })
        .then(function (d) {
          return d.candidates && d.candidates[0] && d.candidates[0].content && d.candidates[0].content.parts && d.candidates[0].content.parts[0] && d.candidates[0].content.parts[0].text;
        });
    } else {
      req = fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + apiSettings.aiKey },
        body: JSON.stringify({
          model: apiSettings.aiModel || 'gpt-4o-mini',
          messages: [
            { role: 'system', content: 'You are an expert Christian Bible & sermon translator. Return pure JSON only.' },
            { role: 'user', content: prompt }
          ],
          temperature: 0.3
        })
      }).then(function (r) { if (!r.ok) throw new Error('AI HTTP ' + r.status); return r.json(); })
        .then(function (d) {
          return d.choices && d.choices[0] && d.choices[0].message && d.choices[0].message.content;
        });
    }

    return req.then(function (text) {
      if (!text) throw new Error('Empty translation response');
      var clean = String(text).replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
      var trObj = JSON.parse(clean);
      return { sermon: applyTranslatedPayload(sermon, trObj, langInfo), engine: isGemini ? 'Gemini AI' : 'AI API' };
    });
  }

  /* Free no-key fallback via MyMemory Translation API (CORS-enabled) */
  function translateChunkFree(text, targetCode) {
    var clean = String(text || '').trim();
    if (!clean) return Promise.resolve('');
    // MyMemory caps requests ~480 chars nicely
    var snippet = clean.slice(0, 480);
    var url = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(snippet) + '&langpair=en|' + encodeURIComponent(targetCode);
    return fetch(url)
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (d) {
        if (d && d.responseData && d.responseData.translatedText) return d.responseData.translatedText;
        return clean;
      })
      .catch(function () { return clean; });
  }

  function translateViaFreeApi(sermon, langInfo, onProgress) {
    var payload = extractTranslatablePayload(sermon);
    var tasks = [];
    function queue(getter, setter) {
      var val = getter();
      if (val && String(val).trim()) tasks.push({ text: String(val), set: setter });
    }

    queue(function () { return payload.title; }, function (v) { payload.title = v; });
    queue(function () { return payload.bigIdea; }, function (v) { payload.bigIdea = v; });
    queue(function () { return payload.introTitle; }, function (v) { payload.introTitle = v; });
    queue(function () { return payload.scriptureText; }, function (v) { payload.scriptureText = v; });
    payload.introBullets.forEach(function (b) {
      queue(function () { return b.label; }, function (v) { b.label = v; });
      queue(function () { return b.text; }, function (v) { b.text = v; });
    });
    payload.points.forEach(function (p) {
      queue(function () { return p.title; }, function (v) { p.title = v; });
      queue(function () { return p.verseText; }, function (v) { p.verseText = v; });
      queue(function () { return p.supportVerseText; }, function (v) { p.supportVerseText = v; });
      p.bullets.forEach(function (b) {
        queue(function () { return b.label; }, function (v) { b.label = v; });
        queue(function () { return b.text; }, function (v) { b.text = v; });
      });
    });
    queue(function () { return payload.conclusionTitle; }, function (v) { payload.conclusionTitle = v; });
    queue(function () { return payload.conclusionVerseText; }, function (v) { payload.conclusionVerseText = v; });
    payload.conclusionBullets.forEach(function (b) {
      queue(function () { return b.label; }, function (v) { b.label = v; });
      queue(function () { return b.text; }, function (v) { b.text = v; });
    });
    queue(function () { return payload.prayer; }, function (v) { payload.prayer = v; });

    var done = 0;
    var total = tasks.length || 1;
    // Run in small parallel batches (4 at a time) for speed without flooding API
    function runBatch(idx) {
      if (idx >= tasks.length) return Promise.resolve();
      var slice = tasks.slice(idx, idx + 4);
      return Promise.all(slice.map(function (t) {
        return translateChunkFree(t.text, langInfo.code).then(function (res) {
          t.set(res);
          done++;
          if (onProgress) onProgress(done, total);
        });
      })).then(function () {
        return runBatch(idx + 4);
      });
    }

    return runBatch(0).then(function () {
      return { sermon: applyTranslatedPayload(sermon, payload, langInfo), engine: 'Free Online Translator' };
    });
  }

  function translateSermon(baseSermon, targetCode, apiSettings, onProgress) {
    var langInfo = getLangInfo(targetCode);
    if (targetCode === 'en') {
      var restored = JSON.parse(JSON.stringify(baseSermon));
      restored.lang = 'en';
      restored.langName = 'English';
      restored.isRtl = false;
      return Promise.resolve({ sermon: restored, engine: 'Original' });
    }
    if (apiSettings && apiSettings.aiKey) {
      return translateViaAI(baseSermon, langInfo, apiSettings).catch(function () {
        // Fallback seamlessly if Gemini key hits quota or error
        return translateViaFreeApi(baseSermon, langInfo, onProgress);
      });
    }
    return translateViaFreeApi(baseSermon, langInfo, onProgress);
  }

  global.SERMON_TRANSLATOR = {
    LANGUAGES: LANGUAGES,
    getLangInfo: getLangInfo,
    translateSermon: translateSermon
  };
})(typeof window !== 'undefined' ? window : globalThis);
