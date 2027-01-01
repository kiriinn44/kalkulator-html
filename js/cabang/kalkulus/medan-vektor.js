import { selectInput } from "../../core/ui.js";
import {
  formatIndonesianNumber,
  parseIndonesianNumber,
  textNumberInput
} from "../../perkakas/hitung-nilai/shared.js";
import {
  MONOMIAL_MEDAN,
  curlIdentikNol,
  divergensiCurlMonomial,
  gradienKuadratTigaVariabel,
  turunanBerarah,
  turunanParsialMonomial
} from "./core.js";
import { keadaanKalkulus } from "./state.js";

const MODE_MEDAN = [
  "Gradien & Turunan Berarah",
  "Divergensi & Curl",
  "Cek Medan Konservatif"
];

const CONTOH_AWAL = {
  "Gradien & Turunan Berarah": {
    a: "1", b: "2", c: "3", d: "0", e: "0", f: "0", g: "0", h: "0", i: "0", j: "0",
    x: "1", y: "2", z: "3", arahX: "1", arahY: "0", arahZ: "0"
  },
  "Divergensi & Curl": {
    koefP: "1", jenisP: "x²y", koefQ: "1", jenisQ: "yz", koefR: "1", jenisR: "xz",
    x: "1", y: "2", z: "3"
  },
  "Cek Medan Konservatif": {
    koefP: "2", jenisP: "x", koefQ: "2", jenisQ: "y", koefR: "2", jenisR: "z",
    x: "1", y: "2", z: "3"
  }
};

function nilaiAwal(id) {
  return keadaanKalkulus.inputMedanVektor[keadaanKalkulus.modeMedanVektor]?.[id] ??
    CONTOH_AWAL[keadaanKalkulus.modeMedanVektor]?.[id] ?? "0";
}

function simpanInputMedan() {
  const mode = keadaanKalkulus.modeMedanVektor;
  keadaanKalkulus.inputMedanVektor[mode] ??= {};
  document.querySelectorAll("[data-medan-input]").forEach((input) => {
    keadaanKalkulus.inputMedanVektor[mode][input.id] = input.value;
  });
}

function bidangAngka(id, label) {
  return textNumberInput(id, label, nilaiAwal(id))
    .replace("<input ", `<input data-medan-input="true" `);
}

function bidangPilihan(id, label, pilihan) {
  return selectInput(id, label, pilihan, nilaiAwal(id))
    .replace("<select ", `<select data-medan-input="true" `);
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

function titik() {
  return ["x", "y", "z"].map(bacaAngka);
}

function formatSukuMonomial(koefisien, pangkat) {
  if (koefisien === 0) return "0";
  const variabel = ["x", "y", "z"].map((nama, indeks) => {
    if (pangkat[indeks] === 0) return "";
    return pangkat[indeks] === 1 ? nama : `${nama}${pangkat[indeks] === 2 ? "²" : `^${pangkat[indeks]}`}`;
  }).join("");
  if (!variabel) return formatAngka(koefisien);
  if (koefisien === 1) return variabel;
  if (koefisien === -1) return `−${variabel}`;
  return `${formatAngka(koefisien)}${variabel}`;
}

function komponenMedan() {
  const data = [
    ["koefP", "jenisP"],
    ["koefQ", "jenisQ"],
    ["koefR", "jenisR"]
  ].map(([idKoefisien, idJenis]) => {
    const koefisien = bacaAngka(idKoefisien);
    const jenis = document.getElementById(idJenis)?.value ?? "1";
    return { koefisien, jenis, pangkat: MONOMIAL_MEDAN[jenis] };
  });
  return data.every((item) => Number.isFinite(item.koefisien) && item.pangkat) ? data : null;
}

function teksMedan(komponen) {
  return `F = (${komponen.map((item) => formatSukuMonomial(item.koefisien, item.pangkat)).join("; ")})`;
}

function teksTurunanParsial(komponen, variabel) {
  const turunan = turunanParsialMonomial(komponen.koefisien, komponen.pangkat, variabel);
  return turunan ? formatSukuMonomial(turunan.koefisien, turunan.pangkat) : "0";
}

function hasilGradien() {
  const koefisien = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"].map(bacaAngka);
  const titikNilai = titik();
  const arah = ["arahX", "arahY", "arahZ"].map(bacaAngka);
  if (![...koefisien, ...titikNilai, ...arah].every(Number.isFinite)) return null;
  const gradien = gradienKuadratTigaVariabel(koefisien, titikNilai);
  const berarah = turunanBerarah(gradien, arah);
  if (!berarah) return { peringatan: "Vektor arah tidak boleh nol bro, karena arahnya tidak tertentu." };
  const [a, b, c, d, e, f, g, h, i, j] = koefisien;
  const suku = [
    [a, "x²"], [b, "y²"], [c, "z²"], [d, "xy"], [e, "xz"],
    [f, "yz"], [g, "x"], [h, "y"], [i, "z"], [j, ""]
  ].filter(([nilai]) => nilai !== 0)
    .map(([nilai, variabel], indeks) => {
      const tanda = nilai < 0 ? "−" : indeks ? "+" : "";
      const besar = Math.abs(nilai);
      const angka = variabel && besar === 1 ? "" : formatAngka(besar);
      return `${tanda}${tanda && indeks ? " " : ""}${angka}${variabel}`;
    }).join(" ") || "0";
  return {
    judul: `f(x,y,z) = ${suku}`,
    html: tabelHasil([
      barisHasil("∇f di titik", formatVektor(gradien), `di ${formatVektor(titikNilai)}`),
      barisHasil("|∇f|", formatAngka(Math.hypot(...gradien)), "laju naik tercuram"),
      barisHasil("Vektor satuan arah", formatVektor(berarah.satuan), "arah dibagi panjangnya"),
      barisHasil("Turunan berarah", formatAngka(berarah.nilai), "∇f · vektor satuan arah")
    ]),
    langkah: "Gradien berisi turunan parsial terhadap x, y, lalu z. Turunan berarah wajib memakai vektor arah satuan, bukan vektor arah mentah."
  };
}

function hasilDivergensiCurl() {
  const komponen = komponenMedan();
  const titikNilai = titik();
  if (!komponen || !titikNilai.every(Number.isFinite)) return null;
  const hasil = divergensiCurlMonomial(komponen, titikNilai);
  return {
    judul: teksMedan(komponen),
    html: tabelHasil([
      barisHasil("∂P/∂x", teksTurunanParsial(komponen[0], 0), "turunan komponen pertama"),
      barisHasil("∂Q/∂y", teksTurunanParsial(komponen[1], 1), "turunan komponen kedua"),
      barisHasil("∂R/∂z", teksTurunanParsial(komponen[2], 2), "turunan komponen ketiga"),
      barisHasil(`div F di ${formatVektor(titikNilai)}`, formatAngka(hasil.divergensi), "jumlah ketiga turunan di atas"),
      barisHasil(`curl F di ${formatVektor(titikNilai)}`, formatVektor(hasil.curl), "(R_y−Q_z; P_z−R_x; Q_x−P_y)")
    ]),
    langkah: "Divergensi mengukur sumber/penyerap aliran di titik. Curl mengukur kecenderungan berputar; urutan komponennya tidak boleh tertukar."
  };
}

function hasilKonservatif() {
  const komponen = komponenMedan();
  const titikNilai = titik();
  if (!komponen || !titikNilai.every(Number.isFinite)) return null;
  const konservatif = curlIdentikNol(komponen);
  const hasil = divergensiCurlMonomial(komponen, titikNilai);
  return {
    judul: teksMedan(komponen),
    html: tabelHasil([
      barisHasil("curl F identik nol?", konservatif ? "Ya" : "Tidak", "dicek sebagai rumus, bukan hanya satu titik"),
      barisHasil(`curl F di ${formatVektor(titikNilai)}`, formatVektor(hasil.curl), "nilai di titik contoh"),
      barisHasil("Kesimpulan", konservatif ? "Konservatif" : "Tidak konservatif", "untuk medan polinomial di seluruh ruang")
    ]),
    langkah: konservatif
      ? "Karena curl-nya nol untuk semua titik dan domainnya seluruh ruang, medan ini mempunyai fungsi potensial."
      : "Curl tidak identik nol, jadi medan ini tidak bisa menjadi gradien fungsi potensial di seluruh ruang."
  };
}

function perbaruiHasilMedan() {
  const output = document.getElementById("hasilMedanVektor");
  if (!output) return;
  simpanInputMedan();
  let hasil;
  if (keadaanKalkulus.modeMedanVektor === "Gradien & Turunan Berarah") hasil = hasilGradien();
  else if (keadaanKalkulus.modeMedanVektor === "Divergensi & Curl") hasil = hasilDivergensiCurl();
  else hasil = hasilKonservatif();

  if (!hasil) {
    output.className = "result warning";
    output.textContent = "Isi semua koefisien, titik, dan arah dengan angka yang valid bro. Desimal boleh memakai koma.";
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

function kontrolKomponen() {
  const pilihan = Object.keys(MONOMIAL_MEDAN);
  return `
    <p class="caption">Setiap komponen F = (P; Q; R) berupa satu suku monomial, misalnya P = x²y, Q = yz, R = xz.</p>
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
  if (keadaanKalkulus.modeMedanVektor !== "Gradien & Turunan Berarah") return kontrolKomponen();
  return `
    <p class="caption">Bentuknya f = ax² + by² + cz² + dxy + exz + fyz + gx + hy + iz + j.</p>
    <div class="field-grid">
      ${bidangAngka("a", "a (x²):")}${bidangAngka("b", "b (y²):")}${bidangAngka("c", "c (z²):")}
      ${bidangAngka("d", "d (xy):")}${bidangAngka("e", "e (xz):")}${bidangAngka("f", "f (yz):")}
      ${bidangAngka("g", "g (x):")}${bidangAngka("h", "h (y):")}${bidangAngka("i", "i (z):")}
      ${bidangAngka("j", "j (konstanta):")}
    </div>
    <div class="field-grid">
      ${bidangAngka("arahX", "Arah x:")}${bidangAngka("arahY", "Arah y:")}${bidangAngka("arahZ", "Arah z:")}
    </div>`;
}

function renderBidangMedan() {
  const panel = document.getElementById("panelMedanVektor");
  if (!panel) return;
  panel.innerHTML = `
    <h2>🧭 Medan Vektor</h2>
    <p class="caption">Gradien, divergensi, dan curl dihitung dari turunan parsial. Bentuk fungsinya dibatasi agar rumusnya bisa dicek persis.</p>
    ${selectInput("modeMedanVektor", "Pilih Mode:", MODE_MEDAN, keadaanKalkulus.modeMedanVektor)}
    ${kontrolMode()}
    <div class="field-grid">
      ${bidangAngka("x", "Titik x:")}${bidangAngka("y", "Titik y:")}${bidangAngka("z", "Titik z:")}
    </div>
    <div id="hasilMedanVektor" class="result" aria-live="polite"></div>
    <p class="result info">Contoh divergensi/curl awal F = (x²y; yz; xz) di (1; 2; 3): divergensinya 8 dan curl-nya (−2; −3; −1).</p>`;
  perbaruiHasilMedan();
}

export const materiMedanVektor = {
  render(container) {
    container.innerHTML = `<section id="panelMedanVektor" class="panel"></section>`;
    renderBidangMedan();
  },
  onChange(event) {
    if (event.target.id === "modeMedanVektor") {
      simpanInputMedan();
      keadaanKalkulus.modeMedanVektor = event.target.value;
      renderBidangMedan();
      return;
    }
    if (event.target.matches?.("[data-medan-input]")) perbaruiHasilMedan();
  },
  onInput(event) {
    if (event.target.matches?.("[data-medan-input]")) perbaruiHasilMedan();
  }
};
