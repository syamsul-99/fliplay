document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('loginForm');
  const loginBanner = document.getElementById('loginBanner');
  const loginSubmitBtn = document.getElementById('loginSubmitBtn');

  const params = new URLSearchParams(window.location.search);
  const reason = params.get('reason');
  const registered = params.get('registered');

  if (registered === '1') {
    setBanner(loginBanner, 'success', 'Registrasi berhasil. Silakan login menggunakan akun baru Anda.');
  } else if (reason === 'expired') {
    setBanner(loginBanner, 'error', 'Sesi Anda telah berakhir atau token tidak valid (401). Silakan login kembali.');
  } else if (reason === 'auth') {
    setBanner(loginBanner, 'info', 'Silakan login terlebih dahulu untuk mengakses halaman tersebut.');
  } else if (reason === 'forbidden') {
    setBanner(loginBanner, 'error', 'Akses ditolak (403). Creator Studio hanya dapat dibuka oleh akun dengan role creator.');
  } else if (reason === 'loggedout') {
    setBanner(loginBanner, 'success', 'Anda telah keluar dan token sudah dihapus.');
  }

  if (loginForm) {
    loginForm.addEventListener('submit', async (event) => {
      event.preventDefault();

      clearFieldErrors(loginForm);
      setBanner(loginBanner, '', '');

      const email = loginForm.email.value.trim();
      const password = loginForm.password.value;

      setSubmitLoading(loginSubmitBtn, true, 'Memproses...', 'Masuk');

      try {
        const result = await loginUser(email, password);
        syncNavigation();

        const role = result.user && result.user.role ? result.user.role : 'user';
        window.location.href = role === 'creator' ? 'studio.html' : 'index.html';
      } catch (error) {
        if (error.status === 422 && error.body && error.body.errors) {
          showFieldErrors(loginForm, error.body.errors);
          setBanner(loginBanner, 'error', 'Periksa kembali email dan password Anda.');
        } else {
          setBanner(loginBanner, 'error', error.message || 'Login gagal. Periksa email dan password Anda.');
        }
      } finally {
        setSubmitLoading(loginSubmitBtn, false, 'Memproses...', 'Masuk');
      }
    });
  }
});
