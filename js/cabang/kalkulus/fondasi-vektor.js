import { selectInput } from "../../core/ui.js";
import {
  formatIndonesianNumber,
  parseIndonesianNumber,
  textNumberInput
} from "../../perkakas/hitung-nilai/shared.js";
import {
  arahVektor2DDerajat,
  crossProduct,
  dotProduct,
  komponenSkalarProyeksi,
  kurangVektor,
  panjangVektor,
  proyeksiVektor,
  sudutAntarVektorDerajat,
  tambahVektor,
  titikTengah,
  vektorSatuan
} from "./core.js";
import { keadaanKalkulus } from "./state.js";

const MODE_VEKTOR = ["Satu Vektor", "Dua Vektor", "Cross Product 3D", "Dua Titik"];
const SUMBU = ["x", "y", "z"];

const CONTOH_AWAL = {
  "Satu Vektor-2D": { aX: "3", aY: "4" },
  "Satu Vektor-3D": { aX: "2", aY: "3", aZ: "6" },
  "Dua Vektor-2D": { aX: "3", aY: "4", bX: "1", bY: "2" },
  "Dua Vektor-3D": { aX: "1", aY: "2", aZ: "3", bX: "4", bY: "5", bZ: "6" },
  "Cross Product 3D-3D": { aX: "1", aY: "2", aZ: "3", bX: "4", bY: "5", bZ: "6" },
  "Dua Titik-2D": { aX: "1", aY: "2", bX: "4", bY: "6" },
  "Dua Titik-3D": { aX: "1", aY: "2", aZ: "3", bX: "4", bY: "6", bZ: "3" }
};

function dimensiAktif() {
  return keadaanKalkulus.modeVektor === "Cross Product 3D"
    ? "3D"
    : keadaanKalkulus.dimensiVektor;
}

function kunciContoh() {
  return `${keadaanKalkulus.modeVektor}-${dimensiAktif()}`;
}

function nilaiAwal(id) {
  const tersimpan = keadaanKalkulus.inputVektor[kunciContoh()]?.[id];
  return tersimpan ?? CONTOH_AWAL[kunciContoh()]?.[id] ?? "0";
}

function simpanInputVektor() {
  const kunci = kunciContoh();
  keadaanKalkulus.inputVektor[kunci] ??= {};
  document.querySelectorAll("[data-vektor-input]").forEach((input) => {
    keadaanKalkulus.inputVektor[kunci][input.id] = input.value;
  });
}

function bidangKomponen(prefix, nama, dimensi) {
  const jumlah = dimensi === "3D" ? 3 : 2;
  const bidang = SUMBU.slice(0, jumlah).map((sumbu) => {
    const id = `${prefix}${sumbu.toUpperCase()}`;
    return textNumberInput(id, `${nama} ${sumbu}:`, nilaiAwal(id))
      .replace("<input ", `<input data-vektor-input="true" `);
  });
  return `<div class="field-grid${jumlah === 3 ? " field-grid-three" : ""}">${bidang.join("")}</div>`;
}

function bacaKomponen(prefix, dimensi) {
  const jumlah = dimensi === "3D" ? 3 : 2;
  return SUMBU.slice(0, jumlah).map((sumbu) => {
    const input = document.getElementById(`${prefix}${sumbu.toUpperCase()}`);
    return input ? parseIndonesianNumber(input.value) : Number.NaN;
  });
}

function formatAngka(nilai) {
  if (Object.is(nilai, -0)) nilai = 0;
  return formatIndonesianNumber(nilai, 6);
}

function formatVektor(vektor) {
  return `(${vektor.map(formatAngka).join("; ")})`;
}

function barisHasil(label, nilai, keterangan) {
  return `
    <div class="conversion-row">
      <strong>${label}</strong>
      <span>${nilai}</span>
      <span>${keterangan}</span>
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

function semuaBerhingga(...vektor) {
  return vektor.flat().every(Number.isFinite);
}

function hasilSatuVektor(a, dimensi) {
  const panjang = panjangVektor(a);
  const satuan = vektorSatuan(a);
  const baris = [
    barisHasil("Panjang |a|", formatAngka(panjang), "√(jumlah kuadrat komponen)"),
    barisHasil(
      "Vektor satuan â",
      satuan ? formatVektor(satuan) : "tidak ada",
      satuan ? "a dibagi panjangnya" : "vektor nol tidak punya arah"
    )
  ];
  if (dimensi === "2D") {
    const arah = arahVektor2DDerajat(a);
    baris.push(barisHasil(
      "Arah dari sumbu x+",
      arah === null ? "tidak ada" : `${formatAngka(arah)}°`,
      "berlawanan arah jarum jam"
    ));
  }
  return {
    html: tabelHasil(baris),
    langkah: dimensi === "2D"
      ? `|a| = √(${formatAngka(a[0])}² + ${formatAngka(a[1])}²) = ${formatAngka(panjang)}.`
      : `|a| = √(${formatAngka(a[0])}² + ${formatAngka(a[1])}² + ${formatAngka(a[2])}²) = ${formatAngka(panjang)}.`
  };
}

function hasilDuaVektor(a, b) {
  const dot = dotProduct(a, b);
  const sudut = sudutAntarVektorDerajat(a, b);
  const proyeksi = proyeksiVektor(a, b);
  const komponen = komponenSkalarProyeksi(a, b);
  const hubungan = sudut === null
    ? "sudut tidak terdefinisi bila salah satu vektor nol"
    : Math.abs(dot) < 1e-12
      ? "tegak lurus karena dot product nol"
      : dot > 0
        ? "sudut lancip karena dot product positif"
        : "sudut tumpul karena dot product negatif";

  return {
    html: tabelHasil([
      barisHasil("a + b", formatVektor(tambahVektor(a, b)), "komponen sejenis dijumlahkan"),
      barisHasil("a − b", formatVektor(kurangVektor(a, b)), "komponen sejenis dikurangkan"),
      barisHasil("a · b", formatAngka(dot), hubungan),
      barisHasil(
        "Sudut antarvektor",
        sudut === null ? "tidak ada" : `${formatAngka(sudut)}°`,
        "antara 0° dan 180°"
      ),
      barisHasil(
        "Proyeksi a pada b",
        proyeksi ? formatVektor(proyeksi) : "tidak ada",
        proyeksi ? "bagian a searah b" : "b adalah vektor nol"
      ),
      barisHasil(
        "Komponen skalar",
        komponen === null ? "tidak ada" : formatAngka(komponen),
        komponen === null ? "b adalah vektor nol" : "bertanda mengikuti arah b"
      )
    ]),
    langkah: `a · b = ${a.map((nilai, indeks) => `${formatAngka(nilai)}×${formatAngka(b[indeks])}`).join(" + ")} = ${formatAngka(dot)}.`
  };
}

function hasilCrossProduct(a, b) {
  const hasil = crossProduct(a, b);
  const besar = panjangVektor(hasil);
  return {
    html: tabelHasil([
      barisHasil("a × b", formatVektor(hasil), "tegak lurus terhadap a dan b"),
      barisHasil("Besar |a × b|", formatAngka(besar), "luas jajar genjang"),
      barisHasil("Luas segitiga", formatAngka(besar / 2), "setengah luas jajar genjang")
    ]),
    langkah: "Urutan penting bro: b × a hasilnya berlawanan tanda dari a × b."
  };
}

function hasilDuaTitik(a, b) {
  const perpindahan = kurangVektor(b, a);
  return {
    html: tabelHasil([
      barisHasil("Vektor AB", formatVektor(perpindahan), "B dikurangi A"),
      barisHasil("Jarak AB", formatAngka(panjangVektor(perpindahan)), "panjang vektor AB"),
      barisHasil("Titik tengah", formatVektor(titikTengah(a, b)), "rata-rata koordinat A dan B")
    ]),
    langkah: `AB = ${formatVektor(b)} − ${formatVektor(a)} = ${formatVektor(perpindahan)}.`
  };
}

function perbaruiHasilVektor() {
  const output = document.getElementById("hasilFondasiVektor");
  if (!output) return;
  simpanInputVektor();

  const dimensi = dimensiAktif();
  const a = bacaKomponen("a", dimensi);
  const perluB = keadaanKalkulus.modeVektor !== "Satu Vektor";
  const b = perluB ? bacaKomponen("b", dimensi) : [];

  if (!semuaBerhingga(a, b)) {
    output.className = "result warning";
    output.textContent = "Isi semua komponen dengan angka yang valid bro. Desimal boleh memakai koma, misalnya 2,5.";
    return;
  }
  if ([...a, ...b].some((nilai) => Math.abs(nilai) > 1e150)) {
    output.className = "result warning";
    output.textContent = "Komponennya terlalu besar untuk dihitung dengan aman bro. Kecilkan skalanya dulu.";
    return;
  }

  let hasil;
  if (keadaanKalkulus.modeVektor === "Satu Vektor") hasil = hasilSatuVektor(a, dimensi);
  else if (keadaanKalkulus.modeVektor === "Dua Vektor") hasil = hasilDuaVektor(a, b);
  else if (keadaanKalkulus.modeVektor === "Cross Product 3D") hasil = hasilCrossProduct(a, b);
  else hasil = hasilDuaTitik(a, b);

  output.className = "result success";
  output.innerHTML = `${hasil.html}<p>${hasil.langkah}</p>`;
}

function renderBidangVektor() {
  const panel = document.getElementById("panelFondasiVektor");
  if (!panel) return;
  const mode = keadaanKalkulus.modeVektor;
  const dimensi = dimensiAktif();
  const namaA = mode === "Dua Titik" ? "Titik A" : "Vektor a";
  const namaB = mode === "Dua Titik" ? "Titik B" : "Vektor b";
  const pilihanDimensi = mode === "Cross Product 3D"
    ? `<p class="caption">Cross product pada materi ini khusus vektor 3D.</p>`
    : selectInput("dimensiVektor", "Dimensi:", ["2D", "3D"], dimensi);

  panel.innerHTML = `
    <h2>🧭 Fondasi Vektor</h2>
    <p class="caption">Vektor punya besar dan arah. Materi ini bekal sebelum gradien, divergensi, curl, dan integral garis.</p>
    ${selectInput("modeVektor", "Pilih Mode:", MODE_VEKTOR, mode)}
    ${pilihanDimensi}
    <h3>${namaA}</h3>
    ${bidangKomponen("a", namaA, dimensi)}
    ${mode === "Satu Vektor" ? "" : `<h3>${namaB}</h3>${bidangKomponen("b", namaB, dimensi)}`}
    <div id="hasilFondasiVektor" class="result" aria-live="polite"></div>
    <p class="result info">Komponen boleh negatif dan desimal. Vektor nol panjangnya nol, tetapi tidak mempunyai arah atau vektor satuan.</p>`;
  perbaruiHasilVektor();
}

export const materiFondasiVektor = {
  render(container) {
    container.innerHTML = `<section id="panelFondasiVektor" class="panel"></section>`;
    renderBidangVektor();
  },
  onChange(event) {
    if (event.target.id === "modeVektor") {
      simpanInputVektor();
      keadaanKalkulus.modeVektor = event.target.value;
      renderBidangVektor();
      return;
    }
    if (event.target.id === "dimensiVektor") {
      simpanInputVektor();
      keadaanKalkulus.dimensiVektor = event.target.value;
      renderBidangVektor();
      return;
    }
    if (event.target.matches?.("[data-vektor-input]")) perbaruiHasilVektor();
  },
  onInput(event) {
    if (event.target.matches?.("[data-vektor-input]")) perbaruiHasilVektor();
  }
};
