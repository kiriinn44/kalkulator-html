import {
  absBigInt,
  classifyFraction,
  formatFraction,
  formatMixedFraction,
  fractionDetail,
  mixedToImproper,
  parseDecimalPercentRaw,
  simplifyFraction
} from "./core.js";
import { escapeAttribute } from "../shared.js";
import { showFractionResult } from "./state.js";

function tokenizeFractionExpression(input) {
  const text = String(input).trim();
  if (!text) throw new Error("Isi ekspresi pecahannya dulu bro.");
  if (text.length > 200) throw new Error("Ekspresinya terlalu panjang bro, maksimal 200 karakter.");

  const tokens = [];
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (/\s/.test(ch)) { i++; continue; }
    if ("()+%".includes(ch)) { tokens.push({ type: ch }); i++; continue; }
    if (ch === "-" || ch === "−") { tokens.push({ type: "-" }); i++; continue; }
    if (ch === "×" || ch === "*" || ch === "x" || ch === "X") { tokens.push({ type: "×" }); i++; continue; }
    if (ch === "/") { tokens.push({ type: "/" }); i++; continue; }
    if (ch === ":" || ch === "÷") { tokens.push({ type: ":" }); i++; continue; }

    const rest = text.slice(i);
    const mixed = rest.match(/^(\d+)\s+(\d+)\/(\d+)/);
    if (mixed) {
      if (mixed[1].length > 30 || mixed[2].length > 30 || mixed[3].length > 30) {
        throw new Error("Ada angka yang terlalu panjang bro, maksimal 30 digit.");
      }
      const whole = BigInt(mixed[1]);
      const numerator = BigInt(mixed[2]);
      const denominator = BigInt(mixed[3]);
      if (denominator === 0n) throw new Error("Penyebut tidak boleh 0 bro.");
      const improper = mixedToImproper(whole, numerator, denominator);
      tokens.push({
        type: "number",
        kind: "mixed",
        text: `${whole} ${numerator}/${denominator}`,
        value: simplifyFraction(improper[0], improper[1])
      });
      i += mixed[0].length;
      continue;
    }

    const number = rest.match(/^(\d{1,3}(?:\.\d{3})+,\d+|\d+(?:[.,]\d*)?|[.,]\d+)/);
    if (number) {
      const parsed = parseDecimalPercentRaw(number[0], false);
      if (!parsed) throw new Error(`Angka "${number[0]}" tidak valid bro.`);
      tokens.push({
        type: "number",
        kind: "number",
        text: number[0],
        value: simplifyFraction(parsed.fraction[0], parsed.fraction[1])
      });
      i += number[0].length;
      continue;
    }

    throw new Error(`Karakter "${ch}" tidak dikenal bro. Pakai angka, pecahan, kurung, +, -, ×, :, /, atau %.`);
  }

  if (!tokens.length) throw new Error("Isi ekspresi pecahannya dulu bro.");
  if (tokens.length > 100) throw new Error("Ekspresinya terlalu banyak bagian bro, maksimal 100 bagian.");
  return tokens;
}

function parseFractionExpression(input) {
  const tokens = tokenizeFractionExpression(input);
  let pos = 0;
  let depth = 0;
  const peek = () => tokens[pos];
  const take = (type) => {
    if (peek()?.type === type) { pos++; return true; }
    return false;
  };

  function parsePrimary(allowPercent = true) {
    let node;
    if (take("(")) {
      depth++;
      if (depth > 10) throw new Error("Kurungnya terlalu bertingkat bro, maksimal 10 lapis.");
      node = parseExpression();
      depth--;
      if (!take(")")) throw new Error("Kurung tutupnya belum ada bro.");
      node = { type: "group", child: node };
    } else if (peek()?.type === "number") {
      const token = tokens[pos++];
      node = { type: "number", kind: token.kind, text: token.text, value: token.value };
    } else {
      throw new Error("Ekspresinya belum lengkap bro. Cek angka dan tanda hitungnya.");
    }

    while (peek()?.type === "%") {
      if (!allowPercent) {
        throw new Error("Tulisan persennya ambigu bro. Tulis (1/2)% kalau maksudnya setengah persen, atau 1 : 2% kalau maksudnya 1 dibagi 2%.");
      }
      if (node.type === "number" && node.kind === "mixed") {
        throw new Error("Persen pecahan campuran tulis dengan kurung bro, contoh: (1 1/2)%.");
      }
      pos++;
      node = { type: "percent", child: node };
    }
    return node;
  }

  function parseSignedPrimary(allowPercent = true) {
    if (take("+")) return parsePrimary(allowPercent);
    if (take("-")) return { type: "negate", child: parsePrimary(allowPercent) };
    return parsePrimary(allowPercent);
  }

  function parseFactor() {
    let node;
    if (take("+")) node = parseFactor();
    else if (take("-")) node = { type: "negate", child: parseFactor() };
    else node = parsePrimary();

    while (take("/")) {
      const denominator = parseSignedPrimary(false);
      node = { type: "binary", operator: "/", left: node, right: denominator };
    }
    return node;
  }

  function parseTerm() {
    let node = parseFactor();
    while (true) {
      if (take("×")) {
        node = { type: "binary", operator: "×", left: node, right: parseFactor() };
      } else if (take(":")) {
        node = { type: "binary", operator: ":", left: node, right: parseFactor() };
      } else if (peek()?.type === "(") {
        // Perkalian implisit yang jelas: 2(3/4) atau (1/2)(1/3).
        node = { type: "binary", operator: "×", left: node, right: parseFactor() };
      } else {
        return node;
      }
    }
  }

  function parseExpression() {
    let node = parseTerm();
    while (true) {
      if (take("+")) node = { type: "binary", operator: "+", left: node, right: parseTerm() };
      else if (take("-")) node = { type: "binary", operator: "-", left: node, right: parseTerm() };
      else return node;
    }
  }

  const ast = parseExpression();
  if (pos !== tokens.length) {
    throw new Error("Ada bagian ekspresi yang tidak terbaca bro. Cek kurung dan tanda hitungnya.");
  }
  return ast;
}

function guardFractionSize(value) {
  const simplified = simplifyFraction(value[0], value[1]);
  if (String(absBigInt(simplified[0])).length > 200 || String(simplified[1]).length > 200) {
    throw new Error("Hasilnya terlalu besar untuk dihitung dengan aman bro. Coba ekspresi yang lebih sederhana.");
  }
  return simplified;
}

function expressionNodeText(node) {
  if (node.type === "number") return node.text;
  if (node.type === "group") return `(${expressionNodeText(node.child)})`;
  if (node.type === "percent") {
    const child = node.child.type === "group" ? expressionNodeText(node.child) : expressionNodeText(node.child);
    return `${child}%`;
  }
  if (node.type === "negate") {
    const child = expressionNodeText(node.child);
    return node.child.type === "binary" ? `-(${child})` : `-${child}`;
  }
  const left = node.left.type === "binary" && (node.operator === "×" || node.operator === ":" || node.operator === "/")
    ? `(${expressionNodeText(node.left)})`
    : expressionNodeText(node.left);
  const right = node.right.type === "binary"
    ? `(${expressionNodeText(node.right)})`
    : expressionNodeText(node.right);
  return `${left} ${node.operator} ${right}`;
}

function evaluateFractionExpression(node, steps) {
  if (node.type === "number") {
    if (node.kind === "mixed") {
      steps.push(`${node.text} = ${formatFraction(node.value[0], node.value[1])}`);
    }
    return node.value;
  }
  if (node.type === "group") return evaluateFractionExpression(node.child, steps);
  if (node.type === "negate") {
    const value = evaluateFractionExpression(node.child, steps);
    return guardFractionSize([-value[0], value[1]]);
  }
  if (node.type === "percent") {
    const value = evaluateFractionExpression(node.child, steps);
    const result = guardFractionSize([value[0], value[1] * 100n]);
    steps.push(`${expressionNodeText(node)} = ${formatFraction(result[0], result[1])}`);
    return result;
  }

  const left = evaluateFractionExpression(node.left, steps);
  const right = evaluateFractionExpression(node.right, steps);
  let raw;
  if (node.operator === "+") raw = [left[0] * right[1] + right[0] * left[1], left[1] * right[1]];
  else if (node.operator === "-") raw = [left[0] * right[1] - right[0] * left[1], left[1] * right[1]];
  else if (node.operator === "×") raw = [left[0] * right[0], left[1] * right[1]];
  else {
    if (right[0] === 0n) throw new Error("Tidak bisa dibagi 0 bro.");
    raw = [left[0] * right[1], left[1] * right[0]];
  }

  const result = guardFractionSize(raw);
  const leftText = formatFraction(left[0], left[1]);
  const rightText = formatFraction(right[0], right[1]);
  const rawText = raw[1] === 1n ? `${raw[0]}` : `${raw[0]}/${raw[1]}`;
  const resultText = formatFraction(result[0], result[1]);
  const step = rawText !== resultText
    ? `${leftText} ${node.operator} ${rightText} = ${rawText} = ${resultText}`
    : `${leftText} ${node.operator} ${rightText} = ${resultText}`;
  const trivialFraction = node.operator === "/" && left[1] === 1n && right[1] === 1n && rawText === resultText;
  if (!trivialFraction && !steps.includes(step)) steps.push(step);
  return result;
}

export function calculateFractionExpression(state) {
  const ast = parseFractionExpression(state.input);
  const steps = [];
  const result = evaluateFractionExpression(ast, steps);
  const uniqueSteps = [...new Set(steps)];

  showFractionResult("success", `
    <strong>${escapeAttribute(state.input.trim())} = ${formatMixedFraction(result[0], result[1])}</strong>
    <details open><summary>Lihat cara ngitungnya</summary>
      <p>Urutan hitung: kurung dulu, lalu kali/bagi, terakhir tambah/kurang.</p>
      ${uniqueSteps.map((step) => `<p>${escapeAttribute(step)}</p>`).join("")}
      <p>${fractionDetail(result[0], result[1])}</p>
    </details>`);
}
