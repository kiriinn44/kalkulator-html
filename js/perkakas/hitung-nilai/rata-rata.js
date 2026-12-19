import { field, numberInput, addBalloons, currentNumber } from "../../core/ui.js";
import { formatFixed, formatGrouped } from "../../core/format.js";
import { escapeAttribute, savedResult } from "./shared.js";

let activeGradeTab = "average";

const gradeState = {
  averageScores: "70, 85, 90, 100",
  targetScores: "70, 75, 80",
  targetAverage: "85",
  remainingTests: "1",
  averageResult: { type: "", html: "" },
  targetResult: { type: "", html: "" }
};

export function captureState() {
  const averageScores = document.getElementById("averageScores");
  const targetScores = document.getElementById("targetScores");
  const targetAverage = document.getElementById("targetAverage");
  const remainingTests = document.getElementById("remainingTests");

  if (averageScores) gradeState.averageScores = averageScores.value;
  if (targetScores) gradeState.targetScores = targetScores.value;
  if (targetAverage) gradeState.targetAverage = targetAverage.value;
  if (remainingTests) gradeState.remainingTests = remainingTests.value;
}

export function renderPanel() {
  const panel = document.getElementById("valuePanel");
  panel.innerHTML = `
    <h2>Hitung Nilai Rata-rata</h2>
    <p>Cek rata-rata lu sekarang, terus kejar target lu sampai tercapai!</p>
    <div class="tabs" role="tablist" aria-label="Jenis hitung nilai rata-rata">
      <button class="tab-button" type="button" role="tab" data-grade-tab="average" aria-selected="${activeGradeTab === "average"}">Hitung Rata-rata</button>
      <button class="tab-button" type="button" role="tab" data-grade-tab="target" aria-selected="${activeGradeTab === "target"}">Kejar Target Nilai</button>
    </div>
    <section class="tab-panel" id="averageTab" role="tabpanel"${activeGradeTab !== "average" ? " hidden" : ""}>
      <h3>Rata-rata Nilai Ulangan</h3>
      <p>Masukin semua nilai lu, pisahin pakai koma. Contoh: 70, 85, 90</p>
      ${field("Nilai-nilai lu:", `<input id="averageScores" type="text" value="${escapeAttribute(gradeState.averageScores)}">`)}
      <button class="primary-button" type="button" data-action="calculate-average">Hitung Rata-rata</button>
      <div id="averageResult">${savedResult(gradeState.averageResult)}</div>
    </section>
    <section class="tab-panel" id="targetTab" role="tabpanel"${activeGradeTab !== "target" ? " hidden" : ""}>
      <h3>🎯 Kejar Target Nilai</h3>
      <p>Rata-rata lu masih kurang? Hitung di sini, ulangan besok lu harus dapat berapa biar target lu tercapai.</p>
      ${field("Nilai-nilai lu yang sudah ada:", `<input id="targetScores" type="text" value="${escapeAttribute(gradeState.targetScores)}">`)}
      <div class="field-grid">
        ${numberInput("targetAverage", "Target rata-rata yang lu mau:", gradeState.targetAverage, { min: 0, max: 100, step: 1 })}
        ${numberInput("remainingTests", "Sisa ulangan yang masih ada:", gradeState.remainingTests, { min: 1, max: 10, step: 1 })}
      </div>
      <button class="primary-button" type="button" data-action="calculate-target">Hitung Nilai Yang Harus Gw Kejar</button>
      <div id="targetResult">${savedResult(gradeState.targetResult)}</div>
    </section>`;
}

function parseScores(input) {
  return input.split(",").filter((value) => value.trim() !== "").map((value) => {
    const score = Number(value.trim());
    if (!Number.isFinite(score)) throw new Error("Nilai tidak valid");
    return score;
  });
}

function progressBar(value) {
  const progress = Math.max(0, Math.min(100, Math.trunc(value)));
  return `<div class="progress-track" role="progressbar" aria-valuenow="${progress}" aria-valuemin="0" aria-valuemax="100"><div class="progress-value" style="width:${progress}%"></div></div>`;
}

function showGradeResult(id, stateKey, type, html, celebrate = false) {
  gradeState[stateKey] = { type, html };
  const wrapper = document.getElementById(id);
  wrapper.innerHTML = savedResult(gradeState[stateKey]);
  if (celebrate) addBalloons(id);
}

function calculateAverage() {
  captureState();
  try {
    const scores = parseScores(gradeState.averageScores);
    if (scores.length === 0) {
      showGradeResult("averageResult", "averageResult", "warning", "Isi dulu nilainya bro.");
      return;
    }
    const average = scores.reduce((sum, score) => sum + score, 0) / scores.length;
    let response = `<strong>Rata-rata lu: ${formatFixed(average, 2)}</strong> dari ${scores.length} nilai${progressBar(average)}`;
    if (average >= 80) {
      response += "<p>Gila, pinter banget lu bro! 🎉</p>";
    } else if (average >= 70) {
      response += '<p class="result info">Sudah bagus, dikit lagi bisa 80!</p>';
    } else {
      response += '<p class="result warning">Masih bisa naik bro, semangat!</p>';
    }
    showGradeResult("averageResult", "averageResult", "success", response, average >= 80);
  } catch (error) {
    showGradeResult("averageResult", "averageResult", "error", "Formatnya salah bro, pakai koma ya. Contoh: 70, 85, 90");
  }
}

function calculateTarget() {
  captureState();
  try {
    const scores = parseScores(gradeState.targetScores);
    if (scores.length === 0) {
      showGradeResult("targetResult", "targetResult", "warning", "Isi dulu nilai lama lu bro.");
      return;
    }
    const target = currentNumber("targetAverage");
    const remaining = currentNumber("remainingTests");
    if (!Number.isInteger(target) || target < 0 || target > 100 ||
        !Number.isInteger(remaining) || remaining < 1 || remaining > 10) {
      showGradeResult("targetResult", "targetResult", "error", "Target harus bilangan bulat 0–100 dan sisa ulangan harus bilangan bulat 1–10.");
      return;
    }
    const oldCount = scores.length;
    const oldTotal = scores.reduce((sum, score) => sum + score, 0);
    const currentAverage = oldTotal / oldCount;
    const neededTotal = target * (oldCount + remaining);
    const totalToReach = neededTotal - oldTotal;
    const neededPerTest = totalToReach / remaining;
    let response = `<p>Rata-rata lu sekarang: <strong>${formatFixed(currentAverage, 2)}</strong> dari ${oldCount} ulangan</p><p>Target lu: <strong>${target}</strong></p><hr class="divider">`;
    let type = "success";
    let celebrate = false;

    if (neededPerTest > 100) {
      response += `<strong>Waduh bro, lu harus dapat rata-rata ${formatFixed(neededPerTest, 2)} di ${remaining} ulangan sisa. Itu sudah di atas 100, mustahil!</strong><p>Solusinya: Turunin dikit target lu, atau minta ulangan tambahan ke guru lu. Jangan nyerah!</p>`;
      type = "error";
    } else if (neededPerTest <= 0) {
      response += `<strong>Selamat bro! Lu sudah lolos target ${target}! Bahkan kalau ulangan besok lu dapat 0 pun, rata-rata lu tetap di atas target.</strong>`;
      celebrate = true;
    } else if (neededPerTest > currentAverage) {
      response += `<strong>Lu harus dapat rata-rata ${formatFixed(neededPerTest, 2)} di ${remaining} ulangan yang tersisa!</strong><p>Berarti lu harus naik ${formatFixed(neededPerTest - currentAverage, 2)} poin dari rata-rata lu sekarang. Berat, tapi masih bisa bro!</p>${progressBar(neededPerTest)}`;
      if (neededPerTest >= 90) {
        response += '<p class="result warning">Ini berat banget bro, tapi bukan mustahil. Fokus belajar 1 bab yang paling sering keluar di ulangan!</p>';
      } else {
        response += '<p class="result info">Masih masuk akal! Lu cuma perlu lebih teliti dikit lagi pas ngerjain.</p>';
      }
    } else {
      response += `<strong>Gampang bro! Lu cuma perlu dapat ${formatFixed(neededPerTest, 2)} saja di ulangan sisa, itu di bawah rata-rata lu sekarang. Santai, lu pasti bisa!</strong>`;
    }

    response += `<details><summary>Lihat cara ngitungnya</summary>
      <p>Total nilai lu sekarang = ${formatGrouped(oldTotal)}</p>
      <p>Total nilai yang dibutuhkan biar rata-rata ${target} = ${target} x (${oldCount} + ${remaining}) = ${formatGrouped(neededTotal)}</p>
      <p>Yang masih harus lu kejar = ${formatGrouped(neededTotal)} - ${formatGrouped(oldTotal)} = ${formatGrouped(totalToReach)}</p>
      <p>Dibagi ${remaining} ulangan sisa = <strong>${formatFixed(neededPerTest, 2)}</strong> per ulangan</p></details>`;
    showGradeResult("targetResult", "targetResult", type, response, celebrate);
  } catch (error) {
    showGradeResult("targetResult", "targetResult", "error", "Formatnya salah bro, pakai koma ya. Contoh: 70, 75, 80");
  }
}

export function onClick(event, { captureAllState }) {
  const action = event.target.closest("[data-action]");
  if (action) {
    if (action.dataset.action === "calculate-average") calculateAverage();
    else if (action.dataset.action === "calculate-target") calculateTarget();
  }

  const tab = event.target.closest("[data-grade-tab]");
  if (tab) {
    captureAllState();
    activeGradeTab = tab.dataset.gradeTab;
    renderPanel();
  }
}
