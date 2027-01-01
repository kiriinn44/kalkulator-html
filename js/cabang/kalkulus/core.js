// Alat hitung bersama untuk materi Kalkulus.
// Semua fungsi di sini murni: menerima angka, mengembalikan angka/vektor,
// dan tidak menyentuh tampilan. Dengan begitu rumusnya mudah diaudit.

export function tambahVektor(a, b) {
  return a.map((nilai, indeks) => nilai + b[indeks]);
}

export function kurangVektor(a, b) {
  return a.map((nilai, indeks) => nilai - b[indeks]);
}

export function kaliSkalarVektor(vektor, skalar) {
  return vektor.map((nilai) => nilai * skalar);
}

export function panjangVektor(vektor) {
  return Math.hypot(...vektor);
}

export function vektorSatuan(vektor) {
  const panjang = panjangVektor(vektor);
  if (!(panjang > 0) || !Number.isFinite(panjang)) return null;
  return kaliSkalarVektor(vektor, 1 / panjang);
}

export function dotProduct(a, b) {
  return a.reduce((jumlah, nilai, indeks) => jumlah + nilai * b[indeks], 0);
}

export function sudutAntarVektorDerajat(a, b) {
  const satuanA = vektorSatuan(a);
  const satuanB = vektorSatuan(b);
  if (!satuanA || !satuanB) return null;
  // Vektor satuan mencegah overflow pada komponen sangat besar.
  // Jepit ke [-1, 1] agar galat floating point tidak membuat acos NaN.
  const cosinus = Math.max(-1, Math.min(1, dotProduct(satuanA, satuanB)));
  return Math.acos(cosinus) * 180 / Math.PI;
}

export function proyeksiVektor(a, b) {
  const satuanB = vektorSatuan(b);
  if (!satuanB) return null;
  return kaliSkalarVektor(satuanB, dotProduct(a, satuanB));
}

export function komponenSkalarProyeksi(a, b) {
  const satuanB = vektorSatuan(b);
  if (!satuanB) return null;
  return dotProduct(a, satuanB);
}

export function crossProduct(a, b) {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0]
  ];
}

export function arahVektor2DDerajat(vektor) {
  if (panjangVektor(vektor) === 0) return null;
  const derajat = Math.atan2(vektor[1], vektor[0]) * 180 / Math.PI;
  return (derajat + 360) % 360;
}

export function titikTengah(a, b) {
  return a.map((nilai, indeks) => (nilai + b[indeks]) / 2);
}

// --- Limit fungsi rasional kuadrat ---
// Koefisien ditulis [a, b, c] untuk a x² + b x + c.

export function nilaiPolinomialKuadrat([a, b, c], x) {
  return a * x * x + b * x + c;
}

export function derajatPolinomialKuadrat([a, b, c]) {
  if (a !== 0) return 2;
  if (b !== 0) return 1;
  if (c !== 0) return 0;
  return -1;
}

function nilaiDianggapNol(polinomial, x) {
  const [a, b, c] = polinomial;
  const skala = Math.max(1, Math.abs(a * x * x), Math.abs(b * x), Math.abs(c));
  return Math.abs(nilaiPolinomialKuadrat(polinomial, x)) <= 1e-12 * skala;
}

function koefisienTerdepan(polinomial) {
  return polinomial.find((nilai) => nilai !== 0) ?? 0;
}

// Mengeluarkan faktor (x - t) sebanyak mungkin dari polinomial kuadrat.
// Hasil bagi disimpan tetap sebagai [a, b, c] agar mudah dievaluasi.
export function faktorisasiDiTitik(polinomial, t) {
  let [a, b, c] = polinomial;
  let pangkatFaktor = 0;

  while (derajatPolinomialKuadrat([a, b, c]) >= 1 &&
         nilaiDianggapNol([a, b, c], t)) {
    // Pembagian sintetis oleh (x - t).
    const hasilA = a;
    const hasilB = b + a * t;
    // Sisa c + hasilB*t harus nol karena t adalah akar.
    a = 0;
    b = hasilA;
    c = hasilB;
    pangkatFaktor += 1;
  }

  return { pangkatFaktor, sisa: [a, b, c] };
}

export function limitRasionalDiTitik(pembilang, penyebut, t) {
  if (derajatPolinomialKuadrat(penyebut) === -1) {
    return { jenis: "tidak-valid", alasan: "penyebut-nol" };
  }
  if (derajatPolinomialKuadrat(pembilang) === -1) {
    return { jenis: "berhingga", nilai: 0, cara: "pembilang-nol" };
  }

  const nilaiPembilang = nilaiPolinomialKuadrat(pembilang, t);
  const nilaiPenyebut = nilaiPolinomialKuadrat(penyebut, t);
  if (!nilaiDianggapNol(penyebut, t)) {
    return {
      jenis: "berhingga",
      nilai: nilaiPembilang / nilaiPenyebut,
      cara: "substitusi"
    };
  }

  const faktorPembilang = faktorisasiDiTitik(pembilang, t);
  const faktorPenyebut = faktorisasiDiTitik(penyebut, t);
  const sisaPembilang = nilaiPolinomialKuadrat(faktorPembilang.sisa, t);
  const sisaPenyebut = nilaiPolinomialKuadrat(faktorPenyebut.sisa, t);
  const selisihPangkat = faktorPembilang.pangkatFaktor - faktorPenyebut.pangkatFaktor;

  if (selisihPangkat > 0) {
    return { jenis: "berhingga", nilai: 0, cara: "faktorisasi" };
  }
  if (selisihPangkat === 0) {
    return {
      jenis: "berhingga",
      nilai: sisaPembilang / sisaPenyebut,
      cara: "faktorisasi"
    };
  }

  const ordeKutub = -selisihPangkat;
  const tandaKanan = Math.sign(sisaPembilang / sisaPenyebut);
  const kanan = tandaKanan > 0 ? Infinity : -Infinity;
  const kiri = ordeKutub % 2 === 0 ? kanan : -kanan;
  return {
    jenis: kiri === kanan ? "tak-hingga" : "tidak-ada",
    nilai: kiri === kanan ? kanan : null,
    kiri,
    kanan,
    cara: nilaiDianggapNol(pembilang, t) ? "faktorisasi" : "kutub"
  };
}

export function limitRasionalTakHingga(pembilang, penyebut, arah = 1) {
  const derajatPembilang = derajatPolinomialKuadrat(pembilang);
  const derajatPenyebut = derajatPolinomialKuadrat(penyebut);
  if (derajatPenyebut === -1) {
    return { jenis: "tidak-valid", alasan: "penyebut-nol" };
  }
  if (derajatPembilang === -1 || derajatPembilang < derajatPenyebut) {
    return { jenis: "berhingga", nilai: 0, cara: "derajat" };
  }

  const rasioTerdepan = koefisienTerdepan(pembilang) / koefisienTerdepan(penyebut);
  if (derajatPembilang === derajatPenyebut) {
    return { jenis: "berhingga", nilai: rasioTerdepan, cara: "derajat" };
  }

  const selisihDerajat = derajatPembilang - derajatPenyebut;
  const tanda = Math.sign(rasioTerdepan) *
    (arah < 0 && selisihDerajat % 2 === 1 ? -1 : 1);
  return {
    jenis: "tak-hingga",
    nilai: tanda > 0 ? Infinity : -Infinity,
    cara: "derajat"
  };
}

// --- Turunan bentuk terbatas ---
// Polinomial kubik ditulis [a, b, c, d] untuk a x³ + b x² + c x + d.

export function nilaiPolinomialKubik([a, b, c, d], x) {
  return ((a * x + b) * x + c) * x + d;
}

export function turunanPolinomialKubik([a, b, c]) {
  return [3 * a, 2 * b, c];
}

export function nilaiTurunanPolinomialKubik(koefisien, x) {
  const [a, b, c] = turunanPolinomialKubik(koefisien);
  return a * x * x + b * x + c;
}

// f(x) = a sin(bx), a cos(bx), atau a tan(bx). Sudut dalam radian.
export function turunanTrigonometri(jenis, a, b, x) {
  if (jenis === "sin") {
    return { nilaiFungsi: a * Math.sin(b * x), nilaiTurunan: a * b * Math.cos(b * x) };
  }
  if (jenis === "cos") {
    return { nilaiFungsi: a * Math.cos(b * x), nilaiTurunan: -a * b * Math.sin(b * x) };
  }
  if (Math.abs(Math.cos(b * x)) < 1e-12) return null;
  const cosinus = Math.cos(b * x);
  return {
    nilaiFungsi: a * Math.tan(b * x),
    nilaiTurunan: a * b / (cosinus * cosinus)
  };
}

// f(x) = a e^(bx) atau a ln(bx).
export function turunanEksponensialLogaritma(jenis, a, b, x) {
  if (jenis === "exp") {
    const nilai = a * Math.exp(b * x);
    return { nilaiFungsi: nilai, nilaiTurunan: b * nilai };
  }
  if (!(b * x > 0)) return null;
  return {
    nilaiFungsi: a * Math.log(b * x),
    nilaiTurunan: a / x
  };
}

function nilaiFungsiDasar(jenis, x) {
  if (jenis === "sin") return { nilai: Math.sin(x), turunan: Math.cos(x) };
  if (jenis === "cos") return { nilai: Math.cos(x), turunan: -Math.sin(x) };
  if (jenis === "exp") {
    const nilai = Math.exp(x);
    return { nilai, turunan: nilai };
  }
  if (!(x > 0)) return null;
  return { nilai: Math.log(x), turunan: 1 / x };
}

// f(x) = mx + n, g(x) fungsi dasar. Operasi "kali" atau "bagi".
export function turunanProdukKuosien(operasi, m, n, jenisG, x) {
  const g = nilaiFungsiDasar(jenisG, x);
  if (!g) return null;
  const f = m * x + n;
  const turunanF = m;

  if (operasi === "kali") {
    return {
      nilaiFungsi: f * g.nilai,
      nilaiTurunan: turunanF * g.nilai + f * g.turunan,
      nilaiF: f,
      nilaiG: g.nilai,
      turunanF,
      turunanG: g.turunan
    };
  }

  if (g.nilai === 0) return null;
  return {
    nilaiFungsi: f / g.nilai,
    nilaiTurunan: (turunanF * g.nilai - f * g.turunan) / (g.nilai * g.nilai),
    nilaiF: f,
    nilaiG: g.nilai,
    turunanF,
    turunanG: g.turunan
  };
}

// --- Integral bentuk terbatas ---

// Antiturunan a x³ + b x² + c x + d, ditulis koefisien x⁴ sampai konstanta.
export function antiturunanPolinomialKubik([a, b, c, d]) {
  return [a / 4, b / 3, c / 2, d, 0];
}

export function nilaiAntiturunanPolinomial(koefisien, x) {
  return koefisien.reduce((hasil, nilai) => hasil * x + nilai, 0);
}

export function integralTentuPolinomialKubik(koefisien, bawah, atas) {
  const antiturunan = antiturunanPolinomialKubik(koefisien);
  return nilaiAntiturunanPolinomial(antiturunan, atas) -
    nilaiAntiturunanPolinomial(antiturunan, bawah);
}

// Integral a sin(bx) atau a cos(bx), sudut radian.
export function integralTrigonometri(jenis, a, b, bawah, atas) {
  if (b === 0) {
    const nilaiKonstan = jenis === "sin" ? 0 : a;
    return nilaiKonstan * (atas - bawah);
  }
  const antiturunan = (x) => jenis === "sin"
    ? -a * Math.cos(b * x) / b
    : a * Math.sin(b * x) / b;
  return antiturunan(atas) - antiturunan(bawah);
}

// Integral a e^(bx) atau a/x. Interval a/x tidak boleh menyentuh/melewati 0.
export function integralEksponensialKebalikan(jenis, a, b, bawah, atas) {
  if (jenis === "exp") {
    if (b === 0) return a * (atas - bawah);
    return a * (Math.exp(b * atas) - Math.exp(b * bawah)) / b;
  }
  if (bawah === 0 || atas === 0 || bawah * atas < 0) return null;
  return a * (Math.log(Math.abs(atas)) - Math.log(Math.abs(bawah)));
}

function akarKuadrat([a, b, c]) {
  if (a === 0) return b === 0 ? [] : [-c / b];
  const diskriminan = b * b - 4 * a * c;
  if (diskriminan < 0) return [];
  if (diskriminan === 0) return [-b / (2 * a)];
  const akarDiskriminan = Math.sqrt(diskriminan);
  return [
    (-b - akarDiskriminan) / (2 * a),
    (-b + akarDiskriminan) / (2 * a)
  ].sort((x, y) => x - y);
}

// f dan g kuadrat [a,b,c]. Luas geometris dihitung eksak dengan membagi
// interval pada akar f-g, sehingga tanda selisih tetap pada tiap bagian.
export function integralAntaraKurvaKuadrat(f, g, bawah, atas) {
  const selisih = f.map((nilai, indeks) => nilai - g[indeks]);
  const koefisienKubik = [0, ...selisih];
  const integralBertanda = integralTentuPolinomialKubik(koefisienKubik, bawah, atas);
  const batas = [bawah, ...akarKuadrat(selisih).filter((x) => x > Math.min(bawah, atas) && x < Math.max(bawah, atas)), atas]
    .sort((x, y) => x - y);
  let luas = 0;
  for (let i = 0; i < batas.length - 1; i += 1) {
    luas += Math.abs(integralTentuPolinomialKubik(koefisienKubik, batas[i], batas[i + 1]));
  }
  return { selisih, integralBertanda, luas };
}

// --- Medan vektor bentuk terbatas ---

// f = a x² + b y² + c z² + d xy + e xz + f yz + g x + h y + i z + j.
export function gradienKuadratTigaVariabel(koefisien, [x, y, z]) {
  const [a, b, c, d, e, f, g, h, i] = koefisien;
  return [
    2 * a * x + d * y + e * z + g,
    2 * b * y + d * x + f * z + h,
    2 * c * z + e * x + f * y + i
  ];
}

export function turunanBerarah(gradien, arah) {
  const panjang = Math.hypot(...arah);
  if (panjang === 0) return null;
  const satuan = arah.map((nilai) => nilai / panjang);
  return {
    satuan,
    nilai: gradien.reduce((hasil, nilai, indeks) => hasil + nilai * satuan[indeks], 0)
  };
}

// Monomial ditulis pangkat [x, y, z], misalnya x²y = [2,1,0].
export const MONOMIAL_MEDAN = {
  "x²y": [2, 1, 0], "xy²": [1, 2, 0],
  "y²z": [0, 2, 1], "yz²": [0, 1, 2],
  "x²z": [2, 0, 1], "xz²": [1, 0, 2],
  "x²": [2, 0, 0], "y²": [0, 2, 0], "z²": [0, 0, 2],
  "xy": [1, 1, 0], "xz": [1, 0, 1], "yz": [0, 1, 1],
  "x": [1, 0, 0], "y": [0, 1, 0], "z": [0, 0, 1],
  "1": [0, 0, 0]
};

export function nilaiMonomial(pangkat, titik) {
  return pangkat.reduce((hasil, nilai, indeks) => hasil * titik[indeks] ** nilai, 1);
}

// Turunan parsial monomial: hasil {koefisien, pangkat} atau null bila nol.
export function turunanParsialMonomial(koefisien, pangkat, variabel) {
  if (koefisien === 0 || pangkat[variabel] === 0) return null;
  const pangkatBaru = [...pangkat];
  const pengali = pangkatBaru[variabel];
  pangkatBaru[variabel] -= 1;
  return { koefisien: koefisien * pengali, pangkat: pangkatBaru };
}

function nilaiTurunanParsial(komponen, variabel, titik) {
  const turunan = turunanParsialMonomial(komponen.koefisien, komponen.pangkat, variabel);
  return turunan ? turunan.koefisien * nilaiMonomial(turunan.pangkat, titik) : 0;
}

// komponen = [{koefisien, pangkat} P, Q, R].
export function divergensiCurlMonomial(komponen, titik) {
  const divergensi = komponen.reduce(
    (hasil, item, indeks) => hasil + nilaiTurunanParsial(item, indeks, titik), 0
  );
  const curl = [
    nilaiTurunanParsial(komponen[2], 1, titik) - nilaiTurunanParsial(komponen[1], 2, titik),
    nilaiTurunanParsial(komponen[0], 2, titik) - nilaiTurunanParsial(komponen[2], 0, titik),
    nilaiTurunanParsial(komponen[1], 0, titik) - nilaiTurunanParsial(komponen[0], 1, titik)
  ];
  return { divergensi, curl };
}

function kunciSuku(suku) {
  return suku ? suku.pangkat.join(",") : null;
}

function selisihSukuIdentikNol(a, b) {
  if (!a && !b) return true;
  if (!a || !b) return false;
  return kunciSuku(a) === kunciSuku(b) && a.koefisien === b.koefisien;
}

// Untuk medan polinomial di seluruh R³, curl identik nol berarti konservatif.
export function curlIdentikNol(komponen) {
  const d = (komponenIndeks, variabel) => turunanParsialMonomial(
    komponen[komponenIndeks].koefisien,
    komponen[komponenIndeks].pangkat,
    variabel
  );
  return selisihSukuIdentikNol(d(2, 1), d(1, 2)) &&
    selisihSukuIdentikNol(d(0, 2), d(2, 0)) &&
    selisihSukuIdentikNol(d(1, 0), d(0, 1));
}

// --- Integral vektor terpandu ---

function kaliPolinomial(a, b) {
  const hasil = Array(a.length + b.length - 1).fill(0);
  a.forEach((nilaiA, i) => b.forEach((nilaiB, j) => { hasil[i + j] += nilaiA * nilaiB; }));
  return hasil;
}

// Integral garis F·dr pada segmen lurus A ke B, F komponen monomial.
export function integralGarisSegmen(komponen, awal, akhir) {
  const arah = akhir.map((nilai, indeks) => nilai - awal[indeks]);
  let total = 0;
  komponen.forEach((item, indeksKomponen) => {
    let polinomial = [item.koefisien * arah[indeksKomponen]];
    item.pangkat.forEach((pangkat, variabel) => {
      for (let i = 0; i < pangkat; i += 1) {
        polinomial = kaliPolinomial(polinomial, [awal[variabel], arah[variabel]]);
      }
    });
    total += polinomial.reduce((hasil, koefisien, pangkat) => hasil + koefisien / (pangkat + 1), 0);
  });
  return total;
}

function faktorial(n) {
  let hasil = 1;
  for (let i = 2; i <= n; i += 1) hasil *= i;
  return hasil;
}

// Integral x^m y^n pada cakram radius R.
export function momenCakram(m, n, radius) {
  if (m % 2 || n % 2) return 0;
  return Math.PI * radius ** (m + n + 2) * faktorial(m) * faktorial(n) /
    (2 ** (m + n) * faktorial(m / 2) * faktorial(n / 2) * faktorial((m + n) / 2 + 1));
}

function integralTurunanMonomialCakram(komponen, variabel, radius) {
  const turunan = turunanParsialMonomial(komponen.koefisien, komponen.pangkat, variabel);
  if (!turunan || turunan.pangkat[2] !== 0) return 0;
  return turunan.koefisien * momenCakram(turunan.pangkat[0], turunan.pangkat[1], radius);
}

// Green: integral garis CCW positif pada lingkaran z=0.
export function integralGreenLingkaran(komponen, radius, orientasi = 1) {
  const hasil = integralTurunanMonomialCakram(komponen[1], 0, radius) -
    integralTurunanMonomialCakram(komponen[0], 1, radius);
  return orientasi * hasil;
}

// Stokes pada cakram datar z=0; orientasi +1 berarti normal +z.
export function integralStokesCakramDatar(komponen, radius, orientasi = 1) {
  return integralGreenLingkaran(komponen, radius, orientasi);
}

function gammaSetengahInteger(nilai) {
  // nilai = k + 1/2 untuk k bilangan bulat >= 0.
  const k = Math.floor(nilai);
  let hasil = Math.sqrt(Math.PI);
  for (let i = 0; i < k; i += 1) hasil *= i + 0.5;
  return hasil;
}

// Integral x^m y^n z^p pada bola radius R.
export function momenBola(m, n, p, radius) {
  if (m % 2 || n % 2 || p % 2) return 0;
  return radius ** (m + n + p + 3) *
    gammaSetengahInteger((m + 1) / 2) *
    gammaSetengahInteger((n + 1) / 2) *
    gammaSetengahInteger((p + 1) / 2) /
    gammaSetengahInteger((m + n + p + 5) / 2);
}

// Gauss: fluks keluar positif melalui bola.
export function integralGaussBola(komponen, radius, orientasi = 1) {
  let hasil = 0;
  komponen.forEach((item, variabel) => {
    const turunan = turunanParsialMonomial(item.koefisien, item.pangkat, variabel);
    if (!turunan) return;
    hasil += turunan.koefisien * momenBola(...turunan.pangkat, radius);
  });
  return orientasi * hasil;
}
