// Route guard awal sebelum konten studio dibuka.
if (!localStorage.getItem('token')) {
  window.location.replace('login.html?reason=auth');
} else if (localStorage.getItem('userRole') !== 'creator') {
  window.location.replace('login.html?reason=forbidden');
}

let studioMedia = [];
let studioSearchQuery = '';
let studioSearchTimer = null;
let pendingDeleteItem = null;
let objectPreviewUrl = null;

document.addEventListener('DOMContentLoaded', () => {
  const studioGuard = document.getElementById('studio-guard');
  const studioContent = document.getElementById('studio-content');
  const studioBanner = document.getElementById('studioBanner');

  const mediaForm = document.getElementById('mediaForm');
  const formHeading = document.getElementById('formHeading');
  const editingIdInput = document.getElementById('editingId');
  const cancelEditBtn = document.getElementById('cancelEditBtn');
  const submitMediaBtn = document.getElementById('submitMediaBtn');
  const typeSelect = document.getElementById('type');
  const unitsLabel = document.getElementById('unitsLabel');

  const thumbnailInput = document.getElementById('thumbnail');
  const thumbPreviewWrap = document.getElementById('thumbPreviewWrap');
  const thumbPreviewImg = document.getElementById('thumbPreviewImg');
  const thumbPreviewLabel = document.getElementById('thumbPreviewLabel');
  const clearThumbBtn = document.getElementById('clearThumbBtn');

  const studioSearch = document.getElementById('studioSearch');
  const studioRefreshBtn = document.getElementById('studioRefreshBtn');
  const studioRetryBtn = document.getElementById('studioRetryBtn');
  const studioLoading = document.getElementById('studioLoading');
  const studioError = document.getElementById('studioError');
  const studioErrorMsg = document.getElementById('studioErrorMsg');
  const studioEmpty = document.getElementById('studioEmpty');
  const studioList = document.getElementById('studioList');
  const studioCount = document.getElementById('studioCount');

  const deleteDialog = document.getElementById('deleteDialog');
  const deleteTargetName = document.getElementById('deleteTargetName');
  const cancelDeleteBtn = document.getElementById('cancelDeleteBtn');
  const confirmDeleteBtn = document.getElementById('confirmDeleteBtn');

  function revokePreviewUrl() {
    if (objectPreviewUrl) {
      URL.revokeObjectURL(objectPreviewUrl);
      objectPreviewUrl = null;
    }
  }

  function showPreview(src, label, showClear = true) {
    if (!src) {
      thumbPreviewWrap.classList.add('hidden');
      thumbPreviewImg.src = '';
      thumbPreviewLabel.textContent = '';
      return;
    }
    thumbPreviewImg.src = src;
    thumbPreviewLabel.textContent = label;
    clearThumbBtn.classList.toggle('hidden', !showClear);
    thumbPreviewWrap.classList.remove('hidden');
  }

  function syncUnitsLabel() {
    unitsLabel.textContent = typeSelect.value === 'manga' ? 'Jumlah Chapter' : 'Jumlah Episode';
  }

  function resetFormToCreate() {
    editingIdInput.value = '';
    mediaForm.reset();
    clearFieldErrors(mediaForm);
    revokePreviewUrl();
    showPreview('', '');
    formHeading.textContent = 'Tambah Media Baru';
    submitMediaBtn.textContent = 'Simpan Media';
    cancelEditBtn.classList.add('hidden');
    syncUnitsLabel();
  }

  function populateFormForEdit(item) {
    clearFieldErrors(mediaForm);
    revokePreviewUrl();

    editingIdInput.value = String(item.id);
    mediaForm.title.value = item.title || '';
    mediaForm.type.value = item.type === 'manga' ? 'manga' : 'anime';
    mediaForm.rating.value = item.rating ?? '';
    mediaForm.units.value = item.units ?? '';
    mediaForm.aura.value = item.aura || '';
    mediaForm.description.value = item.description || '';
    thumbnailInput.value = '';
    syncUnitsLabel();

    const safeThumb = safeImageUrl(item.thumbnail_url);
    if (safeThumb) {
      showPreview(safeThumb, 'Thumbnail saat ini (opsional diganti)', false);
    } else {
      showPreview('', '');
    }

    formHeading.textContent = `Edit Media #${item.id}`;
    submitMediaBtn.textContent = 'Simpan Perubahan';
    cancelEditBtn.classList.remove('hidden');
    mediaForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
    mediaForm.title.focus();
  }

  function renderStudioFallback(title, type) {
    const initial = escapeHtml((title || 'F').trim().charAt(0).toUpperCase());
    return `<div class="poster-fallback poster-fallback--sm"><span class="poster-fallback__initial">${initial}</span></div>`;
  }

  function renderStudioList() {
    studioList.innerHTML = '';
    studioCount.textContent = `${studioMedia.length} judul`;

    if (studioMedia.length === 0) {
      studioEmpty.classList.remove('hidden');
      return;
    }

    studioEmpty.classList.add('hidden');

    studioMedia.forEach((item) => {
      const safeThumb = safeImageUrl(item.thumbnail_url);
      const titleEsc = escapeHtml(item.title);
      const ratingText = typeof item.rating === 'number' ? item.rating.toFixed(1) : escapeHtml(item.rating);

      const row = document.createElement('article');
      row.className = 'flex flex-col gap-4 rounded-lg border border-line bg-surface p-4 sm:flex-row sm:items-center';

      row.innerHTML = `
        <div class="flex min-w-0 flex-1 items-center gap-3.5">
          <div class="h-20 w-14 shrink-0 overflow-hidden rounded border border-line bg-surface-muted">
            ${
              safeThumb
                ? `<img src="${escapeHtml(safeThumb)}" alt="Thumbnail ${titleEsc}" width="56" height="80" class="h-full w-full object-cover" />`
                : renderStudioFallback(item.title, item.type)
            }
          </div>
          <div class="min-w-0 flex-1">
            <h3 class="truncate text-base font-semibold text-ink" title="${titleEsc}">${titleEsc}</h3>
            <p class="mt-0.5 text-xs font-medium text-muted">
              ${escapeHtml(formatTypeLabel(item.type))} | Rating ${ratingText} | ${escapeHtml(formatUnits(item.type, item.units))} | Aura: ${escapeHtml(item.aura || '-')}
            </p>
            ${
              item.description
                ? `<p class="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-soft">${escapeHtml(item.description)}</p>`
                : ''
            }
            <div class="mt-1.5 text-xs">
              ${
                safeThumb
                  ? `<a href="${escapeHtml(safeThumb)}" target="_blank" rel="noopener noreferrer" class="font-semibold text-accent underline underline-offset-2 hover:text-accent-hover">Lihat URL File Thumbnail</a>`
                  : `<span class="text-muted">Belum ada thumbnail</span>`
              }
            </div>
          </div>
        </div>
        <div class="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            data-edit-id="${escapeHtml(item.id)}"
            class="inline-flex min-h-11 items-center justify-center rounded-md border border-line-strong bg-surface px-4 text-sm font-semibold text-ink hover:bg-surface-muted active:translate-y-px"
          >
            Edit
          </button>
          <button
            type="button"
            data-delete-id="${escapeHtml(item.id)}"
            class="inline-flex min-h-11 items-center justify-center rounded-md border border-danger bg-surface px-4 text-sm font-semibold text-danger hover:bg-danger hover:text-white active:translate-y-px"
          >
            Hapus
          </button>
        </div>
      `;

      const img = row.querySelector('img');
      if (img) {
        bindOfflineAwareImage(img, {
          fallbackHtml: renderStudioFallback(item.title, item.type),
          compact: true,
        });
      }

      const editBtn = row.querySelector('[data-edit-id]');
      editBtn.addEventListener('click', () => populateFormForEdit(item));

      const deleteBtn = row.querySelector('[data-delete-id]');
      deleteBtn.addEventListener('click', () => {
        pendingDeleteItem = item;
        deleteTargetName.textContent = item.title;
        deleteDialog.showModal();
      });

      studioList.appendChild(row);
    });
  }

  async function loadStudioMedia() {
    studioLoading.classList.remove('hidden');
    studioError.classList.add('hidden');
    studioEmpty.classList.add('hidden');
    studioList.innerHTML = '';
    studioRefreshBtn.disabled = true;

    try {
      const query = studioSearchQuery ? `?search=${encodeURIComponent(studioSearchQuery)}` : '';
      const result = await apiFetch(`/media${query}`);
      studioMedia = Array.isArray(result && result.data) ? result.data : [];
      renderStudioList();
    } catch (error) {
      if (error.status === 401) return;
      studioError.classList.remove('hidden');
      studioErrorMsg.textContent = error.message || 'Gagal mengambil daftar media.';
      studioCount.textContent = 'Gagal memuat';
    } finally {
      studioLoading.classList.add('hidden');
      studioRefreshBtn.disabled = false;
    }
  }

  async function verifyCreatorSession() {
    try {
      const result = await apiFetch('/auth/me');
      const user = result && result.user ? result.user : null;

      if (!user || user.role !== 'creator') {
        window.location.replace('login.html?reason=forbidden');
        return false;
      }

      localStorage.setItem('userRole', user.role);
      localStorage.setItem('user', JSON.stringify(user));
      syncNavigation();

      studioGuard.classList.add('hidden');
      studioContent.classList.remove('hidden');
      return true;
    } catch (error) {
      if (error.status === 401) return false;
      if (error.status === 403) {
        window.location.replace('login.html?reason=forbidden');
        return false;
      }
      studioGuard.innerHTML = `
        <div class="mx-auto max-w-md rounded-lg border border-danger/50 bg-danger-bg p-6 text-center" role="alert">
          <p class="text-base font-semibold text-danger">Gagal Memverifikasi Sesi</p>
          <p class="mt-1.5 text-sm text-danger">${escapeHtml(error.message || 'Server API tidak dapat dijangkau.')}</p>
          <a href="login.html" class="mt-4 inline-flex min-h-11 items-center justify-center rounded-md border border-danger bg-surface px-5 text-sm font-semibold text-danger hover:bg-danger hover:text-white">Kembali ke Login</a>
        </div>
      `;
      return false;
    }
  }

  typeSelect.addEventListener('change', syncUnitsLabel);
  cancelEditBtn.addEventListener('click', () => {
    resetFormToCreate();
    setBanner(studioBanner, '', '');
  });

  thumbnailInput.addEventListener('change', () => {
    revokePreviewUrl();
    const file = thumbnailInput.files && thumbnailInput.files[0];
    if (!file) {
      const editingId = editingIdInput.value;
      const current = editingId ? studioMedia.find((m) => String(m.id) === editingId) : null;
      const safeThumb = current ? safeImageUrl(current.thumbnail_url) : '';
      showPreview(safeThumb, safeThumb ? 'Thumbnail saat ini (opsional diganti)' : '', false);
      return;
    }
    objectPreviewUrl = URL.createObjectURL(file);
    showPreview(objectPreviewUrl, `${file.name} (${(file.size / 1024).toFixed(0)} KB)`, true);
  });

  clearThumbBtn.addEventListener('click', () => {
    thumbnailInput.value = '';
    revokePreviewUrl();
    const editingId = editingIdInput.value;
    const current = editingId ? studioMedia.find((m) => String(m.id) === editingId) : null;
    const safeThumb = current ? safeImageUrl(current.thumbnail_url) : '';
    showPreview(safeThumb, safeThumb ? 'Thumbnail saat ini (opsional diganti)' : '', false);
  });

  mediaForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearFieldErrors(mediaForm);
    setBanner(studioBanner, '', '');

    const editingId = editingIdInput.value;
    const isEditing = Boolean(editingId);
    const idleLabel = isEditing ? 'Simpan Perubahan' : 'Simpan Media';
    const busyLabel = isEditing ? 'Memperbarui...' : 'Menyimpan...';

    const formData = new FormData(mediaForm);
    // Hapus file kosong agar validasi image Laravel tidak menolak input tanpa file.
    const file = thumbnailInput.files && thumbnailInput.files[0];
    if (!file) {
      formData.delete('thumbnail');
    }

    if (isEditing) {
      // Method spoofing karena PHP tidak mem-parsing multipart/form-data pada request PATCH.
      formData.append('_method', 'PATCH');
    }

    setSubmitLoading(submitMediaBtn, true, busyLabel, idleLabel);

    try {
      const endpoint = isEditing ? `/media/${encodeURIComponent(editingId)}` : '/media';
      const result = await apiFetch(endpoint, { method: 'POST', body: formData });
      const savedTitle = result && result.data && result.data.title ? result.data.title : 'Media';

      resetFormToCreate();
      setBanner(
        studioBanner,
        'success',
        isEditing
          ? `"${savedTitle}" berhasil diperbarui.`
          : `"${savedTitle}" berhasil ditambahkan ke katalog FlipPlay.`
      );
      await loadStudioMedia();
    } catch (error) {
      if (error.status === 401) return;
      if (error.status === 422 && error.body && error.body.errors) {
        showFieldErrors(mediaForm, error.body.errors);
        setBanner(studioBanner, 'error', 'Data belum valid. Periksa pesan error di bawah setiap field.');
      } else if (error.status === 403) {
        setBanner(studioBanner, 'error', 'Akses ditolak (403). Hanya akun creator yang dapat mengubah katalog.');
      } else {
        setBanner(studioBanner, 'error', error.message || 'Gagal menyimpan data media.');
      }
    } finally {
      setSubmitLoading(submitMediaBtn, false, busyLabel, editingIdInput.value ? 'Simpan Perubahan' : 'Simpan Media');
    }
  });

  studioSearch.addEventListener('input', (event) => {
    const next = event.target.value.trim();
    clearTimeout(studioSearchTimer);
    studioSearchTimer = setTimeout(() => {
      if (next !== studioSearchQuery) {
        studioSearchQuery = next;
        loadStudioMedia();
      }
    }, 300);
  });

  studioRefreshBtn.addEventListener('click', loadStudioMedia);
  studioRetryBtn.addEventListener('click', loadStudioMedia);

  cancelDeleteBtn.addEventListener('click', () => {
    pendingDeleteItem = null;
    deleteDialog.close();
  });

  deleteDialog.addEventListener('click', (event) => {
    if (event.target === deleteDialog) {
      pendingDeleteItem = null;
      deleteDialog.close();
    }
  });

  confirmDeleteBtn.addEventListener('click', async () => {
    if (!pendingDeleteItem) return;
    const target = pendingDeleteItem;
    setSubmitLoading(confirmDeleteBtn, true, 'Menghapus...', 'Ya, Hapus');
    setBanner(studioBanner, '', '');

    try {
      await apiFetch(`/media/${encodeURIComponent(target.id)}`, { method: 'DELETE' });
      deleteDialog.close();
      pendingDeleteItem = null;

      if (editingIdInput.value === String(target.id)) {
        resetFormToCreate();
      }

      setBanner(studioBanner, 'success', `"${target.title}" berhasil dihapus.`);
      await loadStudioMedia();
    } catch (error) {
      if (error.status === 401) return;
      deleteDialog.close();
      pendingDeleteItem = null;

      if (error.status === 403) {
        setBanner(studioBanner, 'error', 'Akses ditolak (403). Anda tidak memiliki izin untuk menghapus media ini.');
      } else if (error.status === 404) {
        setBanner(studioBanner, 'info', 'Media tidak ditemukan di server, mungkin sudah dihapus sebelumnya.');
        await loadStudioMedia();
      } else {
        setBanner(studioBanner, 'error', error.message || 'Gagal menghapus media.');
      }
    } finally {
      setSubmitLoading(confirmDeleteBtn, false, 'Menghapus...', 'Ya, Hapus');
    }
  });

  (async () => {
    const allowed = await verifyCreatorSession();
    if (!allowed) return;

    await loadStudioMedia();

    const params = new URLSearchParams(window.location.search);
    const editId = params.get('edit');
    if (editId) {
      const target = studioMedia.find((item) => String(item.id) === editId);
      if (target) populateFormForEdit(target);
    }
  })();
});
