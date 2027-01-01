import { selectInput } from "../../core/ui.js";
import {
  formatIndonesianNumber,
  parseIndonesianNumber,
  textNumberInput
} from "../../perkakas/hitung-nilai/shared.js";
import {
  derajatPolinomialKuadrat,
  limitRasionalDiTitik,
  limitRasionalTakHingga,
  nilaiPolinomialKuadrat
} from "./core.js";
import { keadaanKalkulus } from "./state.js";

const MODE_LIMIT = ["Limit di Titik", "Limit Tak Hingga", "Kekontinuan di Titik"];

const CONTOH_AWAL = {
  "Limit di Titik": {
    pembilangA: "1", pembilangB: "0", pembilangC: "-1",
    penyebutA: "0", penyebutB: "1", penyebutC: "-1", titik: "1"
  },
  "Limit Tak Hingga": {
    pembilangA: "2", pembilangB: "0", pembilangC: "3",
    penyebutA: "1", penyebutB: "0", penyebutC: "-1", arah: "x → ∞"
  },
  "Kekontinuan di Titik": {
    pembilangA: "1", pembilangB: "0", pembilangC: "0",
    penyebutA: "0", penyebutB: "0", penyebutC: "1", titik: "2",
    nilaiFungsiJenis: "Mengikuti rumus", nilaiFungsiKhusus: "4"
  }
};

function nilaiAwal(id) {
  return keadaanKalkulus.inputLimit[keadaanKalkulus.modeLimit]?.[id] ??
    CONTOH_AWAL[keadaanKalkulus.modeLimit]?.[id] ?? "0";
}

function simpanInputLimit() {
  const mode = keadaanKalkulus.modeLimit;
  keadaanKalkulus.inputLimit[mode] ??= {};
  document.querySelectorAll("[data-limit-input]").forEach((input) => {
    keadaanKalkulus.inputLimit[mode][input.id] = input.value;
  });
}

function bidangAngka(id, label) {
  return textNumberInput(id, label, nilaiAwal(id))
    .replace("<input ", `<input data-limit-input="true" `);
}

function bidangPolinomial(prefix, nama) {
  return `
    <h3>${nama}</h3>
    <div class="field-grid field-grid-three">
      ${bidangAngka(`${prefix}A`, "Koefisien x²:")}
      ${bidangAngka(`${prefix}B`, "Koefisien x:")}
      ${bidangAngka(`${prefix}C`, "Konstanta:")}
    </div>`;
}

function bacaPolinomial(prefix) {
  return ["A", "B", "C"].map((akhiran) =>
    parseIndonesianNumber(document.getElementById(`${prefix}${akhiran}`)?.value ?? "")
  );
}

function formatAngka(nilai) {
  if (nilai === Infinity) return "∞";
  if (nilai === -Infinity) return "−∞";
  if (Object.is(nilai, -0)) nilai = 0;
  return formatIndonesianNumber(nilai, 6);
}

function formatSuku(koefisien, pangkat, pertama) {
  if (koefisien === 0) return "";
  const tanda = koefisien < 0 ? "−" : pertama ? "" : "+";
  const besar = Math.abs(koefisien);
  const variabel = pangkat === 2 ? "x²" : pangkat === 1 ? "x" : "";
  const angka = variabel && besar === 1 ? "" : formatAngka(besar);
  return `${tanda}${tanda && !pertama ? " " : ""}${angka}${variabel}`;
}

function formatPolinomial([a, b, c]) {
  const suku = [
    formatSuku(a, 2, true),
    formatSuku(b, 1, a === 0),
    formatSuku(c, 0, a === 0 && b === 0)
  ].filter(Boolean);
  return suku.length ? suku.join(" ") : "0";
}

function formatFungsi(pembilang, penyebut) {
  const atas = formatPolinomial(pembilang);
  if (derajatPolinomialKuadrat(penyebut) === 0 && penyebut[2] === 1) return atas;
  return `(${atas}) / (${formatPolinomial(penyebut)})`;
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
        <span>Hasil</span><span>Nilai</span><span>Alasan</span>
      </div>
      ${baris.join("")}
    </div>`;
}

function teksHasilLimit(hasil) {
  if (hasil.jenis === "berhingga") return formatAngka(hasil.nilai);
  if (hasil.jenis === "tak-hingga") return formatAngka(hasil.nilai);
  if (hasil.jenis === "tidak-ada") return "tidak ada";
  return "tidak valid";
}

function alasanLimit(hasil) {
  if (hasil.cara === "substitusi") return "penyebut di titik itu tidak nol";
  if (hasil.cara === "faktorisasi") return "faktor bersama dicoret untuk x ≠ titik";
  if (hasil.cara === "kutub") return "penyebut menuju nol, pembilang tidak";
  if (hasil.cara === "pembilang-nol") return "fungsi bernilai nol di daerah definisinya";
  if (hasil.cara === "derajat") return "dibandingkan dari suku pangkat tertinggi";
  return "periksa kembali bentuk fungsinya";
}

function hasilLimitDiTitik(pembilang, penyebut, titik) {
  const hasil = limitRasionalDiTitik(pembilang, penyebut, titik);
  if (hasil.jenis === "tidak-valid") {
    return { peringatan: "Penyebutnya nol untuk semua x bro, jadi fungsinya tidak terdefinisi." };
  }
  const baris = [
    barisHasil(`lim x→${formatAngka(titik)} f(x)`, teksHasilLimit(hasil), alasanLimit(hasil))
  ];
  if (hasil.jenis === "tidak-ada") {
    baris.push(
      barisHasil("Dari kiri", formatAngka(hasil.kiri), "limit satu sisi kiri"),
      barisHasil("Dari kanan", formatAngka(hasil.kanan), "limit satu sisi kanan")
    );
  }
  const nilaiPenyebut = nilaiPolinomialKuadrat(penyebut, titik);
  const langkah = hasil.cara === "faktorisasi"
    ? `Substitusi awal memberi bentuk 0/0. Faktorkan lalu coret faktor bersama untuk x ≠ ${formatAngka(titik)}; nilai fungsi di titik itu sendiri tidak menentukan limit.`
    : hasil.cara === "substitusi"
      ? `Penyebut di x = ${formatAngka(titik)} adalah ${formatAngka(nilaiPenyebut)}, tidak nol, jadi substitusi langsung sah.`
      : "Perhatikan tanda dari kiri dan kanan titik karena penyebutnya menuju nol.";
  return { html: tabelHasil(baris), langkah };
}

function hasilLimitTakHingga(pembilang, penyebut, arahTeks) {
  const arah = arahTeks.includes("−∞") ? -1 : 1;
  const hasil = limitRasionalTakHingga(pembilang, penyebut, arah);
  if (hasil.jenis === "tidak-valid") {
    return { peringatan: "Penyebutnya nol untuk semua x bro, jadi fungsinya tidak terdefinisi." };
  }
  return {
    html: tabelHasil([
      barisHasil(`lim ${arahTeks} f(x)`, teksHasilLimit(hasil), alasanLimit(hasil))
    ]),
    langkah: "Bagi pembilang dan penyebut dengan pangkat x tertinggi pada penyebut; suku yang masih mempunyai x di penyebut menuju nol."
  };
}

function hasilKekontinuan(pembilang, penyebut, titik) {
  const limit = limitRasionalDiTitik(pembilang, penyebut, titik);
  if (limit.jenis === "tidak-valid") {
    return { peringatan: "Penyebutnya nol untuk semua x bro, jadi fungsinya tidak terdefinisi." };
  }

  const jenisNilai = document.getElementById("nilaiFungsiJenis")?.value ?? "Mengikuti rumus";
  let nilaiFungsi = null;
  if (jenisNilai === "Mengikuti rumus") {
    const nilaiPenyebut = nilaiPolinomialKuadrat(penyebut, titik);
    if (nilaiPenyebut !== 0) {
      nilaiFungsi = nilaiPolinomialKuadrat(pembilang, titik) / nilaiPenyebut;
    }
  } else if (jenisNilai === "Nilai khusus") {
    nilaiFungsi = parseIndonesianNumber(
      document.getElementById("nilaiFungsiKhusus")?.value ?? ""
    );
    if (!Number.isFinite(nilaiFungsi)) {
      return { peringatan: "Isi nilai khusus f di titik itu dengan angka yang valid bro." };
    }
  }

  const limitAda = limit.jenis === "berhingga";
  const nilaiAda = nilaiFungsi !== null;
  const sama = limitAda && nilaiAda &&
    Math.abs(limit.nilai - nilaiFungsi) <= 1e-10 * Math.max(1, Math.abs(limit.nilai));
  const kontinu = limitAda && nilaiAda && sama;

  return {
    html: tabelHasil([
      barisHasil("Limit di titik", teksHasilLimit(limit), alasanLimit(limit)),
      barisHasil(`f(${formatAngka(titik)})`, nilaiAda ? formatAngka(nilaiFungsi) : "tidak terdefinisi", "nilai fungsi tepat di titik"),
      barisHasil("Kesimpulan", kontinu ? "kontinu" : "tidak kontinu", kontinu ? "limit = nilai fungsi" : "salah satu syarat kontinuitas gagal")
    ]),
    langkah: "Kontinu di satu titik bila f terdefinisi di titik itu, limitnya ada berhingga, dan limitnya sama dengan nilai fungsinya."
  };
}

function perbaruiHasilLimit() {
  const output = document.getElementById("hasilLimitKekontinuan");
  if (!output) return;
  simpanInputLimit();

  const pembilang = bacaPolinomial("pembilang");
  const penyebut = bacaPolinomial("penyebut");
  const titik = parseIndonesianNumber(document.getElementById("titik")?.value ?? "0");
  const semuaAngka = [...pembilang, ...penyebut];
  if (keadaanKalkulus.modeLimit !== "Limit Tak Hingga") semuaAngka.push(titik);

  if (!semuaAngka.every(Number.isFinite)) {
    output.className = "result warning";
    output.textContent = "Isi semua koefisien dan titik dengan angka yang valid bro. Desimal boleh memakai koma, misalnya 2,5.";
    return;
  }

  let hasil;
  if (keadaanKalkulus.modeLimit === "Limit di Titik") {
    hasil = hasilLimitDiTitik(pembilang, penyebut, titik);
  } else if (keadaanKalkulus.modeLimit === "Limit Tak Hingga") {
    hasil = hasilLimitTakHingga(
      pembilang,
      penyebut,
      document.getElementById("arah")?.value ?? "x → ∞"
    );
  } else {
    hasil = hasilKekontinuan(pembilang, penyebut, titik);
  }

  if (hasil.peringatan) {
    output.className = "result warning";
    output.textContent = hasil.peringatan;
    return;
  }
  output.className = "result success";
  output.innerHTML = `
    <p><strong>f(x) = ${formatFungsi(pembilang, penyebut)}</strong></p>
    ${hasil.html}
    <p>${hasil.langkah}</p>`;
}

function renderBidangLimit() {
  const panel = document.getElementById("panelLimitKekontinuan");
  if (!panel) return;
  const mode = keadaanKalkulus.modeLimit;
  const kontrolTambahan = mode === "Limit Tak Hingga"
    ? selectInput("arah", "Arah Limit:", ["x → ∞", "x → −∞"], nilaiAwal("arah"))
        .replace("<select ", `<select data-limit-input="true" `)
    : bidangAngka("titik", "x mendekati:");
  const kontrolNilaiFungsi = mode === "Kekontinuan di Titik"
    ? `
      ${selectInput("nilaiFungsiJenis", "Nilai f di Titik:", ["Mengikuti rumus", "Tidak terdefinisi", "Nilai khusus"], nilaiAwal("nilaiFungsiJenis"))
        .replace("<select ", `<select data-limit-input="true" `)}
      ${bidangAngka("nilaiFungsiKhusus", "Nilai khusus f di titik:")}`
    : "";

  panel.innerHTML = `
    <h2>↗ Limit &amp; Kekontinuan</h2>
    <p class="caption">Limit membaca nilai yang didekati fungsi. Bentuk tahap ini fungsi rasional kuadrat: f(x) = (ax² + bx + c) / (dx² + ex + f).</p>
    ${selectInput("modeLimit", "Pilih Mode:", MODE_LIMIT, mode)}
    ${bidangPolinomial("pembilang", "Pembilang")}
    ${bidangPolinomial("penyebut", "Penyebut")}
    ${kontrolTambahan}
    ${kontrolNilaiFungsi}
    <div id="hasilLimitKekontinuan" class="result" aria-live="polite"></div>
    <p class="result info">Bentuk 0/0 bukan jawaban. Itu tanda perlu faktorisasi atau cara lain, dan limit tetap bisa ada walaupun fungsi tidak terdefinisi tepat di titiknya.</p>`;
  perbaruiHasilLimit();
}

export const materiLimitKekontinuan = {
  render(container) {
    container.innerHTML = `<section id="panelLimitKekontinuan" class="panel"></section>`;
    renderBidangLimit();
  },
  onChange(event) {
    if (event.target.id === "modeLimit") {
      simpanInputLimit();
      keadaanKalkulus.modeLimit = event.target.value;
      renderBidangLimit();
      return;
    }
    if (event.target.matches?.("[data-limit-input]")) perbaruiHasilLimit();
  },
  onInput(event) {
    if (event.target.matches?.("[data-limit-input]")) perbaruiHasilLimit();
  }
};
