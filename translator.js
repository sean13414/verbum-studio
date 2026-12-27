/* Native, Free (Thought-for-Thought) Indian Language Sermon Translator
 * Special emphasis on authentic, pulpit-ready Telugu (తెలుగు) Christian register,
 * rewriting English words, Bible book names, and literal structures into natural,
 * native, free thought-for-thought preaching prose.
 *
 * Translation order:
 *  1. Configured Google Gemini AI (free tier key) -> true native thought-for-thought preaching translation
 *     (tries gemini-2.5-flash, falls back to gemini-2.0-flash if 404; reports errors transparently)
 *  2. Free Google Translate gtx endpoint (no key needed) + native church polish & full English->Telugu rewrite
 *  3. Free MyMemory API fallback (no key needed) + native church polish & full English->Telugu rewrite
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

  /* Complete localized structural UI labels for the 30-Minute Sermon Outline */
  var UI_LABELS = {
    en: {
      outlineSuffix: 'MINUTE SERMON OUTLINE', primaryText: 'Primary Text', supporting: 'Supporting',
      movement: 'Movement', scriptureFocus: 'Scripture Focus', pacing: 'Pacing',
      primaryReading: 'PRIMARY READING', bigIdea: 'Big Idea',
      minutes: 'Minutes', minShort: 'min', intro: 'Introduction', conclusion: 'Conclusion',
      discussion: 'Discussion Questions', closingPrayer: 'Closing Prayer', wordStudy: 'Word Study',
      commentaries: 'Commentary Perspectives', illustration: 'Sermon Illustration', notes: 'Additional Preacher Notes',
      optional: 'Optional', studyDesk: 'Study Desk', smallGroup: 'Small Group', benediction: 'Benediction',
      crossRefsLabel: 'Cross-References (tap to read):',
      notesPlaceholder: 'Add personal stories, local announcements, or delivery cues (included in PDF download)...',
      applicationLabel: 'Application', transTag: ''
    },
    te: {
      outlineSuffix: 'నిమిషాల ప్రసంగ రూపరేఖ', primaryText: 'ప్రధాన వాక్యం', supporting: 'సహాయక వాక్యాలు',
      movement: 'భాగం', scriptureFocus: 'వాక్య ఆధారం', pacing: 'సమయం',
      primaryReading: 'ప్రధాన వాక్య భాగం', bigIdea: 'కేంద్ర సత్యం',
      minutes: 'నిమిషాలు', minShort: 'నిమి', intro: 'ఉపోద్ఘాతం', conclusion: 'ముగింపు',
      discussion: 'ధ్యాన ప్రశ్నలు', closingPrayer: 'ముగింపు ప్రార్థన', wordStudy: 'పద అధ్యయనం',
      commentaries: 'వ్యాఖ్యాన దృక్కోణాలు', illustration: 'ఉదాహరణ', notes: 'బోధకుని అదనపు గమనికలు',
      optional: 'ఐచ్ఛికం', studyDesk: 'అధ్యయన భాగం', smallGroup: 'చిన్న సమూహం', benediction: 'ఆశీర్వాద ప్రార్థన',
      crossRefsLabel: 'అనుబంధ వాక్యాలు (చదవడానికి నొక్కండి):',
      notesPlaceholder: 'మీ స్వంత అనుభవాలు, సంఘ ప్రకటనలు లేదా ప్రసంగ సూచనలు ఇక్కడ వ్రాయండి...',
      applicationLabel: 'జీవిత అన్వయం', transTag: 'తెలుగు అనువాదం'
    },
    hi: {
      outlineSuffix: 'मिनट उपदेश रूपरेखा', primaryText: 'मुख्य पाठ', supporting: 'सहायक वचन',
      movement: 'भाग', scriptureFocus: 'वचन आधार', pacing: 'समय',
      primaryReading: 'मुख्य वचन पाठ', bigIdea: 'मुख्य विचार',
      minutes: 'मिनट', minShort: 'मि.', intro: 'भूमिका', conclusion: 'निष्कर्ष',
      discussion: 'चर्चा प्रश्न', closingPrayer: 'समापन प्रार्थना', wordStudy: 'शब्द अध्ययन',
      commentaries: 'टीका दृष्टिकोण', illustration: 'दृष्टांत', notes: 'प्रचारक टिप्पणी',
      optional: 'वैकल्पिक', studyDesk: 'अध्ययन भाग', smallGroup: 'छोटा समूह', benediction: 'आशीर्वचन',
      crossRefsLabel: 'संदर्भ वचन (पढ़ने के लिए दबाएं):',
      notesPlaceholder: 'अपने व्यक्तिगत अनुभव या प्रचार संकेत यहाँ लिखें...',
      applicationLabel: 'जीवन में लागू करना', transTag: 'हिन्दी अनुवाद'
    },
    ta: {
      outlineSuffix: 'நிமிட பிரசங்க வடிவம்', primaryText: 'முதன்மை வசனம்', supporting: 'துணை வசனங்கள்',
      movement: 'பகுதி', scriptureFocus: 'வசன ஆதாரம்', pacing: 'நேரம்',
      primaryReading: 'முதன்மை வேத வாசிப்பு', bigIdea: 'மையக் கருத்து',
      minutes: 'நிமிடங்கள்', minShort: 'நிமி', intro: 'அறிமுகம்', conclusion: 'முடிவுரை',
      discussion: 'சிந்தனைக் கேள்விகள்', closingPrayer: 'நிறைவு ஜெபம்', wordStudy: 'சொல் ஆய்வு',
      commentaries: 'விளக்கவுரைகள்', illustration: 'உதாரணம்', notes: 'பிரசங்கியார் குறிப்புகள்',
      optional: 'விருப்பமானது', studyDesk: 'ஆய்வுப் பகுதி', smallGroup: 'சிறு குழு', benediction: 'ஆசீர்வாதம்',
      crossRefsLabel: 'இணை வசனங்கள் (வாசிக்க தட்டவும்):',
      notesPlaceholder: 'தனிப்பட்ட அனுபவங்கள் அல்லது பிரசங்க குறிப்புகளை இங்கே எழுதவும்...',
      applicationLabel: 'வாழ்க்கை பயன்பாடு', transTag: 'தமிழ் மொழிபெயர்ப்பு'
    },
    kn: {
      outlineSuffix: 'ನಿಮಿಷಗಳ ಪ್ರಸಂಗ ರೂಪರೇಖೆ', primaryText: 'ಮುಖ್ಯ ವಾಕ್ಯ', supporting: 'ಪೂರಕ ವಾಕ್ಯಗಳು',
      movement: 'ಭಾಗ', scriptureFocus: 'ವಾಕ್ಯಾಧಾರ', pacing: 'ಸಮಯ',
      primaryReading: 'ಮುಖ್ಯ ವಾಕ್ಯಭಾಗ', bigIdea: 'ಕೇಂದ್ರ ಸತ್ಯ',
      minutes: 'ನಿಮಿಷಗಳು', minShort: 'ನಿಮಿ', intro: 'ಪೀಠಿಕೆ', conclusion: 'ಮುಕ್ತಾಯ',
      discussion: 'ಚರ್ಚಾ ಪ್ರಶ್ನೆಗಳು', closingPrayer: 'ಮುಕ್ತಾಯ ಪ್ರಾರ್ಥನೆ', wordStudy: 'ಪದ ಅಧ್ಯಯನ',
      commentaries: 'ವ್ಯಾಖ್ಯಾನಗಳು', illustration: 'ಉದಾಹರಣೆ', notes: 'ಬೋಧಕರ ಟಿಪ್ಪಣಿಗಳು',
      optional: 'ಐಚ್ಛಿಕ', studyDesk: 'ಅಧ್ಯಯನ ಭಾಗ', smallGroup: 'ಚಿಕ್ಕ ಗುಂಪು', benediction: 'ಆಶೀರ್ವಾದ',
      crossRefsLabel: 'ಸಂಬಂಧಿತ ವಾಕ್ಯಗಳು (ಓದಲು ಒತ್ತಿರಿ):',
      notesPlaceholder: 'ವೈಯಕ್ತಿಕ ಅನುಭವಗಳು ಅಥವಾ ಪ್ರಸಂಗ ಸೂಚನೆಗಳನ್ನು ಇಲ್ಲಿ ಬರೆಯಿರಿ...',
      applicationLabel: 'ಜೀವನ ಅನ್ವಯ', transTag: 'ಕನ್ನಡ ಅನುವಾದ'
    },
    ml: {
      outlineSuffix: 'മിനിറ്റ് പ്രസംഗ രൂപരേഖ', primaryText: 'പ്രധാന വാക്യം', supporting: 'സഹായ വാക്യങ്ങൾ',
      movement: 'ഭാഗം', scriptureFocus: 'തിരുവചന ആധാരം', pacing: 'സമയം',
      primaryReading: 'പ്രധാന വചനഭാഗം', bigIdea: 'കേന്ദ്ര ആശയം',
      minutes: 'മിനിറ്റ്', minShort: 'മിനി', intro: 'ആമുഖം', conclusion: 'ഉപസംഹാരം',
      discussion: 'ചർച്ചാ ചോദ്യങ്ങൾ', closingPrayer: 'സമാപന പ്രാർത്ഥന', wordStudy: 'പദ പഠനം',
      commentaries: 'വ്യാഖ്യാനങ്ങൾ', illustration: 'ഉദാഹരണം', notes: 'പ്രസംഗകന്റെ കുറിപ്പുകൾ',
      optional: 'ഐച്ഛികം', studyDesk: 'പഠന ഭാഗം', smallGroup: 'ചെറു സംഘം', benediction: 'ആശീർവാദം',
      crossRefsLabel: 'ബന്ധപ്പെട്ട വാക്യങ്ങൾ (വായിക്കാൻ തൊടുക):',
      notesPlaceholder: 'വ്യക്തിപരമായ അനുഭവങ്ങളോ കുറിപ്പുകളോ ഇവിടെ എഴുതുക...',
      applicationLabel: 'ജീവിത പ്രയോഗം', transTag: 'മലയാളം വിവർത്തനം'
    }
  };

  /* Complete 66-book English -> Traditional BSI Telugu book names */
  var EN_TO_TE_BOOKS = [
    ['1 Chronicles', '1 దినవృత్తాంతములు'], ['2 Chronicles', '2 దినవృత్తాంతములు'],
    ['1 Corinthians', '1 కొరింథీయులకు'], ['2 Corinthians', '2 కొరింథీయులకు'],
    ['1 Thessalonians', '1 థెస్సలొనీకయులకు'], ['2 Thessalonians', '2 థెస్సలొనీకయులకు'],
    ['1 Samuel', '1 సమూయేలు'], ['2 Samuel', '2 సమూయేలు'],
    ['1 Kings', '1 రాజులు'], ['2 Kings', '2 రాజులు'],
    ['1 Timothy', '1 తిమోతికి'], ['2 Timothy', '2 తిమోతికి'],
    ['1 Peter', '1 పేతురు'], ['2 Peter', '2 పేతురు'],
    ['1 John', '1 యోహాను'], ['2 John', '2 యోహాను'], ['3 John', '3 యోహాను'],
    ['Song of Solomon', 'పరమగీతము'], ['Song of Songs', 'పరమగీతము'],
    ['Deuteronomy', 'ద్వితీయోపదేశకాండము'], ['Ecclesiastes', 'ప్రసంగి'],
    ['Lamentations', 'విలాపవాక్యములు'], ['Philippians', 'ఫిలిప్పీయులకు'],
    ['Colossians', 'కొలొస్సయులకు'], ['Revelation', 'ప్రకటన గ్రంథము'],
    ['Habakkuk', 'హబక్కూకు'], ['Zephaniah', 'జెఫన్యా'], ['Zechariah', 'జెకర్యా'],
    ['Nehemiah', 'నెహెమ్యా'], ['Leviticus', 'లేవీయకాండము'], ['Jeremiah', 'యిర్మీయా'],
    ['Galatians', 'గలతీయులకు'], ['Ephesians', 'ఎఫెసీయులకు'], ['Philemon', 'ఫిలేమోనుకు'],
    ['Proverbs', 'సామెతలు'], ['Genesis', 'ఆదికాండము'], ['Exodus', 'నిర్గమకాండము'],
    ['Numbers', 'సంఖ్యాకాండము'], ['Joshua', 'యెహోషువ'], ['Judges', 'న్యాయాధిపతులు'],
    ['Esther', 'ఎస్తేరు'], ['Psalms', 'కీర్తనలు'], ['Psalm', 'కీర్తనలు'],
    ['Isaiah', 'యెషయా'], ['Ezekiel', 'యెహెజ్కేలు'], ['Daniel', 'దానియేలు'],
    ['Obadiah', 'ఓబద్యా'], ['Haggai', 'హగ్గయి'], ['Malachi', 'మలాకీ'],
    ['Matthew', 'మత్తయి'], ['Romans', 'రోమీయులకు'], ['Hebrews', 'హెబ్రీయులకు'],
    ['Hosea', 'హోషేయ'], ['Jonah', 'యోనా'], ['Micah', 'మీకా'], ['Nahum', 'నహూము'],
    ['Titus', 'తీతుకు'], ['James', 'యాకోబు'], ['Ruth', 'రూతు'], ['Ezra', 'ఎజ్రా'],
    ['Joel', 'యోవేలు'], ['Amos', 'ఆమోసు'], ['Mark', 'మార్కు'], ['Luke', 'లూకా'],
    ['John', 'యోహాను'], ['Acts', 'అపొస్తలుల కార్యములు'], ['Jude', 'యూదా'], ['Job', 'యోబు']
  ];

  /* Authentic Telugu Bible & sermon register guide with strict FREE translation rules */
  var CHURCH_REGISTER_GUIDES = {
    te: 'CRITICAL TELUGU PREACHING & FREE TRANSLATION RULES (Obey EVERY rule strictly):\n' +
        '1. FREE, THOUGHT-FOR-THOUGHT (DYNAMIC EQUIVALENCE) TRANSLATION ONLY — NEVER translate word-for-word!\n' +
        '   Break apart stiff English sentence order and REWRITE each thought in warm, natural, heart-touching Andhra/Telangana church Telugu (natural SOV cadence, expressive clarity, pastoral address like "ప్రియులారా", "మనం", "మన జీవితాల్లో", "కాబట్టి").\n' +
        '   BAD (literal word-for-word): "పాపం యొక్క బానిసత్వం నుండి విముక్తి పొందటానికి మన పాత స్వభావం సిలువ వేయబడింది అని మనం తెలుసు."\n' +
        '   GOOD (free native preaching): "మనం ఇక పాపానికి బానిసలుగా ఉండకూడదని మన పాత స్వభావాన్ని ప్రభువు క్రీస్తుతో పాటే సిలువ వేశారని మనం గుర్తించాలి."\n' +
        '   BAD (literal): "మీరు ఈ వాక్యాన్ని చదివినప్పుడు పెద్ద ఆలోచన ఏమిటంటే..."\n' +
        '   GOOD (native): "ఈ వాక్యం మన హృదయాలకు నేర్పిస్తున్న కేంద్ర సత్యం ఏమిటంటే..."\n' +
        '2. REWRITE ALL ENGLISH WORDS INTO TELUGU — ZERO LEFTOVER ENGLISH WORDS OR A–Z LETTERS!\n' +
        '   - Rewrite EVERY English word, heading, bullet label, reference book name, acronym, commentator name, and transliterated English loanword into pure, natural Telugu script.\n' +
        '   - Do NOT leave words like "Grace", "Sermon", "Point", "Big Idea", "Outline", "Optional", "Application", "Context", "Introduction", "Conclusion", "Genesis", "Romans", "Matthew Henry", "JFB", "KJV", or "NIV" in English script! Rewrite them in Telugu (e.g., "మత్తయి హెన్రీ వ్యాఖ్యానం", "జే.ఎఫ్.బీ. వ్యాఖ్యానం", "ఆదికాండము 12:1–3", "రోమీయులకు 8:28", "తెలుగు అనువాదం").\n' +
        '   - For Greek/Hebrew word study notes, write the meaning and pronunciation cleanly in Telugu script (you may keep only Strong\'s number like H2617 if necessary, or write it naturally as "హెబ్రీ పదం").\n' +
        '3. USE AUTHENTIC BSI TELUGU BIBLE / CHURCH VOCABULARY:\n' +
        '   grace = కృప | faith = విశ్వాసం | salvation = రక్షణ | gospel = సువార్త | forgiveness = క్షమాపణ | mercy = దయ / కరుణ | ' +
        'prayer = ప్రార్థన | Holy Spirit = పరిశుద్ధాత్మ | eternal life = నిత్యజీవం | hope = నిరీక్షణ | peace = శాంతి | joy = ఆనందం | ' +
        'cross = సిలువ | resurrection = పునరుత్థానం | repentance = పశ్చాత్తాపం | righteousness = నీతి | sin = పాపం | ' +
        'humility = వినయం / దీనత్వం | obedience = విధేయత | fellowship = సహవాసం | church = సంఘం | blessing = ఆశీర్వాదం / దీవెన | ' +
        'Word of God = దేవుని వాక్యం | worship = ఆరాధన | praise = స్తుతి | testimony = సాక్ష్యం | bondage/slavery = దాస్యం | freedom = స్వాతంత్ర్యం.\n' +
        '4. USE STANDARD TELUGU BIBLE BOOK NAMES (ఆదికాండము, నిర్గమకాండము, కీర్తనలు, సామెతలు, యెషయా, మత్తయి, మార్కు, లూకా, యోహాను, అపొస్తలుల కార్యములు, రోమీయులకు, 1/2 కొరింథీయులకు, గలతీయులకు, ఎఫెసీయులకు, ఫిలిప్పీయులకు, కొలొస్సయులకు, హెబ్రీయులకు, యాకోబు, 1/2 పేతురు, ప్రకటన గ్రంథము).\n' +
        '5. NATURAL TELUGU SERMON LABELS: "Core Truth" -> "ప్రధాన సత్యం", "Life Application" -> "జీవిత అన్వయం", "Scripture Connection" -> "వాక్య అనుసంధానం", "Context & Setting" -> "వాక్య సందర్భం", "Call to Worship" -> "ఆరాధనకు పిలుపు", "Call to Action" -> "ఆచరణ పిలుపు", "Summary Verdict" -> "సారాంశ సత్యం", "Transition" -> "తదుపరి భాగం", "Big Idea" -> "కేంద్ర సత్యం".',
    hi: 'STRICT FREE, THOUGHT-FOR-THOUGHT HINDI PREACHING TRANSLATION: Never translate word-for-word. Rewrite every English sentence, heading, Bible book name, and word completely into warm, natural, native North Indian church Hindi (कृपा, विश्वास, उद्धार, सुसमाचार, क्षमा, दया, प्रार्थना, पवित्र आत्मा, अनन्त जीवन, आशा, शांति, क्रूस, पुनरुत्थान, पश्चात्ताप, धार्मिकता, नम्रता, आज्ञाकारिता, कलीसिया, परमेश्वर का वचन). Leave NO English words in Latin script.',
    ta: 'STRICT FREE, THOUGHT-FOR-THOUGHT TAMIL PREACHING TRANSLATION: Never translate word-for-word. Rewrite every English sentence, heading, Bible book name, and word completely into natural, reverent BSI Tamil pulpit phrasing (கிருபை, விசுவாசம், இரட்சிப்பு, நற்செய்தி, மன்னிப்பு, இரக்கம், ஜெபம், பரிசுத்த ஆவியானவர், நித்திய ஜீவன், நம்பிக்கை, சமாதானம், சிலுவை, உயிர்த்தெழுதல், மனந்திரும்புதல், நீதி, தாழ்மை, கீழ்ப்படிதல், திருச்சபை, தேவ வார்த்தை). Leave NO English words in Latin script.',
    kn: 'STRICT FREE, THOUGHT-FOR-THOUGHT KANNADA PREACHING TRANSLATION: Never translate word-for-word. Rewrite every English sentence, heading, Bible book name, and word completely into warm, natural Karnataka church Kannada (ಕೃಪೆ, ನಂಬಿಕೆ, ರಕ್ಷಣೆ, ಸುವಾರ್ತೆ, ಕ್ಷಮೆ, ಕರುಣೆ, ಪ್ರಾರ್ಥನೆ, ಪವಿತ್ರಾತ್ಮ, ನಿತ್ಯಜೀವ, ನಿರೀಕ್ಷೆ, ಶಾಂತಿ, ಶಿಲುಬೆ, ಪುನರುತ್ಥಾನ, ಪಶ್ಚಾತ್ತಾಪ, ನೀತಿ, ವಿನಯ, ವಿಧೇಯತೆ, ಸಭೆ, ದೇವರ ವಾಕ್ಯ). Leave NO English words in Latin script.',
    ml: 'STRICT FREE, THOUGHT-FOR-THOUGHT MALAYALAM PREACHING TRANSLATION: Never translate word-for-word. Rewrite every English sentence, heading, Bible book name, and word completely into natural, reverent Kerala church Malayalam (കൃപ, വിശ്വാസം, രക്ഷ, സുവിശേഷം, ക്ഷമ, കരുണ, പ്രാർത്ഥന, പരിശുദ്ധാത്മാവ്, നിത്യജീവൻ, പ്രത്യാശ, സമാധാനം, കുരിശ്, പുനരുത്ഥാനം, മാനസാന്തരം, നീതി, താഴ്മ, അനുസരണം, സഭ, ദൈവവചനം). Leave NO English words in Latin script.'
  };

  function convertBibleRefsToTelugu(text) {
    var s = String(text || '');
    EN_TO_TE_BOOKS.forEach(function (pair) {
      var escaped = pair[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      var re = new RegExp('\\b' + escaped + '\\b', 'gi');
      s = s.replace(re, pair[1]);
    });
    return s;
  }

  /* Native church-term polish + rewrite leftover English words & literal calques into Telugu */
  function polishNativeChurchTerms(text, code) {
    var s = String(text || '').trim();
    if (!s) return s;
    if (code === 'te') {
      var fixes = [
        // Exact commentator & multi-word English phrases FIRST (before Bible book names like Matthew/John!)
        [/\bMatthew Henry(?:\s+Commentary)?\b/gi, 'మత్తయి హెన్రీ వ్యాఖ్యానం'],
        [/\bJamieson[\s-]Fausset[\s-]Brown(?:\s+Commentary)?\b/gi, 'జేమీసన్-ఫాసెట్-బ్రౌన్ వ్యాఖ్యానం'],
        [/\bJFB\b/g, 'జే.ఎఫ్.బీ.'],
        [/\bJohn Gill\b/gi, 'జాన్ గిల్ వ్యాఖ్యానం'],
        [/\bJohn Calvin\b/gi, 'జాన్ కాల్విన్ వ్యాఖ్యానం'],
        [/\bAdam Clarke\b/gi, 'ఆడమ్ క్లార్క్ వ్యాఖ్యానం'],
        [/\bKeil\s*(&|and)\s*Delitzsch\b/gi, 'కీల్ మరియు డెలిట్ష్'],
        [/\bBarnes['’]?\s*(?:NT\s*)?Notes\b/gi, 'బార్న్స్ వ్యాఖ్యానం'],
        [/\bScofield(?:\s+Reference\s+Notes)?\b/gi, 'స్కోఫీల్డ్ వ్యాఖ్యానం'],
        [/\bMacArthur(?:\s+Commentary)?\b/gi, 'మెక్‌ఆర్థర్ వ్యాఖ్యానం'],
        [/\bExpositor['’]?s\b/gi, 'ఎక్స్‌పోజిటర్స్ వ్యాఖ్యానం'],
        [/\bTreasury of Scripture Knowledge\b/gi, 'లేఖన జ్ఞాన భాండాగారం'],
        [/\bTSK\b/g, 'టీ.ఎస్.కే.'],
        [/\bBig Idea\b/gi, 'కేంద్ర సత్యం'],
        [/\bCore Truth\b/gi, 'ప్రధాన సత్యం'],
        [/\bLife Application\b/gi, 'జీవిత అన్వయం'],
        [/\bScripture Connection\b/gi, 'వాక్య అనుసంధానం'],
        [/\bScripture Focus\b/gi, 'వాక్య ఆధారం'],
        [/\bCall to Worship\b/gi, 'ఆరాధనకు పిలుపు'],
        [/\bCall to Action\b/gi, 'ఆచరణ పిలుపు'],
        [/\bSummary Verdict\b/gi, 'సారాంశ సత్యం'],
        [/\bContext\s*(&|and)\s*Setting\b/gi, 'వాక్య సందర్భం'],
        [/\bOpening the Text\b/gi, 'వాక్యాన్ని తెరుద్దాం'],
        [/\bThe Heart of the Passage\b/gi, 'వాక్య సారం'],
        [/\bHoly Spirit\b/gi, 'పరిశుద్ధాత్మ'],
        [/\bWord of God\b/gi, 'దేవుని వాక్యం'],
        [/\bEternal Life\b/gi, 'నిత్యజీవం'],
        [/\bCross-References?\b/gi, 'అనుబంధ వాక్యాలు'],
        [/\bDiscussion Questions?\b/gi, 'ధ్యాన ప్రశ్నలు'],
        [/\bClosing Prayer\b/gi, 'ముగింపు ప్రార్థన'],
        [/\bSermon Illustration\b/gi, 'ఉదాహరణ'],
        [/\bPrimary Text\b/gi, 'ప్రధాన వాక్యం'],
        [/\bPrimary Reading\b/gi, 'ప్రధాన వాక్య భాగం'],
        [/\bSupporting Verses?\b/gi, 'సహాయక వాక్యాలు'],
        [/\bWord Study\b/gi, 'పద అధ్యయనం'],
        [/\bWarm\s*(&|and)\s*Pastoral\b/gi, 'కాపరి హృదయంతో'],
        [/\bGeneral Congregation\b/gi, 'సంఘ విశ్వాసులు'],
        [/\bSmall Group\b/gi, 'చిన్న సమూహం'],
        [/\bStudy Desk\b/gi, 'అధ్యయన భాగం'],
        // Single leftover English sermon/theological words -> Telugu
        [/\bSermon\b/gi, 'ప్రసంగం'],
        [/\bOutline\b/gi, 'రూపరేఖ'],
        [/\bMovement\b/gi, 'భాగం'],
        [/\bTransition\b/gi, 'తదుపరి భాగం'],
        [/\bIntroduction\b/gi, 'ఉపోద్ఘాతం'],
        [/\bConclusion\b/gi, 'ముగింపు'],
        [/\bApplication\b/gi, 'జీవిత అన్వయం'],
        [/\bIllustration\b/gi, 'ఉదాహరణ'],
        [/\bReflection\b/gi, 'ధ్యానం'],
        [/\bPrayer\b/gi, 'ప్రార్థన'],
        [/\bBenediction\b/gi, 'ఆశీర్వాద ప్రార్థన'],
        [/\bExpository\b/gi, 'వాక్య వివరణాత్మక'],
        [/\bTopical\b/gi, 'విషయాధారిత'],
        [/\bTextual\b/gi, 'వచనాధారిత'],
        [/\bNarrative\b/gi, 'కథాత్మక'],
        [/\bGrace\b/gi, 'కృప'],
        [/\bFaith\b/gi, 'విశ్వాసం'],
        [/\bSalvation\b/gi, 'రక్షణ'],
        [/\bGospel\b/gi, 'సువార్త'],
        [/\bForgiveness\b/gi, 'క్షమాపణ'],
        [/\bMercy\b/gi, 'కరుణ'],
        [/\bHope\b/gi, 'నిరీక్షణ'],
        [/\bPeace\b/gi, 'శాంతి'],
        [/\bLove\b/gi, 'ప్రేమ'],
        [/\bJoy\b/gi, 'ఆనందం'],
        [/\bCross\b/gi, 'సిలువ'],
        [/\bResurrection\b/gi, 'పునరుత్థానం'],
        [/\bRepentance\b/gi, 'పశ్చాత్తాపం'],
        [/\bRighteousness\b/gi, 'నీతి'],
        [/\bSin\b/gi, 'పాపం'],
        [/\bHumility\b/gi, 'వినయం'],
        [/\bObedience\b/gi, 'విధేయత'],
        [/\bFellowship\b/gi, 'సహవాసం'],
        [/\bChurch\b/gi, 'సంఘం'],
        [/\bBlessing\b/gi, 'ఆశీర్వాదం'],
        [/\bWorship\b/gi, 'ఆరాధన'],
        [/\bPraise\b/gi, 'స్తుతి'],
        [/\bTestimony\b/gi, 'సాక్ష్యం'],
        [/\bScripture\b/gi, 'లేఖనం'],
        [/\bBible\b/gi, 'బైబిల్'],
        [/\bLord\b/gi, 'ప్రభువు'],
        [/\bGod\b/gi, 'దేవుడు'],
        [/\bJesus\b/gi, 'యేసు'],
        [/\bChrist\b/gi, 'క్రీస్తు'],
        [/\bHebrew\b/gi, 'హెబ్రీ'],
        [/\bGreek\b/gi, 'గ్రీకు'],
        [/\bOptional\b/gi, 'ఐచ్ఛికం'],
        [/\bCommentary\b/gi, 'వ్యాఖ్యానం'],
        [/\bTheme\b/gi, 'కేంద్ర భావం'],
        [/\bContext\b/gi, 'సందర్భం'],
        [/\bPoint\b/gi, 'అంశం'],
        [/\bMinutes?\b/gi, 'నిమిషాలు'],
        [/\bmin\b/gi, 'నిమి'],
        [/\bAmen\b/gi, 'ఆమేన్'],
        [/\bKJV\b|\bNIV\b/g, 'తెలుగు అనువాదం'],
        // Fix transliterated English words & literal Telugu calques from machine translation
        [/బిగ్ ఐడియా/g, 'కేంద్ర సత్యం'],
        [/పెద్ద ఆలోచన|గొప్ప ఆలోచన|ప్రధాన ఆలోచన/g, 'కేంద్ర సత్యం'],
        [/మౌలిక సత్యం|కోర్ ట్రూత్/g, 'ప్రధాన సత్యం'],
        [/జీవ అనువర్తనం|జీవిత అనువర్తనం/g, 'జీవిత అన్వయం'],
        [/స్క్రిప్చర్ కనెక్షన్|వాక్య సంబంధం/g, 'వాక్య అనుసంధానం'],
        [/ఆరాధనకు కాల్/g, 'ఆరాధనకు పిలుపు'],
        [/చర్యకు పిలుపు|యాక్షన్ కాల్/g, 'ఆచరణ పిలుపు'],
        [/గ్రేస్/g, 'కృప'],
        [/హోలీ స్పిరిట్/g, 'పరిశుద్ధాత్మ'],
        [/ఫెయిత్/g, 'విశ్వాసం'],
        [/సాల్వేషన్/g, 'రక్షణ'],
        [/గాస్పెల్|గాస్పల్/g, 'సువార్త'],
        [/ఫర్గివ్[‌]?నెస్/g, 'క్షమాపణ'],
        [/మెర్సీ/g, 'కరుణ'],
        [/హోప్/g, 'నిరీక్షణ'],
        [/క్రాస్/g, 'సిలువ'],
        [/రెసరెక్షన్|పునరుజ్జీవనం/g, 'పునరుత్థానం'],
        [/రిపెంటెన్స్/g, 'పశ్చాత్తాపం'],
        [/రైచస్నెస్/g, 'నీతి'],
        [/ఫెలోషిప్/g, 'సహవాసం'],
        [/చర్చ్/g, 'సంఘం'],
        [/బ్లెస్సింగ్/g, 'ఆశీర్వాదం'],
        [/ప్రేయర్/g, 'ప్రార్థన'],
        [/సెర్మన్/g, 'ప్రసంగం'],
        [/అవుట్[‌]?లైన్/g, 'రూపరేఖ'],
        [/ఇంట్రడక్షన్/g, 'ఉపోద్ఘాతం'],
        [/కంక్లూజన్/g, 'ముగింపు'],
        [/ఇలస్ట్రేషన్/g, 'ఉదాహరణ'],
        [/అప్లికేషన్/g, 'అన్వయం'],
        [/కాంటెక్స్ట్/g, 'సందర్భం'],
        [/మూవ్[‌]?మెంట్/g, 'భాగం'],
        [/పాస్టర్|ప్రీచర్/g, 'బోధకుడు'],
        [/బెలీవర్స్/g, 'విశ్వాసులు'],
        [/కామెంటరీ/g, 'వ్యాఖ్యానం'],
        [/మినిట్స్|మినిట్/g, 'నిమిషాలు'],
        [/శుభవార్త/g, 'సువార్త'],
        [/ప్రియమైన దేవుడు|ప్రియమైన దేవా/g, 'పరలోకపు తండ్రీ'],
        [/ప్రియమైన స్నేహితులారా/g, 'ప్రియులారా'],
        [/ప్రార్థన చేయండి\./g, 'ప్రార్థించుదాం.'],
        [/ప్రార్థించండి:/g, 'ప్రార్థన:'],
        [/ఆమెన్\./g, 'ఆమేన్.'],
        [/\bదైవ సేవకుడు\b/g, 'బోధకుడు']
      ];
      fixes.forEach(function (pair) { s = s.replace(pair[0], pair[1]); });
      s = convertBibleRefsToTelugu(s);
    }
    return s;
  }

  function getLangInfo(code) {
    return LANGUAGES.find(function (l) { return l.code === code; }) || LANGUAGES[0];
  }

  function getUiLabels(code) {
    return UI_LABELS[code] || UI_LABELS.en;
  }

  function extractTranslatablePayload(sermon, directVerses) {
    var dv = directVerses || null;
    return {
      title: sermon.title || '',
      subtitle: sermon.subtitle || '',
      primaryRefLabel: sermon.primaryRefLabel || '',
      supportRefs: Array.isArray(sermon.supportRefs) ? sermon.supportRefs.slice(0, 6) : [],
      bigIdea: sermon.bigIdea || '',
      introTitle: sermon.introTitle || '',
      introBullets: (sermon.introBullets || []).map(function (b) { return { label: b.label, text: b.text }; }),
      points: (sermon.points || []).map(function (p, idx) {
        var pv = dv && dv.points && dv.points[idx];
        return {
          title: p.title || '',
          refLabel: p.refLabel || '',
          verseText: (pv && pv.verseText) ? '' : (p.verseText || ''),
          supportRefLabel: p.supportRefLabel || '',
          supportVerseText: (pv && pv.supportVerseText) ? '' : (p.supportVerseText || ''),
          bullets: (p.bullets || []).map(function (b) { return { label: b.label, text: b.text }; })
        };
      }),
      scriptureText: (dv && dv.scriptureText) ? '' : (sermon.scriptureText || '').slice(0, 1400),
      conclusionTitle: sermon.conclusionTitle || '',
      conclusionRefLabel: sermon.conclusionRefLabel || '',
      conclusionVerseText: (dv && dv.conclusionVerseText) ? '' : (sermon.conclusionVerseText || ''),
      conclusionBullets: (sermon.conclusionBullets || []).map(function (b) { return { label: b.label, text: b.text }; }),
      illustration: sermon.illustration || '',
      wordStudy: sermon.wordStudy ? {
        english: sermon.wordStudy.english || '',
        lang: sermon.wordStudy.lang || '',
        definition: sermon.wordStudy.definition || '',
        theology: sermon.wordStudy.theology || ''
      } : null,
      commentaries: (sermon.commentaries || []).map(function (c) {
        return { name: c.name || '', badge: c.badge || '', text: c.text || '' };
      }),
      pacingRows: (sermon.pacing && Array.isArray(sermon.pacing.tableRows))
        ? sermon.pacing.tableRows.map(function (r) { return { movement: r.movement || '', scripture: r.scripture || '', pacing: r.pacing || '' }; })
        : [],
      questions: sermon.questions || [],
      prayer: sermon.prayer || ''
    };
  }

  function applyTranslatedPayload(baseSermon, tr, langInfo, directVerses) {
    var clone = JSON.parse(JSON.stringify(baseSermon));
    var p = function (v) { return polishNativeChurchTerms(v, langInfo.code); };
    var dv = directVerses || null;

    // Keep original English refs strictly for click-to-read cross-reference links
    clone.supportRefsRaw = Array.isArray(baseSermon.supportRefsRaw)
      ? baseSermon.supportRefsRaw.slice()
      : (Array.isArray(baseSermon.supportRefs) ? baseSermon.supportRefs.slice() : []);

    clone.lang = langInfo.code;
    clone.langName = langInfo.name;
    clone.langNative = langInfo.native;
    clone.isRtl = !!langInfo.rtl;
    clone.uiLabels = Object.assign({}, getUiLabels(langInfo.code));
    if (dv && dv.transLabel) {
      clone.uiLabels.transTag = dv.transLabel;
    }

    if (tr.title) clone.title = p(tr.title);
    if (tr.subtitle) clone.subtitle = p(tr.subtitle);
    if (tr.primaryRefLabel) clone.primaryRefLabel = p(tr.primaryRefLabel);
    else if (clone.primaryRefLabel) clone.primaryRefLabel = p(clone.primaryRefLabel);

    if (Array.isArray(tr.supportRefs) && tr.supportRefs.length) {
      clone.supportRefs = tr.supportRefs.map(p);
    } else if (Array.isArray(clone.supportRefs)) {
      clone.supportRefs = clone.supportRefs.map(p);
    }

    if (tr.bigIdea) clone.bigIdea = p(tr.bigIdea);
    if (tr.introTitle) clone.introTitle = p(tr.introTitle);
    // Verbatim Telugu Bible quote takes priority — NEVER altered or machine-polished
    if (dv && dv.scriptureText) clone.scriptureText = dv.scriptureText;
    else if (tr.scriptureText) clone.scriptureText = p(tr.scriptureText);
    if (Array.isArray(tr.introBullets) && tr.introBullets.length) {
      clone.introBullets = tr.introBullets.map(function (b) { return { label: p(b.label), text: p(b.text) }; });
    }
    if (Array.isArray(tr.points) && tr.points.length) {
      clone.points = clone.points.map(function (orig, idx) {
        var tp = tr.points[idx];
        var pv = dv && dv.points && dv.points[idx];
        if (!tp && !pv) return orig;
        tp = tp || {};
        return Object.assign({}, orig, {
          title: tp.title ? p(tp.title) : orig.title,
          refLabel: tp.refLabel ? p(tp.refLabel) : p(orig.refLabel),
          verseText: (pv && pv.verseText) ? pv.verseText : (tp.verseText ? p(tp.verseText) : orig.verseText),
          supportRefLabel: tp.supportRefLabel ? p(tp.supportRefLabel) : p(orig.supportRefLabel),
          supportVerseText: (pv && pv.supportVerseText) ? pv.supportVerseText : (tp.supportVerseText ? p(tp.supportVerseText) : orig.supportVerseText),
          bullets: Array.isArray(tp.bullets) && tp.bullets.length
            ? tp.bullets.map(function (b) { return { label: p(b.label), text: p(b.text) }; })
            : orig.bullets
        });
      });
    }
    if (tr.conclusionTitle) clone.conclusionTitle = p(tr.conclusionTitle);
    if (tr.conclusionRefLabel) clone.conclusionRefLabel = p(tr.conclusionRefLabel);
    else if (clone.conclusionRefLabel) clone.conclusionRefLabel = p(clone.conclusionRefLabel);
    if (dv && dv.conclusionVerseText) clone.conclusionVerseText = dv.conclusionVerseText;
    else if (tr.conclusionVerseText) clone.conclusionVerseText = p(tr.conclusionVerseText);
    if (Array.isArray(tr.conclusionBullets) && tr.conclusionBullets.length) {
      clone.conclusionBullets = tr.conclusionBullets.map(function (b) { return { label: p(b.label), text: p(b.text) }; });
    }
    if (tr.illustration) clone.illustration = p(tr.illustration);

    if (clone.wordStudy && tr.wordStudy) {
      clone.wordStudy = Object.assign({}, clone.wordStudy, {
        english: tr.wordStudy.english ? p(tr.wordStudy.english) : p(clone.wordStudy.english),
        lang: tr.wordStudy.lang ? p(tr.wordStudy.lang) : p(clone.wordStudy.lang),
        definition: tr.wordStudy.definition ? p(tr.wordStudy.definition) : clone.wordStudy.definition,
        theology: tr.wordStudy.theology ? p(tr.wordStudy.theology) : clone.wordStudy.theology
      });
    }

    if (Array.isArray(clone.commentaries) && Array.isArray(tr.commentaries) && tr.commentaries.length) {
      clone.commentaries = clone.commentaries.map(function (c, i) {
        var tc = tr.commentaries[i];
        if (!tc) return c;
        return Object.assign({}, c, {
          name: tc.name ? p(tc.name) : p(c.name),
          badge: tc.badge ? p(tc.badge) : p(c.badge),
          text: tc.text ? p(tc.text) : c.text
        });
      });
    }

    if (Array.isArray(tr.questions) && tr.questions.length) clone.questions = tr.questions.map(p);
    if (tr.prayer) clone.prayer = p(tr.prayer);

    if (clone.pacing && Array.isArray(clone.pacing.tableRows)) {
      var rows = clone.pacing.tableRows;
      if (Array.isArray(tr.pacingRows) && tr.pacingRows.length === rows.length) {
        rows.forEach(function (r, i) {
          r.movement = p(tr.pacingRows[i].movement || r.movement);
          r.scripture = p(tr.pacingRows[i].scripture || r.scripture);
          r.pacing = p(tr.pacingRows[i].pacing || r.pacing);
        });
      } else {
        if (rows[0]) rows[0].movement = clone.introTitle || rows[0].movement;
        (clone.points || []).forEach(function (pt, i) {
          if (rows[i + 1]) rows[i + 1].movement = (i + 1) + '. ' + String(pt.title || '').replace(/^\d+\.\s*/, '');
        });
        if (rows.length >= 2) rows[rows.length - 1].movement = clone.conclusionTitle || rows[rows.length - 1].movement;
        rows.forEach(function (r) {
          r.scripture = p(r.scripture);
          r.pacing = p(r.pacing);
        });
      }
    }
    return clone;
  }

  function isRetiredGeminiModel(name) {
    return /^gemini-(1\.0|1\.5|2\.0)-/i.test(String(name || '').trim());
  }

  function callGeminiOnce(model, prompt, apiKey, temperature) {
    var cleanModel = String(model || '').replace(/^models\//, '').trim();
    var url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(cleanModel) + ':generateContent?key=' + encodeURIComponent(apiKey);
    return fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: typeof temperature === 'number' ? temperature : 0.55, responseMimeType: 'application/json' }
      })
    }).then(function (r) {
      if (!r.ok) {
        var err = new Error('Gemini HTTP ' + r.status + ' (' + cleanModel + ')');
        err.status = r.status;
        throw err;
      }
      return r.json();
    }).then(function (d) {
      var text = d.candidates && d.candidates[0] && d.candidates[0].content && d.candidates[0].content.parts && d.candidates[0].content.parts[0] && d.candidates[0].content.parts[0].text;
      return { text: text, model: cleanModel };
    });
  }

  function discoverGeminiFlashModel(apiKey) {
    var listUrl = 'https://generativelanguage.googleapis.com/v1beta/models?key=' + encodeURIComponent(apiKey);
    return fetch(listUrl)
      .then(function (r) { if (!r.ok) throw new Error('Gemini models list HTTP ' + r.status); return r.json(); })
      .then(function (d) {
        var models = (d && Array.isArray(d.models)) ? d.models : [];
        var ok = models.filter(function (m) {
          var methods = m.supportedGenerationMethods || [];
          var id = String(m.name || '').replace(/^models\//, '');
          return methods.indexOf('generateContent') !== -1 &&
                 /^gemini-/i.test(id) &&
                 !/embedding|imagen|veo|tts|audio|live|aqa|robotics|computer/i.test(id);
        });
        var flash = ok.filter(function (m) { return /flash/i.test(m.name) && !isRetiredGeminiModel(String(m.name).replace(/^models\//, '')); });
        var chosen = (flash[0] || ok[0]);
        if (!chosen) throw new Error('No compatible Gemini model found for this API key');
        return String(chosen.name).replace(/^models\//, '');
      });
  }

  function callGeminiJSON(prompt, apiKey, preferredModel, temperature) {
    var pref = String(preferredModel || '').replace(/^models\//, '').trim();
    var candidates = [];
    if (pref && /gemini/i.test(pref) && !isRetiredGeminiModel(pref)) candidates.push(pref);
    ['gemini-flash-latest', 'gemini-2.5-flash'].forEach(function (m) {
      if (candidates.indexOf(m) === -1) candidates.push(m);
    });

    function tryIndex(i, lastErr) {
      if (i >= candidates.length) {
        // Dynamic model discovery fallback if all hardcoded names returned 404/400
        return discoverGeminiFlashModel(apiKey).then(function (discovered) {
          if (candidates.indexOf(discovered) !== -1) throw lastErr;
          return callGeminiOnce(discovered, prompt, apiKey, temperature);
        });
      }
      return callGeminiOnce(candidates[i], prompt, apiKey, temperature).catch(function (err) {
        if (err && (err.status === 404 || err.status === 400)) {
          return tryIndex(i + 1, err);
        }
        throw err;
      });
    }
    return tryIndex(0, null);
  }

  function translateViaAI(sermon, langInfo, apiSettings, directVerses) {
    var payload = extractTranslatablePayload(sermon, directVerses);
    var registerGuide = CHURCH_REGISTER_GUIDES[langInfo.code] || (
      'STRICT FREE, THOUGHT-FOR-THOUGHT (DYNAMIC EQUIVALENCE) TRANSLATION into warm, natural, native ' +
      langInfo.name + ' (' + langInfo.native + ') as preached by a native pastor from the pulpit. ' +
      'Do NOT translate word-for-word. Rewrite EVERY English word, heading, Bible book name, and phrase completely into ' +
      langInfo.name + ' script with zero leftover English words.'
    );
    var prompt = 'You are a native ' + langInfo.name + '-speaking pastor and expert Bible translator.\n\n' +
      registerGuide + '\n\n' +
      'OUTPUT CONTRACT:\n' +
      '- Translate ALL non-empty JSON string values completely using FREE, THOUGHT-FOR-THOUGHT rewriting — it must sound as though originally preached in ' + langInfo.name + ', NEVER like translated English.\n' +
      '- Keep empty string "" values empty (they are verbatim Bible verses loaded directly from the Telugu Bible).\n' +
      '- Rewrite ALL English words, names, Bible book names, labels, and phrases into ' + langInfo.name + ' script (zero leftover English words!).\n' +
      '- Preserve the EXACT JSON structure, array lengths, and keys. Return valid JSON ONLY (no markdown fences, no commentary).\n\n' +
      JSON.stringify(payload);

    var endpoint = (apiSettings.aiEndpoint || '').trim();
    var isGemini = !endpoint || /generativelanguage\.googleapis\.com/i.test(endpoint) || /^gemini/i.test(apiSettings.aiModel || '');

    var req;
    if (isGemini) {
      req = callGeminiJSON(prompt, apiSettings.aiKey, apiSettings.aiModel, 0.55).then(function (res) {
        return res && res.text;
      });
    } else {
      req = fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + apiSettings.aiKey },
        body: JSON.stringify({
          model: apiSettings.aiModel || 'gpt-4o-mini',
          messages: [
            { role: 'system', content: 'You are a native pastor & Bible translator specializing in free, thought-for-thought sermon translation with zero leftover English words. Return valid JSON only.' },
            { role: 'user', content: prompt }
          ],
          temperature: 0.55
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
      var labelSuffix = (directVerses && directVerses.transLabel) ? (' + Verbatim ' + directVerses.transLabel) : '';
      return { sermon: applyTranslatedPayload(sermon, trObj, langInfo, directVerses), engine: (isGemini ? 'Gemini AI (Free Thought-for-Thought)' : 'AI API (Native Free Translation)') + labelSuffix };
    });
  }

  /* Primary free no-key translator: Google Translate gtx */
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

  function translateViaFreeApi(sermon, langInfo, onProgress, aiWarning, directVerses) {
    var payload = extractTranslatablePayload(sermon, directVerses);
    var tasks = [];
    function queue(getter, setter) {
      var val = getter();
      if (val && String(val).trim()) tasks.push({ text: String(val), set: setter });
    }

    queue(function () { return payload.title; }, function (v) { payload.title = v; });
    queue(function () { return payload.subtitle; }, function (v) { payload.subtitle = v; });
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
    queue(function () { return payload.illustration; }, function (v) { payload.illustration = v; });
    if (payload.wordStudy) {
      queue(function () { return payload.wordStudy.english; }, function (v) { payload.wordStudy.english = v; });
      queue(function () { return payload.wordStudy.lang; }, function (v) { payload.wordStudy.lang = v; });
      queue(function () { return payload.wordStudy.definition; }, function (v) { payload.wordStudy.definition = v; });
      queue(function () { return payload.wordStudy.theology; }, function (v) { payload.wordStudy.theology = v; });
    }
    payload.commentaries.forEach(function (c) {
      queue(function () { return c.name; }, function (v) { c.name = v; });
      queue(function () { return c.badge; }, function (v) { c.badge = v; });
      queue(function () { return c.text; }, function (v) { c.text = v; });
    });
    payload.questions.forEach(function (q, qi) {
      queue(function () { return q; }, function (v) { payload.questions[qi] = v; });
    });
    queue(function () { return payload.prayer; }, function (v) { payload.prayer = v; });

    // Localize Bible book references locally for Telugu (instant & accurate!)
    if (langInfo.code === 'te') {
      payload.primaryRefLabel = convertBibleRefsToTelugu(payload.primaryRefLabel);
      payload.supportRefs = payload.supportRefs.map(convertBibleRefsToTelugu);
      payload.conclusionRefLabel = convertBibleRefsToTelugu(payload.conclusionRefLabel);
      payload.points.forEach(function (p) {
        p.refLabel = convertBibleRefsToTelugu(p.refLabel);
        p.supportRefLabel = convertBibleRefsToTelugu(p.supportRefLabel);
      });
    } else {
      queue(function () { return payload.primaryRefLabel; }, function (v) { payload.primaryRefLabel = v; });
      queue(function () { return payload.conclusionRefLabel; }, function (v) { payload.conclusionRefLabel = v; });
      payload.supportRefs.forEach(function (r, ri) {
        queue(function () { return r; }, function (v) { payload.supportRefs[ri] = v; });
      });
    }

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
      var verseSuffix = (directVerses && directVerses.transLabel) ? (' + Verbatim ' + directVerses.transLabel) : '';
      var engineMsg = aiWarning
        ? ('Free fallback (Gemini error: ' + aiWarning + ')' + verseSuffix)
        : ('Free Native Polish' + verseSuffix + ' (Add a free Gemini key in Import for true thought-for-thought Telugu!)');
      return { sermon: applyTranslatedPayload(sermon, payload, langInfo, directVerses), engine: engineMsg };
    });
  }

  function translateSermon(baseSermon, targetCode, apiSettings, onProgress, directVerses) {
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
      return translateViaAI(baseSermon, langInfo, apiSettings, directVerses).catch(function (err) {
        return translateViaFreeApi(baseSermon, langInfo, onProgress, (err && err.message) || 'Unavailable', directVerses);
      });
    }
    return translateViaFreeApi(baseSermon, langInfo, onProgress, null, directVerses);
  }

  global.SERMON_TRANSLATOR = {
    LANGUAGES: LANGUAGES,
    UI_LABELS: UI_LABELS,
    getLangInfo: getLangInfo,
    getUiLabels: getUiLabels,
    convertBibleRefsToTelugu: convertBibleRefsToTelugu,
    polishNativeChurchTerms: polishNativeChurchTerms,
    callGeminiJSON: callGeminiJSON,
    translateSermon: translateSermon
  };
})(typeof window !== 'undefined' ? window : globalThis);
