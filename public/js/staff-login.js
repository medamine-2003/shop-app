document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('staff-login-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideMessage('status-msg');

    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;

    try {
      const data = await apiRequest('/staff-login', {
        method: 'POST',
        body: { email, password },
      });
      setStaffSession(data.token, data.user);

      if (data.user.role === 'admin') {
        window.location.href = '/admin.html';
      } else {
        window.location.href = '/support.html';
      }
    } catch (err) {
      showMessage('status-msg', err.message, 'error');
    }
  });
});
