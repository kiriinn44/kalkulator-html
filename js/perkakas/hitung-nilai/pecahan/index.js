import { field, selectInput } from "../../../core/ui.js";
import { escapeAttribute, savedResult } from "../shared.js";
import {
  FRACTION_MODES,
  captureState,
  fractionState,
  getActiveFractionMode,
  setActiveFractionMode,
  showFractionResult
} from "./state.js";
import { fractionFields, fractionTextField } from "./core.js";
import {
  calculateDecimalToFraction,
  calculateDecimalToFractionBulk,
  calculateFractionCompare,
  calculateFractionEquivalent,
  calculateFractionOfTotal,
  calculateFractionOperation,
  calculateFractionSimplify,
  calculateFractionToDecimal,
  calculateFractionToDecimalBulk
} from "./mode-dasar.js";
import { calculateFractionExpression } from "./bertingkat.js";

export { captureState };

export function renderPanel() {
  const panel = document.getElementById("valuePanel");
  const activeFractionMode = getActiveFractionMode();
  const state = fractionState[activeFractionMode];
  let fields = "";
  let buttonLabel = "Hitung Pecahan";

  if (activeFractionMode === "Operasi") {
    fields = `
      <p>Isi bilangan bulat, pembilang, dan penyebut. Kalau pecahan biasa, isi bilangan bulat = 0. Contoh: 1 1/2.</p>
      <h3>Pecahan 1</h3>
      ${fractionFields(state, "b1", "a1", "q1")}
      ${selectInput("fraction-operation", "Pilih Operasi", ["Tambah (+)", "Kurang (-)", "Kali (×)", "Bagi (:)"], state.operation)}
      <h3>Pecahan 2</h3>
      <div class="field-grid-three">
        ${fractionTextField("b2", "Bilangan Bulat", state.b2)}
        ${fractionTextField("a2", "Pembilang", state.a2)}
        ${fractionTextField("q2", "Penyebut", state.q2)}
      </div>`;
    buttonLabel = "Hitung Operasi Pecahan";
  } else if (activeFractionMode === "Sederhana") {
    fields = `
      <p>Isi satu pecahan campuran atau biasa. Bilangan bulat = 0 kalau pecahan biasa. Contoh: 2 4/6.</p>
      ${fractionFields(state)}`;
    buttonLabel = "Sederhanakan / Ubah Bentuk";
  } else if (activeFractionMode === "Des/%→Pec") {
    const tabs = `<div class="tabs" role="tablist" aria-label="Cara mengubah desimal atau persen ke pecahan">
      <button class="tab-button" type="button" role="tab" data-fraction-decimal-tab="single" aria-selected="${state.tab === "single"}">Satu bilangan</button>
      <button class="tab-button" type="button" role="tab" data-fraction-decimal-tab="bulk" aria-selected="${state.tab === "bulk"}">Banyak bilangan</button>
    </div>`;
    if (state.tab === "bulk") {
      fields = `${tabs}
        <p>Isi maksimal 20 desimal atau persen, pisahkan dengan titik koma (;) atau enter.</p>
        ${field("Desimal / Persen yang Diubah", `<textarea id="fraction-bulkInput" rows="4">${escapeAttribute(state.bulkInput)}</textarea>`)}`;
      buttonLabel = "Ubah Semua ke Pecahan";
    } else {
      fields = `${tabs}${fractionTextField("input", "Desimal / Persen", state.input)}`;
      buttonLabel = "Ubah ke Pecahan";
    }
  } else if (activeFractionMode === "Pec→Des") {
    const tabs = `<div class="tabs" role="tablist" aria-label="Cara mengubah pecahan ke desimal">
      <button class="tab-button" type="button" role="tab" data-fraction-decimal-tab="single" aria-selected="${state.tab === "single"}">Satu pecahan</button>
      <button class="tab-button" type="button" role="tab" data-fraction-decimal-tab="bulk" aria-selected="${state.tab === "bulk"}">Banyak bilangan</button>
    </div>`;
    if (state.tab === "bulk") {
      fields = `${tabs}
        <p>Isi maksimal 20 bilangan, pisahkan dengan titik koma (;) atau enter. Bisa pecahan biasa, campuran, desimal, persen, atau bilangan bulat.</p>
        ${field("Bilangan yang Diubah", `<textarea id="fraction-bulkInput" rows="4">${escapeAttribute(state.bulkInput)}</textarea>`)}`;
      buttonLabel = "Ubah Semua ke Desimal / Persen";
    } else {
      fields = `${tabs}<div class="field-grid">
        ${fractionTextField("p", "Pembilang", state.p)}
        ${fractionTextField("q", "Penyebut", state.q)}
      </div>`;
      buttonLabel = "Ubah ke Desimal / Persen";
    }
  } else if (activeFractionMode === "Banding") {
    fields = `
      <p>Isi minimal 2 pecahan, pisahkan dengan titik koma (;). Bisa campuran, biasa, desimal, atau persen.</p>
      ${fractionTextField("input", "Pecahan yang Dibandingkan", state.input)}`;
    buttonLabel = "Bandingkan / Urutkan";
  } else if (activeFractionMode === "Senilai/x") {
    fields = `
      <p>Isi tepat satu kotak dengan <strong>x</strong>. Bentuknya: Pembilang 1 / Penyebut 1 = Pembilang 2 / Penyebut 2.</p>
      <div class="field-grid">
        ${fractionTextField("a", "Pembilang 1", state.a)}
        ${fractionTextField("b", "Penyebut 1", state.b)}
        ${fractionTextField("c", "Pembilang 2", state.c)}
        ${fractionTextField("d", "Penyebut 2", state.d)}
      </div>`;
    buttonLabel = "Cari x / Pecahan Senilai";
  } else if (activeFractionMode === "Dari Jumlah") {
    fields = `
      <p>Contoh: 3/4 dari 120. Bilangan bulat = 0 kalau pecahan biasa.</p>
      ${fractionFields(state)}
      ${fractionTextField("total", "Jumlah Total", state.total)}`;
    buttonLabel = "Hitung Pecahan dari Jumlah";
  } else {
    const symbols = ["(", ")", "+", "-", "×", ":", "/", "%"];
    const examples = ["(1 1/2 + 1/3) × 3/4", "2/3 + 3/4 : 1/2", "50% × 1 1/2 + 0,25"];
    fields = `
      <div class="expression-rules">
        <strong>Aturan tulis:</strong>
        <ul>
          <li><strong>/</strong> untuk garis pecahan: <strong>3/4</strong>. Pecahan campuran: <strong>1 1/2</strong>.</li>
          <li><strong>:</strong> untuk pembagian: <strong>3/4 : 1/2</strong>.</li>
          <li>Kalau penyebutnya hitungan, pakai kurung: <strong>1/(2+3)</strong>. Tanpa kurung, <strong>1/2+3</strong> artinya <strong>(1/2)+3</strong>.</li>
          <li>Persen pecahan pakai kurung: <strong>(1/2)%</strong>. Tulisan <strong>1/2%</strong> ditolak karena ambigu.</li>
        </ul>
      </div>
      ${field("Ekspresi Pecahan", `<input id="fraction-input" type="text" value="${escapeAttribute(state.input)}" autocomplete="off" spellcheck="false">`)}
      <div class="expression-tools" aria-label="Tombol simbol ekspresi">
        ${symbols.map((symbol) => `<button class="symbol-button" type="button" data-expression-symbol="${symbol}">${symbol}</button>`).join("")}
      </div>
      <div class="expression-examples">
        <span>Contoh:</span>
        ${examples.map((example) => `<button class="example-button" type="button" data-expression-example="${escapeAttribute(example)}">${example}</button>`).join("")}
      </div>`;
    buttonLabel = "Hitung Bertingkat";
  }

  panel.innerHTML = `
    <h2>🍰 Hitung Nilai Pecahan</h2>
    <p>${FRACTION_MODES[activeFractionMode]}</p>
    ${selectInput("fractionMode", "Pilih Mode Pecahan", Object.keys(FRACTION_MODES), activeFractionMode)}
    ${fields}
    <button class="primary-button" type="button" data-action="calculate-fraction">${buttonLabel}</button>
    <div id="fractionResult">${savedResult((activeFractionMode === "Pec→Des" || activeFractionMode === "Des/%→Pec") && state.tab === "bulk" ? state.bulkResult : state.result)}</div>`;
}

function calculateFraction() {
  captureState();
  const activeFractionMode = getActiveFractionMode();
  const state = fractionState[activeFractionMode];
  try {
    if (activeFractionMode === "Operasi") calculateFractionOperation(state);
    else if (activeFractionMode === "Sederhana") calculateFractionSimplify(state);
    else if (activeFractionMode === "Des/%→Pec") {
      if (state.tab === "bulk") calculateDecimalToFractionBulk(state);
      else calculateDecimalToFraction(state);
    }
    else if (activeFractionMode === "Pec→Des") {
      if (state.tab === "bulk") calculateFractionToDecimalBulk(state);
      else calculateFractionToDecimal(state);
    }
    else if (activeFractionMode === "Banding") calculateFractionCompare(state);
    else if (activeFractionMode === "Senilai/x") calculateFractionEquivalent(state);
    else if (activeFractionMode === "Dari Jumlah") calculateFractionOfTotal(state);
    else calculateFractionExpression(state);
  } catch (error) {
    showFractionResult("error", error.message || "Hitungan pecahannya belum valid bro.");
  }
}


export function onClick(event) {
  const action = event.target.closest("[data-action]");
  if (action?.dataset.action === "calculate-fraction") calculateFraction();

  const expressionSymbol = event.target.closest("[data-expression-symbol]");
  if (expressionSymbol) {
    const input = document.getElementById("fraction-input");
    if (input) {
      const start = input.selectionStart ?? input.value.length;
      const end = input.selectionEnd ?? input.value.length;
      const symbol = expressionSymbol.dataset.expressionSymbol;
      const before = input.value.slice(0, start);
      const after = input.value.slice(end);
      let insertion = symbol;
      if (["+", "-", "×", ":"].includes(symbol)) {
        const beforeTrimmed = before.trimEnd();
        const needsLeadingSpace = beforeTrimmed && !before.endsWith(" ") && !beforeTrimmed.endsWith("(");
        const needsTrailingSpace = !after.startsWith(" ");
        insertion = `${needsLeadingSpace ? " " : ""}${symbol}${needsTrailingSpace ? " " : ""}`;
      }
      input.value = `${before}${insertion}${after}`;
      input.focus();
      input.setSelectionRange(start + insertion.length, start + insertion.length);
      captureState();
    }
  }

  const expressionExample = event.target.closest("[data-expression-example]");
  if (expressionExample) {
    const input = document.getElementById("fraction-input");
    if (input) {
      input.value = expressionExample.dataset.expressionExample;
      input.focus();
      captureState();
    }
  }

  const fractionDecimalTab = event.target.closest("[data-fraction-decimal-tab]");
  if (fractionDecimalTab) {
    captureState();
    fractionState[getActiveFractionMode()].tab = fractionDecimalTab.dataset.fractionDecimalTab;
    renderPanel();
  }
}

export function onChange(event) {
  if (event.target.id !== "fractionMode") return false;
  captureState();
  setActiveFractionMode(event.target.value);
  renderPanel();
  return true;
}
