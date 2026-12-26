/* In-Browser 2-Column Bible PDF Importer (Personal Use Only)
 * Runs 100% locally in your browser using PDF.js loaded on demand (no file is ever uploaded).
 * Splits pages column-by-column (left top-to-bottom, right top-to-bottom), detects full-width
 * book titles, drop-cap chapter numbers, and superscript/inline verse numbers.
 */
(function (global) {
  'use strict';

  var PDFJS_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
  var PDFJS_WORKER = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

  var ALIASES = [
    ['gen', ['genesis']], ['exo', ['exodus']], ['lev', ['leviticus']], ['num', ['numbers']],
    ['deu', ['deuteronomy']], ['jos', ['joshua']], ['jdg', ['judges']], ['rut', ['ruth']],
    ['1sa', ['1 samuel', 'i samuel', 'first samuel']], ['2sa', ['2 samuel', 'ii samuel', 'second samuel']],
    ['1ki', ['1 kings', 'i kings', 'first kings']], ['2ki', ['2 kings', 'ii kings', 'second kings']],
    ['1ch', ['1 chronicles', 'i chronicles', 'first chronicles']], ['2ch', ['2 chronicles', 'ii chronicles', 'second chronicles']],
    ['ezr', ['ezra']], ['neh', ['nehemiah']], ['est', ['esther']], ['job', ['job']],
    ['psa', ['psalms', 'psalm']], ['pro', ['proverbs']], ['ecc', ['ecclesiastes']],
    ['sng', ['song of songs', 'song of solomon', 'canticles']], ['isa', ['isaiah']],
    ['jer', ['jeremiah']], ['lam', ['lamentations']], ['ezk', ['ezekiel']], ['dan', ['daniel']],
    ['hos', ['hosea']], ['joe', ['joel']], ['amo', ['amos']], ['oba', ['obadiah']],
    ['jon', ['jonah']], ['mic', ['micah']], ['nah', ['nahum']], ['hab', ['habakkuk']],
    ['zep', ['zephaniah']], ['hag', ['haggai']], ['zec', ['zechariah']], ['mal', ['malachi']],
    ['mat', ['matthew', 'the gospel according to matthew', 'gospel of matthew']],
    ['mrk', ['mark', 'the gospel according to mark', 'gospel of mark']],
    ['luk', ['luke', 'the gospel according to luke', 'gospel of luke']],
    ['jhn', ['john', 'the gospel according to john', 'gospel of john']],
    ['act', ['acts', 'the acts of the apostles', 'acts of the apostles']],
    ['rom', ['romans', 'letter to the romans']],
    ['1co', ['1 corinthians', 'i corinthians', 'first corinthians']], ['2co', ['2 corinthians', 'ii corinthians', 'second corinthians']],
    ['gal', ['galatians']], ['eph', ['ephesians']], ['php', ['philippians']], ['col', ['colossians']],
    ['1th', ['1 thessalonians', 'i thessalonians', 'first thessalonians']], ['2th', ['2 thessalonians', 'ii thessalonians', 'second thessalonians']],
    ['1ti', ['1 timothy', 'i timothy', 'first timothy']], ['2ti', ['2 timothy', 'ii timothy', 'second timothy']],
    ['tit', ['titus']], ['phm', ['philemon']], ['heb', ['hebrews']], ['jas', ['james']],
    ['1pe', ['1 peter', 'i peter', 'first peter']], ['2pe', ['2 peter', 'ii peter', 'second peter']],
    ['1jn', ['1 john', 'i john', 'first john']], ['2jn', ['2 john', 'ii john', 'second john']],
    ['3jn', ['3 john', 'iii john', 'third john']], ['jud', ['jude']],
    ['rev', ['revelation', 'revelation of john', 'the revelation']]
  ];

  var ALIAS_MAP = {};
  var BOOK_INDEX = {};
  ALIASES.forEach(function (pair, idx) {
    BOOK_INDEX[pair[0]] = idx;
    pair[1].forEach(function (name) { ALIAS_MAP[name] = pair[0]; });
  });

  function normalizeBook(text) {
    var c = String(text || '').toLowerCase().replace(/[^a-z0-9\s]/g, ' ').replace(/\s+/g, ' ').trim();
    if (ALIAS_MAP[c]) return ALIAS_MAP[c];
    var c2 = c.replace(/^(the\s+)?(book|letter|epistle|gospel)\s+(of|to\s+the|according\s+to)\s+/, '').trim();
    return ALIAS_MAP[c2] || null;
  }

  function cleanText(s) {
    return String(s || '')
      .replace(/([a-zA-Z])-\s+([a-z])/g, '$1$2')
      .replace(/\[[a-zA-Z0-9]{1,2}\]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function loadPdfJs() {
    if (global.pdfjsLib) {
      global.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
      return Promise.resolve(global.pdfjsLib);
    }
    return new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      script.src = PDFJS_CDN;
      script.async = true;
      script.onload = function () {
        if (!global.pdfjsLib) { reject(new Error('PDF.js failed to initialize')); return; }
        global.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
        resolve(global.pdfjsLib);
      };
      script.onerror = function () {
        reject(new Error('Could not load PDF.js from CDN. Check internet connection or use tools/convert_2col_bible_pdf.py offline.'));
      };
      document.head.appendChild(script);
    });
  }

  function detectGutterX(items, pageWidth) {
    var bins = 80;
    var counts = new Array(bins).fill(0);
    items.forEach(function (it) {
      if (it.w > pageWidth * 0.52) return;
      var b0 = Math.max(0, Math.min(bins - 1, Math.floor((it.x / pageWidth) * bins)));
      var b1 = Math.max(0, Math.min(bins - 1, Math.floor(((it.x + it.w) / pageWidth) * bins)));
      for (var b = b0; b <= b1; b++) counts[b]++;
    });
    var lo = Math.floor(bins * 0.40);
    var hi = Math.floor(bins * 0.60);
    var best = lo;
    for (var i = lo + 1; i < hi; i++) {
      if (counts[i] < counts[best]) best = i;
    }
    return ((best + 0.5) / bins) * pageWidth;
  }

  function parseTwoColumnItems(lines, state, bodySize, supThreshold, chapThreshold, headingThreshold) {
    lines.forEach(function (lineItems) {
      lineItems.sort(function (a, b) { return a.x - b.x; });
      var full = lineItems.map(function (it) { return it.str; }).join(' ').replace(/\s+/g, ' ').trim();
      if (!full) return;

      var maxH = 0;
      lineItems.forEach(function (it) { if (it.h > maxH) maxH = it.h; });

      if (maxH >= headingThreshold && full.length <= 38) {
        var bid = normalizeBook(full);
        if (bid) { state.setBook(bid); return; }
        var mPs = full.match(/^PSALM\s+(\d{1,3})$/i);
        if (mPs) {
          state.setBook('psa');
          state.setChapter(Number(mPs[1]));
          state.startVerse(1);
          return;
        }
      }

      if (maxH < supThreshold && !/^\d{1,3}\s/.test(full)) return;

      lineItems.forEach(function (it) {
        var s = it.str.trim();
        if (!s) return;
        if (it.h >= chapThreshold && /^\d{1,3}$/.test(s)) {
          state.setChapter(Number(s));
          state.startVerse(1);
          return;
        }
        if (it.h <= supThreshold && /^\d{1,3}$/.test(s)) {
          state.startVerse(Number(s));
          return;
        }
        if (it.h <= supThreshold && /^[a-z]{1,2}$/.test(s)) return;

        var mLead = s.match(/^(\d{1,3})\s+(.+)$/);
        if (mLead && it.h <= bodySize * 1.1) {
          var cand = Number(mLead[1]);
          if (cand === state.verse + 1 || (state.verse === 0 && cand === 1)) {
            state.startVerse(cand);
            state.append(mLead[2]);
            return;
          }
        }
        state.append(s);
      });
    });
  }

  function groupIntoLines(items, yTol) {
    items.sort(function (a, b) {
      if (Math.abs(a.yTop - b.yTop) <= yTol) return a.x - b.x;
      return a.yTop - b.yTop;
    });
    var lines = [];
    items.forEach(function (it) {
      if (lines.length) {
        var prevY = lines[lines.length - 1][0].yTop;
        if (Math.abs(it.yTop - prevY) <= yTol) {
          lines[lines.length - 1].push(it);
          return;
        }
      }
      lines.push([it]);
    });
    return lines;
  }

  function parseFile(file, opts) {
    opts = opts || {};
    var startPage = Math.max(1, Number(opts.startPage) || 1);
    var topPct = opts.topMargin != null ? opts.topMargin : 0.06;
    var bottomPct = opts.bottomMargin != null ? opts.bottomMargin : 0.055;
    var onProgress = opts.onProgress || function () {};

    return loadPdfJs().then(function (pdfjs) {
      return file.arrayBuffer().then(function (buf) {
        return pdfjs.getDocument({ data: buf }).promise;
      });
    }).then(async function (pdf) {
      var total = pdf.numPages;
      var maxChapters = {};
      (global.BIBLE_META || []).forEach(function (b) { maxChapters[b.id] = b.chapters; });

      // Estimate body font size from sampled pages
      var hist = {};
      var step = Math.max(1, Math.floor((total - startPage + 1) / 10));
      for (var sp = startPage; sp <= total; sp += step) {
        var pg = await pdf.getPage(sp);
        var tc = await pg.getTextContent();
        tc.items.forEach(function (it) {
          if (!it.str || it.str.trim().length < 4) return;
          var h = Math.round(Math.abs(it.height || it.transform[3] || 9) * 2) / 2;
          hist[h] = (hist[h] || 0) + it.str.trim().length;
        });
      }
      var bodySize = 9;
      var bestCnt = 0;
      Object.keys(hist).forEach(function (k) {
        if (hist[k] > bestCnt) { bestCnt = hist[k]; bodySize = Number(k); }
      });

      var supThreshold = bodySize * 0.86;
      var chapThreshold = bodySize * 1.42;
      var headingThreshold = bodySize * 1.15;

      var data = {};
      var parser = {
        bookId: null,
        chapter: 0,
        verse: 0,
        buf: [],
        flush: function () {
          if (this.bookId && this.chapter >= 1 && this.verse >= 1 && this.buf.length) {
            var txt = cleanText(this.buf.join(' '));
            if (txt) {
              var ck = this.bookId + ':' + this.chapter;
              if (!data[ck]) data[ck] = {};
              var vk = String(this.verse);
              data[ck][vk] = data[ck][vk] ? cleanText(data[ck][vk] + ' ' + txt) : txt;
            }
          }
          this.buf = [];
        },
        setBook: function (bid) {
          if (this.bookId && BOOK_INDEX[bid] < BOOK_INDEX[this.bookId] - 2) return;
          if (bid !== this.bookId) {
            this.flush();
            this.bookId = bid;
            this.chapter = 1;
            this.verse = 0;
          }
        },
        setChapter: function (ch) {
          if (!this.bookId) return;
          var maxC = maxChapters[this.bookId] || 150;
          if (ch < 1 || ch > maxC) return;
          if (this.chapter === 0 || ch === this.chapter + 1 || (ch === 1 && this.verse === 0) || (ch > this.chapter && ch <= this.chapter + 3)) {
            this.flush();
            this.chapter = ch;
            this.verse = 0;
          }
        },
        startVerse: function (v) {
          if (!this.bookId || this.chapter < 1 || v < 1 || v > 176) return;
          if (this.verse === 0 && v <= 2) { this.flush(); this.verse = v; }
          else if (v > this.verse && v <= this.verse + 4) { this.flush(); this.verse = v; }
          else { this.buf.push(String(v)); }
        },
        append: function (t) {
          if (this.bookId && this.chapter >= 1 && this.verse >= 1) this.buf.push(t);
        }
      };

      for (var pno = startPage; pno <= total; pno++) {
        if (pno % 5 === 0 || pno === startPage || pno === total) {
          onProgress(pno, total, Object.keys(data).length);
        }
        var page = await pdf.getPage(pno);
        var vp = page.getViewport({ scale: 1 });
        var pw = vp.width;
        var ph = vp.height;
        var yMin = ph * topPct;
        var yMax = ph * (1 - bottomPct);
        var content = await page.getTextContent();

        var items = [];
        content.items.forEach(function (it) {
          if (!it.str || !it.str.trim()) return;
          var h = Math.abs(it.height || it.transform[3] || bodySize);
          var x = it.transform[4];
          var yTop = ph - it.transform[5];
          if (yTop < yMin || yTop > yMax) return;
          items.push({ str: it.str, x: x, w: it.width || 0, yTop: yTop, h: h });
        });
        if (!items.length) continue;

        var gutterX = detectGutterX(items, pw);
        var yTol = Math.max(bodySize * 0.55, 5);
        var wide = [];
        var left = [];
        var right = [];

        items.forEach(function (it) {
          var isWide = (it.x < gutterX - 18 && it.x + it.w > gutterX + 18) || (it.h >= bodySize * 1.5 && it.w > pw * 0.25);
          if (isWide) wide.push(it);
          else if ((it.x + it.w / 2) < gutterX) left.push(it);
          else right.push(it);
        });

        // Wide spanning book titles first
        groupIntoLines(wide, yTol).forEach(function (ln) {
          var txt = ln.map(function (i) { return i.str; }).join(' ').replace(/\s+/g, ' ').trim();
          var bid = normalizeBook(txt);
          if (bid) parser.setBook(bid);
        });

        // Left column top-to-bottom, then right column top-to-bottom
        parseTwoColumnItems(groupIntoLines(left, yTol), parser, bodySize, supThreshold, chapThreshold, headingThreshold);
        parseTwoColumnItems(groupIntoLines(right, yTol), parser, bodySize, supThreshold, chapThreshold, headingThreshold);
      }

      parser.flush();
      var chapterKeys = Object.keys(data);
      var booksSet = {};
      var verseCount = 0;
      chapterKeys.forEach(function (k) {
        booksSet[k.split(':')[0]] = true;
        verseCount += Object.keys(data[k]).length;
      });
      return {
        data: data,
        stats: {
          pages: total - startPage + 1,
          books: Object.keys(booksSet).length,
          chapters: chapterKeys.length,
          verses: verseCount,
          bodySize: bodySize
        }
      };
    });
  }

  global.PDF_BIBLE_IMPORTER = {
    parseFile: parseFile
  };
})(typeof window !== 'undefined' ? window : globalThis);
