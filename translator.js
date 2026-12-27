/* Native, Free (Thought-for-Thought) Indian Language Sermon Translator
 * Special emphasis on authentic, pulpit-ready Telugu (తెలుగు) Christian register,
 * plus natural pastoral phrasing for Hindi, Tamil, Kannada, Malayalam, Bengali,
 * Marathi, Gujarati, Punjabi, Odia, and Urdu (RTL).
 *
 * Translation order (all 100% free options!):
 *  1. Configured Google Gemini AI (free tier key) -> richest native thought-for-thought preaching translation
 *  2. Free Google Translate gtx endpoint (no key needed) -> far smoother Telugu/Indic phrasing than MyMemory
 *  3. Free MyMemory API fallback (no key needed) -> backup if primary endpoint is blocked
 */
(function (global) {
  'use strict';

  var LANGUAGES = [
    { code: 'en', name: 'English', native: 'English (Original)', rtl: false },
    { code: 'te', name: 'Telugu', native: 'తెలుగు (Telugu)', rtl: false },
    { code: 'hi', name: 'Hindi', native: 'हिन्दी (Hindi)', rtl: false },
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

  /* Localized structural UI labels for the 30-Minute Sermon Outline */
  var UI_LABELS = {
    en: {
      outlineSuffix: 'MINUTE SERMON OUTLINE', primaryText: 'Primary Text', supporting: 'Supporting',
      movement: 'Movement', scriptureFocus: 'Scripture Focus', pacing: 'Pacing',
      primaryReading: 'PRIMARY READING', bigIdea: 'Big Idea',
      minutes: 'Minutes', minShort: 'min', intro: 'Introduction', conclusion: 'Conclusion',
      discussion: 'Discussion Questions', closingPrayer: 'Closing Prayer', wordStudy: 'Word Study',
      commentaries: 'Commentary Perspectives', illustration: 'Sermon Illustration', notes: 'Additional Preacher Notes'
    },
    te: {
      outlineSuffix: 'నిమిషాల ప్రసంగ రూపరేఖ', primaryText: 'ప్రధాన వాక్యం', supporting: 'సహాయక వాక్యాలు',
      movement: 'భాగం', scriptureFocus: 'వాక్య ఆధారం', pacing: 'సమయం',
      primaryReading: 'ప్రధాన వాక్య భాగం', bigIdea: 'కేంద్ర సత్యం',
      minutes: 'నిమిషాలు', minShort: 'నిమి', intro: 'ఉపోద్ఘాతం', conclusion: 'ముగింపు',
      discussion: 'ధ్యాన ప్రశ్నలు', closingPrayer: 'ముగింపు ప్రార్థన', wordStudy: 'పద అధ్యయనం',
      commentaries: 'వ్యాఖ్యాన దృక్కోణాలు', illustration: 'ఉదాహరణ', notes: 'బోధకుని గమనికలు'
    },
    hi: {
      outlineSuffix: 'मिनट उपदेश रूपरेखा', primaryText: 'मुख्य पाठ', supporting: 'सहायक वचन',
      movement: 'भाग', scriptureFocus: 'वचन आधार', pacing: 'समय',
      primaryReading: 'मुख्य वचन पाठ', bigIdea: 'मुख्य विचार',
      minutes: 'मिनट', minShort: 'मि.', intro: 'भूमिका', conclusion: 'निष्कर्ष',
      discussion: 'चर्चा प्रश्न', closingPrayer: 'समापन प्रार्थना', wordStudy: 'शब्द अध्ययन',
      commentaries: 'टीका दृष्टिकोण', illustration: 'दृष्टांत', notes: 'प्रचारक टिप्पणी'
    },
    ta: {
      outlineSuffix: 'நிமிட பிரசங்க வடிவம்', primaryText: 'முதன்மை வசனம்', supporting: 'துணை வசனங்கள்',
      movement: 'பகுதி', scriptureFocus: 'வசன ஆதாரம்', pacing: 'நேரம்',
      primaryReading: 'முதன்மை வேத வாசிப்பு', bigIdea: 'மையக் கருத்து',
      minutes: 'நிமிடங்கள்', minShort: 'நிமி', intro: 'அறிமுகம்', conclusion: 'முடிவுரை',
      discussion: 'சிந்தனைக் கேள்விகள்', closingPrayer: 'நிறைவு ஜெபம்', wordStudy: 'சொல் ஆய்வு',
      commentaries: 'விளக்கவுரைகள்', illustration: 'உதாரணம்', notes: 'பிரசங்கியார் குறிப்புகள்'
    },
    kn: {
      outlineSuffix: 'ನಿಮಿಷಗಳ ಪ್ರಸಂಗ ರೂಪರೇಖೆ', primaryText: 'ಮುಖ್ಯ ವಾಕ್ಯ', supporting: 'ಪೂರಕ ವಾಕ್ಯಗಳು',
      movement: 'ಭಾಗ', scriptureFocus: 'ವಾಕ್ಯಾಧಾರ', pacing: 'ಸಮಯ',
      primaryReading: 'ಮುಖ್ಯ ವಾಕ್ಯಭಾಗ', bigIdea: 'ಕೇಂದ್ರ ಸತ್ಯ',
      minutes: 'ನಿಮಿಷಗಳು', minShort: 'ನಿಮಿ', intro: 'ಪೀಠಿಕೆ', conclusion: 'ಮುಕ್ತಾಯ',
      discussion: 'ಚರ್ಚಾ ಪ್ರಶ್ನೆಗಳು', closingPrayer: 'ಮುಕ್ತಾಯ ಪ್ರಾರ್ಥನೆ', wordStudy: 'ಪದ ಅಧ್ಯಯನ',
      commentaries: 'ವ್ಯಾಖ್ಯಾನಗಳು', illustration: 'ಉದಾಹರಣೆ', notes: 'ಬೋಧಕರ ಟಿಪ್ಪಣಿಗಳು'
    },
    ml: {
      outlineSuffix: 'മിനിറ്റ് പ്രസംഗ രൂപരേഖ', primaryText: 'പ്രധാന വാക്യം', supporting: 'സഹായ വാക്യങ്ങൾ',
      movement: 'ഭാഗം', scriptureFocus: 'തിരുവചന ആധാരം', pacing: 'സമയം',
      primaryReading: 'പ്രധാന വചനഭാഗം', bigIdea: 'കേന്ദ്ര ആശയം',
      minutes: 'മിനിറ്റ്', minShort: 'മിനി', intro: 'ആമുഖം', conclusion: 'ഉപസംഹാരം',
      discussion: 'ചർച്ചാ ചോദ്യങ്ങൾ', closingPrayer: 'സമാപന പ്രാർത്ഥന', wordStudy: 'പദ പഠനം',
      commentaries: 'വ്യാഖ്യാനങ്ങൾ', illustration: 'ഉദാഹരണം', notes: 'പ്രസംഗകന്റെ കുറിപ്പുകൾ'
    }
  };

  /* Telugu pulpit book names & native church terminology guide */
  var CHURCH_REGISTER_GUIDES = {
    te: 'CRITICAL TELUGU PREACHING RULES (Follow strictly for truly native, heart-touching Andhra/Telangana church Telugu):\n' +
        '- Perform a FREE, THOUGHT-FOR-THOUGHT (dynamic equivalence) translation — NEVER literal word-for-word English structure.\n' +
        '- Sound like an experienced, warm Telugu pastor preaching from the pulpit (natural SOV cadence, expressive clarity, respectful address like "మనం" / "మీరు" / "ప్రియులారా").\n' +
        '- Use authentic BSI Telugu Bible / church vocabulary:\n' +
        '  grace = కృప | faith = విశ్వాసం | salvation = రక్షణ | gospel = సువార్త | forgiveness = క్షమాపణ | mercy = దయ / కరుణ | ' +
        'prayer = ప్రార్థన | Holy Spirit = పరిశుద్ధాత్మ | eternal life = నిత్యజీవం | hope = నిరీక్షణ | peace = శాంతి | joy = ఆనందం | ' +
        'cross = సిలువ | resurrection = పునరుత్థానం | repentance = పశ్చాత్తాపం | righteousness = నీతి | sin = పాపం | ' +
        'humility = వినయం / దీనత్వం | obedience = విధేయత | fellowship = సహవాసం | church = సంఘం | blessing = ఆశీర్వాదం / దీవెన | ' +
        'Word of God = దేవుని వాక్యం | worship = ఆరాధన | praise = స్తుతి | testimony = సాక్ష్యం | bondage/slavery = దాస్యం | freedom = స్వాతంత్ర్యం.\n' +
        '- Use standard Telugu Bible book names inside reference strings where natural (ఆదికాండము, నిర్గమకాండము, కీర్తనలు, సామెతలు, యెషయా, మత్తయి, మార్కు, లూకా, యోహాను, అపొస్తలుల కార్యములు, రోమీయులకు, 1/2 కొరింథీయులకు, గలతీయులకు, ఎఫెసీయులకు, ఫిలిప్పీయులకు, కొలొస్సయులకు, హెబ్రీయులకు, యాకోబు, 1/2 పేతురు, ప్రకటన గ్రంథము).\n' +
        '- Translate outline bullet labels naturally into Telugu pulpit phrases (e.g., "Core Truth" -> "ప్రధాన సత్యం", "Life Application" -> "జీవిత అన్వయం", "Scripture Connection" -> "వాక్య అనుసంధానం", "Call to Worship" -> "ఆరాధనకు పిలుపు", "Call to Action" -> "ఆచరణ పిలుపు", "Transition" -> "తదుపరి భాగం").',
    hi: 'FREE, IDIOMATIC HINDI CHURCH REGISTER: Use warm, natural North Indian church Hindi (कृपा, विश्वास, उद्धार, सुसमाचार, क्षमा, दया, प्रार्थना, पवित्र आत्मा, अनन्त जीवन, आशा, शांति, क्रूस, पुनरुत्थान, पश्चात्ताप, धार्मिकता, नम्रता, आज्ञाकारिता, कलीसिया, परमेश्वर का वचन, जीवन में लागू करना). Avoid stiff literal phrasing.',
    ta: 'FREE, IDIOMATIC TAMIL CHURCH REGISTER: Use natural, reverent BSI Tamil Bible / pulpit phrasing (கிருபை, விசுவாசம், இரட்சிப்பு, நற்செய்தி, மன்னிப்பு, இரக்கம், ஜெபம், பரிசுத்த ஆவியானவர், நித்திய ஜீவன், நம்பிக்கை, சமாதானம், சிலுவை, உயிர்த்தெழுதல், மனந்திரும்புதல், நீதி, தாழ்மை, கீழ்ப்படிதல், திருச்சபை, தேவ வார்த்தை). Avoid awkward literal word order.',
    kn: 'FREE, IDIOMATIC KANNADA CHURCH REGISTER: Use warm, natural Karnataka church Kannada (ಕೃಪೆ, ನಂಬಿಕೆ, ರಕ್ಷಣೆ, ಸುವಾರ್ತೆ, ಕ್ಷಮೆ, ಕರುಣೆ, ಪ್ರಾರ್ಥನೆ, ಪವಿತ್ರಾತ್ಮ, ನಿತ್ಯಜೀವ, ನಿರೀಕ್ಷೆ, ಶಾಂತಿ, ಶಿಲುಬೆ, ಪುನರುತ್ಥಾನ, ಪಶ್ಚಾತ್ತಾಪ, ನೀತಿ, ವಿನಯ, ವಿಧೇಯತೆ, ಸಭೆ, ದೇವರ ವಾಕ್ಯ).',
    ml: 'FREE, IDIOMATIC MALAYALAM CHURCH REGISTER: Use natural, reverent Kerala church Malayalam (കൃപ, വിശ്വാസം, രക്ഷ, സുവിശേഷം, ക്ഷമ, കരുണ, പ്രാർത്ഥന, പരിശുദ്ധാത്മാവ്, നിത്യജീവൻ, പ്രത്യാശ, സമാധാനം, കുരിശ്, പുനരുത്ഥാനം, മാനസാന്തരം, നീതി, താഴ്മ, അനുസരണം, സഭ, ദൈവവചനം).'
  };

  /* Quick native church-term polish for free MT outputs (especially Telugu!) */
  function polishNativeChurchTerms(text, code) {
    var s = String(text || '').trim();
    if (!s) return s;
    if (code === 'te') {
      var fixes = [
        [/\bBig Idea\b/gi, 'కేంద్ర సత్యం'],
        [/Core Truth/gi, 'ప్రధాన సత్యం'],
        [/Life Application/gi, 'జీవిత అన్వయం'],
        [/Scripture Connection/gi, 'వాక్య అనుసంధానం'],
        [/Call to Worship/gi, 'ఆరాధనకు పిలుపు'],
        [/Call to Action/gi, 'ఆచరణ పిలుపు'],
        [/Summary Verdict/gi, 'సారాంశ సత్యం'],
        [/Context & Setting/gi, 'వాక్య సందర్భం'],
        [/Transition/gi, 'తదుపరి భాగం'],
        [/గ్రేస్/g, 'కృప'],
        [/హోలీ స్పిరిట్/g, 'పరిశుద్ధాత్మ'],
        [/పునరుజ్జీవనం/g, 'పునరుత్థానం'],
        [/స్వరము|శుభవార్త/g, 'సువార్త'],
        [/ప్రియమైన దేవుడు/g, 'పరలోకపు తండ్రీ'],
        [/ఆమెన్\./g, 'ఆమేన్.'],
        [/ప్రార్థన చేయండి\./g, 'ప్రార్థించుదాం.'],
        [/ప్రార్థించండి:/g, 'ప్రార్థన:'],
        [/జీవ అనువర్తనం/g, 'జీవిత అన్వయం'],
        [/ప్రధాన ఆలోచన|పెద్ద ఆలోచన|గొప్ప ఆలోచన/g, 'కేంద్ర సత్యం'],
        [/మౌలిక సత్యం/g, 'ప్రధాన సత్యం'],
        [/బైబిల్/g, 'బైబిల్'],
        [/దైవ సేవకుడు/g, 'బోధకుడు'],
        [/ప్రియమైన స్నేహితులారా/g, 'ప్రియులారా']
      ];
      fixes.forEach(function (pair) { s = s.replace(pair[0], pair[1]); });
    }
    return s;
  }

  function getLangInfo(code) {
    return LANGUAGES.find(function (l) { return l.code === code; }) || LANGUAGES[0];
  }

  function getUiLabels(code) {
    return UI_LABELS[code] || UI_LABELS.en;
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
      scriptureText: (sermon.scriptureText || '').slice(0, 1400),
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
    var p = function (v) { return polishNativeChurchTerms(v, langInfo.code); };

    clone.lang = langInfo.code;
    clone.langName = langInfo.name;
    clone.langNative = langInfo.native;
    clone.isRtl = !!langInfo.rtl;
    clone.uiLabels = getUiLabels(langInfo.code);

    if (tr.title) clone.title = p(tr.title);
    if (tr.subtitle) clone.subtitle = p(tr.subtitle);
    if (tr.bigIdea) clone.bigIdea = p(tr.bigIdea);
    if (tr.introTitle) clone.introTitle = p(tr.introTitle);
    if (tr.scriptureText) clone.scriptureText = p(tr.scriptureText);
    if (Array.isArray(tr.introBullets) && tr.introBullets.length) {
      clone.introBullets = tr.introBullets.map(function (b) { return { label: p(b.label), text: p(b.text) }; });
    }
    if (Array.isArray(tr.points) && tr.points.length) {
      clone.points = clone.points.map(function (orig, idx) {
        var tp = tr.points[idx];
        if (!tp) return orig;
        return Object.assign({}, orig, {
          title: tp.title ? p(tp.title) : orig.title,
          verseText: tp.verseText ? p(tp.verseText) : orig.verseText,
          supportVerseText: tp.supportVerseText ? p(tp.supportVerseText) : orig.supportVerseText,
          bullets: Array.isArray(tp.bullets) && tp.bullets.length
            ? tp.bullets.map(function (b) { return { label: p(b.label), text: p(b.text) }; })
            : orig.bullets
        });
      });
    }
    if (tr.conclusionTitle) clone.conclusionTitle = p(tr.conclusionTitle);
    if (tr.conclusionVerseText) clone.conclusionVerseText = p(tr.conclusionVerseText);
    if (Array.isArray(tr.conclusionBullets) && tr.conclusionBullets.length) {
      clone.conclusionBullets = tr.conclusionBullets.map(function (b) { return { label: p(b.label), text: p(b.text) }; });
    }
    if (tr.illustration) clone.illustration = p(tr.illustration);
    if (Array.isArray(tr.questions) && tr.questions.length) clone.questions = tr.questions.map(p);
    if (tr.prayer) clone.prayer = p(tr.prayer);

    if (clone.pacing && Array.isArray(clone.pacing.tableRows)) {
      var rows = clone.pacing.tableRows;
      if (rows[0]) rows[0].movement = clone.introTitle || rows[0].movement;
      (clone.points || []).forEach(function (pt, i) {
        if (rows[i + 1]) rows[i + 1].movement = (i + 1) + '. ' + String(pt.title || '').replace(/^\d+\.\s*/, '');
      });
      if (rows.length >= 2) rows[rows.length - 1].movement = clone.conclusionTitle || rows[rows.length - 1].movement;
    }
    return clone;
  }

  function translateViaAI(sermon, langInfo, apiSettings) {
    var payload = extractTranslatablePayload(sermon);
    var registerGuide = CHURCH_REGISTER_GUIDES[langInfo.code] || (
      'Perform a FREE, THOUGHT-FOR-THOUGHT (dynamic equivalence) translation into warm, natural, native ' +
      langInfo.name + ' (' + langInfo.native + ') as spoken by a native pastor from the pulpit. ' +
      'Avoid stiff literal word-for-word translation; use reverent, idiomatic Christian vocabulary familiar to ' + langInfo.name + ' churches.'
    );
    var prompt = 'You are a native ' + langInfo.name + '-speaking pastor and Bible translator.\n\n' +
      registerGuide + '\n\n' +
      'Translate the JSON string VALUES below faithfully in meaning and naturally in idiom — it must read as though originally written in ' + langInfo.name + ', NEVER like machine translation.\n' +
      'Preserve the EXACT JSON structure and keys. Return valid JSON ONLY.\n\n' +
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
          generationConfig: { temperature: 0.45, responseMimeType: 'application/json' }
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
            { role: 'system', content: 'You are a native pastor & Bible translator specializing in warm, idiomatic, free thought-for-thought sermon translation. Return pure JSON only.' },
            { role: 'user', content: prompt }
          ],
          temperature: 0.45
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
      return { sermon: applyTranslatedPayload(sermon, trObj, langInfo), engine: isGemini ? 'Gemini AI (Native Free Translation)' : 'AI API (Native)' };
    });
  }

  /* Primary free no-key translator: Google Translate gtx (much smoother Telugu & Indic phrasing!) */
  function translateChunkGoogleFree(text, targetCode) {
    var clean = String(text || '').trim();
    if (!clean) return Promise.resolve('');
    var url = 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=' +
      encodeURIComponent(targetCode) + '&dt=t&q=' + encodeURIComponent(clean);
    return fetch(url)
      .then(function (r) { if (!r.ok) throw new Error('gtx HTTP ' + r.status); return r.json(); })
      .then(function (data) {
        if (!Array.isArray(data) || !Array.isArray(data[0])) throw new Error('bad gtx response');
        return data[0].map(function (seg) { return seg && seg[0] ? seg[0] : ''; }).join('').trim();
      });
  }

  /* Backup free no-key translator: MyMemory */
  function translateChunkMyMemory(text, targetCode) {
    var clean = String(text || '').trim();
    if (!clean) return Promise.resolve('');
    var url = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(clean.slice(0, 480)) + '&langpair=en|' + encodeURIComponent(targetCode);
    return fetch(url)
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (d) {
        if (d && d.responseData && d.responseData.translatedText) return d.responseData.translatedText;
        return clean;
      })
      .catch(function () { return clean; });
  }

  function translateChunkBestFree(text, targetCode) {
    return translateChunkGoogleFree(text, targetCode)
      .catch(function () { return translateChunkMyMemory(text, targetCode); });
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
    payload.questions.forEach(function (q, qi) {
      queue(function () { return q; }, function (v) { payload.questions[qi] = v; });
    });
    queue(function () { return payload.prayer; }, function (v) { payload.prayer = v; });

    var done = 0;
    var total = tasks.length || 1;
    function runBatch(idx) {
      if (idx >= tasks.length) return Promise.resolve();
      var slice = tasks.slice(idx, idx + 5);
      return Promise.all(slice.map(function (t) {
        return translateChunkBestFree(t.text, langInfo.code).then(function (res) {
          t.set(res);
          done++;
          if (onProgress) onProgress(done, total);
        });
      })).then(function () { return runBatch(idx + 5); });
    }

    return runBatch(0).then(function () {
      return { sermon: applyTranslatedPayload(sermon, payload, langInfo), engine: 'Free Native Polish (Tip: add free Gemini key for richest Telugu sermon prose!)' };
    });
  }

  function translateSermon(baseSermon, targetCode, apiSettings, onProgress) {
    var langInfo = getLangInfo(targetCode);
    if (targetCode === 'en') {
      var restored = JSON.parse(JSON.stringify(baseSermon));
      restored.lang = 'en';
      restored.langName = 'English';
      restored.isRtl = false;
      restored.uiLabels = UI_LABELS.en;
      return Promise.resolve({ sermon: restored, engine: 'Original' });
    }
    if (apiSettings && apiSettings.aiKey) {
      return translateViaAI(baseSermon, langInfo, apiSettings).catch(function () {
        return translateViaFreeApi(baseSermon, langInfo, onProgress);
      });
    }
    return translateViaFreeApi(baseSermon, langInfo, onProgress);
  }

  global.SERMON_TRANSLATOR = {
    LANGUAGES: LANGUAGES,
    UI_LABELS: UI_LABELS,
    getLangInfo: getLangInfo,
    getUiLabels: getUiLabels,
    polishNativeChurchTerms: polishNativeChurchTerms,
    translateSermon: translateSermon
  };
})(typeof window !== 'undefined' ? window : globalThis);
