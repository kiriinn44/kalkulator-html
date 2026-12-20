import { selectInput } from "../../core/ui.js";
import {
  formatIndonesianNumber,
  formatRupiah,
  parseIndonesianNumber,
  savedResult,
  textNumberInput
} from "./shared.js";

// Tarif sengaja diisi pengguna karena tarif dan pajak listrik bisa
// berbeda menurut golongan, daerah, dan waktu.
const ELECTRICITY_MODES = {
  "Biaya Pemakaian Alat": {
    description: "Hitung pemakaian dan biaya alat listrik dari daya, lama menyala, dan tarif per kWh.",
    fields: [
      ["electricityPower", "Daya Alat (Watt)", "800"],
      ["electricityQuantity", "Jumlah Alat", "1"],
      ["electricityHours", "Menyala Berapa Jam per Hari?", "8"],
      ["electricityDays", "Berapa Hari?", "30"],
      ["electricityTariff", "Tarif per kWh (Rp)", "1500"]
    ]
  },
  "Token Jadi Berapa kWh": {
    description: "Hitung kWh yang didapat dari nominal token setelah biaya admin yang dipotong dari nominal dan pajak dari nilai listriknya.",
    fields: [
      ["electricityToken", "Nominal Token (Rp)", "100000"],
      ["electricityAdminFee", "Biaya Admin yang Dipotong dari Nominal (Rp)", "2500"],
      ["electricityTax", "Pajak dari Nilai Listrik (%)", "0"],
      ["electricityTariff", "Tarif per kWh (Rp)", "1500"]
    ]
  },
  "Token Habis Berapa Hari": {
    description: "Perkirakan berapa lama sisa token bertahan dari pemakaian listrik per hari.",
    fields: [
      ["electricityRemaining", "Sisa Token (kWh)", "65"],
      ["electricityDailyUse", "Pemakaian per Hari (kWh)", "6,4"]
    ]
  }
};

let activeElectricityMode = Object.keys(ELECTRICITY_MODES)[0];

const electricityState = Object.fromEntries(
  Object.entries(ELECTRICITY_MODES).map(([mode, config]) => [
    mode,
    {
      values: Object.fromEntries(config.fields.map(([id, , value]) => [id, value])),
      result: { type: "", html: "" }
    }
  ])
);

export function captureState() {
  const state = electricityState[activeElectricityMode];
  for (const [id] of ELECTRICITY_MODES[activeElectricityMode].fields) {
    const input = document.getElementById(id);
    if (input) state.values[id] = input.value;
  }
}

export function renderPanel() {
  const panel = document.getElementById("valuePanel");
  const config = ELECTRICITY_MODES[activeElectricityMode];
  const state = electricityState[activeElectricityMode];

  panel.innerHTML = `
    <h2>⚡ Hitung Nilai Listrik &amp; Token</h2>
    <p>${config.description}</p>
    ${selectInput("electricityMode", "Pilih Hitungan Listrik", Object.keys(ELECTRICITY_MODES), activeElectricityMode)}
    <div class="field-grid">
      ${config.fields.map(([id, label]) => textNumberInput(id, label, state.values[id])).join("")}
    </div>
    <p class="caption">Isi tarif sesuai golongan listrikmu. Daya alat adalah daya saat bekerja; alat seperti AC dan kulkas bisa naik-turun, jadi hasilnya perkiraan.${activeElectricityMode === "Token Jadi Berapa kWh" ? " Isi biaya admin 0 bila admin dibayar terpisah dari nominal token." : ""}</p>
    <button class="primary-button" type="button" data-action="calculate-electricity">Hitung Listrik</button>
    <div id="electricityResult">${savedResult(state.result)}</div>`;
}

function showElectricityResult(type, html) {
  electricityState[activeElectricityMode].result = { type, html };
  document.getElementById("electricityResult").innerHTML = savedResult(electricityState[activeElectricityMode].result);
}

function metric(label, value) {
  return `<div class="metric"><span class="metric-label">${label}</span><span class="metric-value">${value}</span></div>`;
}

function readValues() {
  const state = electricityState[activeElectricityMode];
  const entries = ELECTRICITY_MODES[activeElectricityMode].fields.map(([id]) => [
    id,
    state.values[id].trim() === "" ? Number.NaN : parseIndonesianNumber(state.values[id])
  ]);
  return Object.fromEntries(entries);
}

function calculateElectricity() {
  captureState();
  const values = readValues();

  if (!Object.values(values).every(Number.isFinite)) {
    showElectricityResult("error", "Isi semua kolom dengan angka yang valid bro.");
    return;
  }

  if (activeElectricityMode === "Biaya Pemakaian Alat") {
    const power = values.electricityPower;
    const quantity = values.electricityQuantity;
    const hours = values.electricityHours;
    const days = values.electricityDays;
    const tariff = values.electricityTariff;

    if (power < 0 || !Number.isInteger(quantity) || quantity < 1 ||
        hours < 0 || hours > 24 || days <= 0 || tariff < 0) {
      showElectricityResult("error", "Daya dan tarif tidak boleh negatif, jumlah alat minimal 1, jam per hari maksimal 24, dan jumlah hari harus lebih dari 0 bro.");
      return;
    }

    const kwhPerDay = power * quantity * hours / 1000;
    const totalKwh = kwhPerDay * days;
    const costPerDay = kwhPerDay * tariff;
    const totalCost = totalKwh * tariff;
    if (![kwhPerDay, totalKwh, costPerDay, totalCost].every(Number.isFinite)) {
      showElectricityResult("error", "Hasilnya terlalu besar untuk dihitung dengan aman bro. Coba angka yang lebih kecil.");
      return;
    }

    showElectricityResult("success", `
      <div class="metrics">
        ${metric("Pemakaian per Hari", `${formatIndonesianNumber(kwhPerDay)} kWh`)}
        ${metric(`Pemakaian ${formatIndonesianNumber(days)} Hari`, `${formatIndonesianNumber(totalKwh)} kWh`)}
        ${metric("Biaya per Hari", formatRupiah(costPerDay))}
        ${metric(`Biaya ${formatIndonesianNumber(days)} Hari`, formatRupiah(totalCost))}
      </div>
      <details><summary>Lihat cara ngitungnya</summary>
        <p>${formatIndonesianNumber(power)} Watt × ${formatIndonesianNumber(quantity, 0)} alat × ${formatIndonesianNumber(hours)} jam ÷ 1.000 = ${formatIndonesianNumber(kwhPerDay)} kWh per hari.</p>
        <p>${formatIndonesianNumber(totalKwh)} kWh × ${formatRupiah(tariff)} = ${formatRupiah(totalCost)}.</p>
      </details>`);
    return;
  }

  if (activeElectricityMode === "Token Jadi Berapa kWh") {
    const token = values.electricityToken;
    const adminFee = values.electricityAdminFee;
    const tax = values.electricityTax;
    const tariff = values.electricityTariff;

    if (token <= 0 || adminFee < 0 || adminFee >= token || tax < 0 || tax > 100 || tariff <= 0) {
      showElectricityResult("error", "Nominal token dan tarif harus lebih dari 0, biaya admin harus lebih kecil dari nominal, dan pajak antara 0% sampai 100% bro.");
      return;
    }

    const afterAdmin = token - adminFee;
    const electricityMoney = afterAdmin / (1 + tax / 100);
    const taxMoney = afterAdmin - electricityMoney;
    const kwh = electricityMoney / tariff;
    if (![afterAdmin, electricityMoney, taxMoney, kwh].every(Number.isFinite)) {
      showElectricityResult("error", "Hasilnya terlalu besar untuk dihitung dengan aman bro. Coba angka yang lebih kecil.");
      return;
    }

    showElectricityResult("success", `
      <div class="metrics">
        ${metric("Token yang Didapat", `${formatIndonesianNumber(kwh)} kWh`)}
        ${metric("Uang untuk Listrik", formatRupiah(electricityMoney))}
        ${metric("Admin Dipotong dari Nominal", formatRupiah(adminFee))}
        ${metric("Pajak dari Nilai Listrik", formatRupiah(taxMoney))}
      </div>
      <details><summary>Lihat cara ngitungnya</summary>
        <p>${formatRupiah(token)} − admin ${formatRupiah(adminFee)} = ${formatRupiah(afterAdmin)}.</p>
        <p>Pajak ${formatIndonesianNumber(tax)}% dihitung dari nilai listriknya, jadi uang listriknya ${formatRupiah(electricityMoney)}. Lalu ${formatRupiah(electricityMoney)} ÷ ${formatRupiah(tariff)} per kWh = ${formatIndonesianNumber(kwh)} kWh.</p>
      </details>`);
    return;
  }

  const remaining = values.electricityRemaining;
  const dailyUse = values.electricityDailyUse;
  if (remaining < 0 || dailyUse <= 0) {
    showElectricityResult("error", "Sisa token tidak boleh negatif dan pemakaian per hari harus lebih dari 0 bro.");
    return;
  }

  const days = remaining / dailyUse;
  // Bulatkan total jam dulu agar tidak tampil sisa seperti 1 hari 24,0 jam.
  const totalHours = Math.round(days * 24 * 10) / 10;
  const wholeDays = Math.floor(totalHours / 24);
  const hours = totalHours - wholeDays * 24;
  const duration = wholeDays > 0
    ? `${formatIndonesianNumber(wholeDays, 0)} hari ${formatIndonesianNumber(hours, 1)} jam`
    : `${formatIndonesianNumber(hours, 1)} jam`;

  if (!Number.isFinite(days)) {
    showElectricityResult("error", "Hasilnya terlalu besar untuk dihitung dengan aman bro. Coba angka yang lebih kecil.");
    return;
  }

  showElectricityResult("success", `
    <div class="metrics">
      ${metric("Token Bertahan", `≈ ${formatIndonesianNumber(days, 2)} hari`)}
      ${metric("Setara Kira-kira", duration)}
    </div>
    <details><summary>Lihat cara ngitungnya</summary>
      <p>${formatIndonesianNumber(remaining)} kWh ÷ ${formatIndonesianNumber(dailyUse)} kWh per hari = ${formatIndonesianNumber(days, 2)} hari.</p>
    </details>`);
}

export function onClick(event) {
  const action = event.target.closest("[data-action]");
  if (action?.dataset.action === "calculate-electricity") calculateElectricity();
}

export function onChange(event) {
  if (event.target.id !== "electricityMode") return false;
  captureState();
  activeElectricityMode = event.target.value;
  renderPanel();
  return true;
}

export function onInput(event) {
  const fieldIds = ELECTRICITY_MODES[activeElectricityMode].fields.map(([id]) => id);
  if (!fieldIds.includes(event.target.id)) return;
  electricityState[activeElectricityMode].result = { type: "", html: "" };
  const result = document.getElementById("electricityResult");
  if (result) result.innerHTML = "";
}
