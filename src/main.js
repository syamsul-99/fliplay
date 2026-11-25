const menuButton = document.getElementById('menuButton');
const mainMenu = document.getElementById('mainMenu');
const siteHeader = document.getElementById('siteHeader');

if (menuButton && mainMenu) {
  menuButton.addEventListener('click', () => {
    mainMenu.classList.toggle('hidden');
    const isExpanded = menuButton.getAttribute('aria-expanded') === 'true';
    menuButton.setAttribute('aria-expanded', !isExpanded);
  });

  mainMenu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      mainMenu.classList.add('hidden');
      menuButton.setAttribute('aria-expanded', 'false');
    });
  });
}

if (siteHeader) {
  const syncHeaderState = () => {
    siteHeader.classList.toggle('is-scrolled', window.scrollY > 8);
  };
  syncHeaderState();
  window.addEventListener('scroll', syncHeaderState, { passive: true });
}

/* ---------- detail dialog (view-only, no data mutation) ---------- */
const detailDialog = document.getElementById('detailDialog');
const detailClose = document.getElementById('detailClose');
const detailKicker = document.getElementById('detailKicker');
const detailTitle = document.getElementById('detailTitle');
const detailImage = document.getElementById('detailImage');
const detailMeta = document.getElementById('detailMeta');
const detailSynopsis = document.getElementById('detailSynopsis');
const detailCta = document.getElementById('detailCta');

function renderDetail({ kicker, title, image, alt, meta = [], synopsis, cta = false }) {
  if (!detailDialog) return;

  detailKicker.textContent = kicker;
  detailTitle.textContent = title;
  detailImage.src = image;
  detailImage.alt = alt || title;
  detailSynopsis.textContent = synopsis || '';

  detailMeta.innerHTML = meta
    .map(([label, value]) => `<div><dt>${label}</dt><dd title="${value}">${value}</dd></div>`)
    .join('');
  detailMeta.classList.toggle('hidden', meta.length === 0);

  detailCta.classList.toggle('hidden', !cta);

  if (!detailDialog.open) {
    detailDialog.showModal();
  }
}

function openMediaDetail(id) {
  if (typeof rawAnimeData === 'undefined') return;
  const anime = rawAnimeData.find((item) => String(item.id) === String(id));
  if (!anime) return;

  renderDetail({
    kicker: 'Detail anime',
    title: anime.title,
    image: anime.image,
    alt: anime.title,
    meta: [
      ['Rating', anime.score],
      ['Episode', `${anime.episodes} EPS`],
      ['Tipe', anime.type],
      ['Rating usia', anime.genres],
      ['Aura', anime.aura],
    ],
    synopsis: anime.synopsis,
  });
}

if (detailDialog) {
  if (detailClose) detailClose.addEventListener('click', () => detailDialog.close());

  detailDialog.addEventListener('click', (event) => {
    if (event.target === detailDialog) detailDialog.close();
  });

  const mediaGrid = document.getElementById('media-grid');
  if (mediaGrid) {
    mediaGrid.addEventListener('click', (event) => {
      const card = event.target.closest('.media-card');
      if (card) openMediaDetail(card.getAttribute('data-media-id'));
    });

    mediaGrid.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      const card = event.target.closest('.media-card');
      if (!card) return;
      event.preventDefault();
      openMediaDetail(card.getAttribute('data-media-id'));
    });
  }

  document.querySelectorAll('.cat-card').forEach((card) => {
    const open = () => {
      const img = card.querySelector('img');
      renderDetail({
        kicker: 'Katalog FlipPlay',
        title: card.querySelector('.cat-title').textContent.trim(),
        image: img ? img.getAttribute('src') : '',
        alt: img ? img.getAttribute('alt') : '',
        synopsis: card.querySelector('.cat-desc').textContent.trim(),
        cta: true,
      });
    };

    card.addEventListener('click', open);
    card.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      open();
    });
  });

  if (detailCta) {
    detailCta.addEventListener('click', () => detailDialog.close());
  }
}

const contactForm = document.getElementById('contactForm');
const namaInput = document.getElementById('nama');
const emailInput = document.getElementById('email');
const pesanInput = document.getElementById('pesan');

const namaError = document.getElementById('namaError');
const emailError = document.getElementById('emailError');
const pesanError = document.getElementById('pesanError');
const formMessage = document.getElementById('formMessage');

function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

if (contactForm) {
  contactForm.addEventListener('submit', (event) => {
    event.preventDefault();

    let isValid = true;

    namaError.classList.add('hidden');
    emailError.classList.add('hidden');
    pesanError.classList.add('hidden');
    formMessage.classList.add('hidden');

    if (namaInput.value.trim() === '') {
      namaError.textContent = 'Nama wajib diisi!';
      namaError.classList.remove('hidden');
      isValid = false;
    }

    if (emailInput.value.trim() === '') {
      emailError.textContent = 'Email gak boleh kosong diisi!';
      emailError.classList.remove('hidden');
      isValid = false;
    } else if (!isValidEmail(emailInput.value.trim())) {
      emailError.textContent = 'Format email tidak valid!';
      emailError.classList.remove('hidden');
      isValid = false;
    }

    if (pesanInput.value.trim() === '') {
      pesanError.textContent = 'Pesan tidak boleh kosong!';
      pesanError.classList.remove('hidden');
      isValid = false;
    }

    if (isValid) {
      formMessage.textContent = '✅ Terima kasih! Pesan Anda berhasil dikirim.';
      formMessage.className = 'form-message is-success';
      formMessage.classList.remove('hidden');

      contactForm.reset();
    }
  });
}