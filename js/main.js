import { halamanBeranda } from "./beranda.js";
import { halamanAritmatika } from "./cabang/aritmatika.js";
import { halamanGeometri } from "./cabang/geometri.js";
import { halamanKalkulus } from "./cabang/kalkulus/index.js";
import { halamanKonverterSatuan } from "./perkakas/konverter-satuan.js";
import { halamanKonverterUang } from "./perkakas/konverter-uang.js";
import { halamanKalkulatorDiskonUntung } from "./perkakas/kalkulator-diskon.js";
import { halamanHitungNilai } from "./perkakas/hitung-nilai/index.js";
import { pasangKalkulatorCepat } from "./core/kalkulator-cepat.js";

const pageContainer = document.getElementById("pageContainer");
const sidebar = document.getElementById("sidebar");
const sidebarResizer = document.getElementById("sidebarResizer");
const collapseSidebarButton = document.getElementById("collapseSidebar");
const expandSidebarButton = document.getElementById("expandSidebar");
const mobileMenuButton = document.getElementById("mobileMenuButton");
const sidebarBackdrop = document.getElementById("sidebarBackdrop");
const appShell = document.getElementById("appShell");
const mobileLayout = window.matchMedia("(max-width: 700px)");

let activePage = "Beranda";


const HALAMAN = {
  "Beranda": halamanBeranda,
  "Aritmatika": halamanAritmatika,
  "Geometri": halamanGeometri,
  "Kalkulus": halamanKalkulus,
  "Konverter Satuan": halamanKonverterSatuan,
  "Konverter Uang": halamanKonverterUang,
  "Kalkulator Diskon & Untung": halamanKalkulatorDiskonUntung,
  "Hitung Nilai": halamanHitungNilai
};

function renderPage(page) {
  activePage = page;
  document.querySelectorAll(".nav-item[data-page]").forEach((item) => {
    item.classList.toggle("is-active", item.dataset.page === page);
  });
  (HALAMAN[page] || halamanBeranda).render(pageContainer);
}

function setGroupOpen(group, open) {
  group.classList.toggle("open", open);
  group.querySelector(".group-toggle").setAttribute("aria-expanded", String(open));
}

document.querySelectorAll(".group-toggle").forEach((button) => {
  button.addEventListener("click", () => {
    const group = button.closest(".nav-group");
    setGroupOpen(group, !group.classList.contains("open"));
  });
});

document.querySelectorAll(".nav-item[data-page]").forEach((button) => {
  button.addEventListener("click", () => {
    const page = button.dataset.page;
    const group = button.closest(".nav-group");
    document.querySelectorAll(".nav-group").forEach((navGroup) => {
      const opened = navGroup === group;
      setGroupOpen(navGroup, opened);
    });
    renderPage(page);
    if (mobileLayout.matches) setMobileSidebarOpen(false);
  });
});


pageContainer.addEventListener("click", (event) => {
  HALAMAN[activePage]?.onClick?.(event);
});

pageContainer.addEventListener("change", (event) => {
  HALAMAN[activePage]?.onChange?.(event);
});

pageContainer.addEventListener("input", (event) => {
  HALAMAN[activePage]?.onInput?.(event);
});

function setMobileSidebarOpen(open) {
  sidebar.classList.toggle("mobile-open", open);
  sidebarBackdrop.hidden = !open;
  mobileMenuButton.setAttribute("aria-expanded", String(open));
  document.body.classList.toggle("sidebar-open", open);
}

mobileMenuButton.addEventListener("click", () => {
  setMobileSidebarOpen(!sidebar.classList.contains("mobile-open"));
});

sidebarBackdrop.addEventListener("click", () => setMobileSidebarOpen(false));

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && sidebar.classList.contains("mobile-open")) {
    setMobileSidebarOpen(false);
  }
});

mobileLayout.addEventListener("change", (event) => {
  if (!event.matches) setMobileSidebarOpen(false);
});

collapseSidebarButton.addEventListener("click", () => {
  if (mobileLayout.matches) {
    setMobileSidebarOpen(false);
    return;
  }
  sidebar.hidden = true;
  sidebarResizer.hidden = true;
  expandSidebarButton.hidden = false;
});

expandSidebarButton.addEventListener("click", () => {
  sidebar.hidden = false;
  sidebarResizer.hidden = false;
  expandSidebarButton.hidden = true;
});

let resizingSidebar = false;
sidebarResizer.addEventListener("mousedown", (event) => {
  if (sidebar.hidden) return;
  resizingSidebar = true;
  sidebarResizer.classList.add("is-resizing");
  document.body.classList.add("dragging");
  event.preventDefault();
});

document.addEventListener("mousemove", (event) => {
  if (!resizingSidebar) return;
  const newWidth = Math.max(200, Math.min(400, event.clientX));
  sidebar.style.flexBasis = `${newWidth}px`;
  sidebar.style.width = `${newWidth}px`;
});

document.addEventListener("mouseup", () => {
  if (!resizingSidebar) return;
  resizingSidebar = false;
  sidebarResizer.classList.remove("is-resizing");
  document.body.classList.remove("dragging");
});

renderPage(activePage);
pasangKalkulatorCepat();
