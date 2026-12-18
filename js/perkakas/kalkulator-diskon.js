import { numberInput, addBalloons, currentNumber } from "../core/ui.js";
import { formatGrouped } from "../core/format.js";

let pageContainer;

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

export const halamanKalkulatorDiskon = {
  render(container) {
    pageContainer = container;
    renderDiscountCalculator();
  },
  onChange(event) {
    if (event.target.id === "originalPrice" || event.target.id === "discountPercent") updateDiscount();
  },
  onInput(event) {
    if (event.target.id === "originalPrice" || event.target.id === "discountPercent") updateDiscount();
  }
};
