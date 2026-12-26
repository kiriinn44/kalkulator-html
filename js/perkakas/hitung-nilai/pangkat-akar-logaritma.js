import { selectInput } from "../../core/ui.js";
import {
  formatIndonesianNumber,
  parseIndonesianNumber,
  savedResult,
  textNumberInput
} from "./shared.js";

const MODES = [
  "Pangkat",
  "Akar ke-n",
  "Sederhanakan Bentuk Akar",
  "Logaritma",
  "Notasi Ilmiah"
];

const state = {
  mode: MODES[0],
  inputs: {
    "Pangkat": { base: "2", exponent: "10" },
    "Akar ke-n": { radicand: "27", index: "3" },
    "Sederhanakan Bentuk Akar": { radicand: "72" },
    "Logaritma": { base: "2", argument: "32" },
    "Notasi Ilmiah": { value: "1234500", mantissa: "1,2345", exponent: "6" }
  },
  results: Object.fromEntries(MODES.map((mode) => [mode, { type: "", html: "" }]))
};

const MODE_COPY = {
  "Pangkat": {
    intro: "Hitung bilangan berpangkat, termasuk pangkat negatif dan pangkat pecahan.",
    button: "Hitung Pangkat"
  },
  "Akar ke-n": {
    intro: "Cari akar kuadrat, akar pangkat tiga, atau akar ke-n lainnya.",
    button: "Hitung Akar"
  },
  "Sederhanakan Bentuk Akar": {
    intro: "Sederhanakan akar kuadrat bilangan bulat menjadi bentuk a√b.",
    button: "Sederhanakan Akar"
  },
  "Logaritma": {
    intro: "Hitung logaritma dengan basis pilihan, log basis 10, dan logaritma natural.",
    button: "Hitung Logaritma"
  },
  "Notasi Ilmiah": {
    intro: "Ubah bilangan menjadi notasi ilmiah dan sebaliknya.",
    button: "Ubah Notasi Ilmiah"
  }
};

function fieldsForMode() {
  const input = state.inputs[state.mode];
  if (state.mode === "Pangkat") {
    return `<div class="field-grid">
      ${textNumberInput("powerBase", "Bilangan Pokok", input.base)}
      ${textNumberInput("powerExponent", "Pangkat", input.exponent)}
    </div><p class="caption">Pangkat pecahan bisa ditulis seperti 1/2 atau 2/3.</p>`;
  }
  if (state.mode === "Akar ke-n") {
    return `<div class="field-grid">
      ${textNumberInput("rootRadicand", "Bilangan di Dalam Akar", input.radicand)}
      ${textNumberInput("rootIndex", "Pangkat Akar (n)", input.index)}
    </div><p class="caption">Akar genap dari bilangan negatif tidak punya hasil bilangan real.</p>`;
  }
  if (state.mode === "Sederhanakan Bentuk Akar") {
    return `<div class="field-grid">
      ${textNumberInput("simplifyRadicand", "Bilangan di Dalam Akar (√...)", input.radicand)}
    </div><p class="caption">Isi bilangan bulat tidak negatif, misalnya 72 menjadi 6√2.</p>`;
  }
  if (state.mode === "Logaritma") {
    return `<div class="field-grid">
      ${textNumberInput("logBase", "Basis Logaritma", input.base)}
      ${textNumberInput("logArgument", "Bilangan yang Dilogaritmakan", input.argument)}
    </div><p class="caption">Basis harus positif dan tidak sama dengan 1. Bilangannya harus positif.</p>`;
  }
  return `<div class="field-grid">
      ${textNumberInput("scientificValue", "Bilangan Biasa", input.value)}
      ${textNumberInput("scientificMantissa", "Koefisien Notasi Ilmiah", input.mantissa)}
      ${textNumberInput("scientificExponent", "Pangkat 10", input.exponent)}
    </div><p class="caption">Dua arah dihitung sekaligus: bilangan biasa menjadi notasi ilmiah, dan koefisien × 10 pangkat menjadi bilangan biasa.</p>`;
}

export function captureState() {
  const map = {
    "Pangkat": [["base", "powerBase"], ["exponent", "powerExponent"]],
    "Akar ke-n": [["radicand", "rootRadicand"], ["index", "rootIndex"]],
    "Sederhanakan Bentuk Akar": [["radicand", "simplifyRadicand"]],
    "Logaritma": [["base", "logBase"], ["argument", "logArgument"]],
    "Notasi Ilmiah": [["value", "scientificValue"], ["mantissa", "scientificMantissa"], ["exponent", "scientificExponent"]]
  }[state.mode];
  for (const [key, id] of map) {
    const element = document.getElementById(id);
    if (element) state.inputs[state.mode][key] = element.value;
  }
}

export function renderPanel() {
  const copy = MODE_COPY[state.mode];
  document.getElementById("valuePanel").innerHTML = `
    <h2>√ Hitung Nilai Pangkat, Akar &amp; Logaritma</h2>
    <p>${copy.intro}</p>
    ${selectInput("powerLogMode", "Pilih Hitungan", MODES, state.mode)}
    ${fieldsForMode()}
    <button class="primary-button" type="button" data-action="calculate-power-log">${copy.button}</button>
    <div id="powerLogResult">${savedResult(state.results[state.mode])}</div>`;
}

function showResult(type, html) {
  state.results[state.mode] = { type, html };
  document.getElementById("powerLogResult").innerHTML = savedResult(state.results[state.mode]);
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

function scientificText(value) {
  if (value === 0) return "0 × 10⁰";
  const exponent = Math.floor(Math.log10(Math.abs(value)));
  const mantissa = value / 10 ** exponent;
  return `${fmt(mantissa)} × 10^${fmt(exponent)}`;
}

function calculatePower() {
  const input = state.inputs[state.mode];
  const base = parseNumber(input.base);
  const exponent = parseNumber(input.exponent);
  if (![base, exponent].every(Number.isFinite)) {
    showResult("error", "Isi bilangan pokok dan pangkat yang valid bro.");
    return;
  }
  if (base === 0 && exponent < 0) {
    showResult("warning", "Nol berpangkat negatif tidak terdefinisi karena sama dengan membagi dengan nol bro.");
    return;
  }
  if (base === 0 && exponent === 0) {
    showResult("warning", "0 pangkat 0 tidak terdefinisi dalam hitungan ini bro.");
    return;
  }
  if (base < 0 && !Number.isInteger(exponent)) {
    showResult("warning", "Bilangan pokok negatif dengan pangkat pecahan/desimal tidak selalu punya hasil bilangan real bro. Pakai mode Akar ke-n untuk akar ganjil.");
    return;
  }
  const result = base ** exponent;
  if (!Number.isFinite(result)) {
    showResult("error", "Hasil pangkatnya terlalu besar atau tidak terdefinisi bro.");
    return;
  }
  const reciprocal = result === 0 ? "—" : fmt(1 / result);
  showResult("success", `
    <div class="metrics">
      ${metric(`${fmt(base)}^${fmt(exponent)}`, fmt(result))}
      ${metric("Notasi Ilmiah", scientificText(result))}
      ${metric("Kebalikan Hasil", reciprocal)}
      ${metric("Pangkat Negatifnya", base === 0 ? "—" : fmt(base ** -exponent))}
    </div>
    <details><summary>Lihat cara ngitungnya</summary>
      <p>${Number.isInteger(exponent) && exponent > 0
        ? `${fmt(base)} dikali dirinya sendiri sebanyak ${fmt(exponent)} kali.`
        : exponent === 0
          ? "Bilangan bukan nol berpangkat 0 hasilnya 1."
          : exponent < 0
            ? `Pangkat negatif berarti kebalikan: ${fmt(base)}^${fmt(exponent)} = 1 ÷ ${fmt(base)}^${fmt(-exponent)}.`
            : `Pangkat pecahan berkaitan dengan akar: ${fmt(base)}^${fmt(exponent)} = ${fmt(result)}.`}</p>
    </details>`);
}

function calculateRoot() {
  const input = state.inputs[state.mode];
  const radicand = parseNumber(input.radicand);
  const index = parseNumber(input.index);
  if (![radicand, index].every(Number.isFinite) || index === 0) {
    showResult("error", "Isi bilangan dan pangkat akar yang valid, pangkat akarnya tidak boleh 0 bro.");
    return;
  }
  if (radicand < 0 && Number.isInteger(index) && index % 2 === 0) {
    showResult("warning", "Akar genap dari bilangan negatif tidak punya hasil bilangan real bro.");
    return;
  }
  if (radicand < 0 && !Number.isInteger(index)) {
    showResult("warning", "Akar bilangan negatif dengan pangkat akar bukan bilangan bulat tidak dihitung sebagai bilangan real di sini bro.");
    return;
  }
  const result = radicand < 0
    ? -((-radicand) ** (1 / index))
    : radicand ** (1 / index);
  if (!Number.isFinite(result)) {
    showResult("error", "Hasil akarnya terlalu besar atau tidak terdefinisi bro.");
    return;
  }
  showResult("success", `
    <div class="metrics">
      ${metric(`Akar ke-${fmt(index)} dari ${fmt(radicand)}`, fmt(result))}
      ${metric("Pangkat Pecahan", `${fmt(radicand)}^(1/${fmt(index)})`)}
      ${metric("Cek Balik", `${fmt(result)}^${fmt(index)} = ${fmt(result ** index)}`)}
      ${metric("Notasi Ilmiah", scientificText(result))}
    </div>
    <details><summary>Lihat cara ngitungnya</summary>
      <p>Akar ke-${fmt(index)} adalah kebalikan pangkat ${fmt(index)}: hasilnya ${fmt(result)}, karena ${fmt(result)}^${fmt(index)} = ${fmt(result ** index)}.</p>
    </details>`);
}

function calculateSimplifyRoot() {
  const input = state.inputs[state.mode];
  const radicand = parseNumber(input.radicand);
  if (!Number.isSafeInteger(radicand) || radicand < 0) {
    showResult("error", "Isi bilangan bulat tidak negatif yang aman dihitung bro.");
    return;
  }
  let outside = 1;
  let inside = radicand;
  for (let factor = 2; factor * factor <= inside; factor += 1) {
    const square = factor * factor;
    while (inside % square === 0) {
      inside /= square;
      outside *= factor;
    }
  }
  const decimal = Math.sqrt(radicand);
  const simplified = inside === 1
    ? fmt(outside)
    : outside === 1
      ? `√${fmt(inside)}`
      : `${fmt(outside)}√${fmt(inside)}`;
  showResult("success", `
    <div class="metrics">
      ${metric(`√${fmt(radicand)}`, simplified)}
      ${metric("Nilai Desimal", fmt(decimal))}
      ${metric("Faktor Kuadrat Keluar", fmt(outside * outside))}
      ${metric("Sisa di Dalam Akar", fmt(inside))}
    </div>
    <details><summary>Lihat cara ngitungnya</summary>
      <p>√${fmt(radicand)} = √(${fmt(outside * outside)} × ${fmt(inside)}) = ${fmt(outside)} × √${fmt(inside)} = ${simplified}.</p>
    </details>`);
}

function calculateLogarithm() {
  const input = state.inputs[state.mode];
  const base = parseNumber(input.base);
  const argument = parseNumber(input.argument);
  if (![base, argument].every(Number.isFinite) || base <= 0 || base === 1 || argument <= 0) {
    showResult("error", "Basis harus positif dan tidak sama dengan 1, bilangannya harus positif bro.");
    return;
  }
  const result = Math.log(argument) / Math.log(base);
  const log10 = Math.log10(argument);
  const ln = Math.log(argument);
  if (![result, log10, ln].every(Number.isFinite)) {
    showResult("error", "Hasil logaritmanya tidak terdefinisi bro.");
    return;
  }
  showResult("success", `
    <div class="metrics">
      ${metric(`log_${fmt(base)}(${fmt(argument)})`, fmt(result))}
      ${metric(`log10(${fmt(argument)})`, fmt(log10))}
      ${metric(`ln(${fmt(argument)})`, fmt(ln))}
      ${metric("Cek Balik", `${fmt(base)}^${fmt(result)} = ${fmt(base ** result)}`)}
    </div>
    <details><summary>Lihat cara ngitungnya</summary>
      <p>Logaritma mencari pangkatnya: karena ${fmt(base)}^${fmt(result)} = ${fmt(argument)}, maka log_${fmt(base)}(${fmt(argument)}) = ${fmt(result)}.</p>
      <p>Perubahan basis: log_${fmt(base)}(${fmt(argument)}) = ln(${fmt(argument)}) ÷ ln(${fmt(base)}).</p>
    </details>`);
}

function calculateScientific() {
  const input = state.inputs[state.mode];
  const value = parseNumber(input.value);
  const mantissa = parseNumber(input.mantissa);
  const exponent = parseNumber(input.exponent);
  if (![value, mantissa, exponent].every(Number.isFinite) || !Number.isInteger(exponent)) {
    showResult("error", "Isi bilangan dan koefisien yang valid, pangkat 10 harus bilangan bulat bro.");
    return;
  }
  const expanded = mantissa * 10 ** exponent;
  if (!Number.isFinite(expanded)) {
    showResult("error", "Hasil notasi ilmiahnya terlalu besar bro.");
    return;
  }
  const normalizedExponent = value === 0 ? 0 : Math.floor(Math.log10(Math.abs(value)));
  const normalizedMantissa = value === 0 ? 0 : value / 10 ** normalizedExponent;
  showResult("success", `
    <div class="metrics">
      ${metric(`${fmt(value)} dalam Notasi Ilmiah`, scientificText(value))}
      ${metric("Koefisien", fmt(normalizedMantissa))}
      ${metric("Pangkat 10", fmt(normalizedExponent))}
      ${metric(`${fmt(mantissa)} × 10^${fmt(exponent)}`, fmt(expanded))}
    </div>
    <details><summary>Lihat cara ngitungnya</summary>
      <p>Notasi ilmiah ditulis koefisien × 10 pangkat. Koefisien baku berada dari 1 sampai kurang dari 10, kecuali bilangan nol.</p>
      <p>${fmt(mantissa)} × 10^${fmt(exponent)} = ${fmt(expanded)}.</p>
    </details>`);
}

function calculate() {
  captureState();
  if (state.mode === "Pangkat") calculatePower();
  else if (state.mode === "Akar ke-n") calculateRoot();
  else if (state.mode === "Sederhanakan Bentuk Akar") calculateSimplifyRoot();
  else if (state.mode === "Logaritma") calculateLogarithm();
  else calculateScientific();
}

export function onClick(event) {
  const action = event.target.closest("[data-action]");
  if (action?.dataset.action === "calculate-power-log") calculate();
}

export function onChange(event) {
  if (event.target.id !== "powerLogMode") return false;
  captureState();
  state.mode = event.target.value;
  renderPanel();
  return true;
}

export function onInput(event) {
  if (!event.target.closest("#valuePanel")) return;
  captureState();
  state.results[state.mode] = { type: "", html: "" };
  const result = document.getElementById("powerLogResult");
  if (result) result.innerHTML = "";
}
