"use strict";

const pageContainer = document.getElementById("pageContainer");
const sidebar = document.getElementById("sidebar");
const sidebarResizer = document.getElementById("sidebarResizer");
const collapseSidebarButton = document.getElementById("collapseSidebar");
const expandSidebarButton = document.getElementById("expandSidebar");
const appShell = document.getElementById("appShell");

const TEMPERATURE_UNITS = ["Celcius (°C)", "Fahrenheit (°F)", "Reamur (°R)", "Kelvin (K)"];
const CURRENCIES = ["IDR", "USD", "MYR", "SAR", "JPY", "EUR", "SGD"];

// Semua kategori di bawah memakai patokan dasar yang sama:
// hasil = nilai × faktor satuan asal ÷ faktor satuan tujuan.
const FACTOR_CONVERTERS = {
  "Satuan Panjang": {
    description: `
      <p>Urutan satuan metrik: <strong>km - hm - dam - m - dm - cm - mm</strong></p>
      <p>Setiap turun satu tangga dikali 10. Setiap naik satu tangga dibagi 10.</p>`,
    baseUnit: "meter",
    buttonLabel: "Konversi",
    defaultFrom: "Kilometer (km)",
    defaultTo: "Kilometer (km)",
    factors: {
      "Kilometer (km)": 1000,
      "Hektometer (hm)": 100,
      "Dekameter (dam)": 10,
      "Meter (m)": 1,
      "Desimeter (dm)": 0.1,
      "Centimeter (cm)": 0.01,
      "Milimeter (mm)": 0.001,
      "Mikrometer (µm)": 0.000001,
      "Nanometer (nm)": 0.000000001,
      "Inci / Inch (in)": 0.0254,
      "Kaki / Feet (ft)": 0.3048,
      "Yard (yd)": 0.9144,
      "Mil / Mile (mi)": 1609.344,
      "Mil Laut / Nautical Mile": 1852
    }
  },
  "Satuan Massa / Berat": {
    description: `
      <p>Urutan satuan metrik: <strong>kg - hg - dag - g - dg - cg - mg</strong></p>
      <p>Konversi tambahan: 1 Ton = 1.000 kg. 1 Kwintal = 100 kg. 1 Ons = 100 g.</p>`,
    baseUnit: "gram",
    buttonLabel: "Konversi Massa",
    defaultFrom: "Ton",
    defaultTo: "Ton",
    factors: {
      "Ton": 1000000,
      "Kwintal": 100000,
      "Kilogram (kg)": 1000,
      "Hektogram / Ons (hg)": 100,
      "Dekagram (dag)": 10,
      "Gram (g)": 1,
      "Desigram (dg)": 0.1,
      "Centigram (cg)": 0.01,
      "Miligram (mg)": 0.001,
      "Mikrogram (µg)": 0.000001,
      "Pon / Pound (lb)": 453.59237,
      "Ounce (oz)": 28.349523125,
      "Karats": 0.2
    }
  },
  "Satuan Waktu": {
    description: `
      <p>Urutan satuan waktu: <strong>1 Hari = 24 Jam, 1 Jam = 60 Menit, 1 Menit = 60 Detik</strong></p>
      <p>Untuk Bulan dan Tahun, digunakan patokan: 1 Bulan = 30 Hari, 1 Tahun = 365 Hari. Karena ini perkiraan, 12 Bulan = 360 Hari, jadi tidak persis sama dengan 1 Tahun.</p>`,
    baseUnit: "detik",
    buttonLabel: "Konversi Waktu",
    defaultFrom: "Milidetik (ms)",
    defaultTo: "Milidetik (ms)",
    factors: {
      "Milidetik (ms)": 0.001,
      "Detik (s)": 1,
      "Menit (m)": 60,
      "Jam (h)": 3600,
      "Hari": 86400,
      "Minggu": 604800,
      "Bulan": 2592000,
      "Semester": 15552000,
      "Tahun": 31536000,
      "Windu": 252288000,
      "Dasawarsa": 315360000,
      "Abad": 3153600000,
      "Milenium": 31536000000
    }
  },
  "Satuan Volume": {
    description: `
      <p>Patokan dasarnya mililiter: <strong>1 Liter = 1.000 ml</strong> dan <strong>1 m³ = 1.000 Liter</strong>.</p>
      <p>Gelas (250 ml), Sendok Makan (15 ml), dan Sendok Teh (5 ml) adalah patokan dapur yang dipakai aplikasi.</p>`,
    baseUnit: "mililiter",
    buttonLabel: "Konversi Volume",
    defaultFrom: "Liter (L)",
    defaultTo: "Mililiter (ml)",
    factors: {
      "Mililiter (ml)": 1,
      "Liter (L)": 1000,
      "Meter Kubik (m³)": 1000000,
      "Centimeter Kubik (cm³)": 1,
      "Galon (US)": 3785.411784,
      "Gelas (250 ml)": 250,
      "Sendok Makan (15 ml)": 15,
      "Sendok Teh (5 ml)": 5
    }
  },
  "Satuan Luas": {
    description: `
      <p>Patokan dasarnya meter persegi: <strong>1 Hektar = 10.000 m²</strong> dan <strong>1 Are = 100 m²</strong>.</p>
      <p>Ru/Bata dan Ubin memakai standar lokal aplikasi: <strong>1 Ru/Ubin = 14,0625 m²</strong>.</p>`,
    baseUnit: "meter persegi",
    buttonLabel: "Konversi Luas",
    defaultFrom: "Hektar (ha)",
    defaultTo: "Meter Persegi (m²)",
    factors: {
      "Meter Persegi (m²)": 1,
      "Centimeter Persegi (cm²)": 0.0001,
      "Kilometer Persegi (km²)": 1000000,
      "Hektar (ha)": 10000,
      "Are (a)": 100,
      "Ru / Bata (Jatim)": 14.0625,
      "Ubin (Jatim)": 14.0625
    }
  },
  "Satuan Kecepatan": {
    description: `
      <p>Patokan dasarnya meter/detik. Contoh: <strong>60 km/jam = 16,67 m/detik</strong>.</p>
      <p>1 mph = 1,609344 km/jam dan 1 Knot = 1 mil laut/jam.</p>`,
    baseUnit: "meter/detik",
    buttonLabel: "Konversi Kecepatan",
    defaultFrom: "Kilometer / Jam (km/jam)",
    defaultTo: "Meter / Detik (m/detik)",
    factors: {
      "Kilometer / Jam (km/jam)": 1000 / 3600,
      "Meter / Detik (m/detik)": 1,
      "Mil / Jam (mph)": 0.44704,
      "Knot": 1852 / 3600,
      "Kaki / Detik (ft/s)": 0.3048
    }
  },
  "Satuan Kuota": {
    description: `
      <p>Ukuran data atau kuota umumnya ditulis dalam Byte (MB, GB), sedangkan kecepatan internet umumnya dalam bit per detik (Mbps). <strong>1 Byte = 8 Bit</strong>, jadi <strong>8 Mbps = 1 MB/detik</strong>.</p>
      <p>KB, MB, GB, TB, dan PB memakai patokan desimal (1 GB = 1.000 MB). KiB, MiB, GiB, dan TiB memakai patokan biner (1 GiB = 1.024 MiB).</p>
      <p>Sebagian aplikasi menampilkan label GB, tetapi menghitungnya sebagai GiB. Di RumusKilat keduanya dibedakan: <strong>1 GB desimal = 0,931 GiB</strong>.</p>`,
    baseUnit: "Byte",
    buttonLabel: "Konversi Kuota",
    defaultValue: 1000,
    defaultFrom: "Megabyte (MB, desimal)",
    defaultTo: "Gigabyte (GB, desimal)",
    factors: {
      "Bit (b)": 0.125,
      "Kilobit (Kb, desimal)": 125,
      "Megabit (Mb, desimal)": 125000,
      "Gigabit (Gb, desimal)": 125000000,
      "Byte (B)": 1,
      "Kilobyte (KB, desimal)": 1000,
      "Megabyte (MB, desimal)": 1000000,
      "Gigabyte (GB, desimal)": 1000000000,
      "Terabyte (TB, desimal)": 1000000000000,
      "Petabyte (PB, desimal)": 1000000000000000,
      "Kibibyte (KiB, biner)": 1024,
      "Mebibyte (MiB, biner)": 1048576,
      "Gibibyte (GiB, biner)": 1073741824,
      "Tebibyte (TiB, biner)": 1099511627776
    }
  },
  "Satuan Jumlah": {
    description: `
      <p>Patokan dasarnya buah: <strong>1 Lusin = 12 Buah</strong>, <strong>1 Kodi = 20 Buah</strong>, dan <strong>1 Gross = 144 Buah</strong>.</p>
      <p>1 Rim (Kertas) = 500 lembar.</p>`,
    baseUnit: "buah",
    buttonLabel: "Konversi Jumlah",
    defaultFrom: "Buah",
    defaultTo: "Lusin",
    factors: {
      "Buah": 1,
      "Pasang": 2,
      "Lusin": 12,
      "Kodi": 20,
      "Gross": 144,
      "Rim (Kertas)": 500
    }
  }
};

const CONVERTER_TYPES = [
  "Satuan Panjang",
  "Satuan Massa / Berat",
  "Satuan Suhu",
  "Satuan Waktu",
  "Satuan Volume",
  "Satuan Luas",
  "Satuan Kecepatan",
  "Satuan Kuota",
  "Satuan Jumlah"
];

let activePage = "Beranda";
let activeGradeTab = "average";
let activeInternetMode = "Kecepatan Internet ke MB/detik";

function optionList(values, selected) {
  return values.map((value) => `<option value="${value}"${value === selected ? " selected" : ""}>${value}</option>`).join("");
}

function field(label, control, extraClass = "") {
  return `<div class="field ${extraClass}"><label>${label}</label>${control}</div>`;
}

function numberInput(id, label, value, options = {}) {
  const min = options.min !== undefined ? ` min="${options.min}"` : "";
  const max = options.max !== undefined ? ` max="${options.max}"` : "";
  const step = options.step !== undefined ? options.step : "any";
  return field(label, `<input id="${id}" name="${id}" type="number" value="${value}" step="${step}"${min}${max}>`);
}

function selectInput(id, label, values, selected) {
  return field(label, `<select id="${id}" name="${id}">${optionList(values, selected)}</select>`);
}

function resultBox(id) {
  return `<div class="result" id="${id}" aria-live="polite"></div>`;
}

function showResult(id, type, html) {
  const output = document.getElementById(id);
  if (!output) return;
  output.className = `result ${type}`;
  output.innerHTML = html;
}

function clearResult(id) {
  const output = document.getElementById(id);
  if (output) {
    output.className = "result";
    output.textContent = "";
  }
}

function addBalloons(id) {
  const output = document.getElementById(id);
  if (!output) return;
  output.querySelector(".balloon-effect")?.remove();
  const effect = document.createElement("div");
  effect.className = "balloon-effect";
  effect.setAttribute("aria-hidden", "true");
  ["#F87171", "#FBBF24", "#34D399", "#60A5FA", "#C084FC"].forEach((color, index) => {
    const balloon = document.createElement("span");
    balloon.className = "balloon";
    balloon.style.setProperty("--balloon-color", color);
    balloon.style.left = `${72 + index * 5}%`;
    balloon.style.animationDelay = `${index * 100}ms`;
    effect.appendChild(balloon);
  });
  output.appendChild(effect);
  setTimeout(() => effect.remove(), 3300);
}

function formatNumber(value) {
  if (!Number.isFinite(value)) return String(value);
  if (Number.isInteger(value)) return String(value);
  return String(Number(value.toFixed(4)));
}

function formatFixed(value, digits) {
  return value.toFixed(digits);
}

function formatGrouped(value, digits = 0) {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  }).format(value);
}

function formatConverterNumber(value) {
  if (!Number.isFinite(value)) return String(value);
  if (value === 0) return "0";
  const absolute = Math.abs(value);
  if (absolute >= 1e15 || absolute < 1e-6) {
    return value.toExponential(6)
      .replace(/\.?0+e/, "e")
      .replace(".", ",");
  }
  return new Intl.NumberFormat("id-ID", {
    maximumSignificantDigits: 10
  }).format(value);
}

function currentNumber(id) {
  return Number(document.getElementById(id).value);
}

function renderHome() {
  pageContainer.innerHTML = `
    <section class="welcome-card">
      <div class="welcome-eyebrow">Belajar dan berhitung lebih mudah</div>
      <h1>Selamat datang di RumusKilat ⚡</h1>
      <p>Pilih materi matematika atau perkakas harian dari menu di sebelah kiri. Semua fitur tersedia dalam satu tempat.</p>
    </section>`;
}

function renderArithmetic() {
  pageContainer.innerHTML = `
    <h1 class="page-title">1. Aritmatika - Hitung Dasar</h1>
    <p class="page-intro">Tambah, Kurang, Kali, Bagi. Pondasi semua matematika.</p>
    <section class="panel">
      <div class="field-grid">
        ${numberInput("arithA", "Angka Pertama", 0, { step: "0.0001" })}
        ${numberInput("arithB", "Angka Kedua", 0, { step: "0.0001" })}
      </div>
      ${selectInput("arithOperation", "Pilih Operasi", ["Tambah (+)", "Kurang (-)", "Kali (×)", "Bagi (÷)", "Sisa Bagi (%)", "Pangkat (^)"], "Tambah (+)")}
      <button class="primary-button" type="button" data-action="calculate-arithmetic">Hitung</button>
      ${resultBox("arithmeticResult")}
    </section>
    <hr class="divider">
    <h2>Contoh Situbondo</h2>
    <ul>
      <li><strong>Tambah:</strong> 2 kg + 3 kg = 5 kg beras</li>
      <li><strong>Kurang:</strong> 100.000 - 50.000 = 50.000 sisa uang</li>
      <li><strong>Kali:</strong> 3 kg × 14.000 = 42.000</li>
      <li><strong>Bagi:</strong> 150 km ÷ 50 km/jam = 3 jam ke Surabaya</li>
    </ul>`;
}

function calculateArithmetic() {
  const a = currentNumber("arithA");
  const b = currentNumber("arithB");
  const operation = document.getElementById("arithOperation").value;
  const operations = {
    "Tambah (+)": { symbol: "+", calculate: () => a + b },
    "Kurang (-)": { symbol: "-", calculate: () => a - b },
    "Kali (×)": { symbol: "×", calculate: () => a * b },
    "Bagi (÷)": { symbol: "÷", calculate: () => b === 0 ? null : a / b },
    "Sisa Bagi (%)": {
      symbol: "%",
      calculate: () => {
        if (b === 0) return null;
        const remainder = a % b;
        return remainder !== 0 && Math.sign(remainder) !== Math.sign(b) ? remainder + b : remainder;
      }
    },
    "Pangkat (^)": { symbol: "^", calculate: () => Math.abs(b) > 100 ? null : a ** b }
  };
  const selected = operations[operation];
  const answer = selected.calculate();
  if (answer === null) {
    const message = operation === "Bagi (÷)" || operation === "Sisa Bagi (%)"
      ? "⛔ Tidak bisa dibagi 0. Dalam matematika, pembagian dengan 0 tidak terdefinisi."
      : "⛔ Pangkat terlalu besar (maksimal 100) untuk keamanan.";
    showResult("arithmeticResult", "error", message);
    return;
  }
  if (!Number.isFinite(answer)) {
    showResult("arithmeticResult", "error", "⛔ Operasi ini tidak menghasilkan angka yang dapat ditampilkan.");
    return;
  }
  const expression = `${formatNumber(a)} ${selected.symbol} ${formatNumber(b)}`;
  const formattedAnswer = formatNumber(answer);
  showResult("arithmeticResult", "success", `
    <strong>Hasil: ${expression} = ${formattedAnswer}</strong>
    <details><summary>Lihat Cara Hitung</summary>
      <p>Rumus: ${expression}</p>
      <p>Hasil akhir: <strong>${formattedAnswer}</strong></p>
    </details>`);
}

function renderGeometry() {
  pageContainer.innerHTML = `
    <h1 class="page-title">📐 Geometri</h1>
    <p class="page-intro">Hitung luas dan keliling. Biar gampang, pakai contoh Situbondo saja.</p>
    ${selectInput("geometryShape", "Pilih Bangun:", ["Persegi", "Persegi Panjang", "Segitiga", "Lingkaran"], "Persegi")}
    <section id="geometryFields" class="panel"></section>`;
  renderGeometryFields();
}

function renderGeometryFields() {
  const shape = document.getElementById("geometryShape").value;
  const panel = document.getElementById("geometryFields");
  if (shape === "Persegi") {
    panel.innerHTML = `
      <h2>⬛ Persegi</h2>
      ${numberInput("squareSide", "Sisi (meter):", 5)}
      <div id="geometryResult" class="result success"></div>
      <p class="result info">Contoh: Tanah di Panji ukurannya 5m x 5m, luasnya 25 m².</p>`;
  } else if (shape === "Persegi Panjang") {
    panel.innerHTML = `
      <h2>▭ Persegi Panjang</h2>
      <div class="field-grid">
        ${numberInput("rectangleLength", "Panjang (meter):", 10)}
        ${numberInput("rectangleWidth", "Lebar (meter):", 5)}
      </div>
      <div id="geometryResult" class="result success"></div>
      <p class="result info">Contoh: Lapangan Pasar Situbondo 10m x 5m, luasnya 50 m².</p>`;
  } else if (shape === "Segitiga") {
    panel.innerHTML = `
      <h2>🔺 Segitiga</h2>
      <div class="field-grid">
        ${numberInput("triangleBase", "Alas (meter):", 6)}
        ${numberInput("triangleHeight", "Tinggi (meter):", 4)}
      </div>
      <div id="geometryResult" class="result success"></div>
      <p class="result info">Contoh: Atap warung di Pantai Pasir Putih bentuk segitiga, alas 6m tinggi 4m, luas 12 m².</p>`;
  } else {
    panel.innerHTML = `
      <h2>⚪ Lingkaran</h2>
      ${numberInput("circleRadius", "Jari-jari (meter):", 7)}
      <div id="geometryResult" class="result success"></div>
      <p class="result info">Contoh: Kolam ikan di Besuki jari-jari 7m, luasnya 153.94 m².</p>`;
  }
  updateGeometry();
}

function updateGeometry() {
  const shapeSelect = document.getElementById("geometryShape");
  const output = document.getElementById("geometryResult");
  if (!shapeSelect || !output) return;
  let result;
  if (shapeSelect.value === "Persegi") {
    const side = currentNumber("squareSide");
    result = `Luas: ${side * side} m² | Keliling: ${4 * side} m`;
  } else if (shapeSelect.value === "Persegi Panjang") {
    const length = currentNumber("rectangleLength");
    const width = currentNumber("rectangleWidth");
    result = `Luas: ${length * width} m² | Keliling: ${2 * (length + width)} m`;
  } else if (shapeSelect.value === "Segitiga") {
    result = `Luas: ${0.5 * currentNumber("triangleBase") * currentNumber("triangleHeight")} m²`;
  } else {
    const radius = currentNumber("circleRadius");
    result = `Luas: ${formatFixed(Math.PI * radius * radius, 2)} m² | Keliling: ${formatFixed(2 * Math.PI * radius, 2)} m`;
  }
  output.textContent = result;
}

function renderUnitConverter() {
  pageContainer.innerHTML = `
    <h1 class="page-title">Konverter Satuan</h1>
    <p class="page-intro">Konversi satuan panjang, massa, suhu, waktu, volume, luas, kecepatan, kuota, dan jumlah dengan cepat dan akurat.</p>
    ${selectInput("converterType", "Pilih Konverter", CONVERTER_TYPES, "Satuan Panjang")}
    <section class="panel" id="converterPanel"></section>`;
  renderConverterFields();
}

function renderConverterFields() {
  const type = document.getElementById("converterType").value;
  const panel = document.getElementById("converterPanel");

  if (type === "Satuan Suhu") {
    panel.innerHTML = `
      <h2>Satuan Suhu</h2>
      <p>Satuan suhu yang umum digunakan: <strong>Celcius (°C), Fahrenheit (°F), Reamur (°R), Kelvin (K)</strong></p>
      <p><strong>Rumus patokan:</strong> Semua suhu diubah dulu ke Celcius, lalu diubah ke tujuan.</p>
      <ul><li>Celcius ke Fahrenheit: (°C x 9/5) + 32</li><li>Celcius ke Reamur: °C x 4/5</li><li>Celcius ke Kelvin: °C + 273,15</li></ul>
      ${numberInput("temperatureValue", "Nilai Suhu", 0)}
      <div class="field-grid">
        ${selectInput("temperatureFrom", "Dari", TEMPERATURE_UNITS, TEMPERATURE_UNITS[0])}
        ${selectInput("temperatureTo", "Ke", TEMPERATURE_UNITS, TEMPERATURE_UNITS[0])}
      </div>
      <button class="primary-button" type="button" data-action="convert-temperature">Konversi Suhu</button>
      ${resultBox("unitResult")}`;
    return;
  }

  const converter = FACTOR_CONVERTERS[type];
  const units = Object.keys(converter.factors);
  panel.innerHTML = `
    <h2>${type}</h2>
    ${converter.description}
    ${numberInput("converterValue", "Nilai", converter.defaultValue ?? 1, { min: 0 })}
    <div class="field-grid">
      ${selectInput("converterFrom", "Dari", units, converter.defaultFrom)}
      ${selectInput("converterTo", "Ke", units, converter.defaultTo)}
    </div>
    <button class="primary-button" type="button" data-action="convert-factor" data-converter="${type}">${converter.buttonLabel}</button>
    ${resultBox("unitResult")}`;
}

function convertFactor(type) {
  const converter = FACTOR_CONVERTERS[type];
  const rawValue = document.getElementById("converterValue").value.trim();
  const value = Number(rawValue);
  const from = document.getElementById("converterFrom").value;
  const to = document.getElementById("converterTo").value;

  if (!converter || rawValue === "" || !Number.isFinite(value) || value < 0) {
    showResult("unitResult", "error", "Isi nilai yang valid dan tidak negatif bro.");
    return;
  }

  const answer = value * converter.factors[from] / converter.factors[to];
  if (!Number.isFinite(answer)) {
    showResult("unitResult", "error", "Hasilnya terlalu besar untuk ditampilkan bro. Coba nilai yang lebih kecil.");
    return;
  }

  showResult("unitResult", "success", `
    <strong>${formatConverterNumber(value)} ${from} = ${formatConverterNumber(answer)} ${to}</strong>
    <p class="caption">Penjelasan: ${formatConverterNumber(value)} ${from} diubah dulu ke ${converter.baseUnit}, lalu diubah ke ${to}.</p>`);
}

function toCelsius(value, unit) {
  if (unit === "Celcius (°C)") return value;
  if (unit === "Fahrenheit (°F)") return (value - 32) * 5 / 9;
  if (unit === "Reamur (°R)") return value * 5 / 4;
  if (unit === "Kelvin (K)") return value - 273.15;
  return undefined;
}

function fromCelsius(value, unit) {
  if (unit === "Celcius (°C)") return value;
  if (unit === "Fahrenheit (°F)") return (value * 9 / 5) + 32;
  if (unit === "Reamur (°R)") return value * 4 / 5;
  if (unit === "Kelvin (K)") return value + 273.15;
  return undefined;
}

function convertTemperature() {
  const value = currentNumber("temperatureValue");
  const from = document.getElementById("temperatureFrom").value;
  const to = document.getElementById("temperatureTo").value;
  const answer = fromCelsius(toCelsius(value, from), to);
  const belowAbsoluteZero = to === "Kelvin (K)" && answer < 0;
  showResult("unitResult", belowAbsoluteZero ? "warning" : "success",
    `${value} ${from} = ${formatFixed(answer, 2)} ${to}${belowAbsoluteZero ? "<p>Perhatian: Suhu Kelvin tidak bisa di bawah 0 K (nol mutlak).</p>" : ""}`);
}

function renderCurrencyConverter() {
  pageContainer.innerHTML = `
    <h1 class="page-title">💱 Konverter Uang - Kurs Live</h1>
    <p class="page-intro">Kurs resmi dari Bank Sentral, bukan angka paten.</p>
    ${numberInput("currencyValue", "Masukkan Nominal:", 100000, { min: 0 })}
    <div class="field-grid">
      ${selectInput("currencyFrom", "Dari:", CURRENCIES, "IDR")}
      ${selectInput("currencyTo", "Ke:", CURRENCIES, "IDR")}
    </div>
    <button class="primary-button" type="button" data-action="convert-currency">Konversi 🔄</button>
    ${resultBox("currencyResult")}`;
}

async function fetchWithTimeout(url, timeoutMs) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal });
    return await response.json();
  } finally {
    clearTimeout(timeoutId);
  }
}

async function getCurrencyRate(from, to) {
  try {
    const data = await fetchWithTimeout(`https://api.frankfurter.dev/v2/rate/${from.toLowerCase()}/${to.toLowerCase()}`, 5000);
    if (typeof data.rate !== "number") throw new Error("Frankfurter response tidak memiliki rate.");
    return { rate: data.rate, source: `Live - Frankfurter v2 - Tanggal: ${data.date}` };
  } catch (frankfurterError) {
    try {
      const data = await fetchWithTimeout(`https://open.er-api.com/v6/latest/${from}`, 5000);
      if (typeof data.rates[to] !== "number") throw new Error("ExchangeRate-API response tidak memiliki kurs tujuan.");
      return { rate: data.rates[to], source: "Live - ExchangeRate-API" };
    } catch (fallbackError) {
      return null;
    }
  }
}

async function convertCurrency(button) {
  const value = currentNumber("currencyValue");
  const from = document.getElementById("currencyFrom").value;
  const to = document.getElementById("currencyTo").value;
  button.disabled = true;
  button.textContent = "Mengambil kurs...";
  clearResult("currencyResult");
  try {
    const quote = await getCurrencyRate(from, to);
    if (quote) {
      const answer = value * quote.rate;
      showResult("currencyResult", "success", `
        <h3>${formatGrouped(value)} ${from} = ${formatGrouped(answer, 2)} ${to}</h3>
        <p class="caption">1 ${from} = ${quote.rate} ${to}</p>
        <p class="caption">Sumber: ${quote.source}</p>
        <p class="result info">💡 Kurs ini kurs tengah resmi. Kalau ke money changer di Situbondo, biasanya selisih sedikit karena ada biaya admin. Itu wajar.</p>`);
    } else {
      showResult("currencyResult", "error", "⚠️ Gagal ambil kurs, internet / API lagi down. Coba lagi 1 menit. Jangan pakai angka paten buat transaksi!");
    }
  } catch (error) {
    showResult("currencyResult", "error", `Gagal mengambil kurs: ${error.message}`);
  } finally {
    button.disabled = false;
    button.textContent = "Konversi 🔄";
  }
}

const INTERNET_MODES = [
  "Kecepatan Internet ke MB/detik",
  "Waktu Download File",
  "Bagi WiFi",
  "Kuota Nonton/Zoom/Game",
  "Kuota Habis Berapa Hari"
];

// Semua kecepatan dihitung lewat Mbps dan semua ukuran file/kuota lewat
// MB/GB desimal, sama seperti patokan ISP/operator dan Satuan Kuota.
const INTERNET_SPEED_FACTORS_TO_MBPS = {
  "Kilobit/detik (Kbps)": 0.001,
  "Megabit/detik (Mbps)": 1,
  "Gigabit/detik (Gbps)": 1000
};

const INTERNET_FILE_FACTORS_TO_MB = {
  "Kilobyte (KB, desimal)": 0.001,
  "Megabyte (MB, desimal)": 1,
  "Gigabyte (GB, desimal)": 1000,
  "Terabyte (TB, desimal)": 1000000
};

const INTERNET_USAGE_PRESETS = {
  "Nonton 480p (~1,5 Mbps)": 1.5,
  "Nonton 720p (~2,5 Mbps)": 2.5,
  "Nonton 1080p (~5 Mbps)": 5,
  "Zoom (~2 Mbps)": 2,
  "Game online (~0,5 Mbps)": 0.5,
  "Lainnya / manual": null
};

function renderInternet() {
  pageContainer.innerHTML = `
    <h1 class="page-title">🌐 Internet &amp; Kuota</h1>
    <p class="page-intro">Hitung kecepatan asli, waktu download, bagi WiFi, dan kuota habis berapa hari.</p>
    ${selectInput("internetMode", "Pilih Hitungan Internet", INTERNET_MODES, activeInternetMode)}
    <section class="panel" id="internetPanel"></section>`;
  renderInternetFields();
}

function internetNote(extra = "") {
  return `<p class="caption">Catatan: MB/GB di halaman ini desimal (1 GB = 1.000 MB), mengikuti patokan ISP/operator. Ukuran file di Windows kadang sebenarnya GiB walaupun labelnya GB, jadi hasil bisa sedikit berbeda. ${extra}</p>`;
}

function renderInternetFields() {
  const mode = document.getElementById("internetMode").value;
  const panel = document.getElementById("internetPanel");
  activeInternetMode = mode;
  const speedUnits = Object.keys(INTERNET_SPEED_FACTORS_TO_MBPS);
  const fileUnits = Object.keys(INTERNET_FILE_FACTORS_TO_MB);
  let fields = "";
  let description = "";
  let note = "";

  // Default contoh sengaja diisi ulang tiap mode agar angka mode sebelumnya
  // tidak terbawa ke label yang artinya berbeda.
  if (mode === "Kecepatan Internet ke MB/detik") {
    description = "Kecepatan internet ditulis dalam bit/detik, sedangkan kecepatan download file biasanya MB/detik. Karena 1 Byte = 8 Bit, Mbps dibagi 8.";
    fields = `<div class="field-grid">
      ${numberInput("internetSpeed", "Kecepatan Internet", 100, { min: 0 })}
      ${selectInput("internetSpeedUnit", "Satuan Kecepatan", speedUnits, "Megabit/detik (Mbps)")}
    </div>`;
    note = internetNote("Hasilnya kecepatan maksimum ideal; kecepatan asli bisa lebih rendah.");
  } else if (mode === "Waktu Download File") {
    description = "Perkirakan lama download dari ukuran file dan kecepatan internet.";
    fields = `<div class="field-grid">
      ${numberInput("internetFileSize", "Ukuran File", 1500, { min: 0 })}
      ${selectInput("internetFileUnit", "Satuan File", fileUnits, "Megabyte (MB, desimal)")}
      ${numberInput("internetSpeed", "Kecepatan Internet", 100, { min: 0 })}
      ${selectInput("internetSpeedUnit", "Satuan Kecepatan", speedUnits, "Megabit/detik (Mbps)")}
    </div>`;
    note = internetNote("Ini waktu minimum ideal bila kecepatan penuh dan stabil; server, WiFi, dan overhead bisa membuat download lebih lama.");
  } else if (mode === "Bagi WiFi") {
    description = "Perkirakan jatah kecepatan tiap orang/HP bila semua memakai WiFi bersamaan.";
    fields = `<div class="field-grid">
      ${numberInput("internetSpeed", "Total Kecepatan WiFi", 100, { min: 0 })}
      ${selectInput("internetSpeedUnit", "Satuan Kecepatan", speedUnits, "Megabit/detik (Mbps)")}
      ${numberInput("internetPeople", "Jumlah Orang/HP", 5, { min: 1, step: 1 })}
    </div>`;
    note = internetNote("Contoh WiFi rumah di Situbondo 100 Mbps dibagi 5 HP. Hasilnya perkiraan terbagi rata; pemakaian asli tiap HP bisa berbeda.");
  } else if (mode === "Kuota Nonton/Zoom/Game") {
    description = "Pilih preset kualitas atau isi kecepatan manual, lalu masukkan lama pemakaian per hari.";
    fields = `<div class="field-grid">
      ${selectInput("internetPreset", "Preset Pemakaian", Object.keys(INTERNET_USAGE_PRESETS), "Nonton 720p (~2,5 Mbps)")}
      ${numberInput("internetUsageSpeed", "Kecepatan Pemakaian (Mbps)", 2.5, { min: 0 })}
      ${numberInput("internetHoursPerDay", "Nonton/Pakai Berapa Jam per Hari?", 2, { min: 0 })}
      ${numberInput("internetTotalQuota", "Total Kuota (GB, desimal) — opsional", "", { min: 0 })}
    </div>`;
    note = internetNote("Preset adalah patokan perkiraan; kualitas adaptif, codec, dan upload Zoom bisa mengubah pemakaian asli. Kosongkan total kuota bila hanya ingin tahu pemakaian per hari.");
  } else {
    description = "Hitung berapa hari kuota bertahan dari pemakaian rata-rata per hari.";
    fields = `<div class="field-grid">
      ${numberInput("internetTotalQuota", "Total Kuota (GB, desimal)", 10, { min: 0 })}
      ${numberInput("internetDailyQuota", "Pemakaian per Hari (GB, desimal)", 1.5, { min: 0 })}
    </div>`;
    note = internetNote("Hasilnya perkiraan bila pemakaian tiap hari sama.");
  }

  panel.innerHTML = `
    <h2>${mode}</h2>
    <p>${description}</p>
    ${fields}
    <button class="primary-button" type="button" data-action="calculate-internet">Hitung Internet</button>
    ${resultBox("internetResult")}
    ${note}`;
}

function internetNumber(id, { optional = false, positive = false, integer = false } = {}) {
  const rawValue = String(document.getElementById(id).value).trim();
  if (rawValue === "") return optional ? null : Number.NaN;
  const value = Number(rawValue);
  if (!Number.isFinite(value) || value < 0 || (positive && value === 0) ||
      (integer && !Number.isInteger(value))) {
    return Number.NaN;
  }
  return value;
}

function internetSpeedMbps() {
  const speed = internetNumber("internetSpeed");
  const unit = document.getElementById("internetSpeedUnit").value;
  return speed * INTERNET_SPEED_FACTORS_TO_MBPS[unit];
}

function formatInternetNumber(value, maximumFractionDigits = 3) {
  if (!Number.isFinite(value)) return String(value);
  if (value === 0) return "0";
  const absolute = Math.abs(value);
  if (absolute >= 1e15 || absolute < 1e-6) {
    return value.toExponential(2)
      .replace(/\.?0+e/, "e")
      .replace(".", ",");
  }
  // Nilai di bawah 1 memakai angka signifikan agar hasil sangat kecil
  // tidak tampil sebagai 0, misalnya 0,000125 MB/detik dari 1 Kbps.
  if (absolute < 0.01 || (absolute < 1 && maximumFractionDigits >= 3)) {
    return new Intl.NumberFormat("id-ID", {
      maximumSignificantDigits: 3
    }).format(value);
  }
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits
  }).format(value);
}

function formatInternetDays(value) {
  if (!Number.isFinite(value)) return String(value);
  if (value === 0) return "0";
  const absolute = Math.abs(value);
  if (absolute >= 1e15 || absolute < 1e-6) {
    return formatInternetNumber(value, 1);
  }
  // Di bawah 0,1 hari, 1 desimal akan menjadi 0,0 dan menyesatkan.
  if (absolute < 0.1) {
    return new Intl.NumberFormat("id-ID", {
      maximumSignificantDigits: 2
    }).format(value);
  }
  return formatInternetNumber(value, 1);
}

function formatInternetDuration(totalSeconds) {
  const seconds = Math.abs(totalSeconds - Math.round(totalSeconds)) < 1e-9
    ? Math.round(totalSeconds)
    : totalSeconds;
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  const parts = [];
  if (days) parts.push(`${formatInternetNumber(days)} hari`);
  if (hours) parts.push(`${formatInternetNumber(hours)} jam`);
  if (minutes) parts.push(`${formatInternetNumber(minutes)} menit`);
  if (remainingSeconds || parts.length === 0) {
    parts.push(`${formatInternetNumber(remainingSeconds, 2)} detik`);
  }
  return parts.join(" ");
}

function showInternetError(message) {
  showResult("internetResult", "error", message);
}

function showInternetResult(main, formula) {
  showResult("internetResult", "success", `
    <strong>${main}</strong>
    <p class="caption">Rumus: ${formula}</p>`);
}

function calculateInternet() {
  const mode = document.getElementById("internetMode").value;

  if (mode === "Kecepatan Internet ke MB/detik") {
    const speed = internetNumber("internetSpeed");
    const unit = document.getElementById("internetSpeedUnit").value;
    const mbps = internetSpeedMbps();
    const megabytesPerSecond = mbps / 8;
    if (!Number.isFinite(speed) || !Number.isFinite(megabytesPerSecond)) {
      showInternetError("Isi kecepatan yang valid dan tidak negatif bro.");
      return;
    }
    showInternetResult(
      `${formatInternetNumber(speed)} ${unit} = ${formatInternetNumber(megabytesPerSecond)} MB/detik`,
      `${formatInternetNumber(mbps)} Mbps ÷ 8 = ${formatInternetNumber(megabytesPerSecond)} MB/detik`);
    return;
  }

  if (mode === "Waktu Download File") {
    const fileSize = internetNumber("internetFileSize");
    const fileUnit = document.getElementById("internetFileUnit").value;
    const speed = internetNumber("internetSpeed", { positive: true });
    const speedUnit = document.getElementById("internetSpeedUnit").value;
    const fileMegabytes = fileSize * INTERNET_FILE_FACTORS_TO_MB[fileUnit];
    const mbps = internetSpeedMbps();
    const seconds = fileMegabytes * 8 / mbps;
    if (!Number.isFinite(fileSize) || !Number.isFinite(speed) ||
        !Number.isFinite(fileMegabytes) || !Number.isFinite(seconds)) {
      showInternetError("Isi ukuran file tidak negatif dan kecepatan lebih dari 0 bro.");
      return;
    }
    showInternetResult(
      `Download ${formatInternetNumber(fileSize)} ${fileUnit} pada ${formatInternetNumber(speed)} ${speedUnit} ≈ ${formatInternetDuration(seconds)}`,
      `${formatInternetNumber(fileMegabytes)} MB × 8 ÷ ${formatInternetNumber(mbps)} Mbps = ${formatInternetNumber(seconds)} detik`);
    return;
  }

  if (mode === "Bagi WiFi") {
    const speed = internetNumber("internetSpeed");
    const speedUnit = document.getElementById("internetSpeedUnit").value;
    const people = internetNumber("internetPeople", { positive: true, integer: true });
    const mbps = internetSpeedMbps();
    const perPersonMbps = mbps / people;
    const perPersonMegabytes = perPersonMbps / 8;
    if (!Number.isFinite(speed) || !Number.isFinite(people) ||
        !Number.isFinite(perPersonMbps) || !Number.isFinite(perPersonMegabytes)) {
      showInternetError("Isi kecepatan tidak negatif dan jumlah orang/HP bilangan bulat lebih dari 0 bro.");
      return;
    }
    showInternetResult(
      `${formatInternetNumber(speed)} ${speedUnit} dibagi ${formatInternetNumber(people)} orang/HP ≈ ${formatInternetNumber(perPersonMbps)} Mbps/orang (${formatInternetNumber(perPersonMegabytes)} MB/detik/orang)`,
      `${formatInternetNumber(mbps)} Mbps ÷ ${formatInternetNumber(people)} = ${formatInternetNumber(perPersonMbps)} Mbps/orang; ÷ 8 = ${formatInternetNumber(perPersonMegabytes)} MB/detik/orang`);
    return;
  }

  if (mode === "Kuota Nonton/Zoom/Game") {
    const preset = document.getElementById("internetPreset").value;
    const usageSpeed = internetNumber("internetUsageSpeed", { positive: true });
    const hoursPerDay = internetNumber("internetHoursPerDay");
    const totalQuota = internetNumber("internetTotalQuota", { optional: true });
    const gigabytesPerDay = usageSpeed * 3600 * hoursPerDay / 8 / 1000;
    const days = totalQuota === null ? null : totalQuota / gigabytesPerDay;
    if (!Number.isFinite(usageSpeed) || !Number.isFinite(hoursPerDay) ||
        Number.isNaN(totalQuota) || !Number.isFinite(gigabytesPerDay) ||
        (days !== null && hoursPerDay > 0 && !Number.isFinite(days))) {
      showInternetError("Isi kecepatan lebih dari 0, jam per hari tidak negatif, dan total kuota tidak negatif atau kosongkan bro.");
      return;
    }
    const quotaText = totalQuota === null
      ? ""
      : hoursPerDay === 0
        ? ` Kuota ${formatInternetNumber(totalQuota)} GB tidak berkurang dari pemakaian ini karena jam per hari 0.`
        : ` Kuota ${formatInternetNumber(totalQuota)} GB habis dalam ≈ ${formatInternetDays(days)} hari.`;
    showInternetResult(
      `${preset} selama ${formatInternetNumber(hoursPerDay)} jam/hari ≈ ${formatInternetNumber(gigabytesPerDay)} GB/hari.${quotaText}`,
      `${formatInternetNumber(usageSpeed)} Mbps × 3.600 × ${formatInternetNumber(hoursPerDay)} jam ÷ 8 ÷ 1.000 = ${formatInternetNumber(gigabytesPerDay)} GB/hari`);
    return;
  }

  const totalQuota = internetNumber("internetTotalQuota");
  const dailyQuota = internetNumber("internetDailyQuota", { positive: true });
  const days = totalQuota / dailyQuota;
  if (!Number.isFinite(totalQuota) || !Number.isFinite(dailyQuota) || !Number.isFinite(days)) {
    showInternetError("Isi total kuota tidak negatif dan pemakaian per hari lebih dari 0 bro.");
    return;
  }
  showInternetResult(
    `Kuota ${formatInternetNumber(totalQuota)} GB dengan pemakaian ${formatInternetNumber(dailyQuota)} GB/hari habis dalam ≈ ${formatInternetDays(days)} hari (${formatInternetDuration(days * 86400)})`,
    `${formatInternetNumber(totalQuota)} GB ÷ ${formatInternetNumber(dailyQuota)} GB/hari = ${formatInternetDays(days)} hari`);
}

function renderDiscountCalculator() {
  pageContainer.innerHTML = `
    <h1 class="page-title">🏷️ Kalkulator Diskon</h1>
    <p class="page-intro">Jangan sampai ketipu diskon palsu. Hitung dulu sebelum bayar!</p>
    ${numberInput("originalPrice", "Harga Awal (Rp):", 150000, { min: 0, step: 1000 })}
    <div class="field">
      <label for="discountPercent">Diskon (%):</label>
      <div class="range-row">
        <input id="discountPercent" type="range" min="0" max="90" value="30" step="1">
        <output class="range-value" id="discountValue">30%</output>
      </div>
    </div>
    <section class="metrics">
      <div class="metric"><span class="metric-label">Kamu Hemat</span><span class="metric-value" id="discountSavings"></span></div>
      <div class="metric"><span class="metric-label">Yang Harus Dibayar</span><span class="metric-value" id="discountFinal"></span></div>
    </section>
    <hr class="divider">
    <div class="result success" id="discountMessage" aria-live="polite"></div>`;
  updateDiscount();
}

function updateDiscount() {
  const price = currentNumber("originalPrice");
  const discount = currentNumber("discountPercent");
  const savings = price * discount / 100;
  const finalPrice = price - savings;
  document.getElementById("discountValue").textContent = `${discount}%`;
  document.getElementById("discountSavings").textContent = `Rp ${formatGrouped(savings)}`;
  document.getElementById("discountFinal").textContent = `Rp ${formatGrouped(finalPrice)}`;
  const message = document.getElementById("discountMessage");
  if (discount >= 50) {
    message.className = "result success celebration";
    message.innerHTML = `Jadi, barang Rp ${formatGrouped(price)} diskon ${discount}% -> Bayar <strong>Rp ${formatGrouped(finalPrice)}</strong> saja!<p>🔥 Wah, diskon gede ini! Gas beli bro!</p>`;
    addBalloons("discountMessage");
  } else {
    message.className = "result success";
    message.innerHTML = `Jadi, barang Rp ${formatGrouped(price)} diskon ${discount}% -> Bayar <strong>Rp ${formatGrouped(finalPrice)}</strong> saja!<p class="result info">💡 Contoh Situbondo: Baju di Toko Panji harga 150rb diskon 30%, bayarnya tinggal 105rb.</p>`;
  }
}

function renderGrades() {
  pageContainer.innerHTML = `
    <h1 class="page-title">🎓 Hitung Nilai</h1>
    <p class="page-intro">Cek rata-rata lu sekarang, terus kejar target lu sampai tercapai!</p>
    <div class="tabs" role="tablist" aria-label="Jenis hitung nilai">
      <button class="tab-button" type="button" role="tab" data-grade-tab="average" aria-selected="${activeGradeTab === "average"}">Hitung Rata-rata</button>
      <button class="tab-button" type="button" role="tab" data-grade-tab="target" aria-selected="${activeGradeTab === "target"}">Kejar Target Nilai</button>
    </div>
    <section class="panel tab-panel" id="averageTab" role="tabpanel"${activeGradeTab !== "average" ? " hidden" : ""}>
      <h2>Rata-rata Nilai Ulangan</h2>
      <p>Masukin semua nilai lu, pisahin pakai koma. Contoh: 70, 85, 90</p>
      ${field("Nilai-nilai lu:", '<input id="averageScores" type="text" value="70, 85, 90, 100">')}
      <button class="primary-button" type="button" data-action="calculate-average">Hitung Rata-rata</button>
      ${resultBox("averageResult")}
    </section>
    <section class="panel tab-panel" id="targetTab" role="tabpanel"${activeGradeTab !== "target" ? " hidden" : ""}>
      <h2>🎯 Kejar Target Nilai</h2>
      <p>Rata-rata lu masih kurang? Hitung di sini, ulangan besok lu harus dapat berapa biar target lu tercapai.</p>
      ${field("Nilai-nilai lu yang sudah ada:", '<input id="targetScores" type="text" value="70, 75, 80">')}
      <div class="field-grid">
        ${numberInput("targetAverage", "Target rata-rata yang lu mau:", 85, { min: 0, max: 100, step: 1 })}
        ${numberInput("remainingTests", "Sisa ulangan yang masih ada:", 1, { min: 1, max: 10, step: 1 })}
      </div>
      <button class="primary-button" type="button" data-action="calculate-target">Hitung Nilai Yang Harus Gw Kejar</button>
      ${resultBox("targetResult")}
    </section>`;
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

function calculateAverage() {
  try {
    const scores = parseScores(document.getElementById("averageScores").value);
    if (scores.length === 0) {
      showResult("averageResult", "warning", "Isi dulu nilainya bro.");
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
    showResult("averageResult", "success", response);
    if (average >= 80) addBalloons("averageResult");
  } catch (error) {
    showResult("averageResult", "error", "Formatnya salah bro, pakai koma ya. Contoh: 70, 85, 90");
  }
}

function calculateTarget() {
  try {
    const scores = parseScores(document.getElementById("targetScores").value);
    if (scores.length === 0) {
      showResult("targetResult", "warning", "Isi dulu nilai lama lu bro.");
      return;
    }
    const target = currentNumber("targetAverage");
    const remaining = currentNumber("remainingTests");
    if (!Number.isInteger(target) || target < 0 || target > 100 ||
        !Number.isInteger(remaining) || remaining < 1 || remaining > 10) {
      showResult("targetResult", "error", "Target harus bilangan bulat 0–100 dan sisa ulangan harus bilangan bulat 1–10.");
      return;
    }
    const oldCount = scores.length;
    const oldTotal = scores.reduce((sum, score) => sum + score, 0);
    const currentAverage = oldTotal / oldCount;
    const neededTotal = target * (oldCount + remaining);
    const totalToReach = neededTotal - oldTotal;
    const neededPerTest = totalToReach / remaining;
    let response = `<p>Rata-rata lu sekarang: <strong>${formatFixed(currentAverage, 2)}</strong> dari ${oldCount} ulangan</p><p>Target lu: <strong>${target}</strong></p><hr class="divider">`;
    if (neededPerTest > 100) {
      response += `<strong>Waduh bro, lu harus dapat rata-rata ${formatFixed(neededPerTest, 2)} di ${remaining} ulangan sisa. Itu sudah di atas 100, mustahil!</strong><p>Solusinya: Turunin dikit target lu, atau minta ulangan tambahan ke guru lu. Jangan nyerah!</p>`;
      showResult("targetResult", "error", response);
    } else if (neededPerTest <= 0) {
      response += `<strong>Selamat bro! Lu sudah lolos target ${target}! Bahkan kalau ulangan besok lu dapat 0 pun, rata-rata lu tetap di atas target.</strong>`;
      showResult("targetResult", "success", response);
      addBalloons("targetResult");
    } else if (neededPerTest > currentAverage) {
      response += `<strong>Lu harus dapat rata-rata ${formatFixed(neededPerTest, 2)} di ${remaining} ulangan yang tersisa!</strong><p>Berarti lu harus naik ${formatFixed(neededPerTest - currentAverage, 2)} poin dari rata-rata lu sekarang. Berat, tapi masih bisa bro!</p>${progressBar(neededPerTest)}`;
      if (neededPerTest >= 90) {
        response += '<p class="result warning">Ini berat banget bro, tapi bukan mustahil. Fokus belajar 1 bab yang paling sering keluar di ulangan!</p>';
      } else {
        response += '<p class="result info">Masih masuk akal! Lu cuma perlu lebih teliti dikit lagi pas ngerjain.</p>';
      }
      showResult("targetResult", "success", response);
    } else {
      response += `<strong>Gampang bro! Lu cuma perlu dapat ${formatFixed(neededPerTest, 2)} saja di ulangan sisa, itu di bawah rata-rata lu sekarang. Santai, lu pasti bisa!</strong>`;
      showResult("targetResult", "success", response);
    }
    const output = document.getElementById("targetResult");
    output.innerHTML += `<details><summary>Lihat cara ngitungnya</summary>
      <p>Total nilai lu sekarang = ${formatGrouped(oldTotal)}</p>
      <p>Total nilai yang dibutuhkan biar rata-rata ${target} = ${target} x (${oldCount} + ${remaining}) = ${formatGrouped(neededTotal)}</p>
      <p>Yang masih harus lu kejar = ${formatGrouped(neededTotal)} - ${formatGrouped(oldTotal)} = ${formatGrouped(totalToReach)}</p>
      <p>Dibagi ${remaining} ulangan sisa = <strong>${formatFixed(neededPerTest, 2)}</strong> per ulangan</p></details>`;
  } catch (error) {
    showResult("targetResult", "error", "Formatnya salah bro, pakai koma ya. Contoh: 70, 75, 80");
  }
}

function renderPage(page) {
  activePage = page;
  document.querySelectorAll(".nav-item[data-page]").forEach((item) => {
    item.classList.toggle("is-active", item.dataset.page === page);
  });
  if (page === "Aritmatika") renderArithmetic();
  else if (page === "Geometri") renderGeometry();
  else if (page === "Konverter Satuan") renderUnitConverter();
  else if (page === "Konverter Uang") renderCurrencyConverter();
  else if (page === "Internet & Kuota") renderInternet();
  else if (page === "Kalkulator Diskon") renderDiscountCalculator();
  else if (page === "Hitung Nilai") renderGrades();
  else renderHome();
}

function setGroupOpen(group, open) {
  group.classList.toggle("open", open);
  group.querySelector(".group-toggle").setAttribute("aria-expanded", String(open));
}

document.querySelectorAll(".group-toggle").forEach((button) => {
  button.addEventListener("click", () => {
    const group = button.closest(".nav-group");
    setGroupOpen(group, !group.classList.contains("open"));
  });
});

document.querySelectorAll(".nav-item[data-page]").forEach((button) => {
  button.addEventListener("click", () => {
    const page = button.dataset.page;
    const group = button.closest(".nav-group");
    document.querySelectorAll(".nav-group").forEach((navGroup) => {
      const opened = navGroup === group;
      setGroupOpen(navGroup, opened);
    });
    renderPage(page);
  });
});

pageContainer.addEventListener("click", (event) => {
  const action = event.target.closest("[data-action]");
  if (action) {
    if (action.dataset.action === "calculate-arithmetic") calculateArithmetic();
    else if (action.dataset.action === "convert-factor") convertFactor(action.dataset.converter);
    else if (action.dataset.action === "convert-temperature") convertTemperature();
    else if (action.dataset.action === "convert-currency") convertCurrency(action);
    else if (action.dataset.action === "calculate-internet") calculateInternet();
    else if (action.dataset.action === "calculate-average") calculateAverage();
    else if (action.dataset.action === "calculate-target") calculateTarget();
  }
  const tab = event.target.closest("[data-grade-tab]");
  if (tab) {
    activeGradeTab = tab.dataset.gradeTab;
    renderGrades();
  }
});

pageContainer.addEventListener("change", (event) => {
  if (event.target.id === "geometryShape") renderGeometryFields();
  if (event.target.id === "converterType") renderConverterFields();
  if (event.target.id === "internetMode") renderInternetFields();
  if (event.target.id === "internetPreset") {
    const presetSpeed = INTERNET_USAGE_PRESETS[event.target.value];
    if (presetSpeed !== null) document.getElementById("internetUsageSpeed").value = presetSpeed;
  }
  if (event.target.id === "squareSide" || event.target.id === "rectangleLength" ||
      event.target.id === "rectangleWidth" || event.target.id === "triangleBase" ||
      event.target.id === "triangleHeight" || event.target.id === "circleRadius") updateGeometry();
  if (event.target.id === "originalPrice" || event.target.id === "discountPercent") updateDiscount();
});

pageContainer.addEventListener("input", (event) => {
  if (event.target.id === "internetUsageSpeed") {
    const preset = document.getElementById("internetPreset");
    if (preset && INTERNET_USAGE_PRESETS[preset.value] !== Number(event.target.value)) {
      preset.value = "Lainnya / manual";
    }
  }
  if (event.target.id === "squareSide" || event.target.id === "rectangleLength" ||
      event.target.id === "rectangleWidth" || event.target.id === "triangleBase" ||
      event.target.id === "triangleHeight" || event.target.id === "circleRadius") updateGeometry();
  if (event.target.id === "originalPrice" || event.target.id === "discountPercent") updateDiscount();
});

collapseSidebarButton.addEventListener("click", () => {
  sidebar.hidden = true;
  sidebarResizer.hidden = true;
  expandSidebarButton.hidden = false;
});

expandSidebarButton.addEventListener("click", () => {
  sidebar.hidden = false;
  sidebarResizer.hidden = false;
  expandSidebarButton.hidden = true;
});

let resizingSidebar = false;
sidebarResizer.addEventListener("mousedown", (event) => {
  if (sidebar.hidden) return;
  resizingSidebar = true;
  sidebarResizer.classList.add("is-resizing");
  document.body.classList.add("dragging");
  event.preventDefault();
});

document.addEventListener("mousemove", (event) => {
  if (!resizingSidebar) return;
  const newWidth = Math.max(200, Math.min(400, event.clientX));
  sidebar.style.flexBasis = `${newWidth}px`;
  sidebar.style.width = `${newWidth}px`;
});

document.addEventListener("mouseup", () => {
  if (!resizingSidebar) return;
  resizingSidebar = false;
  sidebarResizer.classList.remove("is-resizing");
  document.body.classList.remove("dragging");
});

renderPage(activePage);
