import { numberInput, selectInput } from "../../core/ui.js";
import { formatConverterNumber } from "../../core/format.js";
import { savedResult } from "./shared.js";

// Membandingkan adalah satu topik dengan dua mode yang berlawanan:
// senilai (hasil bagi tetap) dan berbalik nilai (hasil kali tetap).
// Karena rumusnya belum rumit, keduanya cukup tinggal di satu file ini.
const COMPARE_MODES = {
  "Perbandingan Senilai": {
    description: "Kalau satu nilai naik, nilai pasangannya ikut naik sebanding. Contoh: 3 liter bensin menempuh 45 km, maka 5 liter menempuh berapa km?",
    relation: "Nilai Awal A : Hasil Awal B = Nilai Baru A : x",
    firstLabel: "Nilai Awal A (mis. liter)",
    secondLabel: "Hasil Awal B (mis. km)",
    thirdLabel: "Nilai Baru A (mis. liter)",
    defaultFirst: 3,
    defaultSecond: 45,
    defaultThird: 5
  },
  "Perbandingan Berbalik Nilai": {
    description: "Kalau satu nilai naik, nilai pasangannya turun karena hasil kalinya tetap. Contoh: 6 pekerja selesai dalam 10 hari, maka 15 pekerja selesai dalam berapa hari?",
    relation: "Nilai Awal A × Hasil Awal B = Nilai Baru A × x",
    firstLabel: "Nilai Awal A (mis. pekerja)",
    secondLabel: "Hasil Awal B (mis. hari)",
    thirdLabel: "Nilai Baru A (mis. pekerja)",
    defaultFirst: 6,
    defaultSecond: 10,
    defaultThird: 15
  }
};

let activeCompareMode = Object.keys(COMPARE_MODES)[0];

const compareState = Object.fromEntries(
  Object.entries(COMPARE_MODES).map(([mode, config]) => [
    mode,
    {
      first: String(config.defaultFirst),
      second: String(config.defaultSecond),
      third: String(config.defaultThird),
      result: { type: "", html: "" }
    }
  ])
);

export function captureState() {
  const first = document.getElementById("compareFirst");
  const second = document.getElementById("compareSecond");
  const third = document.getElementById("compareThird");
  if (!first || !second || !third) return;

  compareState[activeCompareMode].first = first.value;
  compareState[activeCompareMode].second = second.value;
  compareState[activeCompareMode].third = third.value;
}

export function renderPanel() {
  const panel = document.getElementById("valuePanel");
  const config = COMPARE_MODES[activeCompareMode];
  const state = compareState[activeCompareMode];

  panel.innerHTML = `
    <h2>⚖️ Hitung Nilai Membandingkan</h2>
    <p>${config.description}</p>
    ${selectInput("compareMode", "Pilih Jenis Perbandingan", Object.keys(COMPARE_MODES), activeCompareMode)}
    <p class="caption">${config.relation}. Isi tiga angka yang diketahui, x adalah nilai yang dicari.</p>
    <div class="field-grid">
      ${numberInput("compareFirst", config.firstLabel, state.first, { min: 0 })}
      ${numberInput("compareSecond", config.secondLabel, state.second, { min: 0 })}
      ${numberInput("compareThird", config.thirdLabel, state.third, { min: 0 })}
    </div>
    <button class="primary-button" type="button" data-action="calculate-compare">Hitung Perbandingan</button>
    <div id="compareResult">${savedResult(state.result)}</div>`;
}

function showCompareResult(type, html) {
  compareState[activeCompareMode].result = { type, html };
  document.getElementById("compareResult").innerHTML = savedResult(compareState[activeCompareMode].result);
}

function calculateCompare() {
  captureState();
  const state = compareState[activeCompareMode];

  if (state.first.trim() === "" || state.second.trim() === "" || state.third.trim() === "") {
    showCompareResult("warning", "Isi tiga angkanya dulu bro.");
    return;
  }

  const first = Number(state.first);
  const second = Number(state.second);
  const third = Number(state.third);
  if (![first, second, third].every(Number.isFinite)) {
    showCompareResult("error", "Angkanya belum valid bro. Periksa lagi isi kolomnya.");
    return;
  }
  if (first <= 0 || second <= 0 || third <= 0) {
    showCompareResult("error", "Semua angka harus lebih dari 0 bro, karena perbandingan ini untuk besaran nyata seperti liter, km, pekerja, dan hari.");
    return;
  }

  const f = formatConverterNumber;
  let result;
  let formula;
  let check;

  if (activeCompareMode === "Perbandingan Senilai") {
    result = third * second / first;
    formula = `x = Nilai Baru A × Hasil Awal B ÷ Nilai Awal A = ${f(third)} × ${f(second)} ÷ ${f(first)} = ${f(result)}`;
    check = `Cek: ${f(second)} ÷ ${f(first)} = ${f(second / first)} dan ${f(result)} ÷ ${f(third)} = ${f(result / third)}, hasil baginya sama.`;
  } else {
    result = first * second / third;
    formula = `x = Nilai Awal A × Hasil Awal B ÷ Nilai Baru A = ${f(first)} × ${f(second)} ÷ ${f(third)} = ${f(result)}`;
    check = `Cek: ${f(first)} × ${f(second)} = ${f(first * second)} dan ${f(third)} × ${f(result)} = ${f(third * result)}, hasil kalinya sama.`;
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
