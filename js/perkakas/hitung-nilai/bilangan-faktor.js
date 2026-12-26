import { field, selectInput } from "../../core/ui.js";
import { escapeAttribute, savedResult } from "./shared.js";

const MODES = [
  "FPB & KPK",
  "Faktorisasi Prima",
  "Faktor / Pembagi",
  "Cek Bilangan Prima",
  "Faktorial"
];

const MAX_FACTOR_NUMBER = 1_000_000_000_000n;
const MAX_FACTORIAL = 1000n;

const state = {
  mode: MODES[0],
  inputs: {
    "FPB & KPK": "48; 36; 60",
    "Faktorisasi Prima": "360",
    "Faktor / Pembagi": "36",
    "Cek Bilangan Prima": "97",
    "Faktorial": "10"
  },
  results: Object.fromEntries(MODES.map((mode) => [mode, { type: "", html: "" }]))
};

const MODE_COPY = {
  "FPB & KPK": {
    label: "Bilangan Bulat Positif",
    caption: "Tulis 2 sampai 10 bilangan, pisahkan dengan titik koma, koma, spasi, atau enter. Tiap bilangan maksimal 1.000.000.000.000.",
    button: "Hitung FPB & KPK",
    intro: "Cari faktor persekutuan terbesar dan kelipatan persekutuan terkecil dari beberapa bilangan sekaligus."
  },
  "Faktorisasi Prima": {
    label: "Bilangan Bulat",
    caption: "Tulis satu bilangan bulat dari 2 sampai 1.000.000.000.000.",
    button: "Uraikan Faktor Prima",
    intro: "Uraikan bilangan menjadi perkalian bilangan-bilangan prima."
  },
  "Faktor / Pembagi": {
    label: "Bilangan Bulat Positif",
    caption: "Tulis satu bilangan bulat positif, maksimal 1.000.000.000.000.",
    button: "Cari Semua Pembagi",
    intro: "Cari semua bilangan positif yang membagi habis bilangan ini."
  },
  "Cek Bilangan Prima": {
    label: "Bilangan Bulat",
    caption: "Tulis satu bilangan bulat dari 0 sampai 1.000.000.000.000.",
    button: "Cek Prima",
    intro: "Periksa apakah bilangan hanya mempunyai dua pembagi positif: 1 dan dirinya sendiri."
  },
  "Faktorial": {
    label: "Nilai n",
    caption: "Tulis bilangan bulat dari 0 sampai 1.000. Hasilnya dihitung eksak.",
    button: "Hitung Faktorial",
    intro: "Hitung n! yaitu hasil kali semua bilangan bulat positif dari 1 sampai n."
  }
};

export function captureState() {
  // Kotak input yang sedang tampil selalu milik mode aktif di state.
  // Saat dropdown baru saja diganti, nilainya sudah mode tujuan, jadi
  // mode tidak boleh dibaca ulang dari DOM di sini.
  const input = document.getElementById("numberFactorInput");
  if (input) state.inputs[state.mode] = input.value;
}

export function renderPanel() {
  const panel = document.getElementById("valuePanel");
  const copy = MODE_COPY[state.mode];
  panel.innerHTML = `
    <h2>🔢 Hitung Nilai Bilangan &amp; Faktor</h2>
    <p>${copy.intro}</p>
    ${selectInput("numberFactorMode", "Pilih Hitungan", MODES, state.mode)}
    ${field(copy.label, `<textarea id="numberFactorInput" name="numberFactorInput" rows="3" autocomplete="off" inputmode="numeric">${escapeAttribute(state.inputs[state.mode])}</textarea>`)}
    <p class="caption">${copy.caption}</p>
    <button class="primary-button" type="button" data-action="calculate-number-factor">${copy.button}</button>
    <div id="numberFactorResult">${savedResult(state.results[state.mode])}</div>`;
}

function showResult(type, html) {
  state.results[state.mode] = { type, html };
  document.getElementById("numberFactorResult").innerHTML = savedResult(state.results[state.mode]);
}

function metric(label, value) {
  return `<div class="metric"><span class="metric-label">${label}</span><span class="metric-value">${value}</span></div>`;
}

function formatBigInt(value) {
  return new Intl.NumberFormat("id-ID").format(value);
}

function parseIntegerToken(token) {
  const clean = token.trim();
  if (!/^-?(?:\d+|\d{1,3}(?:\.\d{3})+)$/.test(clean)) return null;
  return BigInt(clean.replaceAll(".", ""));
}

function parseIntegerList(rawValue) {
  const tokens = rawValue.split(/[;,\s]+/).map((token) => token.trim()).filter(Boolean);
  const values = [];
  for (const token of tokens) {
    const value = parseIntegerToken(token);
    if (value === null) return { values: [], invalidToken: token };
    values.push(value);
  }
  return { values, invalidToken: "" };
}

function parseSingleInteger(rawValue) {
  const parsed = parseIntegerList(rawValue);
  if (parsed.invalidToken) return parsed;
  if (parsed.values.length !== 1) return { values: [], invalidToken: "", wrongCount: true };
  return parsed;
}

function factorize(value) {
  let remaining = Number(value);
  const factors = new Map();

  const take = (prime) => {
    let exponent = 0;
    while (remaining % prime === 0) {
      remaining /= prime;
      exponent += 1;
    }
    if (exponent > 0) factors.set(BigInt(prime), exponent);
  };

  take(2);
  take(3);
  for (let candidate = 5; candidate * candidate <= remaining; candidate += 6) {
    take(candidate);
    take(candidate + 2);
  }
  if (remaining > 1) factors.set(BigInt(remaining), 1);
  return factors;
}

function formatFactorization(factors) {
  if (factors.size === 0) return "1";
  return [...factors.entries()]
    .map(([prime, exponent]) => exponent === 1
      ? formatBigInt(prime)
      : `${formatBigInt(prime)}<sup>${exponent}</sup>`)
    .join(" × ");
}

function expandedFactorization(factors) {
  const parts = [];
  for (const [prime, exponent] of factors) {
    for (let index = 0; index < exponent; index += 1) parts.push(formatBigInt(prime));
  }
  return parts.length ? parts.join(" × ") : "1";
}

function valueFromFactors(factors) {
  let value = 1n;
  for (const [prime, exponent] of factors) value *= prime ** BigInt(exponent);
  return value;
}

function calculateGcdLcm() {
  const parsed = parseIntegerList(state.inputs[state.mode]);
  if (parsed.invalidToken) {
    showResult("error", `Ada bilangan yang belum valid bro: <strong>${escapeAttribute(parsed.invalidToken)}</strong>. Tulis bilangan bulat saja.`);
    return;
  }
  if (parsed.values.length < 2 || parsed.values.length > 10) {
    showResult("warning", "Tulis 2 sampai 10 bilangan bulat positif bro.");
    return;
  }
  if (parsed.values.some((value) => value <= 0n || value > MAX_FACTOR_NUMBER)) {
    showResult("warning", "Tiap bilangan harus positif dan maksimal 1.000.000.000.000 bro.");
    return;
  }

  const factorizations = parsed.values.map(factorize);
  const primes = new Set(factorizations.flatMap((factors) => [...factors.keys()]));
  const gcdFactors = new Map();
  const lcmFactors = new Map();

  for (const prime of primes) {
    const exponents = factorizations.map((factors) => factors.get(prime) || 0);
    const minimum = Math.min(...exponents);
    const maximum = Math.max(...exponents);
    if (minimum > 0) gcdFactors.set(prime, minimum);
    if (maximum > 0) lcmFactors.set(prime, maximum);
  }

  const gcd = valueFromFactors(gcdFactors);
  const lcm = valueFromFactors(lcmFactors);
  const rows = parsed.values.map((value, index) => `
    <div class="conversion-row">
      <span>${formatBigInt(value)}</span>
      <span>${formatFactorization(factorizations[index])}</span>
      <span>${expandedFactorization(factorizations[index])}</span>
    </div>`).join("");

  showResult("success", `
    <div class="metrics">
      ${metric("FPB", formatBigInt(gcd))}
      ${metric("KPK", formatBigInt(lcm))}
    </div>
    <div class="conversion-table" aria-label="Faktorisasi prima tiap bilangan">
      <div class="conversion-row conversion-head"><span>Bilangan</span><span>Faktorisasi Prima</span><span>Bentuk Uraian</span></div>
      ${rows}
    </div>
    <details><summary>Lihat cara ngitungnya</summary>
      <p>FPB mengambil pangkat terkecil dari faktor prima yang ada di semua bilangan: ${formatFactorization(gcdFactors)} = ${formatBigInt(gcd)}.</p>
      <p>KPK mengambil pangkat terbesar dari semua faktor prima yang muncul: ${formatFactorization(lcmFactors)} = ${formatBigInt(lcm)}.</p>
    </details>`);
}

function calculatePrimeFactorization() {
  const parsed = parseSingleInteger(state.inputs[state.mode]);
  if (parsed.invalidToken || parsed.wrongCount) {
    showResult("error", "Tulis satu bilangan bulat saja bro.");
    return;
  }
  const value = parsed.values[0];
  if (value < 2n || value > MAX_FACTOR_NUMBER) {
    showResult("warning", "Bilangan harus dari 2 sampai 1.000.000.000.000 bro.");
    return;
  }

  const factors = factorize(value);
  const primeCount = [...factors.values()].reduce((total, exponent) => total + exponent, 0);
  const isPrime = factors.size === 1 && factors.has(value);

  showResult("success", `
    <div class="metrics">
      ${metric("Faktorisasi Prima", formatFactorization(factors))}
      ${metric("Bentuk Uraian", expandedFactorization(factors))}
      ${metric("Faktor Prima Berbeda", formatBigInt(BigInt(factors.size)))}
      ${metric("Total Faktor Prima", formatBigInt(BigInt(primeCount)))}
    </div>
    <details><summary>Lihat cara ngitungnya</summary>
      <p>${isPrime
        ? `${formatBigInt(value)} adalah bilangan prima, jadi faktorisasi primanya adalah dirinya sendiri.`
        : `Bilangan dibagi terus dengan bilangan prima terkecil yang bisa membaginya sampai sisanya 1. Hasilnya ${formatBigInt(value)} = ${expandedFactorization(factors)}.`}</p>
    </details>`);
}

function divisorsFromFactors(factors) {
  let divisors = [1n];
  for (const [prime, exponent] of factors) {
    const current = [...divisors];
    let power = 1n;
    for (let index = 1; index <= exponent; index += 1) {
      power *= prime;
      for (const divisor of current) divisors.push(divisor * power);
    }
  }
  return divisors.sort((a, b) => a < b ? -1 : a > b ? 1 : 0);
}

function calculateDivisors() {
  const parsed = parseSingleInteger(state.inputs[state.mode]);
  if (parsed.invalidToken || parsed.wrongCount) {
    showResult("error", "Tulis satu bilangan bulat positif saja bro.");
    return;
  }
  const value = parsed.values[0];
  if (value <= 0n || value > MAX_FACTOR_NUMBER) {
    showResult("warning", "Bilangan harus positif dan maksimal 1.000.000.000.000 bro.");
    return;
  }

  const factors = value === 1n ? new Map() : factorize(value);
  const divisors = divisorsFromFactors(factors);
  const divisorSum = divisors.reduce((total, divisor) => total + divisor, 0n);
  const pairs = [];
  for (let index = 0; index < Math.ceil(divisors.length / 2); index += 1) {
    const first = divisors[index];
    const second = divisors[divisors.length - 1 - index];
    pairs.push(first === second
      ? `${formatBigInt(first)} × ${formatBigInt(second)}`
      : `${formatBigInt(first)} × ${formatBigInt(second)}`);
  }
  const rows = [];
  for (let index = 0; index < divisors.length; index += 3) {
    const chunk = divisors.slice(index, index + 3);
    rows.push(`<div class="conversion-row">${chunk.map((divisor) => `<span>${formatBigInt(divisor)}</span>`).join("")}${"<span></span>".repeat(3 - chunk.length)}</div>`);
  }

  showResult("success", `
    <div class="metrics">
      ${metric("Banyak Pembagi", formatBigInt(BigInt(divisors.length)))}
      ${metric("Jumlah Semua Pembagi", formatBigInt(divisorSum))}
      ${metric("Faktorisasi Prima", formatFactorization(factors))}
      ${metric("Pembagi Terbesar", formatBigInt(value))}
    </div>
    <div class="conversion-table" aria-label="Daftar pembagi">
      <div class="conversion-row conversion-head"><span>Pembagi</span><span>Pembagi</span><span>Pembagi</span></div>
      ${rows.join("")}
    </div>
    <details><summary>Lihat pasangan faktornya</summary>
      <p>${pairs.join("; ")}.</p>
      <p>Tiap pasangan bila dikalikan menghasilkan ${formatBigInt(value)}.</p>
    </details>`);
}

function calculatePrimeCheck() {
  const parsed = parseSingleInteger(state.inputs[state.mode]);
  if (parsed.invalidToken || parsed.wrongCount) {
    showResult("error", "Tulis satu bilangan bulat saja bro.");
    return;
  }
  const value = parsed.values[0];
  if (value < 0n || value > MAX_FACTOR_NUMBER) {
    showResult("warning", "Bilangan harus dari 0 sampai 1.000.000.000.000 bro.");
    return;
  }
  if (value < 2n) {
    showResult("info", `
      <div class="metrics">
        ${metric("Hasil", "Bukan Prima")}
        ${metric("Alasan", value === 0n ? "0 mempunyai pembagi tak hingga" : "1 hanya mempunyai satu pembagi")}
      </div>
      <p>Bilangan prima harus lebih besar dari 1 dan hanya mempunyai dua pembagi positif: 1 dan dirinya sendiri.</p>`);
    return;
  }

  const factors = factorize(value);
  const isPrime = factors.size === 1 && factors.has(value);
  if (isPrime) {
    showResult("success", `
      <div class="metrics">
        ${metric("Hasil", "Bilangan Prima")}
        ${metric("Pembagi Positif", `1 dan ${formatBigInt(value)}`)}
      </div>
      <details><summary>Lihat cara ngeceknya</summary>
        <p>${formatBigInt(value)} tidak habis dibagi bilangan prima mana pun sampai akar kuadratnya, jadi tidak ada pembagi lain selain 1 dan dirinya sendiri.</p>
      </details>`);
    return;
  }

  const smallestFactor = [...factors.keys()].sort((a, b) => a < b ? -1 : 1)[0];
  showResult("info", `
    <div class="metrics">
      ${metric("Hasil", "Bukan Prima")}
      ${metric("Faktor Prima Terkecil", formatBigInt(smallestFactor))}
      ${metric("Faktorisasi Prima", formatFactorization(factors))}
      ${metric("Bentuk Uraian", expandedFactorization(factors))}
    </div>
    <details><summary>Lihat cara ngeceknya</summary>
      <p>${formatBigInt(value)} habis dibagi ${formatBigInt(smallestFactor)}, jadi pembaginya bukan hanya 1 dan dirinya sendiri.</p>
    </details>`);
}

function calculateFactorial() {
  const parsed = parseSingleInteger(state.inputs[state.mode]);
  if (parsed.invalidToken || parsed.wrongCount) {
    showResult("error", "Tulis satu bilangan bulat saja bro.");
    return;
  }
  const value = parsed.values[0];
  if (value < 0n || value > MAX_FACTORIAL) {
    showResult("warning", "Nilai n harus dari 0 sampai 1.000 bro.");
    return;
  }

  let result = 1n;
  for (let number = 2n; number <= value; number += 1n) result *= number;
  const resultText = result.toString();
  const trailingZeros = resultText.match(/0*$/)?.[0].length || 0;
  const expansion = value === 0n
    ? "0! didefinisikan sebagai 1."
    : value <= 20n
      ? `${formatBigInt(value)}! = ${Array.from({ length: Number(value) }, (_, index) => index + 1).join(" × ")}.`
      : `${formatBigInt(value)}! = 1 × 2 × 3 × … × ${formatBigInt(value)}.`;

  showResult("success", `
    <div class="metrics">
      ${metric(`${formatBigInt(value)}!`, formatBigInt(result))}
      ${metric("Banyak Digit", formatBigInt(BigInt(resultText.length)))}
      ${metric("Nol di Belakang", formatBigInt(BigInt(trailingZeros)))}
      ${metric("Nilai n", formatBigInt(value))}
    </div>
    <details><summary>Lihat cara ngitungnya</summary>
      <p>${expansion}</p>
    </details>`);
}

function calculate() {
  captureState();
  if (state.mode === "FPB & KPK") calculateGcdLcm();
  else if (state.mode === "Faktorisasi Prima") calculatePrimeFactorization();
  else if (state.mode === "Faktor / Pembagi") calculateDivisors();
  else if (state.mode === "Cek Bilangan Prima") calculatePrimeCheck();
  else calculateFactorial();
}

export function onClick(event) {
  const action = event.target.closest("[data-action]");
  if (action?.dataset.action === "calculate-number-factor") calculate();
}

export function onChange(event) {
  if (event.target.id !== "numberFactorMode") return false;
  captureState();
  state.mode = event.target.value;
  renderPanel();
  return true;
}

export function onInput(event) {
  if (event.target.id !== "numberFactorInput") return;
  state.inputs[state.mode] = event.target.value;
  state.results[state.mode] = { type: "", html: "" };
  const result = document.getElementById("numberFactorResult");
  if (result) result.innerHTML = "";
}
