import { formatConverterNumber } from "./format.js";

// Kalkulator Cepat adalah komponen bersama yang dipasang sekali oleh main.js.
// File halaman lain cukup memanggil bukaKalkulatorCepat({...}) untuk membuka
// tab/mode tertentu tanpa pindah halaman dan tanpa menghapus isi halaman asal.

const PERCENT_MODES = {
  "berapa-persen": {
    label: "Berapa % dari nilai?",
    description: "Cari hasil persen dari sebuah nilai. Contoh: 25% dari 1.000.000.",
    firstLabel: "Nilai",
    secondLabel: "Persen (%)",
    defaultFirst: "1.000.000",
    defaultSecond: "25"
  },
  "nilai-berapa-persen": {
    label: "Nilai ini berapa %?",
    description: "Cari persentase sebuah nilai terhadap nilai pembanding. Contoh: 250.000 itu berapa persen dari 1.000.000?",
    firstLabel: "Nilai yang dibandingkan",
    secondLabel: "Nilai pembanding",
    defaultFirst: "250.000",
    defaultSecond: "1.000.000"
  },
  "naik-untung": {
    label: "Naik / untung",
    description: "Hitung nilai akhir setelah naik atau untung sekian persen.",
    firstLabel: "Harga / nilai awal",
    secondLabel: "Naik berapa (%)",
    defaultFirst: "1.000.000",
    defaultSecond: "25"
  },
  "diskon-turun": {
    label: "Diskon / turun",
    description: "Hitung nilai akhir setelah diskon atau turun sekian persen.",
    firstLabel: "Harga / nilai awal",
    secondLabel: "Diskon / turun berapa (%)",
    defaultFirst: "1.000.000",
    defaultSecond: "20"
  },
  "awal-setelah-diskon": {
    label: "Cari awal setelah diskon",
    description: "Cari harga atau nilai awal dari hasil setelah diskon.",
    firstLabel: "Harga / nilai setelah diskon",
    secondLabel: "Diskon berapa (%)",
    defaultFirst: "800.000",
    defaultSecond: "20"
  },
  "awal-setelah-naik": {
    label: "Cari awal setelah naik",
    description: "Cari harga / nilai awal dari hasil setelah naik.",
    firstLabel: "Harga / nilai setelah naik",
    secondLabel: "Naik berapa (%)",
    defaultFirst: "1.250.000",
    defaultSecond: "25"
  }
};

const state = {
  installed: false,
  open: false,
  activeTab: "hitung",
  format: "biasa",
  expression: "",
  resultText: "0",
  resultType: "",
  ans: 0,
  justEvaluated: false,
  percentMode: "berapa-persen",
  percentInputs: Object.fromEntries(
    Object.entries(PERCENT_MODES).map(([mode, config]) => [
      mode,
      { first: config.defaultFirst, second: config.defaultSecond, result: "" }
    ])
  ),
  fractionMode: "dari-nilai",
  fractionInputs: {
    "tambah-pecahan": { value: "1.000", numerator: "3", denominator: "4" },
    "kurang-pecahan": { value: "1.000", numerator: "3", denominator: "4" },
    "dari-nilai": { value: "1.000", numerator: "3", denominator: "4" },
    "bagi-pecahan": { value: "10.000", numerator: "3", denominator: "4" }
  },
  modalMode: "diskon",
  modalCapital: "1.000.000",
  modalPercents: { diskon: "20", untung: "25" },
  lastFocusedElement: null
};

let root;
let backdrop;
let panel;
let floatingButton;
let expressionInput;
let expressionResult;

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function formatPlain(value) {
  return formatConverterNumber(value);
}

function formatRupiah(value) {
  if (!Number.isFinite(value)) return String(value);
  const sign = value < 0 ? "-" : "";
  const absolute = Math.abs(value);
  const formatted = absolute >= 1e15
    ? formatConverterNumber(absolute)
    : new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(absolute);
  return `${sign}Rp${formatted}`;
}

function formatValue(value) {
  return state.format === "rupiah" ? formatRupiah(value) : formatPlain(value);
}

function parseIndonesianNumber(rawValue) {
  const cleaned = String(rawValue ?? "")
    .trim()
    .replace(/^rp\s*/i, "")
    .replace(/\s+/g, "");
  if (!cleaned) return Number.NaN;

  let sign = 1;
  let text = cleaned;
  if (text.startsWith("-")) {
    sign = -1;
    text = text.slice(1);
  } else if (text.startsWith("+")) {
    text = text.slice(1);
  }
  if (!/^[0-9]+(?:[.,][0-9]*)*$/.test(text)) return Number.NaN;

  let normalized;
  if (text.includes(",")) {
    if ((text.match(/,/g) || []).length !== 1) return Number.NaN;
    normalized = text.replaceAll(".", "").replace(",", ".");
  } else if (/^\d{1,3}(?:\.\d{3})+$/.test(text)) {
    normalized = text.replaceAll(".", "");
  } else if ((text.match(/\./g) || []).length <= 1) {
    normalized = text;
  } else {
    return Number.NaN;
  }

  const value = Number(normalized);
  return Number.isFinite(value) ? sign * value : Number.NaN;
}

function formatInputNumber(value) {
  if (!Number.isFinite(value)) return "";
  if (Math.abs(value) >= 1e15 || (value !== 0 && Math.abs(value) < 1e-6)) {
    return String(value).replace(".", ",");
  }
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 10 }).format(value);
}

function tokenizeExpression(expression) {
  const tokens = [];
  let index = 0;

  while (index < expression.length) {
    const character = expression[index];
    if (/\s/.test(character)) {
      index += 1;
      continue;
    }
    if (expression.slice(index, index + 3).toLowerCase() === "ans") {
      tokens.push({ type: "ans" });
      index += 3;
      continue;
    }
    if (/[0-9]/.test(character)) {
      const match = expression.slice(index).match(/^[0-9]+(?:[.,][0-9]*)*/);
      const raw = match[0];
      const value = parseIndonesianNumber(raw);
      if (!Number.isFinite(value)) throw new Error(`Angka “${raw}” belum valid bro.`);
      tokens.push({ type: "number", value });
      index += raw.length;
      continue;
    }
    if ("+-−() %".includes(character)) {
      tokens.push({ type: character === "−" ? "-" : character });
      index += 1;
      continue;
    }
    if ("×xX*".includes(character)) {
      tokens.push({ type: "×" });
      index += 1;
      continue;
    }
    if ("÷/:".includes(character)) {
      tokens.push({ type: "÷" });
      index += 1;
      continue;
    }
    throw new Error(`Simbol “${character}” belum dikenal bro.`);
  }

  return tokens;
}

class ExpressionParser {
  constructor(tokens) {
    this.tokens = tokens;
    this.position = 0;
  }

  peek() {
    return this.tokens[this.position];
  }

  consume(type) {
    if (this.peek()?.type !== type) return false;
    this.position += 1;
    return true;
  }

  expect(type, message) {
    if (!this.consume(type)) throw new Error(message);
  }

  parse() {
    if (!this.tokens.length) throw new Error("Isi hitungannya dulu bro.");
    const result = this.parseAddSubtract();
    if (this.position < this.tokens.length) {
      throw new Error("Tulisannya belum lengkap atau ada simbol berlebih bro.");
    }
    if (!Number.isFinite(result.value)) {
      throw new Error("Hasilnya terlalu besar untuk dihitung dengan aman bro.");
    }
    return result.value;
  }

  parseAddSubtract() {
    let left = this.parseMultiplyDivide();
    while (this.peek()?.type === "+" || this.peek()?.type === "-") {
      const operator = this.peek().type;
      this.position += 1;
      const right = this.parseMultiplyDivide();
      // Persen setelah tambah/kurang dihitung dari nilai kiri,
      // misalnya 1.000.000 - 20% = 800.000.
      const rightValue = right.percent !== null
        ? left.value * right.percent / 100
        : right.value;
      left = {
        value: operator === "+" ? left.value + rightValue : left.value - rightValue,
        percent: null
      };
    }
    return left;
  }

  parseMultiplyDivide() {
    let left = this.parseUnary();
    while (true) {
      const next = this.peek();
      if (next?.type === "×" || next?.type === "÷") {
        const operator = next.type;
        this.position += 1;
        const right = this.parseUnary();
        if (operator === "÷" && right.value === 0) {
          throw new Error("Tidak bisa dibagi 0 bro.");
        }
        left = {
          value: operator === "×" ? left.value * right.value : left.value / right.value,
          percent: null
        };
      } else if (next?.type === "number" || next?.type === "ans" || next?.type === "(") {
        const right = this.parseUnary();
        left = { value: left.value * right.value, percent: null };
      } else {
        return left;
      }
    }
  }

  parseUnary() {
    if (this.consume("+")) return this.parseUnary();
    if (this.consume("-")) {
      const value = this.parseUnary();
      return {
        value: -value.value,
        percent: value.percent === null ? null : -value.percent
      };
    }
    return this.parsePostfixPercent();
  }

  parsePostfixPercent() {
    let value = this.parsePrimary();
    while (this.consume("%")) {
      value = { value: value.value / 100, percent: value.value };
    }
    return value;
  }

  parsePrimary() {
    const token = this.peek();
    if (!token) throw new Error("Hitungannya belum lengkap bro.");
    if (token.type === "number") {
      this.position += 1;
      return { value: token.value, percent: null };
    }
    if (token.type === "ans") {
      this.position += 1;
      return { value: state.ans, percent: null };
    }
    if (this.consume("(")) {
      const value = this.parseAddSubtract();
      this.expect(")", "Kurung tutupnya belum ada bro.");
      return { value: value.value, percent: null };
    }
    throw new Error("Ada simbol yang posisinya belum pas bro.");
  }
}

function evaluateExpression(expression) {
  const cleaned = expression.trim();
  if (cleaned.length > 200) throw new Error("Hitungannya kepanjangan bro, maksimal 200 karakter.");
  return new ExpressionParser(tokenizeExpression(cleaned)).parse();
}

function keyButton(key, label = key, className = "") {
  return `<button type="button" class="quick-calc-key ${className}" data-quick-key="${escapeHtml(key)}">${label}</button>`;
}

function calculatorHtml() {
  const percentOptions = Object.entries(PERCENT_MODES)
    .map(([mode, config]) => `<option value="${mode}">${config.label}</option>`)
    .join("");

  return `
    <button class="quick-calc-backdrop" id="quickCalcBackdrop" type="button" aria-label="Tutup Kalkulator Cepat" hidden></button>
    <section class="quick-calc-panel" id="quickCalcPanel" role="dialog" aria-labelledby="quickCalcTitle" hidden>
      <div class="quick-calc-head">
        <div>
          <h2 id="quickCalcTitle">🧮 Kalkulator Cepat</h2>
          <p>Bisa dipanggil dari halaman mana pun tanpa pindah halaman.</p>
        </div>
        <button class="quick-calc-close" type="button" data-quick-action="close" aria-label="Tutup Kalkulator Cepat">×</button>
      </div>

      <div class="quick-calc-tabs" role="tablist" aria-label="Jenis Kalkulator Cepat">
        <button type="button" role="tab" data-quick-tab="hitung">
          <span class="quick-calc-tab-icon">＋</span>
          <span>Hitung<small>Biasa</small></span>
        </button>
        <button type="button" role="tab" data-quick-tab="persen">
          <span class="quick-calc-tab-icon">%</span>
          <span>Persen<small>6 mode</small></span>
        </button>
        <button type="button" role="tab" data-quick-tab="pecahan">
          <span class="quick-calc-tab-icon">¾</span>
          <span>Pecahan<small>Umum</small></span>
        </button>
        <button type="button" role="tab" data-quick-tab="modal">
          <span class="quick-calc-tab-icon">🏷</span>
          <span>Diskon<small>&amp; modal</small></span>
        </button>
      </div>

      <div class="quick-calc-page" data-quick-page="hitung">
        <div class="quick-calc-display">
          <label class="quick-calc-sr-only" for="quickCalcExpression">Ekspresi hitungan</label>
          <input id="quickCalcExpression" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" placeholder="Contoh: 700 × 6.000">
          <div class="quick-calc-answer" id="quickCalcAnswer" aria-live="polite">0</div>
        </div>
        <div class="quick-calc-format-row">
          <span>Format hasil</span>
          <div class="quick-calc-segmented" aria-label="Format hasil">
            <button type="button" data-quick-format="biasa">Biasa</button>
            <button type="button" data-quick-format="rupiah">Rupiah</button>
          </div>
        </div>
        <div class="quick-calc-keypad">
          ${keyButton("clear", "C", "is-danger")}
          ${keyButton("(", "(", "is-operator")}
          ${keyButton(")", ")", "is-operator")}
          ${keyButton("backspace", "⌫", "is-operator")}
          ${keyButton("7")}${keyButton("8")}${keyButton("9")}${keyButton("÷", "÷", "is-operator")}
          ${keyButton("4")}${keyButton("5")}${keyButton("6")}${keyButton("×", "×", "is-operator")}
          ${keyButton("1")}${keyButton("2")}${keyButton("3")}${keyButton("-", "−", "is-operator")}
          ${keyButton("Ans", "Ans")}${keyButton("0")}${keyButton(",", ",")}${keyButton("+", "+", "is-operator")}
          ${keyButton("%", "%", "is-operator")}${keyButton("000", "000", "is-operator")}${keyButton(".", ".", "is-operator")}${keyButton("equals", "=", "is-equals")}
        </div>
        <p class="quick-calc-hint">Bisa diketik pakai keyboard. Contoh persen langsung: 1.000.000 − 20%.</p>
      </div>

      <div class="quick-calc-page" data-quick-page="persen" hidden>
        <div class="quick-calc-field">
          <label for="quickPercentMode">Mode persen</label>
          <select id="quickPercentMode">${percentOptions}</select>
        </div>
        <p class="quick-calc-description" id="quickPercentDescription"></p>
        <div class="quick-calc-grid">
          <div class="quick-calc-field">
            <label for="quickPercentFirst" id="quickPercentFirstLabel"></label>
            <input id="quickPercentFirst" type="text" inputmode="decimal" autocomplete="off">
          </div>
          <div class="quick-calc-field">
            <label for="quickPercentSecond" id="quickPercentSecondLabel"></label>
            <input id="quickPercentSecond" type="text" inputmode="decimal" autocomplete="off">
          </div>
        </div>
        <button class="quick-calc-primary" type="button" data-quick-action="calculate-percent">Hitung Persen</button>
        <div class="quick-calc-result" id="quickPercentResult" aria-live="polite"></div>
      </div>

      <div class="quick-calc-page" data-quick-page="pecahan" hidden>
        <div class="quick-calc-mode-row quick-calc-mode-row-compact" aria-label="Mode pecahan umum">
          <button type="button" data-quick-fraction-mode="tambah-pecahan">
            <strong>Nilai + pecahan</strong>
          </button>
          <button type="button" data-quick-fraction-mode="kurang-pecahan">
            <strong>Nilai − pecahan</strong>
          </button>
          <button type="button" data-quick-fraction-mode="dari-nilai">
            <strong>Pecahan × nilai</strong>
          </button>
          <button type="button" data-quick-fraction-mode="bagi-pecahan">
            <strong>Nilai : pecahan</strong>
          </button>
        </div>
        <div class="quick-calc-field">
          <label for="quickFractionValue">Nilai</label>
          <input id="quickFractionValue" type="text" inputmode="decimal" autocomplete="off">
        </div>
        <div class="quick-calc-fraction-grid">
          <div class="quick-calc-field">
            <label for="quickFractionNumerator">Pembilang</label>
            <input id="quickFractionNumerator" type="text" inputmode="decimal" autocomplete="off">
          </div>
          <span class="quick-calc-fraction-slash" aria-hidden="true">/</span>
          <div class="quick-calc-field">
            <label for="quickFractionDenominator">Penyebut</label>
            <input id="quickFractionDenominator" type="text" inputmode="decimal" autocomplete="off">
          </div>
        </div>
        <div class="quick-calc-metrics">
          <div class="quick-calc-metric">
            <span>Hasil</span>
            <strong id="quickFractionDecimal">—</strong>
          </div>
          <div class="quick-calc-metric">
            <span>Bentuk pecahan</span>
            <strong id="quickFractionExact">—</strong>
          </div>
        </div>
        <div class="quick-calc-result" id="quickFractionResult" aria-live="polite"></div>
      </div>

      <div class="quick-calc-page" data-quick-page="modal" hidden>
        <div class="quick-calc-mode-row" aria-label="Mode diskon dan modal">
          <button type="button" data-quick-modal-mode="diskon">
            <strong>🏷️ Diskon harga</strong>
            <small>Harga turun sekian persen</small>
          </button>
          <button type="button" data-quick-modal-mode="untung">
            <strong>📈 Untung modal</strong>
            <small>Target harga jual</small>
          </button>
        </div>
        <div class="quick-calc-field">
          <label for="quickModalCapital">Harga awal / modal (Rp)</label>
          <input id="quickModalCapital" type="text" inputmode="numeric" autocomplete="off">
        </div>
        <div class="quick-calc-field">
          <label for="quickModalPercent" id="quickModalPercentLabel">Diskon (%)</label>
          <input id="quickModalPercent" type="text" inputmode="decimal" autocomplete="off">
        </div>
        <div class="quick-calc-metrics">
          <div class="quick-calc-metric">
            <span id="quickModalFirstLabel">Potongan</span>
            <strong id="quickModalFirstValue">Rp0</strong>
          </div>
          <div class="quick-calc-metric">
            <span id="quickModalSecondLabel">Yang dibayar</span>
            <strong id="quickModalSecondValue">Rp0</strong>
          </div>
        </div>
        <div class="quick-calc-result" id="quickModalResult" aria-live="polite"></div>
      </div>
    </section>
    <button class="quick-calc-floating" id="quickCalcFloating" type="button" aria-label="Buka Kalkulator Cepat" title="Kalkulator Cepat">🧮</button>`;
}

function setActiveTab(tab) {
  if (!["hitung", "persen", "pecahan", "modal"].includes(tab)) return;
  state.activeTab = tab;
  panel.querySelectorAll("[data-quick-tab]").forEach((button) => {
    const active = button.dataset.quickTab === tab;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-selected", String(active));
  });
  panel.querySelectorAll("[data-quick-page]").forEach((page) => {
    page.hidden = page.dataset.quickPage !== tab;
  });
}

function renderExpression() {
  expressionInput.value = state.expression;
  expressionResult.textContent = state.resultText;
  expressionResult.classList.toggle("is-error", state.resultType === "error");
  panel.querySelectorAll("[data-quick-format]").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.quickFormat === state.format);
  });
}

function previewExpression() {
  const expression = expressionInput.value;
  state.expression = expression;
  if (!expression.trim()) {
    state.resultText = "0";
    state.resultType = "";
    renderExpression();
    return;
  }
  try {
    const value = evaluateExpression(expression);
    state.resultText = `= ${formatValue(value)}`;
    state.resultType = "";
  } catch {
    state.resultText = "…";
    state.resultType = "";
  }
  renderExpression();
}

function calculateExpression() {
  state.expression = expressionInput.value;
  try {
    const value = evaluateExpression(state.expression);
    state.ans = value;
    state.resultText = formatValue(value);
    state.resultType = "";
    state.justEvaluated = true;
  } catch (error) {
    state.resultText = error.message;
    state.resultType = "error";
    state.justEvaluated = false;
  }
  renderExpression();
}

function insertKey(key) {
  if (key === "clear") {
    state.expression = "";
    state.resultText = "0";
    state.resultType = "";
    state.justEvaluated = false;
    renderExpression();
    expressionInput.focus();
    return;
  }
  if (key === "backspace") {
    state.expression = expressionInput.value.replace(/(?:Ans|\s*[+−×÷]\s*|.)$/i, "");
    state.justEvaluated = false;
    expressionInput.value = state.expression;
    previewExpression();
    expressionInput.focus();
    return;
  }
  if (key === "equals") {
    calculateExpression();
    expressionInput.focus();
    return;
  }

  let expression = expressionInput.value;
  const startsNew = /^(?:[0-9]|,|\(|Ans|000)$/.test(key);
  if (state.justEvaluated && startsNew) expression = "";
  if (state.justEvaluated && ["+", "-", "×", "÷", "%"].includes(key)) expression = "Ans";

  if (["+", "-", "×", "÷"].includes(key)) {
    expression = `${expression.trimEnd()} ${key === "-" ? "−" : key} `;
  } else {
    expression += key;
  }

  state.expression = expression;
  state.justEvaluated = false;
  expressionInput.value = expression;
  previewExpression();
  expressionInput.focus();
}

function renderPercent() {
  const config = PERCENT_MODES[state.percentMode];
  const inputs = state.percentInputs[state.percentMode];
  panel.querySelector("#quickPercentMode").value = state.percentMode;
  panel.querySelector("#quickPercentDescription").textContent = config.description;
  panel.querySelector("#quickPercentFirstLabel").textContent = config.firstLabel;
  panel.querySelector("#quickPercentSecondLabel").textContent = config.secondLabel;
  panel.querySelector("#quickPercentFirst").value = inputs.first;
  panel.querySelector("#quickPercentSecond").value = inputs.second;
  const result = panel.querySelector("#quickPercentResult");
  result.innerHTML = inputs.result;
  result.hidden = !inputs.result;
  result.classList.toggle("is-error", inputs.resultType === "error");
}

function capturePercentInputs() {
  const inputs = state.percentInputs[state.percentMode];
  inputs.first = panel.querySelector("#quickPercentFirst").value;
  inputs.second = panel.querySelector("#quickPercentSecond").value;
}

function calculatePercent() {
  capturePercentInputs();
  const inputs = state.percentInputs[state.percentMode];
  const first = parseIndonesianNumber(inputs.first);
  const second = parseIndonesianNumber(inputs.second);

  const showError = (message) => {
    inputs.result = escapeHtml(message);
    inputs.resultType = "error";
    renderPercent();
  };

  if (!inputs.first.trim() || !inputs.second.trim()) {
    showError("Isi dua angkanya dulu bro.");
    return;
  }
  if (!Number.isFinite(first) || !Number.isFinite(second)) {
    showError("Angkanya belum valid bro. Periksa lagi isi kolomnya.");
    return;
  }

  let result;
  let answer;
  let formula;
  const f = formatPlain;
  const money = formatRupiah;

  if (state.percentMode === "berapa-persen") {
    result = first * second / 100;
    answer = `${f(second)}% dari ${money(first)} = <strong>${money(result)}</strong>`;
    formula = `${f(first)} × ${f(second)}/100 = ${f(result)}`;
  } else if (state.percentMode === "nilai-berapa-persen") {
    if (second === 0) {
      showError("Nilai pembanding tidak boleh 0 bro.");
      return;
    }
    result = first / second * 100;
    answer = `${f(first)} adalah <strong>${f(result)}%</strong> dari ${f(second)}`;
    formula = `${f(first)} ÷ ${f(second)} × 100% = ${f(result)}%`;
  } else {
    if (first < 0) {
      showError("Harga / nilai tidak boleh negatif untuk mode ini bro.");
      return;
    }
    if (second < 0) {
      showError("Persen naik/diskon tidak boleh negatif bro.");
      return;
    }

    if (state.percentMode === "naik-untung") {
      const increase = first * second / 100;
      result = first + increase;
      answer = `${money(first)} naik ${f(second)}% = <strong>${money(result)}</strong> (naik ${money(increase)})`;
      formula = `${f(first)} + (${f(second)}% × ${f(first)}) = ${f(result)}`;
    } else if (state.percentMode === "diskon-turun") {
      if (second > 100) {
        showError("Diskon/turun tidak boleh lebih dari 100% untuk mode ini bro.");
        return;
      }
      const decrease = first * second / 100;
      result = first - decrease;
      answer = `${money(first)} diskon/turun ${f(second)}% = <strong>${money(result)}</strong> (hemat ${money(decrease)})`;
      formula = `${f(first)} − (${f(second)}% × ${f(first)}) = ${f(result)}`;
    } else if (state.percentMode === "awal-setelah-diskon") {
      if (second >= 100) {
        showError("Diskon harus kurang dari 100% untuk mencari harga awal bro.");
        return;
      }
      result = first / (1 - second / 100);
      answer = `Harga / nilai awal = <strong>${money(result)}</strong>`;
      formula = `${f(first)} ÷ (1 − ${f(second)}/100) = ${f(result)}`;
    } else {
      result = first / (1 + second / 100);
      answer = `Harga / nilai awal = <strong>${money(result)}</strong>`;
      formula = `${f(first)} ÷ (1 + ${f(second)}/100) = ${f(result)}`;
    }
  }

  if (!Number.isFinite(result)) {
    showError("Hasilnya terlalu besar untuk dihitung dengan aman bro.");
    return;
  }

  state.ans = result;
  inputs.result = `${answer}<div class="quick-calc-formula">Cara: ${escapeHtml(formula)}</div>`;
  inputs.resultType = "";
  renderPercent();
}


function parseRational(rawValue) {
  const cleaned = String(rawValue ?? "")
    .trim()
    .replace(/^rp\s*/i, "")
    .replace(/\s+/g, "");
  if (!cleaned || !Number.isFinite(parseIndonesianNumber(cleaned))) return null;

  let sign = 1n;
  let text = cleaned;
  if (text.startsWith("-")) {
    sign = -1n;
    text = text.slice(1);
  } else if (text.startsWith("+")) {
    text = text.slice(1);
  }

  if (text.includes(",")) {
    text = text.replaceAll(".", "").replace(",", ".");
  } else if (/^\d{1,3}(?:\.\d{3})+$/.test(text)) {
    text = text.replaceAll(".", "");
  }
  if (!/^\d+(?:\.\d*)?$/.test(text)) return null;

  const [whole, fraction = ""] = text.split(".");
  const denominator = 10n ** BigInt(fraction.length);
  const numerator = sign * BigInt(`${whole}${fraction}` || "0");
  return simplifyRational(numerator, denominator);
}

function greatestCommonDivisor(first, second) {
  let a = first < 0n ? -first : first;
  let b = second < 0n ? -second : second;
  while (b !== 0n) {
    [a, b] = [b, a % b];
  }
  return a || 1n;
}

function simplifyRational(numerator, denominator) {
  if (denominator === 0n) return null;
  let n = numerator;
  let d = denominator;
  if (d < 0n) {
    n = -n;
    d = -d;
  }
  const divisor = greatestCommonDivisor(n, d);
  return { numerator: n / divisor, denominator: d / divisor };
}

function formatBigInt(value) {
  return value.toLocaleString("id-ID");
}

function formatRational(rational) {
  if (rational.denominator === 1n) return formatBigInt(rational.numerator);
  return `${formatBigInt(rational.numerator)}/${formatBigInt(rational.denominator)}`;
}

function formatMixedRational(rational) {
  const { numerator, denominator } = rational;
  if (denominator === 1n) return formatBigInt(numerator);
  const sign = numerator < 0n ? "-" : "";
  const absolute = numerator < 0n ? -numerator : numerator;
  const whole = absolute / denominator;
  const remainder = absolute % denominator;
  if (whole === 0n || remainder === 0n) return formatRational(rational);
  return `${sign}${formatBigInt(whole)} ${formatBigInt(remainder)}/${formatBigInt(denominator)}`;
}

function isTerminatingDecimal(rational) {
  let denominator = rational.denominator;
  while (denominator % 2n === 0n) denominator /= 2n;
  while (denominator % 5n === 0n) denominator /= 5n;
  return denominator === 1n;
}

function captureFractionInputs() {
  const inputs = state.fractionInputs[state.fractionMode];
  inputs.value = panel.querySelector("#quickFractionValue").value;
  inputs.numerator = panel.querySelector("#quickFractionNumerator").value;
  inputs.denominator = panel.querySelector("#quickFractionDenominator").value;
}

function renderFraction() {
  const inputs = state.fractionInputs[state.fractionMode];
  panel.querySelectorAll("[data-quick-fraction-mode]").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.quickFractionMode === state.fractionMode);
  });
  panel.querySelector("#quickFractionValue").value = inputs.value;
  panel.querySelector("#quickFractionNumerator").value = inputs.numerator;
  panel.querySelector("#quickFractionDenominator").value = inputs.denominator;
  updateFractionResult();
}

function updateFractionResult() {
  const inputs = state.fractionInputs[state.fractionMode];
  const decimal = panel.querySelector("#quickFractionDecimal");
  const exact = panel.querySelector("#quickFractionExact");
  const result = panel.querySelector("#quickFractionResult");
  const value = parseRational(inputs.value);
  const numerator = parseRational(inputs.numerator);
  const denominator = parseRational(inputs.denominator);

  const showError = (message) => {
    decimal.textContent = "—";
    exact.textContent = "—";
    result.textContent = message;
    result.classList.add("is-error");
  };

  if (!inputs.value.trim() || !inputs.numerator.trim() || !inputs.denominator.trim()) {
    showError("Isi nilai, pembilang, dan penyebutnya dulu bro.");
    return;
  }
  if (!value || !numerator || !denominator) {
    showError("Angkanya belum valid bro. Periksa lagi isi kolomnya.");
    return;
  }
  if (denominator.numerator === 0n) {
    showError("Penyebut tidak boleh 0 bro.");
    return;
  }

  // Pecahan yang dipakai = (pembilang / penyebut), dihitung eksak.
  const fraction = simplifyRational(
    numerator.numerator * denominator.denominator,
    numerator.denominator * denominator.numerator
  );
  if (!fraction) {
    showError("Penyebut tidak boleh 0 bro.");
    return;
  }
  if (state.fractionMode === "bagi-pecahan" && fraction.numerator === 0n) {
    showError("Tidak bisa dibagi pecahan 0 bro.");
    return;
  }

  let answer;
  if (state.fractionMode === "tambah-pecahan") {
    answer = simplifyRational(
      value.numerator * fraction.denominator + fraction.numerator * value.denominator,
      value.denominator * fraction.denominator
    );
  } else if (state.fractionMode === "kurang-pecahan") {
    answer = simplifyRational(
      value.numerator * fraction.denominator - fraction.numerator * value.denominator,
      value.denominator * fraction.denominator
    );
  } else if (state.fractionMode === "dari-nilai") {
    answer = simplifyRational(
      value.numerator * fraction.numerator,
      value.denominator * fraction.denominator
    );
  } else {
    answer = simplifyRational(
      value.numerator * fraction.denominator,
      value.denominator * fraction.numerator
    );
  }
  const decimalValue = Number(answer.numerator) / Number(answer.denominator);
  if (!Number.isFinite(decimalValue)) {
    showError("Hasilnya terlalu besar untuk ditampilkan dengan aman bro.");
    return;
  }

  state.ans = decimalValue;
  const approximate = !isTerminatingDecimal(answer);
  decimal.textContent = `${approximate ? "≈" : ""}${formatPlain(decimalValue)}`;
  exact.textContent = formatMixedRational(answer);
  result.classList.remove("is-error");

  const valueText = formatRational(value);
  const fractionText = formatRational(fraction);
  const answerText = formatMixedRational(answer);
  if (state.fractionMode === "tambah-pecahan") {
    result.innerHTML = `<div class="quick-calc-formula">Cara: ${valueText} + ${fractionText} = ${answerText}</div>`;
  } else if (state.fractionMode === "kurang-pecahan") {
    result.innerHTML = `<div class="quick-calc-formula">Cara: ${valueText} − ${fractionText} = ${answerText}</div>`;
  } else if (state.fractionMode === "dari-nilai") {
    result.innerHTML = `<div class="quick-calc-formula">Cara: ${valueText} × ${fractionText} = ${answerText}</div>`;
  } else {
    result.innerHTML = `<div class="quick-calc-formula">Cara: ${valueText} × ${formatRational({ numerator: fraction.denominator, denominator: fraction.numerator })} = ${answerText}</div>`;
  }
}

function renderModal() {
  panel.querySelectorAll("[data-quick-modal-mode]").forEach((button) => {
    button.classList.toggle("is-active", button.dataset.quickModalMode === state.modalMode);
  });
  panel.querySelector("#quickModalCapital").value = state.modalCapital;
  panel.querySelector("#quickModalPercent").value = state.modalPercents[state.modalMode];
  panel.querySelector("#quickModalPercentLabel").textContent =
    state.modalMode === "diskon" ? "Diskon (%)" : "Target untung (%)";
  updateModalResult();
}

function updateModalResult() {
  const capital = parseIndonesianNumber(state.modalCapital);
  const percent = parseIndonesianNumber(state.modalPercents[state.modalMode]);
  const firstLabel = panel.querySelector("#quickModalFirstLabel");
  const secondLabel = panel.querySelector("#quickModalSecondLabel");
  const firstValue = panel.querySelector("#quickModalFirstValue");
  const secondValue = panel.querySelector("#quickModalSecondValue");
  const result = panel.querySelector("#quickModalResult");
  const discount = state.modalMode === "diskon";

  firstLabel.textContent = discount ? "Potongan" : "Untung";
  secondLabel.textContent = discount ? "Yang dibayar" : "Harga jual";

  if (!Number.isFinite(capital) || !Number.isFinite(percent) || capital < 0 || percent < 0 || (discount && percent > 100)) {
    firstValue.textContent = "—";
    secondValue.textContent = "—";
    result.textContent = discount && percent > 100
      ? "Diskon tidak boleh lebih dari 100% bro."
      : "Isi modal dan persen yang valid, tidak negatif bro.";
    result.classList.add("is-error");
    return;
  }

  const amount = capital * percent / 100;
  const finalValue = discount ? capital - amount : capital + amount;
  if (!Number.isFinite(amount) || !Number.isFinite(finalValue)) {
    firstValue.textContent = "—";
    secondValue.textContent = "—";
    result.textContent = "Hasilnya terlalu besar untuk dihitung dengan aman bro.";
    result.classList.add("is-error");
    return;
  }

  state.ans = finalValue;
  firstValue.textContent = formatRupiah(amount);
  secondValue.textContent = formatRupiah(finalValue);
  result.innerHTML = discount
    ? `Harga ${formatRupiah(capital)} diskon ${formatPlain(percent)}% → bayar <strong>${formatRupiah(finalValue)}</strong>.`
    : `Modal ${formatRupiah(capital)} + untung ${formatPlain(percent)}% → harga jual <strong>${formatRupiah(finalValue)}</strong>.`;
  result.classList.remove("is-error");
}

function focusActiveField() {
  const selectors = {
    hitung: "#quickCalcExpression",
    persen: "#quickPercentFirst",
    pecahan: "#quickFractionValue",
    modal: "#quickModalCapital"
  };
  panel.querySelector(selectors[state.activeTab])?.focus();
}

export function tutupKalkulatorCepat() {
  if (!state.installed || !state.open) return;
  state.open = false;
  panel.hidden = true;
  backdrop.hidden = true;
  floatingButton.hidden = false;
  state.lastFocusedElement?.focus?.();
}

export function bukaKalkulatorCepat(options = {}) {
  pasangKalkulatorCepat();
  state.lastFocusedElement = document.activeElement;

  if (options.format === "biasa" || options.format === "rupiah") {
    state.format = options.format;
  }
  if (typeof options.ekspresi === "string") {
    state.expression = options.ekspresi;
    state.justEvaluated = false;
    expressionInput.value = state.expression;
    previewExpression();
  }

  if (options.tab === "persen") {
    if (PERCENT_MODES[options.mode]) state.percentMode = options.mode;
    const inputs = state.percentInputs[state.percentMode];
    if (options.nilai !== undefined) inputs.first = formatInputNumber(Number(options.nilai));
    if (options.persen !== undefined) inputs.second = formatInputNumber(Number(options.persen));
    renderPercent();
    if (options.nilai !== undefined || options.persen !== undefined) calculatePercent();
  }

  if (options.tab === "pecahan") {
    if (["tambah-pecahan", "kurang-pecahan", "dari-nilai", "bagi-pecahan"].includes(options.mode)) {
      state.fractionMode = options.mode;
    }
    const inputs = state.fractionInputs[state.fractionMode];
    if (options.nilai !== undefined) inputs.value = formatInputNumber(Number(options.nilai));
    if (options.pembilang !== undefined) inputs.numerator = formatInputNumber(Number(options.pembilang));
    if (options.penyebut !== undefined) inputs.denominator = formatInputNumber(Number(options.penyebut));
    renderFraction();
  }

  if (options.tab === "modal") {
    if (options.mode === "diskon" || options.mode === "untung") state.modalMode = options.mode;
    if (options.nilai !== undefined) state.modalCapital = formatInputNumber(Number(options.nilai));
    if (options.persen !== undefined) {
      state.modalPercents[state.modalMode] = formatInputNumber(Number(options.persen));
    }
    renderModal();
  }

  setActiveTab(options.tab || state.activeTab);
  renderExpression();
  state.open = true;
  backdrop.hidden = false;
  panel.hidden = false;
  floatingButton.hidden = true;
  focusActiveField();
}

export function pasangKalkulatorCepat() {
  if (state.installed) return;
  state.installed = true;

  root = document.createElement("div");
  root.className = "quick-calc-root";
  root.innerHTML = calculatorHtml();
  document.body.appendChild(root);

  backdrop = root.querySelector("#quickCalcBackdrop");
  panel = root.querySelector("#quickCalcPanel");
  floatingButton = root.querySelector("#quickCalcFloating");
  expressionInput = root.querySelector("#quickCalcExpression");
  expressionResult = root.querySelector("#quickCalcAnswer");

  floatingButton.addEventListener("click", () => bukaKalkulatorCepat());
  backdrop.addEventListener("click", tutupKalkulatorCepat);

  panel.addEventListener("click", (event) => {
    const tabButton = event.target.closest("[data-quick-tab]");
    if (tabButton) {
      setActiveTab(tabButton.dataset.quickTab);
      focusActiveField();
      return;
    }

    const formatButton = event.target.closest("[data-quick-format]");
    if (formatButton) {
      state.format = formatButton.dataset.quickFormat;
      if (state.justEvaluated) state.resultText = formatValue(state.ans);
      else previewExpression();
      renderExpression();
      return;
    }

    const keyButtonElement = event.target.closest("[data-quick-key]");
    if (keyButtonElement) {
      insertKey(keyButtonElement.dataset.quickKey);
      return;
    }

    const fractionButton = event.target.closest("[data-quick-fraction-mode]");
    if (fractionButton) {
      captureFractionInputs();
      state.fractionMode = fractionButton.dataset.quickFractionMode;
      renderFraction();
      return;
    }

    const modalButton = event.target.closest("[data-quick-modal-mode]");
    if (modalButton) {
      state.modalMode = modalButton.dataset.quickModalMode;
      renderModal();
      return;
    }

    const action = event.target.closest("[data-quick-action]")?.dataset.quickAction;
    if (action === "close") tutupKalkulatorCepat();
    if (action === "calculate-percent") calculatePercent();
  });

  expressionInput.addEventListener("input", () => {
    state.justEvaluated = false;
    previewExpression();
  });
  expressionInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      calculateExpression();
    }
  });

  panel.querySelector("#quickPercentMode").addEventListener("change", (event) => {
    capturePercentInputs();
    state.percentMode = event.target.value;
    renderPercent();
  });
  panel.querySelector("#quickPercentFirst").addEventListener("input", capturePercentInputs);
  panel.querySelector("#quickPercentSecond").addEventListener("input", capturePercentInputs);

  ["#quickFractionValue", "#quickFractionNumerator", "#quickFractionDenominator"].forEach((selector) => {
    panel.querySelector(selector).addEventListener("input", () => {
      captureFractionInputs();
      updateFractionResult();
    });
  });

  panel.querySelector("#quickModalCapital").addEventListener("input", (event) => {
    state.modalCapital = event.target.value;
    updateModalResult();
  });
  panel.querySelector("#quickModalPercent").addEventListener("input", (event) => {
    state.modalPercents[state.modalMode] = event.target.value;
    updateModalResult();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && state.open) tutupKalkulatorCepat();
  });

  setActiveTab(state.activeTab);
  renderExpression();
  renderPercent();
  renderFraction();
  renderModal();
}
