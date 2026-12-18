import { numberInput, selectInput, currentNumber } from "../core/ui.js";
import { formatFixed } from "../core/format.js";

let pageContainer;

function renderGeometry() {
  pageContainer.innerHTML = `
    <h1 class="page-title">📐 Geometri</h1>
    <p class="page-intro">Hitung luas dan keliling. Biar gampang, pakai contoh Situbondo saja.</p>
    ${selectInput("geometryShape", "Pilih Bangun:", ["Persegi", "Persegi Panjang", "Segitiga", "Lingkaran"], "Persegi")}
    <section id="geometryFields" class="panel"></section>`;
  renderGeometryFields();
}

function renderGeometryFields() {
  const shape = document.getElementById("geometryShape").value;
  const panel = document.getElementById("geometryFields");
  if (shape === "Persegi") {
    panel.innerHTML = `
      <h2>⬛ Persegi</h2>
      ${numberInput("squareSide", "Sisi (meter):", 5)}
      <div id="geometryResult" class="result success"></div>
      <p class="result info">Contoh: Tanah di Panji ukurannya 5m x 5m, luasnya 25 m².</p>`;
  } else if (shape === "Persegi Panjang") {
    panel.innerHTML = `
      <h2>▭ Persegi Panjang</h2>
      <div class="field-grid">
        ${numberInput("rectangleLength", "Panjang (meter):", 10)}
        ${numberInput("rectangleWidth", "Lebar (meter):", 5)}
      </div>
      <div id="geometryResult" class="result success"></div>
      <p class="result info">Contoh: Lapangan Pasar Situbondo 10m x 5m, luasnya 50 m².</p>`;
  } else if (shape === "Segitiga") {
    panel.innerHTML = `
      <h2>🔺 Segitiga</h2>
      <div class="field-grid">
        ${numberInput("triangleBase", "Alas (meter):", 6)}
        ${numberInput("triangleHeight", "Tinggi (meter):", 4)}
      </div>
      <div id="geometryResult" class="result success"></div>
      <p class="result info">Contoh: Atap warung di Pantai Pasir Putih bentuk segitiga, alas 6m tinggi 4m, luas 12 m².</p>`;
  } else {
    panel.innerHTML = `
      <h2>⚪ Lingkaran</h2>
      ${numberInput("circleRadius", "Jari-jari (meter):", 7)}
      <div id="geometryResult" class="result success"></div>
      <p class="result info">Contoh: Kolam ikan di Besuki jari-jari 7m, luasnya 153.94 m².</p>`;
  }
  updateGeometry();
}

function updateGeometry() {
  const shapeSelect = document.getElementById("geometryShape");
  const output = document.getElementById("geometryResult");
  if (!shapeSelect || !output) return;
  let result;
  if (shapeSelect.value === "Persegi") {
    const side = currentNumber("squareSide");
    result = `Luas: ${side * side} m² | Keliling: ${4 * side} m`;
  } else if (shapeSelect.value === "Persegi Panjang") {
    const length = currentNumber("rectangleLength");
    const width = currentNumber("rectangleWidth");
    result = `Luas: ${length * width} m² | Keliling: ${2 * (length + width)} m`;
  } else if (shapeSelect.value === "Segitiga") {
    result = `Luas: ${0.5 * currentNumber("triangleBase") * currentNumber("triangleHeight")} m²`;
  } else {
    const radius = currentNumber("circleRadius");
    result = `Luas: ${formatFixed(Math.PI * radius * radius, 2)} m² | Keliling: ${formatFixed(2 * Math.PI * radius, 2)} m`;
  }
  output.textContent = result;
}

const GEOMETRY_INPUT_IDS = ["squareSide", "rectangleLength", "rectangleWidth",
  "triangleBase", "triangleHeight", "circleRadius"];

export const halamanGeometri = {
  render(container) {
    pageContainer = container;
    renderGeometry();
  },
  onChange(event) {
    if (event.target.id === "geometryShape") renderGeometryFields();
    if (GEOMETRY_INPUT_IDS.includes(event.target.id)) updateGeometry();
  },
  onInput(event) {
    if (GEOMETRY_INPUT_IDS.includes(event.target.id)) updateGeometry();
  }
};
