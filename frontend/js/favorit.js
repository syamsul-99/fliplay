if (!localStorage.getItem('token')) {
  window.location.replace('login.html?reason=auth');
}

let currentUser = null;
let favoriteMedia = [];
let pendingRemoveItem = null;

document.addEventListener('DOMContentLoaded', () => {
  const guardEl = document.getElementById('favorit-guard');
  const contentEl = document.getElementById('favorit-content');
  const bannerEl = document.getElementById('favoritBanner');
  const accountLabel = document.getElementById('favoritAccountLabel');
  const countEl = document.getElementById('favoritCount');
  const loadingEl = document.getElementById('favoritLoading');
  const errorEl = document.getElementById('favoritError');
  const errorMsgEl = document.getElementById('favoritErrorMsg');
  const emptyEl = document.getElementById('favoritEmpty');
  const gridEl = document.getElementById('favoritGrid');
  const refreshBtn = document.getElementById('favoritRefreshBtn');
  const retryBtn = document.getElementById('favoritRetryBtn');

  const removeDialog = document.getElementById('removeFavDialog');
  const removeTargetName = document.getElementById('removeFavTargetName');
  const cancelRemoveBtn = document.getElementById('cancelRemoveFavBtn');
  const confirmRemoveBtn = document.getElementById('confirmRemoveFavBtn');

  function renderFallback(title) {
    const initial = escapeHtml((title || 'F').trim().charAt(0).toUpperCase());
    return `<div class="poster-fallback poster-fallback--sm"><span class="poster-fallback__initial">${initial}</span></div>`;
  }

  function renderList() {
    gridEl.innerHTML = '';
    countEl.textContent = `${favoriteMedia.length} media favorit`;

    if (favoriteMedia.length === 0) {
      emptyEl.classList.remove('hidden');
      return;
    }

    emptyEl.classList.add('hidden');

    favoriteMedia.forEach((item) => {
      const safeThumb = safeImageUrl(item.thumbnail_url);
      const titleEsc = escapeHtml(item.title);
      const ratingText = typeof item.rating === 'number' ? item.rating.toFixed(1) : escapeHtml(item.rating ?? '0.0');
      const descText = (item.description || '').trim();

      const card = document.createElement('article');
      card.className = 'flex flex-col gap-4 rounded-lg border border-line bg-surface p-4 sm:flex-row';

      card.innerHTML = `
        <div class="h-36 w-24 shrink-0 overflow-hidden rounded border border-line bg-surface-muted self-start">
          ${
            safeThumb
              ? `<img src="${escapeHtml(safeThumb)}" alt="Sampul ${titleEsc}" width="96" height="144" class="h-full w-full object-cover" />`
              : renderFallback(item.title)
          }
        </div>
        <div class="flex min-w-0 flex-1 flex-col">
          <span class="media-kicker">
            ${escapeHtml(formatTypeLabel(item.type))}<span class="sep" aria-hidden="true"></span><span class="eps">${escapeHtml(formatUnits(item.type, item.units))}</span>
          </span>
          <h2 class="mt-1 text-lg font-semibold leading-snug text-ink">${titleEsc}</h2>
          <p class="mt-0.5 text-xs font-medium text-muted">Rating ${ratingText} / 10 | Aura: ${escapeHtml(item.aura || '-')}</p>
          ${
            descText
              ? `<p class="mt-2 line-clamp-3 text-sm leading-relaxed text-ink-soft">${escapeHtml(descText)}</p>`
              : `<p class="mt-2 text-xs text-muted">Belum ada deskripsi untuk media ini.</p>`
          }
          <div class="mt-auto flex flex-wrap items-center gap-2 pt-4">
            <button
              type="button"
              data-remove-id="${escapeHtml(item.id)}"
              class="inline-flex min-h-11 items-center justify-center rounded-md border border-line-strong bg-surface-muted px-4 text-sm font-semibold text-ink hover:bg-surface active:translate-y-px"
            >
              Hapus Favorit
            </button>
            ${
              safeThumb
                ? `<a href="${escapeHtml(safeThumb)}" target="_blank" rel="noopener noreferrer" class="inline-flex min-h-11 items-center justify-center rounded-md border border-line-strong bg-surface px-4 text-sm font-semibold text-ink hover:bg-surface-muted active:translate-y-px">Lihat Cover</a>`
                : ''
            }
          </div>
        </div>
      `;

      const img = card.querySelector('img');
      if (img) {
        bindOfflineAwareImage(img, {
          fallbackHtml: renderFallback(item.title),
          compact: true,
        });
      }

      const removeBtn = card.querySelector('[data-remove-id]');
      removeBtn.addEventListener('click', () => {
        pendingRemoveItem = item;
        removeTargetName.textContent = item.title;
        removeDialog.showModal();
      });

      gridEl.appendChild(card);
    });
  }

  async function loadFavoriteMedia() {
    if (!currentUser || !currentUser.id) return;

    loadingEl.classList.remove('hidden');
    errorEl.classList.add('hidden');
    emptyEl.classList.add('hidden');
    gridEl.innerHTML = '';
    refreshBtn.disabled = true;

    try {
      const result = await apiFetch(`/users/${encodeURIComponent(currentUser.id)}/collection`);
      favoriteMedia = result && result.data && Array.isArray(result.data.media) ? result.data.media : [];
      renderList();
    } catch (error) {
      if (error.status === 401) return;
      errorEl.classList.remove('hidden');
      errorMsgEl.textContent = error.message || 'Gagal mengambil daftar favorit.';
      countEl.textContent = 'Gagal memuat';
    } finally {
      loadingEl.classList.add('hidden');
      refreshBtn.disabled = false;
    }
  }

  async function verifySession() {
    try {
      const result = await apiFetch('/auth/me');
      currentUser = result && result.user ? result.user : null;
      if (!currentUser || !currentUser.id) {
        window.location.replace('login.html?reason=expired');
        return false;
      }

      localStorage.setItem('user', JSON.stringify(currentUser));
      localStorage.setItem('userRole', currentUser.role || 'user');
      syncNavigation();

      accountLabel.textContent = `Akun: ${currentUser.name} (${currentUser.role})`;
      guardEl.classList.add('hidden');
      contentEl.classList.remove('hidden');
      return true;
    } catch (error) {
      if (error.status === 401) return false;
      guardEl.innerHTML = `
        <div class="mx-auto max-w-md rounded-lg border border-danger/50 bg-danger-bg p-6 text-center" role="alert">
          <p class="text-base font-semibold text-danger">Gagal Memverifikasi Sesi</p>
          <p class="mt-1.5 text-sm text-danger">${escapeHtml(error.message || 'Server API tidak dapat dijangkau.')}</p>
          <a href="login.html" class="mt-4 inline-flex min-h-11 items-center justify-center rounded-md border border-danger bg-surface px-5 text-sm font-semibold text-danger hover:bg-danger hover:text-white">Kembali ke Login</a>
        </div>
      `;
      return false;
    }
  }

  refreshBtn.addEventListener('click', loadFavoriteMedia);
  retryBtn.addEventListener('click', loadFavoriteMedia);

  cancelRemoveBtn.addEventListener('click', () => {
    pendingRemoveItem = null;
    removeDialog.close();
  });

  removeDialog.addEventListener('click', (event) => {
    if (event.target === removeDialog) {
      pendingRemoveItem = null;
      removeDialog.close();
    }
  });

  confirmRemoveBtn.addEventListener('click', async () => {
    if (!pendingRemoveItem || !currentUser) return;
    const target = pendingRemoveItem;

    setSubmitLoading(confirmRemoveBtn, true, 'Menghapus...', 'Ya, Hapus');
    setBanner(bannerEl, '', '');

    try {
      await apiFetch(`/users/${encodeURIComponent(currentUser.id)}/collection/${encodeURIComponent(target.id)}`, {
        method: 'DELETE',
      });
      removeDialog.close();
      pendingRemoveItem = null;
      setBanner(bannerEl, 'success', `"${target.title}" berhasil dihapus dari daftar favorit Anda.`);
      await loadFavoriteMedia();
    } catch (error) {
      if (error.status === 401) return;
      removeDialog.close();
      pendingRemoveItem = null;
      if (error.status === 404) {
        setBanner(bannerEl, 'info', 'Media sudah tidak ada di daftar favorit Anda.');
        await loadFavoriteMedia();
      } else {
        setBanner(bannerEl, 'error', error.message || 'Gagal menghapus media dari favorit.');
      }
    } finally {
      setSubmitLoading(confirmRemoveBtn, false, 'Menghapus...', 'Ya, Hapus');
    }
  });

  (async () => {
    const ok = await verifySession();
    if (!ok) return;
    await loadFavoriteMedia();
  })();
});
