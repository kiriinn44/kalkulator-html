import { numberInput, selectInput, resultBox, showResult, currentNumber } from "../core/ui.js";
import { formatNumber } from "../core/format.js";

let pageContainer;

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

export const halamanAritmatika = {
  render(container) {
    pageContainer = container;
    renderArithmetic();
  },
  onClick(event) {
    const action = event.target.closest("[data-action]");
    if (action && action.dataset.action === "calculate-arithmetic") calculateArithmetic();
  }
};
