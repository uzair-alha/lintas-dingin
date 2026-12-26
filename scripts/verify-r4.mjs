import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(SCRIPT_DIR, "..");
const SRC_DIR = path.join(PROJECT_ROOT, "src");

const ALLOWED_EXTENSIONS = new Set([".ts", ".tsx", ".css", ".mjs"]);
const IGNORED_DIRS = new Set(["node_modules", ".next"]);

const EYEBROW_REGEX = /\b0[1-9]\s*\/(?![0-9]{1,2}\/[0-9]{2,4})/;
const FONT_MONO_REGEX = /font-mono|ibm[\s_-]*plex[\s_-]*mono/i;
const EMOJI_REGEX = /\p{Extended_Pictographic}\uFE0F?/gu;
const ALLOWED_SYMBOLS = new Set(["\u00A9", "\u00AE", "\u2122"]);

function collectFiles(dir) {
  const results = [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (IGNORED_DIRS.has(entry.name)) {
      continue;
    }
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(fullPath));
    } else if (
      entry.isFile() &&
      ALLOWED_EXTENSIONS.has(path.extname(entry.name).toLowerCase())
    ) {
      results.push(fullPath);
    }
  }
  return results;
}

function getLineAndCol(content, index) {
  const slice = content.slice(0, index);
  const lines = slice.split("\n");
  const line = lines.length;
  const col = lines[lines.length - 1].length + 1;
  return { line, col };
}

function isInsideClassNameAttribute(node) {
  let current = node.parent;
  while (current) {
    if (
      ts.isJsxAttribute(current) &&
      ts.isIdentifier(current.name) &&
      (current.name.text === "className" || current.name.text === "class")
    ) {
      return true;
    }
    current = current.parent;
  }
  return false;
}

function isInsideJsxExpression(node) {
  let current = node.parent;
  while (current) {
    if (ts.isJsxExpression(current)) {
      return true;
    }
    if (ts.isFunctionLike(current) || ts.isBlock(current)) {
      return false;
    }
    current = current.parent;
  }
  return false;
}

function isModuleSpecifier(node) {
  const parent = node.parent;
  if (!parent) {
    return false;
  }
  if (
    (ts.isImportDeclaration(parent) || ts.isExportDeclaration(parent)) &&
    parent.moduleSpecifier === node
  ) {
    return true;
  }
  if (ts.isExternalModuleReference(parent) && parent.expression === node) {
    return true;
  }
  if (
    ts.isCallExpression(parent) &&
    ts.isIdentifier(parent.expression) &&
    parent.expression.text === "require" &&
    parent.arguments[0] === node
  ) {
    return true;
  }
  return false;
}

function looksLikeUiCopyExclamation(text, insideJsxExpr) {
  if (!text.includes("!")) {
    return false;
  }
  if (/^(?:![a-zA-Z0-9_[\]-]+(?:\s+![a-zA-Z0-9_[\]-]+)*)$/.test(text.trim())) {
    return false;
  }
  if (insideJsxExpr) {
    return true;
  }
  return /[A-Za-z0-9\u00C0-\u024F)"'\u201D\u2019]\s*!|!\s+[A-Za-z0-9\u00C0-\u024F]/.test(
    text,
  );
}

function checkFile(filePath) {
  const relPath = path.relative(PROJECT_ROOT, filePath).replaceAll("\\", "/");
  const ext = path.extname(filePath).toLowerCase();
  const content = fs.readFileSync(filePath, "utf8");
  const violations = [];

  const lines = content.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const lineText = lines[i];
    const lineNum = i + 1;

    const emDashCol = lineText.indexOf("\u2014");
    if (emDashCol !== -1) {
      violations.push({
        file: relPath,
        line: lineNum,
        col: emDashCol + 1,
        rule: "no-em-dash",
        detail: "Ditemukan karakter em dash (\\u2014).",
      });
    }

    const fontMatch = FONT_MONO_REGEX.exec(lineText);
    if (fontMatch) {
      violations.push({
        file: relPath,
        line: lineNum,
        col: fontMatch.index + 1,
        rule: "no-mono-font",
        detail: `Ditemukan referensi font monospace: "${fontMatch[0]}".`,
      });
    }

    EMOJI_REGEX.lastIndex = 0;
    let emojiMatch = EMOJI_REGEX.exec(lineText);
    while (emojiMatch) {
      const matched = emojiMatch[0];
      if (!ALLOWED_SYMBOLS.has(matched)) {
        const codePoint = matched.codePointAt(0)?.toString(16).toUpperCase();
        violations.push({
          file: relPath,
          line: lineNum,
          col: emojiMatch.index + 1,
          rule: "no-emoji",
          detail: `Ditemukan karakter emoji (U+${codePoint}).`,
        });
      }
      emojiMatch = EMOJI_REGEX.exec(lineText);
    }
  }

  if (ext === ".css") {
    const eyebrowMatch = EYEBROW_REGEX.exec(content);
    if (eyebrowMatch) {
      const pos = getLineAndCol(content, eyebrowMatch.index);
      violations.push({
        file: relPath,
        line: pos.line,
        col: pos.col,
        rule: "no-numbered-eyebrow",
        detail: `Ditemukan label eyebrow bernomor: "${eyebrowMatch[0]}".`,
      });
    }
    return violations;
  }

  const scriptKind =
    ext === ".tsx"
      ? ts.ScriptKind.TSX
      : ext === ".ts"
        ? ts.ScriptKind.TS
        : ts.ScriptKind.JS;

  const sourceFile = ts.createSourceFile(
    filePath,
    content,
    ts.ScriptTarget.Latest,
    true,
    scriptKind,
  );

  function visit(node) {
    if (ts.isJsxText(node)) {
      const text = node.getText(sourceFile);
      const startPos = node.getStart(sourceFile);

      const eyebrowMatch = EYEBROW_REGEX.exec(text);
      if (eyebrowMatch) {
        const pos = getLineAndCol(content, startPos + eyebrowMatch.index);
        violations.push({
          file: relPath,
          line: pos.line,
          col: pos.col,
          rule: "no-numbered-eyebrow",
          detail: `Ditemukan label eyebrow bernomor di JSX: "${eyebrowMatch[0]}".`,
        });
      }

      const bangIndex = text.indexOf("!");
      if (bangIndex !== -1) {
        const pos = getLineAndCol(content, startPos + bangIndex);
        violations.push({
          file: relPath,
          line: pos.line,
          col: pos.col,
          rule: "no-exclamation-mark",
          detail: `Ditemukan tanda seru (!) pada teks JSX: "${text.trim()}".`,
        });
      }
    } else if (
      ts.isStringLiteral(node) ||
      ts.isNoSubstitutionTemplateLiteral(node) ||
      ts.isTemplateHead(node) ||
      ts.isTemplateMiddle(node) ||
      ts.isTemplateTail(node)
    ) {
      if (!isModuleSpecifier(node) && !isInsideClassNameAttribute(node)) {
        const text = node.text;
        const startPos = node.getStart(sourceFile);

        const eyebrowMatch = EYEBROW_REGEX.exec(text);
        if (eyebrowMatch) {
          const pos = getLineAndCol(content, startPos);
          violations.push({
            file: relPath,
            line: pos.line,
            col: pos.col,
            rule: "no-numbered-eyebrow",
            detail: `Ditemukan label eyebrow bernomor pada string UI: "${eyebrowMatch[0]}".`,
          });
        }

        if (looksLikeUiCopyExclamation(text, isInsideJsxExpression(node))) {
          const pos = getLineAndCol(content, startPos);
          violations.push({
            file: relPath,
            line: pos.line,
            col: pos.col,
            rule: "no-exclamation-mark",
            detail: `Ditemukan tanda seru (!) pada string UI: "${text.slice(0, 80)}".`,
          });
        }
      }
    }

    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  return violations;
}

function main() {
  if (!fs.existsSync(SRC_DIR)) {
    console.error(`Direktori src tidak ditemukan: ${SRC_DIR}`);
    process.exit(1);
  }

  const files = collectFiles(SRC_DIR);
  const allViolations = [];
  for (const filePath of files) {
    allViolations.push(...checkFile(filePath));
  }

  if (allViolations.length > 0) {
    console.error(
      `Verifikasi R4 gagal: ditemukan ${allViolations.length} pelanggaran pada ${files.length} berkas di src/.`,
    );
    for (const v of allViolations) {
      console.error(`- [${v.rule}] ${v.file}:${v.line}:${v.col} -> ${v.detail}`);
    }
    process.exit(1);
  }

  console.log(
    `Verifikasi R4 lulus: ${files.length} berkas di src/ bebas em dash, font-mono, eyebrow bernomor, tanda seru UI, dan emoji.`,
  );
}

main();
