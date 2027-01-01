import { selectInput } from "../../core/ui.js";
import {
  formatIndonesianNumber,
  parseIndonesianNumber,
  textNumberInput
} from "../../perkakas/hitung-nilai/shared.js";
import {
  MONOMIAL_MEDAN,
  integralGarisSegmen,
  integralGaussBola,
  integralGreenLingkaran,
  integralStokesCakramDatar
} from "./core.js";
import { keadaanKalkulus } from "./state.js";

const MODE_INTEGRAL_VEKTOR = [
  "Integral Garis Lurus",
  "Teorema Green",
  "Teorema Stokes",
  "Teorema Gauss"
];

const CONTOH_AWAL = {
  "Integral Garis Lurus": {
    koefP: "-1", jenisP: "y", koefQ: "1", jenisQ: "x", koefR: "0", jenisR: "1",
    awalX: "1", awalY: "0", awalZ: "0", akhirX: "0", akhirY: "1", akhirZ: "0"
  },
  "Teorema Green": {
    koefP: "-1", jenisP: "y", koefQ: "1", jenisQ: "x", koefR: "0", jenisR: "1",
    radius: "1", orientasi: "positif"
  },
  "Teorema Stokes": {
    koefP: "-1", jenisP: "y", koefQ: "1", jenisQ: "x", koefR: "0", jenisR: "1",
    radius: "1", orientasi: "positif"
  },
  "Teorema Gauss": {
    koefP: "1", jenisP: "x", koefQ: "1", jenisQ: "y", koefR: "1", jenisR: "z",
    radius: "1", orientasi: "positif"
  }
};

function nilaiAwal(id) {
  return keadaanKalkulus.inputIntegralVektor[keadaanKalkulus.modeIntegralVektor]?.[id] ??
    CONTOH_AWAL[keadaanKalkulus.modeIntegralVektor]?.[id] ?? "0";
}

function simpanInput() {
  const mode = keadaanKalkulus.modeIntegralVektor;
  keadaanKalkulus.inputIntegralVektor[mode] ??= {};
  document.querySelectorAll("[data-integral-vektor-input]").forEach((input) => {
    keadaanKalkulus.inputIntegralVektor[mode][input.id] = input.value;
  });
}

function bidangAngka(id, label) {
  return textNumberInput(id, label, nilaiAwal(id))
    .replace("<input ", `<input data-integral-vektor-input="true" `);
}

function bidangPilihan(id, label, pilihan) {
  return selectInput(id, label, pilihan, nilaiAwal(id))
    .replace("<select ", `<select data-integral-vektor-input="true" `);
}

function bacaAngka(id) {
  return parseIndonesianNumber(document.getElementById(id)?.value ?? "");
}

function formatAngka(nilai) {
  if (Object.is(nilai, -0)) nilai = 0;
  return formatIndonesianNumber(nilai, 6);
}

function formatVektor(vektor) {
  return `(${vektor.map(formatAngka).join("; ")})`;
}

function formatSuku(koefisien, pangkat) {
  if (koefisien === 0) return "0";
  const variabel = ["x", "y", "z"].map((nama, indeks) => {
    if (!pangkat[indeks]) return "";
    return pangkat[indeks] === 1 ? nama : `${nama}²`;
  }).join("");
  if (!variabel) return formatAngka(koefisien);
  if (koefisien === 1) return variabel;
  if (koefisien === -1) return `−${variabel}`;
  return `${formatAngka(koefisien)}${variabel}`;
}

function komponenMedan() {
  const komponen = [
    ["koefP", "jenisP"], ["koefQ", "jenisQ"], ["koefR", "jenisR"]
  ].map(([idKoefisien, idJenis]) => {
    const koefisien = bacaAngka(idKoefisien);
    const jenis = document.getElementById(idJenis)?.value ?? "1";
    return { koefisien, jenis, pangkat: MONOMIAL_MEDAN[jenis] };
  });
  return komponen.every((item) => Number.isFinite(item.koefisien) && item.pangkat)
    ? komponen : null;
}

function teksMedan(komponen) {
  return `F = (${komponen.map((item) => formatSuku(item.koefisien, item.pangkat)).join("; ")})`;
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
        <span>Hasil</span><span>Nilai</span><span>Ketentuan</span>
      </div>
      ${baris.join("")}
    </div>`;
}

function hasilGaris() {
  const komponen = komponenMedan();
  const awal = ["awalX", "awalY", "awalZ"].map(bacaAngka);
  const akhir = ["akhirX", "akhirY", "akhirZ"].map(bacaAngka);
  if (!komponen || ![...awal, ...akhir].every(Number.isFinite)) return null;
  const hasil = integralGarisSegmen(komponen, awal, akhir);
  return {
    judul: teksMedan(komponen),
    html: tabelHasil([
      barisHasil("Lintasan", `${formatVektor(awal)} → ${formatVektor(akhir)}`, "segmen lurus"),
      barisHasil("∫ F · dr", formatAngka(hasil), "arah lintasan menentukan tanda")
    ]),
    langkah: "Lintasan diparameterkan r(t) = A + t(B−A), 0 ≤ t ≤ 1. Membalik arah lintasan mengubah tanda integral garis."
  };
}

function hasilTeorema() {
  const komponen = komponenMedan();
  const radius = bacaAngka("radius");
  const orientasiTeks = document.getElementById("orientasi")?.value ?? "positif";
  const orientasi = orientasiTeks === "positif" ? 1 : -1;
  if (!komponen || !Number.isFinite(radius)) return null;
  if (radius <= 0) return { peringatan: "Radius harus lebih dari 0 bro." };

  const mode = keadaanKalkulus.modeIntegralVektor;
  let hasil;
  let label;
  let ketentuan;
  let langkah;
  if (mode === "Teorema Green") {
    hasil = integralGreenLingkaran(komponen, radius, orientasi);
    label = "∮ F · dr";
    ketentuan = orientasi > 0 ? "lingkaran berlawanan jarum jam" : "lingkaran searah jarum jam";
    langkah = "Green mengubah integral garis tertutup menjadi integral ganda (∂Q/∂x − ∂P/∂y) pada cakram. Orientasi positif adalah berlawanan jarum jam.";
  } else if (mode === "Teorema Stokes") {
    hasil = integralStokesCakramDatar(komponen, radius, orientasi);
    label = "∮ F · dr = ∬ curl F · n dS";
    ketentuan = orientasi > 0 ? "normal cakram +z" : "normal cakram −z";
    langkah = "Stokes memakai komponen curl searah normal permukaan. Untuk cakram datar z=0 dengan normal +z, yang dipakai curl komponen z dan batasnya berlawanan jarum jam dilihat dari atas.";
  } else {
    hasil = integralGaussBola(komponen, radius, orientasi);
    label = "∯ F · n dS";
    ketentuan = orientasi > 0 ? "normal bola keluar" : "normal bola masuk";
    langkah = "Gauss mengubah fluks melalui permukaan tertutup menjadi integral volume divergensi F. Orientasi positif adalah normal keluar.";
  }
  return {
    judul: teksMedan(komponen),
    html: tabelHasil([
      barisHasil("Radius", formatAngka(radius), mode === "Teorema Gauss" ? "bola" : "lingkaran/cakram z=0"),
      barisHasil(label, formatAngka(hasil), ketentuan)
    ]),
    langkah
  };
}

function perbaruiHasil() {
  const output = document.getElementById("hasilIntegralVektor");
  if (!output) return;
  simpanInput();
  const hasil = keadaanKalkulus.modeIntegralVektor === "Integral Garis Lurus"
    ? hasilGaris() : hasilTeorema();
  if (!hasil) {
    output.className = "result warning";
    output.textContent = "Isi semua koefisien, titik, dan radius dengan angka yang valid bro. Desimal boleh memakai koma.";
    return;
  }
  if (hasil.peringatan) {
    output.className = "result warning";
    output.textContent = hasil.peringatan;
    return;
  }
  if (/Infinity|NaN/.test(hasil.html)) {
    output.className = "result warning";
    output.textContent = "Hasilnya terlalu besar untuk ditampilkan dengan aman bro. Kecilkan koefisien atau radiusnya.";
    return;
  }
  output.className = "result success";
  output.innerHTML = `<p><strong>${hasil.judul}</strong></p>${hasil.html}<p>${hasil.langkah}</p>`;
}

function kontrolKomponen() {
  const pilihan = Object.keys(MONOMIAL_MEDAN);
  return `
    <p class="caption">Setiap komponen F = (P; Q; R) berupa satu suku monomial agar integralnya eksak dan orientasinya jelas.</p>
    <div class="field-grid">
      ${bidangAngka("koefP", "Koefisien P:")}
      ${bidangPilihan("jenisP", "Monomial P:", pilihan)}
      ${bidangAngka("koefQ", "Koefisien Q:")}
      ${bidangPilihan("jenisQ", "Monomial Q:", pilihan)}
      ${bidangAngka("koefR", "Koefisien R:")}
      ${bidangPilihan("jenisR", "Monomial R:", pilihan)}
    </div>`;
}

function kontrolMode() {
  if (keadaanKalkulus.modeIntegralVektor === "Integral Garis Lurus") {
    return `
      <div class="field-grid">
        ${bidangAngka("awalX", "Titik awal x:")}${bidangAngka("awalY", "Titik awal y:")}${bidangAngka("awalZ", "Titik awal z:")}
        ${bidangAngka("akhirX", "Titik akhir x:")}${bidangAngka("akhirY", "Titik akhir y:")}${bidangAngka("akhirZ", "Titik akhir z:")}
      </div>`;
  }
  const labelOrientasi = keadaanKalkulus.modeIntegralVektor === "Teorema Gauss"
    ? "Orientasi normal:" : "Orientasi positif/negatif:";
  return `
    <div class="field-grid">
      ${bidangAngka("radius", "Radius:")}
      ${bidangPilihan("orientasi", labelOrientasi, ["positif", "negatif"])}
    </div>`;
}

function renderBidang() {
  const panel = document.getElementById("panelIntegralVektor");
  if (!panel) return;
  panel.innerHTML = `
    <h2>🌀 Integral Vektor</h2>
    <p class="caption">Integral garis dan teorema Green, Stokes, Gauss dalam bentuk terpandu. Orientasi selalu ditampilkan karena menentukan tanda hasil.</p>
    ${selectInput("modeIntegralVektor", "Pilih Mode:", MODE_INTEGRAL_VEKTOR, keadaanKalkulus.modeIntegralVektor)}
    ${kontrolKomponen()}
    ${kontrolMode()}
    <div id="hasilIntegralVektor" class="result" aria-live="polite"></div>
    <p class="result info">Contoh Green/Stokes F = (−y; x; 0), radius 1, orientasi positif hasilnya 2π ≈ 6,283185. Contoh Gauss F = (x; y; z), bola radius 1, normal keluar hasilnya 4π ≈ 12,566371.</p>`;
  perbaruiHasil();
}

export const materiIntegralVektor = {
  render(container) {
    container.innerHTML = `<section id="panelIntegralVektor" class="panel"></section>`;
    renderBidang();
  },
  onChange(event) {
    if (event.target.id === "modeIntegralVektor") {
      simpanInput();
      keadaanKalkulus.modeIntegralVektor = event.target.value;
      renderBidang();
      return;
    }
    if (event.target.matches?.("[data-integral-vektor-input]")) perbaruiHasil();
  },
  onInput(event) {
    if (event.target.matches?.("[data-integral-vektor-input]")) perbaruiHasil();
  }
};
