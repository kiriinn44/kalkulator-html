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
