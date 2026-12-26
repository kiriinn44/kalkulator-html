import { selectInput } from "../../core/ui.js";
import * as kategoriRataRata from "./rata-rata.js";
import * as kategoriPersen from "./persen.js";
import * as kategoriPecahan from "./pecahan/index.js";
import * as kategoriMembandingkan from "./membandingkan.js";
import * as kategoriKecepatanInternet from "./kecepatan-internet.js";
import * as kategoriCicilanBunga from "./cicilan-bunga.js";
import * as kategoriListrikToken from "./listrik-token.js";
import * as kategoriStatistik from "./statistik.js";
import * as kategoriBilanganFaktor from "./bilangan-faktor.js";
import * as kategoriPeluangKombinatorika from "./peluang-kombinatorika.js";
import * as kategoriBarisanDeret from "./barisan-deret.js";
import * as kategoriSkalaCampuran from "./skala-campuran.js";
import * as kategoriPangkatAkarLogaritma from "./pangkat-akar-logaritma.js";
import * as kategoriPersamaan from "./persamaan.js";
import * as kategoriTrigonometri from "./trigonometri.js";
import * as kategoriKonverterBilangan from "./konverter-bilangan.js";

let pageContainer;

const KATEGORI = {
  "Hitung Nilai Rata-rata": kategoriRataRata,
  "Hitung Nilai Persen": kategoriPersen,
  "Hitung Nilai Pecahan": kategoriPecahan,
  "Hitung Nilai Membandingkan": kategoriMembandingkan,
  "Hitung Nilai Kecepatan Internet": kategoriKecepatanInternet,
  "Hitung Nilai Cicilan & Bunga": kategoriCicilanBunga,
  "Hitung Nilai Listrik & Token": kategoriListrikToken,
  "Hitung Nilai Statistik": kategoriStatistik,
  "Hitung Nilai Bilangan & Faktor": kategoriBilanganFaktor,
  "Hitung Nilai Peluang & Kombinatorika": kategoriPeluangKombinatorika,
  "Hitung Nilai Barisan & Deret": kategoriBarisanDeret,
  "Hitung Nilai Skala & Campuran": kategoriSkalaCampuran,
  "Hitung Nilai Pangkat, Akar & Logaritma": kategoriPangkatAkarLogaritma,
  "Hitung Nilai Persamaan": kategoriPersamaan,
  "Hitung Nilai Trigonometri": kategoriTrigonometri,
  "Hitung Nilai Konverter Bilangan": kategoriKonverterBilangan
};
const VALUE_TYPES = Object.keys(KATEGORI);

let activeValueType = VALUE_TYPES[0];

function captureCurrentState() {
  for (const kategori of Object.values(KATEGORI)) kategori.captureState();
}

function renderValueCalculator() {
  pageContainer.innerHTML = `
    <h1 class="page-title">🎓 Hitung Nilai</h1>
    <p class="page-intro">Pilih jenis hitungan yang kamu butuhkan: rata-rata, kejar target, persen, pecahan, membandingkan, kecepatan internet, cicilan dan bunga, listrik dan token, statistik, bilangan dan faktor, peluang dan kombinatorika, barisan dan deret, skala dan campuran, pangkat, akar dan logaritma, persamaan, trigonometri, konverter bilangan, dan nanti jenis hitungan nilai lainnya.</p>
    ${selectInput("valueType", "Pilih Jenis Hitungan", VALUE_TYPES, activeValueType)}
    <section class="panel" id="valuePanel"></section>`;
  renderValuePanel();
}

function renderValuePanel() {
  KATEGORI[activeValueType].renderPanel();
}

export const halamanHitungNilai = {
  render(container) {
    pageContainer = container;
    renderValueCalculator();
  },
  onClick(event) {
    KATEGORI[activeValueType].onClick?.(event, { captureAllState: captureCurrentState });
  },
  onChange(event) {
    if (event.target.id === "valueType") {
      captureCurrentState();
      activeValueType = event.target.value;
      renderValuePanel();
    } else if (!KATEGORI[activeValueType].onChange?.(event)) {
      captureCurrentState();
    }
  },
  onInput(event) {
    KATEGORI[activeValueType].onInput?.(event);
    captureCurrentState();
  }
};
