import { field } from "../../core/ui.js";
import {
  escapeAttribute,
  formatIndonesianNumber,
  parseIndonesianNumber,
  savedResult
} from "./shared.js";

const MAX_STATISTICS_DATA = 1000;

const statisticsState = {
  data: "70; 80; 80; 90; 100",
  result: { type: "", html: "" }
};

export function captureState() {
  const input = document.getElementById("statisticsData");
  if (input) statisticsState.data = input.value;
}

export function renderPanel() {
  const panel = document.getElementById("valuePanel");
  panel.innerHTML = `
    <h2>📊 Hitung Nilai Statistik</h2>
    <p>Masukkan banyak data sekaligus untuk melihat rata-rata, median, modus, kuartil, dan sebaran datanya.</p>
    ${field("Data", `<textarea id="statisticsData" name="statisticsData" rows="4" autocomplete="off">${escapeAttribute(statisticsState.data)}</textarea>`)}
    <p class="caption">Pisahkan data dengan titik koma, spasi, enter, atau koma + spasi. Desimal ditulis dengan koma, misalnya 2,5. Maksimal ${formatIndonesianNumber(MAX_STATISTICS_DATA, 0)} data.</p>
    <button class="primary-button" type="button" data-action="calculate-statistics">Hitung Statistik</button>
    <div id="statisticsResult">${savedResult(statisticsState.result)}</div>`;
}

function showStatisticsResult(type, html) {
  statisticsState.result = { type, html };
  document.getElementById("statisticsResult").innerHTML = savedResult(statisticsState.result);
}

function metric(label, value) {
  return `<div class="metric"><span class="metric-label">${label}</span><span class="metric-value">${value}</span></div>`;
}

function parseStatisticsData(rawData) {
  const tokens = rawData
    .replace(/,\s+/g, ";")
    .split(/[;\s]+/)
    .map((token) => token.trim())
    .filter(Boolean);

  if (tokens.length === 0) return { values: [], invalidToken: "" };
  if (tokens.length > MAX_STATISTICS_DATA) return { values: [], invalidToken: "", tooMany: true };

  const values = [];
  for (const token of tokens) {
    const value = parseIndonesianNumber(token);
    if (!Number.isFinite(value)) return { values: [], invalidToken: token };
    values.push(value);
  }
  return { values, invalidToken: "" };
}

function kahanSum(values) {
  let sum = 0;
  let correction = 0;
  for (const value of values) {
    const adjusted = value - correction;
    const nextSum = sum + adjusted;
    correction = (nextSum - sum) - adjusted;
    sum = nextSum;
  }
  return sum;
}

function medianOf(sortedValues) {
  const middle = Math.floor(sortedValues.length / 2);
  if (sortedValues.length % 2 === 1) return sortedValues[middle];
  // Bagi dulu agar dua angka sangat besar tidak overflow saat dijumlah.
  return sortedValues[middle - 1] / 2 + sortedValues[middle] / 2;
}

function quartilesOf(sortedValues) {
  if (sortedValues.length === 1) {
    return { first: sortedValues[0], third: sortedValues[0] };
  }
  const middle = Math.floor(sortedValues.length / 2);
  const lowerHalf = sortedValues.slice(0, middle);
  const upperHalf = sortedValues.length % 2 === 1
    ? sortedValues.slice(middle + 1)
    : sortedValues.slice(middle);
  return {
    first: medianOf(lowerHalf),
    third: medianOf(upperHalf)
  };
}

function calculateStatistics() {
  captureState();
  const parsed = parseStatisticsData(statisticsState.data);

  if (parsed.tooMany) {
    showStatisticsResult("warning", `Datanya kebanyakan bro. Maksimal ${formatIndonesianNumber(MAX_STATISTICS_DATA, 0)} data sekali hitung.`);
    return;
  }
  if (parsed.invalidToken) {
    showStatisticsResult("error", `Ada data yang belum valid bro: <strong>${escapeAttribute(parsed.invalidToken)}</strong>. Periksa lagi penulisannya.`);
    return;
  }
  if (parsed.values.length === 0) {
    showStatisticsResult("warning", "Isi datanya dulu bro.");
    return;
  }

  const values = parsed.values;
  const sorted = [...values].sort((a, b) => a - b);
  const count = values.length;
  const total = kahanSum(values);
  const largestAbsolute = Math.max(...values.map((value) => Math.abs(value)));
  const mean = largestAbsolute === 0
    ? 0
    : kahanSum(values.map((value) => value / largestAbsolute)) / count * largestAbsolute;
  const median = medianOf(sorted);
  const minimum = sorted[0];
  const maximum = sorted[count - 1];
  const range = maximum - minimum;
  const quartiles = quartilesOf(sorted);
  const interquartileRange = quartiles.third - quartiles.first;

  const frequencies = new Map();
  for (const value of values) {
    frequencies.set(value, (frequencies.get(value) || 0) + 1);
  }
  const highestFrequency = Math.max(...frequencies.values());
  const modes = [...frequencies.entries()]
    .filter(([, frequency]) => frequency === highestFrequency)
    .map(([value]) => value)
    .sort((a, b) => a - b);
  const modeText = highestFrequency === 1
    ? "Tidak ada"
    : modes.slice(0, 10).map((value) => formatIndonesianNumber(value)).join("; ") +
      (modes.length > 10 ? `; dan ${formatIndonesianNumber(modes.length - 10, 0)} nilai lain` : "");

  const deviations = values.map((value) => value - mean);
  const largestDeviation = Math.max(...deviations.map((value) => Math.abs(value)));
  const scaledSquaredDifferences = largestDeviation === 0
    ? 0
    : kahanSum(deviations.map((value) => Math.pow(value / largestDeviation, 2)));
  const populationDeviation = largestDeviation * Math.sqrt(scaledSquaredDifferences / count);
  const sampleDeviation = count > 1
    ? largestDeviation * Math.sqrt(scaledSquaredDifferences / (count - 1))
    : null;

  const numericResults = [
    mean,
    median,
    quartiles.first,
    quartiles.third,
    populationDeviation
  ];
  if (!numericResults.every(Number.isFinite)) {
    showStatisticsResult("error", "Datanya terlalu besar untuk dihitung dengan aman bro. Coba angka yang lebih kecil.");
    return;
  }

  const frequencyRows = [...frequencies.entries()]
    .sort(([a], [b]) => a - b)
    .slice(0, 50)
    .map(([value, frequency]) => `
      <div class="conversion-row">
        <span>${formatIndonesianNumber(value)}</span>
        <span>${formatIndonesianNumber(frequency, 0)} kali</span>
        <span>${formatIndonesianNumber(frequency / count * 100, 2)}%</span>
      </div>`)
    .join("");
  const frequencyNote = frequencies.size > 50
    ? `<p class="caption">Tabel frekuensi hanya menampilkan 50 nilai terkecil dari ${formatIndonesianNumber(frequencies.size, 0)} nilai berbeda.</p>`
    : "";
  const sortedPreview = sorted
    .slice(0, 100)
    .map((value) => formatIndonesianNumber(value))
    .join("; ") + (count > 100 ? `; … (${formatIndonesianNumber(count - 100, 0)} data lagi)` : "");

  showStatisticsResult("success", `
    <div class="metrics">
      ${metric("Banyak Data", formatIndonesianNumber(count, 0))}
      ${metric("Jumlah Data", Number.isFinite(total) ? formatIndonesianNumber(total) : "Terlalu besar")}
      ${metric("Rata-rata", formatIndonesianNumber(mean))}
      ${metric("Median (Nilai Tengah)", formatIndonesianNumber(median))}
      ${metric("Modus (Paling Sering)", modeText)}
      ${metric("Frekuensi Modus", highestFrequency === 1 ? "Semua muncul 1 kali" : `${formatIndonesianNumber(highestFrequency, 0)} kali`)}
      ${metric("Nilai Terkecil", formatIndonesianNumber(minimum))}
      ${metric("Nilai Terbesar", formatIndonesianNumber(maximum))}
      ${metric("Rentang", Number.isFinite(range) ? formatIndonesianNumber(range) : "Terlalu besar")}
      ${metric("Kuartil 1 (Q1)", formatIndonesianNumber(quartiles.first))}
      ${metric("Kuartil 3 (Q3)", formatIndonesianNumber(quartiles.third))}
      ${metric("Jangkauan Antarkuartil (IQR)", Number.isFinite(interquartileRange) ? formatIndonesianNumber(interquartileRange) : "Terlalu besar")}
      ${metric("Simpangan Baku Populasi", formatIndonesianNumber(populationDeviation))}
      ${metric("Simpangan Baku Sampel", sampleDeviation === null ? "Perlu minimal 2 data" : Number.isFinite(sampleDeviation) ? formatIndonesianNumber(sampleDeviation) : "Terlalu besar")}
    </div>
    <div class="conversion-table" aria-label="Tabel frekuensi data">
      <div class="conversion-row conversion-head"><span>Nilai</span><span>Frekuensi</span><span>Bagian Data</span></div>
      ${frequencyRows}
    </div>
    ${frequencyNote}
    <details><summary>Lihat data terurut dan cara ngitungnya</summary>
      <p>Data terurut: ${sortedPreview}</p>
      <p>Rata-rata = jumlah data ÷ banyak data${Number.isFinite(total) ? ` = ${formatIndonesianNumber(total)} ÷ ${formatIndonesianNumber(count, 0)}` : ""} = ${formatIndonesianNumber(mean)}.</p>
      <p>Median adalah nilai tengah data terurut. Q1 adalah median separuh bawah dan Q3 median separuh atas; IQR = Q3 − Q1.</p>
      <p>Simpangan baku menunjukkan seberapa jauh data menyebar dari rata-rata. Pakai populasi bila data ini seluruh kelompok, dan sampel bila data ini hanya contoh dari kelompok yang lebih besar.</p>
    </details>`);
}

export function onClick(event) {
  const action = event.target.closest("[data-action]");
  if (action?.dataset.action === "calculate-statistics") calculateStatistics();
}

export function onInput(event) {
  if (event.target.id !== "statisticsData") return;
  statisticsState.result = { type: "", html: "" };
  const result = document.getElementById("statisticsResult");
  if (result) result.innerHTML = "";
}
