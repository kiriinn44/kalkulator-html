import { numberInput, selectInput } from "../../core/ui.js";
import { savedResult } from "./shared.js";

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

let activePercentMode = Object.keys(PERCENT_MODES)[0];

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

export function captureState() {
  const first = document.getElementById("percentFirst");
  const second = document.getElementById("percentSecond");
  if (!first || !second) return;

  percentState[activePercentMode].first = first.value;
  percentState[activePercentMode].second = second.value;
}

export function renderPanel() {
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
  captureState();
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

export function onClick(event) {
  const action = event.target.closest("[data-action]");
  if (action?.dataset.action === "calculate-percent") calculatePercent();
}

export function onChange(event) {
  if (event.target.id !== "percentMode") return false;
  captureState();
  activePercentMode = event.target.value;
  renderPanel();
  return true;
}
