import { selectInput } from "../../core/ui.js";
import {
  formatIndonesianNumber,
  parseIndonesianNumber,
  textNumberInput
} from "../../perkakas/hitung-nilai/shared.js";
import {
  antiturunanPolinomialKubik,
  integralAntaraKurvaKuadrat,
  integralEksponensialKebalikan,
  integralTentuPolinomialKubik,
  integralTrigonometri
} from "./core.js";
import { keadaanKalkulus } from "./state.js";

const MODE_INTEGRAL = [
  "Polinomial",
  "Trigonometri",
  "Eksponensial & 1/x",
  "Luas Antara Kurva"
];

const CONTOH_AWAL = {
  "Polinomial": { a: "0", b: "3", c: "0", d: "0", bawah: "0", atas: "2" },
  "Trigonometri": { jenis: "sin", a: "1", b: "1", bawah: "0", atas: "3,1415926536" },
  "Eksponensial & 1/x": { jenis: "exp", a: "1", b: "1", bawah: "0", atas: "1" },
  "Luas Antara Kurva": {
    fa: "-1", fb: "0", fc: "4", ga: "0", gb: "0", gc: "0", bawah: "-2", atas: "2"
  }
};

function nilaiAwal(id) {
  return keadaanKalkulus.inputIntegral[keadaanKalkulus.modeIntegral]?.[id] ??
    CONTOH_AWAL[keadaanKalkulus.modeIntegral]?.[id] ?? "0";
}

function simpanInputIntegral() {
  const mode = keadaanKalkulus.modeIntegral;
  keadaanKalkulus.inputIntegral[mode] ??= {};
  document.querySelectorAll("[data-integral-input]").forEach((input) => {
    keadaanKalkulus.inputIntegral[mode][input.id] = input.value;
  });
}

function bidangAngka(id, label) {
  return textNumberInput(id, label, nilaiAwal(id))
    .replace("<input ", `<input data-integral-input="true" `);
}

function bidangPilihan(id, label, pilihan) {
  return selectInput(id, label, pilihan, nilaiAwal(id))
    .replace("<select ", `<select data-integral-input="true" `);
}

function bacaAngka(id) {
  return parseIndonesianNumber(document.getElementById(id)?.value ?? "");
}

function formatAngka(nilai) {
  if (Object.is(nilai, -0)) nilai = 0;
  return formatIndonesianNumber(nilai, 6);
}

function formatPolinomial(koefisien) {
  const pangkat = ["x⁴", "x³", "x²", "x", ""].slice(5 - koefisien.length);
  const bagian = [];
  koefisien.forEach((nilai, indeks) => {
    if (nilai === 0) return;
    const tanda = nilai < 0 ? "−" : bagian.length ? "+" : "";
    const besar = Math.abs(nilai);
    const angka = pangkat[indeks] && besar === 1 ? "" : formatAngka(besar);
    bagian.push(`${tanda}${tanda && bagian.length ? " " : ""}${angka}${pangkat[indeks]}`);
  });
  return bagian.length ? bagian.join(" ") : "0";
}

function barisHasil(label, nilai, keterangan) {
  return `
    <div class="conversion-row">
      <strong>${label}</strong><span>${nilai}</span><span>${keterangan}</span>
    </div>`;
}

function tabelHasil(baris) {
  return `
    <div class="conversion-table">
      <div class="conversion-row conversion-head">
        <span>Hasil</span><span>Nilai</span><span>Arti / rumus</span>
      </div>
      ${baris.join("")}
    </div>`;
}

function formatPengaliFungsi(nilai, fungsi) {
  if (nilai === 1) return fungsi;
  if (nilai === -1) return `−${fungsi}`;
  return `${formatAngka(nilai)}${fungsi}`;
}

function batasIntegral() {
  return [bacaAngka("bawah"), bacaAngka("atas")];
}

function hasilPolinomial() {
  const koefisien = ["a", "b", "c", "d"].map(bacaAngka);
  const [bawah, atas] = batasIntegral();
  if (![...koefisien, bawah, atas].every(Number.isFinite)) return null;
  const antiturunan = antiturunanPolinomialKubik(koefisien);
  const tentu = integralTentuPolinomialKubik(koefisien, bawah, atas);
  return {
    judul: `f(x) = ${formatPolinomial(koefisien)}`,
    html: tabelHasil([
      barisHasil("∫f(x) dx", `${formatPolinomial(antiturunan)} + C`, "integral tak tentu"),
      barisHasil(`∫ dari ${formatAngka(bawah)} sampai ${formatAngka(atas)}`, formatAngka(tentu), "integral tentu bertanda")
    ]),
    langkah: "Pangkat tiap suku naik satu lalu dibagi pangkat barunya. Integral tentu adalah F(batas atas) − F(batas bawah); bagian di bawah sumbu x ikut mengurangi hasil."
  };
}

function hasilTrigonometri() {
  const jenis = document.getElementById("jenis")?.value ?? "sin";
  const a = bacaAngka("a");
  const b = bacaAngka("b");
  const [bawah, atas] = batasIntegral();
  if (![a, b, bawah, atas].every(Number.isFinite)) return null;
  const tentu = integralTrigonometri(jenis, a, b, bawah, atas);
  let antiturunan;
  if (b === 0) antiturunan = jenis === "sin" ? "C" : `${formatAngka(a)}x + C`;
  else if (jenis === "sin") antiturunan = `${formatPengaliFungsi(-a / b, `cos(${formatAngka(b)}x)`)} + C`;
  else antiturunan = `${formatPengaliFungsi(a / b, `sin(${formatAngka(b)}x)`)} + C`;
  return {
    judul: `f(x) = ${formatAngka(a)}${jenis}(${formatAngka(b)}x)`,
    html: tabelHasil([
      barisHasil("∫f(x) dx", antiturunan, "sudut dalam radian"),
      barisHasil(`∫ dari ${formatAngka(bawah)} sampai ${formatAngka(atas)}`, formatAngka(tentu), "integral tentu bertanda")
    ]),
    langkah: "Integral sin berubah menjadi −cos, integral cos menjadi sin. Faktor 1/b muncul karena fungsi dalamnya bx."
  };
}

function hasilEksponensialKebalikan() {
  const jenis = document.getElementById("jenis")?.value ?? "exp";
  const a = bacaAngka("a");
  const b = bacaAngka("b");
  const [bawah, atas] = batasIntegral();
  if (![a, b, bawah, atas].every(Number.isFinite)) return null;
  const tentu = integralEksponensialKebalikan(jenis, a, b, bawah, atas);
  if (tentu === null) {
    return { peringatan: "Untuk a/x, interval tidak boleh menyentuh atau melewati x = 0 bro, karena fungsinya tidak terdefinisi di sana." };
  }
  const judul = jenis === "exp" ? `f(x) = ${formatAngka(a)}e^(${formatAngka(b)}x)` : `f(x) = ${formatAngka(a)}/x`;
  const antiturunan = jenis === "exp"
    ? b === 0 ? `${formatAngka(a)}x + C` : `${formatPengaliFungsi(a / b, `e^(${formatAngka(b)}x)`)} + C`
    : `${formatPengaliFungsi(a, "ln|x|")} + C`;
  return {
    judul,
    html: tabelHasil([
      barisHasil("∫f(x) dx", antiturunan, "integral tak tentu"),
      barisHasil(`∫ dari ${formatAngka(bawah)} sampai ${formatAngka(atas)}`, formatAngka(tentu), "integral tentu bertanda")
    ]),
    langkah: jenis === "exp"
      ? "Antiturunan e^(bx) adalah e^(bx)/b bila b tidak nol."
      : "Antiturunan 1/x adalah ln|x|; nilai mutlak wajib karena x boleh negatif selama interval tidak melewati nol."
  };
}

function hasilLuasAntaraKurva() {
  const f = ["fa", "fb", "fc"].map(bacaAngka);
  const g = ["ga", "gb", "gc"].map(bacaAngka);
  const [bawah, atas] = batasIntegral();
  if (![...f, ...g, bawah, atas].every(Number.isFinite)) return null;
  const hasil = integralAntaraKurvaKuadrat(f, g, bawah, atas);
  return {
    judul: `f(x) = ${formatPolinomial(f)}, g(x) = ${formatPolinomial(g)}`,
    html: tabelHasil([
      barisHasil("f(x) − g(x)", formatPolinomial(hasil.selisih), "selisih kedua kurva"),
      barisHasil("Integral bertanda", formatAngka(hasil.integralBertanda), "bagian negatif ikut mengurangi"),
      barisHasil("Luas geometris", formatAngka(hasil.luas), "satuan luas, selalu tidak negatif")
    ]),
    langkah: "Luas memakai |f(x) − g(x)|. Interval dibagi di titik potong kedua kurva supaya kurva atas dan bawah tidak tertukar."
  };
}

function perbaruiHasilIntegral() {
  const output = document.getElementById("hasilIntegral");
  if (!output) return;
  simpanInputIntegral();
  let hasil;
  if (keadaanKalkulus.modeIntegral === "Polinomial") hasil = hasilPolinomial();
  else if (keadaanKalkulus.modeIntegral === "Trigonometri") hasil = hasilTrigonometri();
  else if (keadaanKalkulus.modeIntegral === "Eksponensial & 1/x") hasil = hasilEksponensialKebalikan();
  else hasil = hasilLuasAntaraKurva();

  if (!hasil) {
    output.className = "result warning";
    output.textContent = "Isi semua koefisien dan batas dengan angka yang valid bro. Desimal boleh memakai koma, misalnya 2,5.";
    return;
  }
  if (hasil.peringatan) {
    output.className = "result warning";
    output.textContent = hasil.peringatan;
    return;
  }
  if (/Infinity|NaN/.test(hasil.html)) {
    output.className = "result warning";
    output.textContent = "Hasilnya terlalu besar untuk ditampilkan dengan aman bro. Kecilkan koefisien atau batasnya.";
    return;
  }
  output.className = "result success";
  output.innerHTML = `<p><strong>${hasil.judul}</strong></p>${hasil.html}<p>${hasil.langkah}</p>`;
}

function kontrolMode() {
  const mode = keadaanKalkulus.modeIntegral;
  if (mode === "Polinomial") {
    return `
      <p class="caption">Bentuknya f(x) = ax³ + bx² + cx + d.</p>
      <div class="field-grid">
        ${bidangAngka("a", "Koefisien x³ (a):")}
        ${bidangAngka("b", "Koefisien x² (b):")}
        ${bidangAngka("c", "Koefisien x (c):")}
        ${bidangAngka("d", "Konstanta (d):")}
      </div>`;
  }
  if (mode === "Trigonometri") {
    return `
      <p class="caption">Bentuknya f(x) = a·sin(bx) atau a·cos(bx). Batas dalam radian.</p>
      ${bidangPilihan("jenis", "Fungsi:", ["sin", "cos"])}
      <div class="field-grid">
        ${bidangAngka("a", "Pengali a:")}
        ${bidangAngka("b", "Pengali dalam b:")}
      </div>`;
  }
  if (mode === "Eksponensial & 1/x") {
    return `
      <p class="caption">Bentuknya f(x) = a·e^(bx) atau a/x.</p>
      ${bidangPilihan("jenis", "Fungsi:", ["exp", "kebalikan"])}
      <div class="field-grid">
        ${bidangAngka("a", "Pengali a:")}
        ${bidangAngka("b", "Pengali dalam b (untuk exp):")}
      </div>`;
  }
  return `
    <p class="caption">Kedua kurva berbentuk kuadrat: f(x) = ax² + bx + c dan g(x) = ax² + bx + c.</p>
    <div class="field-grid">
      ${bidangAngka("fa", "f: koefisien x²")}
      ${bidangAngka("fb", "f: koefisien x")}
      ${bidangAngka("fc", "f: konstanta")}
      ${bidangAngka("ga", "g: koefisien x²")}
      ${bidangAngka("gb", "g: koefisien x")}
      ${bidangAngka("gc", "g: konstanta")}
    </div>`;
}

function renderBidangIntegral() {
  const panel = document.getElementById("panelIntegral");
  if (!panel) return;
  panel.innerHTML = `
    <h2>∫ Integral</h2>
    <p class="caption">Integral tak tentu mencari antiturunan, integral tentu mengukur akumulasi bertanda. Bentuk fungsinya dibatasi agar syaratnya jelas.</p>
    ${selectInput("modeIntegral", "Pilih Mode:", MODE_INTEGRAL, keadaanKalkulus.modeIntegral)}
    ${kontrolMode()}
    <div class="field-grid">
      ${bidangAngka("bawah", "Batas bawah:")}
      ${bidangAngka("atas", "Batas atas:")}
    </div>
    <div id="hasilIntegral" class="result" aria-live="polite"></div>
    <p class="result info">Contoh awal ∫₀² 3x² dx = 8. Contoh trigonometri memakai batas atas 3,1415926536, yaitu pendekatan π.</p>`;
  perbaruiHasilIntegral();
}

export const materiIntegral = {
  render(container) {
    container.innerHTML = `<section id="panelIntegral" class="panel"></section>`;
    renderBidangIntegral();
  },
  onChange(event) {
    if (event.target.id === "modeIntegral") {
      simpanInputIntegral();
      keadaanKalkulus.modeIntegral = event.target.value;
      renderBidangIntegral();
      return;
    }
    if (event.target.matches?.("[data-integral-input]")) perbaruiHasilIntegral();
  },
  onInput(event) {
    if (event.target.matches?.("[data-integral-input]")) perbaruiHasilIntegral();
  }
};
