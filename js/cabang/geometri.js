import { numberInput, selectInput, currentNumber } from "../core/ui.js";
import { formatFixed } from "../core/format.js";

let pageContainer;
let selectedShape = "Persegi";
const savedValues = {};

const SHAPES = {
  "Persegi": {
    icon: "⬛",
    fields: [["squareSide", "Sisi (meter):", 5]],
    example: "Contoh: Tanah di Panji ukurannya 5m x 5m, luasnya 25 m².",
    calculate: ({ squareSide: s }) => [["Luas", s * s, "m²"], ["Keliling", 4 * s, "m"], ["Diagonal", s * Math.SQRT2, "m"]]
  },
  "Persegi Panjang": {
    icon: "▭",
    fields: [["rectangleLength", "Panjang (meter):", 10], ["rectangleWidth", "Lebar (meter):", 5]],
    example: "Contoh: Lapangan Pasar Situbondo 10m x 5m, luasnya 50 m².",
    calculate: ({ rectangleLength: p, rectangleWidth: l }) => [["Luas", p * l, "m²"], ["Keliling", 2 * (p + l), "m"], ["Diagonal", Math.hypot(p, l), "m"]]
  },
  "Segitiga": {
    icon: "🔺",
    fields: [["triangleBase", "Alas (meter):", 6], ["triangleHeight", "Tinggi (meter):", 4]],
    example: "Contoh: Atap warung di Pantai Pasir Putih bentuk segitiga, alas 6m tinggi 4m, luas 12 m².",
    calculate: ({ triangleBase: a, triangleHeight: t }) => [["Luas", 0.5 * a * t, "m²"]]
  },
  "Lingkaran": {
    icon: "⚪",
    fields: [["circleRadius", "Jari-jari (meter):", 7]],
    example: "Contoh: Kolam ikan di Besuki jari-jari 7m, luasnya 153,94 m².",
    calculate: ({ circleRadius: r }) => [["Luas", Math.PI * r * r, "m²"], ["Keliling", 2 * Math.PI * r, "m"], ["Diameter", 2 * r, "m"]]
  },
  "Jajar Genjang": {
    icon: "▱",
    fields: [["parallelogramBase", "Alas (meter):", 10], ["parallelogramHeight", "Tinggi (meter):", 6], ["parallelogramSide", "Sisi Miring (meter):", 7]],
    example: "Luas memakai alas × tinggi tegak lurus, bukan alas × sisi miring.",
    calculate: ({ parallelogramBase: a, parallelogramHeight: t, parallelogramSide: s }) => [["Luas", a * t, "m²"], ["Keliling", 2 * (a + s), "m"]]
  },
  "Belah Ketupat": {
    icon: "◆",
    fields: [["rhombusDiagonal1", "Diagonal 1 (meter):", 8], ["rhombusDiagonal2", "Diagonal 2 (meter):", 6]],
    example: "Sisi dihitung dari setengah kedua diagonal yang saling tegak lurus.",
    calculate: ({ rhombusDiagonal1: d1, rhombusDiagonal2: d2 }) => {
      const side = Math.hypot(d1 / 2, d2 / 2);
      return [["Luas", d1 * d2 / 2, "m²"], ["Sisi", side, "m"], ["Keliling", 4 * side, "m"]];
    }
  },
  "Layang-layang": {
    icon: "🪁",
    fields: [["kiteDiagonal1", "Diagonal 1 (meter):", 10], ["kiteDiagonal2", "Diagonal 2 (meter):", 6], ["kiteSide1", "Sisi Pendek (meter):", 5], ["kiteSide2", "Sisi Panjang (meter):", 8]],
    example: "Luas layang-layang memakai hasil kali kedua diagonal dibagi dua.",
    calculate: ({ kiteDiagonal1: d1, kiteDiagonal2: d2, kiteSide1: a, kiteSide2: b }) => [["Luas", d1 * d2 / 2, "m²"], ["Keliling", 2 * (a + b), "m"]]
  },
  "Trapesium": {
    icon: "⏢",
    fields: [["trapezoidTop", "Sisi Sejajar Atas (meter):", 6], ["trapezoidBottom", "Sisi Sejajar Bawah (meter):", 10], ["trapezoidHeight", "Tinggi (meter):", 4], ["trapezoidLeft", "Sisi Kiri (meter):", 5], ["trapezoidRight", "Sisi Kanan (meter):", 5]],
    example: "Luas trapesium adalah jumlah sisi sejajar dibagi dua, lalu dikali tinggi.",
    calculate: ({ trapezoidTop: a, trapezoidBottom: b, trapezoidHeight: t, trapezoidLeft: c, trapezoidRight: d }) => [["Luas", (a + b) / 2 * t, "m²"], ["Keliling", a + b + c + d, "m"]]
  },
  "Pythagoras": {
    icon: "📐",
    fields: [["pythagorasA", "Sisi Tegak a (meter):", 3], ["pythagorasB", "Sisi Tegak b (meter):", 4], ["pythagorasC", "Sisi Miring c (meter):", 5]],
    example: "Pilih sisi yang dicari, lalu isi dua sisi lainnya. Sisi miring selalu yang terpanjang.",
    calculate: null
  },
  "Busur & Juring Lingkaran": {
    icon: "◔",
    fields: [["sectorRadius", "Jari-jari (meter):", 7], ["sectorAngle", "Sudut Pusat (derajat):", 90]],
    example: "Sudut 90° berarti seperempat lingkaran.",
    calculate: ({ sectorRadius: r, sectorAngle: angle }) => [
      ["Panjang Busur", angle / 360 * 2 * Math.PI * r, "m"],
      ["Luas Juring", angle / 360 * Math.PI * r * r, "m²"],
      ["Keliling Juring", 2 * r + angle / 360 * 2 * Math.PI * r, "m"]
    ]
  },
  "Kubus": {
    icon: "🧊",
    fields: [["cubeSide", "Rusuk (meter):", 5]],
    example: "Semua rusuk kubus sama panjang.",
    calculate: ({ cubeSide: s }) => [["Volume", s ** 3, "m³"], ["Luas Permukaan", 6 * s * s, "m²"], ["Diagonal Ruang", s * Math.sqrt(3), "m"]]
  },
  "Balok": {
    icon: "🧱",
    fields: [["cuboidLength", "Panjang (meter):", 10], ["cuboidWidth", "Lebar (meter):", 5], ["cuboidHeight", "Tinggi (meter):", 4]],
    example: "Volume balok adalah panjang × lebar × tinggi.",
    calculate: ({ cuboidLength: p, cuboidWidth: l, cuboidHeight: t }) => [["Volume", p * l * t, "m³"], ["Luas Permukaan", 2 * (p * l + p * t + l * t), "m²"], ["Diagonal Ruang", Math.hypot(p, l, t), "m"]]
  },
  "Tabung": {
    icon: "🛢️",
    fields: [["cylinderRadius", "Jari-jari Alas (meter):", 7], ["cylinderHeight", "Tinggi (meter):", 10]],
    example: "Volume tabung adalah luas lingkaran alas × tinggi.",
    calculate: ({ cylinderRadius: r, cylinderHeight: t }) => [["Volume", Math.PI * r * r * t, "m³"], ["Luas Permukaan", 2 * Math.PI * r * (r + t), "m²"], ["Luas Selimut", 2 * Math.PI * r * t, "m²"]]
  },
  "Kerucut": {
    icon: "🔺",
    fields: [["coneRadius", "Jari-jari Alas (meter):", 3], ["coneHeight", "Tinggi (meter):", 4]],
    example: "Garis pelukis kerucut dihitung dengan Pythagoras dari jari-jari dan tinggi.",
    calculate: ({ coneRadius: r, coneHeight: t }) => {
      const slant = Math.hypot(r, t);
      return [["Volume", Math.PI * r * r * t / 3, "m³"], ["Garis Pelukis", slant, "m"], ["Luas Permukaan", Math.PI * r * (r + slant), "m²"], ["Luas Selimut", Math.PI * r * slant, "m²"]];
    }
  },
  "Bola": {
    icon: "⚽",
    fields: [["sphereRadius", "Jari-jari (meter):", 7]],
    example: "Volume bola memakai 4/3 × π × r³.",
    calculate: ({ sphereRadius: r }) => [["Volume", 4 / 3 * Math.PI * r ** 3, "m³"], ["Luas Permukaan", 4 * Math.PI * r * r, "m²"], ["Diameter", 2 * r, "m"]]
  },
  "Prisma Segitiga": {
    icon: "⛺",
    fields: [["prismBase", "Alas Segitiga (meter):", 6], ["prismTriangleHeight", "Tinggi Segitiga (meter):", 4], ["prismLength", "Panjang Prisma (meter):", 10], ["prismSide1", "Sisi Segitiga 1 (meter):", 5], ["prismSide2", "Sisi Segitiga 2 (meter):", 5]],
    example: "Volume prisma adalah luas alas segitiga × panjang prisma.",
    calculate: ({ prismBase: a, prismTriangleHeight: t, prismLength: p, prismSide1: b, prismSide2: c }) => {
      const baseArea = a * t / 2;
      return [["Luas Alas Segitiga", baseArea, "m²"], ["Volume", baseArea * p, "m³"], ["Luas Permukaan", 2 * baseArea + (a + b + c) * p, "m²"]];
    }
  },
  "Limas Segiempat": {
    icon: "🔺",
    fields: [["pyramidBaseSide", "Sisi Alas Persegi (meter):", 6], ["pyramidHeight", "Tinggi Limas (meter):", 4]],
    example: "Alasnya persegi dan puncak limas tepat di atas titik tengah alas.",
    calculate: ({ pyramidBaseSide: s, pyramidHeight: t }) => {
      const slantHeight = Math.hypot(s / 2, t);
      return [["Volume", s * s * t / 3, "m³"], ["Tinggi Sisi Tegak", slantHeight, "m"], ["Luas Permukaan", s * s + 2 * s * slantHeight, "m²"]];
    }
  }
};

function formatGeometryNumber(value) {
  const rounded = Math.round(value * 100) / 100;
  return formatFixed(rounded, Number.isInteger(rounded) ? 0 : 2).replace(".", ",");
}

function captureGeometryValues() {
  for (const [id] of SHAPES[selectedShape].fields) {
    const element = document.getElementById(id);
    if (element) savedValues[id] = element.value;
  }
  const target = document.getElementById("pythagorasTarget");
  if (target) savedValues.pythagorasTarget = target.value;
}

function renderGeometry() {
  pageContainer.innerHTML = `
    <h1 class="page-title">📐 Geometri</h1>
    <p class="page-intro">Hitung bangun datar, Pythagoras, busur dan juring, serta volume dan luas permukaan bangun ruang. Biar gampang, pakai contoh Situbondo saja.</p>
    ${selectInput("geometryShape", "Pilih Bangun:", Object.keys(SHAPES), selectedShape)}
    <section id="geometryFields" class="panel"></section>`;
  renderGeometryFields();
}

function renderGeometryFields() {
  const shape = SHAPES[selectedShape];
  const panel = document.getElementById("geometryFields");
  const fields = shape.fields.map(([id, label, fallback]) => numberInput(id, label, savedValues[id] ?? fallback));
  const fieldHtml = fields.length > 1 ? `<div class="field-grid">${fields.join("")}</div>` : fields.join("");
  const pythagorasTarget = selectedShape === "Pythagoras"
    ? selectInput("pythagorasTarget", "Sisi yang Dicari:", ["Sisi Miring c", "Sisi Tegak a", "Sisi Tegak b"], savedValues.pythagorasTarget ?? "Sisi Miring c")
    : "";
  panel.innerHTML = `
    <h2>${shape.icon} ${selectedShape}</h2>
    ${pythagorasTarget}
    ${fieldHtml}
    <div id="geometryResult" class="result success"></div>
    <p class="result info">${shape.example}</p>`;
  updateGeometry();
}

function calculatePythagoras(values) {
  const target = savedValues.pythagorasTarget ?? "Sisi Miring c";
  const { pythagorasA: a, pythagorasB: b, pythagorasC: c } = values;
  if (target === "Sisi Miring c") {
    if (!(a > 0 && b > 0)) return { error: "Isi sisi tegak a dan b dengan angka lebih dari 0 bro." };
    const result = Math.hypot(a, b);
    return { rows: [["Sisi Miring c", result, "m"], ["Luas Segitiga", a * b / 2, "m²"], ["Keliling", a + b + result, "m"]] };
  }
  const knownLeg = target === "Sisi Tegak a" ? b : a;
  if (!(knownLeg > 0 && c > 0)) return { error: "Isi sisi tegak yang diketahui dan sisi miring c dengan angka lebih dari 0 bro." };
  if (c <= knownLeg) return { error: "Sisi miring c harus lebih panjang daripada sisi tegak yang diketahui bro." };
  const result = Math.sqrt(c * c - knownLeg * knownLeg);
  return { rows: [[target, result, "m"], ["Luas Segitiga", knownLeg * result / 2, "m²"], ["Keliling", knownLeg + result + c, "m"]] };
}

function updateGeometry() {
  const output = document.getElementById("geometryResult");
  if (!output) return;
  captureGeometryValues();
  const shape = SHAPES[selectedShape];
  const values = Object.fromEntries(shape.fields.map(([id]) => [id, currentNumber(id)]));
  let rows;
  if (selectedShape === "Pythagoras") {
    const result = calculatePythagoras(values);
    if (result.error) {
      output.className = "result warning";
      output.textContent = result.error;
      return;
    }
    rows = result.rows;
  } else {
    if (Object.values(values).some((value) => !Number.isFinite(value) || value <= 0)) {
      output.className = "result warning";
      output.textContent = "Semua ukuran harus diisi angka lebih dari 0 bro.";
      return;
    }
    if (selectedShape === "Busur & Juring Lingkaran" && values.sectorAngle > 360) {
      output.className = "result warning";
      output.textContent = "Sudut pusat juring maksimal 360 derajat bro.";
      return;
    }
    rows = shape.calculate(values);
  }
  if (rows.some(([, value]) => !Number.isFinite(value))) {
    output.className = "result warning";
    output.textContent = "Hasilnya terlalu besar untuk ditampilkan dengan aman bro.";
    return;
  }
  output.className = "result success";
  output.textContent = rows.map(([label, value, unit]) => `${label}: ${formatGeometryNumber(value)} ${unit}`).join(" | ");
}

const GEOMETRY_INPUT_IDS = Object.values(SHAPES).flatMap((shape) => shape.fields.map(([id]) => id));

export const halamanGeometri = {
  render(container) {
    pageContainer = container;
    renderGeometry();
  },
  onChange(event) {
    if (event.target.id === "geometryShape") {
      captureGeometryValues();
      selectedShape = event.target.value;
      renderGeometryFields();
    }
    if (event.target.id === "pythagorasTarget") {
      savedValues.pythagorasTarget = event.target.value;
      updateGeometry();
    }
    if (event.target.isConnected && SHAPES[selectedShape].fields.some(([id]) => id === event.target.id)) updateGeometry();
  },
  onInput(event) {
    if (event.target.isConnected && SHAPES[selectedShape].fields.some(([id]) => id === event.target.id)) updateGeometry();
  }
};
