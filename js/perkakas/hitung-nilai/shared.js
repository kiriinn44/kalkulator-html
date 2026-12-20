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

// Angka Indonesia untuk kolom teks: 15.000.000 berarti lima belas juta,
// 2,5 berarti dua koma lima, dan awalan Rp boleh ikut ditulis.
// Titik desimal biasa seperti 2.5 tetap diterima bila bukan pola ribuan.
export function parseIndonesianNumber(rawValue) {
  let value = String(rawValue)
    .trim()
    .replace(/^rp\s*/i, "")
    .replace(/\s*%$/, "");

  if (/\s/.test(value)) return Number.NaN;

  if (/^-?\d{1,3}(?:\.\d{3})+(?:,\d+)?$/.test(value)) {
    // Indonesia: 12.000.000 atau 1.234.567,89.
    value = value.replaceAll(".", "").replace(",", ".");
  } else if (/^-?\d{1,3}(?:,\d{3}){2,}(?:\.\d+)?$/.test(value)) {
    // Kelompok ribuan koma bertingkat: 12,000,000. Satu koma tetap
    // dibaca desimal Indonesia, misalnya 1,999 berarti 1,999.
    value = value.replaceAll(",", "");
  } else if (/^-?\d+,\d+$/.test(value)) {
    value = value.replace(",", ".");
  } else if (!/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value)) {
    return Number.NaN;
  }

  return Number(value);
}

export function formatIndonesianNumber(value, maximumFractionDigits = 4) {
  if (!Number.isFinite(value)) return String(value);
  if (value !== 0 && (Math.abs(value) >= 1e15 || Math.abs(value) < 1e-6)) {
    return value.toExponential(4)
      .replace(/\.?0+e/, "e")
      .replace(".", ",");
  }
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits }).format(value);
}

export function formatRupiah(value) {
  if (!Number.isFinite(value)) return String(value);
  return `Rp${new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: 0
  }).format(value)}`;
}

export function textNumberInput(id, label, value) {
  return `
    <div class="field">
      <label for="${id}">${label}</label>
      <input id="${id}" name="${id}" type="text" inputmode="decimal" autocomplete="off" value="${escapeAttribute(value)}">
    </div>`;
}
