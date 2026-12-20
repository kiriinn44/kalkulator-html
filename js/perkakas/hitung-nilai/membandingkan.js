import { selectInput } from "../../core/ui.js";
import { formatConverterNumber } from "../../core/format.js";
import { savedResult } from "./shared.js";

// Membandingkan adalah satu topik dengan dua mode yang berlawanan:
// senilai (kali silang) dan berbalik nilai (hasil kali tetap).
// Empat kotak dibuat seperti pasangan nilai agar x bisa ditaruh di
// posisi mana pun, misalnya 15.000 = 2 dan x = 8.
const COMPARE_MODES = {
  "Perbandingan Senilai": {
    description: "Kalau satu nilai naik, nilai pasangannya ikut naik sebanding. Contoh: Rp15.000 = 2 kg, maka x rupiah = 8 kg.",
    relation: "Kali silang: kiri atas × kanan bawah = kanan atas × kiri bawah",
    defaults: ["15000", "2", "x", "8"]
  },
  "Perbandingan Berbalik Nilai": {
    description: "Kalau satu nilai naik, nilai pasangannya turun karena hasil kalinya tetap. Contoh: 6 pekerja = 10 hari, maka 15 pekerja = x hari.",
    relation: "Hasil kali tiap baris tetap: kiri atas × kanan atas = kiri bawah × kanan bawah",
    defaults: ["6", "10", "15", "x"]
  }
};

const COMPARE_IDS = ["compareTopLeft", "compareTopRight", "compareBottomLeft", "compareBottomRight"];
const COMPARE_LABELS = ["Kiri atas", "Kanan atas", "Kiri bawah", "Kanan bawah"];

let activeCompareMode = Object.keys(COMPARE_MODES)[0];

const compareState = Object.fromEntries(
  Object.entries(COMPARE_MODES).map(([mode, config]) => [
    mode,
    {
      values: [...config.defaults],
      result: { type: "", html: "" }
    }
  ])
);

function escapeAttribute(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function compareInput(index, value) {
  const id = COMPARE_IDS[index];
  return `
    <div class="field compare-field">
      <label for="${id}">${COMPARE_LABELS[index]}</label>
      <input id="${id}" name="${id}" type="text" inputmode="decimal" autocomplete="off" value="${escapeAttribute(value)}">
    </div>`;
}

export function captureState() {
  const inputs = COMPARE_IDS.map((id) => document.getElementById(id));
  if (inputs.some((input) => !input)) return;
  compareState[activeCompareMode].values = inputs.map((input) => input.value);
}

export function renderPanel() {
  const panel = document.getElementById("valuePanel");
  const config = COMPARE_MODES[activeCompareMode];
  const state = compareState[activeCompareMode];

  panel.innerHTML = `
    <h2>⚖️ Hitung Nilai Membandingkan</h2>
    <p>${config.description}</p>
    ${selectInput("compareMode", "Pilih Jenis Perbandingan", Object.keys(COMPARE_MODES), activeCompareMode)}
    <p class="caption">${config.relation}. Isi tiga angka dan tepat satu kotak <strong>x</strong>. Kolom kiri satuannya sama, kolom kanan satuannya sama.</p>
    <div class="compare-grid" aria-label="Empat kotak perbandingan">
      ${compareInput(0, state.values[0])}
      <span class="compare-equals" aria-hidden="true">=</span>
      ${compareInput(1, state.values[1])}
      ${compareInput(2, state.values[2])}
      <span class="compare-equals" aria-hidden="true">=</span>
      ${compareInput(3, state.values[3])}
    </div>
    <button class="primary-button" type="button" data-action="calculate-compare">Hitung Perbandingan</button>
    <div id="compareResult">${savedResult(state.result)}</div>`;
}

function showCompareResult(type, html) {
  compareState[activeCompareMode].result = { type, html };
  document.getElementById("compareResult").innerHTML = savedResult(compareState[activeCompareMode].result);
}

function parseCompareNumber(rawValue) {
  let value = String(rawValue).trim().replace(/\s+/g, "");
  // Format Indonesia: 15.000 berarti lima belas ribu dan 2,5 berarti
  // dua koma lima. Titik desimal biasa seperti 2.5 tetap diterima.
  if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(value)) {
    value = value.replaceAll(".", "").replace(",", ".");
  } else {
    value = value.replace(",", ".");
  }
  return Number(value);
}

function calculateCompare() {
  captureState();
  const state = compareState[activeCompareMode];
  const rawValues = state.values.map((value) => value.trim());
  const xIndexes = rawValues
    .map((value, index) => value.toLowerCase() === "x" ? index : -1)
    .filter((index) => index >= 0);

  if (rawValues.some((value) => value === "")) {
    showCompareResult("warning", "Isi empat kotaknya dulu bro: tiga angka dan satu x.");
    return;
  }
  if (xIndexes.length !== 1) {
    showCompareResult("warning", "Tepat satu kotak harus diisi x bro, tiga kotak lainnya angka.");
    return;
  }

  const values = rawValues.map((value) => value.toLowerCase() === "x" ? null : parseCompareNumber(value));
  const knownValues = values.filter((value) => value !== null);
  if (!knownValues.every(Number.isFinite)) {
    showCompareResult("error", "Angkanya belum valid bro. Periksa lagi isi kotaknya.");
    return;
  }
  if (knownValues.some((value) => value <= 0)) {
    showCompareResult("error", "Semua angka harus lebih dari 0 bro, karena perbandingan ini untuk besaran nyata seperti rupiah, kg, pekerja, dan hari.");
    return;
  }

  const [topLeft, topRight, bottomLeft, bottomRight] = values;
  const xIndex = xIndexes[0];
  const f = formatConverterNumber;
  let result;
  let formula;
  let check;

  if (activeCompareMode === "Perbandingan Senilai") {
    // Kali silang: topLeft × bottomRight = topRight × bottomLeft.
    if (xIndex === 0) {
      result = topRight * bottomLeft / bottomRight;
      formula = `x = kanan atas × kiri bawah ÷ kanan bawah = ${f(topRight)} × ${f(bottomLeft)} ÷ ${f(bottomRight)} = ${f(result)}`;
    } else if (xIndex === 1) {
      result = topLeft * bottomRight / bottomLeft;
      formula = `x = kiri atas × kanan bawah ÷ kiri bawah = ${f(topLeft)} × ${f(bottomRight)} ÷ ${f(bottomLeft)} = ${f(result)}`;
    } else if (xIndex === 2) {
      result = topLeft * bottomRight / topRight;
      formula = `x = kiri atas × kanan bawah ÷ kanan atas = ${f(topLeft)} × ${f(bottomRight)} ÷ ${f(topRight)} = ${f(result)}`;
    } else {
      result = topRight * bottomLeft / topLeft;
      formula = `x = kanan atas × kiri bawah ÷ kiri atas = ${f(topRight)} × ${f(bottomLeft)} ÷ ${f(topLeft)} = ${f(result)}`;
    }
    const completed = values.map((value, index) => index === xIndex ? result : value);
    check = `Cek kali silang: ${f(completed[0])} × ${f(completed[3])} = ${f(completed[0] * completed[3])} dan ${f(completed[1])} × ${f(completed[2])} = ${f(completed[1] * completed[2])}.`;
  } else {
    // Berbalik nilai: hasil kali baris atas = hasil kali baris bawah.
    if (xIndex === 0) {
      result = bottomLeft * bottomRight / topRight;
      formula = `x = kiri bawah × kanan bawah ÷ kanan atas = ${f(bottomLeft)} × ${f(bottomRight)} ÷ ${f(topRight)} = ${f(result)}`;
    } else if (xIndex === 1) {
      result = bottomLeft * bottomRight / topLeft;
      formula = `x = kiri bawah × kanan bawah ÷ kiri atas = ${f(bottomLeft)} × ${f(bottomRight)} ÷ ${f(topLeft)} = ${f(result)}`;
    } else if (xIndex === 2) {
      result = topLeft * topRight / bottomRight;
      formula = `x = kiri atas × kanan atas ÷ kanan bawah = ${f(topLeft)} × ${f(topRight)} ÷ ${f(bottomRight)} = ${f(result)}`;
    } else {
      result = topLeft * topRight / bottomLeft;
      formula = `x = kiri atas × kanan atas ÷ kiri bawah = ${f(topLeft)} × ${f(topRight)} ÷ ${f(bottomLeft)} = ${f(result)}`;
    }
    const completed = values.map((value, index) => index === xIndex ? result : value);
    check = `Cek hasil kali: ${f(completed[0])} × ${f(completed[1])} = ${f(completed[0] * completed[1])} dan ${f(completed[2])} × ${f(completed[3])} = ${f(completed[2] * completed[3])}.`;
  }

  if (!Number.isFinite(result)) {
    showCompareResult("error", "Hasilnya terlalu besar untuk dihitung dengan aman bro. Coba angka yang lebih kecil.");
    return;
  }

  showCompareResult(
    "success",
    `Nilai yang dicari <strong>x = ${f(result)}</strong><details><summary>Lihat cara ngitungnya</summary><p>${formula}</p><p>${check}</p></details>`
  );
}

export function onClick(event) {
  const action = event.target.closest("[data-action]");
  if (action?.dataset.action === "calculate-compare") calculateCompare();
}

export function onChange(event) {
  if (event.target.id !== "compareMode") return false;
  captureState();
  activeCompareMode = event.target.value;
  renderPanel();
  return true;
}
