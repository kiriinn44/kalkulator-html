import { selectInput } from "../../core/ui.js";
import {
  formatIndonesianNumber,
  parseIndonesianNumber,
  savedResult,
  textNumberInput
} from "./shared.js";

const MODES = [
  "Nilai Sin, Cos & Tan",
  "Cari Sisi Segitiga Siku-siku",
  "Cari Sudut dari Dua Sisi"
];

const ANGLE_UNITS = ["Derajat (°)", "Radian (rad)"];
const KNOWN_SIDES = ["Sisi Miring", "Sisi Depan Sudut", "Sisi Samping Sudut"];

const state = {
  mode: MODES[0],
  inputs: {
    "Nilai Sin, Cos & Tan": { angle: "30", unit: ANGLE_UNITS[0] },
    "Cari Sisi Segitiga Siku-siku": { angle: "30", knownSide: KNOWN_SIDES[0], length: "10" },
    "Cari Sudut dari Dua Sisi": { opposite: "3", adjacent: "4", hypotenuse: "" }
  },
  results: Object.fromEntries(MODES.map((mode) => [mode, { type: "", html: "" }]))
};

const MODE_COPY = {
  "Nilai Sin, Cos & Tan": {
    intro: "Hitung sin, cos, tan, dan kebalikannya dari satu sudut.",
    button: "Hitung Sin, Cos & Tan"
  },
  "Cari Sisi Segitiga Siku-siku": {
    intro: "Dari satu sudut lancip dan satu sisi, cari semua sisi segitiga siku-siku.",
    button: "Cari Semua Sisi"
  },
  "Cari Sudut dari Dua Sisi": {
    intro: "Isi dua sisi untuk mencari sudut lancip dan sisi ketiga. Sisi yang tidak diketahui boleh dikosongkan.",
    button: "Cari Sudut Segitiga"
  }
};

function fieldsForMode() {
  const input = state.inputs[state.mode];
  if (state.mode === "Nilai Sin, Cos & Tan") {
    return `<div class="field-grid">
      ${textNumberInput("trigAngle", "Sudut", input.angle)}
      ${selectInput("trigAngleUnit", "Satuan Sudut", ANGLE_UNITS, input.unit)}
    </div>`;
  }
  if (state.mode === "Cari Sisi Segitiga Siku-siku") {
    return `<div class="field-grid">
      ${textNumberInput("triangleAngle", "Sudut Lancip (°)", input.angle)}
      ${selectInput("triangleKnownSide", "Sisi yang Diketahui", KNOWN_SIDES, input.knownSide)}
      ${textNumberInput("triangleKnownLength", "Panjang Sisi Diketahui", input.length)}
    </div><p class="caption">Sisi depan dan samping dilihat dari sudut lancip yang diisi.</p>`;
  }
  return `<div class="field-grid">
      ${textNumberInput("angleOpposite", "Sisi Depan Sudut", input.opposite)}
      ${textNumberInput("angleAdjacent", "Sisi Samping Sudut", input.adjacent)}
      ${textNumberInput("angleHypotenuse", "Sisi Miring", input.hypotenuse)}
    </div><p class="caption">Isi tepat dua sisi. Kosongkan sisi yang ingin dicari.</p>`;
}

export function captureState() {
  const map = {
    "Nilai Sin, Cos & Tan": [["angle", "trigAngle"], ["unit", "trigAngleUnit"]],
    "Cari Sisi Segitiga Siku-siku": [["angle", "triangleAngle"], ["knownSide", "triangleKnownSide"], ["length", "triangleKnownLength"]],
    "Cari Sudut dari Dua Sisi": [["opposite", "angleOpposite"], ["adjacent", "angleAdjacent"], ["hypotenuse", "angleHypotenuse"]]
  }[state.mode];
  for (const [key, id] of map) {
    const element = document.getElementById(id);
    if (element) state.inputs[state.mode][key] = element.value;
  }
}

export function renderPanel() {
  const copy = MODE_COPY[state.mode];
  document.getElementById("valuePanel").innerHTML = `
    <h2>△ Hitung Nilai Trigonometri</h2>
    <p>${copy.intro}</p>
    ${selectInput("trigMode", "Pilih Hitungan", MODES, state.mode)}
    ${fieldsForMode()}
    <button class="primary-button" type="button" data-action="calculate-trig">${copy.button}</button>
    <div id="trigResult">${savedResult(state.results[state.mode])}</div>`;
}

function showResult(type, html) {
  state.results[state.mode] = { type, html };
  document.getElementById("trigResult").innerHTML = savedResult(state.results[state.mode]);
}

function metric(label, value) {
  return `<div class="metric"><span class="metric-label">${label}</span><span class="metric-value">${value}</span></div>`;
}

function fmt(value) {
  return formatIndonesianNumber(value, 10);
}

function parseNumber(value) {
  const clean = String(value).trim();
  if (clean === "") return null;
  if (clean.includes("/")) {
    const parts = clean.split("/");
    if (parts.length !== 2) return Number.NaN;
    const numerator = parseIndonesianNumber(parts[0]);
    const denominator = parseIndonesianNumber(parts[1]);
    return denominator === 0 ? Number.NaN : numerator / denominator;
  }
  return parseIndonesianNumber(clean);
}

function cleanNearZero(value) {
  return Math.abs(value) < 1e-12 ? 0 : value;
}

function reciprocal(value) {
  return Math.abs(value) < 1e-12 ? "Tidak terdefinisi" : fmt(1 / value);
}

function calculateTrigValues() {
  const input = state.inputs[state.mode];
  const angle = parseNumber(input.angle);
  if (!Number.isFinite(angle)) {
    showResult("error", "Isi sudut yang valid bro.");
    return;
  }
  const radians = input.unit === ANGLE_UNITS[0] ? angle * Math.PI / 180 : angle;
  const degrees = input.unit === ANGLE_UNITS[0] ? angle : angle * 180 / Math.PI;
  const sin = cleanNearZero(Math.sin(radians));
  const cos = cleanNearZero(Math.cos(radians));
  const tan = Math.abs(cos) < 1e-12 ? null : cleanNearZero(Math.tan(radians));
  showResult("success", `
    <div class="metrics">
      ${metric(`sin(${fmt(degrees)}°)`, fmt(sin))}
      ${metric(`cos(${fmt(degrees)}°)`, fmt(cos))}
      ${metric(`tan(${fmt(degrees)}°)`, tan === null ? "Tidak terdefinisi" : fmt(tan))}
      ${metric("Sudut dalam Radian", `${fmt(radians)} rad`)}
      ${metric("cosec / csc", reciprocal(sin))}
      ${metric("sec", reciprocal(cos))}
      ${metric("cotan / cot", tan === null ? "0" : reciprocal(tan))}
      ${metric("sin² + cos²", fmt(sin * sin + cos * cos))}
    </div>
    <details><summary>Lihat cara ngitungnya</summary>
      <p>Pada segitiga siku-siku: sin = depan ÷ miring, cos = samping ÷ miring, dan tan = depan ÷ samping.</p>
      <p>Sudut istimewa: sin 30° = 0,5; cos 60° = 0,5; tan 45° = 1.</p>
    </details>`);
}

function calculateTriangleSides() {
  const input = state.inputs[state.mode];
  const angle = parseNumber(input.angle);
  const length = parseNumber(input.length);
  if (!Number.isFinite(angle) || angle <= 0 || angle >= 90 || !Number.isFinite(length) || length <= 0) {
    showResult("error", "Sudut lancip harus lebih dari 0° dan kurang dari 90°, panjang sisi harus lebih dari 0 bro.");
    return;
  }
  const radians = angle * Math.PI / 180;
  const sin = Math.sin(radians);
  const cos = Math.cos(radians);
  const tan = Math.tan(radians);
  let opposite, adjacent, hypotenuse;
  if (input.knownSide === "Sisi Miring") {
    hypotenuse = length;
    opposite = hypotenuse * sin;
    adjacent = hypotenuse * cos;
  } else if (input.knownSide === "Sisi Depan Sudut") {
    opposite = length;
    hypotenuse = opposite / sin;
    adjacent = opposite / tan;
  } else {
    adjacent = length;
    hypotenuse = adjacent / cos;
    opposite = adjacent * tan;
  }
  const otherAngle = 90 - angle;
  const area = opposite * adjacent / 2;
  showResult("success", `
    <div class="metrics">
      ${metric("Sisi Depan Sudut", fmt(opposite))}
      ${metric("Sisi Samping Sudut", fmt(adjacent))}
      ${metric("Sisi Miring", fmt(hypotenuse))}
      ${metric("Sudut Lancip Lainnya", `${fmt(otherAngle)}°`)}
      ${metric("Keliling", fmt(opposite + adjacent + hypotenuse))}
      ${metric("Luas", fmt(area))}
    </div>
    <details><summary>Lihat cara ngitungnya</summary>
      <p>sin(${fmt(angle)}°) = depan ÷ miring, cos(${fmt(angle)}°) = samping ÷ miring, dan tan(${fmt(angle)}°) = depan ÷ samping.</p>
      <p>Cek Pythagoras: ${fmt(opposite)}² + ${fmt(adjacent)}² = ${fmt(opposite ** 2 + adjacent ** 2)} dan ${fmt(hypotenuse)}² = ${fmt(hypotenuse ** 2)}.</p>
    </details>`);
}

function calculateAngleFromSides() {
  const input = state.inputs[state.mode];
  let opposite = parseNumber(input.opposite);
  let adjacent = parseNumber(input.adjacent);
  let hypotenuse = parseNumber(input.hypotenuse);
  const values = [opposite, adjacent, hypotenuse];
  const filled = values.filter((value) => value !== null);
  if (filled.length !== 2 || filled.some((value) => !Number.isFinite(value) || value <= 0)) {
    showResult("error", "Isi tepat dua sisi yang lebih dari 0, kosongkan satu sisi yang dicari bro.");
    return;
  }
  if (hypotenuse !== null && ((opposite !== null && opposite >= hypotenuse) || (adjacent !== null && adjacent >= hypotenuse))) {
    showResult("warning", "Sisi miring harus paling panjang bro.");
    return;
  }
  if (hypotenuse === null) hypotenuse = Math.hypot(opposite, adjacent);
  else if (opposite === null) opposite = Math.sqrt(hypotenuse ** 2 - adjacent ** 2);
  else adjacent = Math.sqrt(hypotenuse ** 2 - opposite ** 2);

  const angle = Math.atan2(opposite, adjacent) * 180 / Math.PI;
  const otherAngle = 90 - angle;
  showResult("success", `
    <div class="metrics">
      ${metric("Sudut yang Dicari", `${fmt(angle)}°`)}
      ${metric("Sudut Lancip Lainnya", `${fmt(otherAngle)}°`)}
      ${metric("Sisi Depan", fmt(opposite))}
      ${metric("Sisi Samping", fmt(adjacent))}
      ${metric("Sisi Miring", fmt(hypotenuse))}
      ${metric("sin Sudut", fmt(opposite / hypotenuse))}
      ${metric("cos Sudut", fmt(adjacent / hypotenuse))}
      ${metric("tan Sudut", fmt(opposite / adjacent))}
    </div>
    <details><summary>Lihat cara ngitungnya</summary>
      <p>Sudut dicari dari tan⁻¹(depan ÷ samping) = tan⁻¹(${fmt(opposite)} ÷ ${fmt(adjacent)}) = ${fmt(angle)}°.</p>
      <p>Sisi ketiga dicari dengan Pythagoras.</p>
    </details>`);
}

function calculate() {
  captureState();
  if (state.mode === "Nilai Sin, Cos & Tan") calculateTrigValues();
  else if (state.mode === "Cari Sisi Segitiga Siku-siku") calculateTriangleSides();
  else calculateAngleFromSides();
}

export function onClick(event) {
  const action = event.target.closest("[data-action]");
  if (action?.dataset.action === "calculate-trig") calculate();
}

export function onChange(event) {
  if (event.target.id !== "trigMode") return false;
  captureState();
  state.mode = event.target.value;
  renderPanel();
  return true;
}

export function onInput(event) {
  if (!event.target.closest("#valuePanel")) return;
  captureState();
  state.results[state.mode] = { type: "", html: "" };
  const result = document.getElementById("trigResult");
  if (result) result.innerHTML = "";
}
