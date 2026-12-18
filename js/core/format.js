export function formatNumber(value) {
  if (!Number.isFinite(value)) return String(value);
  if (Number.isInteger(value)) return String(value);
  return String(Number(value.toFixed(4)));
}

export function formatFixed(value, digits) {
  return value.toFixed(digits);
}

export function formatGrouped(value, digits = 0) {
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  }).format(value);
}

export function formatConverterNumber(value) {
  if (!Number.isFinite(value)) return String(value);
  if (value === 0) return "0";
  const absolute = Math.abs(value);
  if (absolute >= 1e15 || absolute < 1e-6) {
    return value.toExponential(6)
      .replace(/\.?0+e/, "e")
      .replace(".", ",");
  }
  return new Intl.NumberFormat("id-ID", {
    maximumSignificantDigits: 10
  }).format(value);
}
