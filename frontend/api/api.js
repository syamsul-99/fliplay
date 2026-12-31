const API_BASE_URL = (
  window.FLIPPLAY_CONFIG && window.FLIPPLAY_CONFIG.API_BASE_URL
    ? window.FLIPPLAY_CONFIG.API_BASE_URL
    : 'http://127.0.0.1:8000/api'
).replace(/\/+$/, '');

const STORAGE_KEYS = {
  token: 'token',
  role: 'userRole',
  user: 'user',
};

function getToken() {
  return localStorage.getItem(STORAGE_KEYS.token);
}

function getUserRole() {
  return localStorage.getItem(STORAGE_KEYS.role);
}

function getStoredUser() {
  const raw = localStorage.getItem(STORAGE_KEYS.user);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function setSession(token, user) {
  localStorage.setItem(STORAGE_KEYS.token, token);
  localStorage.setItem(STORAGE_KEYS.role, user && user.role ? user.role : 'user');
  if (user) {
    localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
  }
}

function clearSession() {
  localStorage.removeItem(STORAGE_KEYS.token);
  localStorage.removeItem(STORAGE_KEYS.role);
  localStorage.removeItem(STORAGE_KEYS.user);
}

function isLoggedIn() {
  return Boolean(getToken());
}

function isCreator() {
  return isLoggedIn() && getUserRole() === 'creator';
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeImageUrl(url) {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/')
  ) {
    return trimmed;
  }
  return '';
}

function formatUnits(type, units) {
  const count = units ?? 0;
  return type === 'manga' ? `${count} CH` : `${count} EPS`;
}

function formatTypeLabel(type) {
  return type === 'manga' ? 'MANGA' : 'ANIME';
}

function renderMediaLoadingPlaceholder(compact = false) {
  return `
    <div class="poster-fallback${compact ? ' poster-fallback--sm' : ''}" role="status" aria-live="polite">
      <span class="spinner" aria-hidden="true"></span>
      ${compact ? '<span class="sr-only">Sedang memuat...</span>' : '<span class="poster-fallback__label">Sedang memuat...</span>'}
    </div>
  `;
}

function renderMediaTimeoutPlaceholder(compact = false) {
  return `
    <div class="poster-fallback${compact ? ' poster-fallback--sm' : ''}" role="status" aria-live="polite">
      <span class="poster-fallback__label">${compact ? 'Timeout' : 'Koneksi timeout'}</span>
    </div>
  `;
}

function bindOfflineAwareImage(img, { fallbackHtml, compact = false, timeoutMs = 10000 }) {
  if (!img) return;
  const originalSrc = img.getAttribute('src');
  const originalAlt = img.getAttribute('alt') || '';
  const originalClass = img.getAttribute('class') || '';
  const originalWidth = img.getAttribute('width');
  const originalHeight = img.getAttribute('height');

  let handled = false;
  let retryListenerAdded = false;

  const showOfflineSpinnerWithTimeout = () => {
    if (handled || !img.isConnected) return;
    handled = true;

    const wrapper = document.createElement('div');
    wrapper.className = 'h-full w-full';
    wrapper.innerHTML = renderMediaLoadingPlaceholder(compact);
    img.replaceWith(wrapper);

    const timerId = setTimeout(() => {
      if (wrapper.isConnected) {
        wrapper.innerHTML = renderMediaTimeoutPlaceholder(compact);
      }
    }, timeoutMs);

    if (!retryListenerAdded) {
      retryListenerAdded = true;
      window.addEventListener('online', () => {
        clearTimeout(timerId);
        if (!wrapper.isConnected) return;
        const retryImg = document.createElement('img');
        retryImg.src = originalSrc;
        retryImg.alt = originalAlt;
        if (originalClass) retryImg.className = originalClass;
        if (originalWidth) retryImg.width = Number(originalWidth);
        if (originalHeight) retryImg.height = Number(originalHeight);
        retryImg.loading = 'lazy';
        bindOfflineAwareImage(retryImg, { fallbackHtml, compact, timeoutMs });
        wrapper.replaceWith(retryImg);
      }, { once: true });
    }
  };

  if (!navigator.onLine && !img.complete) {
    showOfflineSpinnerWithTimeout();
    return;
  }

  img.addEventListener('error', () => {
    if (!img.parentElement) return;
    if (!navigator.onLine) {
      showOfflineSpinnerWithTimeout();
      return;
    }
    handled = true;
    img.outerHTML = fallbackHtml;
  }, { once: true });
}

function handleExpiredSession() {
  clearSession();
  if (!window.location.pathname.endsWith('login.html')) {
    window.location.href = 'login.html?reason=expired';
  }
}

function createApiError(message, status, body = null) {
  const error = new Error(message);
  error.status = status;
  error.body = body;
  return error;
}

async function apiFetch(endpoint, options = {}) {
  const { skipAuthRedirect = false, ...fetchOptions } = options;
  const token = getToken();

  const headers = {
    Accept: 'application/json',
    ...fetchOptions.headers,
  };

  // Jangan set Content-Type manual saat memakai FormData agar browser menyertakan boundary.
  if (!(fetchOptions.body instanceof FormData) && fetchOptions.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...fetchOptions,
      headers,
    });
  } catch {
    throw createApiError(
      'Tidak dapat terhubung ke server API. Pastikan backend Laravel berjalan dan CORS mengizinkan alamat frontend ini.',
      0
    );
  }

  if (response.status === 401) {
    if (!skipAuthRedirect) {
      handleExpiredSession();
    }
    throw createApiError('Sesi berakhir atau tidak valid. Silakan login kembali.', 401);
  }

  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    let message = errorBody && errorBody.message ? errorBody.message : '';

    if (!message) {
      if (response.status === 403) {
        message = 'Akses ditolak. Fitur ini hanya untuk akun creator.';
      } else if (response.status === 404) {
        message = 'Data yang diminta tidak ditemukan.';
      } else if (response.status === 422) {
        message = 'Periksa kembali data yang Anda masukkan.';
      } else {
        message = `Terjadi kesalahan pada server (Status: ${response.status}).`;
      }
    }

    throw createApiError(message, response.status, errorBody);
  }

  if (response.status === 204) return null;

  return response.json();
}

// Login dan register sengaja memakai fetch langsung karena belum ada JWT untuk dilampirkan.
async function authPost(endpoint, payload) {
  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw createApiError(
      'Tidak dapat terhubung ke server API. Pastikan backend Laravel berjalan dan CORS sudah benar.',
      0
    );
  }

  const result = await response.json().catch(() => null);

  if (!response.ok) {
    const fallback =
      response.status === 401
        ? 'Email atau password salah.'
        : 'Permintaan gagal diproses. Silakan coba lagi.';
    throw createApiError(
      result && result.message ? result.message : fallback,
      response.status,
      result
    );
  }

  return result;
}

async function loginUser(email, password) {
  // Respons login Laravel mengembalikan token & user langsung di root JSON, bukan di dalam { data }.
  const result = await authPost('/auth/login', { email, password });
  if (!result || !result.token || !result.user) {
    throw createApiError('Respons login dari server tidak lengkap.', 500, result);
  }
  setSession(result.token, result.user);
  return result;
}

async function registerUser(payload) {
  return authPost('/auth/register', payload);
}

async function logoutUser(buttonEl) {
  if (buttonEl) {
    buttonEl.disabled = true;
    buttonEl.textContent = 'Keluar...';
  }
  try {
    if (getToken()) {
      await apiFetch('/auth/logout', { method: 'POST', skipAuthRedirect: true });
    }
  } catch {
    // Tetap bersihkan sesi lokal meski token sudah kedaluwarsa di server.
  } finally {
    clearSession();
    window.location.href = 'login.html?reason=loggedout';
  }
}

function clearFieldErrors(form) {
  if (!form) return;
  form.querySelectorAll('[id^="error-"]').forEach((el) => {
    el.textContent = '';
    el.classList.add('hidden');
  });
  form.querySelectorAll('[aria-invalid="true"]').forEach((el) => {
    el.removeAttribute('aria-invalid');
  });
}

function showFieldErrors(form, errors) {
  if (!form || !errors) return;
  let firstInvalid = null;

  Object.entries(errors).forEach(([field, messages]) => {
    const msg = Array.isArray(messages) ? messages[0] : String(messages);
    const errorEl = form.querySelector(`#error-${field}`);
    if (errorEl) {
      errorEl.textContent = msg;
      errorEl.classList.remove('hidden');
    }

    const inputEl = form.querySelector(`[name="${field}"]`);
    if (inputEl) {
      inputEl.setAttribute('aria-invalid', 'true');
      if (!firstInvalid) firstInvalid = inputEl;
    }
  });

  if (firstInvalid) {
    firstInvalid.focus();
  }
}

function setBanner(el, type, text) {
  if (!el) return;
  if (!text) {
    el.textContent = '';
    el.className = 'status-banner hidden';
    return;
  }
  el.textContent = text;
  el.className = `status-banner is-${type}`;
}

function setSubmitLoading(btn, isLoading, loadingText, idleText) {
  if (!btn) return;
  btn.disabled = isLoading;
  btn.textContent = isLoading ? loadingText : idleText;
  btn.setAttribute('aria-busy', String(isLoading));
}

function getCurrentPage() {
  const path = window.location.pathname;
  if (path.endsWith('login.html')) return 'login';
  if (path.endsWith('register.html')) return 'register';
  if (path.endsWith('studio.html')) return 'studio';
  if (path.endsWith('favorit.html')) return 'favorit';
  return 'index';
}

function syncNavigation() {
  const mainMenu = document.getElementById('mainMenu');
  if (!mainMenu) return;

  const page = getCurrentPage();
  const loggedIn = isLoggedIn();
  const role = getUserRole();
  const user = getStoredUser();
  const homePrefix = page === 'index' ? '' : 'index.html';

  const linkClass = (active) =>
    `nav-link inline-flex min-h-11 w-full items-center whitespace-nowrap rounded-md px-3 text-sm font-medium text-ink-soft transition-colors hover:bg-surface-muted hover:text-ink md:w-auto${active ? ' is-active' : ''}`;

  const items = [
    `<li><a href="${homePrefix}#beranda" class="${linkClass(page === 'index')}">Beranda</a></li>`,
    `<li><a href="${homePrefix}#koleksi" class="${linkClass(false)}">Koleksi</a></li>`,
    `<li><a href="${homePrefix}#katalog" class="${linkClass(false)}">Format</a></li>`,
  ];

  if (loggedIn) {
    items.push(
      `<li><a href="favorit.html" class="${linkClass(page === 'favorit')}">Favorit Saya</a></li>`
    );
  }

  // Menu Creator Studio tidak dirender sama sekali untuk guest atau role user.
  if (loggedIn && role === 'creator') {
    items.push(
      `<li><a href="studio.html" class="${linkClass(page === 'studio')}">Creator Studio</a></li>`
    );
  }

  if (loggedIn) {
    const displayName = user && user.name ? user.name : 'Akun';
    const roleLabel = role === 'creator' ? 'Creator' : 'User';
    const showName = !(role === 'creator' && displayName.trim().toLowerCase() === 'creator studio');
    items.push(
      `<li class="nav-divider hidden md:block" aria-hidden="true"></li>` +
      `<li class="flex items-center px-3 py-2 md:py-0">` +
        `<span class="inline-flex items-center gap-2 text-sm text-ink-soft">` +
          (showName ? `<span class="max-w-[140px] truncate font-semibold text-ink">${escapeHtml(displayName)}</span>` : '') +
          `<span class="role-tag${role === 'creator' ? ' role-tag--creator' : ''}">${roleLabel}</span>` +
        `</span>` +
      `</li>` +
      `<li><button type="button" id="logoutButton" class="nav-btn inline-flex min-h-11 w-full items-center justify-center rounded-md border border-line-strong bg-surface px-3.5 text-sm font-semibold text-ink transition-colors hover:border-ink hover:bg-surface-muted active:translate-y-px md:w-auto">Keluar</button></li>`
    );
  } else {
    items.push(
      `<li class="nav-divider hidden md:block" aria-hidden="true"></li>` +
      `<li><a href="login.html" class="${linkClass(page === 'login')}">Masuk</a></li>` +
      `<li><a href="register.html" class="nav-btn-primary inline-flex min-h-11 w-full items-center justify-center rounded-md border border-accent bg-accent px-4 text-sm font-semibold text-white transition-colors hover:border-accent-hover hover:bg-accent-hover active:translate-y-px md:w-auto">Daftar</a></li>`
    );
  }

  mainMenu.innerHTML = items.join('');

  const logoutBtn = document.getElementById('logoutButton');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => logoutUser(logoutBtn));
  }

  const menuButton = document.getElementById('menuButton');
  const navLinks = Array.from(mainMenu.querySelectorAll('a.nav-link'));
  const indicator = document.createElement('span');
  indicator.className = 'nav-tab-indicator';
  indicator.setAttribute('aria-hidden', 'true');
  mainMenu.appendChild(indicator);
  mainMenu.classList.add('has-tab-indicator');

  const NAV_INDICATOR_KEY = 'flipplayNavIndicatorRect';
  const getLinkRect = (el) => {
    const pad = 12;
    return {
      left: el.offsetLeft + pad,
      width: Math.max(12, el.offsetWidth - pad * 2),
    };
  };

  let currentRect = null;
  let settleTimer = null;

  const applyIndicatorRect = (rect) => {
    indicator.style.transform = `translateX(${rect.left}px)`;
    indicator.style.width = `${rect.width}px`;
    indicator.classList.add('is-visible');
  };

  const moveIndicatorTo = (linkEl, animate = true, fromRect = null) => {
    if (!linkEl || window.innerWidth < 768) {
      indicator.classList.remove('is-visible');
      return;
    }

    const next = getLinkRect(linkEl);
    const start = fromRect || currentRect;
    clearTimeout(settleTimer);

    if (!animate || !start || (Math.abs(start.left - next.left) < 1 && Math.abs(start.width - next.width) < 1)) {
      indicator.classList.remove('is-stretching', 'is-settling');
      applyIndicatorRect(next);
      currentRect = next;
      return;
    }

    if (fromRect) {
      indicator.classList.remove('is-stretching', 'is-settling');
      applyIndicatorRect(start);
      indicator.getBoundingClientRect();
    }

    // Fase 1: garis melar seperti karet membentang dari tab asal ke tab tujuan.
    const stretchLeft = Math.min(start.left, next.left);
    const stretchWidth = Math.max(start.left + start.width, next.left + next.width) - stretchLeft;

    indicator.classList.remove('is-settling');
    indicator.classList.add('is-stretching');
    applyIndicatorRect({ left: stretchLeft, width: stretchWidth });

    // Fase 2: ujung belakang ikut menarik dan berhenti pas di tab tujuan.
    settleTimer = setTimeout(() => {
      indicator.classList.remove('is-stretching');
      indicator.classList.add('is-settling');
      applyIndicatorRect(next);
      currentRect = next;
    }, 155);
  };

  const setActiveNavLink = (linkEl) => {
    navLinks.forEach((el) => el.classList.toggle('is-active', el === linkEl));
  };

  const initialActive = navLinks.find((el) => el.classList.contains('is-active')) || null;
  let savedRect = null;
  try {
    const raw = sessionStorage.getItem(NAV_INDICATOR_KEY);
    if (raw) savedRect = JSON.parse(raw);
    sessionStorage.removeItem(NAV_INDICATOR_KEY);
  } catch {
    savedRect = null;
  }

  requestAnimationFrame(() => {
    moveIndicatorTo(initialActive, Boolean(savedRect), savedRect);
  });

  mainMenu.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      mainMenu.classList.add('hidden');
      if (menuButton) menuButton.setAttribute('aria-expanded', 'false');

      if (link.classList.contains('nav-link')) {
        const href = link.getAttribute('href') || '';
        const isSamePageHash = href.startsWith('#');

        if (isSamePageHash) {
          setActiveNavLink(link);
          moveIndicatorTo(link, true);
        } else if (currentRect) {
          try {
            sessionStorage.setItem(NAV_INDICATOR_KEY, JSON.stringify(currentRect));
          } catch {
            // Abaikan jika sessionStorage tidak tersedia.
          }
        }
      }
    });
  });

  if (window._flipplayNavResizeHandler) {
    window.removeEventListener('resize', window._flipplayNavResizeHandler);
  }
  window._flipplayNavResizeHandler = () => {
    const active = mainMenu.querySelector('a.nav-link.is-active');
    moveIndicatorTo(active, false);
  };
  window.addEventListener('resize', window._flipplayNavResizeHandler);
}

function initHeaderChrome() {
  const menuButton = document.getElementById('menuButton');
  const mainMenu = document.getElementById('mainMenu');
  const siteHeader = document.getElementById('siteHeader');

  if (menuButton && mainMenu) {
    menuButton.addEventListener('click', () => {
      const willOpen = mainMenu.classList.contains('hidden');
      mainMenu.classList.toggle('hidden');
      menuButton.setAttribute('aria-expanded', String(willOpen));
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && !mainMenu.classList.contains('hidden')) {
        mainMenu.classList.add('hidden');
        menuButton.setAttribute('aria-expanded', 'false');
        menuButton.focus();
      }
    });
  }

  if (siteHeader) {
    const syncHeaderState = () => {
      siteHeader.classList.toggle('is-scrolled', window.scrollY > 8);
    };
    syncHeaderState();
    window.addEventListener('scroll', syncHeaderState, { passive: true });
  }

  syncNavigation();
}

function initPasswordToggles(root = document) {
  root.querySelectorAll('[data-toggle-password]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-toggle-password');
      const input = document.getElementById(targetId);
      if (!input) return;
      const isHidden = input.type === 'password';
      input.type = isHidden ? 'text' : 'password';
      btn.setAttribute('aria-pressed', String(isHidden));
      btn.textContent = isHidden ? 'Sembunyikan' : 'Lihat';
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initHeaderChrome();
  initPasswordToggles();
});
