import { selectInput } from "../../core/ui.js";
import {
  formatIndonesianNumber,
  formatRupiah,
  parseIndonesianNumber,
  savedResult,
  textNumberInput
} from "./shared.js";

// Cicilan bisa dicari dari dua arah: bunga diketahui lalu mencari
// angsuran, atau angsuran diketahui lalu mencari bunga. Cara bunganya
// tetap dua yang paling sering ditemui: flat (bunga selalu dari pokok
// awal) dan efektif/anuitas (bunga dari sisa pokok, angsuran tetap).
const LOAN_TARGETS = ["Angsuran per Bulan", "Bunga dari Angsuran"];

const LOAN_MODES = {
  "Bunga Flat": "Bunga tiap bulan dihitung dari pokok awal, jadi bunga bulanannya tetap. Cara ini sering dipakai paylater, kredit kendaraan, dan sebagian pinjaman; bunganya lazim ditulis per bulan.",
  "Anuitas (Bunga dari Sisa Pokok)": "Bunga tiap bulan dihitung dari sisa pokok. Angsuran tetap, tetapi porsi bunga mengecil dan porsi pokok membesar. Cara ini umum untuk KPR dan pinjaman bank; bunganya lazim ditulis per tahun."
};

const LOAN_RATE_PERIODS = ["% per Bulan", "% per Tahun"];

const LOAN_COMMON_FIELDS = ["loanPrice", "loanDownPayment", "loanTenor", "loanAdminFee"];
const LOAN_ALL_FIELDS = [...LOAN_COMMON_FIELDS, "loanRate", "loanMonthlyPayment"];

let activeLoanTarget = LOAN_TARGETS[0];
let activeLoanMode = Object.keys(LOAN_MODES)[0];

const loanInputs = {
  loanPrice: "12000000",
  loanDownPayment: "2000000",
  loanTenor: "12",
  loanAdminFee: "0"
};

// Angka bunga disimpan per cara bunga karena patokan umumnya beda:
// flat/paylater lazim per bulan, anuitas bank lazim per tahun.
const loanRateState = {
  "Bunga Flat": { value: "1", period: "% per Bulan" },
  "Anuitas (Bunga dari Sisa Pokok)": { value: "12", period: "% per Tahun" }
};

// Contoh angsuran awal mengikuti contoh bunga di atas untuk pokok
// Rp10.000.000 dan tenor 12 bulan, disimpan per cara bunga.
const loanPaymentState = {
  "Bunga Flat": "933333",
  "Anuitas (Bunga dari Sisa Pokok)": "888488"
};

function resultKey(target = activeLoanTarget, mode = activeLoanMode) {
  return `${target}|${mode}`;
}

const loanResults = Object.fromEntries(
  LOAN_TARGETS.flatMap((target) =>
    Object.keys(LOAN_MODES).map((mode) => [resultKey(target, mode), { type: "", html: "" }])
  )
);

function clearLoanResults() {
  for (const key of Object.keys(loanResults)) {
    loanResults[key] = { type: "", html: "" };
  }
  const result = document.getElementById("loanResult");
  if (result) result.innerHTML = "";
}

export function captureState() {
  for (const id of LOAN_COMMON_FIELDS) {
    const input = document.getElementById(id);
    if (input) loanInputs[id] = input.value;
  }

  const rate = document.getElementById("loanRate");
  if (rate) loanRateState[activeLoanMode].value = rate.value;

  const period = document.getElementById("loanRatePeriod");
  if (period) loanRateState[activeLoanMode].period = period.value;

  const payment = document.getElementById("loanMonthlyPayment");
  if (payment) loanPaymentState[activeLoanMode] = payment.value;
}

export function renderPanel() {
  const panel = document.getElementById("valuePanel");
  const searchingRate = activeLoanTarget === "Bunga dari Angsuran";
  const targetFields = searchingRate
    ? textNumberInput("loanMonthlyPayment", "Angsuran per Bulan (Rp)", loanPaymentState[activeLoanMode])
    : `
      ${textNumberInput("loanRate", "Bunga (%)", loanRateState[activeLoanMode].value)}
      ${selectInput("loanRatePeriod", "Satuan Bunga", LOAN_RATE_PERIODS, loanRateState[activeLoanMode].period)}`;
  const caption = searchingRate
    ? "Pokok yang dicicil = harga/nilai awal − DP. Angsuran yang dimasukkan sebaiknya pokok + bunga saja; kalau sudah termasuk admin bulanan atau asuransi, persen yang ketemu adalah biaya keseluruhan, bukan bunga murni. Biaya admin awal tidak memengaruhi persen bunga, hanya menambah total keseluruhan."
    : "Pokok yang dicicil = harga/nilai awal − DP. Angka boleh ditulis seperti 12.000.000. Isi DP dan biaya admin 0 bila tidak ada. Hasil ini perkiraan: asuransi, denda, bunga mengambang, dan pembulatan lembaga pembiayaan tidak ikut dihitung.";

  panel.innerHTML = `
    <h2>💳 Hitung Nilai Cicilan &amp; Bunga</h2>
    <p>${LOAN_MODES[activeLoanMode]}</p>
    ${selectInput("loanTarget", "Pilih yang Mau Dicari", LOAN_TARGETS, activeLoanTarget)}
    ${selectInput("loanMode", "Pilih Cara Bunga", Object.keys(LOAN_MODES), activeLoanMode)}
    <div class="field-grid">
      ${textNumberInput("loanPrice", "Harga Barang / Nilai Awal (Rp)", loanInputs.loanPrice)}
      ${textNumberInput("loanDownPayment", "Uang Muka / DP (Rp)", loanInputs.loanDownPayment)}
      ${targetFields}
      ${textNumberInput("loanTenor", "Tenor (bulan)", loanInputs.loanTenor)}
      ${textNumberInput("loanAdminFee", "Biaya Admin Awal (Rp, opsional)", loanInputs.loanAdminFee)}
    </div>
    <p class="caption">${caption}</p>
    <button class="primary-button" type="button" data-action="calculate-loan">${searchingRate ? "Cari Bunga" : "Hitung Cicilan"}</button>
    <div id="loanResult">${savedResult(loanResults[resultKey()])}</div>`;
}

function showLoanResult(type, html) {
  loanResults[resultKey()] = { type, html };
  document.getElementById("loanResult").innerHTML = savedResult(loanResults[resultKey()]);
}

function metric(label, value) {
  return `<div class="metric"><span class="metric-label">${label}</span><span class="metric-value">${value}</span></div>`;
}

function formatPercent(value) {
  return `${formatIndonesianNumber(value)}%`;
}

function annuityPayment(principal, monthlyRate, tenor) {
  if (monthlyRate === 0) return principal / tenor;
  return principal * monthlyRate / (-Math.expm1(-tenor * Math.log1p(monthlyRate)));
}

// Bunga anuitas tidak bisa dibalik dengan rumus persen sederhana,
// jadi persen bulanannya dicari dengan bagi dua berulang sampai
// angsuran hasil rumus sama dengan angsuran yang dimasukkan.
function findAnnuityMonthlyRate(principal, monthlyPayment, tenor) {
  if (monthlyPayment * tenor === principal) return 0;

  let low = 0;
  let high = 0.01;
  while (annuityPayment(principal, high, tenor) < monthlyPayment && high < 10) {
    high *= 2;
  }
  if (annuityPayment(principal, high, tenor) < monthlyPayment) return Number.NaN;

  for (let step = 0; step < 200; step += 1) {
    const middle = (low + high) / 2;
    if (annuityPayment(principal, middle, tenor) < monthlyPayment) low = middle;
    else high = middle;
  }
  return (low + high) / 2;
}

function calculateLoan() {
  captureState();

  const searchingRate = activeLoanTarget === "Bunga dari Angsuran";
  const requiredValues = [
    ...LOAN_COMMON_FIELDS.map((id) => loanInputs[id]),
    searchingRate ? loanPaymentState[activeLoanMode] : loanRateState[activeLoanMode].value
  ];
  if (requiredValues.some((value) => value.trim() === "")) {
    showLoanResult("warning", "Isi semua kolomnya dulu bro. DP dan biaya admin boleh diisi 0.");
    return;
  }

  const price = parseIndonesianNumber(loanInputs.loanPrice);
  const downPayment = parseIndonesianNumber(loanInputs.loanDownPayment);
  const tenor = parseIndonesianNumber(loanInputs.loanTenor);
  const adminFee = parseIndonesianNumber(loanInputs.loanAdminFee);
  const rate = searchingRate ? 0 : parseIndonesianNumber(loanRateState[activeLoanMode].value);
  const ratePeriod = loanRateState[activeLoanMode].period;
  const enteredPayment = searchingRate
    ? parseIndonesianNumber(loanPaymentState[activeLoanMode])
    : 0;
  const values = [price, downPayment, tenor, adminFee, rate, enteredPayment];

  if (!values.every(Number.isFinite)) {
    showLoanResult("error", "Angkanya belum valid bro. Periksa lagi isi kolomnya.");
    return;
  }
  if (price <= 0 || downPayment < 0 || downPayment >= price) {
    showLoanResult("error", "Harga/pinjaman harus lebih dari 0 dan DP harus lebih kecil dari harga bro.");
    return;
  }
  if (!searchingRate && (rate < 0 || rate > 100)) {
    showLoanResult("error", "Bunga harus antara 0% sampai 100% bro.");
    return;
  }
  if (searchingRate && enteredPayment <= 0) {
    showLoanResult("error", "Angsuran per bulan harus lebih dari 0 bro.");
    return;
  }
  if (!Number.isInteger(tenor) || tenor < 1 || tenor > 600) {
    showLoanResult("error", "Tenor harus bilangan bulat 1 sampai 600 bulan bro.");
    return;
  }
  if (adminFee < 0) {
    showLoanResult("error", "Biaya admin tidak boleh negatif bro.");
    return;
  }

  const principal = price - downPayment;
  let monthlyRate;
  let monthlyPayment;
  let totalInterest;
  let formula;
  let detail;

  if (searchingRate) {
    monthlyPayment = enteredPayment;
    const totalInstallments = monthlyPayment * tenor;
    totalInterest = totalInstallments - principal;

    if (!Number.isFinite(totalInstallments) || !Number.isFinite(totalInterest)) {
      showLoanResult("error", "Hasilnya terlalu besar untuk dihitung dengan aman bro. Coba angka yang lebih kecil.");
      return;
    }
    if (totalInterest < 0) {
      showLoanResult(
        "error",
        `Total angsuran ${formatRupiah(totalInstallments)} lebih kecil dari pokok ${formatRupiah(principal)} bro, jadi bunganya negatif. Periksa lagi angsuran, tenor, harga, dan DP-nya.`
      );
      return;
    }

    if (activeLoanMode === "Bunga Flat") {
      monthlyRate = totalInterest / (principal * tenor);
      formula = `Total bunga = (${formatRupiah(monthlyPayment)} × ${formatIndonesianNumber(tenor, 0)}) − ${formatRupiah(principal)} = ${formatRupiah(totalInterest)}. Bunga flat per bulan = ${formatRupiah(totalInterest)} ÷ (${formatRupiah(principal)} × ${formatIndonesianNumber(tenor, 0)}) × 100% = ${formatPercent(monthlyRate * 100)}.`;
      detail = "Bunga flat selalu dihitung dari pokok awal, jadi persen per tahun di hasil adalah persen per bulan × 12.";
    } else {
      monthlyRate = findAnnuityMonthlyRate(principal, monthlyPayment, tenor);
      if (!Number.isFinite(monthlyRate)) {
        showLoanResult("error", "Bunganya terlalu besar untuk dicari dengan aman bro. Periksa lagi angsuran dan pokoknya.");
        return;
      }
      formula = monthlyRate === 0
        ? `Total angsuran sama dengan pokok ${formatRupiah(principal)}, jadi bunganya 0%.`
        : `Total bunga = (${formatRupiah(monthlyPayment)} × ${formatIndonesianNumber(tenor, 0)}) − ${formatRupiah(principal)} = ${formatRupiah(totalInterest)}. Persen anuitas dicari sampai angsuran dari pokok ${formatRupiah(principal)} dan tenor ${formatIndonesianNumber(tenor, 0)} bulan sama dengan ${formatRupiah(monthlyPayment)} per bulan.`;
      detail = "Bunga nominal per tahun adalah bunga per bulan × 12. Bunga efektif per tahun memperhitungkan bunga berbunga tiap bulan.";
    }
  } else {
    monthlyRate = ratePeriod === "% per Bulan" ? rate / 100 : rate / 100 / 12;
    const monthlyRatePercent = monthlyRate * 100;

    if (activeLoanMode === "Bunga Flat") {
      const monthlyPrincipal = principal / tenor;
      const monthlyInterest = principal * monthlyRate;
      monthlyPayment = monthlyPrincipal + monthlyInterest;
      totalInterest = monthlyInterest * tenor;
      formula = `Pokok ${formatRupiah(principal)} ÷ ${formatIndonesianNumber(tenor, 0)} = ${formatRupiah(monthlyPrincipal)} per bulan. Bunga ${formatRupiah(principal)} × ${formatIndonesianNumber(monthlyRatePercent)}% per bulan = ${formatRupiah(monthlyInterest)} per bulan.`;
      detail = `Angsuran tetap terdiri dari pokok ${formatRupiah(monthlyPrincipal)} + bunga ${formatRupiah(monthlyInterest)} tiap bulan.`;
    } else {
      monthlyPayment = annuityPayment(principal, monthlyRate, tenor);
      totalInterest = monthlyPayment * tenor - principal;

      const firstInterest = principal * monthlyRate;
      const firstPrincipal = monthlyPayment - firstInterest;
      let balanceBeforeLast = principal;
      for (let month = 1; month < tenor; month += 1) {
        balanceBeforeLast -= monthlyPayment - balanceBeforeLast * monthlyRate;
      }
      const lastInterest = balanceBeforeLast * monthlyRate;
      const lastPrincipal = monthlyPayment - lastInterest;

      formula = monthlyRate === 0
        ? `Bunga 0%, jadi angsuran = pokok ${formatRupiah(principal)} ÷ ${formatIndonesianNumber(tenor, 0)} bulan.`
        : `Bunga bulanan = ${formatIndonesianNumber(monthlyRatePercent)}%${ratePeriod === "% per Tahun" ? ` (dari ${formatIndonesianNumber(rate)}% per tahun ÷ 12)` : ""}. Angsuran anuitas dihitung dari pokok ${formatRupiah(principal)}, bunga bulanan itu, dan tenor ${formatIndonesianNumber(tenor, 0)} bulan.`;
      detail = tenor === 1
        ? `Satu-satunya angsuran terdiri dari pokok ${formatRupiah(firstPrincipal)} + bunga ${formatRupiah(firstInterest)}.`
        : `Bulan pertama: pokok ${formatRupiah(firstPrincipal)} + bunga ${formatRupiah(firstInterest)}. Bulan terakhir: pokok ${formatRupiah(lastPrincipal)} + bunga ${formatRupiah(lastInterest)}.`;
    }
  }

  const totalInstallments = monthlyPayment * tenor;
  const upfront = downPayment + adminFee;
  const grandTotal = upfront + totalInstallments;
  const monthlyRatePercent = monthlyRate * 100;
  const nominalAnnualRatePercent = monthlyRatePercent * 12;
  const effectiveAnnualRatePercent = (Math.expm1(12 * Math.log1p(monthlyRate))) * 100;

  if (![
    monthlyPayment,
    totalInterest,
    totalInstallments,
    grandTotal,
    monthlyRatePercent,
    nominalAnnualRatePercent,
    effectiveAnnualRatePercent
  ].every(Number.isFinite)) {
    showLoanResult("error", "Hasilnya terlalu besar untuk dihitung dengan aman bro. Coba angka yang lebih kecil.");
    return;
  }

  const metrics = searchingRate
    ? activeLoanMode === "Bunga Flat"
      ? `
        ${metric("Bunga Flat per Bulan", formatPercent(monthlyRatePercent))}
        ${metric("Setara per Tahun", formatPercent(nominalAnnualRatePercent))}
        ${metric("Pokok yang Dicicil", formatRupiah(principal))}
        ${metric("Total Bunga", formatRupiah(totalInterest))}
        ${metric("Total Semua Angsuran", formatRupiah(totalInstallments))}
        ${metric("Total Keseluruhan", formatRupiah(grandTotal))}`
      : `
        ${metric("Bunga per Bulan", formatPercent(monthlyRatePercent))}
        ${metric("Bunga Nominal per Tahun", formatPercent(nominalAnnualRatePercent))}
        ${metric("Bunga Efektif per Tahun", formatPercent(effectiveAnnualRatePercent))}
        ${metric("Pokok yang Dicicil", formatRupiah(principal))}
        ${metric("Total Bunga", formatRupiah(totalInterest))}
        ${metric("Total Semua Angsuran", formatRupiah(totalInstallments))}
        ${metric("Total Keseluruhan", formatRupiah(grandTotal))}`
    : `
        ${metric("Angsuran per Bulan", formatRupiah(monthlyPayment))}
        ${metric("Pokok yang Dicicil", formatRupiah(principal))}
        ${metric("Total Bunga", formatRupiah(totalInterest))}
        ${metric("Total Semua Angsuran", formatRupiah(totalInstallments))}
        ${metric("Bayar di Awal (DP + Admin)", formatRupiah(upfront))}
        ${metric("Total Keseluruhan", formatRupiah(grandTotal))}`;

  showLoanResult("success", `
    <div class="metrics">${metrics}
    </div>
    <details><summary>Lihat cara ngitungnya</summary><p>${formula}</p><p>${detail}</p></details>`);
}

export function onClick(event) {
  const action = event.target.closest("[data-action]");
  if (action?.dataset.action === "calculate-loan") calculateLoan();
}

export function onChange(event) {
  if (event.target.id === "loanRatePeriod") {
    captureState();
    clearLoanResults();
    return true;
  }
  if (event.target.id === "loanTarget") {
    captureState();
    activeLoanTarget = event.target.value;
    renderPanel();
    return true;
  }
  if (event.target.id !== "loanMode") return false;
  captureState();
  activeLoanMode = event.target.value;
  renderPanel();
  return true;
}

export function onInput(event) {
  if (!LOAN_ALL_FIELDS.includes(event.target.id)) return;
  // Input cicilan dipakai bersama pilihan target dan cara bunga,
  // jadi hasil lama tidak boleh tampil untuk angka yang berubah.
  clearLoanResults();
}
