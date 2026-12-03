document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      hideMessage('status-msg');
      const email = document.getElementById('email').value;
      const password = document.getElementById('password').value;

      try {
        const data = await apiRequest('/login', {
          method: 'POST',
          body: { email, password },
        });
        setUserSession(data.token, data.user);
        window.location.href = '/index.html';
      } catch (err) {
        showMessage('status-msg', err.message, 'error');
      }
    });
  }

  const registerForm = document.getElementById('register-form');
  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      hideMessage('status-msg');
      const email = document.getElementById('email').value;
      const password = document.getElementById('password').value;

      try {
        await apiRequest('/register', {
          method: 'POST',
          body: { email, password },
        });
        showMessage('status-msg', 'Registration successful! You can now log in.', 'success');
        registerForm.reset();
      } catch (err) {
        showMessage('status-msg', err.message, 'error');
      }
    });
  }

  const requestResetForm = document.getElementById('request-reset-form');
  if (requestResetForm) {
    requestResetForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      hideMessage('status-msg');
      const email = document.getElementById('reset-email').value;

      try {
        const data = await apiRequest('/request-reset', {
          method: 'POST',
          body: { email },
        });
        document.getElementById('token-value').textContent = data.token;
        document.getElementById('token-display').classList.remove('hidden');
        document.getElementById('reset-token').value = data.token;
        showMessage('status-msg', 'Reset token generated. Submit it below with your new password.', 'info');
      } catch (err) {
        showMessage('status-msg', err.message, 'error');
      }
    });
  }

  const resetPasswordForm = document.getElementById('reset-password-form');
  if (resetPasswordForm) {
    resetPasswordForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      hideMessage('status-msg');
      const token = document.getElementById('reset-token').value;
      const newPassword = document.getElementById('new-password').value;

      try {
        const data = await apiRequest('/reset-password', {
          method: 'POST',
          body: { token, newPassword },
        });
        showMessage('status-msg', `${data.message}. You can now log in.`, 'success');
        resetPasswordForm.reset();
      } catch (err) {
        showMessage('status-msg', err.message, 'error');
      }
    });
  }
});
