import { numberInput, selectInput, resultBox, showResult, currentNumber } from "../core/ui.js";
import { formatFixed, formatConverterNumber } from "../core/format.js";
import { bukaKalkulatorCepat } from "../core/kalkulator-cepat.js";

let pageContainer;
let hasilKonversiTerakhir = null;
let pixelState = {
  value: 21,
  from: "Centimeter (cm)",
  to: "Piksel (px)",
  dpiPreset: "96",
  customDpi: 300
};

const TEMPERATURE_UNITS = ["Celcius (°C)", "Fahrenheit (°F)", "Reamur (°R)", "Kelvin (K)"];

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

const PIXEL_UNITS = [
  "Milimeter (mm)",
  "Centimeter (cm)",
  "Meter (m)",
  "Inci / Inch (in)",
  "Kaki / Feet (ft)",
  "Piksel (px)"
];

const DPI_OPTIONS = [
  "72",
  "96",
  "150",
  "300",
  "Isi sendiri"
];

const CONVERTER_TYPES = [
  "Satuan Panjang",
  "Satuan Massa / Berat",
  "Satuan Suhu",
  "Satuan Waktu",
  "Satuan Volume",
  "Satuan Luas",
  "Satuan Kecepatan",
  "Satuan Kuota",
  "Satuan Jumlah",
  "Satuan Piksel & Cetak"
];


function capturePixelState() {
  const valueInput = document.getElementById("pixelValue");
  if (!valueInput) return;
  pixelState = {
    value: valueInput.value,
    from: document.getElementById("pixelFrom").value,
    to: document.getElementById("pixelTo").value,
    dpiPreset: document.getElementById("pixelDpiPreset").value,
    customDpi: document.getElementById("pixelCustomDpi")?.value ?? pixelState.customDpi
  };
}

function selectedPixelDpi() {
  return pixelState.dpiPreset === "Isi sendiri"
    ? Number(pixelState.customDpi)
    : Number(pixelState.dpiPreset);
}

function renderPixelConverter(panel) {
  const customDpiField = pixelState.dpiPreset === "Isi sendiri"
    ? numberInput("pixelCustomDpi", "DPI Isi Sendiri", pixelState.customDpi, { min: 1, max: 10000, step: 1 })
    : "";
  panel.innerHTML = `
    <h2>Satuan Piksel &amp; Cetak</h2>
    <p>Piksel tidak punya ukuran tetap. Hasilnya tergantung <strong>DPI</strong>: makin besar DPI, makin banyak piksel untuk ukuran fisik yang sama.</p>
    <p><strong>Patokan umum:</strong> 96 DPI untuk layar/Canva, 150 DPI untuk cetak sedang, dan 300 DPI untuk cetak tajam. Pakai DPI yang sama dengan pengaturan desain atau percetakanmu.</p>
    ${numberInput("pixelValue", "Nilai", pixelState.value, { min: 0 })}
    <div class="field-grid">
      ${selectInput("pixelFrom", "Dari", PIXEL_UNITS, pixelState.from)}
      ${selectInput("pixelTo", "Ke", PIXEL_UNITS, pixelState.to)}
    </div>
    <div class="field-grid">
      ${selectInput("pixelDpiPreset", "DPI", DPI_OPTIONS, pixelState.dpiPreset)}
      ${customDpiField}
    </div>
    <button class="primary-button" type="button" data-action="convert-pixel">Konversi Piksel</button>
    ${resultBox("unitResult")}`;
}

function pixelUnitInInches(unit, dpi) {
  const inches = {
    "Milimeter (mm)": 1 / 25.4,
    "Centimeter (cm)": 1 / 2.54,
    "Meter (m)": 100 / 2.54,
    "Inci / Inch (in)": 1,
    "Kaki / Feet (ft)": 12,
    "Piksel (px)": 1 / dpi
  };
  return inches[unit];
}

function convertPixel() {
  capturePixelState();
  const rawValue = String(pixelState.value).trim();
  const value = Number(rawValue);
  const dpi = selectedPixelDpi();
  const { from, to } = pixelState;

  if (rawValue === "" || !Number.isFinite(value) || value < 0) {
    showResult("unitResult", "error", "Isi nilai yang valid dan tidak negatif bro.");
    return;
  }
  if (!Number.isFinite(dpi) || dpi <= 0 || dpi > 10000) {
    showResult("unitResult", "error", "DPI harus lebih dari 0 dan maksimal 10.000 bro.");
    return;
  }

  const answer = value * pixelUnitInInches(from, dpi) / pixelUnitInInches(to, dpi);
  if (!Number.isFinite(answer)) {
    showResult("unitResult", "error", "Hasilnya terlalu besar untuk ditampilkan bro. Coba nilai atau DPI yang lebih kecil.");
    return;
  }

  const roundedPixel = to === "Piksel (px)" && !Number.isInteger(answer)
    ? `<p class="caption">Untuk ukuran file/desain, bulatkan menjadi <strong>${formatConverterNumber(Math.round(answer))} px</strong>.</p>`
    : "";
  hasilKonversiTerakhir = { nilai: answer, format: "biasa" };
  showResult("unitResult", "success", `
    <strong>${formatConverterNumber(value)} ${from} = ${formatConverterNumber(answer)} ${to}</strong>
    ${roundedPixel}
    <p class="caption">Penjelasan: pada ${formatConverterNumber(dpi)} DPI, 1 inci = ${formatConverterNumber(dpi)} px. Nilai diubah dulu ke inci, lalu ke ${to}.</p>
    <button class="quick-calc-continue" type="button" data-action="continue-calculator">🧮 Hitung lanjut</button>`);
}

function renderUnitConverter() {
  pageContainer.innerHTML = `
    <h1 class="page-title">Konverter Satuan</h1>
    <p class="page-intro">Konversi satuan panjang, massa, suhu, waktu, volume, luas, kecepatan, kuota, jumlah, dan piksel untuk layar/cetak dengan cepat dan akurat.</p>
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

  if (type === "Satuan Piksel & Cetak") {
    renderPixelConverter(panel);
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
  if (type === "Satuan Piksel & Cetak") {
    renderPixelConverter(panel);
    return;
  }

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

  hasilKonversiTerakhir = { nilai: answer, format: "rupiah" };
  showResult("unitResult", "success", `
    <strong>${formatConverterNumber(value)} ${from} = ${formatConverterNumber(answer)} ${to}</strong>
    <p class="caption">Penjelasan: ${formatConverterNumber(value)} ${from} diubah dulu ke ${converter.baseUnit}, lalu diubah ke ${to}.</p>
    <button class="quick-calc-continue" type="button" data-action="continue-calculator">🧮 Hitung lanjut</button>`);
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
  hasilKonversiTerakhir = { nilai: answer, format: "biasa" };
  showResult("unitResult", belowAbsoluteZero ? "warning" : "success",
    `${value} ${from} = ${formatFixed(answer, 2)} ${to}${belowAbsoluteZero ? "<p>Perhatian: Suhu Kelvin tidak bisa di bawah 0 K (nol mutlak).</p>" : ""}<p><button class="quick-calc-continue" type="button" data-action="continue-calculator">🧮 Hitung lanjut</button></p>`);
}

export const halamanKonverterSatuan = {
  render(container) {
    pageContainer = container;
    renderUnitConverter();
  },
  onClick(event) {
    const action = event.target.closest("[data-action]");
    if (!action) return;
    if (action.dataset.action === "convert-factor") convertFactor(action.dataset.converter);
    else if (action.dataset.action === "convert-temperature") convertTemperature();
    else if (action.dataset.action === "convert-pixel") convertPixel();
    else if (action.dataset.action === "continue-calculator" && hasilKonversiTerakhir) {
      const nilai = formatConverterNumber(hasilKonversiTerakhir.nilai);
      bukaKalkulatorCepat({
        tab: "hitung",
        ekspresi: `${hasilKonversiTerakhir.nilai < 0 ? `(${nilai})` : nilai} × `,
        format: hasilKonversiTerakhir.format
      });
    }
  },
  onChange(event) {
    if (event.target.id === "pixelDpiPreset") {
      capturePixelState();
      renderConverterFields();
    } else if (event.target.id === "converterType") {
      capturePixelState();
      renderConverterFields();
    }
  }
};
