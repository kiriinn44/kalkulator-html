import { selectInput } from "../../core/ui.js";
import { materiFondasiVektor } from "./fondasi-vektor.js";
import { materiLimitKekontinuan } from "./limit-kekontinuan.js";
import { materiTurunan } from "./turunan.js";
import { materiIntegral } from "./integral.js";
import { materiMedanVektor } from "./medan-vektor.js";
import { materiIntegralVektor } from "./integral-vektor.js";
import { keadaanKalkulus } from "./state.js";

// Pintu CABANG Kalkulus. Materi berikutnya didaftarkan di sini satu per satu
// mengikuti urutan fondasi, limit, turunan, integral, lalu kalkulus vektor.
const MATERI_KALKULUS = {
  "Fondasi Vektor": materiFondasiVektor,
  "Limit & Kekontinuan": materiLimitKekontinuan,
  "Turunan": materiTurunan,
  "Integral": materiIntegral,
  "Medan Vektor": materiMedanVektor,
  "Integral Vektor": materiIntegralVektor
};

let pageContainer;

function renderKalkulus() {
  pageContainer.innerHTML = `
    <h1 class="page-title">∫ Kalkulus</h1>
    <p class="page-intro">Materi dibangun berurutan dari fondasi vektor, limit, turunan, dan integral sampai kalkulus vektor. Setiap materi memakai rumus dan syarat yang jelas.</p>
    ${selectInput("materiKalkulus", "Pilih Materi:", Object.keys(MATERI_KALKULUS), keadaanKalkulus.materi)}
    <div id="materiKalkulusPanel"></div>`;
  MATERI_KALKULUS[keadaanKalkulus.materi].render(
    document.getElementById("materiKalkulusPanel")
  );
}

export const halamanKalkulus = {
  render(container) {
    pageContainer = container;
    renderKalkulus();
  },
  onChange(event) {
    if (event.target.id === "materiKalkulus") {
      keadaanKalkulus.materi = event.target.value;
      renderKalkulus();
      return;
    }
    MATERI_KALKULUS[keadaanKalkulus.materi].onChange?.(event);
  },
  onInput(event) {
    MATERI_KALKULUS[keadaanKalkulus.materi].onInput?.(event);
  },
  onClick(event) {
    MATERI_KALKULUS[keadaanKalkulus.materi].onClick?.(event);
  }
};
