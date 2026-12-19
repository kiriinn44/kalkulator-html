import { field, numberInput, selectInput, addBalloons, currentNumber } from "../core/ui.js";
import { formatFixed, formatGrouped } from "../core/format.js";

let pageContainer;

const VALUE_TYPES = [
  "Hitung Nilai Rata-rata",
  "Hitung Nilai Persen",
  "Hitung Nilai Pecahan"
];

const FRACTION_MODES = {
  "Operasi": "Tambah, kurang, kali, dan bagi dua pecahan campuran atau biasa.",
  "Sederhana": "Sederhanakan pecahan dan ubah ke bentuk biasa, campuran, desimal, dan persen.",
  "Des/%→Pec": "Ubah desimal atau persen menjadi pecahan. Contoh: 0,75 atau 75%.",
  "Pec→Des": "Ubah pecahan menjadi desimal dan persen. Contoh: 3/4.",
  "Banding": "Bandingkan dua pecahan atau urutkan banyak pecahan dari terkecil ke terbesar.",
  "Senilai/x": "Cari x pada dua pecahan senilai. Contoh: 2/3 = x/12.",
  "Dari Jumlah": "Cari nilai pecahan dari suatu jumlah. Contoh: 3/4 dari 120.",
  "Bertingkat": "Hitung ekspresi pecahan panjang sekaligus. Contoh: (1 1/2 + 1/3) × 3/4."
};

const PERCENT_MODES = {
  "Berapa % dari Nilai?": {
    description: "Cari hasil persen dari sebuah nilai. Contoh: 25% dari 200.",
    firstLabel: "Nilai",
    secondLabel: "Persen (%)",
    defaultFirst: 200,
    defaultSecond: 25
  },
  "Nilai Ini Berapa %?": {
    description: "Cari persentase sebuah nilai terhadap nilai pembanding. Contoh: 50 itu berapa persen dari 200?",
    firstLabel: "Nilai yang Dibandingkan",
    secondLabel: "Nilai Pembanding",
    defaultFirst: 50,
    defaultSecond: 200
  },
  "Naik / Untung": {
    description: "Hitung nilai akhir setelah naik atau untung sekian persen. Contoh: 200 naik 25%.",
    firstLabel: "Harga / Nilai Awal",
    secondLabel: "Naik Berapa (%)",
    defaultFirst: 200,
    defaultSecond: 25
  },
  "Diskon / Turun": {
    description: "Hitung nilai akhir setelah diskon atau turun sekian persen. Contoh: 200 diskon 25%.",
    firstLabel: "Harga / Nilai Awal",
    secondLabel: "Diskon / Turun Berapa (%)",
    defaultFirst: 200,
    defaultSecond: 25
  },
  "Cari Awal Setelah Diskon": {
    description: "Cari harga atau nilai awal dari hasil setelah diskon. Contoh: jadi 150 setelah diskon 25%.",
    firstLabel: "Harga / Nilai Setelah Diskon",
    secondLabel: "Diskon Berapa (%)",
    defaultFirst: 150,
    defaultSecond: 25
  },
  "Cari Awal Setelah Naik": {
    description: "Cari harga atau nilai awal dari hasil setelah naik. Contoh: jadi 250 setelah naik 25%.",
    firstLabel: "Harga / Nilai Setelah Naik",
    secondLabel: "Naik Berapa (%)",
    defaultFirst: 250,
    defaultSecond: 25
  }
};

let activeValueType = VALUE_TYPES[0];
let activeGradeTab = "average";
let activePercentMode = Object.keys(PERCENT_MODES)[0];
let activeFractionMode = Object.keys(FRACTION_MODES)[0];

const gradeState = {
  averageScores: "70, 85, 90, 100",
  targetScores: "70, 75, 80",
  targetAverage: "85",
  remainingTests: "1",
  averageResult: { type: "", html: "" },
  targetResult: { type: "", html: "" }
};

const percentState = Object.fromEntries(
  Object.entries(PERCENT_MODES).map(([mode, config]) => [
    mode,
    {
      first: String(config.defaultFirst),
      second: String(config.defaultSecond),
      result: { type: "", html: "" }
    }
  ])
);

const fractionState = {
  "Operasi": {
    b1: "1", a1: "1", q1: "2",
    b2: "2", a2: "1", q2: "3",
    operation: "Tambah (+)",
    result: { type: "", html: "" }
  },
  "Sederhana": {
    b: "0", a: "4", q: "6",
    result: { type: "", html: "" }
  },
  "Des/%→Pec": {
    tab: "single",
    input: "0,75",
    bulkInput: "0,75; 75%; 12,5%; 0,125; 1,5",
    result: { type: "", html: "" },
    bulkResult: { type: "", html: "" }
  },
  "Pec→Des": {
    tab: "single",
    p: "3", q: "4",
    bulkInput: "2/3; 3/4; 0,75; 80%; 1 1/2",
    result: { type: "", html: "" },
    bulkResult: { type: "", html: "" }
  },
  "Banding": {
    input: "2/3; 3/4; 1 1/2; 0,75; 80%",
    result: { type: "", html: "" }
  },
  "Senilai/x": {
    a: "2", b: "3", c: "x", d: "12",
    result: { type: "", html: "" }
  },
  "Dari Jumlah": {
    b: "0", a: "3", q: "4", total: "120",
    result: { type: "", html: "" }
  },
  "Bertingkat": {
    input: "(1 1/2 + 1/3) × 3/4",
    result: { type: "", html: "" }
  }
};

const FRACTION_FIELD_IDS = {
  "Operasi": ["b1", "a1", "q1", "b2", "a2", "q2", "operation"],
  "Sederhana": ["b", "a", "q"],
  "Des/%→Pec": ["input", "bulkInput"],
  "Pec→Des": ["p", "q", "bulkInput"],
  "Banding": ["input"],
  "Senilai/x": ["a", "b", "c", "d"],
  "Dari Jumlah": ["b", "a", "q", "total"],
  "Bertingkat": ["input"]
};

function escapeAttribute(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function savedResult(result) {
  if (!result.html) return "";
  return `<div class="result ${result.type}" aria-live="polite">${result.html}</div>`;
}

function captureGradeState() {
  const averageScores = document.getElementById("averageScores");
  const targetScores = document.getElementById("targetScores");
  const targetAverage = document.getElementById("targetAverage");
  const remainingTests = document.getElementById("remainingTests");

  if (averageScores) gradeState.averageScores = averageScores.value;
  if (targetScores) gradeState.targetScores = targetScores.value;
  if (targetAverage) gradeState.targetAverage = targetAverage.value;
  if (remainingTests) gradeState.remainingTests = remainingTests.value;
}

function capturePercentState() {
  const first = document.getElementById("percentFirst");
  const second = document.getElementById("percentSecond");
  if (!first || !second) return;

  percentState[activePercentMode].first = first.value;
  percentState[activePercentMode].second = second.value;
}

function captureFractionState() {
  const state = fractionState[activeFractionMode];
  for (const key of FRACTION_FIELD_IDS[activeFractionMode]) {
    const element = document.getElementById(`fraction-${key}`);
    if (element) state[key] = element.value;
  }
}

function captureCurrentState() {
  captureGradeState();
  capturePercentState();
  captureFractionState();
}

function renderValueCalculator() {
  pageContainer.innerHTML = `
    <h1 class="page-title">🎓 Hitung Nilai</h1>
    <p class="page-intro">Pilih jenis hitungan yang kamu butuhkan: rata-rata, kejar target, persen, pecahan, dan nanti jenis hitungan nilai lainnya.</p>
    ${selectInput("valueType", "Pilih Jenis Hitungan", VALUE_TYPES, activeValueType)}
    <section class="panel" id="valuePanel"></section>`;
  renderValuePanel();
}

function renderValuePanel() {
  if (activeValueType === "Hitung Nilai Persen") renderPercentPanel();
  else if (activeValueType === "Hitung Nilai Pecahan") renderFractionPanel();
  else renderAveragePanel();
}

function renderAveragePanel() {
  const panel = document.getElementById("valuePanel");
  panel.innerHTML = `
    <h2>Hitung Nilai Rata-rata</h2>
    <p>Cek rata-rata lu sekarang, terus kejar target lu sampai tercapai!</p>
    <div class="tabs" role="tablist" aria-label="Jenis hitung nilai rata-rata">
      <button class="tab-button" type="button" role="tab" data-grade-tab="average" aria-selected="${activeGradeTab === "average"}">Hitung Rata-rata</button>
      <button class="tab-button" type="button" role="tab" data-grade-tab="target" aria-selected="${activeGradeTab === "target"}">Kejar Target Nilai</button>
    </div>
    <section class="tab-panel" id="averageTab" role="tabpanel"${activeGradeTab !== "average" ? " hidden" : ""}>
      <h3>Rata-rata Nilai Ulangan</h3>
      <p>Masukin semua nilai lu, pisahin pakai koma. Contoh: 70, 85, 90</p>
      ${field("Nilai-nilai lu:", `<input id="averageScores" type="text" value="${escapeAttribute(gradeState.averageScores)}">`)}
      <button class="primary-button" type="button" data-action="calculate-average">Hitung Rata-rata</button>
      <div id="averageResult">${savedResult(gradeState.averageResult)}</div>
    </section>
    <section class="tab-panel" id="targetTab" role="tabpanel"${activeGradeTab !== "target" ? " hidden" : ""}>
      <h3>🎯 Kejar Target Nilai</h3>
      <p>Rata-rata lu masih kurang? Hitung di sini, ulangan besok lu harus dapat berapa biar target lu tercapai.</p>
      ${field("Nilai-nilai lu yang sudah ada:", `<input id="targetScores" type="text" value="${escapeAttribute(gradeState.targetScores)}">`)}
      <div class="field-grid">
        ${numberInput("targetAverage", "Target rata-rata yang lu mau:", gradeState.targetAverage, { min: 0, max: 100, step: 1 })}
        ${numberInput("remainingTests", "Sisa ulangan yang masih ada:", gradeState.remainingTests, { min: 1, max: 10, step: 1 })}
      </div>
      <button class="primary-button" type="button" data-action="calculate-target">Hitung Nilai Yang Harus Gw Kejar</button>
      <div id="targetResult">${savedResult(gradeState.targetResult)}</div>
    </section>`;
}

function renderPercentPanel() {
  const panel = document.getElementById("valuePanel");
  const config = PERCENT_MODES[activePercentMode];
  const state = percentState[activePercentMode];

  panel.innerHTML = `
    <h2>💯 Hitung Nilai Persen</h2>
    <p>${config.description}</p>
    ${selectInput("percentMode", "Pilih Mode Persen", Object.keys(PERCENT_MODES), activePercentMode)}
    <div class="field-grid">
      ${numberInput("percentFirst", config.firstLabel, state.first)}
      ${numberInput("percentSecond", config.secondLabel, state.second)}
    </div>
    <button class="primary-button" type="button" data-action="calculate-percent">Hitung Persen</button>
    <div id="percentResult">${savedResult(state.result)}</div>`;
}

function parseScores(input) {
  return input.split(",").filter((value) => value.trim() !== "").map((value) => {
    const score = Number(value.trim());
    if (!Number.isFinite(score)) throw new Error("Nilai tidak valid");
    return score;
  });
}

function progressBar(value) {
  const progress = Math.max(0, Math.min(100, Math.trunc(value)));
  return `<div class="progress-track" role="progressbar" aria-valuenow="${progress}" aria-valuemin="0" aria-valuemax="100"><div class="progress-value" style="width:${progress}%"></div></div>`;
}

function showGradeResult(id, stateKey, type, html, celebrate = false) {
  gradeState[stateKey] = { type, html };
  const wrapper = document.getElementById(id);
  wrapper.innerHTML = savedResult(gradeState[stateKey]);
  if (celebrate) addBalloons(id);
}

function calculateAverage() {
  captureGradeState();
  try {
    const scores = parseScores(gradeState.averageScores);
    if (scores.length === 0) {
      showGradeResult("averageResult", "averageResult", "warning", "Isi dulu nilainya bro.");
      return;
    }
    const average = scores.reduce((sum, score) => sum + score, 0) / scores.length;
    let response = `<strong>Rata-rata lu: ${formatFixed(average, 2)}</strong> dari ${scores.length} nilai${progressBar(average)}`;
    if (average >= 80) {
      response += "<p>Gila, pinter banget lu bro! 🎉</p>";
    } else if (average >= 70) {
      response += '<p class="result info">Sudah bagus, dikit lagi bisa 80!</p>';
    } else {
      response += '<p class="result warning">Masih bisa naik bro, semangat!</p>';
    }
    showGradeResult("averageResult", "averageResult", "success", response, average >= 80);
  } catch (error) {
    showGradeResult("averageResult", "averageResult", "error", "Formatnya salah bro, pakai koma ya. Contoh: 70, 85, 90");
  }
}

function calculateTarget() {
  captureGradeState();
  try {
    const scores = parseScores(gradeState.targetScores);
    if (scores.length === 0) {
      showGradeResult("targetResult", "targetResult", "warning", "Isi dulu nilai lama lu bro.");
      return;
    }
    const target = currentNumber("targetAverage");
    const remaining = currentNumber("remainingTests");
    if (!Number.isInteger(target) || target < 0 || target > 100 ||
        !Number.isInteger(remaining) || remaining < 1 || remaining > 10) {
      showGradeResult("targetResult", "targetResult", "error", "Target harus bilangan bulat 0–100 dan sisa ulangan harus bilangan bulat 1–10.");
      return;
    }
    const oldCount = scores.length;
    const oldTotal = scores.reduce((sum, score) => sum + score, 0);
    const currentAverage = oldTotal / oldCount;
    const neededTotal = target * (oldCount + remaining);
    const totalToReach = neededTotal - oldTotal;
    const neededPerTest = totalToReach / remaining;
    let response = `<p>Rata-rata lu sekarang: <strong>${formatFixed(currentAverage, 2)}</strong> dari ${oldCount} ulangan</p><p>Target lu: <strong>${target}</strong></p><hr class="divider">`;
    let type = "success";
    let celebrate = false;

    if (neededPerTest > 100) {
      response += `<strong>Waduh bro, lu harus dapat rata-rata ${formatFixed(neededPerTest, 2)} di ${remaining} ulangan sisa. Itu sudah di atas 100, mustahil!</strong><p>Solusinya: Turunin dikit target lu, atau minta ulangan tambahan ke guru lu. Jangan nyerah!</p>`;
      type = "error";
    } else if (neededPerTest <= 0) {
      response += `<strong>Selamat bro! Lu sudah lolos target ${target}! Bahkan kalau ulangan besok lu dapat 0 pun, rata-rata lu tetap di atas target.</strong>`;
      celebrate = true;
    } else if (neededPerTest > currentAverage) {
      response += `<strong>Lu harus dapat rata-rata ${formatFixed(neededPerTest, 2)} di ${remaining} ulangan yang tersisa!</strong><p>Berarti lu harus naik ${formatFixed(neededPerTest - currentAverage, 2)} poin dari rata-rata lu sekarang. Berat, tapi masih bisa bro!</p>${progressBar(neededPerTest)}`;
      if (neededPerTest >= 90) {
        response += '<p class="result warning">Ini berat banget bro, tapi bukan mustahil. Fokus belajar 1 bab yang paling sering keluar di ulangan!</p>';
      } else {
        response += '<p class="result info">Masih masuk akal! Lu cuma perlu lebih teliti dikit lagi pas ngerjain.</p>';
      }
    } else {
      response += `<strong>Gampang bro! Lu cuma perlu dapat ${formatFixed(neededPerTest, 2)} saja di ulangan sisa, itu di bawah rata-rata lu sekarang. Santai, lu pasti bisa!</strong>`;
    }

    response += `<details><summary>Lihat cara ngitungnya</summary>
      <p>Total nilai lu sekarang = ${formatGrouped(oldTotal)}</p>
      <p>Total nilai yang dibutuhkan biar rata-rata ${target} = ${target} x (${oldCount} + ${remaining}) = ${formatGrouped(neededTotal)}</p>
      <p>Yang masih harus lu kejar = ${formatGrouped(neededTotal)} - ${formatGrouped(oldTotal)} = ${formatGrouped(totalToReach)}</p>
      <p>Dibagi ${remaining} ulangan sisa = <strong>${formatFixed(neededPerTest, 2)}</strong> per ulangan</p></details>`;
    showGradeResult("targetResult", "targetResult", type, response, celebrate);
  } catch (error) {
    showGradeResult("targetResult", "targetResult", "error", "Formatnya salah bro, pakai koma ya. Contoh: 70, 75, 80");
  }
}

function formatPercentValue(value, maximumFractionDigits = 4) {
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits
  }).format(value);
}

function showPercentResult(type, html) {
  percentState[activePercentMode].result = { type, html };
  document.getElementById("percentResult").innerHTML = savedResult(percentState[activePercentMode].result);
}

function calculatePercent() {
  capturePercentState();
  const state = percentState[activePercentMode];

  if (state.first.trim() === "" || state.second.trim() === "") {
    showPercentResult("warning", "Isi dua angkanya dulu bro.");
    return;
  }

  const first = Number(state.first);
  const second = Number(state.second);
  if (!Number.isFinite(first) || !Number.isFinite(second)) {
    showPercentResult("error", "Angkanya belum valid bro. Periksa lagi isi kolomnya.");
    return;
  }

  const mode = activePercentMode;
  let result;
  let formula;
  let answer;

  if (mode === "Berapa % dari Nilai?") {
    result = first * second / 100;
    formula = `${formatPercentValue(second)}% × ${formatPercentValue(first)} = ${formatPercentValue(first)} × ${formatPercentValue(second)}/100 = ${formatPercentValue(result)}`;
    answer = `${formatPercentValue(second)}% dari ${formatPercentValue(first)} = <strong>${formatPercentValue(result)}</strong>`;
  } else if (mode === "Nilai Ini Berapa %?") {
    if (second === 0) {
      showPercentResult("error", "Nilai pembanding tidak boleh 0 bro, karena persennya tidak bisa dihitung.");
      return;
    }
    result = first / second * 100;
    formula = `${formatPercentValue(first)} ÷ ${formatPercentValue(second)} × 100% = ${formatPercentValue(result)}%`;
    answer = `${formatPercentValue(first)} adalah <strong>${formatPercentValue(result)}%</strong> dari ${formatPercentValue(second)}`;
  } else {
    if (first < 0) {
      showPercentResult("error", "Harga / nilai tidak boleh negatif untuk mode ini bro.");
      return;
    }
    if (second < 0) {
      showPercentResult("error", "Persen naik/diskon tidak boleh negatif bro.");
      return;
    }

    if (mode === "Naik / Untung") {
      const increase = first * second / 100;
      result = first + increase;
      formula = `${formatPercentValue(first)} + (${formatPercentValue(second)}% × ${formatPercentValue(first)}) = ${formatPercentValue(first)} + ${formatPercentValue(increase)} = ${formatPercentValue(result)}`;
      answer = `${formatPercentValue(first)} naik ${formatPercentValue(second)}% = <strong>${formatPercentValue(result)}</strong> (naik ${formatPercentValue(increase)})`;
      if (!Number.isFinite(increase)) result = increase;
    } else if (mode === "Diskon / Turun") {
      if (second > 100) {
        showPercentResult("error", "Diskon/turun tidak boleh lebih dari 100% untuk mode ini bro, hasilnya nanti negatif.");
        return;
      }
      const decrease = first * second / 100;
      result = first - decrease;
      formula = `${formatPercentValue(first)} - (${formatPercentValue(second)}% × ${formatPercentValue(first)}) = ${formatPercentValue(first)} - ${formatPercentValue(decrease)} = ${formatPercentValue(result)}`;
      answer = `${formatPercentValue(first)} diskon/turun ${formatPercentValue(second)}% = <strong>${formatPercentValue(result)}</strong> (hemat/turun ${formatPercentValue(decrease)})`;
      if (!Number.isFinite(decrease)) result = decrease;
    } else if (mode === "Cari Awal Setelah Diskon") {
      if (second >= 100) {
        showPercentResult("error", "Diskon harus kurang dari 100% untuk mencari harga awal bro.");
        return;
      }
      result = first / (1 - second / 100);
      formula = `${formatPercentValue(first)} ÷ (1 - ${formatPercentValue(second)}/100) = ${formatPercentValue(result)}`;
      answer = `Harga / nilai awal = <strong>${formatPercentValue(result)}</strong>`;
    } else {
      result = first / (1 + second / 100);
      formula = `${formatPercentValue(first)} ÷ (1 + ${formatPercentValue(second)}/100) = ${formatPercentValue(result)}`;
      answer = `Harga / nilai awal = <strong>${formatPercentValue(result)}</strong>`;
    }
  }

  if (!Number.isFinite(result)) {
    showPercentResult("error", "Hasilnya terlalu besar untuk dihitung dengan aman bro. Coba angka yang lebih kecil.");
    return;
  }

  showPercentResult("success", `${answer}<details><summary>Lihat cara ngitungnya</summary><p>${formula}</p></details>`);
}

function fractionTextField(key, label, value) {
  return field(label, `<input id="fraction-${key}" type="text" inputmode="decimal" value="${escapeAttribute(value)}">`);
}

function fractionFields(state, wholeKey = "b", numeratorKey = "a", denominatorKey = "q") {
  return `<div class="field-grid-three">
    ${fractionTextField(wholeKey, "Bilangan Bulat", state[wholeKey])}
    ${fractionTextField(numeratorKey, "Pembilang", state[numeratorKey])}
    ${fractionTextField(denominatorKey, "Penyebut", state[denominatorKey])}
  </div>`;
}

function renderFractionPanel() {
  const panel = document.getElementById("valuePanel");
  const state = fractionState[activeFractionMode];
  let fields = "";
  let buttonLabel = "Hitung Pecahan";

  if (activeFractionMode === "Operasi") {
    fields = `
      <p>Isi bilangan bulat, pembilang, dan penyebut. Kalau pecahan biasa, isi bilangan bulat = 0. Contoh: 1 1/2.</p>
      <h3>Pecahan 1</h3>
      ${fractionFields(state, "b1", "a1", "q1")}
      ${selectInput("fraction-operation", "Pilih Operasi", ["Tambah (+)", "Kurang (-)", "Kali (×)", "Bagi (:)"], state.operation)}
      <h3>Pecahan 2</h3>
      <div class="field-grid-three">
        ${fractionTextField("b2", "Bilangan Bulat", state.b2)}
        ${fractionTextField("a2", "Pembilang", state.a2)}
        ${fractionTextField("q2", "Penyebut", state.q2)}
      </div>`;
    buttonLabel = "Hitung Operasi Pecahan";
  } else if (activeFractionMode === "Sederhana") {
    fields = `
      <p>Isi satu pecahan campuran atau biasa. Bilangan bulat = 0 kalau pecahan biasa. Contoh: 2 4/6.</p>
      ${fractionFields(state)}`;
    buttonLabel = "Sederhanakan / Ubah Bentuk";
  } else if (activeFractionMode === "Des/%→Pec") {
    const tabs = `<div class="tabs" role="tablist" aria-label="Cara mengubah desimal atau persen ke pecahan">
      <button class="tab-button" type="button" role="tab" data-fraction-decimal-tab="single" aria-selected="${state.tab === "single"}">Satu bilangan</button>
      <button class="tab-button" type="button" role="tab" data-fraction-decimal-tab="bulk" aria-selected="${state.tab === "bulk"}">Banyak bilangan</button>
    </div>`;
    if (state.tab === "bulk") {
      fields = `${tabs}
        <p>Isi maksimal 20 desimal atau persen, pisahkan dengan titik koma (;) atau enter.</p>
        ${field("Desimal / Persen yang Diubah", `<textarea id="fraction-bulkInput" rows="4">${escapeAttribute(state.bulkInput)}</textarea>`)}`;
      buttonLabel = "Ubah Semua ke Pecahan";
    } else {
      fields = `${tabs}${fractionTextField("input", "Desimal / Persen", state.input)}`;
      buttonLabel = "Ubah ke Pecahan";
    }
  } else if (activeFractionMode === "Pec→Des") {
    const tabs = `<div class="tabs" role="tablist" aria-label="Cara mengubah pecahan ke desimal">
      <button class="tab-button" type="button" role="tab" data-fraction-decimal-tab="single" aria-selected="${state.tab === "single"}">Satu pecahan</button>
      <button class="tab-button" type="button" role="tab" data-fraction-decimal-tab="bulk" aria-selected="${state.tab === "bulk"}">Banyak bilangan</button>
    </div>`;
    if (state.tab === "bulk") {
      fields = `${tabs}
        <p>Isi maksimal 20 bilangan, pisahkan dengan titik koma (;) atau enter. Bisa pecahan biasa, campuran, desimal, persen, atau bilangan bulat.</p>
        ${field("Bilangan yang Diubah", `<textarea id="fraction-bulkInput" rows="4">${escapeAttribute(state.bulkInput)}</textarea>`)}`;
      buttonLabel = "Ubah Semua ke Desimal / Persen";
    } else {
      fields = `${tabs}<div class="field-grid">
        ${fractionTextField("p", "Pembilang", state.p)}
        ${fractionTextField("q", "Penyebut", state.q)}
      </div>`;
      buttonLabel = "Ubah ke Desimal / Persen";
    }
  } else if (activeFractionMode === "Banding") {
    fields = `
      <p>Isi minimal 2 pecahan, pisahkan dengan titik koma (;). Bisa campuran, biasa, desimal, atau persen.</p>
      ${fractionTextField("input", "Pecahan yang Dibandingkan", state.input)}`;
    buttonLabel = "Bandingkan / Urutkan";
  } else if (activeFractionMode === "Senilai/x") {
    fields = `
      <p>Isi tepat satu kotak dengan <strong>x</strong>. Bentuknya: Pembilang 1 / Penyebut 1 = Pembilang 2 / Penyebut 2.</p>
      <div class="field-grid">
        ${fractionTextField("a", "Pembilang 1", state.a)}
        ${fractionTextField("b", "Penyebut 1", state.b)}
        ${fractionTextField("c", "Pembilang 2", state.c)}
        ${fractionTextField("d", "Penyebut 2", state.d)}
      </div>`;
    buttonLabel = "Cari x / Pecahan Senilai";
  } else if (activeFractionMode === "Dari Jumlah") {
    fields = `
      <p>Contoh: 3/4 dari 120. Bilangan bulat = 0 kalau pecahan biasa.</p>
      ${fractionFields(state)}
      ${fractionTextField("total", "Jumlah Total", state.total)}`;
    buttonLabel = "Hitung Pecahan dari Jumlah";
  } else {
    const symbols = ["(", ")", "+", "-", "×", ":", "/", "%"];
    const examples = ["(1 1/2 + 1/3) × 3/4", "2/3 + 3/4 : 1/2", "50% × 1 1/2 + 0,25"];
    fields = `
      <div class="expression-rules">
        <strong>Aturan tulis:</strong>
        <ul>
          <li><strong>/</strong> untuk garis pecahan: <strong>3/4</strong>. Pecahan campuran: <strong>1 1/2</strong>.</li>
          <li><strong>:</strong> untuk pembagian: <strong>3/4 : 1/2</strong>.</li>
          <li>Kalau penyebutnya hitungan, pakai kurung: <strong>1/(2+3)</strong>. Tanpa kurung, <strong>1/2+3</strong> artinya <strong>(1/2)+3</strong>.</li>
          <li>Persen pecahan pakai kurung: <strong>(1/2)%</strong>. Tulisan <strong>1/2%</strong> ditolak karena ambigu.</li>
        </ul>
      </div>
      ${field("Ekspresi Pecahan", `<input id="fraction-input" type="text" value="${escapeAttribute(state.input)}" autocomplete="off" spellcheck="false">`)}
      <div class="expression-tools" aria-label="Tombol simbol ekspresi">
        ${symbols.map((symbol) => `<button class="symbol-button" type="button" data-expression-symbol="${symbol}">${symbol}</button>`).join("")}
      </div>
      <div class="expression-examples">
        <span>Contoh:</span>
        ${examples.map((example) => `<button class="example-button" type="button" data-expression-example="${escapeAttribute(example)}">${example}</button>`).join("")}
      </div>`;
    buttonLabel = "Hitung Bertingkat";
  }

  panel.innerHTML = `
    <h2>🍰 Hitung Nilai Pecahan</h2>
    <p>${FRACTION_MODES[activeFractionMode]}</p>
    ${selectInput("fractionMode", "Pilih Mode Pecahan", Object.keys(FRACTION_MODES), activeFractionMode)}
    ${fields}
    <button class="primary-button" type="button" data-action="calculate-fraction">${buttonLabel}</button>
    <div id="fractionResult">${savedResult((activeFractionMode === "Pec→Des" || activeFractionMode === "Des/%→Pec") && state.tab === "bulk" ? state.bulkResult : state.result)}</div>`;
}

function absBigInt(value) {
  return value < 0n ? -value : value;
}

function gcdBigInt(a, b) {
  let x = absBigInt(a);
  let y = absBigInt(b);
  while (y !== 0n) {
    const remainder = x % y;
    x = y;
    y = remainder;
  }
  return x === 0n ? 1n : x;
}

function lcmBigInt(a, b) {
  if (a === 0n || b === 0n) return 0n;
  return absBigInt(a * b) / gcdBigInt(a, b);
}

function simplifyFraction(p, q) {
  if (q === 0n) return [p, q];
  let numerator = p;
  let denominator = q;
  if (denominator < 0n) {
    numerator = -numerator;
    denominator = -denominator;
  }
  const divisor = gcdBigInt(numerator, denominator);
  return [numerator / divisor, denominator / divisor];
}

function mixedToImproper(whole, numerator, denominator) {
  if (whole < 0n) return [whole * denominator - absBigInt(numerator), denominator];
  if (whole === 0n && numerator < 0n) return [numerator, denominator];
  return [whole * denominator + absBigInt(numerator), denominator];
}

function formatFraction(p, q) {
  const [numerator, denominator] = simplifyFraction(p, q);
  return denominator === 1n ? `${numerator}` : `${numerator}/${denominator}`;
}

function formatMixedFraction(p, q) {
  if (q === 0n) return "Error";
  const [numerator, denominator] = simplifyFraction(p, q);
  const whole = numerator / denominator;
  const remainder = absBigInt(numerator % denominator);
  if (remainder === 0n) return `${whole}`;
  if (whole === 0n) return `${numerator}/${denominator}`;
  return `${whole} ${remainder}/${denominator}`;
}

function classifyFraction(p, q) {
  if (q === 0n) return "Error";
  const [numerator, denominator] = simplifyFraction(p, q);
  if (numerator === 0n) return "Bilangan bulat 0";
  if (denominator === 1n) return "Bilangan bulat";
  return absBigInt(numerator) < denominator ? "Pecahan murni" : "Pecahan tidak murni";
}

function roundedDecimal(p, q, baseDigits, maxDigits) {
  const [numerator, denominator] = simplifyFraction(p, q);
  const sign = numerator < 0n ? "-" : "";
  const absoluteNumerator = absBigInt(numerator);

  for (let digits = baseDigits; digits <= maxDigits; digits++) {
    const scale = 10n ** BigInt(digits);
    const scaled = absoluteNumerator * scale;
    let quotient = scaled / denominator;
    const remainder = scaled % denominator;
    const exact = remainder === 0n;
    if (!exact && remainder * 2n >= denominator) quotient += 1n;

    // Jangan tampilkan pecahan bukan nol sebagai 0 hanya karena pembulatan.
    if (quotient === 0n && numerator !== 0n && digits < maxDigits) continue;

    const whole = quotient / scale;
    let fraction = String(quotient % scale).padStart(digits, "0").replace(/0+$/, "");
    const text = `${sign}${whole}${fraction ? `,${fraction}` : ""}`;
    return { text, exact };
  }
}

function formatFractionDecimal(p, q) {
  const result = roundedDecimal(p, q, 10, 30);
  return `${result.exact ? "" : "≈ "}${result.text}`;
}

function formatFractionPercent(p, q) {
  const result = roundedDecimal(p * 100n, q, 6, 24);
  return `${result.exact ? "" : "≈ "}${result.text}%`;
}

function fractionDetail(p, q) {
  return `Biasa: ${formatFraction(p, q)}  •  Campuran: ${formatMixedFraction(p, q)}  •  Desimal: ${formatFractionDecimal(p, q)}  •  Persen: ${formatFractionPercent(p, q)}  •  Jenis: ${classifyFraction(p, q)}`;
}

function parseFractionInteger(value, label) {
  const text = String(value).trim();
  if (!/^[+-]?\d+$/.test(text)) throw new Error(`Isi ${label} dengan bilangan bulat yang valid bro.`);
  if (text.replace(/^[+-]/, "").length > 30) throw new Error(`${label} terlalu panjang bro, maksimal 30 digit.`);
  return BigInt(text);
}

function validateMixedFraction(whole, numerator, denominator) {
  if (denominator === 0n) throw new Error("Penyebut tidak boleh 0 bro.");
  if (denominator < 0n) throw new Error("Penyebut harus positif bro. Tulis tanda minus di pembilang / bilangan bulat.");
  if (whole !== 0n && numerator < 0n) {
    throw new Error("Pembilang pecahan campuran tidak boleh negatif bro. Tulis minus di bilangan bulatnya, contoh: -1 1/2.");
  }
}

function readMixedFraction(state, prefix = "") {
  const whole = parseFractionInteger(state[`${prefix}b`], "bilangan bulat");
  const numerator = parseFractionInteger(state[`${prefix}a`], "pembilang");
  const denominator = parseFractionInteger(state[`${prefix}q`], "penyebut");
  validateMixedFraction(whole, numerator, denominator);
  const improper = mixedToImproper(whole, numerator, denominator);
  const text = numerator === 0n
    ? `${whole}`
    : whole === 0n
      ? `${improper[0]}/${denominator}`
      : `${whole} ${numerator}/${denominator}`;
  return { whole, numerator, denominator, improper, text };
}

function parseDecimalPercentRaw(input, allowPercent = true) {
  let text = String(input).trim().replaceAll(" ", "").replaceAll("_", "");
  if (!text) return null;
  const isPercent = text.endsWith("%");
  if (isPercent && !allowPercent) return null;
  if (isPercent) text = text.slice(0, -1);
  if (text.includes(",") && text.includes(".")) text = text.replaceAll(".", "");
  text = text.replace(",", ".");
  if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(text)) return null;

  const negative = text.startsWith("-");
  const clean = text.replace(/^[+-]/, "");
  const [wholeText = "", decimalText = ""] = clean.split(".");
  if (wholeText.length > 30 || decimalText.length > 18) return null;

  const whole = wholeText ? BigInt(wholeText) : 0n;
  const decimal = decimalText ? BigInt(decimalText) : 0n;
  let denominator = 10n ** BigInt(decimalText.length);
  if (isPercent) denominator *= 100n;
  let numerator = whole * (10n ** BigInt(decimalText.length)) + decimal;
  if (negative) numerator = -numerator;
  return { fraction: [numerator, denominator], isPercent };
}

function showFractionResult(type, html, resultKey = "result") {
  fractionState[activeFractionMode][resultKey] = { type, html };
  document.getElementById("fractionResult").innerHTML = savedResult(fractionState[activeFractionMode][resultKey]);
}

function calculateFractionOperation(state) {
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

function calculateFractionSimplify(state) {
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

function calculateDecimalToFraction(state) {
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

function calculateDecimalToFractionBulk(state) {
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

function calculateFractionToDecimal(state) {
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


function calculateFractionToDecimalBulk(state) {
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

function calculateFractionCompare(state) {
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

function calculateFractionEquivalent(state) {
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

function calculateFractionOfTotal(state) {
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

function tokenizeFractionExpression(input) {
  const text = String(input).trim();
  if (!text) throw new Error("Isi ekspresi pecahannya dulu bro.");
  if (text.length > 200) throw new Error("Ekspresinya terlalu panjang bro, maksimal 200 karakter.");

  const tokens = [];
  let i = 0;
  while (i < text.length) {
    const ch = text[i];
    if (/\s/.test(ch)) { i++; continue; }
    if ("()+%".includes(ch)) { tokens.push({ type: ch }); i++; continue; }
    if (ch === "-" || ch === "−") { tokens.push({ type: "-" }); i++; continue; }
    if (ch === "×" || ch === "*" || ch === "x" || ch === "X") { tokens.push({ type: "×" }); i++; continue; }
    if (ch === "/") { tokens.push({ type: "/" }); i++; continue; }
    if (ch === ":" || ch === "÷") { tokens.push({ type: ":" }); i++; continue; }

    const rest = text.slice(i);
    const mixed = rest.match(/^(\d+)\s+(\d+)\/(\d+)/);
    if (mixed) {
      if (mixed[1].length > 30 || mixed[2].length > 30 || mixed[3].length > 30) {
        throw new Error("Ada angka yang terlalu panjang bro, maksimal 30 digit.");
      }
      const whole = BigInt(mixed[1]);
      const numerator = BigInt(mixed[2]);
      const denominator = BigInt(mixed[3]);
      if (denominator === 0n) throw new Error("Penyebut tidak boleh 0 bro.");
      const improper = mixedToImproper(whole, numerator, denominator);
      tokens.push({
        type: "number",
        kind: "mixed",
        text: `${whole} ${numerator}/${denominator}`,
        value: simplifyFraction(improper[0], improper[1])
      });
      i += mixed[0].length;
      continue;
    }

    const number = rest.match(/^(\d{1,3}(?:\.\d{3})+,\d+|\d+(?:[.,]\d*)?|[.,]\d+)/);
    if (number) {
      const parsed = parseDecimalPercentRaw(number[0], false);
      if (!parsed) throw new Error(`Angka "${number[0]}" tidak valid bro.`);
      tokens.push({
        type: "number",
        kind: "number",
        text: number[0],
        value: simplifyFraction(parsed.fraction[0], parsed.fraction[1])
      });
      i += number[0].length;
      continue;
    }

    throw new Error(`Karakter "${ch}" tidak dikenal bro. Pakai angka, pecahan, kurung, +, -, ×, :, /, atau %.`);
  }

  if (!tokens.length) throw new Error("Isi ekspresi pecahannya dulu bro.");
  if (tokens.length > 100) throw new Error("Ekspresinya terlalu banyak bagian bro, maksimal 100 bagian.");
  return tokens;
}

function parseFractionExpression(input) {
  const tokens = tokenizeFractionExpression(input);
  let pos = 0;
  let depth = 0;
  const peek = () => tokens[pos];
  const take = (type) => {
    if (peek()?.type === type) { pos++; return true; }
    return false;
  };

  function parsePrimary(allowPercent = true) {
    let node;
    if (take("(")) {
      depth++;
      if (depth > 10) throw new Error("Kurungnya terlalu bertingkat bro, maksimal 10 lapis.");
      node = parseExpression();
      depth--;
      if (!take(")")) throw new Error("Kurung tutupnya belum ada bro.");
      node = { type: "group", child: node };
    } else if (peek()?.type === "number") {
      const token = tokens[pos++];
      node = { type: "number", kind: token.kind, text: token.text, value: token.value };
    } else {
      throw new Error("Ekspresinya belum lengkap bro. Cek angka dan tanda hitungnya.");
    }

    while (peek()?.type === "%") {
      if (!allowPercent) {
        throw new Error("Tulisan persennya ambigu bro. Tulis (1/2)% kalau maksudnya setengah persen, atau 1 : 2% kalau maksudnya 1 dibagi 2%.");
      }
      if (node.type === "number" && node.kind === "mixed") {
        throw new Error("Persen pecahan campuran tulis dengan kurung bro, contoh: (1 1/2)%.");
      }
      pos++;
      node = { type: "percent", child: node };
    }
    return node;
  }

  function parseSignedPrimary(allowPercent = true) {
    if (take("+")) return parsePrimary(allowPercent);
    if (take("-")) return { type: "negate", child: parsePrimary(allowPercent) };
    return parsePrimary(allowPercent);
  }

  function parseFactor() {
    let node;
    if (take("+")) node = parseFactor();
    else if (take("-")) node = { type: "negate", child: parseFactor() };
    else node = parsePrimary();

    while (take("/")) {
      const denominator = parseSignedPrimary(false);
      node = { type: "binary", operator: "/", left: node, right: denominator };
    }
    return node;
  }

  function parseTerm() {
    let node = parseFactor();
    while (true) {
      if (take("×")) {
        node = { type: "binary", operator: "×", left: node, right: parseFactor() };
      } else if (take(":")) {
        node = { type: "binary", operator: ":", left: node, right: parseFactor() };
      } else if (peek()?.type === "(") {
        // Perkalian implisit yang jelas: 2(3/4) atau (1/2)(1/3).
        node = { type: "binary", operator: "×", left: node, right: parseFactor() };
      } else {
        return node;
      }
    }
  }

  function parseExpression() {
    let node = parseTerm();
    while (true) {
      if (take("+")) node = { type: "binary", operator: "+", left: node, right: parseTerm() };
      else if (take("-")) node = { type: "binary", operator: "-", left: node, right: parseTerm() };
      else return node;
    }
  }

  const ast = parseExpression();
  if (pos !== tokens.length) {
    throw new Error("Ada bagian ekspresi yang tidak terbaca bro. Cek kurung dan tanda hitungnya.");
  }
  return ast;
}

function guardFractionSize(value) {
  const simplified = simplifyFraction(value[0], value[1]);
  if (String(absBigInt(simplified[0])).length > 200 || String(simplified[1]).length > 200) {
    throw new Error("Hasilnya terlalu besar untuk dihitung dengan aman bro. Coba ekspresi yang lebih sederhana.");
  }
  return simplified;
}

function expressionNodeText(node) {
  if (node.type === "number") return node.text;
  if (node.type === "group") return `(${expressionNodeText(node.child)})`;
  if (node.type === "percent") {
    const child = node.child.type === "group" ? expressionNodeText(node.child) : expressionNodeText(node.child);
    return `${child}%`;
  }
  if (node.type === "negate") {
    const child = expressionNodeText(node.child);
    return node.child.type === "binary" ? `-(${child})` : `-${child}`;
  }
  const left = node.left.type === "binary" && (node.operator === "×" || node.operator === ":" || node.operator === "/")
    ? `(${expressionNodeText(node.left)})`
    : expressionNodeText(node.left);
  const right = node.right.type === "binary"
    ? `(${expressionNodeText(node.right)})`
    : expressionNodeText(node.right);
  return `${left} ${node.operator} ${right}`;
}

function evaluateFractionExpression(node, steps) {
  if (node.type === "number") {
    if (node.kind === "mixed") {
      steps.push(`${node.text} = ${formatFraction(node.value[0], node.value[1])}`);
    }
    return node.value;
  }
  if (node.type === "group") return evaluateFractionExpression(node.child, steps);
  if (node.type === "negate") {
    const value = evaluateFractionExpression(node.child, steps);
    return guardFractionSize([-value[0], value[1]]);
  }
  if (node.type === "percent") {
    const value = evaluateFractionExpression(node.child, steps);
    const result = guardFractionSize([value[0], value[1] * 100n]);
    steps.push(`${expressionNodeText(node)} = ${formatFraction(result[0], result[1])}`);
    return result;
  }

  const left = evaluateFractionExpression(node.left, steps);
  const right = evaluateFractionExpression(node.right, steps);
  let raw;
  if (node.operator === "+") raw = [left[0] * right[1] + right[0] * left[1], left[1] * right[1]];
  else if (node.operator === "-") raw = [left[0] * right[1] - right[0] * left[1], left[1] * right[1]];
  else if (node.operator === "×") raw = [left[0] * right[0], left[1] * right[1]];
  else {
    if (right[0] === 0n) throw new Error("Tidak bisa dibagi 0 bro.");
    raw = [left[0] * right[1], left[1] * right[0]];
  }

  const result = guardFractionSize(raw);
  const leftText = formatFraction(left[0], left[1]);
  const rightText = formatFraction(right[0], right[1]);
  const rawText = raw[1] === 1n ? `${raw[0]}` : `${raw[0]}/${raw[1]}`;
  const resultText = formatFraction(result[0], result[1]);
  const step = rawText !== resultText
    ? `${leftText} ${node.operator} ${rightText} = ${rawText} = ${resultText}`
    : `${leftText} ${node.operator} ${rightText} = ${resultText}`;
  const trivialFraction = node.operator === "/" && left[1] === 1n && right[1] === 1n && rawText === resultText;
  if (!trivialFraction && !steps.includes(step)) steps.push(step);
  return result;
}

function calculateFractionExpression(state) {
  const ast = parseFractionExpression(state.input);
  const steps = [];
  const result = evaluateFractionExpression(ast, steps);
  const uniqueSteps = [...new Set(steps)];

  showFractionResult("success", `
    <strong>${escapeAttribute(state.input.trim())} = ${formatMixedFraction(result[0], result[1])}</strong>
    <details open><summary>Lihat cara ngitungnya</summary>
      <p>Urutan hitung: kurung dulu, lalu kali/bagi, terakhir tambah/kurang.</p>
      ${uniqueSteps.map((step) => `<p>${escapeAttribute(step)}</p>`).join("")}
      <p>${fractionDetail(result[0], result[1])}</p>
    </details>`);
}

function calculateFraction() {
  captureFractionState();
  const state = fractionState[activeFractionMode];
  try {
    if (activeFractionMode === "Operasi") calculateFractionOperation(state);
    else if (activeFractionMode === "Sederhana") calculateFractionSimplify(state);
    else if (activeFractionMode === "Des/%→Pec") {
      if (state.tab === "bulk") calculateDecimalToFractionBulk(state);
      else calculateDecimalToFraction(state);
    }
    else if (activeFractionMode === "Pec→Des") {
      if (state.tab === "bulk") calculateFractionToDecimalBulk(state);
      else calculateFractionToDecimal(state);
    }
    else if (activeFractionMode === "Banding") calculateFractionCompare(state);
    else if (activeFractionMode === "Senilai/x") calculateFractionEquivalent(state);
    else if (activeFractionMode === "Dari Jumlah") calculateFractionOfTotal(state);
    else calculateFractionExpression(state);
  } catch (error) {
    showFractionResult("error", error.message || "Hitungan pecahannya belum valid bro.");
  }
}

export const halamanHitungNilai = {
  render(container) {
    pageContainer = container;
    renderValueCalculator();
  },
  onClick(event) {
    const action = event.target.closest("[data-action]");
    if (action) {
      if (action.dataset.action === "calculate-average") calculateAverage();
      else if (action.dataset.action === "calculate-target") calculateTarget();
      else if (action.dataset.action === "calculate-percent") calculatePercent();
      else if (action.dataset.action === "calculate-fraction") calculateFraction();
    }

    const tab = event.target.closest("[data-grade-tab]");
    if (tab) {
      captureCurrentState();
      activeGradeTab = tab.dataset.gradeTab;
      renderAveragePanel();
    }

    const expressionSymbol = event.target.closest("[data-expression-symbol]");
    if (expressionSymbol) {
      const input = document.getElementById("fraction-input");
      if (input) {
        const start = input.selectionStart ?? input.value.length;
        const end = input.selectionEnd ?? input.value.length;
        const symbol = expressionSymbol.dataset.expressionSymbol;
        const before = input.value.slice(0, start);
        const after = input.value.slice(end);
        let insertion = symbol;
        if (["+", "-", "×", ":"].includes(symbol)) {
          const beforeTrimmed = before.trimEnd();
          const needsLeadingSpace = beforeTrimmed && !before.endsWith(" ") && !beforeTrimmed.endsWith("(");
          const needsTrailingSpace = !after.startsWith(" ");
          insertion = `${needsLeadingSpace ? " " : ""}${symbol}${needsTrailingSpace ? " " : ""}`;
        }
        input.value = `${before}${insertion}${after}`;
        input.focus();
        input.setSelectionRange(start + insertion.length, start + insertion.length);
        captureFractionState();
      }
    }

    const expressionExample = event.target.closest("[data-expression-example]");
    if (expressionExample) {
      const input = document.getElementById("fraction-input");
      if (input) {
        input.value = expressionExample.dataset.expressionExample;
        input.focus();
        captureFractionState();
      }
    }

    const fractionDecimalTab = event.target.closest("[data-fraction-decimal-tab]");
    if (fractionDecimalTab) {
      captureFractionState();
      fractionState[activeFractionMode].tab = fractionDecimalTab.dataset.fractionDecimalTab;
      renderFractionPanel();
    }
  },
  onChange(event) {
    if (event.target.id === "valueType") {
      captureCurrentState();
      activeValueType = event.target.value;
      renderValuePanel();
    } else if (event.target.id === "percentMode") {
      capturePercentState();
      activePercentMode = event.target.value;
      renderPercentPanel();
    } else if (event.target.id === "fractionMode") {
      captureFractionState();
      activeFractionMode = event.target.value;
      renderFractionPanel();
    } else {
      captureCurrentState();
    }
  },
  onInput() {
    captureCurrentState();
  }
};
