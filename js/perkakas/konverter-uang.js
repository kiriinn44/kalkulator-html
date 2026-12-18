import { numberInput, selectInput, resultBox, showResult, clearResult, currentNumber } from "../core/ui.js";
import { formatGrouped } from "../core/format.js";

let pageContainer;

const CURRENCIES = ["IDR", "USD", "MYR", "SAR", "JPY", "EUR", "SGD"];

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

export const halamanKonverterUang = {
  render(container) {
    pageContainer = container;
    renderCurrencyConverter();
  },
  onClick(event) {
    const action = event.target.closest("[data-action]");
    if (action && action.dataset.action === "convert-currency") convertCurrency(action);
  }
};
