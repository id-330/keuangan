/* Generator .xlsx minimal tanpa library eksternal.
   Zip "stored" (tanpa kompresi) + CRC32 + XML SpreadsheetML.
   Dipakai app.js di browser dan harness pengujian di Node. */
(function (global) {
  "use strict";

  var MONTHS_ID = ["Januari", "Februari", "Maret", "April", "Mei", "Juni",
    "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

  /* ---------- CRC32 ---------- */
  var crcTable = null;
  function crc32(bytes) {
    if (!crcTable) {
      crcTable = [];
      for (var n = 0; n < 256; n++) {
        var c = n;
        for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
        crcTable[n] = c >>> 0;
      }
    }
    var crc = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) {
      crc = crcTable[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
    }
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }

  function utf8(str) {
    return new TextEncoder().encode(str);
  }

  /* ---------- Zip stored ---------- */
  function zipStored(files) {
    // files: [{name, data:Uint8Array}]
    var chunks = [];
    var central = [];
    var offset = 0;
    // Tanggal DOS tetap: 2026-01-01 00:00:00
    var dosTime = 0;
    var dosDate = ((2026 - 1980) << 9) | (1 << 5) | 1;

    function u16(v) { return [v & 0xFF, (v >>> 8) & 0xFF]; }
    function u32(v) { return [v & 0xFF, (v >>> 8) & 0xFF, (v >>> 16) & 0xFF, (v >>> 24) & 0xFF]; }

    files.forEach(function (f) {
      var nameBytes = utf8(f.name);
      var crc = crc32(f.data);
      var size = f.data.length;
      var local = [].concat(
        u32(0x04034B50), u16(20), u16(0x0800), u16(0), u16(dosTime), u16(dosDate),
        u32(crc), u32(size), u32(size), u16(nameBytes.length), u16(0)
      );
      chunks.push(new Uint8Array(local), nameBytes, f.data);
      var cen = [].concat(
        u32(0x02014B50), u16(20), u16(20), u16(0x0800), u16(0), u16(dosTime), u16(dosDate),
        u32(crc), u32(size), u32(size), u16(nameBytes.length),
        u16(0), u16(0), u16(0), u16(0), u32(0), u32(offset)
      );
      central.push(new Uint8Array(cen), nameBytes);
      offset += local.length + nameBytes.length + size;
    });

    var centralSize = central.reduce(function (a, c) { return a + c.length; }, 0);
    var end = new Uint8Array([].concat(
      u32(0x06054B50), u16(0), u16(0), u16(files.length), u16(files.length),
      u32(centralSize), u32(offset), u16(0)
    ));

    var total = offset + centralSize + end.length;
    var out = new Uint8Array(total);
    var pos = 0;
    chunks.concat(central, [end]).forEach(function (c) {
      out.set(c, pos);
      pos += c.length;
    });
    return out;
  }

  /* ---------- XML helpers ---------- */
  function esc(s) {
    return String(s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&apos;");
  }

  function colName(i) { return "ABCDE"[i]; }

  // Indeks gaya (cellXfs) di styles.xml
  var S = {
    plain: 0, title: 1, mainLabel: 2, mainNum: 3, header: 4,
    date: 5, text: 6, num: 7, notes: 8, totalLabel: 9, totalNum: 10,
    finalLabel: 11, finalNum: 12
  };

  function cellStr(ref, style, value) {
    return '<c r="' + ref + '" s="' + style + '" t="inlineStr"><is><t xml:space="preserve">' +
      esc(value) + "</t></is></c>";
  }
  function cellNum(ref, style, value) {
    return '<c r="' + ref + '" s="' + style + '"><v>' + value + "</v></c>";
  }
  function cellBlank(ref, style) {
    return '<c r="' + ref + '" s="' + style + '"/>';
  }

  function excelSerial(dateStr) {
    // "YYYY-MM-DD" -> serial Excel (basis 1899-12-30, UTC agar tidak geser zona)
    var p = dateStr.split("-");
    var ms = Date.UTC(+p[0], +p[1] - 1, +p[2]);
    return Math.round(ms / 86400000) + 25569;
  }

  var STYLES_XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
    '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<numFmts count="2">' +
    '<numFmt numFmtId="164" formatCode="#,##0;-#,##0"/>' +
    '<numFmt numFmtId="165" formatCode="dd/mm/yyyy"/>' +
    "</numFmts>" +
    '<fonts count="5">' +
    '<font><sz val="11"/><name val="Calibri"/></font>' +                                    // 0 biasa
    '<font><b/><sz val="14"/><color rgb="FFF7F3E6"/><name val="Calibri"/></font>' +          // 1 judul
    '<font><b/><sz val="11"/><color rgb="FF1E3325"/><name val="Calibri"/></font>' +          // 2 tebal pinus
    '<font><b/><sz val="11"/><color rgb="FFF7F3E6"/><name val="Calibri"/></font>' +          // 3 tebal krem
    '<font><sz val="11"/><color rgb="FF1E3325"/><name val="Calibri"/></font>' +              // 4 pinus
    "</fonts>" +
    '<fills count="5">' +
    '<fill><patternFill patternType="none"/></fill>' +                                       // 0
    '<fill><patternFill patternType="gray125"/></fill>' +                                    // 1
    '<fill><patternFill patternType="solid"><fgColor rgb="FF637545"/></patternFill></fill>' + // 2 olive
    '<fill><patternFill patternType="solid"><fgColor rgb="FFF7F3E6"/></patternFill></fill>' + // 3 krem
    '<fill><patternFill patternType="solid"><fgColor rgb="FF9CB687"/></patternFill></fill>' + // 4 sage terang
    "</fills>" +
    '<borders count="2">' +
    "<border/>" +
    '<border><bottom style="thin"><color rgb="FFD8DEC9"/></bottom></border>' +
    "</borders>" +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="13">' +
    '<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0"/>' +                                                        // 0 plain
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"><alignment vertical="center"/></xf>' + // 1 title
    '<xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"><alignment vertical="center"/></xf>' + // 2 mainLabel
    '<xf numFmtId="164" fontId="2" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"><alignment horizontal="right" vertical="center"/></xf>' + // 3 mainNum
    '<xf numFmtId="0" fontId="2" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"><alignment vertical="center" wrapText="1"/></xf>' + // 4 header
    '<xf numFmtId="165" fontId="4" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1"><alignment vertical="center"/></xf>' + // 5 date
    '<xf numFmtId="0" fontId="4" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1"><alignment vertical="center"/></xf>' + // 6 text
    '<xf numFmtId="164" fontId="4" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1"><alignment horizontal="right" vertical="center"/></xf>' + // 7 num
    '<xf numFmtId="0" fontId="4" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1"><alignment vertical="center" wrapText="1"/></xf>' + // 8 notes
    '<xf numFmtId="0" fontId="2" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1"><alignment vertical="center"/></xf>' + // 9 totalLabel
    '<xf numFmtId="164" fontId="2" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1"><alignment horizontal="right" vertical="center"/></xf>' + // 10 totalNum
    '<xf numFmtId="0" fontId="2" fillId="3" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"><alignment vertical="center"/></xf>' + // 11 finalLabel
    '<xf numFmtId="164" fontId="2" fillId="3" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1"><alignment horizontal="right" vertical="center"/></xf>' + // 12 finalNum
    "</cellXfs>" +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
    "</styleSheet>";

  /**
   * Bangun workbook satu bulan.
   * opts: {year, month (0-11), mainIncome, transactions:[{type,amount,date,notes,createdAt}]}
   * return: {bytes:Uint8Array, filename, sheetName}
   */
  function buildMonthWorkbook(opts) {
    var year = opts.year, month = opts.month;
    var mainIncome = Math.round(opts.mainIncome || 0);
    var monthName = MONTHS_ID[month];
    var sheetName = monthName + " " + year;
    var filename = "keuangan-" + monthName.toLowerCase() + "-" + year + ".xlsx";

    var txs = (opts.transactions || []).slice().sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? -1 : 1;
      return (a.createdAt || 0) - (b.createdAt || 0);
    });

    var rows = [];
    var r = 1;
    // Baris 1: judul bulan, tergabung A1:E1
    rows.push('<row r="1" ht="28" customHeight="1">' +
      cellStr("A1", S.title, "BULAN: " + monthName.toUpperCase() + " " + year) +
      cellBlank("B1", S.title) + cellBlank("C1", S.title) +
      cellBlank("D1", S.title) + cellBlank("E1", S.title) + "</row>");
    // Baris 2: Pendapatan Utama sebagai saldo awal
    rows.push('<row r="2" ht="22" customHeight="1">' +
      cellBlank("A2", S.mainLabel) +
      cellStr("B2", S.mainLabel, "Pendapatan Utama") +
      cellNum("C2", S.mainNum, mainIncome) +
      cellBlank("D2", S.mainLabel) +
      cellNum("E2", S.mainNum, mainIncome) + "</row>");
    // Baris 3: header kolom
    var headers = ["Tanggal", "Jenis", "Nominal (Rp)", "Notes", "Sisa setelah transaksi (Rp)"];
    rows.push('<row r="3" ht="30" customHeight="1">' + headers.map(function (h, i) {
      return cellStr(colName(i) + "3", S.header, h);
    }).join("") + "</row>");

    r = 4;
    var sisa = mainIncome, totalIn = 0, totalOut = 0;
    txs.forEach(function (tx) {
      var signed = tx.type === "income" ? Math.round(tx.amount) : -Math.round(tx.amount);
      if (tx.type === "income") totalIn += Math.round(tx.amount);
      else totalOut += Math.round(tx.amount);
      sisa += signed;
      rows.push('<row r="' + r + '">' +
        cellNum("A" + r, S.date, excelSerial(tx.date)) +
        cellStr("B" + r, S.text, tx.type === "income" ? "Pemasukan" : "Pengeluaran") +
        cellNum("C" + r, S.num, signed) +
        cellStr("D" + r, S.notes, tx.notes || "") +
        cellNum("E" + r, S.num, sisa) + "</row>");
      r++;
    });

    // Baris penutup
    rows.push('<row r="' + r + '">' + cellBlank("A" + r, S.totalLabel) +
      cellStr("B" + r, S.totalLabel, "Total Pemasukan") +
      cellNum("C" + r, S.totalNum, totalIn) +
      cellBlank("D" + r, S.totalLabel) + cellBlank("E" + r, S.totalLabel) + "</row>");
    r++;
    rows.push('<row r="' + r + '">' + cellBlank("A" + r, S.totalLabel) +
      cellStr("B" + r, S.totalLabel, "Total Pengeluaran") +
      cellNum("C" + r, S.totalNum, -totalOut) +
      cellBlank("D" + r, S.totalLabel) + cellBlank("E" + r, S.totalLabel) + "</row>");
    r++;
    rows.push('<row r="' + r + '" ht="24" customHeight="1">' + cellBlank("A" + r, S.finalLabel) +
      cellStr("B" + r, S.finalLabel, "Sisa Pendapatan") +
      cellNum("C" + r, S.finalNum, sisa) +
      cellBlank("D" + r, S.finalLabel) +
      cellNum("E" + r, S.finalNum, sisa) + "</row>");

    var sheetXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>' +
      '<sheetViews><sheetView workbookViewId="0"><pane ySplit="3" topLeftCell="A4" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' +
      '<sheetFormatPr defaultRowHeight="18"/>' +
      "<cols>" +
      '<col min="1" max="1" width="15" customWidth="1"/>' +
      '<col min="2" max="2" width="20" customWidth="1"/>' +
      '<col min="3" max="3" width="18" customWidth="1"/>' +
      '<col min="4" max="4" width="38" customWidth="1"/>' +
      '<col min="5" max="5" width="28" customWidth="1"/>' +
      "</cols>" +
      "<sheetData>" + rows.join("") + "</sheetData>" +
      '<mergeCells count="1"><mergeCell ref="A1:E1"/></mergeCells>' +
      '<pageSetup orientation="landscape" paperSize="9" fitToWidth="1" fitToHeight="0"/>' +
      '<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/>' +
      "</worksheet>";

    var workbookXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
      '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ' +
      'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<sheets><sheet name="' + esc(sheetName) + '" sheetId="1" r:id="rId1"/></sheets></workbook>';

    var contentTypes = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
      '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>' +
      "</Types>";

    var rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
      '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/>' +
      "</Relationships>";

    var workbookRels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
      '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>' +
      "</Relationships>";

    var core = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n' +
      '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" ' +
      'xmlns:dc="http://purl.org/dc/elements/1.1/">' +
      "<dc:title>Keuangan " + esc(sheetName) + "</dc:title>" +
      "<dc:creator>Aplikasi Keuangan</dc:creator></cp:coreProperties>";

    var bytes = zipStored([
      { name: "[Content_Types].xml", data: utf8(contentTypes) },
      { name: "_rels/.rels", data: utf8(rels) },
      { name: "xl/workbook.xml", data: utf8(workbookXml) },
      { name: "xl/_rels/workbook.xml.rels", data: utf8(workbookRels) },
      { name: "xl/worksheets/sheet1.xml", data: utf8(sheetXml) },
      { name: "xl/styles.xml", data: utf8(STYLES_XML) },
      { name: "docProps/core.xml", data: utf8(core) }
    ]);

    return { bytes: bytes, filename: filename, sheetName: sheetName };
  }

  var api = { buildMonthWorkbook: buildMonthWorkbook, MONTHS_ID: MONTHS_ID };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.KeuanganXlsx = api;
})(typeof window !== "undefined" ? window : globalThis);
