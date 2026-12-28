/* Writes a small Excel file in the browser: sheets of rows, no formulas, no dependency. SmallXlsx.save(name, [{name, rows, widths, rtl}]) */
(function (root, make) { if (typeof module === 'object' && module.exports) module.exports = make(); else root.SmallXlsx = make(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var T = new Uint32Array(256).map(function (_, n) { for (var k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
  function crc(b) { var c = -1; for (var i = 0; i < b.length; i++) c = T[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; }
  function esc(s) { return String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function col(n) { var s = ''; for (n++; n; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + (n - 1) % 26) + s; return s; }
  function sheet(s) {
    var wide = Math.max.apply(null, s.rows.map(function (r) { return r.length; })), o = ['<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"' + (s.rtl ? ' rightToLeft="1"' : '') + '>' + (s.rows.length > 5 ? '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>' : '') + '</sheetView></sheetViews>'];
    if (s.widths) o.push('<cols>' + s.widths.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols>');
    o.push('<sheetData>');
    s.rows.forEach(function (r, y) {
      o.push('<row r="' + (y + 1) + '">');
      r.forEach(function (v, x) {
        if (v == null || v === '') return; var at = ' r="' + col(x) + (y + 1) + '"' + (y || s.rows.length < 6 ? '' : ' s="1"');
        o.push(typeof v === 'number' && isFinite(v) ? '<c' + at + '><v>' + v + '</v></c>' : '<c' + at + ' t="inlineStr"><is><t xml:space="preserve">' + esc(v) + '</t></is></c>');
      });
      o.push('</row>');
    });
    o.push('</sheetData>' + (s.rows.length > 5 ? '<autoFilter ref="A1:' + col(wide - 1) + s.rows.length + '"/>' : '') + '</worksheet>'); return o.join('');
  }
  function bytes(sheets) {
    var enc = new TextEncoder(), X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', R = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', PK = 'http://schemas.openxmlformats.org/package/2006/', M = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
    var files = [['[Content_Types].xml', X + '<Types xmlns="' + PK + 'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="' + M + 'sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="' + M + 'styles+xml"/>' + sheets.map(function (_, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="' + M + 'worksheet+xml"/>'; }).join('') + '</Types>'],
      ['_rels/.rels', X + '<Relationships xmlns="' + PK + 'relationships"><Relationship Id="rId1" Type="' + R + '/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ['xl/workbook.xml', X + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="' + R + '"><sheets>' + sheets.map(function (s, i) { return '<sheet name="' + esc(s.name).slice(0, 31) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets><definedNames>' + sheets.map(function (s, i) { return s.rows.length > 5 ? '<definedName name="_xlnm._FilterDatabase" localSheetId="' + i + '" hidden="1">\'' + esc(s.name) + '\'!$A$1:$' + col(Math.max.apply(null, s.rows.map(function (r) { return r.length; })) - 1) + '$' + s.rows.length + '</definedName>' : ''; }).join('') + '</definedNames></workbook>'],
      ['xl/_rels/workbook.xml.rels', X + '<Relationships xmlns="' + PK + 'relationships">' + sheets.map(function (_, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="' + R + '/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') + '<Relationship Id="rId' + (sheets.length + 1) + '" Type="' + R + '/styles" Target="styles.xml"/></Relationships>'],
      ['xl/styles.xml', X + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>']]
      .concat(sheets.map(function (s, i) { return ['xl/worksheets/sheet' + (i + 1) + '.xml', sheet(s)]; })).map(function (f) { var b = enc.encode(f[1]); return { n: enc.encode(f[0]), b: b, c: crc(b) }; });
    var size = files.reduce(function (a, f) { return a + 76 + 2 * f.n.length + f.b.length; }, 22), out = new Uint8Array(size), v = new DataView(out.buffer), at = 0, dir = [];
    function head(f, central, where) {
      if (central) { v.setUint32(at, 0x02014b50, true); v.setUint16(at + 4, 20, true); at += 6; } else { v.setUint32(at, 0x04034b50, true); at += 4; }
      v.setUint16(at, 20, true); v.setUint16(at + 2, 0x800, true); v.setUint16(at + 8, 0x5c9c, true); v.setUint32(at + 10, f.c, true); v.setUint32(at + 14, f.b.length, true); v.setUint32(at + 18, f.b.length, true); v.setUint16(at + 22, f.n.length, true); at += 26;
      if (central) { v.setUint32(at + 10, where, true); at += 14; } out.set(f.n, at); at += f.n.length;
    }
    files.forEach(function (f) { dir.push(at); head(f, false); out.set(f.b, at); at += f.b.length; });
    var start = at; files.forEach(function (f, i) { head(f, true, dir[i]); });
    v.setUint32(at, 0x06054b50, true); v.setUint16(at + 8, files.length, true); v.setUint16(at + 10, files.length, true); v.setUint32(at + 12, at - start, true); v.setUint32(at + 16, start, true);
    return out;
  }
  return { bytes: bytes, save: function (name, sheets) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([bytes(sheets)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); } };
});
