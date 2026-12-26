import { selectInput } from "../../core/ui.js";
import {
  formatIndonesianNumber,
  parseIndonesianNumber,
  savedResult,
  textNumberInput
} from "./shared.js";

const MODES = [
  "Linear Satu Variabel",
  "SPLDV Dua Variabel",
  "Kuadrat"
];

const state = {
  mode: MODES[0],
  inputs: {
    "Linear Satu Variabel": { a: "2", b: "3", c: "11" },
    "SPLDV Dua Variabel": { a1: "2", b1: "3", c1: "13", a2: "1", b2: "-1", c2: "-1" },
    "Kuadrat": { a: "1", b: "-5", c: "6" }
  },
  results: Object.fromEntries(MODES.map((mode) => [mode, { type: "", html: "" }]))
};

const MODE_COPY = {
  "Linear Satu Variabel": {
    intro: "Selesaikan persamaan ax + b = c dan cari nilai x.",
    button: "Selesaikan Persamaan Linear"
  },
  "SPLDV Dua Variabel": {
    intro: "Selesaikan dua persamaan linear untuk mencari nilai x dan y.",
    button: "Selesaikan SPLDV"
  },
  "Kuadrat": {
    intro: "Selesaikan ax² + bx + c = 0, termasuk diskriminan dan akar-akarnya.",
    button: "Selesaikan Persamaan Kuadrat"
  }
};

function fieldsForMode() {
  const input = state.inputs[state.mode];
  if (state.mode === "Linear Satu Variabel") {
    return `<p><strong>Bentuk: a x + b = c</strong></p><div class="field-grid">
      ${textNumberInput("linearA", "a (Koefisien x)", input.a)}
      ${textNumberInput("linearB", "b", input.b)}
      ${textNumberInput("linearC", "c", input.c)}
    </div>`;
  }
  if (state.mode === "SPLDV Dua Variabel") {
    return `<p><strong>Persamaan 1: a₁x + b₁y = c₁</strong></p><div class="field-grid">
      ${textNumberInput("spldvA1", "a₁", input.a1)}
      ${textNumberInput("spldvB1", "b₁", input.b1)}
      ${textNumberInput("spldvC1", "c₁", input.c1)}
    </div><p><strong>Persamaan 2: a₂x + b₂y = c₂</strong></p><div class="field-grid">
      ${textNumberInput("spldvA2", "a₂", input.a2)}
      ${textNumberInput("spldvB2", "b₂", input.b2)}
      ${textNumberInput("spldvC2", "c₂", input.c2)}
    </div>`;
  }
  return `<p><strong>Bentuk: a x² + b x + c = 0</strong></p><div class="field-grid">
      ${textNumberInput("quadraticA", "a (Koefisien x²)", input.a)}
      ${textNumberInput("quadraticB", "b (Koefisien x)", input.b)}
      ${textNumberInput("quadraticC", "c", input.c)}
    </div>`;
}

export function captureState() {
  const map = {
    "Linear Satu Variabel": [["a", "linearA"], ["b", "linearB"], ["c", "linearC"]],
    "SPLDV Dua Variabel": [["a1", "spldvA1"], ["b1", "spldvB1"], ["c1", "spldvC1"], ["a2", "spldvA2"], ["b2", "spldvB2"], ["c2", "spldvC2"]],
    "Kuadrat": [["a", "quadraticA"], ["b", "quadraticB"], ["c", "quadraticC"]]
  }[state.mode];
  for (const [key, id] of map) {
    const element = document.getElementById(id);
    if (element) state.inputs[state.mode][key] = element.value;
  }
}

export function renderPanel() {
  const copy = MODE_COPY[state.mode];
  document.getElementById("valuePanel").innerHTML = `
    <h2>𝑥 Hitung Nilai Persamaan</h2>
    <p>${copy.intro}</p>
    ${selectInput("equationMode", "Pilih Persamaan", MODES, state.mode)}
    ${fieldsForMode()}
    <button class="primary-button" type="button" data-action="calculate-equation">${copy.button}</button>
    <div id="equationResult">${savedResult(state.results[state.mode])}</div>`;
}

function showResult(type, html) {
  state.results[state.mode] = { type, html };
  document.getElementById("equationResult").innerHTML = savedResult(state.results[state.mode]);
}

function metric(label, value) {
  return `<div class="metric"><span class="metric-label">${label}</span><span class="metric-value">${value}</span></div>`;
}

function fmt(value) {
  return formatIndonesianNumber(value, 10);
}

function parseNumber(value) {
  const clean = String(value).trim();
  if (clean.includes("/")) {
    const parts = clean.split("/");
    if (parts.length !== 2) return Number.NaN;
    const numerator = parseIndonesianNumber(parts[0]);
    const denominator = parseIndonesianNumber(parts[1]);
    return denominator === 0 ? Number.NaN : numerator / denominator;
  }
  return parseIndonesianNumber(clean);
}

function signedTerm(value, variable) {
  if (value === 0) return "";
  const amount = Math.abs(value) === 1 && variable ? variable : `${fmt(Math.abs(value))}${variable}`;
  return value < 0 ? ` − ${amount}` : ` + ${amount}`;
}

function linearEquationText(a, b, c) {
  const left = `${a === 0 ? "" : `${Math.abs(a) === 1 ? (a < 0 ? "−x" : "x") : `${fmt(a)}x`}`}${signedTerm(b, "")}`.trim();
  return `${left || "0"} = ${fmt(c)}`;
}

function calculateLinear() {
  const input = state.inputs[state.mode];
  const a = parseNumber(input.a);
  const b = parseNumber(input.b);
  const c = parseNumber(input.c);
  if (![a, b, c].every(Number.isFinite)) {
    showResult("error", "Isi a, b, dan c yang valid bro.");
    return;
  }
  if (a === 0) {
    if (b === c) {
      showResult("success", `<div class="metrics">${metric("Persamaan", linearEquationText(a, b, c))}${metric("Penyelesaian", "Tak hingga")}</div><p>Persamaannya selalu benar untuk x berapa pun bro.</p>`);
    } else {
      showResult("warning", `<div class="metrics">${metric("Persamaan", linearEquationText(a, b, c))}${metric("Penyelesaian", "Tidak ada")}</div><p>Persamaannya tidak pernah benar bro.</p>`);
    }
    return;
  }
  const x = (c - b) / a;
  showResult("success", `
    <div class="metrics">
      ${metric("Persamaan", linearEquationText(a, b, c))}
      ${metric("Nilai x", fmt(x))}
      ${metric("Cek Balik", `${fmt(a)} × ${fmt(x)} + ${fmt(b)} = ${fmt(a * x + b)}`)}
      ${metric("Rumus", "x = (c − b) ÷ a")}
    </div>
    <details><summary>Lihat cara ngitungnya</summary>
      <p>${fmt(a)}x = ${fmt(c)} − (${fmt(b)}) = ${fmt(c - b)}, jadi x = ${fmt(c - b)} ÷ ${fmt(a)} = ${fmt(x)}.</p>
    </details>`);
}

function calculateSpldv() {
  const input = state.inputs[state.mode];
  const a1 = parseNumber(input.a1), b1 = parseNumber(input.b1), c1 = parseNumber(input.c1);
  const a2 = parseNumber(input.a2), b2 = parseNumber(input.b2), c2 = parseNumber(input.c2);
  if (![a1, b1, c1, a2, b2, c2].every(Number.isFinite)) {
    showResult("error", "Isi semua koefisien SPLDV yang valid bro.");
    return;
  }
  const determinant = a1 * b2 - a2 * b1;
  const equation1 = `${fmt(a1)}x${signedTerm(b1, "y")} = ${fmt(c1)}`;
  const equation2 = `${fmt(a2)}x${signedTerm(b2, "y")} = ${fmt(c2)}`;
  if (determinant === 0) {
    const consistent = a1 * c2 === a2 * c1 && b1 * c2 === b2 * c1;
    showResult(consistent ? "success" : "warning", `
      <div class="metrics">
        ${metric("Persamaan 1", equation1)}
        ${metric("Persamaan 2", equation2)}
        ${metric("Determinan", "0")}
        ${metric("Penyelesaian", consistent ? "Tak hingga" : "Tidak ada")}
      </div>
      <p>${consistent
        ? "Kedua persamaan menggambarkan garis yang sama, jadi penyelesaiannya tak hingga bro."
        : "Kedua garis sejajar dan tidak bertemu, jadi tidak ada penyelesaian bro."}</p>`);
    return;
  }
  const x = (c1 * b2 - c2 * b1) / determinant;
  const y = (a1 * c2 - a2 * c1) / determinant;
  showResult("success", `
    <div class="metrics">
      ${metric("Nilai x", fmt(x))}
      ${metric("Nilai y", fmt(y))}
      ${metric("Determinan", fmt(determinant))}
      ${metric("Cek Persamaan 1", `${fmt(a1 * x + b1 * y)} = ${fmt(c1)}`)}
      ${metric("Cek Persamaan 2", `${fmt(a2 * x + b2 * y)} = ${fmt(c2)}`)}
      ${metric("Penyelesaian", `(x, y) = (${fmt(x)}, ${fmt(y)})`)}
    </div>
    <details><summary>Lihat cara ngitungnya</summary>
      <p>Determinan D = a₁b₂ − a₂b₁ = ${fmt(a1)} × ${fmt(b2)} − ${fmt(a2)} × ${fmt(b1)} = ${fmt(determinant)}.</p>
      <p>x = (c₁b₂ − c₂b₁) ÷ D = ${fmt(x)} dan y = (a₁c₂ − a₂c₁) ÷ D = ${fmt(y)}.</p>
    </details>`);
}

function simplifySqrt(value) {
  let outside = 1;
  let inside = value;
  for (let factor = 2; factor * factor <= inside; factor += 1) {
    const square = factor * factor;
    while (inside % square === 0) {
      inside /= square;
      outside *= factor;
    }
  }
  return { outside, inside };
}

function gcd(a, b) {
  a = Math.abs(a); b = Math.abs(b);
  while (b) [a, b] = [b, a % b];
  return a || 1;
}

function exactQuadraticRoots(a, b, discriminant) {
  if (![a, b, discriminant].every(Number.isSafeInteger) || discriminant < 0) return null;
  const { outside, inside } = simplifySqrt(discriminant);
  const denominator = 2 * a;
  if (inside === 1) {
    const divisor = gcd(gcd(-b + outside, -b - outside), denominator);
    return null; // Nilai desimalnya sudah tepat; bentuk pecahan ditangani metrik akar.
  }
  const divisor = gcd(gcd(b, outside), denominator);
  const reducedB = -b / divisor;
  const reducedOutside = outside / divisor;
  const reducedDenominator = denominator / divisor;
  const radical = reducedOutside === 1 ? `√${fmt(inside)}` : `${fmt(reducedOutside)}√${fmt(inside)}`;
  const numerator = (sign) => reducedB === 0
    ? `${sign < 0 ? "−" : ""}${radical}`
    : `${fmt(reducedB)} ${sign < 0 ? "−" : "+"} ${radical}`;
  return reducedDenominator === 1
    ? [`${numerator(1)}`, `${numerator(-1)}`]
    : [`(${numerator(1)}) / ${fmt(reducedDenominator)}`, `(${numerator(-1)}) / ${fmt(reducedDenominator)}`];
}

function calculateQuadratic() {
  const input = state.inputs[state.mode];
  const a = parseNumber(input.a);
  const b = parseNumber(input.b);
  const c = parseNumber(input.c);
  if (![a, b, c].every(Number.isFinite)) {
    showResult("error", "Isi a, b, dan c yang valid bro.");
    return;
  }
  if (a === 0) {
    showResult("warning", "Kalau a = 0, persamaannya bukan kuadrat bro. Pakai mode Linear Satu Variabel.");
    return;
  }
  const discriminant = b * b - 4 * a * c;
  const equation = `${fmt(a)}x²${signedTerm(b, "x")}${signedTerm(c, "")} = 0`;
  if (discriminant < 0) {
    const real = -b / (2 * a);
    const imaginary = Math.sqrt(-discriminant) / Math.abs(2 * a);
    showResult("warning", `
      <div class="metrics">
        ${metric("Persamaan", equation)}
        ${metric("Diskriminan", fmt(discriminant))}
        ${metric("Akar Real", "Tidak ada")}
        ${metric("Akar Kompleks", `${fmt(real)} ± ${fmt(imaginary)}i`)}
      </div>
      <p>Diskriminannya negatif, jadi tidak ada akar bilangan real bro.</p>`);
    return;
  }
  const sqrtDiscriminant = Math.sqrt(discriminant);
  const x1 = (-b + sqrtDiscriminant) / (2 * a);
  const x2 = (-b - sqrtDiscriminant) / (2 * a);
  const exact = exactQuadraticRoots(a, b, discriminant);
  showResult("success", `
    <div class="metrics">
      ${metric("Persamaan", equation)}
      ${metric("Diskriminan", fmt(discriminant))}
      ${metric(discriminant === 0 ? "Akar Kembar x" : "Akar x₁", exact ? `${exact[0]} ≈ ${fmt(x1)}` : fmt(x1))}
      ${metric(discriminant === 0 ? "Akar Kedua" : "Akar x₂", discriminant === 0 ? "Sama dengan x₁" : exact ? `${exact[1]} ≈ ${fmt(x2)}` : fmt(x2))}
      ${metric("Jumlah Akar", fmt(-b / a))}
      ${metric("Hasil Kali Akar", fmt(c / a))}
    </div>
    <details><summary>Lihat cara ngitungnya</summary>
      <p>Diskriminan D = b² − 4ac = ${fmt(b)}² − 4 × ${fmt(a)} × ${fmt(c)} = ${fmt(discriminant)}.</p>
      <p>x = (−b ± √D) ÷ 2a = (${fmt(-b)} ± √${fmt(discriminant)}) ÷ ${fmt(2 * a)}.</p>
    </details>`);
}

function calculate() {
  captureState();
  if (state.mode === "Linear Satu Variabel") calculateLinear();
  else if (state.mode === "SPLDV Dua Variabel") calculateSpldv();
  else calculateQuadratic();
}

export function onClick(event) {
  const action = event.target.closest("[data-action]");
  if (action?.dataset.action === "calculate-equation") calculate();
}

export function onChange(event) {
  if (event.target.id !== "equationMode") return false;
  captureState();
  state.mode = event.target.value;
  renderPanel();
  return true;
}

export function onInput(event) {
  if (!event.target.closest("#valuePanel")) return;
  captureState();
  state.results[state.mode] = { type: "", html: "" };
  const result = document.getElementById("equationResult");
  if (result) result.innerHTML = "";
}
