/* Pure-JavaScript Zero-Dependency PDF 1.4 Vector Generator
 * Styled to match the clean 30-Minute Sermon Outline editorial format:
 *  - Crisp white header with burgundy kicker, bold serif title & rule
 *  - Movement | Scripture Focus | Pacing overview table
 *  - PRIMARY READING cream callout with burgundy left bar
 *  - Right-aligned minute pacing beside each movement heading
 *  - Inline primary + supporting Scripture blocks
 *  - Bold-label pulpit bullet points
 *  - Optional Word Study, Commentaries, Discussion Questions & Prayer appendix
 * Works 100% offline (even via file://) with exact byte-accurate xref offsets.
 */
(function (global) {
  'use strict';

  var PAGE_W = 612;   // US Letter 8.5 in * 72 pt
  var PAGE_H = 792;   // 11 in * 72 pt
  var MARGIN_L = 54;
  var MARGIN_R = 54;
  var CONTENT_W = PAGE_W - MARGIN_L - MARGIN_R; // 504 pt
  var TOP_Y = 742;
  var BOTTOM_Y = 56;

  // Editorial palette matching user's model PDF
  var C_BURGUNDY = [0.486, 0.145, 0.125]; // deep crimson-burgundy (#7c2520)
  var C_SLATE    = [0.580, 0.620, 0.675]; // cool soft bar for supporting verse blocks
  var C_INK      = [0.110, 0.105, 0.105];
  var C_MUTED    = [0.360, 0.375, 0.405];
  var C_RULE     = [0.850, 0.835, 0.815];
  var C_ROW_ALT  = [0.973, 0.969, 0.962];
  var C_CREAM    = [0.965, 0.945, 0.922];
  var C_WHITE    = [1, 1, 1];

  function sanitizeText(str) {
    if (str == null) return '';
    return String(str)
      .replace(/[\u2018\u2019\u201A\u2032]/g, "'")
      .replace(/[\u201C\u201D\u201E\u2033]/g, '"')
      .replace(/[\u2013\u2014]/g, '-')
      .replace(/--+/g, '-')
      .replace(/\u2026/g, '...')
      .replace(/\u2022/g, '-')
      .replace(/\u00A0/g, ' ')
      .replace(/\u2192/g, '->')
      .replace(/\u2190/g, '<-')
      .replace(/[^\x20-\x7E\xA1-\xFF\n]/g, '')
      .replace(/[ \t]+/g, ' ')
      .trim();
  }

  function pdfEscape(str) {
    return str
      .replace(/\\/g, '\\\\')
      .replace(/\(/g, '\\(')
      .replace(/\)/g, '\\)')
      .replace(/\r/g, '');
  }

  function charWidth(ch, fontKey, fontSize) {
    var factor = (fontKey === 'HB' || fontKey === 'HR' || fontKey === 'HI') ? 0.545 : 0.465;
    if (fontKey === 'TB') factor = 0.495;
    if (fontKey === 'TI') factor = 0.455;
    if (ch === ' ') return fontSize * (fontKey === 'TB' || fontKey === 'HB' ? 0.28 : 0.26);
    if ('ilI.,;:!|\'`'.indexOf(ch) !== -1) factor *= 0.52;
    else if ('fjrt()[]"-'.indexOf(ch) !== -1) factor *= 0.72;
    else if ('mwMWQGOD@%'.indexOf(ch) !== -1) factor *= 1.48;
    else if (ch >= 'A' && ch <= 'Z') factor *= 1.24;
    return fontSize * factor;
  }

  function measureText(text, fontKey, fontSize) {
    var w = 0;
    for (var i = 0; i < text.length; i++) w += charWidth(text[i], fontKey, fontSize);
    return w;
  }

  function wrapLines(rawText, fontKey, fontSize, maxWidth) {
    var text = sanitizeText(rawText);
    if (!text) return [];
    var paragraphs = text.split('\n');
    var result = [];
    for (var p = 0; p < paragraphs.length; p++) {
      var para = paragraphs[p].trim();
      if (!para) { result.push(''); continue; }
      var words = para.split(' ');
      var line = '';
      for (var i = 0; i < words.length; i++) {
        var word = words[i];
        var candidate = line ? line + ' ' + word : word;
        if (measureText(candidate, fontKey, fontSize) <= maxWidth) {
          line = candidate;
        } else {
          if (line) result.push(line);
          if (measureText(word, fontKey, fontSize) > maxWidth) {
            var chunk = '';
            for (var c = 0; c < word.length; c++) {
              if (measureText(chunk + word[c], fontKey, fontSize) > maxWidth && chunk) {
                result.push(chunk); chunk = word[c];
              } else { chunk += word[c]; }
            }
            line = chunk;
          } else { line = word; }
        }
      }
      if (line) result.push(line);
    }
    return result;
  }

  function fmt(n) { return Number(n.toFixed(2)); }
  function rg(c) { return fmt(c[0]) + ' ' + fmt(c[1]) + ' ' + fmt(c[2]) + ' rg\n'; }
  function RG(c) { return fmt(c[0]) + ' ' + fmt(c[1]) + ' ' + fmt(c[2]) + ' RG\n'; }

  function createDoc(footerLeftText) {
    var pages = [];
    var cur = '';
    var y = TOP_Y;

    function newPage() {
      if (cur !== '') pages.push(cur);
      cur = '';
      y = TOP_Y;
    }

    function ensureSpace(needed) {
      if (y - needed < BOTTOM_Y) {
        newPage();
        y = TOP_Y;
      }
    }

    function drawRect(x, yBottom, w, h, fillColor, strokeColor, lineWidth) {
      if (fillColor) cur += rg(fillColor);
      if (strokeColor) cur += RG(strokeColor) + fmt(lineWidth || 0.6) + ' w\n';
      cur += fmt(x) + ' ' + fmt(yBottom) + ' ' + fmt(w) + ' ' + fmt(h) + ' re ';
      if (fillColor && strokeColor) cur += 'B\n';
      else if (fillColor) cur += 'f\n';
      else cur += 'S\n';
    }

    function drawLine(x1, y1, x2, y2, color, width) {
      cur += RG(color || C_RULE) + fmt(width || 0.6) + ' w\n';
      cur += fmt(x1) + ' ' + fmt(y1) + ' m ' + fmt(x2) + ' ' + fmt(y2) + ' l S\n';
    }

    function drawText(text, x, yBaseline, fontKey, fontSize, color) {
      var safe = pdfEscape(sanitizeText(text));
      cur += 'BT\n/' + fontKey + ' ' + fmt(fontSize) + ' Tf\n' + rg(color || C_INK);
      cur += fmt(x) + ' ' + fmt(yBaseline) + ' Td\n(' + safe + ') Tj\nET\n';
    }

    function drawRichParagraph(segments, x, maxW, fontSize, lineHeight) {
      // Group consecutive tokens into same-font runs so PDF uses REAL glyph kerning & spacing!
      var words = [];
      segments.forEach(function (seg) {
        var clean = sanitizeText(seg.text);
        if (!clean) return;
        clean.split(' ').forEach(function (w) {
          words.push({ word: w, font: seg.font, color: seg.color || C_INK });
        });
      });
      var lines = [];
      var curLine = [];
      var curW = 0;
      words.forEach(function (token) {
        var spaceW = curLine.length ? measureText(' ', token.font, fontSize) : 0;
        var wW = measureText(token.word, token.font, fontSize);
        if (curLine.length && curW + spaceW + wW > maxW) {
          lines.push(curLine);
          curLine = [token];
          curW = wW;
        } else {
          curLine.push(token);
          curW += spaceW + wW;
        }
      });
      if (curLine.length) lines.push(curLine);

      lines.forEach(function (ln) {
        ensureSpace(lineHeight);
        // Merge adjacent same-font/color words into single Tj runs for razor-sharp native kerning!
        var runs = [];
        ln.forEach(function (tok, idx) {
          var prefix = idx > 0 ? ' ' : '';
          var last = runs[runs.length - 1];
          if (last && last.font === tok.font && last.color === tok.color) {
            last.text += prefix + tok.word;
          } else {
            runs.push({ font: tok.font, color: tok.color, text: prefix + tok.word });
          }
        });
        cur += 'BT\n' + fmt(x) + ' ' + fmt(y - fontSize) + ' Td\n';
        runs.forEach(function (run) {
          cur += '/' + run.font + ' ' + fmt(fontSize) + ' Tf\n' + rg(run.color);
          cur += '(' + pdfEscape(run.text) + ') Tj\n';
        });
        cur += 'ET\n';
        y -= lineHeight;
      });
    }

    function writeWrapped(text, opts) {
      opts = opts || {};
      var font = opts.font || 'TR';
      var size = opts.size || 10.2;
      var lh = opts.lineHeight || (size * 1.44);
      var x = opts.x != null ? opts.x : MARGIN_L;
      var maxW = opts.width != null ? opts.width : CONTENT_W;
      var color = opts.color || C_INK;
      var lines = wrapLines(text, font, size, maxW);
      lines.forEach(function (ln) {
        ensureSpace(lh);
        if (ln !== '') drawText(ln, x, y - size, font, size, color);
        y -= lh;
      });
      y -= (opts.spaceAfter || 0);
    }

    /* Model-style movement heading with right-aligned pacing ("7 Minutes") */
    function addMovementHeading(title, pacingLabel) {
      ensureSpace(112);
      y -= 10;
      var maxTitleW = pacingLabel ? CONTENT_W - 88 : CONTENT_W;
      var tLines = wrapLines(title, 'TB', 13.5, maxTitleW);
      var firstY = y;
      tLines.forEach(function (ln, idx) {
        drawText(ln, MARGIN_L, y - 13, 'TB', 13.5, C_BURGUNDY);
        if (idx === 0 && pacingLabel) {
          var pw = measureText(sanitizeText(pacingLabel), 'HB', 8.5);
          drawText(pacingLabel, MARGIN_L + CONTENT_W - pw, firstY - 11.5, 'HB', 8.5, C_MUTED);
        }
        y -= 17;
      });
      drawLine(MARGIN_L, y - 2, MARGIN_L + CONTENT_W, y - 2, C_RULE, 0.7);
      y -= 12;
    }

    /* Stacked quote block with vertical accent bar (matching model's Scripture blocks) */
    function addScriptureQuoteStack(blocks) {
      // blocks: [{ label, text }]
      var valid = (blocks || []).filter(function (b) { return b && b.text; });
      if (!valid.length) return;
      var innerW = CONTENT_W - 22;
      var totalH = 6;
      var prepared = valid.map(function (b) {
        var lines = wrapLines('"' + sanitizeText(b.text) + '"', 'TI', 9.9, innerW);
        var h = 13 + lines.length * 14 + 4;
        totalH += h;
        return { label: b.label, lines: lines };
      });
      ensureSpace(totalH + 8);
      var yTop = y;
      var yBot = yTop - totalH;
      drawRect(MARGIN_L + 6, yBot + 2, 2.2, totalH - 4, C_SLATE, null, 0);
      var cy = yTop - 3;
      prepared.forEach(function (item) {
        drawText(item.label, MARGIN_L + 16, cy - 8, 'HB', 8.2, C_BURGUNDY);
        cy -= 13;
        item.lines.forEach(function (ln) {
          drawText(ln, MARGIN_L + 16, cy - 9.9, 'TI', 9.9, [0.22, 0.25, 0.30]);
          cy -= 14;
        });
        cy -= 4;
      });
      y = yBot - 10;
    }

    /* Primary Reading cream callout box */
    function addPrimaryReadingBox(label, text) {
      var innerW = CONTENT_W - 30;
      var lines = wrapLines(text, 'TI', 10.2, innerW);
      var boxH = 14 + 14 + lines.length * 14.8 + 12;
      ensureSpace(boxH + 10);
      var yTop = y;
      var yBot = yTop - boxH;
      drawRect(MARGIN_L, yBot, CONTENT_W, boxH, C_CREAM, C_RULE, 0.5);
      drawRect(MARGIN_L, yBot, 3.5, boxH, C_BURGUNDY, null, 0);
      drawText(sanitizeText(label).toUpperCase(), MARGIN_L + 15, yTop - 18, 'HB', 8.0, C_BURGUNDY);
      var ty = yTop - 31;
      lines.forEach(function (ln) {
        drawText(ln, MARGIN_L + 15, ty - 10.2, 'TI', 10.2, C_INK);
        ty -= 14.8;
      });
      y = yBot - 14;
    }

    /* Model-style bullet with bold short lead label */
    function addLabeledBullet(label, bodyText) {
      var lead = sanitizeText(label);
      var body = sanitizeText(bodyText);
      if (!lead && !body) return;
      ensureSpace(24);
      // Small crisp bullet dot
      drawRect(MARGIN_L + 5, y - 7.5, 2.8, 2.8, C_INK, null, 0);
      var segs = [];
      if (lead) segs.push({ text: lead + ':', font: 'TB', color: C_INK });
      if (body) segs.push({ text: body, font: 'TR', color: C_INK });
      drawRichParagraph(segs, MARGIN_L + 15, CONTENT_W - 15, 10.1, 14.6);
      y -= 6;
    }

    /* Pacing overview table */
    function addPacingTable(rows) {
      if (!rows || !rows.length) return;
      var col1 = CONTENT_W * 0.56;
      var col2 = CONTENT_W * 0.30;
      var col3 = CONTENT_W - col1 - col2;
      var rowH = 22;
      var totalH = (rows.length + 1) * rowH;
      ensureSpace(totalH + 14);

      // Header row (burgundy fill, crisp white labels!)
      drawRect(MARGIN_L, y - rowH, CONTENT_W, rowH, C_BURGUNDY, null, 0);
      drawText('Movement', MARGIN_L + 10, y - 14.5, 'HB', 8.4, C_WHITE);
      drawText('Scripture Focus', MARGIN_L + col1 + 8, y - 14.5, 'HB', 8.4, C_WHITE);
      drawText('Pacing', MARGIN_L + col1 + col2 + 8, y - 14.5, 'HB', 8.4, C_WHITE);
      y -= rowH;

      rows.forEach(function (r, idx) {
        var bg = idx % 2 === 1 ? C_ROW_ALT : C_WHITE;
        drawRect(MARGIN_L, y - rowH, CONTENT_W, rowH, bg, C_RULE, 0.4);
        var mov = sanitizeText(r.movement);
        if (measureText(mov, 'HR', 8.6) > col1 - 14) mov = mov.slice(0, 44) + '...';
        var scr = sanitizeText(r.scripture);
        if (measureText(scr, 'HR', 8.4) > col2 - 12) scr = scr.slice(0, 24) + '...';
        drawText(mov, MARGIN_L + 10, y - 14.5, 'HR', 8.6, C_INK);
        drawText(scr, MARGIN_L + col1 + 8, y - 14.5, 'HR', 8.4, C_MUTED);
        drawText(sanitizeText(r.pacing), MARGIN_L + col1 + col2 + 8, y - 14.5, 'HB', 8.5, C_BURGUNDY);
        y -= rowH;
      });
      y -= 14;
    }

    function finalize() {
      if (cur !== '') pages.push(cur);
      var total = pages.length;

      for (var i = 0; i < total; i++) {
        var f = '';
        f += RG(C_RULE) + '0.5 w\n' + fmt(MARGIN_L) + ' 40 m ' + fmt(MARGIN_L + CONTENT_W) + ' 40 l S\n';
        var left = sanitizeText(footerLeftText || 'Verbum Studio - Sermon Outline');
        if (left.length > 74) left = left.slice(0, 71) + '...';
        f += 'BT\n/HR 7.8 Tf\n' + rg(C_MUTED) + fmt(MARGIN_L) + ' 27 Td\n(' + pdfEscape(left) + ') Tj\nET\n';
        var pLabel = 'Page ' + (i + 1) + ' of ' + total;
        var pW = measureText(pLabel, 'HR', 7.8);
        f += 'BT\n/HR 7.8 Tf\n' + rg(C_MUTED) + fmt(MARGIN_L + CONTENT_W - pW) + ' 27 Td\n(' + pLabel + ') Tj\nET\n';
        pages[i] = f + pages[i];
      }

      var objects = [];
      function addObj(body) { objects.push(body); return objects.length; }

      var catalogId = addObj('');
      var pagesId = addObj('');
      var fTR = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >>');
      var fTB = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold /Encoding /WinAnsiEncoding >>');
      var fTI = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Times-Italic /Encoding /WinAnsiEncoding >>');
      var fHR = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
      var fHB = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
      var fHI = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>');

      var pageIds = pages.map(function (stream) {
        var contentId = addObj('<< /Length ' + stream.length + ' >>\nstream\n' + stream + '\nendstream');
        return addObj(
          '<< /Type /Page /Parent ' + pagesId + ' 0 R ' +
          '/MediaBox [0 0 ' + PAGE_W + ' ' + PAGE_H + '] ' +
          '/Resources << /Font << ' +
          '/TR ' + fTR + ' 0 R /TB ' + fTB + ' 0 R /TI ' + fTI + ' 0 R ' +
          '/HR ' + fHR + ' 0 R /HB ' + fHB + ' 0 R /HI ' + fHI + ' 0 R ' +
          '>> >> /Contents ' + contentId + ' 0 R >>'
        );
      });

      objects[catalogId - 1] = '<< /Type /Catalog /Pages ' + pagesId + ' 0 R >>';
      objects[pagesId - 1] = '<< /Type /Pages /Kids [' + pageIds.map(function (id) { return id + ' 0 R'; }).join(' ') + '] /Count ' + pageIds.length + ' >>';

      var out = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
      var offsets = [0];
      objects.forEach(function (obj, idx) {
        offsets.push(out.length);
        out += (idx + 1) + ' 0 obj\n' + obj + '\nendobj\n';
      });
      var xrefPos = out.length;
      out += 'xref\n0 ' + (objects.length + 1) + '\n0000000000 65535 f \n';
      for (var x = 1; x <= objects.length; x++) {
        out += String(offsets[x]).padStart(10, '0') + ' 00000 n \n';
      }
      out += 'trailer\n<< /Size ' + (objects.length + 1) + ' /Root ' + catalogId + ' 0 R >>\nstartxref\n' + xrefPos + '\n%%EOF\n';

      var bytes = new Uint8Array(out.length);
      for (var k = 0; k < out.length; k++) bytes[k] = out.charCodeAt(k) & 0xFF;
      return bytes;
    }

    return {
      drawLine: drawLine,
      drawText: drawText,
      drawRichParagraph: drawRichParagraph,
      writeWrapped: writeWrapped,
      addMovementHeading: addMovementHeading,
      addScriptureQuoteStack: addScriptureQuoteStack,
      addPrimaryReadingBox: addPrimaryReadingBox,
      addLabeledBullet: addLabeledBullet,
      addPacingTable: addPacingTable,
      getY: function () { return y; },
      setY: function (v) { y = v; },
      finalize: finalize
    };
  }

  function shortTrans(t) {
    return String(t || 'KJV').indexOf('NIV') !== -1 ? 'NIV' : 'KJV';
  }

  function buildSermonPDF(sermon) {
    var transTag = shortTrans(sermon.translation);
    var totalMin = (sermon.pacing && sermon.pacing.totalMinutes) || (sermon.length === 'devotional' ? 10 : (sermon.length === 'deep' ? 45 : 30));
    var footerLeft = (sermon.title || 'Sermon Outline') + ' - ' + totalMin + '-Minute Sermon Outline (' + transTag + ')';
    var doc = createDoc(footerLeft);

    // === CLEAN EDITORIAL HEADER (matching user's model!) ===
    var kicker = totalMin + '-MINUTE ' + String(sermon.style || 'SERMON').toUpperCase() + ' OUTLINE';
    doc.drawText(kicker, MARGIN_L, TOP_Y - 12, 'HB', 8.5, C_BURGUNDY);
    doc.setY(TOP_Y - 18);

    var titleLines = wrapLines(sermon.title || 'Untitled Sermon', 'TB', 24, CONTENT_W);
    titleLines.slice(0, 2).forEach(function (ln) {
      doc.drawText(ln, MARGIN_L, doc.getY() - 22, 'TB', 23.5, C_INK);
      doc.setY(doc.getY() - 27);
    });
    doc.setY(doc.getY() - 2);

    var supStr = (sermon.supportRefs && sermon.supportRefs.length) ? sermon.supportRefs.slice(0, 4).join('; ') : '';
    var metaSegs = [
      { text: 'Primary Text:', font: 'TB', color: C_INK },
      { text: (sermon.primaryRefLabel || 'Selected Scripture') + ' (' + transTag + ')', font: 'TR', color: C_MUTED }
    ];
    if (supStr) {
      metaSegs.push({ text: '|', font: 'TR', color: C_RULE });
      metaSegs.push({ text: 'Supporting:', font: 'TB', color: C_INK });
      metaSegs.push({ text: supStr, font: 'TR', color: C_MUTED });
    }
    doc.drawRichParagraph(metaSegs, MARGIN_L, CONTENT_W, 8.9, 12.5);
    doc.setY(doc.getY() - 6);
    doc.drawLine(MARGIN_L, doc.getY(), MARGIN_L + CONTENT_W, doc.getY(), C_BURGUNDY, 2.2);
    doc.setY(doc.getY() - 16);

    // === PACING OVERVIEW TABLE ===
    var pacing = sermon.pacing || {};
    if (pacing.tableRows && pacing.tableRows.length) {
      doc.addPacingTable(pacing.tableRows);
    }

    // === PRIMARY READING CALLOUT ===
    if (sermon.scriptureText) {
      doc.addPrimaryReadingBox('Primary Reading - ' + (sermon.primaryRefLabel || '') + ' (' + transTag + ')', sermon.scriptureText);
    }

    // === INTRODUCTION ===
    doc.addMovementHeading(
      sermon.introTitle || 'Introduction: Opening the Text',
      (pacing.introMin || 4) + ' Minutes'
    );
    if (sermon.bigIdea) {
      doc.drawRichParagraph([
        { text: 'Big Idea:', font: 'TB', color: C_INK },
        { text: sermon.bigIdea, font: 'TR', color: C_INK }
      ], MARGIN_L, CONTENT_W, 10.2, 14.8);
      doc.setY(doc.getY() - 8);
    }
    if (sermon.introBullets && sermon.introBullets.length) {
      sermon.introBullets.forEach(function (b) { doc.addLabeledBullet(b.label, b.text); });
    } else if (sermon.introduction) {
      doc.writeWrapped(sermon.introduction, { font: 'TR', size: 10.1, spaceAfter: 6 });
    }

    // === NUMBERED SERMON MOVEMENTS ===
    (sermon.points || []).forEach(function (pt, idx) {
      var cleanTitle = String(pt.title || ('Point ' + (idx + 1))).replace(/^\d+\.\s*/, '');
      doc.addMovementHeading((idx + 1) + '. ' + cleanTitle, (pt.minutes || pacing.pointMin || 7) + ' Minutes');

      var qBlocks = [];
      if (pt.verseText) qBlocks.push({ label: (pt.refLabel || '') + ' (' + transTag + ')', text: pt.verseText });
      if (pt.supportVerseText && pt.supportRefLabel) {
        qBlocks.push({ label: pt.supportRefLabel + ' (' + transTag + ')', text: pt.supportVerseText });
      }
      doc.addScriptureQuoteStack(qBlocks);

      if (pt.bullets && pt.bullets.length) {
        pt.bullets.forEach(function (b) { doc.addLabeledBullet(b.label, b.text); });
      } else {
        if (pt.exposition) doc.writeWrapped(pt.exposition, { font: 'TR', size: 10.1, spaceAfter: 5 });
        if (pt.application) doc.addLabeledBullet('Application', pt.application);
      }
    });

    // === CONCLUSION ===
    doc.addMovementHeading(
      sermon.conclusionTitle || 'Conclusion: Our Response',
      (pacing.conclusionMin || 5) + ' Minutes'
    );
    if (sermon.conclusionVerseText && sermon.conclusionRefLabel) {
      doc.addScriptureQuoteStack([{ label: sermon.conclusionRefLabel + ' (' + transTag + ')', text: sermon.conclusionVerseText }]);
    }
    if (sermon.conclusionBullets && sermon.conclusionBullets.length) {
      sermon.conclusionBullets.forEach(function (b) { doc.addLabeledBullet(b.label, b.text); });
    } else if (sermon.conclusion) {
      doc.writeWrapped(sermon.conclusion, { font: 'TR', size: 10.1, spaceAfter: 6 });
    }

    // === OPTIONAL STUDY APPENDIX (Word Study / Commentaries / Discussion / Prayer / Notes) ===
    var hasAppendix = sermon.wordStudy || (sermon.commentaries && sermon.commentaries.length) ||
                      (sermon.questions && sermon.questions.length) || sermon.prayer || sermon.customNotes || sermon.illustration;
    if (hasAppendix) {
      if (sermon.illustration) {
        doc.addMovementHeading('Illustration', null);
        doc.writeWrapped(sermon.illustration, { font: 'TI', size: 10.0, spaceAfter: 6 });
      }
      if (sermon.wordStudy) {
        var ws = sermon.wordStudy;
        doc.addMovementHeading('Word Study: ' + ws.english + ' (' + ws.strongs + ')', ws.lang);
        doc.addLabeledBullet(ws.term + ' (' + ws.pron + ')', ws.definition + ' ' + ws.theology);
      }
      if (sermon.commentaries && sermon.commentaries.length) {
        doc.addMovementHeading('Commentary Perspectives', 'Study Desk');
        sermon.commentaries.forEach(function (cm) {
          doc.addLabeledBullet(cm.name + (cm.badge ? ' [' + cm.badge + ']' : ''), cm.text);
        });
      }
      if (sermon.questions && sermon.questions.length) {
        doc.addMovementHeading('Discussion Questions', 'Small Group');
        sermon.questions.forEach(function (q, qi) {
          doc.writeWrapped((qi + 1) + '. ' + q, { font: 'TR', size: 9.9, x: MARGIN_L + 10, width: CONTENT_W - 10, lineHeight: 14, spaceAfter: 3 });
        });
      }
      if (sermon.prayer) {
        doc.addMovementHeading('Closing Prayer', 'Benediction');
        doc.addPrimaryReadingBox('Prayer', sermon.prayer);
      }
      if (sermon.customNotes) {
        doc.addMovementHeading('Preacher Notes', null);
        doc.writeWrapped(sermon.customNotes, { font: 'TR', size: 9.8, spaceAfter: 4 });
      }
    }

    return doc.finalize();
  }

  function downloadPDF(sermon, filename) {
    var bytes = buildSermonPDF(sermon);
    var safeName = (filename || sermon.title || 'sermon-outline')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60) || 'sermon-outline';
    var fullFilename = safeName + '.pdf';
    var blob = new Blob([bytes], { type: 'application/pdf' });

    var isMobile = typeof navigator !== 'undefined' && /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || '');
    if (isMobile && typeof File !== 'undefined' && navigator.share && navigator.canShare) {
      try {
        var pdfFile = new File([blob], fullFilename, { type: 'application/pdf' });
        if (navigator.canShare({ files: [pdfFile] })) {
          navigator.share({ files: [pdfFile], title: sermon.title || 'Sermon Outline PDF' })
            .catch(function (err) {
              if (err && err.name !== 'AbortError') triggerBlobDownload(blob, fullFilename);
            });
          return bytes.byteLength;
        }
      } catch (e) { /* fallback */ }
    }
    triggerBlobDownload(blob, fullFilename);
    return bytes.byteLength;
  }

  function triggerBlobDownload(blob, fullFilename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = fullFilename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 500);
  }

  global.PDF_GEN = {
    buildSermonPDF: buildSermonPDF,
    downloadPDF: downloadPDF,
    sanitizeText: sanitizeText
  };
})(typeof window !== 'undefined' ? window : globalThis);
