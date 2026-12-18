export function optionList(values, selected) {
  return values.map((value) => `<option value="${value}"${value === selected ? " selected" : ""}>${value}</option>`).join("");
}

export function field(label, control, extraClass = "") {
  return `<div class="field ${extraClass}"><label>${label}</label>${control}</div>`;
}

export function numberInput(id, label, value, options = {}) {
  const min = options.min !== undefined ? ` min="${options.min}"` : "";
  const max = options.max !== undefined ? ` max="${options.max}"` : "";
  const step = options.step !== undefined ? options.step : "any";
  return field(label, `<input id="${id}" name="${id}" type="number" value="${value}" step="${step}"${min}${max}>`);
}

export function selectInput(id, label, values, selected) {
  return field(label, `<select id="${id}" name="${id}">${optionList(values, selected)}</select>`);
}

export function resultBox(id) {
  return `<div class="result" id="${id}" aria-live="polite"></div>`;
}

export function showResult(id, type, html) {
  const output = document.getElementById(id);
  if (!output) return;
  output.className = `result ${type}`;
  output.innerHTML = html;
}

export function clearResult(id) {
  const output = document.getElementById(id);
  if (output) {
    output.className = "result";
    output.textContent = "";
  }
}

export function addBalloons(id) {
  const output = document.getElementById(id);
  if (!output) return;
  output.querySelector(".balloon-effect")?.remove();
  const effect = document.createElement("div");
  effect.className = "balloon-effect";
  effect.setAttribute("aria-hidden", "true");
  ["#F87171", "#FBBF24", "#34D399", "#60A5FA", "#C084FC"].forEach((color, index) => {
    const balloon = document.createElement("span");
    balloon.className = "balloon";
    balloon.style.setProperty("--balloon-color", color);
    balloon.style.left = `${72 + index * 5}%`;
    balloon.style.animationDelay = `${index * 100}ms`;
    effect.appendChild(balloon);
  });
  output.appendChild(effect);
  setTimeout(() => effect.remove(), 3300);
}

export function currentNumber(id) {
  return Number(document.getElementById(id).value);
}
