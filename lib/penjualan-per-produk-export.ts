// Export Laporan Penjualan per Produk (mandiri — tidak mengubah builder lain).
// PDF portrait A4, XLSX (termasuk semua kolom), memakai snapshot API yang sama dengan tampilan web.

import type { PenjualanPerProdukSnapshot } from "@/lib/penjualan-per-produk-types";

export const PENJUALAN_PERUSAHAAN = "PT BUMI SURYA FARM";

/** Format IDR akuntansi: negatif dalam kurung, ex: "Rp 1.000.000" / "(Rp 250.000)". */
export function formatIDREkspor(n: number): string {
  const v = Math.round((Number(n) || 0) * 100) / 100;
  const abs = Math.abs(v).toLocaleString("id-ID", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return v < 0 ? `(Rp ${abs})` : `Rp ${abs}`;
}

export function fmtTglEkspor(iso: string): string {
  return new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
}

// ---------------------------------------------------------------------------
// PDF (PDF 1.4, landscape A4, font base-14)
// ---------------------------------------------------------------------------

const PAGE_W = 842;
const PAGE_H = 595;
const MARGIN = 36;

// Column definition with measured widths for landscape, dengan gap 4pt antar kolom
const GAP = 4;
const COL = {
  kode:   { left: MARGIN,                                    width: 60  },
  nama:   { left: MARGIN + 60 + GAP,                         width: 190 },
  qtyJ:   { left: MARGIN + 60 + GAP + 190 + GAP,             width: 50  },
  qtyR:   { left: MARGIN + 60 + GAP + 190 + GAP + 50 + GAP,  width: 50  },
  unit:   { left: MARGIN + 60 + GAP + 190 + GAP + 50 + GAP + 50 + GAP, width: 80 },
  nilaiJ: { left: MARGIN + 60 + GAP + 190 + GAP + 50 + GAP + 50 + GAP + 80 + GAP, width: 110 },
  nilaiR: { left: MARGIN + 60 + GAP + 190 + GAP + 50 + GAP + 50 + GAP + 80 + GAP + 110 + GAP, width: 110 },
  harga:  { left: MARGIN + 60 + GAP + 190 + GAP + 50 + GAP + 50 + GAP + 80 + GAP + 110 + GAP + 110 + GAP, width: 90 },
};

// Helper for right edge
const right = (c: keyof typeof COL) => COL[c].left + COL[c].width;

const X_KODE = COL.kode.left;
const X_NAMA = COL.nama.left;
const X_QTY_J_L = COL.qtyJ.left;
const X_QTY_J_R = right('qtyJ');
const X_QTY_R_L = COL.qtyR.left;
const X_QTY_R_R = right('qtyR');
const X_UNIT = COL.unit.left;
const X_NILAI_J_L = COL.nilaiJ.left;
const X_NILAI_J_R = right('nilaiJ');
const X_NILAI_R_L = COL.nilaiR.left;
const X_NILAI_R_R = right('nilaiR');
const X_HARGA_L = COL.harga.left;
const X_HARGA_R = right('harga');

const HELV_W: Record<string, number> = {
  " ": 278, "(": 333, ")": 333, ",": 333, "-": 333, ".": 278, "/": 278,
  "0": 556, "1": 556, "2": 556, "3": 556, "4": 556, "5": 556, "6": 556, "7": 556,
  "8": 556, "9": 556, R: 722, p: 556,
};

function lebarTeks(t: string, size: number): number {
  let w = 0;
  for (const ch of t) w += HELV_W[ch] ?? 550;
  return (w / 1000) * size;
}

function sanitasiPdf(t: string): string {
  const map: Record<string, string> = {
    "–": "-", "—": "-", "“": '"', "”": '"', "‘": "'", "’": "'", "…": "...",
    "−": "-",
  };
  let out = "";
  for (const ch of t) {
    if (map[ch]) out += map[ch];
    else if (ch.charCodeAt(0) <= 255 && ch !== "\n" && ch !== "\r") out += ch;
  }
  return out;
}

function escapePdf(t: string): string {
  return t.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
}

function potong(t: string, max: number): string {
  const s = (t || "").replace(/\s+/g, " ").trim() || "—";
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

type PdfLine =
  | { kind: "center"; text: string; size: number; bold: boolean }
  | { kind: "left"; text: string; size: number; bold: boolean }
  | { kind: "head" }
  | { kind: "row"; kode: string; nama: string; qtyJ: string; qtyR: string; unit: string; nilaiJ: string; nilaiR: string; harga: string; bold: boolean };

function snapshotKeLines(s: PenjualanPerProdukSnapshot): PdfLine[] {
  const lines: PdfLine[] = [
    { kind: "center", text: PENJUALAN_PERUSAHAAN, size: 12, bold: true },
    { kind: "center", text: "Penjualan per Produk", size: 12, bold: true },
    { kind: "center", text: s.label, size: 9.5, bold: true },
    { kind: "center", text: "(dalam IDR)", size: 9.5, bold: true },
    { kind: "left", text: "", size: 9, bold: false },
    { kind: "head" },
  ];
  if (s.baris.length === 0) {
    lines.push({ kind: "left", text: "Belum ada transaksi penjualan pada periode ini.", size: 9, bold: false });
  }
  for (const b of s.baris) {
    lines.push({
      kind: "row",
      kode: potong(b.kodeProduk, 14),
      nama: potong(b.namaProduk, 28),
      qtyJ: String(b.qtyPenjualan),
      qtyR: String(b.qtyRetur),
      unit: b.unit,
      nilaiJ: formatIDREkspor(b.nilaiPenjualan),
      nilaiR: formatIDREkspor(b.nilaiRetur),
      harga: formatIDREkspor(b.hargaRataRata),
      bold: false,
    });
  }
  lines.push({
    kind: "row", kode: "", nama: "TOTAL", qtyJ: "", qtyR: "", unit: "",
    nilaiJ: formatIDREkspor(s.totalNilaiPenjualan),
    nilaiR: formatIDREkspor(s.totalNilaiRetur),
    harga: "", bold: true,
  });
  return lines;
}

function tanggalLaporan(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function buildPenjualanPerProdukPdf(snapshots: PenjualanPerProdukSnapshot[]): Buffer {
  const pages: { line: PdfLine; yTop: number }[][] = [];
  let cur: { line: PdfLine; yTop: number }[] = [];
  let y = PAGE_H - MARGIN;
  const need = (l: PdfLine): number => {
    if (l.kind === "head") return 22;
    if (l.kind === "center") return l.size * 1.5;
    if (l.kind === "row") return 7 * 1.6;
    return (l as { size: number }).size * 1.5;
  };
  const push = (line: PdfLine) => {
    const h = need(line) || 12;
    if (y - h < MARGIN + 10) {
      pages.push(cur);
      cur = [];
      y = PAGE_H - MARGIN;
    }
    cur.push({ line, yTop: y });
    y -= h;
  };
  snapshots.forEach((s, si) => {
    for (const l of snapshotKeLines(s)) push(l);
    if (si !== snapshots.length - 1) {
      pages.push(cur);
      cur = [];
      y = PAGE_H - MARGIN;
    }
  });
  if (cur.length) pages.push(cur);
  if (pages.length === 0) pages.push([]);

  const offsets: number[] = [];
  let pos = 0;
  const header = Buffer.from("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n", "latin1");
  const parts: Buffer[] = [header];
  pos = header.length;
  const emit = (body: string | Buffer) => {
    const b = typeof body === "string" ? Buffer.from(body, "latin1") : body;
    offsets.push(pos);
    parts.push(b);
    pos += b.length;
  };

  const n = pages.length;
  const fontReg = 3;
  const fontBold = 4;
  const firstPageObj = 5;
  const kids = Array.from({ length: n }, (_, i) => `${firstPageObj + i * 2} 0 R`).join(" ");
  const ordered: { num: number; body: string | Buffer }[] = [
    { num: 1, body: `1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n` },
    { num: 2, body: `2 0 obj\n<< /Type /Pages /Kids [${kids}] /Count ${n} >>\nendobj\n` },
    { num: fontReg, body: `${fontReg} 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n` },
    { num: fontBold, body: `${fontBold} 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n` },
  ];

  const draw = (t: string, size: number, bold: boolean, x: number, baseline: number) =>
    `BT /${bold ? "F2" : "F1"} ${size} Tf 1 0 0 1 ${x.toFixed(1)} ${baseline.toFixed(1)} Tm (${escapePdf(sanitasiPdf(t))}) Tj ET\n`;
  const drawRight = (t: string, size: number, bold: boolean, rightX: number, baseline: number) =>
    draw(t, size, bold, rightX - lebarTeks(sanitasiPdf(t), size), baseline);

  const tglLap = tanggalLaporan();
  for (let i = 0; i < n; i++) {
    const pageObj = firstPageObj + i * 2;
    const contentObj = pageObj + 1;
    let stream = "";
    for (const { line, yTop } of pages[i]) {
      if (line.kind === "center") {
        const w = lebarTeks(sanitasiPdf(line.text), line.size);
        stream += draw(line.text, line.size, line.bold, (PAGE_W - w) / 2, yTop - line.size - 2);
      } else if (line.kind === "left") {
        if (line.text) stream += draw(line.text, line.size, line.bold, MARGIN, yTop - line.size - 2);
      } else if (line.kind === "head") {
        const bot = yTop - 13;
        stream += draw("Kode Produk", 7, true, X_KODE, bot);
        stream += draw("Nama Produk", 7, true, X_NAMA, bot);
        stream += draw("Qty Penjualan", 7, true, X_QTY_J_L, bot);
        stream += draw("Qty Retur", 7, true, X_QTY_R_L, bot);
        stream += draw("Unit", 7, true, X_UNIT, bot);
        stream += draw("Nilai Penjualan", 7, true, X_NILAI_J_L, bot);
        stream += draw("Nilai Retur", 7, true, X_NILAI_R_L, bot);
        stream += draw("Harga Rata-rata", 7, true, X_HARGA_L, bot);
      } else {
        const size = 7;
        const base = yTop - size - 2;
        if (line.bold) {
          stream += draw(line.kode, size, true, X_KODE, base);
          stream += draw(line.nama, size, true, X_NAMA, base);
          stream += drawRight(line.qtyJ, size, true, X_QTY_J_R, base);
          stream += drawRight(line.qtyR, size, true, X_QTY_R_R, base);
          stream += draw(line.unit, size, true, X_UNIT, base);
          stream += drawRight(line.nilaiJ, size, true, X_NILAI_J_R, base);
          stream += drawRight(line.nilaiR, size, true, X_NILAI_R_R, base);
          stream += drawRight(line.harga, size, true, X_HARGA_R, base);
        } else {
          stream += draw(line.kode, size, false, X_KODE, base);
          stream += draw(line.nama, size, false, X_NAMA, base);
          stream += drawRight(line.qtyJ, size, false, X_QTY_J_R, base);
          stream += drawRight(line.qtyR, size, false, X_QTY_R_R, base);
          stream += draw(line.unit, size, false, X_UNIT, base);
          stream += drawRight(line.nilaiJ, size, false, X_NILAI_J_R, base);
          stream += drawRight(line.nilaiR, size, false, X_NILAI_R_R, base);
          stream += drawRight(line.harga, size, false, X_HARGA_R, base);
        }
      }
    }
    stream += draw(`Penjualan per Produk - ${tglLap}`, 7, false, MARGIN, MARGIN - 16);
    stream += drawRight(`Halaman ${i + 1} dari ${n}`, 7, false, PAGE_W - MARGIN, MARGIN - 16);
    const streamBuf = Buffer.from(stream, "latin1");
    ordered.push({
      num: pageObj,
      body:
        `${pageObj} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_W} ${PAGE_H}] ` +
        `/Resources << /Font << /F1 ${fontReg} 0 R /F2 ${fontBold} 0 R >> >> /Contents ${contentObj} 0 R >>\nendobj\n`,
    });
    ordered.push({
      num: contentObj,
      body: Buffer.concat([
        Buffer.from(`${contentObj} 0 obj\n<< /Length ${streamBuf.length} >>\nstream\n`, "latin1"),
        streamBuf,
        Buffer.from("\nendstream\nendobj\n", "latin1"),
      ]),
    });
  }

  for (const o of ordered) emit(o.body);
  const xrefPos = pos;
  const total = firstPageObj + n * 2;
  let xref = `xref\n0 ${total}\n0000000000 65535 f \n`;
  for (let i = 1; i < total; i++) xref += `${String(offsets[i - 1]).padStart(10, "0")} 00000 n \n`;
  parts.push(Buffer.from(`${xref}trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`, "latin1"));
  return Buffer.concat(parts);
}

// ---------------------------------------------------------------------------
// XLSX (OOXML minimal, ZIP stored — kolom dinamis)
// ---------------------------------------------------------------------------

export type XlsxCell = { v: string | number; bold?: boolean; num?: boolean };
export type XlsxSheet = { name: string; rows: XlsxCell[][] };

export function snapshotKeSheetPP(s: PenjualanPerProdukSnapshot, sheetName: string): XlsxSheet {
  const rows: XlsxCell[][] = [
    [{ v: PENJUALAN_PERUSAHAAN, bold: true }],
    [{ v: "Penjualan per Produk", bold: true }],
    [{ v: s.label }],
    [{ v: "(dalam IDR)" }],
    [],
    [
      { v: "Kode Produk", bold: true },
      { v: "Nama Produk", bold: true },
      { v: "Qty Penjualan", bold: true },
      { v: "Qty Retur", bold: true },
      { v: "Unit", bold: true },
      { v: "Nilai Penjualan", bold: true },
      { v: "Nilai Retur", bold: true },
      { v: "Harga Rata-rata", bold: true },
    ],
  ];
  for (const b of s.baris) {
    rows.push([
      { v: b.kodeProduk },
      { v: b.namaProduk },
      { v: b.qtyPenjualan },
      { v: b.qtyRetur },
      { v: b.unit },
      { v: Math.round((b.nilaiPenjualan) * 100) / 100, num: true },
      { v: Math.round((b.nilaiRetur) * 100) / 100, num: true },
      { v: Math.round((b.hargaRataRata) * 100) / 100, num: true },
    ]);
  }
  rows.push([
    { v: "TOTAL", bold: true },
    { v: "" },
    { v: "" },
    { v: "" },
    { v: "" },
    { v: Math.round((s.totalNilaiPenjualan) * 100) / 100, bold: true, num: true },
    { v: Math.round((s.totalNilaiRetur) * 100) / 100, bold: true, num: true },
    { v: "" },
  ]);
  return { name: sheetName.slice(0, 31), rows };
}

function escXml(t: string): string {
  return t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function colName(i: number): string {
  let n = i;
  let s = "";
  do {
    s = String.fromCharCode(65 + (n % 26)) + s;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return s;
}

function sheetXml(sheet: XlsxSheet): string {
  const nCols = Math.max(...sheet.rows.map((r) => r.length), 1);
  const dims = `A1:${colName(nCols - 1)}${sheet.rows.length}`;
  let rows = "";
  sheet.rows.forEach((r, ri) => {
    let cells = "";
    r.forEach((c, ci) => {
      const ref = `${colName(ci)}${ri + 1}`;
      const style = c.num ? (c.bold ? 2 : 1) : c.bold ? 3 : 0;
      const sAttr = style ? ` s="${style}"` : "";
      if (typeof c.v === "number") {
        cells += `<c r="${ref}"${sAttr}><v>${c.v}</v></c>`;
      } else {
        cells += `<c r="${ref}"${sAttr} t="inlineStr"><is><t>${escXml(c.v)}</t></is></c>`;
      }
    });
    rows += `<row r="${ri + 1}">${cells}</row>`;
  });
  const widths = [15, 30, 12, 12, 8, 18, 18, 18]
    .slice(0, nCols)
    .map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`)
    .join("");
  return (
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `<dimension ref="${dims}"/><sheetViews><sheetView workbookViewId="0"/></sheetViews>` +
    `<sheetFormat defaultRowHeight="15"/>` +
    `<cols>${widths}</cols>` +
    `<sheetData>${rows}</sheetData></worksheet>`
  );
}

function crc32(buf: Buffer): number {
  let table = (crc32 as unknown as { t?: number[] }).t;
  if (!table) {
    table = [];
    for (let i = 0; i < 256; i++) {
      let c = i;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[i] = c >>> 0;
    }
    (crc32 as unknown as { t: number[] }).t = table;
  }
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) crc = table[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

export function buildXlsx(sheets: XlsxSheet[]): Buffer {
  const contentTypes =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
    `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
    `<Default Extension="xml" ContentType="application/xml"/>` +
    `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
    sheets
      .map(
        (_, i) =>
          `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`
      )
      .join("") +
    `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>` +
    `</Types>`;
  const rels =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
    `</Relationships>`;
  const wbRels =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    sheets
      .map(
        (_, i) =>
          `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`
      )
      .join("") +
    `<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>` +
    `</Relationships>`;
  const workbook =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
    `<sheets>${sheets
      .map((s, i) => `<sheet name="${escXml(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`)
      .join("")}</sheets></workbook>`;
  const styles =
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
    `<fonts><font><sz val="11"/><name val="Calibri"/></font><font><sz val="11"/><name val="Calibri"/><b/></font></fonts>` +
    `<fills><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>` +
    `<borders><border><left/><right/><top/><bottom/><diagonal/></border></borders>` +
    `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/></cellStyleXfs>` +
    `<cellXfs count="4"><xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0"/>` +
    `<xf numFmtId="4" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>` +
    `<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>` +
    `<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
  const files = [
    { name: "[Content_Types].xml", data: Buffer.from(contentTypes, "utf8") },
    { name: "_rels/.rels", data: Buffer.from(rels, "utf8") },
    { name: "xl/workbook.xml", data: Buffer.from(workbook, "utf8") },
    { name: "xl/_rels/workbook.xml.rels", data: Buffer.from(wbRels, "utf8") },
    { name: "xl/styles.xml", data: Buffer.from(styles, "utf8") },
    ...sheets.map((s, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, data: Buffer.from(sheetXml(s), "utf8") })),
  ];
  const chunks: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  for (const f of files) {
    const nameBuf = Buffer.from(f.name, "utf8");
    const crc = crc32(f.data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(0, 8);
    local.writeUInt16LE(0, 10);
    local.writeUInt16LE(0, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(f.data.length, 18);
    local.writeUInt32LE(f.data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    chunks.push(local, nameBuf, f.data);

    const cen = Buffer.alloc(46);
    cen.writeUInt32LE(0x02014b50, 0);
    cen.writeUInt16LE(20, 4);
    cen.writeUInt16LE(20, 6);
    cen.writeUInt16LE(0x0800, 8);
    cen.writeUInt16LE(0, 10);
    cen.writeUInt16LE(0, 12);
    cen.writeUInt16LE(0, 14);
    cen.writeUInt32LE(crc, 16);
    cen.writeUInt32LE(f.data.length, 20);
    cen.writeUInt32LE(f.data.length, 24);
    cen.writeUInt16LE(nameBuf.length, 28);
    cen.writeUInt16LE(0, 30);
    cen.writeUInt16LE(0, 32);
    cen.writeUInt16LE(0, 34);
    cen.writeUInt16LE(0, 36);
    cen.writeUInt32LE(0, 38);
    cen.writeUInt32LE(offset, 42);
    central.push(cen, nameBuf);
    offset += local.length + nameBuf.length + f.data.length;
  }
  const centralStart = offset;
  const centralBuf = Buffer.concat(central);
  chunks.push(centralBuf);
  offset += centralBuf.length;
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(centralBuf.length, 12);
  end.writeUInt32LE(centralStart, 16);
  end.writeUInt16LE(0, 20);
  chunks.push(end);
  return Buffer.concat(chunks);
}

/** Nama file unduhan, ex: Penjualan_per_Produk_PT_Bumi_Surya_Farm_2026-01-31.pdf */
export function penjualanPerProdukNamaFile(ext: "pdf" | "xlsx", tanggalAwals: string, tanggalAkhir: string): string {
  // Format: Penjualan_per_Produk_PT_Bumi_Surya_Farm_YYYY-MM-DD_YYYY-MM-DD.ext
  return `Penjualan_per_Produk_PT_Bumi_Surya_Farm_${tanggalAwals.replace(
    /-/g,
    ""
  )}_${tanggalAkhir.replace(/-/g, "")}.${ext}`;
}
