import { FONT_WIDTHS } from "./pdfFonts.js";

// Builds the certificate as a one-page A4 landscape PDF, without any third-party library.
// Only the three standard PDF fonts are used (Helvetica, Helvetica-Bold, Times-Italic), which every
// PDF viewer already has, so nothing needs to be embedded.

const WIDTH = 841.89;
const HEIGHT = 595.28;

const NAVY = [0.043, 0.122, 0.298];
const BLUE = [0.145, 0.388, 0.922];
const GREEN = [0.086, 0.639, 0.29];
const SLATE = [0.28, 0.33, 0.41];
const LIGHT = [0.8, 0.84, 0.9];

const FONTS = {
  F1: { name: "Helvetica", widths: FONT_WIDTHS.helvetica },
  F2: { name: "Helvetica-Bold", widths: FONT_WIDTHS.helveticaBold },
  F3: { name: "Times-Italic", widths: FONT_WIDTHS.timesItalic },
};

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const SIMPLE_REPLACEMENTS = {
  "\u2018": "'", "\u2019": "'", "\u201C": '"', "\u201D": '"',
  "\u2013": "-", "\u2014": "-", "\u2026": "...", "\u00A0": " ",
};

// The PDF fonts use WinAnsi encoding (Western European letters). Accented letters such as é, ñ or ü
// are kept. Letters of other scripts (for example Arabic, Chinese or Cyrillic) cannot be drawn with
// these fonts and are printed as "?". The stored name and the verification page keep the real name.
function toPrintable(text) {
  let result = "";
  for (const raw of String(text ?? "")) {
    const ch = SIMPLE_REPLACEMENTS[raw] ?? raw;
    for (const piece of ch) {
      const code = piece.codePointAt(0);
      if ((code >= 32 && code <= 126) || (code >= 160 && code <= 255)) result += piece;
      else if (code < 32) result += " ";
      else {
        const base = piece.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        const baseCode = base.codePointAt(0);
        result += base.length === 1 && baseCode >= 32 && baseCode <= 126 ? base : "?";
      }
    }
  }
  return result.replace(/\s+/g, " ").trim();
}

function charWidth(fontKey, ch) {
  const code = ch.codePointAt(0);
  const widths = FONTS[fontKey].widths;
  if (code >= 32 && code <= 126) return widths[code - 32];
  const base = ch.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const baseCode = base.codePointAt(0);
  if (baseCode >= 32 && baseCode <= 126) return widths[baseCode - 32];
  return 556;
}

function textWidth(text, fontKey, size, spacing = 0) {
  let units = 0;
  for (const ch of text) units += charWidth(fontKey, ch);
  const count = [...text].length;
  return (units / 1000) * size + spacing * Math.max(0, count - 1);
}

// Shortens text with "..." so that it fits the width.
function fitOneLine(text, fontKey, size, maxWidth) {
  if (textWidth(text, fontKey, size) <= maxWidth) return text;
  let cut = [...text];
  while (cut.length > 1 && textWidth(`${cut.join("")}...`, fontKey, size) > maxWidth) cut.pop();
  return `${cut.join("").trimEnd()}...`;
}

// Splits text into at most maxLines lines that fit the width. Returns null if it cannot fit.
function wrapWords(text, fontKey, size, maxWidth, maxLines) {
  const lines = [];
  let current = "";
  for (const word of text.split(" ")) {
    const candidate = current ? `${current} ${word}` : word;
    if (textWidth(candidate, fontKey, size) <= maxWidth) current = candidate;
    else {
      if (!current) return null; // one word is wider than the line
      lines.push(current);
      current = word;
      if (textWidth(current, fontKey, size) > maxWidth) return null;
    }
  }
  if (current) lines.push(current);
  return lines.length <= maxLines ? lines : null;
}

const escapeText = (text) => text.replace(/\\/g, "\\\\").replace(/\(/g, "\\(").replace(/\)/g, "\\)");
const num = (value) => Number(value.toFixed(2));
const rgbFill = ([r, g, b]) => `${r} ${g} ${b} rg`;
const rgbStroke = ([r, g, b]) => `${r} ${g} ${b} RG`;

function formatIssueDate(date) {
  const d = new Date(date);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

function pdfDate(date) {
  const d = new Date(date);
  const p = (n) => String(n).padStart(2, "0");
  return `D:${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}Z`;
}

class Page {
  constructor() {
    this.ops = [];
  }

  rect(x, y, w, h, { stroke, fill, lineWidth = 1 }) {
    if (fill) this.ops.push(rgbFill(fill));
    if (stroke) this.ops.push(rgbStroke(stroke), `${lineWidth} w`);
    this.ops.push(`${num(x)} ${num(y)} ${num(w)} ${num(h)} re ${fill && stroke ? "B" : fill ? "f" : "S"}`);
  }

  line(x1, y1, x2, y2, color, lineWidth) {
    this.ops.push(rgbStroke(color), `${lineWidth} w`, `${num(x1)} ${num(y1)} m ${num(x2)} ${num(y2)} l S`);
  }

  circle(cx, cy, r, fill) {
    const k = 0.5523 * r;
    this.ops.push(
      rgbFill(fill),
      `${num(cx + r)} ${num(cy)} m`,
      `${num(cx + r)} ${num(cy + k)} ${num(cx + k)} ${num(cy + r)} ${num(cx)} ${num(cy + r)} c`,
      `${num(cx - k)} ${num(cy + r)} ${num(cx - r)} ${num(cy + k)} ${num(cx - r)} ${num(cy)} c`,
      `${num(cx - r)} ${num(cy - k)} ${num(cx - k)} ${num(cy - r)} ${num(cx)} ${num(cy - r)} c`,
      `${num(cx + k)} ${num(cy - r)} ${num(cx + r)} ${num(cy - k)} ${num(cx + r)} ${num(cy)} c f`
    );
  }

  // Draws text centred on centerX. "spacing" is extra space between letters.
  centered(text, centerX, y, fontKey, size, color, spacing = 0) {
    const x = centerX - textWidth(text, fontKey, size, spacing) / 2;
    this.ops.push(
      "BT",
      rgbFill(color),
      `/${fontKey} ${size} Tf`,
      `${num(spacing)} Tc`,
      `${num(x)} ${num(y)} Td`,
      `(${escapeText(text)}) Tj`,
      "ET"
    );
  }
}

// certificate: { certificateId, studentName, courseTitle, issuedAt, verificationUrl }
export function buildCertificatePdf(certificate) {
  const studentName = toPrintable(certificate.studentName) || "Student";
  const courseTitle = toPrintable(certificate.courseTitle) || "Course";
  const certificateId = toPrintable(certificate.certificateId);
  const verificationUrl = toPrintable(certificate.verificationUrl);
  const issueDate = formatIssueDate(certificate.issuedAt);
  const cx = WIDTH / 2;
  const page = new Page();

  // Borders: a navy frame with a thin green line inside it.
  page.rect(22, 22, WIDTH - 44, HEIGHT - 44, { stroke: NAVY, lineWidth: 3 });
  page.rect(32, 32, WIDTH - 64, HEIGHT - 64, { stroke: GREEN, lineWidth: 1 });
  page.rect(22, HEIGHT - 22 - 10, WIDTH - 44, 10, { fill: NAVY }); // top band
  page.rect(22, 22, WIDTH - 44, 10, { fill: BLUE }); // bottom band

  // Brand
  page.circle(cx, 494, 24, NAVY);
  page.centered("G", cx, 485, "F2", 28, [1, 1, 1]);
  page.centered("GBeyond Skills", cx, 448, "F2", 22, NAVY);
  page.centered("Learn. Build. Grow.", cx, 430, "F2", 11, GREEN, 1.2);

  // Title
  page.centered("CERTIFICATE OF COMPLETION", cx, 384, "F2", 30, BLUE, 3);
  page.line(cx - 40, 366, cx + 40, 366, GREEN, 2);

  // Student
  page.centered("This is to certify that", cx, 340, "F1", 13, SLATE);
  let nameSize = 46;
  while (nameSize > 24 && textWidth(studentName, "F3", nameSize) > 620) nameSize -= 2;
  const nameLine = fitOneLine(studentName, "F3", nameSize, 620);
  page.centered(nameLine, cx, 294, "F3", nameSize, NAVY);
  const underline = Math.max(textWidth(nameLine, "F3", nameSize) + 60, 280);
  page.line(cx - underline / 2, 282, cx + underline / 2, 282, LIGHT, 1);

  // Course
  page.centered("has successfully completed all lessons of the online course", cx, 254, "F1", 13, SLATE);
  let courseLines = null;
  let courseSize = 26;
  for (; courseSize >= 16 && !courseLines; courseSize -= 2) {
    courseLines = wrapWords(courseTitle, "F2", courseSize, 640, 2);
    if (courseLines) break;
  }
  if (!courseLines) {
    courseSize = 16;
    const text = fitOneLine(courseTitle, "F2", courseSize, 640 * 2 - 40);
    courseLines = wrapWords(text, "F2", courseSize, 640, 2) ?? [fitOneLine(courseTitle, "F2", courseSize, 640)];
  }
  const firstY = courseLines.length === 1 ? 218 : 224;
  courseLines.forEach((line, index) => {
    page.centered(line, cx, firstY - index * (courseSize + 6), "F2", courseSize, NAVY);
  });

  // Details
  const leftX = WIDTH * 0.24;
  const rightX = WIDTH * 0.76;
  page.centered("ISSUED ON", leftX, 150, "F2", 8, GREEN, 1.5);
  page.centered(issueDate, leftX, 130, "F2", 14, NAVY);
  page.centered("CERTIFICATE ID", rightX, 150, "F2", 8, GREEN, 1.5);
  page.centered(certificateId, rightX, 130, "F2", 14, NAVY);
  page.centered("ISSUED BY", cx, 150, "F2", 8, GREEN, 1.5);
  page.centered("GBeyond Skills", cx, 130, "F2", 14, NAVY);
  page.line(120, 116, WIDTH - 120, 116, LIGHT, 0.75);

  // Verification and an honest statement of what this certificate is
  page.centered("Verify this certificate online:", cx, 96, "F1", 9, SLATE);
  page.centered(fitOneLine(verificationUrl, "F2", 11, 640), cx, 80, "F2", 11, BLUE);
  page.centered(
    "This certificate confirms completion of an online course on the GBeyond Skills platform.",
    cx,
    58,
    "F1",
    8,
    SLATE
  );
  page.centered(
    "It is not an accredited academic qualification and is not issued on behalf of any university or government body.",
    cx,
    47,
    "F1",
    8,
    SLATE
  );

  return assemble(page.ops.join("\n"), certificate.issuedAt);
}

// Writes the PDF file structure: header, objects, cross-reference table and trailer.
function assemble(content, issuedAt) {
  const objects = [];
  const stream = Buffer.from(content, "latin1");
  const info = `<< /Title (GBeyond Skills Certificate of Completion) /Author (GBeyond Skills) /Creator (GBeyond Skills) /Producer (GBeyond Skills) /CreationDate (${pdfDate(issuedAt)}) >>`;

  objects[1] = "<< /Type /Catalog /Pages 2 0 R >>";
  objects[2] = "<< /Type /Pages /Kids [3 0 R] /Count 1 >>";
  objects[3] = `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${WIDTH} ${HEIGHT}] /Resources << /Font << /F1 5 0 R /F2 6 0 R /F3 7 0 R >> >> /Contents 4 0 R >>`;
  objects[4] = { stream };
  objects[5] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>";
  objects[6] = "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>";
  objects[7] = "<< /Type /Font /Subtype /Type1 /BaseFont /Times-Italic /Encoding /WinAnsiEncoding >>";
  objects[8] = info;

  const parts = [Buffer.from("%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n", "latin1")];
  const offsets = [];
  let position = parts[0].length;

  for (let id = 1; id < objects.length; id += 1) {
    offsets[id] = position;
    const body = objects[id];
    const chunk =
      typeof body === "string"
        ? Buffer.from(`${id} 0 obj\n${body}\nendobj\n`, "latin1")
        : Buffer.concat([
            Buffer.from(`${id} 0 obj\n<< /Length ${body.stream.length} >>\nstream\n`, "latin1"),
            body.stream,
            Buffer.from("\nendstream\nendobj\n", "latin1"),
          ]);
    parts.push(chunk);
    position += chunk.length;
  }

  let xref = `xref\n0 ${objects.length}\n0000000000 65535 f \n`;
  for (let id = 1; id < objects.length; id += 1) xref += `${String(offsets[id]).padStart(10, "0")} 00000 n \n`;
  xref += `trailer\n<< /Size ${objects.length} /Root 1 0 R /Info 8 0 R >>\nstartxref\n${position}\n%%EOF\n`;
  parts.push(Buffer.from(xref, "latin1"));

  return Buffer.concat(parts);
}