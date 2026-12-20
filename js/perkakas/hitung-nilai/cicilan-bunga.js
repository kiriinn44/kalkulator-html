import { selectInput } from "../../core/ui.js";
import {
  formatIndonesianNumber,
  formatRupiah,
  parseIndonesianNumber,
  savedResult,
  textNumberInput
} from "./shared.js";

// Cicilan punya dua cara bunga yang paling sering ditemui:
// flat (bunga selalu dari pokok awal) dan efektif/anuitas
// (bunga dari sisa pokok, angsuran tetap).
const LOAN_MODES = {
  "Bunga Flat": "Bunga tiap bulan dihitung dari pokok awal, jadi bunga bulanannya tetap. Cara ini sering dipakai kredit kendaraan dan sebagian pinjaman.",
  "Anuitas (Bunga dari Sisa Pokok)": "Bunga tiap bulan dihitung dari sisa pokok. Angsuran tetap, tetapi porsi bunga mengecil dan porsi pokok membesar. Cara ini umum untuk KPR dan pinjaman bank."
};

const LOAN_FIELDS = [
  ["loanPrice", "Harga Barang / Nilai Awal (Rp)"],
  ["loanDownPayment", "Uang Muka / DP (Rp)"],
  ["loanRate", "Bunga per Tahun (%)"],
  ["loanTenor", "Tenor (bulan)"],
  ["loanAdminFee", "Biaya Admin Awal (Rp, opsional)"]
];

let activeLoanMode = Object.keys(LOAN_MODES)[0];

const loanInputs = {
  loanPrice: "12000000",
  loanDownPayment: "2000000",
  loanRate: "12",
  loanTenor: "12",
  loanAdminFee: "0"
};

const loanResults = Object.fromEntries(
  Object.keys(LOAN_MODES).map((mode) => [mode, { type: "", html: "" }])
);

export function captureState() {
  for (const [id] of LOAN_FIELDS) {
    const input = document.getElementById(id);
    if (input) loanInputs[id] = input.value;
  }
}

export function renderPanel() {
  const panel = document.getElementById("valuePanel");
  panel.innerHTML = `
    <h2>💳 Hitung Nilai Cicilan &amp; Bunga</h2>
    <p>${LOAN_MODES[activeLoanMode]}</p>
    ${selectInput("loanMode", "Pilih Cara Bunga", Object.keys(LOAN_MODES), activeLoanMode)}
    <div class="field-grid">
      ${LOAN_FIELDS.map(([id, label]) => textNumberInput(id, label, loanInputs[id])).join("")}
    </div>
    <p class="caption">Pokok yang dicicil = harga/nilai awal − DP. Angka boleh ditulis seperti 12.000.000. Isi DP dan biaya admin 0 bila tidak ada. Hasil ini perkiraan: asuransi, denda, bunga mengambang, dan pembulatan lembaga pembiayaan tidak ikut dihitung.</p>
    <button class="primary-button" type="button" data-action="calculate-loan">Hitung Cicilan</button>
    <div id="loanResult">${savedResult(loanResults[activeLoanMode])}</div>`;
}

function showLoanResult(type, html) {
  loanResults[activeLoanMode] = { type, html };
  document.getElementById("loanResult").innerHTML = savedResult(loanResults[activeLoanMode]);
}

function metric(label, value) {
  return `<div class="metric"><span class="metric-label">${label}</span><span class="metric-value">${value}</span></div>`;
}

function calculateLoan() {
  captureState();

  if (LOAN_FIELDS.some(([id]) => loanInputs[id].trim() === "")) {
    showLoanResult("warning", "Isi semua kolomnya dulu bro. DP dan biaya admin boleh diisi 0.");
    return;
  }

  const price = parseIndonesianNumber(loanInputs.loanPrice);
  const downPayment = parseIndonesianNumber(loanInputs.loanDownPayment);
  const annualRate = parseIndonesianNumber(loanInputs.loanRate);
  const tenor = parseIndonesianNumber(loanInputs.loanTenor);
  const adminFee = parseIndonesianNumber(loanInputs.loanAdminFee);
  const values = [price, downPayment, annualRate, tenor, adminFee];

  if (!values.every(Number.isFinite)) {
    showLoanResult("error", "Angkanya belum valid bro. Periksa lagi isi kolomnya.");
    return;
  }
  if (price <= 0 || downPayment < 0 || downPayment >= price) {
    showLoanResult("error", "Harga/pinjaman harus lebih dari 0 dan DP harus lebih kecil dari harga bro.");
    return;
  }
  if (annualRate < 0 || annualRate > 100) {
    showLoanResult("error", "Bunga per tahun harus antara 0% sampai 100% bro.");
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
  const monthlyRate = annualRate / 100 / 12;
  let monthlyPayment;
  let totalInterest;
  let formula;
  let detail;

  if (activeLoanMode === "Bunga Flat") {
    const monthlyPrincipal = principal / tenor;
    const monthlyInterest = principal * monthlyRate;
    monthlyPayment = monthlyPrincipal + monthlyInterest;
    totalInterest = monthlyInterest * tenor;
    formula = `Pokok ${formatRupiah(principal)} ÷ ${formatIndonesianNumber(tenor, 0)} = ${formatRupiah(monthlyPrincipal)} per bulan. Bunga ${formatRupiah(principal)} × ${formatIndonesianNumber(annualRate)}% ÷ 12 = ${formatRupiah(monthlyInterest)} per bulan.`;
    detail = `Angsuran tetap terdiri dari pokok ${formatRupiah(monthlyPrincipal)} + bunga ${formatRupiah(monthlyInterest)} tiap bulan.`;
  } else {
    monthlyPayment = monthlyRate === 0
      ? principal / tenor
      : principal * monthlyRate / (-Math.expm1(-tenor * Math.log1p(monthlyRate)));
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
      : `Bunga bulanan = ${formatIndonesianNumber(annualRate)}% ÷ 12 = ${formatIndonesianNumber(annualRate / 12)}%. Angsuran anuitas dihitung dari pokok ${formatRupiah(principal)}, bunga bulanan itu, dan tenor ${formatIndonesianNumber(tenor, 0)} bulan.`;
    detail = tenor === 1
      ? `Satu-satunya angsuran terdiri dari pokok ${formatRupiah(firstPrincipal)} + bunga ${formatRupiah(firstInterest)}.`
      : `Bulan pertama: pokok ${formatRupiah(firstPrincipal)} + bunga ${formatRupiah(firstInterest)}. Bulan terakhir: pokok ${formatRupiah(lastPrincipal)} + bunga ${formatRupiah(lastInterest)}.`;
  }

  const totalInstallments = monthlyPayment * tenor;
  const upfront = downPayment + adminFee;
  const grandTotal = upfront + totalInstallments;

  if (![monthlyPayment, totalInterest, totalInstallments, grandTotal].every(Number.isFinite)) {
    showLoanResult("error", "Hasilnya terlalu besar untuk dihitung dengan aman bro. Coba angka yang lebih kecil.");
    return;
  }

  showLoanResult("success", `
    <div class="metrics">
      ${metric("Angsuran per Bulan", formatRupiah(monthlyPayment))}
      ${metric("Pokok yang Dicicil", formatRupiah(principal))}
      ${metric("Total Bunga", formatRupiah(totalInterest))}
      ${metric("Total Semua Angsuran", formatRupiah(totalInstallments))}
      ${metric("Bayar di Awal (DP + Admin)", formatRupiah(upfront))}
      ${metric("Total Keseluruhan", formatRupiah(grandTotal))}
    </div>
    <details><summary>Lihat cara ngitungnya</summary><p>${formula}</p><p>${detail}</p></details>`);
}

export function onClick(event) {
  const action = event.target.closest("[data-action]");
  if (action?.dataset.action === "calculate-loan") calculateLoan();
}

export function onChange(event) {
  if (event.target.id !== "loanMode") return false;
  captureState();
  activeLoanMode = event.target.value;
  renderPanel();
  return true;
}

export function onInput(event) {
  if (!LOAN_FIELDS.some(([id]) => id === event.target.id)) return;
  // Input cicilan dipakai bersama dua cara bunga, jadi hasil lama
  // keduanya tidak boleh tampil untuk angka yang sudah berubah.
  for (const mode of Object.keys(loanResults)) {
    loanResults[mode] = { type: "", html: "" };
  }
  const result = document.getElementById("loanResult");
  if (result) result.innerHTML = "";
}
