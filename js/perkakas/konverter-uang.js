import { field, numberInput, selectInput, resultBox, showResult, clearResult } from "../core/ui.js";
import { formatConverterNumber } from "../core/format.js";

let pageContainer;
let activeCurrencyTab = "live";
let liveRequestId = 0;

const CURRENCIES = ["IDR", "USD", "MYR", "SAR", "JPY", "EUR", "SGD"];

function formatMoney(value) {
  return new Intl.NumberFormat("id-ID", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  }).format(value);
}

function manualHint(from, to) {
  if (from === to) return "Mata uang sama, kurs manual tidak diperlukan.";
  if (from === "IDR") return `Kamu pilih IDR → ${to}, jadi isi 1 ${to} = ? IDR${to === "SAR" ? ". Contoh: 4500 berarti 1 SAR = Rp4.500" : ""}.`;
  if (to === "IDR") return `Kamu pilih ${from} → IDR, jadi isi 1 ${from} = ? IDR${from === "SAR" ? ". Contoh: 4500 berarti 1 SAR = Rp4.500" : ""}.`;
  return `Kamu pilih ${from} → ${to}, jadi isi 1 ${from} = ? ${to}.`;
}

function renderCurrencyConverter() {
  pageContainer.innerHTML = `
    <h1 class="page-title">💱 Konverter Uang</h1>
    <p class="page-intro">Pilih kurs live resmi atau isi kurs manual dari money changer saat offline.</p>
    ${numberInput("currencyValue", "Masukkan Nominal:", 100000, { min: 0 })}
    <div class="field-grid">
      ${selectInput("currencyFrom", "Dari:", CURRENCIES, "IDR")}
      ${selectInput("currencyTo", "Ke:", CURRENCIES, "SAR")}
    </div>
    <div class="tabs" role="tablist" aria-label="Sumber kurs">
      <button class="tab-button" type="button" role="tab" data-currency-tab="live" aria-selected="${activeCurrencyTab === "live"}">Kurs Live</button>
      <button class="tab-button" type="button" role="tab" data-currency-tab="manual" aria-selected="${activeCurrencyTab === "manual"}">Kurs Manual</button>
    </div>
    <section class="panel tab-panel" id="currencyLiveTab" role="tabpanel"${activeCurrencyTab !== "live" ? " hidden" : ""}>
      <h2>Kurs Live</h2>
      <p>Kurs tengah resmi dari Bank Sentral, bukan angka paten.</p>
      <button class="primary-button" type="button" data-action="convert-currency-live">Konversi Kurs Live 🔄</button>
    </section>
    <section class="panel tab-panel" id="currencyManualTab" role="tabpanel"${activeCurrencyTab !== "manual" ? " hidden" : ""}>
      <h2>Kurs Manual</h2>
      <p>Isi kurs seperti yang tertera di money changer. Mode ini tidak mengambil data dari internet.</p>
      ${field("Kurs Manual:", '<input id="currencyManualRate" name="currencyManualRate" type="number" value="" step="any" min="0" placeholder="Contoh: 4500">')}
      <p class="caption" id="currencyManualHint"></p>
      <button class="primary-button" type="button" data-action="convert-currency-manual">Pakai Kurs Manual</button>
    </section>
    ${resultBox("currencyResult")}`;
  updateManualHint();
}

function selectedCurrencies() {
  return {
    from: document.getElementById("currencyFrom").value,
    to: document.getElementById("currencyTo").value
  };
}

function updateManualHint() {
  const hint = document.getElementById("currencyManualHint");
  const manualRate = document.getElementById("currencyManualRate");
  if (!hint || !manualRate) return;
  const { from, to } = selectedCurrencies();
  hint.textContent = manualHint(from, to);
  manualRate.disabled = from === to;
}

function readNominal() {
  const rawValue = document.getElementById("currencyValue").value.trim();
  if (rawValue === "") return { error: "Isi nominal dulu bro." };
  const value = Number(rawValue);
  if (!Number.isFinite(value)) return { error: "Nominal harus berupa angka yang valid." };
  if (value < 0) return { error: "Nominal tidak boleh negatif." };
  return { value };
}

function showCurrencyError(message) {
  showResult("currencyResult", "error", `⚠️ ${message}`);
}

function showSameCurrencyResult(value, currency, source) {
  showResult("currencyResult", "success", `
    <h3>${formatMoney(value)} ${currency} = ${formatMoney(value)} ${currency}</h3>
    <p class="caption">1 ${currency} = 1 ${currency}</p>
    <p class="caption">Sumber: ${source}</p>`);
}

async function fetchWithTimeout(url, timeoutMs) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timeoutId);
  }
}

async function getCurrencyRate(from, to) {
  try {
    const data = await fetchWithTimeout(`https://api.frankfurter.dev/v2/rate/${from.toLowerCase()}/${to.toLowerCase()}`, 5000);
    if (!Number.isFinite(data.rate) || data.rate <= 0) throw new Error("Frankfurter response tidak memiliki rate valid.");
    return { rate: data.rate, source: `Live - Frankfurter v2 - Tanggal: ${data.date}` };
  } catch (frankfurterError) {
    try {
      const data = await fetchWithTimeout(`https://open.er-api.com/v6/latest/${from}`, 5000);
      const rate = data.rates?.[to];
      if (!Number.isFinite(rate) || rate <= 0) throw new Error("ExchangeRate-API response tidak memiliki kurs tujuan valid.");
      return { rate, source: "Live - ExchangeRate-API" };
    } catch (fallbackError) {
      return null;
    }
  }
}

async function convertCurrencyLive(button) {
  const nominal = readNominal();
  if (nominal.error) {
    showCurrencyError(nominal.error);
    return;
  }
  const { from, to } = selectedCurrencies();
  if (from === to) {
    showSameCurrencyResult(nominal.value, from, "Mata uang sama, kurs = 1");
    return;
  }

  const requestId = ++liveRequestId;
  button.disabled = true;
  button.textContent = "Mengambil kurs...";
  clearResult("currencyResult");
  try {
    const quote = await getCurrencyRate(from, to);
    if (requestId !== liveRequestId) return;
    if (!quote) {
      showResult("currencyResult", "error", "⚠️ Gagal ambil kurs live, internet / API lagi down. Coba lagi sebentar, atau pindah ke tab Kurs Manual. Jangan pakai angka paten buat transaksi!");
      return;
    }
    const answer = nominal.value * quote.rate;
    if (!Number.isFinite(answer)) {
      showCurrencyError("Hasilnya terlalu besar untuk dihitung dengan aman. Kecilkan nominalnya.");
      return;
    }
    showResult("currencyResult", "success", `
      <h3>${formatMoney(nominal.value)} ${from} = ${formatMoney(answer)} ${to}</h3>
      <p class="caption">1 ${from} = ${formatConverterNumber(quote.rate)} ${to}</p>
      <p class="caption">Sumber: ${quote.source}</p>
      <p class="result info">💡 Kurs ini kurs tengah resmi. Kalau ke money changer di Situbondo, biasanya selisih sedikit karena ada biaya admin. Itu wajar.</p>`);
  } finally {
    if (requestId === liveRequestId) {
      button.disabled = false;
      button.textContent = "Konversi Kurs Live 🔄";
    }
  }
}

function convertCurrencyManual() {
  const nominal = readNominal();
  if (nominal.error) {
    showCurrencyError(nominal.error);
    return;
  }
  const { from, to } = selectedCurrencies();
  if (from === to) {
    showSameCurrencyResult(nominal.value, from, "Manual - mata uang sama, kurs = 1");
    return;
  }

  const rawRate = document.getElementById("currencyManualRate").value.trim();
  if (rawRate === "") {
    showCurrencyError("Isi kurs manual dulu. Contoh: 4500.");
    return;
  }
  const manualRate = Number(rawRate);
  if (!Number.isFinite(manualRate)) {
    showCurrencyError("Kurs manual harus berupa angka yang valid.");
    return;
  }
  if (manualRate <= 0) {
    showCurrencyError("Kurs manual harus lebih dari 0.");
    return;
  }

  let answer;
  let explanation;
  let formula;
  if (from === "IDR") {
    answer = nominal.value / manualRate;
    explanation = `1 ${to} = Rp${formatConverterNumber(manualRate)}`;
    formula = `${formatMoney(nominal.value)} IDR ÷ ${formatConverterNumber(manualRate)} = ${formatMoney(answer)} ${to}`;
  } else if (to === "IDR") {
    answer = nominal.value * manualRate;
    explanation = `1 ${from} = Rp${formatConverterNumber(manualRate)}`;
    formula = `${formatMoney(nominal.value)} ${from} × ${formatConverterNumber(manualRate)} = ${formatMoney(answer)} IDR`;
  } else {
    answer = nominal.value * manualRate;
    explanation = `1 ${from} = ${formatConverterNumber(manualRate)} ${to}`;
    formula = `${formatMoney(nominal.value)} ${from} × ${formatConverterNumber(manualRate)} = ${formatMoney(answer)} ${to}`;
  }

  if (!Number.isFinite(answer)) {
    showCurrencyError("Hasilnya terlalu besar untuk dihitung dengan aman. Kecilkan nominal atau kurs manualnya.");
    return;
  }

  showResult("currencyResult", "success", `
    <h3>${formatMoney(nominal.value)} ${from} = ${formatMoney(answer)} ${to}</h3>
    <p class="caption">${explanation} (Manual)</p>
    <p class="caption">Rumus: ${formula}</p>
    <p class="caption">Sumber: Manual - angka yang kamu isi sendiri, bukan kurs live.</p>`);
}

function switchCurrencyTab(tab) {
  activeCurrencyTab = tab;
  liveRequestId += 1;
  document.querySelectorAll("[data-currency-tab]").forEach((button) => {
    button.setAttribute("aria-selected", String(button.dataset.currencyTab === tab));
  });
  document.getElementById("currencyLiveTab").hidden = tab !== "live";
  document.getElementById("currencyManualTab").hidden = tab !== "manual";
  clearResult("currencyResult");
  updateManualHint();
}

export const halamanKonverterUang = {
  render(container) {
    pageContainer = container;
    liveRequestId += 1;
    renderCurrencyConverter();
  },
  onClick(event) {
    const tab = event.target.closest("[data-currency-tab]");
    if (tab) {
      switchCurrencyTab(tab.dataset.currencyTab);
      return;
    }
    const action = event.target.closest("[data-action]");
    if (!action) return;
    if (action.dataset.action === "convert-currency-live") convertCurrencyLive(action);
    else if (action.dataset.action === "convert-currency-manual") convertCurrencyManual();
  },
  onChange(event) {
    if (event.target.id === "currencyFrom" || event.target.id === "currencyTo") {
      liveRequestId += 1;
      updateManualHint();
      clearResult("currencyResult");
    }
  },
  onInput(event) {
    if (["currencyValue", "currencyManualRate"].includes(event.target.id)) {
      liveRequestId += 1;
      clearResult("currencyResult");
    }
  }
};
