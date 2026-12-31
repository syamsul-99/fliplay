let mediaData = [];
let favoriteIds = new Set();
let currentUserId = null;
let kitsuData = [];
let kitsuLoaded = false;
const pinnedKitsuTitles = new Set();
let currentTypeFilter = 'All';
let currentAuraFilter = 'All';
let currentSearchQuery = '';
let searchDebounceTimer = null;

const mediaGrid = document.getElementById('media-grid');
const loadingState = document.getElementById('loading-state');
const loadingText = document.getElementById('loading-text');
const errorState = document.getElementById('error-state');
const errorMessage = document.getElementById('error-message');
const emptyState = document.getElementById('empty-state');
const emptyTitle = document.getElementById('empty-title');
const emptyDesc = document.getElementById('empty-desc');
const catalogSubtitle = document.getElementById('catalogSubtitle');
const resultCount = document.getElementById('result-count');
const catalogActionBanner = document.getElementById('catalogActionBanner');
const searchInput = document.getElementById('search-input');
const typeButtons = document.querySelectorAll('[data-type]');
const favoritesFilterBtn = document.getElementById('favoritesFilterBtn');
const auraContainer = document.getElementById('aura-container');
const retryBtn = document.getElementById('retry-btn');
const refreshBtn = document.getElementById('refreshBtn');
const resetFilterBtn = document.getElementById('reset-filter-btn');

const detailDialog = document.getElementById('detailDialog');
const detailClose = document.getElementById('detailClose');
const detailVisual = document.getElementById('detailVisual');
const detailKicker = document.getElementById('detailKicker');
const detailTitle = document.getElementById('detailTitle');
const detailMeta = document.getElementById('detailMeta');
const detailSynopsis = document.getElementById('detailSynopsis');
const detailLinks = document.getElementById('detailLinks');

function renderPosterFallback(title, type, compact = false) {
  const initial = escapeHtml((title || 'F').trim().charAt(0).toUpperCase());
  const label = escapeHtml(formatTypeLabel(type));
  return `
    <div class="poster-fallback${compact ? ' poster-fallback--sm' : ''}">
      <span class="poster-fallback__initial">${initial}</span>
      ${compact ? '' : `<span class="poster-fallback__label">${label}</span>`}
    </div>
  `;
}

const KITSU_TIMEOUT_MS = 10000;
let offlineTimeoutId = null;

function clearOfflineTimeout() {
  if (offlineTimeoutId !== null) {
    clearTimeout(offlineTimeoutId);
    offlineTimeoutId = null;
  }
}

function startOfflineLoadingWithTimeout() {
  clearOfflineTimeout();
  mediaGrid.innerHTML = '';
  errorState.classList.add('hidden');
  emptyState.classList.add('hidden');
  loadingState.classList.remove('hidden');
  if (loadingText) loadingText.lastChild.textContent = ' Sedang memuat media...';
  if (resultCount) resultCount.textContent = 'Sedang memuat...';
  if (refreshBtn) refreshBtn.disabled = true;

  offlineTimeoutId = setTimeout(() => {
    offlineTimeoutId = null;
    if (navigator.onLine) return;
    loadingState.classList.add('hidden');
    errorState.classList.remove('hidden');
    errorMessage.textContent = 'Waktu permintaan habis (timeout). Tidak ada koneksi internet. Periksa jaringan Anda lalu coba lagi.';
    if (resultCount) resultCount.textContent = 'Koneksi timeout';
    if (refreshBtn) refreshBtn.disabled = false;
  }, KITSU_TIMEOUT_MS);
}

function initStaticHeroImages() {
  document.querySelectorAll('img[data-hero-img]').forEach((img) => {
    const label = img.getAttribute('data-label') || 'FlipPlay';
    bindOfflineAwareImage(img, {
      fallbackHtml: renderPosterFallback(label, label.toLowerCase()),
      compact: true,
      timeoutMs: KITSU_TIMEOUT_MS,
    });
  });
}

function attachImageFallback(container, title, type) {
  const img = container.querySelector('img');
  if (!img) return;
  bindOfflineAwareImage(img, {
    fallbackHtml: renderPosterFallback(title, type),
    compact: false,
    timeoutMs: KITSU_TIMEOUT_MS,
  });
}

function findFlipPlayByTitle(title) {
  const normalized = (title || '').trim().toLowerCase();
  return mediaData.find((m) => (m.title || '').trim().toLowerCase() === normalized) || null;
}

function updateFavoritesChip() {
  if (!favoritesFilterBtn) return;
  if (isLoggedIn()) {
    favoritesFilterBtn.classList.remove('hidden');
    favoritesFilterBtn.textContent = `Favorit Saya (${favoriteIds.size})`;
  } else {
    favoritesFilterBtn.classList.add('hidden');
    if (currentTypeFilter === 'favorites') {
      currentTypeFilter = 'All';
    }
  }
}

function syncRoleAwareHomeUI() {
  const heroSecondaryCta = document.getElementById('heroSecondaryCta');
  const ctaTitle = document.getElementById('ctaTitle');
  const ctaDesc = document.getElementById('ctaDesc');
  const ctaActions = document.getElementById('ctaActions');

  if (isCreator()) {
    if (heroSecondaryCta) {
      heroSecondaryCta.href = 'studio.html';
      heroSecondaryCta.textContent = 'Buka Creator Studio';
    }
    if (ctaTitle) ctaTitle.textContent = 'Kelola Katalog di Creator Studio';
    if (ctaDesc) {
      ctaDesc.textContent = 'Akun Anda memiliki akses creator. Tambah media baru, perbarui data, dan unggah thumbnail lewat Creator Studio.';
    }
    if (ctaActions) {
      ctaActions.innerHTML = `<a href="studio.html" class="inline-flex min-h-11 items-center justify-center rounded-md border border-accent bg-accent px-5 text-sm font-semibold text-white hover:border-accent-hover hover:bg-accent-hover active:translate-y-px">Buka Creator Studio</a>`;
    }
  } else if (isLoggedIn()) {
    const user = getStoredUser();
    const userName = user && user.name ? user.name : 'Pengguna';
    if (heroSecondaryCta) {
      heroSecondaryCta.href = '#katalog';
      heroSecondaryCta.textContent = 'Lihat Format';
    }
    if (ctaTitle) ctaTitle.textContent = `Masuk sebagai ${userName}`;
    if (ctaDesc) {
      ctaDesc.textContent = 'Gunakan tombol Favorit pada kartu media FlipPlay untuk menyimpan judul ke daftar Favorit Saya.';
    }
    if (ctaActions) {
      ctaActions.innerHTML = `<button type="button" id="homeLogoutBtn" class="inline-flex min-h-11 items-center justify-center rounded-md border border-line-strong bg-surface px-5 text-sm font-semibold text-ink hover:bg-surface-muted active:translate-y-px">Keluar Akun</button>`;
      const homeLogoutBtn = document.getElementById('homeLogoutBtn');
      if (homeLogoutBtn) {
        homeLogoutBtn.addEventListener('click', () => logoutUser(homeLogoutBtn));
      }
    }
  }

  updateFavoritesChip();
}

function getFavoriteStatus(item) {
  const users = Array.isArray(item && item.users) ? item.users : [];
  const isMine =
    (currentUserId !== null && users.some((u) => Number(u.id) === Number(currentUserId))) ||
    favoriteIds.has(Number(item && item.id));
  return {
    isMine,
    count: users.length,
  };
}

async function resolveCurrentUserId() {
  if (currentUserId !== null) return currentUserId;
  const stored = getStoredUser();
  if (stored && stored.id) {
    currentUserId = Number(stored.id);
    return currentUserId;
  }
  if (!isLoggedIn()) return null;

  try {
    const result = await apiFetch('/auth/me');
    if (result && result.user && result.user.id) {
      localStorage.setItem('user', JSON.stringify(result.user));
      localStorage.setItem('userRole', result.user.role || 'user');
      currentUserId = Number(result.user.id);
      return currentUserId;
    }
  } catch {
    return null;
  }
  return null;
}

async function fetchUserCollection() {
  if (!isLoggedIn()) {
    favoriteIds = new Set();
    updateFavoritesChip();
    return;
  }

  const userId = await resolveCurrentUserId();
  if (!userId) return;

  try {
    const result = await apiFetch(`/users/${encodeURIComponent(userId)}/collection`, {
      skipAuthRedirect: true,
    });
    const list = result && result.data && Array.isArray(result.data.media) ? result.data.media : [];
    favoriteIds = new Set(list.map((m) => Number(m.id)));
  } catch {
    favoriteIds = new Set();
  }
  updateFavoritesChip();
}

const CHECK_ICON_SVG = `<svg class="btn-check" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7" /></svg>`;
const WAVE_CREST_SVG = `<svg class="btn-fav-wave-crest" viewBox="0 0 360 20" preserveAspectRatio="none" aria-hidden="true"><path fill="currentColor" d="M0,12 C30,2 60,20 90,10 C120,0 150,18 180,10 C210,2 240,20 270,10 C300,0 330,18 360,10 L360,20 L0,20 Z"/></svg>`;

function setFavoriteBtnState(btnEl, state, label, nextLabel = 'Hapus Favorit', isRemove = false) {
  if (!btnEl || !btnEl.isConnected) return;
  if (state === 'loading') {
    btnEl.disabled = true;
    btnEl.classList.remove('is-fav-checked', 'is-fav-removed', 'is-fav-wave-out');
    btnEl.innerHTML = `<span class="btn-spinner" aria-hidden="true"></span><span>${escapeHtml(label)}</span>`;
  } else if (state === 'checked') {
    btnEl.disabled = true;
    btnEl.classList.remove('is-fav-wave-out');
    btnEl.classList.add('is-fav-checked');
    btnEl.classList.toggle('is-fav-removed', isRemove);
    btnEl.innerHTML =
      `<span class="btn-fav-layer">${CHECK_ICON_SVG}<span>${escapeHtml(label)}</span></span>` +
      `<span class="btn-fav-wave-layer" aria-hidden="true">${WAVE_CREST_SVG}<span class="btn-fav-next-label">${escapeHtml(nextLabel)}</span></span>`;
  } else if (state === 'wave-out') {
    btnEl.disabled = true;
    btnEl.classList.add('is-fav-wave-out');
  } else {
    btnEl.disabled = false;
    btnEl.classList.remove('is-fav-checked', 'is-fav-removed', 'is-fav-wave-out');
    btnEl.textContent = label;
  }
}

async function toggleFavoriteMedia(mediaId, title, btnEl) {
  if (!isLoggedIn()) {
    window.location.href = 'login.html?reason=auth';
    return;
  }

  const userId = await resolveCurrentUserId();
  if (!userId) return;

  const numericId = Number(mediaId);
  const alreadyFavorited = favoriteIds.has(numericId);
  const idleText = alreadyFavorited ? 'Hapus Favorit' : 'Favorit';
  const busyText = alreadyFavorited ? 'Menghapus...' : 'Menyimpan...';
  let showedCheck = false;

  setFavoriteBtnState(btnEl, 'loading', busyText);
  setBanner(catalogActionBanner, '', '');

  try {
    if (alreadyFavorited) {
      await apiFetch(`/users/${encodeURIComponent(userId)}/collection/${encodeURIComponent(numericId)}`, {
        method: 'DELETE',
      });
      favoriteIds.delete(numericId);
      setBanner(catalogActionBanner, 'info', `"${title}" telah dihapus dari daftar Favorit Saya.`);
      if (btnEl && btnEl.isConnected) {
        showedCheck = true;
        setFavoriteBtnState(btnEl, 'checked', 'Dihapus', 'Favorit', true);
      }
    } else {
      await apiFetch(`/users/${encodeURIComponent(userId)}/collection`, {
        method: 'POST',
        body: JSON.stringify({ media_id: numericId }),
      });
      favoriteIds.add(numericId);
      setBanner(catalogActionBanner, 'success', `"${title}" berhasil ditambahkan ke Favorit Saya.`);
      if (btnEl && btnEl.isConnected) {
        showedCheck = true;
        setFavoriteBtnState(btnEl, 'checked', 'Tersimpan');
      }
    }

    updateFavoritesChip();
    const refreshPromise = fetchMediaData(currentTypeFilter === 'kitsu' ? '' : currentSearchQuery, true);
    if (showedCheck) {
      await new Promise((resolve) => setTimeout(resolve, 650));
      setFavoriteBtnState(btnEl, 'wave-out');
      await new Promise((resolve) => setTimeout(resolve, 750));
    }
    await refreshPromise;
    renderActiveGrid();

    if (detailDialog && detailDialog.open) {
      if (detailDialog.dataset.activeId === String(numericId)) {
        openMediaDetail(numericId);
      } else if (detailDialog.dataset.activeKitsuId) {
        openKitsuDetail(detailDialog.dataset.activeKitsuId);
      }
    }
  } catch (error) {
    if (error.status === 401) return;
    if (error.status === 409) {
      setBanner(catalogActionBanner, 'info', error.message || `"${title}" sudah ada di daftar Favorit Saya.`);
      await fetchUserCollection();
      await fetchMediaData(currentTypeFilter === 'kitsu' ? '' : currentSearchQuery, true);
      renderActiveGrid();
    } else {
      setBanner(catalogActionBanner, 'error', error.message || 'Gagal memperbarui daftar favorit.');
    }
  } finally {
    if (btnEl && btnEl.isConnected && !showedCheck) {
      setFavoriteBtnState(btnEl, 'idle', favoriteIds.has(numericId) ? 'Hapus Favorit' : idleText);
    }
  }
}

async function favoriteKitsuMedia(item, btnEl) {
  if (!isLoggedIn()) {
    window.location.href = 'login.html?reason=auth';
    return;
  }

  const userId = await resolveCurrentUserId();
  if (!userId) return;

  const parsedRating = Number.isFinite(Number(item.score)) ? Number(item.score) : 0;
  const parsedUnits = Number.isInteger(Number(item.episodes)) && Number(item.episodes) > 0 ? Number(item.episodes) : 1;
  let showedCheck = false;

  setFavoriteBtnState(btnEl, 'loading', 'Menyimpan...');
  setBanner(catalogActionBanner, '', '');

  try {
    const result = await apiFetch(`/users/${encodeURIComponent(userId)}/collection`, {
      method: 'POST',
      body: JSON.stringify({
        title: item.title,
        type: item.mediaType || 'anime',
        rating: Math.min(10, Math.max(0, parsedRating)),
        units: parsedUnits,
        aura: item.aura || 'Populer',
        description: item.synopsis || null,
        cover_url: safeImageUrl(item.image) || null,
      }),
    });

    const savedId = result && result.media && result.media.id ? Number(result.media.id) : null;
    if (savedId) favoriteIds.add(savedId);
    pinnedKitsuTitles.add((item.title || '').trim().toLowerCase());

    setBanner(catalogActionBanner, 'success', `"${item.title}" berhasil ditambahkan ke Favorit Saya.`);
    if (btnEl && btnEl.isConnected) {
      showedCheck = true;
      setFavoriteBtnState(btnEl, 'checked', 'Tersimpan');
    }

    updateFavoritesChip();
    const refreshPromise = fetchMediaData(currentTypeFilter === 'kitsu' ? '' : currentSearchQuery, true);
    if (showedCheck) {
      await new Promise((resolve) => setTimeout(resolve, 650));
      setFavoriteBtnState(btnEl, 'wave-out');
      await new Promise((resolve) => setTimeout(resolve, 750));
    }
    await refreshPromise;
    renderActiveGrid();

    if (detailDialog && detailDialog.open && detailDialog.dataset.activeKitsuId === String(item.id)) {
      openKitsuDetail(item.id);
    }
  } catch (error) {
    if (error.status === 401) return;
    if (error.status === 409) {
      setBanner(catalogActionBanner, 'info', error.message || `"${item.title}" sudah ada di daftar Favorit Saya.`);
      await fetchUserCollection();
      await fetchMediaData(currentTypeFilter === 'kitsu' ? '' : currentSearchQuery, true);
      renderActiveGrid();
    } else {
      setBanner(catalogActionBanner, 'error', error.message || 'Gagal menambahkan media Kitsu ke favorit.');
    }
  } finally {
    if (btnEl && btnEl.isConnected && !showedCheck) {
      setFavoriteBtnState(btnEl, 'idle', 'Favorit');
    }
  }
}

function updateFormatCounts() {
  const extraKitsu = kitsuData.filter((k) => !findFlipPlayByTitle(k.title));
  const animeCount =
    mediaData.filter((item) => item.type === 'anime').length +
    extraKitsu.filter((item) => (item.mediaType || 'anime') === 'anime').length;
  const mangaCount =
    mediaData.filter((item) => item.type === 'manga').length +
    extraKitsu.filter((item) => item.mediaType === 'manga').length;

  const animeEl = document.getElementById('count-anime');
  const mangaEl = document.getElementById('count-manga');

  if (animeEl) animeEl.textContent = `Anime (${animeCount} judul)`;
  if (mangaEl) mangaEl.textContent = `Manga (${mangaCount} judul)`;
}

function getActiveSourceList() {
  if (currentTypeFilter === 'favorites') {
    return mediaData.filter((item) => favoriteIds.has(Number(item.id)));
  }
  const extraKitsu = kitsuData.filter((k) => !findFlipPlayByTitle(k.title));
  if (currentTypeFilter === 'anime' || currentTypeFilter === 'manga') {
    return [
      ...mediaData.filter((item) => item.type === currentTypeFilter),
      ...extraKitsu.filter((item) => (item.mediaType || 'anime') === currentTypeFilter),
    ];
  }
  return [...mediaData, ...extraKitsu];
}

function buildAuraButtons() {
  if (!auraContainer) return;

  const list = getActiveSourceList();
  const uniqueAuras = Array.from(
    new Set(list.map((item) => (item.aura || '').trim()).filter(Boolean))
  ).sort((a, b) => a.localeCompare(b, 'id'));

  if (currentAuraFilter !== 'All' && !uniqueAuras.includes(currentAuraFilter)) {
    currentAuraFilter = 'All';
  }

  const allAuras = ['All', ...uniqueAuras];
  auraContainer.innerHTML = allAuras
    .map((aura) => {
      const label = aura === 'All' ? 'Semua Aura' : aura;
      const active = currentAuraFilter === aura;
      return `<button type="button" data-aura="${escapeHtml(aura)}" class="filter-chip${active ? ' is-active' : ''}" aria-pressed="${active}">${escapeHtml(label)}</button>`;
    })
    .join('');

  const auraChips = Array.from(auraContainer.querySelectorAll('[data-aura]'));
  auraChips.forEach((btn) => {
    btn.addEventListener('click', () => {
      const prevBtn = auraChips.find((el) => el.classList.contains('is-active'));
      currentAuraFilter = btn.getAttribute('data-aura') || 'All';
      switchFilterChip(auraChips, prevBtn, btn);
      renderActiveGrid();
    });
  });
}

const TRAIN_CHIP_CLASSES = [
  'is-train-in-left',
  'is-train-in-right',
  'is-train-out-left',
  'is-train-out-right',
];

function switchFilterChip(groupButtons, prevBtn, nextBtn) {
  if (!nextBtn || prevBtn === nextBtn) return;
  const list = Array.from(groupButtons);
  const prevIdx = prevBtn ? list.indexOf(prevBtn) : -1;
  const nextIdx = list.indexOf(nextBtn);
  const goingRight = prevIdx === -1 || nextIdx >= prevIdx;

  list.forEach((el) => el.classList.remove(...TRAIN_CHIP_CLASSES));

  if (prevBtn) {
    prevBtn.classList.remove('is-active');
    prevBtn.setAttribute('aria-pressed', 'false');
    prevBtn.classList.add(goingRight ? 'is-train-out-right' : 'is-train-out-left');
    prevBtn.addEventListener(
      'animationend',
      () => prevBtn.classList.remove('is-train-out-right', 'is-train-out-left'),
      { once: true }
    );
  }

  nextBtn.classList.add('is-active', goingRight ? 'is-train-in-left' : 'is-train-in-right');
  nextBtn.setAttribute('aria-pressed', 'true');
}

function updateSectionHeaderCopy() {
  if (catalogSubtitle) {
    catalogSubtitle.textContent = 'Jelajahi koleksi anime dan manga FlipPlay, lalu klik Favorit untuk menyimpannya ke daftar Anda.';
  }
}

function createFlipPlayCard(item, loggedIn) {
  const safeThumb = safeImageUrl(item.thumbnail_url);
  const titleEsc = escapeHtml(item.title);
  const auraEsc = escapeHtml(item.aura || 'Umum');
  const score = typeof item.rating === 'number' ? item.rating.toFixed(1) : escapeHtml(item.rating ?? '0.0');
  const status = getFavoriteStatus(item);

  const card = document.createElement('article');
  card.className = 'media-card';
  card.setAttribute('data-media-id', String(item.id));
  card.setAttribute('tabindex', '0');
  card.setAttribute('role', 'button');
  card.setAttribute('aria-haspopup', 'dialog');
  card.setAttribute('aria-label', `Lihat detail ${item.title}`);

  let statusText = 'Belum difavoritkan';
  if (status.isMine) {
    statusText = status.count > 1 ? `Di favorit Anda (${status.count} user)` : 'Di favorit Anda';
  } else if (status.count > 0) {
    statusText = `Difavoritkan ${status.count} user`;
  }

  let actionHtml = '';
  if (loggedIn) {
    actionHtml = `<button type="button" data-favorite-id="${escapeHtml(item.id)}" class="mt-2 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-md border px-3 text-xs font-semibold transition-colors active:translate-y-px ${
      status.isMine
        ? 'border-line-strong bg-surface-muted text-ink hover:bg-surface'
        : 'border-accent bg-accent text-white hover:border-accent-hover hover:bg-accent-hover'
    }">${status.isMine ? 'Hapus Favorit' : 'Favorit'}</button>`;
  }

  card.innerHTML = `
    <div class="media-poster">
      ${
        safeThumb
          ? `<img src="${escapeHtml(safeThumb)}" alt="Sampul ${titleEsc}" width="320" height="480" loading="lazy" />`
          : renderPosterFallback(item.title, item.type)
      }
      <span class="rating-chip" aria-label="Rating ${score}">${score}</span>
      <span class="aura-tag">${auraEsc}</span>
    </div>
    <div class="media-body">
      <span class="media-kicker">
        ${escapeHtml(formatTypeLabel(item.type))}<span class="sep" aria-hidden="true"></span><span class="eps">${escapeHtml(formatUnits(item.type, item.units))}</span>
      </span>
      <h3 class="media-title" title="${titleEsc}">${titleEsc}</h3>
      <p class="media-meta-foot">${escapeHtml(statusText)}</p>
      ${actionHtml}
    </div>
  `;

  attachImageFallback(card, item.title, item.type);

  const favBtn = card.querySelector('[data-favorite-id]');
  if (favBtn) {
    favBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      toggleFavoriteMedia(item.id, item.title, favBtn);
    });
  }

  return card;
}

function createKitsuCard(item, loggedIn, creator) {
  const safeThumb = safeImageUrl(item.image);
  const titleEsc = escapeHtml(item.title);
  const match = findFlipPlayByTitle(item.title);
  const matchStatus = match ? getFavoriteStatus(match) : null;

  const card = document.createElement('article');
  card.className = 'media-card';
  card.setAttribute('data-kitsu-id', String(item.id));
  card.setAttribute('tabindex', '0');
  card.setAttribute('role', 'button');
  card.setAttribute('aria-haspopup', 'dialog');
  card.setAttribute('aria-label', `Lihat detail ${item.title} dari Kitsu API`);

  let statusText = 'Belum difavoritkan';
  if (matchStatus && matchStatus.isMine) {
    statusText = matchStatus.count > 1 ? `Di favorit Anda (${matchStatus.count} user)` : 'Di favorit Anda';
  } else if (matchStatus && matchStatus.count > 0) {
    statusText = `Difavoritkan ${matchStatus.count} user`;
  }

  let footHtml = `<p class="media-meta-foot">${escapeHtml(statusText)}</p>`;
  if (match && loggedIn) {
    footHtml += `<button type="button" data-favorite-id="${escapeHtml(match.id)}" class="mt-2 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-md border px-3 text-xs font-semibold transition-colors active:translate-y-px ${
      matchStatus.isMine
        ? 'border-line-strong bg-surface-muted text-ink hover:bg-surface'
        : 'border-accent bg-accent text-white hover:border-accent-hover hover:bg-accent-hover'
    }">${matchStatus.isMine ? 'Hapus Favorit' : 'Favorit'}</button>`;
  } else if (!match && loggedIn) {
    footHtml += `<button type="button" data-kitsu-fav-id="${escapeHtml(item.id)}" class="mt-2 inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-md border border-accent bg-accent px-3 text-xs font-semibold text-white transition-colors hover:border-accent-hover hover:bg-accent-hover active:translate-y-px">Favorit</button>`;
  }

  card.innerHTML = `
    <div class="media-poster">
      ${
        safeThumb
          ? `<img src="${escapeHtml(safeThumb)}" alt="Poster ${titleEsc}" width="320" height="480" loading="lazy" />`
          : renderPosterFallback(item.title, item.mediaType || 'anime')
      }
      <span class="rating-chip" aria-label="Rating ${escapeHtml(item.score)}">${escapeHtml(item.score)}</span>
      <span class="aura-tag">${escapeHtml(item.aura)}</span>
    </div>
    <div class="media-body">
      <span class="media-kicker">
        ${escapeHtml(item.type)}<span class="sep" aria-hidden="true"></span><span class="eps">${escapeHtml(item.episodes)} ${item.mediaType === 'manga' ? 'CH' : 'EPS'}</span>
      </span>
      <h3 class="media-title" title="${titleEsc}">${titleEsc}</h3>
      ${footHtml}
    </div>
  `;

  attachImageFallback(card, item.title, item.mediaType || 'anime');

  const favBtn = card.querySelector('[data-favorite-id]');
  if (favBtn && match) {
    favBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      toggleFavoriteMedia(match.id, match.title, favBtn);
    });
  }

  const kitsuFavBtn = card.querySelector('[data-kitsu-fav-id]');
  if (kitsuFavBtn) {
    kitsuFavBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      favoriteKitsuMedia(item, kitsuFavBtn);
    });
  }

  return card;
}

function renderFlipPlayGrid() {
  const query = currentSearchQuery.toLowerCase();
  const filteredFlipPlay = mediaData.filter((item) => {
    const normalizedTitle = (item.title || '').trim().toLowerCase();
    if (currentTypeFilter !== 'favorites' && pinnedKitsuTitles.has(normalizedTitle)) {
      return false;
    }
    const matchesType =
      currentTypeFilter === 'All' ||
      (currentTypeFilter === 'favorites' ? favoriteIds.has(Number(item.id)) : item.type === currentTypeFilter);
    const matchesAura = currentAuraFilter === 'All' || (item.aura || '').trim() === currentAuraFilter;
    return matchesType && matchesAura;
  });

  const filteredKitsu =
    currentTypeFilter === 'favorites'
      ? []
      : kitsuData.filter((item) => {
          const normalizedTitle = (item.title || '').trim().toLowerCase();
          if (findFlipPlayByTitle(item.title) && !pinnedKitsuTitles.has(normalizedTitle)) return false;
          const matchesFormat = currentTypeFilter === 'All' || (item.mediaType || 'anime') === currentTypeFilter;
          const matchesSearch = !query || item.title.toLowerCase().includes(query);
          const matchesAura = currentAuraFilter === 'All' || (item.aura || '').trim() === currentAuraFilter;
          return matchesFormat && matchesSearch && matchesAura;
        });

  const totalShown = filteredFlipPlay.length + filteredKitsu.length;
  mediaGrid.innerHTML = '';

  if (resultCount) {
    resultCount.textContent = `Menampilkan ${totalShown} judul`;
  }

  if (totalShown === 0) {
    emptyState.classList.remove('hidden');
    if (currentTypeFilter === 'favorites') {
      emptyTitle.textContent = 'Belum ada media favorit';
      emptyDesc.textContent = 'Klik tombol Favorit pada salah satu media FlipPlay untuk memasukkannya ke daftar ini.';
    } else if (mediaData.length === 0 && !currentSearchQuery) {
      emptyTitle.textContent = 'Belum ada media di database';
      emptyDesc.textContent = isCreator()
        ? 'Tambahkan judul lewat Creator Studio atau klik tab Kitsu API untuk impor cepat.'
        : 'Data media akan muncul di sini setelah creator menambahkannya.';
    } else {
      emptyTitle.textContent = 'Tidak ada media yang cocok';
      emptyDesc.textContent = 'Ubah kata kunci pencarian atau reset filter yang sedang aktif.';
    }
    return;
  }

  emptyState.classList.add('hidden');
  const loggedIn = isLoggedIn();
  const creator = isCreator();

  filteredFlipPlay.forEach((item) => mediaGrid.appendChild(createFlipPlayCard(item, loggedIn)));
  filteredKitsu.forEach((item) => mediaGrid.appendChild(createKitsuCard(item, loggedIn, creator)));
}

function renderKitsuGrid() {
  const query = currentSearchQuery.toLowerCase();
  const filtered = kitsuData.filter((item) => {
    const matchesSearch = !query || item.title.toLowerCase().includes(query);
    const matchesAura = currentAuraFilter === 'All' || (item.aura || '').trim() === currentAuraFilter;
    return matchesSearch && matchesAura;
  });

  mediaGrid.innerHTML = '';
  if (resultCount) {
    resultCount.textContent = `Menampilkan ${filtered.length} dari ${kitsuData.length} judul Kitsu`;
  }

  if (filtered.length === 0) {
    emptyState.classList.remove('hidden');
    emptyTitle.textContent = 'Tidak ada judul Kitsu yang cocok';
    emptyDesc.textContent = 'Ubah kata kunci pencarian atau reset filter yang sedang aktif.';
    return;
  }

  emptyState.classList.add('hidden');
  const loggedIn = isLoggedIn();
  const creator = isCreator();

  filtered.forEach((item) => mediaGrid.appendChild(createKitsuCard(item, loggedIn, creator)));
}

function renderActiveGrid() {
  updateSectionHeaderCopy();
  if (currentTypeFilter === 'kitsu') {
    renderKitsuGrid();
  } else {
    renderFlipPlayGrid();
  }
}

async function fetchMediaData(searchQuery = currentSearchQuery, silent = false) {
  if (!navigator.onLine) {
    if (!silent) {
      mediaData = [];
      kitsuData = [];
      kitsuLoaded = false;
      startOfflineLoadingWithTimeout();
    }
    return;
  }

  if (!silent) {
    clearOfflineTimeout();
    loadingState.classList.remove('hidden');
    if (loadingText) loadingText.lastChild.textContent = ' Sedang memuat media...';
    errorState.classList.add('hidden');
    emptyState.classList.add('hidden');
    mediaGrid.innerHTML = '';
    if (refreshBtn) refreshBtn.disabled = true;
    if (resultCount) resultCount.textContent = 'Memuat jumlah media...';
  }

  try {
    const query = searchQuery ? `?search=${encodeURIComponent(searchQuery)}` : '';
    const result = await apiFetch(`/media${query}`, { skipAuthRedirect: true });
    mediaData = Array.isArray(result && result.data) ? result.data : [];

    updateFormatCounts();
    if (!silent) {
      buildAuraButtons();
      renderActiveGrid();
    }
  } catch (error) {
    if (!silent) {
      if (!navigator.onLine) {
        mediaData = [];
        kitsuData = [];
        kitsuLoaded = false;
        startOfflineLoadingWithTimeout();
      } else {
        mediaData = [];
        if (resultCount) resultCount.textContent = 'Gagal memuat data';
        errorState.classList.remove('hidden');
        errorMessage.textContent = error.message || 'Gagal mengambil data media.';
      }
    }
  } finally {
    if (!silent && offlineTimeoutId === null) {
      loadingState.classList.add('hidden');
      if (refreshBtn) refreshBtn.disabled = false;
    }
  }
}

async function fetchKitsuData(silent = false) {
  if (!navigator.onLine) {
    kitsuData = [];
    kitsuLoaded = false;
    if (!silent) startOfflineLoadingWithTimeout();
    return;
  }

  if (!silent) {
    clearOfflineTimeout();
    loadingState.classList.remove('hidden');
    if (loadingText) {
      loadingText.lastChild.textContent = ' Sedang memuat media...';
    }
    errorState.classList.add('hidden');
    emptyState.classList.add('hidden');
    mediaGrid.innerHTML = '';
    if (refreshBtn) refreshBtn.disabled = true;
    if (resultCount) resultCount.textContent = 'Sedang memuat...';
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), KITSU_TIMEOUT_MS);

  try {
    // Gunakan fetch langsung agar token JWT tidak dikirim ke domain eksternal Kitsu.
    const endpoints = [
      { url: 'https://kitsu.io/api/edge/anime?page[limit]=20&page[offset]=0&sort=-userCount', mediaType: 'anime' },
      { url: 'https://kitsu.io/api/edge/anime?page[limit]=20&page[offset]=20&sort=-userCount', mediaType: 'anime' },
      { url: 'https://kitsu.io/api/edge/manga?page[limit]=20&page[offset]=0&sort=-userCount', mediaType: 'manga' },
    ];

    const responses = await Promise.all(
      endpoints.map((ep) => fetch(ep.url, { signal: controller.signal }))
    );
    const failed = responses.find((res) => !res.ok);
    if (failed) {
      throw new Error(`Gagal mengambil data media (Status: ${failed.status}).`);
    }

    const payloads = await Promise.all(responses.map((res) => res.json()));
    const combined = [];
    const seenIds = new Set();

    payloads.forEach((json, epIndex) => {
      const mediaType = endpoints[epIndex].mediaType;
      const list = Array.isArray(json && json.data) ? json.data : [];

      list.forEach((entry) => {
        const uniqueId = `${mediaType}-${entry.id}`;
        if (seenIds.has(uniqueId)) return;
        seenIds.add(uniqueId);

        const attr = entry.attributes || {};
        const idx = combined.length;
        let aura = 'Binge Mode';
        if (idx % 3 === 0) aura = 'High Energy';
        else if (idx % 3 === 1) aura = 'Melancholy';

        const count = mediaType === 'manga' ? attr.chapterCount : attr.episodeCount;
        combined.push({
          id: uniqueId,
          mediaType,
          title: attr.canonicalTitle || (attr.titles && attr.titles.en_jp) || 'Judul Tidak Tersedia',
          image: attr.posterImage ? attr.posterImage.medium : '',
          score: attr.averageRating ? (Number(attr.averageRating) / 10).toFixed(1) : 'N/A',
          episodes: count || '?',
          type: mediaType === 'manga' ? 'MANGA' : (attr.subtype ? attr.subtype.toUpperCase() : 'ANIME'),
          ratingGuide: attr.ageRatingGuide || 'General',
          synopsis: attr.synopsis || '',
          aura,
        });
      });
    });

    kitsuData = combined;
    kitsuLoaded = true;
    if (navigator.onLine) {
      updateFormatCounts();
      buildAuraButtons();
      renderActiveGrid();
    }
  } catch (error) {
    const isTimeout = error && error.name === 'AbortError';
    kitsuData = [];
    kitsuLoaded = false;
    if (!silent) {
      if (!navigator.onLine) {
        startOfflineLoadingWithTimeout();
      } else {
        if (resultCount) resultCount.textContent = isTimeout ? 'Koneksi timeout' : 'Gagal memuat data';
        errorState.classList.remove('hidden');
        errorMessage.textContent = isTimeout
          ? 'Waktu permintaan habis (timeout). Periksa koneksi internet Anda lalu coba lagi.'
          : error.message || 'Gagal mengambil data media.';
      }
    }
  } finally {
    clearTimeout(timeoutId);
    if (!silent && offlineTimeoutId === null) {
      loadingState.classList.add('hidden');
      if (refreshBtn) refreshBtn.disabled = false;
    }
  }
}

function openMediaDetail(id) {
  if (!detailDialog) return;
  const item = mediaData.find((entry) => String(entry.id) === String(id));
  if (!item) return;

  detailDialog.dataset.activeId = String(item.id);
  delete detailDialog.dataset.activeKitsuId;

  const safeThumb = safeImageUrl(item.thumbnail_url);
  detailKicker.textContent = `Detail ${item.type === 'manga' ? 'Manga' : 'Anime'}`;
  detailTitle.textContent = item.title;

  detailVisual.innerHTML = safeThumb
    ? `<img src="${escapeHtml(safeThumb)}" alt="Sampul ${escapeHtml(item.title)}" width="280" height="420" class="h-full w-full object-cover" />`
    : renderPosterFallback(item.title, item.type);
  attachImageFallback(detailVisual, item.title, item.type);

  const status = getFavoriteStatus(item);
  let favLabel = `${status.count} user`;
  if (status.isMine) {
    favLabel = status.count > 1 ? `Anda favoritkan (${status.count} user)` : 'Anda favoritkan';
  }

  const rows = [
    ['Format', formatTypeLabel(item.type)],
    ['Rating', `${typeof item.rating === 'number' ? item.rating.toFixed(1) : item.rating} / 10`],
    [item.type === 'manga' ? 'Chapter' : 'Episode', formatUnits(item.type, item.units)],
    ['Aura', item.aura || '-'],
    ['Difavoritkan', favLabel],
    ['Status File', safeThumb ? 'Tersedia' : 'Belum diunggah'],
  ];

  detailMeta.innerHTML = rows
    .map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd title="${escapeHtml(value)}">${escapeHtml(value)}</dd></div>`)
    .join('');

  if (item.description && item.description.trim()) {
    detailSynopsis.textContent = item.description.trim();
    detailSynopsis.classList.remove('hidden');
  } else {
    detailSynopsis.textContent = '';
    detailSynopsis.classList.add('hidden');
  }
  detailLinks.innerHTML = '';

  if (isLoggedIn()) {
    const favBtn = document.createElement('button');
    favBtn.type = 'button';
    favBtn.className = `inline-flex min-h-11 items-center justify-center gap-2 rounded-md border px-4 text-sm font-semibold transition-colors active:translate-y-px ${
      status.isMine
        ? 'border-line-strong bg-surface-muted text-ink hover:bg-surface'
        : 'border-accent bg-accent text-white hover:border-accent-hover hover:bg-accent-hover'
    }`;
    favBtn.textContent = status.isMine ? 'Hapus Favorit' : 'Favorit';
    favBtn.addEventListener('click', () => toggleFavoriteMedia(item.id, item.title, favBtn));
    detailLinks.appendChild(favBtn);
  } else {
    const loginLink = document.createElement('a');
    loginLink.href = 'login.html?reason=auth';
    loginLink.className = 'inline-flex min-h-11 items-center justify-center rounded-md border border-accent bg-accent px-4 text-sm font-semibold text-white hover:border-accent-hover hover:bg-accent-hover active:translate-y-px';
    loginLink.textContent = 'Masuk untuk Favorit';
    detailLinks.appendChild(loginLink);
  }

  if (safeThumb) {
    const fileLink = document.createElement('a');
    fileLink.href = safeThumb;
    fileLink.target = '_blank';
    fileLink.rel = 'noopener noreferrer';
    fileLink.className = 'inline-flex min-h-11 items-center justify-center rounded-md border border-line-strong bg-surface px-4 text-sm font-semibold text-ink hover:bg-surface-muted active:translate-y-px';
    fileLink.textContent = 'Buka URL Thumbnail';
    detailLinks.appendChild(fileLink);
  }

  if (isCreator()) {
    const editLink = document.createElement('a');
    editLink.href = `studio.html?edit=${encodeURIComponent(item.id)}`;
    editLink.className = 'inline-flex min-h-11 items-center justify-center rounded-md border border-line-strong bg-surface px-4 text-sm font-semibold text-ink hover:bg-surface-muted active:translate-y-px';
    editLink.textContent = 'Edit di Studio';
    detailLinks.appendChild(editLink);
  }

  if (!detailDialog.open) {
    detailDialog.showModal();
  }
}

function openKitsuDetail(id) {
  if (!detailDialog) return;
  const item = kitsuData.find((entry) => String(entry.id) === String(id));
  if (!item) return;

  delete detailDialog.dataset.activeId;
  detailDialog.dataset.activeKitsuId = String(item.id);

  const safeThumb = safeImageUrl(item.image);
  const isManga = item.mediaType === 'manga';
  detailKicker.textContent = `Detail ${isManga ? 'Manga' : 'Anime'}`;
  detailTitle.textContent = item.title;

  detailVisual.innerHTML = safeThumb
    ? `<img src="${escapeHtml(safeThumb)}" alt="Poster ${escapeHtml(item.title)}" width="280" height="420" class="h-full w-full object-cover" />`
    : renderPosterFallback(item.title, item.mediaType || 'anime');
  attachImageFallback(detailVisual, item.title, item.mediaType || 'anime');

  const rows = [
    ['Format', item.type],
    ['Rating', item.score],
    [isManga ? 'Chapter' : 'Episode', `${item.episodes} ${isManga ? 'CH' : 'EPS'}`],
    ['Rating Usia', item.ratingGuide],
    ['Aura', item.aura],
  ];

  detailMeta.innerHTML = rows
    .map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd title="${escapeHtml(value)}">${escapeHtml(value)}</dd></div>`)
    .join('');

  if (item.synopsis) {
    detailSynopsis.textContent = item.synopsis;
    detailSynopsis.classList.remove('hidden');
  } else {
    detailSynopsis.textContent = '';
    detailSynopsis.classList.add('hidden');
  }

  detailLinks.innerHTML = '';
  const match = findFlipPlayByTitle(item.title);
  if (match && isLoggedIn()) {
    const matchStatus = getFavoriteStatus(match);
    const favBtn = document.createElement('button');
    favBtn.type = 'button';
    favBtn.className = `inline-flex min-h-11 items-center justify-center gap-2 rounded-md border px-4 text-sm font-semibold transition-colors active:translate-y-px ${
      matchStatus.isMine
        ? 'border-line-strong bg-surface-muted text-ink hover:bg-surface'
        : 'border-accent bg-accent text-white hover:border-accent-hover hover:bg-accent-hover'
    }`;
    favBtn.textContent = matchStatus.isMine ? 'Hapus Favorit' : 'Favorit';
    favBtn.addEventListener('click', () => toggleFavoriteMedia(match.id, match.title, favBtn));
    detailLinks.appendChild(favBtn);
  } else if (!match && isLoggedIn()) {
    const favBtn = document.createElement('button');
    favBtn.type = 'button';
    favBtn.className = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-accent bg-accent px-4 text-sm font-semibold text-white transition-colors hover:border-accent-hover hover:bg-accent-hover active:translate-y-px';
    favBtn.textContent = 'Favorit';
    favBtn.addEventListener('click', () => favoriteKitsuMedia(item, favBtn));
    detailLinks.appendChild(favBtn);
  } else if (!match) {
    const loginLink = document.createElement('a');
    loginLink.href = 'login.html?reason=auth';
    loginLink.className = 'inline-flex min-h-11 items-center justify-center rounded-md border border-accent bg-accent px-4 text-sm font-semibold text-white hover:border-accent-hover hover:bg-accent-hover active:translate-y-px';
    loginLink.textContent = 'Masuk untuk Favorit';
    detailLinks.appendChild(loginLink);
  }

  if (!detailDialog.open) {
    detailDialog.showModal();
  }
}

async function setTypeFilter(typeValue, scrollToGrid = false) {
  const switchingSource = (currentTypeFilter === 'kitsu') !== (typeValue === 'kitsu');
  currentTypeFilter = typeValue;
  currentAuraFilter = 'All';
  setBanner(catalogActionBanner, '', '');

  if (switchingSource && currentSearchQuery !== '') {
    currentSearchQuery = '';
    if (searchInput) searchInput.value = '';
  }

  const prevTypeBtn = Array.from(typeButtons).find((el) => el.classList.contains('is-active'));
  const nextTypeBtn = Array.from(typeButtons).find((el) => el.getAttribute('data-type') === typeValue);
  switchFilterChip(typeButtons, prevTypeBtn, nextTypeBtn);

  if (scrollToGrid) {
    const target = document.getElementById('koleksi');
    if (target) target.scrollIntoView({ behavior: 'smooth' });
  }

  if (typeValue === 'kitsu') {
    updateSectionHeaderCopy();
    if (!kitsuLoaded) {
      await fetchKitsuData();
    } else {
      errorState.classList.add('hidden');
      buildAuraButtons();
      renderActiveGrid();
    }
  } else {
    errorState.classList.add('hidden');
    if (switchingSource) {
      await fetchMediaData('');
    } else {
      buildAuraButtons();
      renderActiveGrid();
    }
  }
}

if (searchInput) {
  searchInput.addEventListener('input', (event) => {
    const nextQuery = event.target.value.trim();
    clearTimeout(searchDebounceTimer);
    searchDebounceTimer = setTimeout(() => {
      if (nextQuery !== currentSearchQuery) {
        currentSearchQuery = nextQuery;
        if (currentTypeFilter === 'kitsu') {
          renderActiveGrid();
        } else {
          fetchMediaData(currentSearchQuery);
        }
      }
    }, 300);
  });
}

typeButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    setTypeFilter(btn.getAttribute('data-type') || 'All');
  });
});

document.querySelectorAll('[data-quick-type]').forEach((btn) => {
  btn.addEventListener('click', () => {
    setTypeFilter(btn.getAttribute('data-quick-type') || 'All', true);
  });
});

if (resetFilterBtn) {
  resetFilterBtn.addEventListener('click', () => {
    const needRefetch = currentTypeFilter !== 'kitsu' && currentSearchQuery !== '';
    currentSearchQuery = '';
    currentAuraFilter = 'All';
    if (searchInput) searchInput.value = '';
    setTypeFilter('All');
    if (needRefetch) {
      fetchMediaData('');
    }
  });
}

if (retryBtn) {
  retryBtn.addEventListener('click', async () => {
    await fetchMediaData(currentSearchQuery);
    await fetchKitsuData(true);
  });
}

if (refreshBtn) {
  refreshBtn.addEventListener('click', async () => {
    await fetchUserCollection();
    await fetchMediaData(currentSearchQuery);
    await fetchKitsuData(true);
  });
}

if (detailDialog) {
  if (detailClose) detailClose.addEventListener('click', () => detailDialog.close());
  detailDialog.addEventListener('click', (event) => {
    if (event.target === detailDialog) detailDialog.close();
  });

  if (mediaGrid) {
    mediaGrid.addEventListener('click', (event) => {
      if (event.target.closest('button')) return;
      const card = event.target.closest('.media-card');
      if (!card) return;
      if (card.hasAttribute('data-kitsu-id')) {
        openKitsuDetail(card.getAttribute('data-kitsu-id'));
      } else if (card.hasAttribute('data-media-id')) {
        openMediaDetail(card.getAttribute('data-media-id'));
      }
    });

    mediaGrid.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      if (event.target.tagName === 'BUTTON') return;
      const card = event.target.closest('.media-card');
      if (!card) return;
      event.preventDefault();
      if (card.hasAttribute('data-kitsu-id')) {
        openKitsuDetail(card.getAttribute('data-kitsu-id'));
      } else if (card.hasAttribute('data-media-id')) {
        openMediaDetail(card.getAttribute('data-media-id'));
      }
    });
  }
}

window.addEventListener('offline', () => {
  mediaData = [];
  kitsuData = [];
  kitsuLoaded = false;
  startOfflineLoadingWithTimeout();
});

window.addEventListener('online', async () => {
  clearOfflineTimeout();
  await fetchUserCollection();
  await fetchMediaData(currentSearchQuery);
  await fetchKitsuData(true);
});

document.addEventListener('DOMContentLoaded', async () => {
  initStaticHeroImages();
  syncRoleAwareHomeUI();
  if (!navigator.onLine) {
    startOfflineLoadingWithTimeout();
    return;
  }
  await fetchUserCollection();
  await fetchMediaData('');
  await fetchKitsuData(true);
});
