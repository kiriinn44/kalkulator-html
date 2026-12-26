import { selectInput } from "../../core/ui.js";
import {
  escapeAttribute,
  formatIndonesianNumber,
  parseIndonesianNumber,
  savedResult,
  textNumberInput
} from "./shared.js";

const MODES = [
  "Permutasi & Kombinasi",
  "Peluang Sederhana",
  "Dua Kejadian",
  "Peluang Binomial"
];

const state = {
  mode: MODES[0],
  inputs: {
    "Permutasi & Kombinasi": { n: "10", r: "3", type: "Kombinasi tanpa pengulangan" },
    "Peluang Sederhana": { favorable: "3", total: "12" },
    "Dua Kejadian": { a: "50%", b: "30%", relation: "Saling bebas" },
    "Peluang Binomial": { n: "10", k: "3", p: "50%", target: "Tepat k kali" }
  },
  results: Object.fromEntries(MODES.map((mode) => [mode, { type: "", html: "" }]))
};

const MODE_COPY = {
  "Permutasi & Kombinasi": {
    intro: "Hitung banyak susunan atau pilihan. Permutasi memperhatikan urutan, kombinasi tidak.",
    button: "Hitung Susunan / Pilihan"
  },
  "Peluang Sederhana": {
    intro: "Hitung peluang dari banyak hasil yang diinginkan dibagi semua hasil yang mungkin.",
    button: "Hitung Peluang"
  },
  "Dua Kejadian": {
    intro: "Hitung peluang dua kejadian terjadi bersama, salah satu terjadi, atau tidak ada yang terjadi.",
    button: "Hitung Dua Kejadian"
  },
  "Peluang Binomial": {
    intro: "Hitung peluang keberhasilan terjadi tepat, paling banyak, atau paling sedikit k kali dari n percobaan yang sama.",
    button: "Hitung Peluang Binomial"
  }
};

function fieldsForMode() {
  const input = state.inputs[state.mode];
  if (state.mode === "Permutasi & Kombinasi") {
    return `
      <div class="field-grid">
        ${textNumberInput("probabilityN", "Banyak Pilihan Awal (n)", input.n)}
        ${textNumberInput("probabilityR", "Banyak yang Dipilih (r)", input.r)}
      </div>
      ${selectInput("probabilityType", "Jenis Hitungan", [
        "Permutasi tanpa pengulangan",
        "Kombinasi tanpa pengulangan",
        "Permutasi dengan pengulangan",
        "Kombinasi dengan pengulangan"
      ], input.type)}
      <p class="caption">n dan r bilangan bulat 0 sampai 1.000. Tanpa pengulangan, r tidak boleh lebih besar dari n.</p>`;
  }
  if (state.mode === "Peluang Sederhana") {
    return `
      <div class="field-grid">
        ${textNumberInput("probabilityFavorable", "Hasil yang Diinginkan", input.favorable)}
        ${textNumberInput("probabilityTotal", "Semua Hasil yang Mungkin", input.total)}
      </div>
      <p class="caption">Kedua bilangan harus bulat, hasil yang diinginkan tidak boleh lebih besar dari semua hasil.</p>`;
  }
  if (state.mode === "Dua Kejadian") {
    return `
      <div class="field-grid">
        ${textNumberInput("probabilityA", "Peluang Kejadian A", input.a)}
        ${textNumberInput("probabilityB", "Peluang Kejadian B", input.b)}
      </div>
      ${selectInput("probabilityRelation", "Hubungan Dua Kejadian", [
        "Saling bebas",
        "Saling lepas"
      ], input.relation)}
      <p class="caption">Peluang boleh ditulis desimal, persen, atau pecahan. Saling bebas berarti kejadian satu tidak mengubah peluang kejadian lain. Saling lepas berarti keduanya tidak bisa terjadi bersama.</p>`;
  }
  return `
    <div class="field-grid">
      ${textNumberInput("binomialN", "Banyak Percobaan (n)", input.n)}
      ${textNumberInput("binomialK", "Banyak Keberhasilan (k)", input.k)}
      ${textNumberInput("binomialP", "Peluang Berhasil Sekali Coba (p)", input.p)}
    </div>
    ${selectInput("binomialTarget", "Yang Dicari", [
      "Tepat k kali",
      "Paling banyak k kali",
      "Paling sedikit k kali"
    ], input.target)}
    <p class="caption">n maksimal 1.000. Peluang p boleh ditulis desimal, persen, atau pecahan.</p>`;
}

export function captureState() {
  const values = {
    "Permutasi & Kombinasi": [["n", "probabilityN"], ["r", "probabilityR"], ["type", "probabilityType"]],
    "Peluang Sederhana": [["favorable", "probabilityFavorable"], ["total", "probabilityTotal"]],
    "Dua Kejadian": [["a", "probabilityA"], ["b", "probabilityB"], ["relation", "probabilityRelation"]],
    "Peluang Binomial": [["n", "binomialN"], ["k", "binomialK"], ["p", "binomialP"], ["target", "binomialTarget"]]
  }[state.mode];
  for (const [key, id] of values) {
    const element = document.getElementById(id);
    if (element) state.inputs[state.mode][key] = element.value;
  }
}

export function renderPanel() {
  const panel = document.getElementById("valuePanel");
  const copy = MODE_COPY[state.mode];
  panel.innerHTML = `
    <h2>🎲 Hitung Nilai Peluang &amp; Kombinatorika</h2>
    <p>${copy.intro}</p>
    ${selectInput("probabilityMode", "Pilih Hitungan", MODES, state.mode)}
    ${fieldsForMode()}
    <button class="primary-button" type="button" data-action="calculate-probability">${copy.button}</button>
    <div id="probabilityResult">${savedResult(state.results[state.mode])}</div>`;
}

function showResult(type, html) {
  state.results[state.mode] = { type, html };
  document.getElementById("probabilityResult").innerHTML = savedResult(state.results[state.mode]);
}

function metric(label, value) {
  return `<div class="metric"><span class="metric-label">${label}</span><span class="metric-value">${value}</span></div>`;
}

function formatBigInt(value) {
  return new Intl.NumberFormat("id-ID").format(value);
}

function parseInteger(rawValue) {
  const clean = String(rawValue).trim();
  if (!/^-?(?:\d+|\d{1,3}(?:\.\d{3})+)$/.test(clean)) return null;
  return BigInt(clean.replaceAll(".", ""));
}

function gcd(a, b) {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) [x, y] = [y, x % y];
  return x;
}

function combination(n, r) {
  const k = r > n - r ? n - r : r;
  let result = 1n;
  for (let index = 1n; index <= k; index += 1n) {
    result = result * (n - k + index) / index;
  }
  return result;
}

function permutation(n, r) {
  let result = 1n;
  for (let index = 0n; index < r; index += 1n) result *= n - index;
  return result;
}

function calculateCombinatorics() {
  const input = state.inputs[state.mode];
  const n = parseInteger(input.n);
  const r = parseInteger(input.r);
  if (n === null || r === null) {
    showResult("error", "n dan r harus bilangan bulat bro.");
    return;
  }
  if (n < 0n || r < 0n || n > 1000n || r > 1000n) {
    showResult("warning", "n dan r harus dari 0 sampai 1.000 bro.");
    return;
  }
  const withRepetition = input.type.includes("dengan pengulangan");
  if (!withRepetition && r > n) {
    showResult("warning", "Tanpa pengulangan, r tidak boleh lebih besar dari n bro.");
    return;
  }
  if (input.type === "Kombinasi dengan pengulangan" && n === 0n && r > 0n) {
    showResult("warning", "Kalau tidak ada pilihan awal, tidak bisa memilih dengan pengulangan bro.");
    return;
  }

  let result;
  let formula;
  let meaning;
  if (input.type === "Permutasi tanpa pengulangan") {
    result = permutation(n, r);
    formula = `P(${formatBigInt(n)}, ${formatBigInt(r)}) = ${formatBigInt(n)}! ÷ (${formatBigInt(n)} − ${formatBigInt(r)})!`;
    meaning = "Urutan diperhatikan dan pilihan yang sama tidak boleh dipakai lagi.";
  } else if (input.type === "Kombinasi tanpa pengulangan") {
    result = combination(n, r);
    formula = `C(${formatBigInt(n)}, ${formatBigInt(r)}) = ${formatBigInt(n)}! ÷ (${formatBigInt(r)}! × (${formatBigInt(n)} − ${formatBigInt(r)})!)`;
    meaning = "Urutan tidak diperhatikan dan pilihan yang sama tidak boleh dipakai lagi.";
  } else if (input.type === "Permutasi dengan pengulangan") {
    result = n ** r;
    formula = `${formatBigInt(n)}<sup>${formatBigInt(r)}</sup>`;
    meaning = "Urutan diperhatikan dan pilihan yang sama boleh dipakai lagi.";
  } else {
    result = n === 0n ? 1n : combination(n + r - 1n, r);
    formula = `C(${formatBigInt(n)} + ${formatBigInt(r)} − 1, ${formatBigInt(r)})`;
    meaning = "Urutan tidak diperhatikan, tetapi pilihan yang sama boleh dipakai lagi.";
  }

  showResult("success", `
    <div class="metrics">
      ${metric("Hasil", formatBigInt(result))}
      ${metric("Banyak Digit", formatBigInt(BigInt(result.toString().length)))}
      ${metric("Jenis", escapeAttribute(input.type))}
      ${metric("n dan r", `n = ${formatBigInt(n)}, r = ${formatBigInt(r)}`)}
    </div>
    <details><summary>Lihat cara ngitungnya</summary>
      <p>${formula} = ${formatBigInt(result)}.</p>
      <p>${meaning}</p>
    </details>`);
}

function probabilityText(value) {
  return `${formatIndonesianNumber(value, 6)} (${formatIndonesianNumber(value * 100, 4)}%)`;
}

function calculateSimpleProbability() {
  const input = state.inputs[state.mode];
  const favorable = parseInteger(input.favorable);
  const total = parseInteger(input.total);
  if (favorable === null || total === null) {
    showResult("error", "Kedua kolom harus bilangan bulat bro.");
    return;
  }
  if (total <= 0n || favorable < 0n || favorable > total) {
    showResult("warning", "Semua hasil harus lebih dari 0, dan hasil yang diinginkan harus dari 0 sampai semua hasil bro.");
    return;
  }
  const divisor = gcd(favorable, total);
  const simpleNumerator = favorable / divisor;
  const simpleDenominator = total / divisor;
  // Skala BigInt menjaga desimal tetap terbaca walaupun bilangannya
  // terlalu besar untuk diubah langsung menjadi Number.
  const probability = Number((favorable * 1_000_000_000_000n) / total) / 1_000_000_000_000;
  const complementNumerator = total - favorable;
  const complementDivisor = gcd(complementNumerator, total);

  showResult("success", `
    <div class="metrics">
      ${metric("Peluang", `${formatBigInt(simpleNumerator)}/${formatBigInt(simpleDenominator)}`)}
      ${metric("Desimal & Persen", probabilityText(probability))}
      ${metric("Peluang Tidak Terjadi", `${formatBigInt(complementNumerator / complementDivisor)}/${formatBigInt(total / complementDivisor)}`)}
      ${metric("Tidak Terjadi", probabilityText(1 - probability))}
    </div>
    <details><summary>Lihat cara ngitungnya</summary>
      <p>Peluang = hasil yang diinginkan ÷ semua hasil = ${formatBigInt(favorable)} ÷ ${formatBigInt(total)} = ${formatBigInt(simpleNumerator)}/${formatBigInt(simpleDenominator)}.</p>
      <p>Peluang tidak terjadi adalah sisanya: 1 − ${formatBigInt(simpleNumerator)}/${formatBigInt(simpleDenominator)}.</p>
    </details>`);
}

function parseProbability(rawValue) {
  const clean = String(rawValue).trim();
  if (clean.includes("/")) {
    const parts = clean.split("/");
    if (parts.length !== 2) return Number.NaN;
    const numerator = parseIndonesianNumber(parts[0]);
    const denominator = parseIndonesianNumber(parts[1]);
    return denominator === 0 ? Number.NaN : numerator / denominator;
  }
  if (clean.endsWith("%")) return parseIndonesianNumber(clean) / 100;
  return parseIndonesianNumber(clean);
}

function calculateTwoEvents() {
  const input = state.inputs[state.mode];
  const a = parseProbability(input.a);
  const b = parseProbability(input.b);
  if (![a, b].every(Number.isFinite)) {
    showResult("error", "Peluang A dan B belum valid bro. Tulis desimal, persen, atau pecahan.");
    return;
  }
  if (a < 0 || a > 1 || b < 0 || b > 1) {
    showResult("warning", "Peluang harus dari 0 sampai 1, atau 0% sampai 100% bro.");
    return;
  }
  const mutuallyExclusive = input.relation === "Saling lepas";
  if (mutuallyExclusive && a + b > 1 + 1e-12) {
    showResult("warning", "Kalau saling lepas, peluang A + peluang B tidak boleh lebih dari 100% bro.");
    return;
  }
  const both = mutuallyExclusive ? 0 : a * b;
  const either = mutuallyExclusive ? a + b : a + b - both;
  const neither = 1 - either;
  const exactlyOne = either - both;

  showResult("success", `
    <div class="metrics">
      ${metric("A dan B Terjadi", probabilityText(both))}
      ${metric("A atau B Terjadi", probabilityText(either))}
      ${metric("Tepat Satu Terjadi", probabilityText(exactlyOne))}
      ${metric("Tidak Ada yang Terjadi", probabilityText(neither))}
    </div>
    <details><summary>Lihat cara ngitungnya</summary>
      ${mutuallyExclusive
        ? `<p>Karena saling lepas, A dan B tidak bisa terjadi bersama. P(A atau B) = P(A) + P(B) = ${probabilityText(either)}.</p>`
        : `<p>Karena saling bebas, P(A dan B) = P(A) × P(B) = ${formatIndonesianNumber(a, 6)} × ${formatIndonesianNumber(b, 6)} = ${probabilityText(both)}.</p>
           <p>P(A atau B) = P(A) + P(B) − P(A dan B) = ${probabilityText(either)}.</p>`}
      <p>Tidak ada yang terjadi adalah sisanya: 1 − P(A atau B).</p>
    </details>`);
}

function binomialProbabilities(n, p) {
  if (p === 0) return Array.from({ length: n + 1 }, (_, index) => index === 0 ? 1 : 0);
  if (p === 1) return Array.from({ length: n + 1 }, (_, index) => index === n ? 1 : 0);
  // Mulai dari peluang terbesar (modus) lalu jalan ke dua arah.
  // Cara ini tetap stabil untuk n=1.000, sedangkan memulai dari
  // (1-p)^n bisa underflow menjadi 0 dan membuat semua hasil NaN.
  const weights = new Array(n + 1).fill(0);
  const mode = Math.min(n, Math.floor((n + 1) * p));
  weights[mode] = 1;
  for (let k = mode + 1; k <= n; k += 1) {
    weights[k] = weights[k - 1] * ((n - k + 1) / k) * (p / (1 - p));
  }
  for (let k = mode - 1; k >= 0; k -= 1) {
    weights[k] = weights[k + 1] * ((k + 1) / (n - k)) * ((1 - p) / p);
  }
  const total = weights.reduce((sum, value) => sum + value, 0);
  return weights.map((value) => value / total);
}

function calculateBinomial() {
  const input = state.inputs[state.mode];
  const nBig = parseInteger(input.n);
  const kBig = parseInteger(input.k);
  const p = parseProbability(input.p);
  if (nBig === null || kBig === null || !Number.isFinite(p)) {
    showResult("error", "n dan k harus bilangan bulat, dan p harus peluang yang valid bro.");
    return;
  }
  if (nBig < 0n || nBig > 1000n || kBig < 0n || kBig > nBig) {
    showResult("warning", "n harus 0 sampai 1.000 dan k harus dari 0 sampai n bro.");
    return;
  }
  if (p < 0 || p > 1) {
    showResult("warning", "Peluang p harus dari 0 sampai 1, atau 0% sampai 100% bro.");
    return;
  }
  const n = Number(nBig);
  const k = Number(kBig);
  const probabilities = binomialProbabilities(n, p);
  let probability;
  if (input.target === "Tepat k kali") probability = probabilities[k];
  else if (input.target === "Paling banyak k kali") probability = probabilities.slice(0, k + 1).reduce((sum, value) => sum + value, 0);
  else probability = probabilities.slice(k).reduce((sum, value) => sum + value, 0);
  probability = Math.min(1, Math.max(0, probability));
  const mean = n * p;
  const variance = n * p * (1 - p);

  showResult("success", `
    <div class="metrics">
      ${metric("Peluang", probabilityText(probability))}
      ${metric("Peluang Tepat k Kali", probabilityText(probabilities[k]))}
      ${metric("Rata-rata Keberhasilan", formatIndonesianNumber(mean, 4))}
      ${metric("Simpangan Baku", formatIndonesianNumber(Math.sqrt(variance), 4))}
    </div>
    <details><summary>Lihat cara ngitungnya</summary>
      <p>Peluang tepat ${formatBigInt(kBig)} kali = C(${formatBigInt(nBig)}, ${formatBigInt(kBig)}) × p<sup>${formatBigInt(kBig)}</sup> × (1 − p)<sup>${formatBigInt(nBig - kBig)}</sup>.</p>
      <p>${input.target === "Tepat k kali"
        ? "Hasil utama adalah peluang tepat k kali itu."
        : `Hasil utama adalah jumlah peluang ${input.target === "Paling banyak k kali" ? `0 sampai ${formatBigInt(kBig)}` : `${formatBigInt(kBig)} sampai ${formatBigInt(nBig)}`} keberhasilan.`}</p>
      <p>Rata-rata keberhasilan = n × p = ${formatIndonesianNumber(mean, 4)}.</p>
    </details>`);
}

function calculate() {
  captureState();
  if (state.mode === "Permutasi & Kombinasi") calculateCombinatorics();
  else if (state.mode === "Peluang Sederhana") calculateSimpleProbability();
  else if (state.mode === "Dua Kejadian") calculateTwoEvents();
  else calculateBinomial();
}

export function onClick(event) {
  const action = event.target.closest("[data-action]");
  if (action?.dataset.action === "calculate-probability") calculate();
}

export function onChange(event) {
  if (event.target.id !== "probabilityMode") return false;
  captureState();
  state.mode = event.target.value;
  renderPanel();
  return true;
}

export function onInput(event) {
  if (!event.target.closest("#valuePanel")) return;
  captureState();
  state.results[state.mode] = { type: "", html: "" };
  const result = document.getElementById("probabilityResult");
  if (result) result.innerHTML = "";
}
