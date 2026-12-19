export function escapeAttribute(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

export function savedResult(result) {
  if (!result.html) return "";
  return `<div class="result ${result.type}" aria-live="polite">${result.html}</div>`;
}
