/* Pure-JavaScript Zero-Dependency PDF 1.4 Vector Generator
 * Works 100% offline (even when opened via file://) with zero CDN dependencies.
 * Generates publication-grade, multi-page US Letter PDFs with burgundy/gold accents,
 * serif/sans typography hierarchy, callout boxes, running headers/footers, and exact xref offsets.
 */
(function (global) {
  'use strict';

  var PAGE_W = 612;   // 8.5 in * 72 pt
  var PAGE_H = 792;   // 11 in * 72 pt
  var MARGIN_L = 56;
  var MARGIN_R = 56;
  var CONTENT_W = PAGE_W - MARGIN_L - MARGIN_R; // 500 pt
  var TOP_Y = 736;
  var BOTTOM_Y = 58;

  // Color palette (normalized 0..1 RGB)
  var C_BURGUNDY = [0.486, 0.176, 0.071]; // #7c2d12
  var C_GOLD     = [0.706, 0.325, 0.035]; // #b45309
  var C_INK      = [0.110, 0.098, 0.090]; // #1c1917
  var C_MUTED    = [0.350, 0.320, 0.295]; // #59524b
  var C_RULE     = [0.855, 0.816, 0.761]; // #dad0c2
  var C_CREAM    = [0.976, 0.961, 0.933]; // #f9f5ee
  var C_CREAM_DK = [0.945, 0.918, 0.875]; // #f1eadf
  var C_WHITE    = [1, 1, 1];

  // Sanitize Unicode characters into safe WinAnsi / PDF ASCII
  function sanitizeText(str) {
    if (str == null) return '';
    return String(str)
      .replace(/[\u2018\u2019\u201A\u2032]/g, "'")
      .replace(/[\u201C\u201D\u201E\u2033]/g, '"')
      .replace(/[\u2013\u2014]/g, '-')
      .replace(/\u2026/g, '...')
      .replace(/\u2022/g, '-')
      .replace(/\u00A0/g, ' ')
      .replace(/\u2192/g, '->')
      .replace(/\u2190/g, '<-')
      .replace(/[^\x20-\x7E\xA1-\xFF\n]/g, '') // drop unsupported glyphs (raw Greek/Hebrew scripts)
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

  // Approximate character width ratio for built-in Type1 fonts (slightly conservative so text never overflows boxes)
  function charWidth(ch, fontKey, fontSize) {
    var factor = (fontKey === 'HB' || fontKey === 'HR') ? 0.56 : 0.50;
    if (fontKey === 'TB') factor = 0.53;
    if (fontKey === 'TI') factor = 0.49;
    if ('ilI.,;:!|\'` '.indexOf(ch) !== -1) factor *= 0.52;
    else if ('fjrt()[]"-'.indexOf(ch) !== -1) factor *= 0.72;
    else if ('mwMWQGOD@%'.indexOf(ch) !== -1) factor *= 1.50;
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
      if (!para) {
        result.push('');
        continue;
      }
      var words = para.split(' ');
      var line = '';
      for (var i = 0; i < words.length; i++) {
        var word = words[i];
        var candidate = line ? line + ' ' + word : word;
        if (measureText(candidate, fontKey, fontSize) <= maxWidth) {
          line = candidate;
        } else {
          if (line) result.push(line);
          // Break single extra-long word if needed
          if (measureText(word, fontKey, fontSize) > maxWidth) {
            var chunk = '';
            for (var c = 0; c < word.length; c++) {
              if (measureText(chunk + word[c], fontKey, fontSize) > maxWidth && chunk) {
                result.push(chunk);
                chunk = word[c];
              } else {
                chunk += word[c];
              }
            }
            line = chunk;
          } else {
            line = word;
          }
        }
      }
      if (line) result.push(line);
    }
    return result;
  }

  function fmt(n) {
    return Number(n.toFixed(2));
  }

  function rg(c) {
    return fmt(c[0]) + ' ' + fmt(c[1]) + ' ' + fmt(c[2]) + ' rg\n';
  }
  function RG(c) {
    return fmt(c[0]) + ' ' + fmt(c[1]) + ' ' + fmt(c[2]) + ' RG\n';
  }

  function createDoc(headerTitle) {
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
        // Leave room for running header
        y = TOP_Y - 14;
      }
    }

    function drawRect(x, yBottom, w, h, fillColor, strokeColor, lineWidth) {
      if (fillColor) cur += rg(fillColor);
      if (strokeColor) {
        cur += RG(strokeColor) + fmt(lineWidth || 0.7) + ' w\n';
      }
      cur += fmt(x) + ' ' + fmt(yBottom) + ' ' + fmt(w) + ' ' + fmt(h) + ' re ';
      if (fillColor && strokeColor) cur += 'B\n';
      else if (fillColor) cur += 'f\n';
      else cur += 'S\n';
    }

    function drawLine(x1, y1, x2, y2, color, width) {
      cur += RG(color || C_RULE) + fmt(width || 0.6) + ' w\n';
      cur += fmt(x1) + ' ' + fmt(y1) + ' m ' + fmt(x2) + ' ' + fmt(y2) + ' l S\n';
    }

    function drawTextLine(text, x, yBaseline, fontKey, fontSize, color) {
      var safe = pdfEscape(sanitizeText(text));
      cur += 'BT\n/' + fontKey + ' ' + fmt(fontSize) + ' Tf\n' + rg(color || C_INK);
      cur += fmt(x) + ' ' + fmt(yBaseline) + ' Td\n(' + safe + ') Tj\nET\n';
    }

    function writeWrapped(text, opts) {
      opts = opts || {};
      var font = opts.font || 'TR';
      var size = opts.size || 10.5;
      var lineHeight = opts.lineHeight || (size * 1.44);
      var x = opts.x != null ? opts.x : MARGIN_L;
      var maxW = opts.width != null ? opts.width : CONTENT_W;
      var color = opts.color || C_INK;
      var lines = wrapLines(text, font, size, maxW);
      for (var i = 0; i < lines.length; i++) {
        ensureSpace(lineHeight);
        if (lines[i] !== '') {
          drawTextLine(lines[i], x, y - size, font, size, color);
        }
        y -= lineHeight;
      }
      y -= (opts.spaceAfter || 0);
    }

    function addSectionHeading(numLabel, title) {
      ensureSpace(115);
      y -= 10;
      if (numLabel) {
        drawTextLine(numLabel.toUpperCase(), MARGIN_L, y - 8, 'HB', 7.5, C_GOLD);
        y -= 11;
      }
      drawTextLine(title, MARGIN_L, y - 13, 'TB', 13.5, C_BURGUNDY);
      y -= 18;
      drawLine(MARGIN_L, y, MARGIN_L + CONTENT_W, y, C_RULE, 0.8);
      y -= 10;
    }

    function addCalloutBox(label, bodyText, opts) {
      opts = opts || {};
      var bg = opts.bg || C_CREAM;
      var accent = opts.accent || C_BURGUNDY;
      var bodyFont = opts.font || 'TI';
      var bodySize = opts.size || 10.5;
      var lh = bodySize * 1.45;
      var innerW = CONTENT_W - 36;
      var lines = wrapLines(bodyText, bodyFont, bodySize, innerW);
      var boxH = 14 + (label ? 13 : 0) + (lines.length * lh) + 12;
      ensureSpace(boxH + 8);

      var yTop = y;
      var yBottom = yTop - boxH;
      drawRect(MARGIN_L, yBottom, CONTENT_W, boxH, bg, C_RULE, 0.5);
      drawRect(MARGIN_L, yBottom, 3.5, boxH, accent, null, 0);

      var ty = yTop - 11;
      if (label) {
        drawTextLine(label.toUpperCase(), MARGIN_L + 16, ty - 7, 'HB', 7.5, accent);
        ty -= 14;
      }
      for (var i = 0; i < lines.length; i++) {
        drawTextLine(lines[i], MARGIN_L + 16, ty - bodySize, bodyFont, bodySize, opts.color || C_INK);
        ty -= lh;
      }
      y = yBottom - (opts.spaceAfter != null ? opts.spaceAfter : 12);
    }

    function addSpacer(pt) {
      y -= pt;
    }

    function finalize() {
      if (cur !== '') pages.push(cur);
      var total = pages.length;

      // Inject running headers & footers onto every page
      for (var i = 0; i < total; i++) {
        var extra = '';
        if (i > 0) {
          var ht = sanitizeText(headerTitle || 'Sermon Manuscript');
          if (ht.length > 68) ht = ht.slice(0, 65) + '...';
          extra += 'BT\n/HI 8 Tf\n' + rg(C_MUTED) + fmt(MARGIN_L) + ' ' + fmt(PAGE_H - 36) + ' Td\n(' + pdfEscape(ht) + ') Tj\nET\n';
          extra += RG(C_RULE) + '0.5 w\n' + fmt(MARGIN_L) + ' ' + fmt(PAGE_H - 42) + ' m ' + fmt(MARGIN_L + CONTENT_W) + ' ' + fmt(PAGE_H - 42) + ' l S\n';
        }
        // Footer line + text
        extra += RG(C_RULE) + '0.5 w\n' + fmt(MARGIN_L) + ' 42 m ' + fmt(MARGIN_L + CONTENT_W) + ' 42 l S\n';
        extra += 'BT\n/HR 7.8 Tf\n' + rg(C_MUTED) + fmt(MARGIN_L) + ' 29 Td\n(Verbum Studio  -  Bible Study & Sermon Maker) Tj\nET\n';
        var pLabel = 'Page ' + (i + 1) + ' of ' + total;
        var pW = measureText(pLabel, 'HR', 7.8);
        extra += 'BT\n/HR 7.8 Tf\n' + rg(C_MUTED) + fmt(MARGIN_L + CONTENT_W - pW) + ' 29 Td\n(' + pLabel + ') Tj\nET\n';
        pages[i] = extra + pages[i];
      }

      // Build PDF binary objects with exact byte offsets
      var objects = [];
      function addObj(body) {
        objects.push(body);
        return objects.length;
      }

      var catalogId = addObj(''); // 1
      var pagesId = addObj('');   // 2
      var fTR = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Times-Roman /Encoding /WinAnsiEncoding >>');
      var fTB = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Times-Bold /Encoding /WinAnsiEncoding >>');
      var fTI = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Times-Italic /Encoding /WinAnsiEncoding >>');
      var fHR = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
      var fHB = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
      var fHI = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Oblique /Encoding /WinAnsiEncoding >>');

      var pageIds = [];
      for (var p = 0; p < pages.length; p++) {
        var stream = pages[p];
        var contentId = addObj('<< /Length ' + stream.length + ' >>\nstream\n' + stream + '\nendstream');
        var pageId = addObj(
          '<< /Type /Page /Parent ' + pagesId + ' 0 R ' +
          '/MediaBox [0 0 ' + PAGE_W + ' ' + PAGE_H + '] ' +
          '/Resources << /Font << ' +
          '/TR ' + fTR + ' 0 R /TB ' + fTB + ' 0 R /TI ' + fTI + ' 0 R ' +
          '/HR ' + fHR + ' 0 R /HB ' + fHB + ' 0 R /HI ' + fHI + ' 0 R ' +
          '>> >> /Contents ' + contentId + ' 0 R >>'
        );
        pageIds.push(pageId);
      }

      objects[catalogId - 1] = '<< /Type /Catalog /Pages ' + pagesId + ' 0 R >>';
      objects[pagesId - 1] = '<< /Type /Pages /Kids [' + pageIds.map(function (id) { return id + ' 0 R'; }).join(' ') + '] /Count ' + pageIds.length + ' >>';

      var out = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
      var offsets = [0];
      for (var o = 0; o < objects.length; o++) {
        offsets.push(out.length);
        out += (o + 1) + ' 0 obj\n' + objects[o] + '\nendobj\n';
      }
      var xrefPos = out.length;
      out += 'xref\n0 ' + (objects.length + 1) + '\n';
      out += '0000000000 65535 f \n';
      for (var x = 1; x <= objects.length; x++) {
        out += String(offsets[x]).padStart(10, '0') + ' 00000 n \n';
      }
      out += 'trailer\n<< /Size ' + (objects.length + 1) + ' /Root ' + catalogId + ' 0 R >>\n';
      out += 'startxref\n' + xrefPos + '\n%%EOF\n';

      var bytes = new Uint8Array(out.length);
      for (var k = 0; k < out.length; k++) {
        bytes[k] = out.charCodeAt(k) & 0xFF;
      }
      return bytes;
    }

    return {
      drawRect: drawRect,
      drawLine: drawLine,
      drawTextLine: drawTextLine,
      writeWrapped: writeWrapped,
      addSectionHeading: addSectionHeading,
      addCalloutBox: addCalloutBox,
      addSpacer: addSpacer,
      ensureSpace: ensureSpace,
      getY: function () { return y; },
      setY: function (v) { y = v; },
      finalize: finalize
    };
  }

  function buildSermonPDF(sermon) {
    var doc = createDoc(sermon.title || 'Sermon Manuscript');

    // === PAGE 1 COVER BANNER ===
    var bannerTop = PAGE_H - 36;
    var titleLines = wrapLines(sermon.title || 'Untitled Sermon', 'TB', 18.5, CONTENT_W - 36);
    var shownTitleLines = titleLines.slice(0, 2);
    var bannerH = shownTitleLines.length > 1 ? 116 : 94;
    doc.drawRect(MARGIN_L, bannerTop - bannerH, CONTENT_W, bannerH, C_BURGUNDY, null, 0);
    doc.drawRect(MARGIN_L, bannerTop - bannerH, CONTENT_W, 4, C_GOLD, null, 0);

    doc.drawTextLine(
      (sermon.style ? sermon.style.toUpperCase() + ' SERMON MANUSCRIPT' : 'SERMON MANUSCRIPT') +
      (sermon.series ? '  |  ' + sanitizeText(sermon.series).toUpperCase() : ''),
      MARGIN_L + 18, bannerTop - 22, 'HB', 7.5, [0.95, 0.82, 0.58]
    );

    var ty = bannerTop - 32;
    for (var t = 0; t < shownTitleLines.length; t++) {
      doc.drawTextLine(shownTitleLines[t], MARGIN_L + 18, ty - 17, 'TB', 18.5, C_WHITE);
      ty -= 23;
    }
    if (sermon.subtitle) {
      var subLines = wrapLines(sermon.subtitle, 'HI', 9.5, CONTENT_W - 36);
      doc.drawTextLine(subLines[0] || '', MARGIN_L + 18, bannerTop - bannerH + 17, 'HI', 9.5, [0.94, 0.89, 0.82]);
    }

    doc.setY(bannerTop - bannerH - 12);

    // === METADATA STRIP ===
    var metaH = 52;
    var metaY = doc.getY() - metaH;
    doc.drawRect(MARGIN_L, metaY, CONTENT_W, metaH, C_CREAM_DK, C_RULE, 0.5);
    var cols = [
      { label: 'PRIMARY TEXT', val1: sermon.primaryRefLabel || 'Selected Scripture', val2: (sermon.translation || 'KJV - Public Domain').replace(/[()]/g, '') },
      { label: 'AUDIENCE / LENGTH', val1: sermon.audience || 'General Congregation', val2: 'Est. ' + (sermon.lengthLabel || '25-30 min') },
      { label: 'PREACHER / DATE', val1: sermon.preacher || 'Pastor / Study Leader', val2: sermon.date || '' }
    ];
    var colW = CONTENT_W / 3;
    for (var c = 0; c < cols.length; c++) {
      var cx = MARGIN_L + (c * colW) + 12;
      if (c > 0) doc.drawLine(MARGIN_L + (c * colW), metaY + 8, MARGIN_L + (c * colW), metaY + metaH - 8, C_RULE, 0.5);
      doc.drawTextLine(cols[c].label, cx, metaY + metaH - 14, 'HB', 6.8, C_GOLD);
      doc.drawTextLine(sanitizeText(cols[c].val1).slice(0, 28), cx, metaY + 23, 'HB', 8.5, C_INK);
      doc.drawTextLine(sanitizeText(cols[c].val2).slice(0, 30), cx, metaY + 11, 'HR', 7.8, C_MUTED);
    }
    doc.setY(metaY - 14);

    // === BIG IDEA ===
    if (sermon.bigIdea) {
      doc.addCalloutBox('Central Big Idea / Thesis', sermon.bigIdea, {
        bg: C_CREAM, accent: C_GOLD, font: 'TB', size: 11, spaceAfter: 12
      });
    }

    // === SCRIPTURE READING ===
    if (sermon.scriptureText) {
      var transClean = sanitizeText(sermon.translation || 'KJV').replace(/[()]/g, '');
      doc.addCalloutBox(
        'Scripture Reading - ' + (sermon.primaryRefLabel || '') + '  |  ' + transClean,
        sermon.scriptureText,
        { bg: C_WHITE, accent: C_BURGUNDY, font: 'TI', size: 10.2, spaceAfter: 10 }
      );
    }

    // === INTRODUCTION ===
    if (sermon.introduction) {
      doc.addSectionHeading('Opening', 'Introduction');
      doc.writeWrapped(sermon.introduction, { font: 'TR', size: 10.3, spaceAfter: 8 });
    }

    // === WORD STUDY / CONCORDANCE ===
    if (sermon.wordStudy) {
      var ws = sermon.wordStudy;
      doc.addSectionHeading('Concordance & Original Language', ws.english + ' - "' + ws.term + '" (Strong\'s ' + ws.strongs + ')');
      doc.addCalloutBox(
        ws.lang + ' ' + ws.partOfSpeech + '  |  Pronunciation: ' + ws.pron,
        ws.definition + '\n\nTheological Significance: ' + ws.theology,
        { bg: C_CREAM, accent: C_GOLD, font: 'TR', size: 9.8, spaceAfter: 8 }
      );
    }

    // === COMMENTARY PERSPECTIVES ===
    if (sermon.commentaries && sermon.commentaries.length) {
      doc.addSectionHeading('Study Desk', 'Commentary Perspectives');
      for (var cm = 0; cm < sermon.commentaries.length; cm++) {
        var item = sermon.commentaries[cm];
        doc.ensureSpace(44);
        doc.writeWrapped(item.name + (item.badge ? '  [' + item.badge + ']' : ''), {
          font: 'HB', size: 8.6, color: C_BURGUNDY, lineHeight: 12, spaceAfter: 2
        });
        doc.writeWrapped(item.text, {
          font: 'TR', size: 9.6, color: C_INK, x: MARGIN_L + 10, width: CONTENT_W - 10, lineHeight: 13.6, spaceAfter: 7
        });
      }
    }

    // === MAIN SERMON POINTS ===
    if (sermon.points && sermon.points.length) {
      doc.addSectionHeading('Exposition & Message', 'Main Sermon Points');
      for (var i = 0; i < sermon.points.length; i++) {
        var pt = sermon.points[i];
        doc.ensureSpace(78);
        doc.writeWrapped((i + 1) + '. ' + pt.title, {
          font: 'TB', size: 11.8, color: C_INK, lineHeight: 15, spaceAfter: 2
        });
        if (pt.refLabel) {
          doc.writeWrapped(pt.refLabel + (pt.verseText ? '  -  "' + pt.verseText + '"' : ''), {
            font: 'TI', size: 9.4, color: C_BURGUNDY, x: MARGIN_L + 12, width: CONTENT_W - 12, lineHeight: 13.2, spaceAfter: 4
          });
        }
        if (pt.exposition) {
          doc.writeWrapped(pt.exposition, {
            font: 'TR', size: 10.2, x: MARGIN_L + 12, width: CONTENT_W - 12, lineHeight: 14.5, spaceAfter: 4
          });
        }
        if (pt.application) {
          doc.writeWrapped('Takeaway / Application: ' + pt.application, {
            font: 'HB', size: 9.0, color: C_MUTED, x: MARGIN_L + 12, width: CONTENT_W - 12, lineHeight: 12.8, spaceAfter: 10
          });
        }
      }
    }

    // === ILLUSTRATION ===
    if (sermon.illustration) {
      doc.addCalloutBox('Sermon Illustration', sermon.illustration, {
        bg: C_CREAM, accent: C_BURGUNDY, font: 'TI', size: 10, spaceAfter: 10
      });
    }

    // === CONCLUSION & ACTION STEPS ===
    if (sermon.conclusion) {
      doc.addSectionHeading('Closing Charge', 'Conclusion & Personal Application');
      doc.writeWrapped(sermon.conclusion, { font: 'TR', size: 10.3, spaceAfter: 6 });
    }
    if (sermon.actionSteps && sermon.actionSteps.length) {
      for (var a = 0; a < sermon.actionSteps.length; a++) {
        doc.writeWrapped('- ' + sermon.actionSteps[a], {
          font: 'TR', size: 10, x: MARGIN_L + 14, width: CONTENT_W - 14, lineHeight: 14, spaceAfter: 2
        });
      }
      doc.addSpacer(6);
    }

    // === DISCUSSION QUESTIONS ===
    if (sermon.questions && sermon.questions.length) {
      doc.addSectionHeading('Small Group & Reflection', 'Discussion Questions');
      for (var q = 0; q < sermon.questions.length; q++) {
        doc.writeWrapped((q + 1) + '. ' + sermon.questions[q], {
          font: 'TR', size: 10, x: MARGIN_L + 10, width: CONTENT_W - 10, lineHeight: 14.2, spaceAfter: 4
        });
      }
    }

    // === CLOSING PRAYER ===
    if (sermon.prayer) {
      doc.addSectionHeading('Benediction', 'Closing Prayer');
      doc.addCalloutBox(null, sermon.prayer, {
        bg: C_CREAM_DK, accent: C_GOLD, font: 'TI', size: 10.2, spaceAfter: 10
      });
    }

    // === PERSONAL NOTES ===
    if (sermon.customNotes) {
      doc.addSectionHeading('Preacher Notes', 'Additional Notes');
      doc.writeWrapped(sermon.customNotes, { font: 'TR', size: 9.8, spaceAfter: 6 });
    }

    // === SUPPORTING CROSS-REFERENCES ===
    if (sermon.supportRefs && sermon.supportRefs.length) {
      doc.ensureSpace(40);
      doc.addSpacer(6);
      doc.drawLine(MARGIN_L, doc.getY(), MARGIN_L + CONTENT_W, doc.getY(), C_RULE, 0.5);
      doc.addSpacer(6);
      doc.writeWrapped('Supporting Cross-References: ' + sermon.supportRefs.join('  |  '), {
        font: 'HR', size: 8.4, color: C_MUTED, lineHeight: 12, spaceAfter: 0
      });
    }

    return doc.finalize();
  }

  function downloadPDF(sermon, filename) {
    var bytes = buildSermonPDF(sermon);
    var safeName = (filename || sermon.title || 'sermon')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 60) || 'sermon';
    var fullFilename = safeName + '.pdf';
    var blob = new Blob([bytes], { type: 'application/pdf' });

    // On iOS Safari & Android Chrome, prefer native Share Sheet (Save to Files / WhatsApp / Mail / Print)
    var isMobile = typeof navigator !== 'undefined' && /iPhone|iPad|iPod|Android/i.test(navigator.userAgent || '');
    if (isMobile && typeof File !== 'undefined' && navigator.share && navigator.canShare) {
      try {
        var pdfFile = new File([blob], fullFilename, { type: 'application/pdf' });
        if (navigator.canShare({ files: [pdfFile] })) {
          navigator.share({
            files: [pdfFile],
            title: sermon.title || 'Sermon PDF'
          }).catch(function (err) {
            if (err && err.name !== 'AbortError') triggerBlobDownload(blob, fullFilename);
          });
          return bytes.byteLength;
        }
      } catch (e) {
        // Fallback to standard blob download
      }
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
