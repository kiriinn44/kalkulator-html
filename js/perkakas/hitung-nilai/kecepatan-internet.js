import { numberInput, selectInput, resultBox, showResult } from "../../core/ui.js";

let activeInternetMode = "Kecepatan Internet ke MB/detik";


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

export function renderPanel() {
  const panel = document.getElementById("valuePanel");
  panel.innerHTML = `
    <p>Hitung kecepatan asli, waktu download, bagi WiFi, dan kuota habis berapa hari.</p>
    ${selectInput("internetMode", "Pilih Hitungan Internet", INTERNET_MODES, activeInternetMode)}
    <section id="internetPanel"></section>`;
  renderInternetFields();
}

export function captureState() {
  const mode = document.getElementById("internetMode");
  if (mode) activeInternetMode = mode.value;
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

export function onClick(event) {
  const action = event.target.closest("[data-action]");
  if (action && action.dataset.action === "calculate-internet") calculateInternet();
}

export function onChange(event) {
  if (event.target.id === "internetMode") {
    renderInternetFields();
    return true;
  }
  if (event.target.id === "internetPreset") {
    const presetSpeed = INTERNET_USAGE_PRESETS[event.target.value];
    if (presetSpeed !== null) document.getElementById("internetUsageSpeed").value = presetSpeed;
    return true;
  }
  return false;
}

export function onInput(event) {
  if (event.target.id === "internetUsageSpeed") {
    const preset = document.getElementById("internetPreset");
    if (preset && INTERNET_USAGE_PRESETS[preset.value] !== Number(event.target.value)) {
      preset.value = "Lainnya / manual";
    }
  }
}
