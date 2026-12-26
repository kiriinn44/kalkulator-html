import { selectInput } from "../../core/ui.js";
import {
  formatIndonesianNumber,
  parseIndonesianNumber,
  savedResult,
  textNumberInput
} from "./shared.js";

const MODES = [
  "Skala Peta / Denah",
  "Bagi Menurut Rasio",
  "Campuran Harga / Kadar",
  "Campuran Target Kadar"
];

const state = {
  mode: MODES[0],
  inputs: {
    "Skala Peta / Denah": { scale: "50000", mapCm: "4", actualKm: "2" },
    "Bagi Menurut Rasio": { total: "1000000", ratios: "2 : 3 : 5" },
    "Campuran Harga / Kadar": { amount1: "2", value1: "10000", amount2: "3", value2: "15000" },
    "Campuran Target Kadar": { total: "10", low: "10", high: "30", target: "18" }
  },
  results: Object.fromEntries(MODES.map((mode) => [mode, { type: "", html: "" }]))
};

const MODE_COPY = {
  "Skala Peta / Denah": {
    intro: "Ubah jarak di peta atau denah menjadi jarak sebenarnya, dan sebaliknya.",
    button: "Hitung Skala"
  },
  "Bagi Menurut Rasio": {
    intro: "Bagi satu jumlah ke beberapa bagian menurut perbandingan, misalnya uang atau bahan.",
    button: "Bagi Menurut Rasio"
  },
  "Campuran Harga / Kadar": {
    intro: "Hitung harga atau kadar rata-rata tertimbang dari dua bahan yang dicampur.",
    button: "Hitung Campuran"
  },
  "Campuran Target Kadar": {
    intro: "Cari banyak bahan kadar rendah dan kadar tinggi untuk mencapai kadar target.",
    button: "Cari Takaran Campuran"
  }
};

function fieldsForMode() {
  const input = state.inputs[state.mode];
  if (state.mode === "Skala Peta / Denah") {
    return `<div class="field-grid">
      ${textNumberInput("scaleDenominator", "Skala 1 : ...", input.scale)}
      ${textNumberInput("scaleMapCm", "Jarak di Peta / Denah (cm)", input.mapCm)}
      ${textNumberInput("scaleActualKm", "Jarak Sebenarnya (km)", input.actualKm)}
    </div><p class="caption">Isi penyebut skala saja. Misalnya skala 1:50.000 ditulis 50000.</p>`;
  }
  if (state.mode === "Bagi Menurut Rasio") {
    return `<div class="field-grid">
      ${textNumberInput("ratioTotal", "Jumlah yang Dibagi", input.total)}
      ${textNumberInput("ratioParts", "Perbandingan", input.ratios)}
    </div><p class="caption">Tulis 2 sampai 10 bagian, misalnya 2 : 3 : 5. Jumlah boleh rupiah, kg, liter, atau satuan lain.</p>`;
  }
  if (state.mode === "Campuran Harga / Kadar") {
    return `<div class="field-grid">
      ${textNumberInput("mixAmount1", "Banyak Bahan 1", input.amount1)}
      ${textNumberInput("mixValue1", "Harga / Kadar Bahan 1", input.value1)}
      ${textNumberInput("mixAmount2", "Banyak Bahan 2", input.amount2)}
      ${textNumberInput("mixValue2", "Harga / Kadar Bahan 2", input.value2)}
    </div><p class="caption">Banyak bahan harus satu satuan. Harga/kadar adalah nilai per satuan bahan.</p>`;
  }
  return `<div class="field-grid">
      ${textNumberInput("targetMixTotal", "Total Campuran", input.total)}
      ${textNumberInput("targetMixLow", "Kadar Rendah (%)", input.low)}
      ${textNumberInput("targetMixHigh", "Kadar Tinggi (%)", input.high)}
      ${textNumberInput("targetMixTarget", "Kadar Target (%)", input.target)}
    </div><p class="caption">Kadar target harus berada di antara kadar rendah dan kadar tinggi.</p>`;
}

export function captureState() {
  const map = {
    "Skala Peta / Denah": [["scale", "scaleDenominator"], ["mapCm", "scaleMapCm"], ["actualKm", "scaleActualKm"]],
    "Bagi Menurut Rasio": [["total", "ratioTotal"], ["ratios", "ratioParts"]],
    "Campuran Harga / Kadar": [["amount1", "mixAmount1"], ["value1", "mixValue1"], ["amount2", "mixAmount2"], ["value2", "mixValue2"]],
    "Campuran Target Kadar": [["total", "targetMixTotal"], ["low", "targetMixLow"], ["high", "targetMixHigh"], ["target", "targetMixTarget"]]
  }[state.mode];
  for (const [key, id] of map) {
    const element = document.getElementById(id);
    if (element) state.inputs[state.mode][key] = element.value;
  }
}

export function renderPanel() {
  const copy = MODE_COPY[state.mode];
  document.getElementById("valuePanel").innerHTML = `
    <h2>🗺️ Hitung Nilai Skala &amp; Campuran</h2>
    <p>${copy.intro}</p>
    ${selectInput("scaleMixMode", "Pilih Hitungan", MODES, state.mode)}
    ${fieldsForMode()}
    <button class="primary-button" type="button" data-action="calculate-scale-mix">${copy.button}</button>
    <div id="scaleMixResult">${savedResult(state.results[state.mode])}</div>`;
}

function showResult(type, html) {
  state.results[state.mode] = { type, html };
  document.getElementById("scaleMixResult").innerHTML = savedResult(state.results[state.mode]);
}

function metric(label, value) {
  return `<div class="metric"><span class="metric-label">${label}</span><span class="metric-value">${value}</span></div>`;
}

function fmt(value) {
  return formatIndonesianNumber(value, 8);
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

function calculateScale() {
  const input = state.inputs[state.mode];
  const scale = parseNumber(input.scale);
  const mapCm = parseNumber(input.mapCm);
  const actualKm = parseNumber(input.actualKm);
  if (![scale, mapCm, actualKm].every(Number.isFinite) || scale <= 0 || mapCm < 0 || actualKm < 0) {
    showResult("error", "Skala harus lebih dari 0, dan jarak tidak boleh negatif bro.");
    return;
  }
  const actualFromMapKm = mapCm * scale / 100000;
  const actualFromMapM = actualFromMapKm * 1000;
  const mapFromActualCm = actualKm * 100000 / scale;
  if (![actualFromMapKm, mapFromActualCm].every(Number.isFinite)) {
    showResult("error", "Hasilnya terlalu besar untuk ditampilkan dengan aman bro.");
    return;
  }
  showResult("success", `
    <div class="metrics">
      ${metric("Skala", `1 : ${fmt(scale)}`)}
      ${metric("1 cm di Peta", `${fmt(scale / 100)} m`)}
      ${metric(`${fmt(mapCm)} cm Sebenarnya`, `${fmt(actualFromMapKm)} km`)}
      ${metric(`${fmt(actualKm)} km di Peta`, `${fmt(mapFromActualCm)} cm`)}
    </div>
    <details><summary>Lihat cara ngitungnya</summary>
      <p>Jarak sebenarnya = jarak peta × penyebut skala = ${fmt(mapCm)} cm × ${fmt(scale)} = ${fmt(actualFromMapM)} m = ${fmt(actualFromMapKm)} km.</p>
      <p>Jarak peta = jarak sebenarnya ÷ penyebut skala = ${fmt(actualKm)} km ÷ ${fmt(scale)} = ${fmt(mapFromActualCm)} cm.</p>
    </details>`);
}

function calculateRatioSplit() {
  const input = state.inputs[state.mode];
  const total = parseNumber(input.total);
  const parts = String(input.ratios).split(/[:;]/).map((part) => parseNumber(part));
  if (!Number.isFinite(total) || total < 0 || parts.length < 2 || parts.length > 10 || parts.some((part) => !Number.isFinite(part) || part <= 0)) {
    showResult("error", "Jumlah tidak boleh negatif dan perbandingan harus 2 sampai 10 angka lebih dari 0 bro.");
    return;
  }
  const ratioSum = parts.reduce((sum, part) => sum + part, 0);
  const shares = parts.map((part) => total * part / ratioSum);
  const rows = shares.map((share, index) => `
    <div class="conversion-row"><span>Bagian ${index + 1}</span><span>${fmt(parts[index])}</span><span>${fmt(share)}</span></div>`).join("");
  showResult("success", `
    <div class="metrics">
      ${metric("Jumlah yang Dibagi", fmt(total))}
      ${metric("Jumlah Perbandingan", fmt(ratioSum))}
      ${metric("Nilai 1 Bagian", fmt(total / ratioSum))}
      ${metric("Banyak Bagian", fmt(parts.length))}
    </div>
    <div class="conversion-table" aria-label="Hasil pembagian rasio">
      <div class="conversion-row conversion-head"><span>Bagian</span><span>Rasio</span><span>Hasil</span></div>
      ${rows}
    </div>
    <details><summary>Lihat cara ngitungnya</summary>
      <p>Nilai 1 bagian = ${fmt(total)} ÷ ${fmt(ratioSum)} = ${fmt(total / ratioSum)}. Tiap hasil adalah rasio bagian itu × nilai 1 bagian.</p>
    </details>`);
}

function calculateMixtureAverage() {
  const input = state.inputs[state.mode];
  const amount1 = parseNumber(input.amount1);
  const value1 = parseNumber(input.value1);
  const amount2 = parseNumber(input.amount2);
  const value2 = parseNumber(input.value2);
  if (![amount1, value1, amount2, value2].every(Number.isFinite) || amount1 < 0 || amount2 < 0 || amount1 + amount2 <= 0 || value1 < 0 || value2 < 0) {
    showResult("error", "Banyak bahan dan harga/kadar tidak boleh negatif, dan total bahan harus lebih dari 0 bro.");
    return;
  }
  const totalAmount = amount1 + amount2;
  const totalValue = amount1 * value1 + amount2 * value2;
  const average = totalValue / totalAmount;
  if (![totalValue, average].every(Number.isFinite)) {
    showResult("error", "Hasilnya terlalu besar untuk ditampilkan dengan aman bro.");
    return;
  }
  showResult("success", `
    <div class="metrics">
      ${metric("Harga / Kadar Campuran", fmt(average))}
      ${metric("Total Bahan", fmt(totalAmount))}
      ${metric("Total Nilai", fmt(totalValue))}
      ${metric("Perbandingan Bahan", `${fmt(amount1)} : ${fmt(amount2)}`)}
    </div>
    <details><summary>Lihat cara ngitungnya</summary>
      <p>Rata-rata tertimbang = (${fmt(amount1)} × ${fmt(value1)} + ${fmt(amount2)} × ${fmt(value2)}) ÷ (${fmt(amount1)} + ${fmt(amount2)}) = ${fmt(average)}.</p>
      <p>Bahan yang lebih banyak memberi pengaruh lebih besar ke hasil campuran.</p>
    </details>`);
}

function calculateTargetMixture() {
  const input = state.inputs[state.mode];
  const total = parseNumber(input.total);
  const low = parseNumber(input.low);
  const high = parseNumber(input.high);
  const target = parseNumber(input.target);
  if (![total, low, high, target].every(Number.isFinite) || total <= 0 || low < 0 || high < 0 || target < 0) {
    showResult("error", "Total campuran harus lebih dari 0 dan kadar tidak boleh negatif bro.");
    return;
  }
  if (low === high) {
    if (target !== low) {
      showResult("warning", "Kadar rendah dan tinggi sama, jadi target yang berbeda tidak bisa dicapai bro.");
      return;
    }
    showResult("success", `<div class="metrics">${metric("Total Campuran", fmt(total))}${metric("Kadar Campuran", `${fmt(target)}%`)}</div><p>Kedua bahan kadarnya sama, jadi takaran berapa pun hasilnya tetap ${fmt(target)}%.</p>`);
    return;
  }
  const minimum = Math.min(low, high);
  const maximum = Math.max(low, high);
  if (target < minimum || target > maximum) {
    showResult("warning", `Kadar target harus berada di antara ${fmt(minimum)}% dan ${fmt(maximum)}% bro.`);
    return;
  }
  const highAmount = total * (target - low) / (high - low);
  const lowAmount = total - highAmount;
  showResult("success", `
    <div class="metrics">
      ${metric(`Bahan Kadar ${fmt(low)}%`, fmt(lowAmount))}
      ${metric(`Bahan Kadar ${fmt(high)}%`, fmt(highAmount))}
      ${metric("Total Campuran", fmt(total))}
      ${metric("Kadar Target", `${fmt(target)}%`)}
    </div>
    <details><summary>Lihat cara ngitungnya</summary>
      <p>Bahan kadar tinggi = total × (target − kadar rendah) ÷ (kadar tinggi − kadar rendah) = ${fmt(total)} × (${fmt(target)} − ${fmt(low)}) ÷ (${fmt(high)} − ${fmt(low)}) = ${fmt(highAmount)}.</p>
      <p>Bahan kadar rendah = ${fmt(total)} − ${fmt(highAmount)} = ${fmt(lowAmount)}.</p>
    </details>`);
}

function calculate() {
  captureState();
  if (state.mode === "Skala Peta / Denah") calculateScale();
  else if (state.mode === "Bagi Menurut Rasio") calculateRatioSplit();
  else if (state.mode === "Campuran Harga / Kadar") calculateMixtureAverage();
  else calculateTargetMixture();
}

export function onClick(event) {
  const action = event.target.closest("[data-action]");
  if (action?.dataset.action === "calculate-scale-mix") calculate();
}

export function onChange(event) {
  if (event.target.id !== "scaleMixMode") return false;
  captureState();
  state.mode = event.target.value;
  renderPanel();
  return true;
}

export function onInput(event) {
  if (!event.target.closest("#valuePanel")) return;
  captureState();
  state.results[state.mode] = { type: "", html: "" };
  const result = document.getElementById("scaleMixResult");
  if (result) result.innerHTML = "";
}
