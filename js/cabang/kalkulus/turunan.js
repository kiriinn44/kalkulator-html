import { selectInput } from "../../core/ui.js";
import {
  formatIndonesianNumber,
  parseIndonesianNumber,
  textNumberInput
} from "../../perkakas/hitung-nilai/shared.js";
import {
  nilaiPolinomialKubik,
  nilaiTurunanPolinomialKubik,
  turunanEksponensialLogaritma,
  turunanPolinomialKubik,
  turunanProdukKuosien,
  turunanTrigonometri
} from "./core.js";
import { keadaanKalkulus } from "./state.js";

const MODE_TURUNAN = [
  "Polinomial",
  "Trigonometri",
  "Eksponensial & Logaritma",
  "Produk & Kuosien"
];

const CONTOH_AWAL = {
  "Polinomial": { a: "1", b: "0", c: "-3", d: "2", titik: "2" },
  "Trigonometri": { jenis: "sin", a: "1", b: "2", titik: "0,5235987756" },
  "Eksponensial & Logaritma": { jenis: "exp", a: "1", b: "2", titik: "0" },
  "Produk & Kuosien": {
    operasi: "kali", m: "2", n: "1", jenisG: "sin", titik: "0"
  }
};

function nilaiAwal(id) {
  return keadaanKalkulus.inputTurunan[keadaanKalkulus.modeTurunan]?.[id] ??
    CONTOH_AWAL[keadaanKalkulus.modeTurunan]?.[id] ?? "0";
}

function simpanInputTurunan() {
  const mode = keadaanKalkulus.modeTurunan;
  keadaanKalkulus.inputTurunan[mode] ??= {};
  document.querySelectorAll("[data-turunan-input]").forEach((input) => {
    keadaanKalkulus.inputTurunan[mode][input.id] = input.value;
  });
}

function bidangAngka(id, label) {
  return textNumberInput(id, label, nilaiAwal(id))
    .replace("<input ", `<input data-turunan-input="true" `);
}

function bidangPilihan(id, label, pilihan) {
  return selectInput(id, label, pilihan, nilaiAwal(id))
    .replace("<select ", `<select data-turunan-input="true" `);
}

function bacaAngka(id) {
  return parseIndonesianNumber(document.getElementById(id)?.value ?? "");
}

function formatAngka(nilai) {
  if (Object.is(nilai, -0)) nilai = 0;
  return formatIndonesianNumber(nilai, 6);
}

function suku(koefisien, variabel, pertama) {
  if (koefisien === 0) return "";
  const tanda = koefisien < 0 ? "−" : pertama ? "" : "+";
  const besar = Math.abs(koefisien);
  const angka = variabel && besar === 1 ? "" : formatAngka(besar);
  return `${tanda}${tanda && !pertama ? " " : ""}${angka}${variabel}`;
}

function formatPolinomial(koefisien, pangkatTertinggi) {
  const variabel = ["x³", "x²", "x", ""].slice(4 - koefisien.length);
  const hasil = koefisien
    .map((nilai, indeks) => suku(nilai, variabel[indeks], koefisien.slice(0, indeks).every((item) => item === 0)))
    .filter(Boolean);
  return hasil.length ? hasil.join(" ") : "0";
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

function hasilPolinomial() {
  const koefisien = ["a", "b", "c", "d"].map(bacaAngka);
  const titik = bacaAngka("titik");
  if (![...koefisien, titik].every(Number.isFinite)) return null;

  const turunan = turunanPolinomialKubik(koefisien);
  const nilaiFungsi = nilaiPolinomialKubik(koefisien, titik);
  const nilaiTurunan = nilaiTurunanPolinomialKubik(koefisien, titik);
  const intersepGarisSinggung = nilaiFungsi - nilaiTurunan * titik;
  const garisSinggung = `y = ${formatPolinomial([nilaiTurunan, intersepGarisSinggung], 1)}`;

  return {
    judul: `f(x) = ${formatPolinomial(koefisien, 3)}`,
    html: tabelHasil([
      barisHasil("f′(x)", formatPolinomial(turunan, 2), "aturan pangkat"),
      barisHasil(`f(${formatAngka(titik)})`, formatAngka(nilaiFungsi), "nilai fungsi di titik"),
      barisHasil(`f′(${formatAngka(titik)})`, formatAngka(nilaiTurunan), "kemiringan garis singgung"),
      barisHasil("Garis singgung", garisSinggung, `melalui titik (${formatAngka(titik)}; ${formatAngka(nilaiFungsi)})`)
    ]),
    langkah: "Turunkan tiap suku: pangkat turun menjadi pengali, lalu pangkatnya berkurang satu. Konstanta turunannya nol."
  };
}

function teksFungsiTrigonometri(jenis, a, b) {
  const dalam = b === 1 ? "x" : `${formatAngka(b)}x`;
  const koefisien = a === 1 ? "" : a === -1 ? "−" : formatAngka(a);
  return `${koefisien}${jenis}(${dalam})`;
}

function teksTurunanTrigonometri(jenis, a, b) {
  const dalam = b === 1 ? "x" : `${formatAngka(b)}x`;
  const pengali = a * b;
  if (jenis === "sin") return `${formatAngka(pengali)}cos(${dalam})`;
  if (jenis === "cos") return `${formatAngka(-pengali)}sin(${dalam})`;
  return `${formatAngka(pengali)}sec²(${dalam})`;
}

function hasilTrigonometri() {
  const jenis = document.getElementById("jenis")?.value ?? "sin";
  const a = bacaAngka("a");
  const b = bacaAngka("b");
  const titik = bacaAngka("titik");
  if (![a, b, titik].every(Number.isFinite)) return null;

  const hasil = turunanTrigonometri(jenis, a, b, titik);
  if (!hasil) {
    return { peringatan: "Di titik itu cos(bx) = 0 bro, jadi tan(bx) dan turunannya tidak terdefinisi." };
  }
  return {
    judul: `f(x) = ${teksFungsiTrigonometri(jenis, a, b)}`,
    html: tabelHasil([
      barisHasil("f′(x)", teksTurunanTrigonometri(jenis, a, b), "aturan rantai, sudut radian"),
      barisHasil(`f(${formatAngka(titik)})`, formatAngka(hasil.nilaiFungsi), "nilai fungsi di titik"),
      barisHasil(`f′(${formatAngka(titik)})`, formatAngka(hasil.nilaiTurunan), "laju perubahan sesaat")
    ]),
    langkah: "Faktor b muncul dari turunan fungsi dalamnya. Rumus turunan trigonometri ini memakai radian, bukan derajat."
  };
}

function hasilEksponensialLogaritma() {
  const jenis = document.getElementById("jenis")?.value ?? "exp";
  const a = bacaAngka("a");
  const b = bacaAngka("b");
  const titik = bacaAngka("titik");
  if (![a, b, titik].every(Number.isFinite)) return null;

  const hasil = turunanEksponensialLogaritma(jenis, a, b, titik);
  if (!hasil) {
    return { peringatan: "Untuk ln(bx), isi bx harus lebih dari 0 bro. Di luar itu logaritma real tidak terdefinisi." };
  }
  const judul = jenis === "exp"
    ? `f(x) = ${formatAngka(a)}e^(${formatAngka(b)}x)`
    : `f(x) = ${formatAngka(a)}ln(${formatAngka(b)}x)`;
  const turunan = jenis === "exp"
    ? `${formatAngka(a * b)}e^(${formatAngka(b)}x)`
    : `${formatAngka(a)}/x`;
  return {
    judul,
    html: tabelHasil([
      barisHasil("f′(x)", turunan, jenis === "exp" ? "aturan rantai" : "b saling menghapus"),
      barisHasil(`f(${formatAngka(titik)})`, formatAngka(hasil.nilaiFungsi), "nilai fungsi di titik"),
      barisHasil(`f′(${formatAngka(titik)})`, formatAngka(hasil.nilaiTurunan), "laju perubahan sesaat")
    ]),
    langkah: jenis === "exp"
      ? "Turunan e^(bx) adalah b·e^(bx); faktor b berasal dari fungsi dalam."
      : "Turunan ln(bx) adalah 1/x untuk bx > 0; faktor b dari aturan rantai menghapus b di penyebut."
  };
}

function teksFungsiDasar(jenis) {
  if (jenis === "exp") return "e^x";
  if (jenis === "ln") return "ln(x)";
  return `${jenis}(x)`;
}

function teksTurunanDasar(jenis) {
  if (jenis === "sin") return "cos(x)";
  if (jenis === "cos") return "−sin(x)";
  if (jenis === "exp") return "e^x";
  return "1/x";
}

function hasilProdukKuosien() {
  const operasi = document.getElementById("operasi")?.value ?? "kali";
  const m = bacaAngka("m");
  const n = bacaAngka("n");
  const jenisG = document.getElementById("jenisG")?.value ?? "sin";
  const titik = bacaAngka("titik");
  if (![m, n, titik].every(Number.isFinite)) return null;

  const hasil = turunanProdukKuosien(operasi, m, n, jenisG, titik);
  if (!hasil) {
    return {
      peringatan: jenisG === "ln" && titik <= 0
        ? "ln(x) hanya terdefinisi untuk x > 0 bro."
        : "Penyebut g(x) bernilai nol di titik itu bro, jadi hasil bagi dan turunannya tidak terdefinisi."
    };
  }

  const f = formatPolinomial([m, n], 1);
  const g = teksFungsiDasar(jenisG);
  const turunanG = teksTurunanDasar(jenisG);
  const judul = operasi === "kali" ? `f(x) = (${f})·${g}` : `f(x) = (${f}) / ${g}`;
  const rumus = operasi === "kali"
    ? `(${formatAngka(m)})·${g} + (${f})·${turunanG}`
    : `[(${formatAngka(m)})·${g} − (${f})·${turunanG}] / ${g}²`;

  return {
    judul,
    html: tabelHasil([
      barisHasil("f′(x)", rumus, operasi === "kali" ? "aturan produk" : "aturan kuosien"),
      barisHasil(`f(${formatAngka(titik)})`, formatAngka(hasil.nilaiFungsi), "nilai fungsi di titik"),
      barisHasil(`f′(${formatAngka(titik)})`, formatAngka(hasil.nilaiTurunan), "laju perubahan sesaat")
    ]),
    langkah: operasi === "kali"
      ? "Aturan produk: turunan faktor pertama × faktor kedua, ditambah faktor pertama × turunan faktor kedua."
      : "Aturan kuosien: penyebut × turunan pembilang dikurangi pembilang × turunan penyebut, lalu dibagi kuadrat penyebut."
  };
}

function perbaruiHasilTurunan() {
  const output = document.getElementById("hasilTurunan");
  if (!output) return;
  simpanInputTurunan();

  let hasil;
  if (keadaanKalkulus.modeTurunan === "Polinomial") hasil = hasilPolinomial();
  else if (keadaanKalkulus.modeTurunan === "Trigonometri") hasil = hasilTrigonometri();
  else if (keadaanKalkulus.modeTurunan === "Eksponensial & Logaritma") hasil = hasilEksponensialLogaritma();
  else hasil = hasilProdukKuosien();

  if (!hasil) {
    output.className = "result warning";
    output.textContent = "Isi semua koefisien dan titik dengan angka yang valid bro. Desimal boleh memakai koma, misalnya 2,5.";
    return;
  }
  if (hasil.peringatan) {
    output.className = "result warning";
    output.textContent = hasil.peringatan;
    return;
  }
  if (/Infinity|NaN/.test(hasil.html)) {
    output.className = "result warning";
    output.textContent = "Hasilnya terlalu besar untuk ditampilkan dengan aman bro. Kecilkan koefisien atau titiknya.";
    return;
  }
  output.className = "result success";
  output.innerHTML = `<p><strong>${hasil.judul}</strong></p>${hasil.html}<p>${hasil.langkah}</p>`;
}

function kontrolMode() {
  const mode = keadaanKalkulus.modeTurunan;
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
      <p class="caption">Bentuknya f(x) = a·sin(bx), a·cos(bx), atau a·tan(bx). Titik x dalam radian.</p>
      ${bidangPilihan("jenis", "Fungsi:", ["sin", "cos", "tan"])}
      <div class="field-grid">
        ${bidangAngka("a", "Pengali a:")}
        ${bidangAngka("b", "Pengali dalam b:")}
      </div>`;
  }
  if (mode === "Eksponensial & Logaritma") {
    return `
      <p class="caption">Bentuknya f(x) = a·e^(bx) atau a·ln(bx).</p>
      ${bidangPilihan("jenis", "Fungsi:", ["exp", "ln"])}
      <div class="field-grid">
        ${bidangAngka("a", "Pengali a:")}
        ${bidangAngka("b", "Pengali dalam b:")}
      </div>`;
  }
  return `
    <p class="caption">Faktor pertama f(x) = mx + n. Faktor kedua g(x) dipilih dari fungsi dasar.</p>
    ${bidangPilihan("operasi", "Operasi:", ["kali", "bagi"])}
    <div class="field-grid">
      ${bidangAngka("m", "Koefisien x pada f (m):")}
      ${bidangAngka("n", "Konstanta f (n):")}
    </div>
    ${bidangPilihan("jenisG", "Fungsi g(x):", ["sin", "cos", "exp", "ln"])}`;
}

function renderBidangTurunan() {
  const panel = document.getElementById("panelTurunan");
  if (!panel) return;
  panel.innerHTML = `
    <h2>📈 Turunan</h2>
    <p class="caption">Turunan mengukur laju perubahan sesaat dan kemiringan garis singgung. Bentuk fungsinya dibatasi agar aturan dan domainnya jelas.</p>
    ${selectInput("modeTurunan", "Pilih Mode:", MODE_TURUNAN, keadaanKalkulus.modeTurunan)}
    ${kontrolMode()}
    ${bidangAngka("titik", "Nilai di x =")}
    <div id="hasilTurunan" class="result" aria-live="polite"></div>
    <p class="result info">Contoh trigonometri awal memakai x = 0,5235987756 radian, yaitu π/6. Turunan sin(2x) di titik itu hasilnya 1.</p>`;
  perbaruiHasilTurunan();
}

export const materiTurunan = {
  render(container) {
    container.innerHTML = `<section id="panelTurunan" class="panel"></section>`;
    renderBidangTurunan();
  },
  onChange(event) {
    if (event.target.id === "modeTurunan") {
      simpanInputTurunan();
      keadaanKalkulus.modeTurunan = event.target.value;
      renderBidangTurunan();
      return;
    }
    if (event.target.matches?.("[data-turunan-input]")) perbaruiHasilTurunan();
  },
  onInput(event) {
    if (event.target.matches?.("[data-turunan-input]")) perbaruiHasilTurunan();
  }
};
