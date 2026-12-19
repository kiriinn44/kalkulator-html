import { field } from "../../../core/ui.js";
import { escapeAttribute } from "../shared.js";

export function fractionTextField(key, label, value) {
  return field(label, `<input id="fraction-${key}" type="text" inputmode="decimal" value="${escapeAttribute(value)}">`);
}

export function fractionFields(state, wholeKey = "b", numeratorKey = "a", denominatorKey = "q") {
  return `<div class="field-grid-three">
    ${fractionTextField(wholeKey, "Bilangan Bulat", state[wholeKey])}
    ${fractionTextField(numeratorKey, "Pembilang", state[numeratorKey])}
    ${fractionTextField(denominatorKey, "Penyebut", state[denominatorKey])}
  </div>`;
}

export function absBigInt(value) {
  return value < 0n ? -value : value;
}

export function gcdBigInt(a, b) {
  let x = absBigInt(a);
  let y = absBigInt(b);
  while (y !== 0n) {
    const remainder = x % y;
    x = y;
    y = remainder;
  }
  return x === 0n ? 1n : x;
}

export function lcmBigInt(a, b) {
  if (a === 0n || b === 0n) return 0n;
  return absBigInt(a * b) / gcdBigInt(a, b);
}

export function simplifyFraction(p, q) {
  if (q === 0n) return [p, q];
  let numerator = p;
  let denominator = q;
  if (denominator < 0n) {
    numerator = -numerator;
    denominator = -denominator;
  }
  const divisor = gcdBigInt(numerator, denominator);
  return [numerator / divisor, denominator / divisor];
}

export function mixedToImproper(whole, numerator, denominator) {
  if (whole < 0n) return [whole * denominator - absBigInt(numerator), denominator];
  if (whole === 0n && numerator < 0n) return [numerator, denominator];
  return [whole * denominator + absBigInt(numerator), denominator];
}

export function formatFraction(p, q) {
  const [numerator, denominator] = simplifyFraction(p, q);
  return denominator === 1n ? `${numerator}` : `${numerator}/${denominator}`;
}

export function formatMixedFraction(p, q) {
  if (q === 0n) return "Error";
  const [numerator, denominator] = simplifyFraction(p, q);
  const whole = numerator / denominator;
  const remainder = absBigInt(numerator % denominator);
  if (remainder === 0n) return `${whole}`;
  if (whole === 0n) return `${numerator}/${denominator}`;
  return `${whole} ${remainder}/${denominator}`;
}

export function classifyFraction(p, q) {
  if (q === 0n) return "Error";
  const [numerator, denominator] = simplifyFraction(p, q);
  if (numerator === 0n) return "Bilangan bulat 0";
  if (denominator === 1n) return "Bilangan bulat";
  return absBigInt(numerator) < denominator ? "Pecahan murni" : "Pecahan tidak murni";
}

export function roundedDecimal(p, q, baseDigits, maxDigits) {
  const [numerator, denominator] = simplifyFraction(p, q);
  const sign = numerator < 0n ? "-" : "";
  const absoluteNumerator = absBigInt(numerator);

  for (let digits = baseDigits; digits <= maxDigits; digits++) {
    const scale = 10n ** BigInt(digits);
    const scaled = absoluteNumerator * scale;
    let quotient = scaled / denominator;
    const remainder = scaled % denominator;
    const exact = remainder === 0n;
    if (!exact && remainder * 2n >= denominator) quotient += 1n;

    // Jangan tampilkan pecahan bukan nol sebagai 0 hanya karena pembulatan.
    if (quotient === 0n && numerator !== 0n && digits < maxDigits) continue;

    const whole = quotient / scale;
    let fraction = String(quotient % scale).padStart(digits, "0").replace(/0+$/, "");
    const text = `${sign}${whole}${fraction ? `,${fraction}` : ""}`;
    return { text, exact };
  }
}

export function formatFractionDecimal(p, q) {
  const result = roundedDecimal(p, q, 10, 30);
  return `${result.exact ? "" : "≈ "}${result.text}`;
}

export function formatFractionPercent(p, q) {
  const result = roundedDecimal(p * 100n, q, 6, 24);
  return `${result.exact ? "" : "≈ "}${result.text}%`;
}

export function fractionDetail(p, q) {
  return `Biasa: ${formatFraction(p, q)}  •  Campuran: ${formatMixedFraction(p, q)}  •  Desimal: ${formatFractionDecimal(p, q)}  •  Persen: ${formatFractionPercent(p, q)}  •  Jenis: ${classifyFraction(p, q)}`;
}

export function parseFractionInteger(value, label) {
  const text = String(value).trim();
  if (!/^[+-]?\d+$/.test(text)) throw new Error(`Isi ${label} dengan bilangan bulat yang valid bro.`);
  if (text.replace(/^[+-]/, "").length > 30) throw new Error(`${label} terlalu panjang bro, maksimal 30 digit.`);
  return BigInt(text);
}

export function validateMixedFraction(whole, numerator, denominator) {
  if (denominator === 0n) throw new Error("Penyebut tidak boleh 0 bro.");
  if (denominator < 0n) throw new Error("Penyebut harus positif bro. Tulis tanda minus di pembilang / bilangan bulat.");
  if (whole !== 0n && numerator < 0n) {
    throw new Error("Pembilang pecahan campuran tidak boleh negatif bro. Tulis minus di bilangan bulatnya, contoh: -1 1/2.");
  }
}

export function readMixedFraction(state, prefix = "") {
  const whole = parseFractionInteger(state[`${prefix}b`], "bilangan bulat");
  const numerator = parseFractionInteger(state[`${prefix}a`], "pembilang");
  const denominator = parseFractionInteger(state[`${prefix}q`], "penyebut");
  validateMixedFraction(whole, numerator, denominator);
  const improper = mixedToImproper(whole, numerator, denominator);
  const text = numerator === 0n
    ? `${whole}`
    : whole === 0n
      ? `${improper[0]}/${denominator}`
      : `${whole} ${numerator}/${denominator}`;
  return { whole, numerator, denominator, improper, text };
}

export function parseDecimalPercentRaw(input, allowPercent = true) {
  let text = String(input).trim().replaceAll(" ", "").replaceAll("_", "");
  if (!text) return null;
  const isPercent = text.endsWith("%");
  if (isPercent && !allowPercent) return null;
  if (isPercent) text = text.slice(0, -1);
  if (text.includes(",") && text.includes(".")) text = text.replaceAll(".", "");
  text = text.replace(",", ".");
  if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(text)) return null;

  const negative = text.startsWith("-");
  const clean = text.replace(/^[+-]/, "");
  const [wholeText = "", decimalText = ""] = clean.split(".");
  if (wholeText.length > 30 || decimalText.length > 18) return null;

  const whole = wholeText ? BigInt(wholeText) : 0n;
  const decimal = decimalText ? BigInt(decimalText) : 0n;
  let denominator = 10n ** BigInt(decimalText.length);
  if (isPercent) denominator *= 100n;
  let numerator = whole * (10n ** BigInt(decimalText.length)) + decimal;
  if (negative) numerator = -numerator;
  return { fraction: [numerator, denominator], isPercent };
}
