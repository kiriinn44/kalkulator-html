import { selectInput } from "../../core/ui.js";
import {
  formatIndonesianNumber,
  parseIndonesianNumber,
  savedResult,
  textNumberInput
} from "./shared.js";

const MODES = [
  "Barisan & Deret Aritmetika",
  "Barisan & Deret Geometri",
  "Deret Geometri Tak Hingga",
  "Cari Beda / Rasio"
];

const state = {
  mode: MODES[0],
  inputs: {
    "Barisan & Deret Aritmetika": { a: "3", b: "4", n: "10" },
    "Barisan & Deret Geometri": { a: "3", r: "2", n: "10" },
    "Deret Geometri Tak Hingga": { a: "8", r: "1/2" },
    "Cari Beda / Rasio": { p: "3", up: "11", q: "8", uq: "31", type: "Aritmetika (beda)" }
  },
  results: Object.fromEntries(MODES.map((mode) => [mode, { type: "", html: "" }]))
};

const MODE_COPY = {
  "Barisan & Deret Aritmetika": {
    intro: "Barisan yang tiap sukunya bertambah atau berkurang dengan beda tetap.",
    button: "Hitung Aritmetika"
  },
  "Barisan & Deret Geometri": {
    intro: "Barisan yang tiap sukunya dikalikan rasio tetap.",
    button: "Hitung Geometri"
  },
  "Deret Geometri Tak Hingga": {
    intro: "Jumlah semua suku deret geometri yang rasionya makin mengecil, yaitu |r| < 1.",
    button: "Hitung Jumlah Tak Hingga"
  },
  "Cari Beda / Rasio": {
    intro: "Cari beda barisan aritmetika atau rasio barisan geometri dari dua suku yang diketahui.",
    button: "Cari Beda / Rasio"
  }
};

function fieldsForMode() {
  const input = state.inputs[state.mode];
  if (state.mode === "Barisan & Deret Aritmetika") {
    return `<div class="field-grid">
      ${textNumberInput("sequenceA", "Suku Pertama (a)", input.a)}
      ${textNumberInput("sequenceB", "Beda (b)", input.b)}
      ${textNumberInput("sequenceN", "Banyak Suku (n)", input.n)}
    </div><p class="caption">Angka boleh desimal atau pecahan, misalnya 2,5 atau 3/4. n bilangan bulat positif.</p>`;
  }
  if (state.mode === "Barisan & Deret Geometri") {
    return `<div class="field-grid">
      ${textNumberInput("sequenceA", "Suku Pertama (a)", input.a)}
      ${textNumberInput("sequenceR", "Rasio (r)", input.r)}
      ${textNumberInput("sequenceN", "Banyak Suku (n)", input.n)}
    </div><p class="caption">Angka boleh desimal atau pecahan, misalnya 0,5 atau 1/2. n bilangan bulat positif.</p>`;
  }
  if (state.mode === "Deret Geometri Tak Hingga") {
    return `<div class="field-grid">
      ${textNumberInput("sequenceA", "Suku Pertama (a)", input.a)}
      ${textNumberInput("sequenceR", "Rasio (r)", input.r)}
    </div><p class="caption">Jumlah tak hingga hanya ada bila |r| &lt; 1, kecuali a = 0.</p>`;
  }
  return `<div class="field-grid">
      ${textNumberInput("sequenceP", "Posisi Suku Pertama Diketahui (p)", input.p)}
      ${textNumberInput("sequenceUp", "Nilai Uₚ", input.up)}
      ${textNumberInput("sequenceQ", "Posisi Suku Kedua Diketahui (q)", input.q)}
      ${textNumberInput("sequenceUq", "Nilai Uq", input.uq)}
    </div>
    ${selectInput("sequenceType", "Jenis Barisan", ["Aritmetika (beda)", "Geometri (rasio)"], input.type)}
    <p class="caption">Posisi suku bilangan bulat positif dan harus berbeda. Nilai suku boleh desimal atau pecahan.</p>`;
}

export function captureState() {
  const map = {
    "Barisan & Deret Aritmetika": [["a", "sequenceA"], ["b", "sequenceB"], ["n", "sequenceN"]],
    "Barisan & Deret Geometri": [["a", "sequenceA"], ["r", "sequenceR"], ["n", "sequenceN"]],
    "Deret Geometri Tak Hingga": [["a", "sequenceA"], ["r", "sequenceR"]],
    "Cari Beda / Rasio": [["p", "sequenceP"], ["up", "sequenceUp"], ["q", "sequenceQ"], ["uq", "sequenceUq"], ["type", "sequenceType"]]
  }[state.mode];
  for (const [key, id] of map) {
    const element = document.getElementById(id);
    if (element) state.inputs[state.mode][key] = element.value;
  }
}

export function renderPanel() {
  const copy = MODE_COPY[state.mode];
  document.getElementById("valuePanel").innerHTML = `
    <h2>📈 Hitung Nilai Barisan &amp; Deret</h2>
    <p>${copy.intro}</p>
    ${selectInput("sequenceMode", "Pilih Hitungan", MODES, state.mode)}
    ${fieldsForMode()}
    <button class="primary-button" type="button" data-action="calculate-sequence">${copy.button}</button>
    <div id="sequenceResult">${savedResult(state.results[state.mode])}</div>`;
}

function showResult(type, html) {
  state.results[state.mode] = { type, html };
  document.getElementById("sequenceResult").innerHTML = savedResult(state.results[state.mode]);
}

function metric(label, value) {
  return `<div class="metric"><span class="metric-label">${label}</span><span class="metric-value">${value}</span></div>`;
}

function fmt(value) {
  return formatIndonesianNumber(value, 8);
}

function parseNumber(rawValue) {
  const clean = String(rawValue).trim();
  if (clean.includes("/")) {
    const parts = clean.split("/");
    if (parts.length !== 2) return Number.NaN;
    const numerator = parseIndonesianNumber(parts[0]);
    const denominator = parseIndonesianNumber(parts[1]);
    return denominator === 0 ? Number.NaN : numerator / denominator;
  }
  return parseIndonesianNumber(clean);
}

function parsePositiveInteger(rawValue) {
  const value = parseNumber(rawValue);
  return Number.isInteger(value) && value > 0 ? value : null;
}

function termsTable(terms, n) {
  const shown = terms.slice(0, 20);
  const rows = [];
  for (let index = 0; index < shown.length; index += 2) {
    const first = shown[index];
    const second = shown[index + 1];
    rows.push(`<div class="conversion-row"><span>U${index + 1}</span><span>${fmt(first)}</span><span>${second === undefined ? "" : `U${index + 2} = ${fmt(second)}`}</span></div>`);
  }
  return `<div class="conversion-table" aria-label="Daftar suku">
    <div class="conversion-row conversion-head"><span>Suku</span><span>Nilai</span><span>Suku Berikutnya</span></div>
    ${rows.join("")}
  </div>${n > 20 ? `<p class="caption">Daftar hanya menampilkan 20 suku pertama dari ${fmt(n)} suku.</p>` : ""}`;
}

function calculateArithmetic() {
  const input = state.inputs[state.mode];
  const a = parseNumber(input.a);
  const b = parseNumber(input.b);
  const n = parsePositiveInteger(input.n);
  if (![a, b].every(Number.isFinite) || n === null) {
    showResult("error", "a dan b harus angka valid, dan n harus bilangan bulat positif bro.");
    return;
  }
  const un = a + (n - 1) * b;
  const sn = n / 2 * (2 * a + (n - 1) * b);
  if (![un, sn].every(Number.isFinite)) {
    showResult("error", "Hasilnya terlalu besar untuk ditampilkan dengan aman bro.");
    return;
  }
  const terms = Array.from({ length: Math.min(n, 20) }, (_, index) => a + index * b);
  showResult("success", `
    <div class="metrics">
      ${metric(`Suku ke-${fmt(n)} (Uₙ)`, fmt(un))}
      ${metric(`Jumlah ${fmt(n)} Suku (Sₙ)`, fmt(sn))}
      ${metric("Rata-rata Suku", fmt(sn / n))}
      ${metric("Beda (b)", fmt(b))}
    </div>
    ${termsTable(terms, n)}
    <details><summary>Lihat cara ngitungnya</summary>
      <p>Uₙ = a + (n − 1)b = ${fmt(a)} + (${fmt(n)} − 1) × ${fmt(b)} = ${fmt(un)}.</p>
      <p>Sₙ = n/2 × (2a + (n − 1)b) = ${fmt(n)}/2 × (2 × ${fmt(a)} + (${fmt(n)} − 1) × ${fmt(b)}) = ${fmt(sn)}.</p>
    </details>`);
}

function calculateGeometric() {
  const input = state.inputs[state.mode];
  const a = parseNumber(input.a);
  const r = parseNumber(input.r);
  const n = parsePositiveInteger(input.n);
  if (![a, r].every(Number.isFinite) || n === null) {
    showResult("error", "a dan r harus angka valid, dan n harus bilangan bulat positif bro.");
    return;
  }
  const un = a * Math.pow(r, n - 1);
  const sn = r === 1 ? n * a : a * (Math.pow(r, n) - 1) / (r - 1);
  if (![un, sn].every(Number.isFinite)) {
    showResult("error", "Hasilnya terlalu besar untuk ditampilkan dengan aman bro. Coba n atau rasio yang lebih kecil.");
    return;
  }
  const terms = Array.from({ length: Math.min(n, 20) }, (_, index) => a * Math.pow(r, index));
  showResult("success", `
    <div class="metrics">
      ${metric(`Suku ke-${fmt(n)} (Uₙ)`, fmt(un))}
      ${metric(`Jumlah ${fmt(n)} Suku (Sₙ)`, fmt(sn))}
      ${metric("Rata-rata Suku", fmt(sn / n))}
      ${metric("Rasio (r)", fmt(r))}
    </div>
    ${termsTable(terms, n)}
    <details><summary>Lihat cara ngitungnya</summary>
      <p>Uₙ = a × r<sup>n−1</sup> = ${fmt(a)} × ${fmt(r)}<sup>${fmt(n - 1)}</sup> = ${fmt(un)}.</p>
      <p>${r === 1
        ? `Karena r = 1, semua suku sama dengan a, jadi Sₙ = n × a = ${fmt(sn)}.`
        : `Sₙ = a × (r<sup>n</sup> − 1) ÷ (r − 1) = ${fmt(sn)}.`}</p>
    </details>`);
}

function calculateInfiniteGeometric() {
  const input = state.inputs[state.mode];
  const a = parseNumber(input.a);
  const r = parseNumber(input.r);
  if (![a, r].every(Number.isFinite)) {
    showResult("error", "a dan r harus angka valid bro.");
    return;
  }
  if (a === 0) {
    showResult("success", `<div class="metrics">${metric("Jumlah Tak Hingga", "0")}${metric("Rasio (r)", fmt(r))}</div><p>Semua sukunya 0, jadi jumlahnya 0.</p>`);
    return;
  }
  if (Math.abs(r) >= 1) {
    showResult("warning", `Deret ini tidak mempunyai jumlah tak hingga bro karena |r| = ${fmt(Math.abs(r))} tidak lebih kecil dari 1. Sukunya tidak mengecil menuju 0.`);
    return;
  }
  const sum = a / (1 - r);
  const terms = Array.from({ length: 10 }, (_, index) => a * Math.pow(r, index));
  showResult("success", `
    <div class="metrics">
      ${metric("Jumlah Tak Hingga (S∞)", fmt(sum))}
      ${metric("Suku Pertama (a)", fmt(a))}
      ${metric("Rasio (r)", fmt(r))}
      ${metric("Syarat", "|r| < 1 terpenuhi")}
    </div>
    ${termsTable(terms, 10)}
    <details><summary>Lihat cara ngitungnya</summary>
      <p>S∞ = a ÷ (1 − r) = ${fmt(a)} ÷ (1 − ${fmt(r)}) = ${fmt(sum)}.</p>
    </details>`);
}

function calculateDifferenceRatio() {
  const input = state.inputs[state.mode];
  const p = parsePositiveInteger(input.p);
  const q = parsePositiveInteger(input.q);
  const up = parseNumber(input.up);
  const uq = parseNumber(input.uq);
  if (p === null || q === null || ![up, uq].every(Number.isFinite)) {
    showResult("error", "Posisi suku harus bilangan bulat positif dan nilai suku harus valid bro.");
    return;
  }
  if (p === q) {
    showResult("warning", "Posisi dua suku harus berbeda bro.");
    return;
  }
  const distance = q - p;
  if (input.type === "Aritmetika (beda)") {
    const b = (uq - up) / distance;
    const a = up - (p - 1) * b;
    showResult("success", `
      <div class="metrics">
        ${metric("Beda (b)", fmt(b))}
        ${metric("Suku Pertama (a)", fmt(a))}
        ${metric(`U${fmt(p)}`, fmt(up))}
        ${metric(`U${fmt(q)}`, fmt(uq))}
      </div>
      <details><summary>Lihat cara ngitungnya</summary>
        <p>b = (U${fmt(q)} − U${fmt(p)}) ÷ (${fmt(q)} − ${fmt(p)}) = (${fmt(uq)} − ${fmt(up)}) ÷ ${fmt(distance)} = ${fmt(b)}.</p>
        <p>a = U${fmt(p)} − (${fmt(p)} − 1)b = ${fmt(a)}.</p>
      </details>`);
    return;
  }

  if (up === 0 || uq === 0) {
    showResult("warning", "Rasio geometri dari suku bernilai 0 tidak bisa ditentukan secara tunggal bro.");
    return;
  }
  const quotient = uq / up;
  const exponent = Math.abs(distance);
  let ratios;
  if (quotient < 0 && exponent % 2 === 0) {
    showResult("warning", "Tidak ada rasio bilangan real bro, karena pangkat genap tidak bisa menghasilkan hasil bagi negatif.");
    return;
  }
  const magnitude = Math.pow(Math.abs(quotient), 1 / exponent);
  const signedMagnitude = quotient < 0 ? -magnitude : magnitude;
  ratios = exponent % 2 === 0 && quotient > 0 ? [magnitude, -magnitude] : [signedMagnitude];
  if (distance < 0) ratios = ratios.map((ratio) => 1 / ratio);
  const firstTerms = ratios.map((ratio) => up / Math.pow(ratio, p - 1));

  showResult("success", `
    <div class="metrics">
      ${metric("Rasio (r)", ratios.map(fmt).join(" atau "))}
      ${metric("Suku Pertama (a)", firstTerms.map(fmt).join(" atau "))}
      ${metric(`U${fmt(p)}`, fmt(up))}
      ${metric(`U${fmt(q)}`, fmt(uq))}
    </div>
    <details><summary>Lihat cara ngitungnya</summary>
      <p>U${fmt(q)} ÷ U${fmt(p)} = r<sup>${fmt(distance)}</sup>, jadi ${fmt(uq)} ÷ ${fmt(up)} = ${fmt(quotient)}.</p>
      <p>${ratios.length > 1
        ? "Karena pangkatnya genap, rasio positif dan negatif sama-sama memenuhi dua suku itu."
        : `Akar pangkat ${fmt(exponent)} dari hasil bagi itu adalah r = ${fmt(ratios[0])}.`}</p>
    </details>`);
}

function calculate() {
  captureState();
  if (state.mode === "Barisan & Deret Aritmetika") calculateArithmetic();
  else if (state.mode === "Barisan & Deret Geometri") calculateGeometric();
  else if (state.mode === "Deret Geometri Tak Hingga") calculateInfiniteGeometric();
  else calculateDifferenceRatio();
}

export function onClick(event) {
  const action = event.target.closest("[data-action]");
  if (action?.dataset.action === "calculate-sequence") calculate();
}

export function onChange(event) {
  if (event.target.id !== "sequenceMode") return false;
  captureState();
  state.mode = event.target.value;
  renderPanel();
  return true;
}

export function onInput(event) {
  if (!event.target.closest("#valuePanel")) return;
  captureState();
  state.results[state.mode] = { type: "", html: "" };
  const result = document.getElementById("sequenceResult");
  if (result) result.innerHTML = "";
}
