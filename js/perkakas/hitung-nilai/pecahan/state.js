import { savedResult } from "../shared.js";

export const FRACTION_MODES = {
  "Operasi": "Tambah, kurang, kali, dan bagi dua pecahan campuran atau biasa.",
  "Sederhana": "Sederhanakan pecahan dan ubah ke bentuk biasa, campuran, desimal, dan persen.",
  "Des/%→Pec": "Ubah desimal atau persen menjadi pecahan. Contoh: 0,75 atau 75%.",
  "Pec→Des": "Ubah pecahan menjadi desimal dan persen. Contoh: 3/4.",
  "Banding": "Bandingkan dua pecahan atau urutkan banyak pecahan dari terkecil ke terbesar.",
  "Senilai/x": "Cari x pada dua pecahan senilai. Contoh: 2/3 = x/12.",
  "Dari Jumlah": "Cari nilai pecahan dari suatu jumlah. Contoh: 3/4 dari 120.",
  "Bertingkat": "Hitung ekspresi pecahan panjang sekaligus. Contoh: (1 1/2 + 1/3) × 3/4."
};

let activeFractionMode = Object.keys(FRACTION_MODES)[0];

export function getActiveFractionMode() {
  return activeFractionMode;
}

export function setActiveFractionMode(mode) {
  activeFractionMode = mode;
}

export const fractionState = {
  "Operasi": {
    b1: "1", a1: "1", q1: "2",
    b2: "2", a2: "1", q2: "3",
    operation: "Tambah (+)",
    result: { type: "", html: "" }
  },
  "Sederhana": {
    b: "0", a: "4", q: "6",
    result: { type: "", html: "" }
  },
  "Des/%→Pec": {
    tab: "single",
    input: "0,75",
    bulkInput: "0,75; 75%; 12,5%; 0,125; 1,5",
    result: { type: "", html: "" },
    bulkResult: { type: "", html: "" }
  },
  "Pec→Des": {
    tab: "single",
    p: "3", q: "4",
    bulkInput: "2/3; 3/4; 0,75; 80%; 1 1/2",
    result: { type: "", html: "" },
    bulkResult: { type: "", html: "" }
  },
  "Banding": {
    input: "2/3; 3/4; 1 1/2; 0,75; 80%",
    result: { type: "", html: "" }
  },
  "Senilai/x": {
    a: "2", b: "3", c: "x", d: "12",
    result: { type: "", html: "" }
  },
  "Dari Jumlah": {
    b: "0", a: "3", q: "4", total: "120",
    result: { type: "", html: "" }
  },
  "Bertingkat": {
    input: "(1 1/2 + 1/3) × 3/4",
    result: { type: "", html: "" }
  }
};

const FRACTION_FIELD_IDS = {
  "Operasi": ["b1", "a1", "q1", "b2", "a2", "q2", "operation"],
  "Sederhana": ["b", "a", "q"],
  "Des/%→Pec": ["input", "bulkInput"],
  "Pec→Des": ["p", "q", "bulkInput"],
  "Banding": ["input"],
  "Senilai/x": ["a", "b", "c", "d"],
  "Dari Jumlah": ["b", "a", "q", "total"],
  "Bertingkat": ["input"]
};

export function captureState() {
  const state = fractionState[activeFractionMode];
  for (const key of FRACTION_FIELD_IDS[activeFractionMode]) {
    const element = document.getElementById(`fraction-${key}`);
    if (element) state[key] = element.value;
  }
}

export function showFractionResult(type, html, resultKey = "result") {
  fractionState[activeFractionMode][resultKey] = { type, html };
  document.getElementById("fractionResult").innerHTML = savedResult(fractionState[activeFractionMode][resultKey]);
}
