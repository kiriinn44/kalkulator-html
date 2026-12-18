
let pageContainer;

function renderHome() {
  pageContainer.innerHTML = `
    <section class="welcome-card">
      <div class="welcome-eyebrow">Belajar dan berhitung lebih mudah</div>
      <h1>Selamat datang di RumusKilat ⚡</h1>
      <p>Pilih materi matematika atau perkakas harian dari menu di sebelah kiri. Semua fitur tersedia dalam satu tempat.</p>
    </section>`;
}

export const halamanBeranda = {
  render(container) {
    pageContainer = container;
    renderHome();
  }
};
