import { selectInput } from "../../core/ui.js";
import {
  savedResult,
  textNumberInput
} from "./shared.js";

const MODES = [
  "Basis Bilangan",
  "Angka Romawi"
];

const BASES = Array.from({ length: 35 }, (_, index) => {
  const base = index + 2;
  const names = {
    2: "Biner",
    8: "Oktal",
    10: "Desimal",
    16: "Heksadesimal"
  };
  return names[base] ? `Basis ${base} (${names[base]})` : `Basis ${base}`;
});

const state = {
  mode: MODES[0],
  inputs: {
    "Basis Bilangan": { value: "255", fromBase: "Basis 10 (Desimal)", toBase: "Basis 16 (Heksadesimal)" },
    "Angka Romawi": { decimal: "2026", roman: "MMXXVI" }
  },
  results: Object.fromEntries(MODES.map((mode) => [mode, { type: "", html: "" }]))
};

const MODE_COPY = {
  "Basis Bilangan": {
    intro: "Ubah bilangan bulat antarbasis 2 sampai 36, termasuk biner, oktal, desimal, dan heksadesimal.",
    button: "Konversi Basis Bilangan"
  },
  "Angka Romawi": {
    intro: "Ubah bilangan desimal 1 sampai 3.999 menjadi angka Romawi dan sebaliknya.",
    button: "Konversi Angka Romawi"
  }
};

function fieldsForMode() {
  const input = state.inputs[state.mode];
  if (state.mode === "Basis Bilangan") {
    return `<div class="field-grid">
      ${textNumberInput("baseValue", "Bilangan", input.value)}
      ${selectInput("baseFrom", "Dari Basis", BASES, input.fromBase)}
      ${selectInput("baseTo", "Ke Basis", BASES, input.toBase)}
    </div><p class="caption">Digit di atas 9 ditulis A sampai Z. Bilangan negatif memakai tanda minus di depan.</p>`;
  }
  return `<div class="field-grid">
      ${textNumberInput("romanDecimal", "Bilangan Desimal", input.decimal)}
      ${textNumberInput("romanText", "Angka Romawi", input.roman)}
    </div><p class="caption">Dua arah dihitung sekaligus. Angka Romawi baku hanya untuk 1 sampai 3.999.</p>`;
}

export function captureState() {
  const map = {
    "Basis Bilangan": [["value", "baseValue"], ["fromBase", "baseFrom"], ["toBase", "baseTo"]],
    "Angka Romawi": [["decimal", "romanDecimal"], ["roman", "romanText"]]
  }[state.mode];
  for (const [key, id] of map) {
    const element = document.getElementById(id);
    if (element) state.inputs[state.mode][key] = element.value;
  }
}

export function renderPanel() {
  const copy = MODE_COPY[state.mode];
  document.getElementById("valuePanel").innerHTML = `
    <h2>01 Hitung Nilai Konverter Bilangan</h2>
    <p>${copy.intro}</p>
    ${selectInput("numberConverterMode", "Pilih Konverter", MODES, state.mode)}
    ${fieldsForMode()}
    <button class="primary-button" type="button" data-action="calculate-number-converter">${copy.button}</button>
    <div id="numberConverterResult">${savedResult(state.results[state.mode])}</div>`;
}

function showResult(type, html) {
  state.results[state.mode] = { type, html };
  document.getElementById("numberConverterResult").innerHTML = savedResult(state.results[state.mode]);
}

function metric(label, value) {
  return `<div class="metric"><span class="metric-label">${label}</span><span class="metric-value">${value}</span></div>`;
}

function baseNumber(label) {
  return Number(label.match(/\d+/)[0]);
}

function parseBaseInteger(text, base) {
  const clean = String(text).trim().replace(/[\s_]/g, "").toUpperCase();
  if (!/^[+-]?[0-9A-Z]+$/.test(clean)) return null;
  const negative = clean.startsWith("-");
  const digits = clean.replace(/^[+-]/, "");
  let value = 0n;
  for (const digit of digits) {
    const digitValue = digit >= "0" && digit <= "9"
      ? digit.charCodeAt(0) - 48
      : digit.charCodeAt(0) - 55;
    if (digitValue >= base) return null;
    value = value * BigInt(base) + BigInt(digitValue);
  }
  return negative ? -value : value;
}

function formatBaseInteger(value, base) {
  return value.toString(base).toUpperCase();
}

function calculateBase() {
  const input = state.inputs[state.mode];
  const fromBase = baseNumber(input.fromBase);
  const toBase = baseNumber(input.toBase);
  const value = parseBaseInteger(input.value, fromBase);
  if (value === null) {
    showResult("error", `Bilangan itu tidak valid untuk basis ${fromBase} bro. Periksa digitnya.`);
    return;
  }
  const converted = formatBaseInteger(value, toBase);
  showResult("success", `
    <div class="metrics">
      ${metric(`Basis ${fromBase}`, formatBaseInteger(value, fromBase))}
      ${metric(`Basis ${toBase}`, converted)}
      ${metric("Biner (Basis 2)", formatBaseInteger(value, 2))}
      ${metric("Oktal (Basis 8)", formatBaseInteger(value, 8))}
      ${metric("Desimal (Basis 10)", formatBaseInteger(value, 10))}
      ${metric("Heksadesimal (Basis 16)", formatBaseInteger(value, 16))}
    </div>
    <details><summary>Lihat cara ngitungnya</summary>
      <p>Bilangan basis ${fromBase} diubah dulu menjadi nilai desimal ${formatBaseInteger(value, 10)}, lalu ditulis ulang dalam basis ${toBase} menjadi ${converted}.</p>
      <p>Hitungan memakai bilangan bulat eksak, jadi bilangan besar tidak dibulatkan.</p>
    </details>`);
}

const ROMAN_TABLE = [
  [1000, "M"], [900, "CM"], [500, "D"], [400, "CD"],
  [100, "C"], [90, "XC"], [50, "L"], [40, "XL"],
  [10, "X"], [9, "IX"], [5, "V"], [4, "IV"], [1, "I"]
];

function decimalToRoman(value) {
  let remaining = value;
  let roman = "";
  for (const [amount, symbol] of ROMAN_TABLE) {
    while (remaining >= amount) {
      roman += symbol;
      remaining -= amount;
    }
  }
  return roman;
}

function romanToDecimal(text) {
  const clean = String(text).trim().toUpperCase();
  if (!/^(M{0,3})(CM|CD|D?C{0,3})(XC|XL|L?X{0,3})(IX|IV|V?I{0,3})$/.test(clean) || clean === "") {
    return null;
  }
  let value = 0;
  let index = 0;
  for (const [amount, symbol] of ROMAN_TABLE) {
    while (clean.startsWith(symbol, index)) {
      value += amount;
      index += symbol.length;
    }
  }
  return value >= 1 && value <= 3999 && decimalToRoman(value) === clean ? value : null;
}

function calculateRoman() {
  const input = state.inputs[state.mode];
  const decimalText = String(input.decimal).trim().replace(/\./g, "");
  const decimal = /^\d+$/.test(decimalText) ? Number(decimalText) : Number.NaN;
  const romanValue = romanToDecimal(input.roman);
  if (!Number.isInteger(decimal) || decimal < 1 || decimal > 3999 || romanValue === null) {
    showResult("error", "Bilangan desimal harus 1 sampai 3.999 dan angka Romawinya harus bentuk baku bro.");
    return;
  }
  const roman = decimalToRoman(decimal);
  showResult("success", `
    <div class="metrics">
      ${metric(`${decimal} dalam Romawi`, roman)}
      ${metric(`${String(input.roman).trim().toUpperCase()} dalam Desimal`, romanValue)}
      ${metric("Batas Angka Romawi Baku", "1–3.999")}
      ${metric("Simbol Dasar", "I V X L C D M")}
    </div>
    <details><summary>Lihat cara ngitungnya</summary>
      <p>I = 1, V = 5, X = 10, L = 50, C = 100, D = 500, dan M = 1.000.</p>
      <p>Bentuk pengurangan baku: IV = 4, IX = 9, XL = 40, XC = 90, CD = 400, dan CM = 900.</p>
    </details>`);
}

function calculate() {
  captureState();
  if (state.mode === "Basis Bilangan") calculateBase();
  else calculateRoman();
}

export function onClick(event) {
  const action = event.target.closest("[data-action]");
  if (action?.dataset.action === "calculate-number-converter") calculate();
}

export function onChange(event) {
  if (event.target.id !== "numberConverterMode") return false;
  captureState();
  state.mode = event.target.value;
  renderPanel();
  return true;
}

export function onInput(event) {
  if (!event.target.closest("#valuePanel")) return;
  captureState();
  state.results[state.mode] = { type: "", html: "" };
  const result = document.getElementById("numberConverterResult");
  if (result) result.innerHTML = "";
}
