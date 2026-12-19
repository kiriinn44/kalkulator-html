import {
  absBigInt,
  classifyFraction,
  formatFraction,
  formatFractionDecimal,
  formatFractionPercent,
  formatMixedFraction,
  fractionDetail,
  gcdBigInt,
  lcmBigInt,
  mixedToImproper,
  parseDecimalPercentRaw,
  parseFractionInteger,
  readMixedFraction,
  simplifyFraction,
  validateMixedFraction
} from "./core.js";
import { escapeAttribute } from "../shared.js";
import { showFractionResult } from "./state.js";

export function calculateFractionOperation(state) {
  const firstWhole = parseFractionInteger(state.b1, "bilangan bulat pecahan 1");
  const firstNumerator = parseFractionInteger(state.a1, "pembilang pecahan 1");
  const firstDenominator = parseFractionInteger(state.q1, "penyebut pecahan 1");
  validateMixedFraction(firstWhole, firstNumerator, firstDenominator);
  const firstImproper = mixedToImproper(firstWhole, firstNumerator, firstDenominator);
  const firstText = firstNumerator === 0n
    ? `${firstWhole}`
    : firstWhole === 0n
      ? `${firstImproper[0]}/${firstDenominator}`
      : `${firstWhole} ${firstNumerator}/${firstDenominator}`;

  const secondWhole = parseFractionInteger(state.b2, "bilangan bulat pecahan 2");
  const secondNumerator = parseFractionInteger(state.a2, "pembilang pecahan 2");
  const secondDenominator = parseFractionInteger(state.q2, "penyebut pecahan 2");
  validateMixedFraction(secondWhole, secondNumerator, secondDenominator);
  const secondImproper = mixedToImproper(secondWhole, secondNumerator, secondDenominator);
  const secondText = secondNumerator === 0n
    ? `${secondWhole}`
    : secondWhole === 0n
      ? `${secondImproper[0]}/${secondDenominator}`
      : `${secondWhole} ${secondNumerator}/${secondDenominator}`;

  const p1 = firstImproper[0];
  const q1 = firstDenominator;
  const p2 = secondImproper[0];
  const q2 = secondDenominator;
  let resultNumerator;
  let resultDenominator;
  let step;
  let symbol;

  if (state.operation === "Tambah (+)" || state.operation === "Kurang (-)") {
    symbol = state.operation === "Tambah (+)" ? "+" : "-";
    const common = lcmBigInt(q1, q2);
    const n1 = p1 * (common / q1);
    const n2 = p2 * (common / q2);
    resultNumerator = symbol === "+" ? n1 + n2 : n1 - n2;
    resultDenominator = common;
    step = `${p1}/${q1} ${symbol} ${p2}/${q2} = ${n1}/${common} ${symbol} ${n2}/${common} = ${resultNumerator}/${resultDenominator}`;
  } else if (state.operation === "Kali (×)") {
    symbol = "×";
    resultNumerator = p1 * p2;
    resultDenominator = q1 * q2;
    step = `${p1}/${q1} × ${p2}/${q2} = (${p1}×${p2}) / (${q1}×${q2}) = ${resultNumerator}/${resultDenominator}`;
  } else {
    symbol = ":";
    if (p2 === 0n) throw new Error("Tidak bisa dibagi 0 bro.");
    resultNumerator = p1 * q2;
    resultDenominator = q1 * p2;
    step = `${p1}/${q1} : ${p2}/${q2} = ${p1}/${q1} × ${q2}/${p2} = ${resultNumerator}/${resultDenominator} (dibalik, lalu dikali)`;
  }

  const simplified = simplifyFraction(resultNumerator, resultDenominator);
  const divisor = gcdBigInt(resultNumerator, resultDenominator);
  const simplifyStep = divisor > 1n
    ? `Sederhanakan: ${resultNumerator}/${resultDenominator} : FPB ${divisor} = ${simplified[0]}/${simplified[1]}`
    : "Sudah paling sederhana (FPB = 1)";

  showFractionResult("success", `
    <strong>${firstText} ${symbol} ${secondText} = ${formatMixedFraction(simplified[0], simplified[1])}</strong>
    <details><summary>Lihat cara ngitungnya</summary>
      <p>Ubah campuran dulu: ${firstText} = ${p1}/${q1}  •  ${secondText} = ${p2}/${q2}</p>
      <p>${step}</p>
      <p>${simplifyStep}</p>
      <p>${fractionDetail(simplified[0], simplified[1])}</p>
    </details>`);
}

export function calculateFractionSimplify(state) {
  const fraction = readMixedFraction(state);
  const [p, q] = fraction.improper;
  const simplified = simplifyFraction(p, q);
  const divisor = gcdBigInt(p, q);
  const conversion = fraction.whole > 0n
    ? `Campuran ke biasa: (${fraction.whole} × ${q} + ${fraction.numerator}) / ${q} = ${p}/${q}`
    : fraction.whole < 0n
      ? `Campuran ke biasa: (${fraction.whole} × ${q} - ${fraction.numerator}) / ${q} = ${p}/${q}`
      : `Pecahan biasa: ${p}/${q}`;
  const simplifyStep = divisor > 1n
    ? `Sederhanakan: ${p}/${q} : FPB ${divisor} = ${simplified[0]}/${simplified[1]}`
    : "Sudah paling sederhana (FPB = 1)";

  showFractionResult("success", `
    <strong>${fraction.text} = ${formatFraction(simplified[0], simplified[1])} = ${formatMixedFraction(simplified[0], simplified[1])}</strong>
    <details><summary>Lihat cara ngitungnya</summary>
      <p>${conversion}</p>
      <p>${simplifyStep}</p>
      <p>${fractionDetail(simplified[0], simplified[1])}</p>
    </details>`);
}

export function calculateDecimalToFraction(state) {
  const parsed = parseDecimalPercentRaw(state.input);
  if (!parsed) throw new Error("Isi desimal/persen yang valid bro. Contoh: 0,75 atau 75%.");
  const [p, q] = parsed.fraction;
  const simplified = simplifyFraction(p, q);
  const divisor = gcdBigInt(p, q);
  const conversion = parsed.isPercent
    ? `Persen ke pecahan: ${escapeAttribute(state.input.trim())} = ${p}/${q} (persen berarti per 100)`
    : `Desimal ke pecahan: ${escapeAttribute(state.input.trim())} = ${p}/${q}`;
  const simplifyStep = divisor > 1n
    ? `Sederhanakan: ${p}/${q} : FPB ${divisor} = ${simplified[0]}/${simplified[1]}`
    : "Sudah paling sederhana";

  showFractionResult("success", `
    <strong>${escapeAttribute(state.input.trim())} = ${formatFraction(simplified[0], simplified[1])} = ${formatMixedFraction(simplified[0], simplified[1])}</strong>
    <details><summary>Lihat cara ngitungnya</summary>
      <p>${conversion}</p>
      <p>${simplifyStep}</p>
      <p>${fractionDetail(simplified[0], simplified[1])}</p>
    </details>`);
}

export function calculateDecimalToFractionBulk(state) {
  const tokens = state.bulkInput.split(/[;\n]+/).map((token) => token.trim()).filter(Boolean);
  if (!tokens.length) throw new Error("Isi minimal 1 desimal/persen bro. Contoh: 0,75; 75%; 12,5%.");
  if (tokens.length > 20) throw new Error("Maksimal 20 bilangan sekali ubah bro.");

  const items = tokens.map((token) => ({ text: token, parsed: parseDecimalPercentRaw(token) }));
  const invalid = items.find((item) => !item.parsed);
  if (invalid) {
    throw new Error(`Bilangan "${invalid.text}" tidak valid bro. Contoh: 0,75; 75%; 12,5%.`);
  }

  const rows = items.map((item) => {
    const simplified = simplifyFraction(item.parsed.fraction[0], item.parsed.fraction[1]);
    return `
    <div class="conversion-row" role="row">
      <span role="cell">${escapeAttribute(item.text)}</span>
      <strong role="cell">${formatFraction(simplified[0], simplified[1])}</strong>
      <span role="cell">${formatMixedFraction(simplified[0], simplified[1])}</span>
    </div>`;
  }).join("");

  showFractionResult("success", `
    <strong>${items.length} bilangan berhasil diubah</strong>
    <div class="conversion-table" role="table" aria-label="Hasil ubah desimal dan persen ke pecahan">
      <div class="conversion-row conversion-head" role="row">
        <span role="columnheader">Bilangan</span>
        <span role="columnheader">Pecahan</span>
        <span role="columnheader">Campuran</span>
      </div>
      ${rows}
    </div>`, "bulkResult");
}

export function calculateFractionToDecimal(state) {
  const p = parseFractionInteger(state.p, "pembilang");
  const q = parseFractionInteger(state.q, "penyebut");
  if (q === 0n) throw new Error("Penyebut tidak boleh 0 bro.");
  const simplified = simplifyFraction(p, q);

  showFractionResult("success", `
    <strong>${p}/${q} = ${formatFractionDecimal(p, q)} = ${formatFractionPercent(p, q)}</strong>
    <details><summary>Lihat cara ngitungnya</summary>
      <p>Bagi pembilang dengan penyebut: ${p} : ${q} = ${formatFractionDecimal(p, q)}</p>
      <p>Persen: ${formatFractionDecimal(p, q)} × 100 = ${formatFractionPercent(p, q)}</p>
      <p>Sederhana: ${formatFraction(simplified[0], simplified[1])}  •  Campuran: ${formatMixedFraction(simplified[0], simplified[1])}</p>
      <p>${fractionDetail(p, q)}</p>
    </details>`);
}


export function calculateFractionToDecimalBulk(state) {
  const tokens = state.bulkInput.split(/[;\n]+/).map((token) => token.trim()).filter(Boolean);
  if (!tokens.length) throw new Error("Isi minimal 1 bilangan bro. Contoh: 2/3; 3/4; 80%.");
  if (tokens.length > 20) throw new Error("Maksimal 20 bilangan sekali ubah bro.");

  const items = tokens.map((token) => ({ text: token, value: parseFractionToken(token) }));
  const invalid = items.find((item) => !item.value);
  if (invalid) {
    throw new Error(`Bilangan "${invalid.text}" tidak valid bro. Contoh: 2/3; 1 1/2; 0,75; 80%.`);
  }

  const rows = items.map((item) => `
    <div class="conversion-row" role="row">
      <span role="cell">${escapeAttribute(item.text)}</span>
      <strong role="cell">${formatFractionDecimal(item.value[0], item.value[1])}</strong>
      <span role="cell">${formatFractionPercent(item.value[0], item.value[1])}</span>
    </div>`).join("");

  showFractionResult("success", `
    <strong>${items.length} bilangan berhasil diubah</strong>
    <div class="conversion-table" role="table" aria-label="Hasil ubah bilangan ke desimal dan persen">
      <div class="conversion-row conversion-head" role="row">
        <span role="columnheader">Bilangan</span>
        <span role="columnheader">Desimal</span>
        <span role="columnheader">Persen</span>
      </div>
      ${rows}
    </div>
    <p class="caption">Tanda ≈ berarti desimal/persennya dibulatkan karena angkanya berulang atau sangat panjang.</p>`, "bulkResult");
}


function parseFractionToken(input) {
  const text = String(input).trim();
  if (!text || text.length > 40) return null;

  const mixed = text.match(/^([+-]?\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) {
    const whole = BigInt(mixed[1]);
    const numerator = BigInt(mixed[2]);
    const denominator = BigInt(mixed[3]);
    if (denominator === 0n) return null;
    const improper = mixedToImproper(whole, numerator, denominator);
    return simplifyFraction(improper[0], improper[1]);
  }

  const ordinary = text.match(/^([+-]?\d+)\/([+-]?\d+)$/);
  if (ordinary) {
    const numerator = BigInt(ordinary[1]);
    const denominator = BigInt(ordinary[2]);
    if (denominator === 0n) return null;
    return simplifyFraction(numerator, denominator);
  }

  const decimal = parseDecimalPercentRaw(text);
  return decimal ? simplifyFraction(decimal.fraction[0], decimal.fraction[1]) : null;
}

function compareFractions(a, b) {
  const left = a[0] * b[1];
  const right = b[0] * a[1];
  return left < right ? -1 : left > right ? 1 : 0;
}

export function calculateFractionCompare(state) {
  const tokens = state.input.split(";").map((token) => token.trim()).filter(Boolean);
  if (tokens.length < 2) throw new Error("Isi minimal 2 pecahan bro, pisahkan dengan titik koma (;).");
  if (tokens.length > 20) throw new Error("Maksimal 20 pecahan sekali banding bro.");

  const items = tokens.map((token) => ({ text: token, value: parseFractionToken(token) }));
  if (items.some((item) => !item.value)) {
    throw new Error("Ada pecahan yang tidak valid bro. Contoh: 2/3; 1 1/2; 0,75; 80%.");
  }

  const ascending = [...items].sort((a, b) => compareFractions(a.value, b.value));
  const descending = [...ascending].reverse();
  const ordered = ascending.map((item, index) => {
    if (index === 0) return escapeAttribute(item.text);
    const sign = compareFractions(ascending[index - 1].value, item.value) === 0 ? "=" : "&lt;";
    return `${sign} ${escapeAttribute(item.text)}`;
  }).join(" ");

  let headline;
  if (items.length === 2) {
    const comparison = compareFractions(items[0].value, items[1].value);
    const sign = comparison < 0 ? "&lt;" : comparison > 0 ? "&gt;" : "=";
    headline = `${escapeAttribute(items[0].text)} ${sign} ${escapeAttribute(items[1].text)}`;
  } else {
    headline = `Terkecil → terbesar: ${ordered}`;
  }

  showFractionResult("success", `
    <strong>${headline}</strong>
    <details><summary>Lihat cara ngitungnya</summary>
      <p>Kali silang tiap pasangan, lalu bandingkan hasilnya. Nilainya: ${ascending.map((item) => `${escapeAttribute(item.text)} = ${formatFractionDecimal(item.value[0], item.value[1])}`).join("  •  ")}</p>
      <p>Terbesar → terkecil: ${descending.map((item) => escapeAttribute(item.text)).join(", ")}</p>
    </details>`);
}

function multiplyFractions(a, b) {
  return simplifyFraction(a[0] * b[0], a[1] * b[1]);
}

function divideFractions(a, b) {
  if (b[0] === 0n) throw new Error("Tidak bisa dibagi 0 bro.");
  return simplifyFraction(a[0] * b[1], a[1] * b[0]);
}

export function calculateFractionEquivalent(state) {
  const fields = [state.a, state.b, state.c, state.d].map((value) => String(value).trim());
  const xPositions = fields
    .map((value, index) => value.toLowerCase() === "x" ? index : -1)
    .filter((index) => index >= 0);
  if (xPositions.length !== 1) throw new Error("Isi tepat satu kotak dengan x bro.");

  const xPosition = xPositions[0];
  const values = fields.map((value, index) => index === xPosition ? null : parseFractionToken(value));
  if (values.some((value, index) => index !== xPosition && !value)) {
    throw new Error("Kotak selain x harus angka yang valid bro. Contoh: 2, 2,5, 1 1/2, 3/4, atau 75%.");
  }

  const [a, b, c, d] = values;
  if ((xPosition !== 1 && b[0] === 0n) || (xPosition !== 3 && d[0] === 0n)) {
    throw new Error("Penyebut tidak boleh 0 bro.");
  }

  if (xPosition === 1 || xPosition === 3) {
    const ownNumerator = xPosition === 1 ? a : c;
    const otherNumerator = xPosition === 1 ? c : a;
    if (ownNumerator[0] === 0n && otherNumerator[0] === 0n) {
      showFractionResult("info", `<strong>x bisa bilangan berapa pun selain 0</strong><details><summary>Lihat cara ngitungnya</summary><p>Kedua pecahan bernilai 0, jadi x bebas asal bukan 0.</p></details>`);
      return;
    }
    if (ownNumerator[0] === 0n || otherNumerator[0] === 0n) {
      showFractionResult("error", `<strong>Tidak ada penyelesaian</strong><details><summary>Lihat cara ngitungnya</summary><p>Satu sisi bernilai 0 dan sisi lain bukan 0, jadi tidak ada x yang memenuhi.</p></details>`);
      return;
    }
  }

  let x;
  let formula;
  if (xPosition === 0) {
    x = divideFractions(multiplyFractions(b, c), d);
    formula = `x = (${formatFraction(b[0], b[1])} × ${formatFraction(c[0], c[1])}) : ${formatFraction(d[0], d[1])} = ${formatFraction(x[0], x[1])}`;
  } else if (xPosition === 1) {
    x = divideFractions(multiplyFractions(a, d), c);
    formula = `x = (${formatFraction(a[0], a[1])} × ${formatFraction(d[0], d[1])}) : ${formatFraction(c[0], c[1])} = ${formatFraction(x[0], x[1])}`;
  } else if (xPosition === 2) {
    x = divideFractions(multiplyFractions(a, d), b);
    formula = `x = (${formatFraction(a[0], a[1])} × ${formatFraction(d[0], d[1])}) : ${formatFraction(b[0], b[1])} = ${formatFraction(x[0], x[1])}`;
  } else {
    x = divideFractions(multiplyFractions(b, c), a);
    formula = `x = (${formatFraction(b[0], b[1])} × ${formatFraction(c[0], c[1])}) : ${formatFraction(a[0], a[1])} = ${formatFraction(x[0], x[1])}`;
  }

  const completed = [...fields];
  completed[xPosition] = formatFraction(x[0], x[1]);
  showFractionResult("success", `
    <strong>x = ${formatFraction(x[0], x[1])}  •  ${escapeAttribute(completed[0])}/${escapeAttribute(completed[1])} = ${escapeAttribute(completed[2])}/${escapeAttribute(completed[3])}</strong>
    <details><summary>Lihat cara ngitungnya</summary>
      <p>Kali silang: ${escapeAttribute(fields[0])} × ${escapeAttribute(fields[3])} = ${escapeAttribute(fields[1])} × ${escapeAttribute(fields[2])}</p>
      <p>${formula}</p>
      <p>${fractionDetail(x[0], x[1])}</p>
    </details>`);
}

export function calculateFractionOfTotal(state) {
  const fraction = readMixedFraction(state);
  const parsedTotal = parseDecimalPercentRaw(state.total, false);
  if (!parsedTotal) throw new Error("Isi jumlah total yang valid bro. Contoh: 120 atau 120,5.");
  const simplified = simplifyFraction(fraction.improper[0], fraction.improper[1]);
  const total = simplifyFraction(parsedTotal.fraction[0], parsedTotal.fraction[1]);
  const value = simplifyFraction(simplified[0] * total[0], simplified[1] * total[1]);
  const remainder = simplifyFraction(
    total[0] * value[1] - value[0] * total[1],
    total[1] * value[1]
  );

  const conversionStep = fraction.whole === 0n
    ? ""
    : `<p>Ubah campuran: ${fraction.text} = ((${fraction.whole} × ${fraction.denominator}) ${fraction.whole < 0n ? "-" : "+"} ${fraction.numerator}) / ${fraction.denominator} = ${fraction.improper[0]}/${fraction.denominator}${simplified[0] !== fraction.improper[0] || simplified[1] !== fraction.denominator ? ` = ${formatFraction(simplified[0], simplified[1])}` : ""}</p>`;

  showFractionResult("success", `
    <strong>${fraction.text} dari ${formatFractionDecimal(total[0], total[1])} = ${formatFractionDecimal(value[0], value[1])}</strong>
    <details><summary>Lihat cara ngitungnya</summary>
      ${conversionStep}
      <p>${formatFraction(simplified[0], simplified[1])} × ${formatFractionDecimal(total[0], total[1])} = ${formatFraction(value[0], value[1])} = ${formatMixedFraction(value[0], value[1])}</p>
      <p>Sisa/selisih: ${formatFractionDecimal(total[0], total[1])} - ${formatFractionDecimal(value[0], value[1])} = ${formatFractionDecimal(remainder[0], remainder[1])}</p>
      <p>Pecahan itu sama dengan ${formatFractionPercent(simplified[0], simplified[1])} dari jumlah total.</p>
    </details>`);
}
