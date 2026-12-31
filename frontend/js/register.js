document.addEventListener('DOMContentLoaded', () => {
  const registerForm = document.getElementById('registerForm');
  const registerBanner = document.getElementById('registerBanner');
  const registerSubmitBtn = document.getElementById('registerSubmitBtn');

  if (!registerForm) return;

  registerForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    clearFieldErrors(registerForm);
    setBanner(registerBanner, '', '');

    const payload = {
      name: registerForm.name.value.trim(),
      email: registerForm.email.value.trim(),
      password: registerForm.password.value,
      password_confirmation: registerForm.password_confirmation.value,
    };

    setSubmitLoading(registerSubmitBtn, true, 'Mendaftarkan...', 'Daftar Akun');

    try {
      await registerUser(payload);
      window.location.href = 'login.html?registered=1';
    } catch (error) {
      if (error.status === 422 && error.body && error.body.errors) {
        showFieldErrors(registerForm, error.body.errors);
        setBanner(registerBanner, 'error', 'Pendaftaran belum berhasil. Periksa pesan error di bawah setiap field.');
      } else {
        setBanner(registerBanner, 'error', error.message || 'Gagal mendaftarkan akun baru.');
      }
    } finally {
      setSubmitLoading(registerSubmitBtn, false, 'Mendaftarkan...', 'Daftar Akun');
    }
  });
});
