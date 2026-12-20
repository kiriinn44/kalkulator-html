import { numberInput, addBalloons, currentNumber } from "../core/ui.js";
import { formatGrouped } from "../core/format.js";

let pageContainer;
let activeTab = "diskon";
const discountState = { price: 150000, percent: 30 };
const profitState = { capital: 1000000, percent: 25 };

function renderTabs() {
  return `
    <div class="tabs" role="tablist" aria-label="Jenis kalkulator diskon dan untung">
      <button class="tab-button" type="button" role="tab" data-discount-profit-tab="diskon" aria-selected="${activeTab === "diskon"}">🏷️ Diskon</button>
      <button class="tab-button" type="button" role="tab" data-discount-profit-tab="untung" aria-selected="${activeTab === "untung"}">📈 Untung</button>
    </div>`;
}

function renderDiscountPanel() {
  return `
    ${numberInput("originalPrice", "Harga Awal (Rp):", discountState.price, { min: 0, step: 1000 })}
    <div class="field">
      <label for="discountPercent">Diskon (%):</label>
      <div class="range-row">
        <input id="discountPercent" type="range" min="0" max="90" value="${discountState.percent}" step="1">
        <output class="range-value" id="discountValue">${discountState.percent}%</output>
      </div>
    </div>
    <section class="metrics">
      <div class="metric"><span class="metric-label">Kamu Hemat</span><span class="metric-value" id="discountSavings"></span></div>
      <div class="metric"><span class="metric-label">Yang Harus Dibayar</span><span class="metric-value" id="discountFinal"></span></div>
    </section>
    <hr class="divider">
    <div class="result success" id="discountMessage" aria-live="polite"></div>`;
}

function renderProfitPanel() {
  return `
    ${numberInput("profitCapital", "Modal (Rp):", profitState.capital, { min: 0, step: 1000 })}
    <div class="field">
      <label for="profitPercent">Target Untung (%):</label>
      <div class="range-row">
        <input id="profitPercent" type="range" min="0" max="100" value="${profitState.percent}" step="1">
        <output class="range-value" id="profitValue">${profitState.percent}%</output>
      </div>
    </div>
    <section class="metrics">
      <div class="metric"><span class="metric-label">Keuntungan</span><span class="metric-value" id="profitAmount"></span></div>
      <div class="metric"><span class="metric-label">Harga Jual</span><span class="metric-value" id="profitFinal"></span></div>
    </section>
    <hr class="divider">
    <div class="result success" id="profitMessage" aria-live="polite"></div>`;
}

function renderDiscountProfitCalculator() {
  pageContainer.innerHTML = `
    <h1 class="page-title">🏷️ Kalkulator Diskon &amp; Untung</h1>
    <p class="page-intro">Pasangan hitung harga turun dan harga naik. Pilih tab Diskon atau Untung.</p>
    ${renderTabs()}
    ${activeTab === "diskon" ? renderDiscountPanel() : renderProfitPanel()}`;

  if (activeTab === "diskon") updateDiscount();
  else updateProfit();
}

function captureState() {
  if (activeTab === "diskon") {
    if (document.getElementById("originalPrice")) discountState.price = currentNumber("originalPrice");
    if (document.getElementById("discountPercent")) discountState.percent = currentNumber("discountPercent");
  } else {
    if (document.getElementById("profitCapital")) profitState.capital = currentNumber("profitCapital");
    if (document.getElementById("profitPercent")) profitState.percent = currentNumber("profitPercent");
  }
}

function updateDiscount() {
  captureState();
  const { price, percent: discount } = discountState;
  const message = document.getElementById("discountMessage");
  document.getElementById("discountValue").textContent = `${discount}%`;

  if (!Number.isFinite(price) || price < 0) {
    document.getElementById("discountSavings").textContent = "—";
    document.getElementById("discountFinal").textContent = "—";
    message.className = "result error";
    message.textContent = "Harga awal tidak boleh negatif bro.";
    return;
  }

  const savings = price * discount / 100;
  const finalPrice = price - savings;
  document.getElementById("discountSavings").textContent = `Rp ${formatGrouped(savings)}`;
  document.getElementById("discountFinal").textContent = `Rp ${formatGrouped(finalPrice)}`;
  if (discount >= 50) {
    message.className = "result success celebration";
    message.innerHTML = `Jadi, barang Rp ${formatGrouped(price)} diskon ${discount}% -> Bayar <strong>Rp ${formatGrouped(finalPrice)}</strong> saja!<p>🔥 Wah, diskon gede ini! Gas beli bro!</p>`;
    addBalloons("discountMessage");
  } else {
    message.className = "result success";
    message.innerHTML = `Jadi, barang Rp ${formatGrouped(price)} diskon ${discount}% -> Bayar <strong>Rp ${formatGrouped(finalPrice)}</strong> saja!<p class="result info">💡 Contoh Situbondo: Baju di Toko Panji harga 150rb diskon 30%, bayarnya tinggal 105rb.</p>`;
  }
}

function updateProfit() {
  captureState();
  const { capital, percent } = profitState;
  const message = document.getElementById("profitMessage");
  document.getElementById("profitValue").textContent = `${percent}%`;

  if (!Number.isFinite(capital) || capital < 0) {
    document.getElementById("profitAmount").textContent = "—";
    document.getElementById("profitFinal").textContent = "—";
    message.className = "result error";
    message.textContent = "Modal tidak boleh negatif bro.";
    return;
  }

  const profit = capital * percent / 100;
  const sellingPrice = capital + profit;
  document.getElementById("profitAmount").textContent = `Rp ${formatGrouped(profit)}`;
  document.getElementById("profitFinal").textContent = `Rp ${formatGrouped(sellingPrice)}`;
  if (percent >= 50) {
    message.className = "result success celebration";
    message.innerHTML = `Jadi, modal Rp ${formatGrouped(capital)} target untung ${percent}% -> Harga jual <strong>Rp ${formatGrouped(sellingPrice)}</strong>.<p>🔥 Untungnya gede ini bro!</p>`;
    addBalloons("profitMessage");
  } else {
    message.className = "result success";
    message.innerHTML = `Jadi, modal Rp ${formatGrouped(capital)} target untung ${percent}% -> Harga jual <strong>Rp ${formatGrouped(sellingPrice)}</strong>.<p class="result info">💡 Contoh Situbondo: Modal dagangan Rp1.000.000 target untung 25%, harga jualnya Rp1.250.000.</p>`;
  }
}

function handleInput(event) {
  if (event.target.id === "originalPrice" || event.target.id === "discountPercent") updateDiscount();
  if (event.target.id === "profitCapital" || event.target.id === "profitPercent") updateProfit();
}

export const halamanKalkulatorDiskonUntung = {
  render(container) {
    pageContainer = container;
    renderDiscountProfitCalculator();
  },
  onClick(event) {
    const tabButton = event.target.closest("[data-discount-profit-tab]");
    if (!tabButton || tabButton.dataset.discountProfitTab === activeTab) return;
    captureState();
    activeTab = tabButton.dataset.discountProfitTab;
    renderDiscountProfitCalculator();
  },
  onChange: handleInput,
  onInput: handleInput
};
