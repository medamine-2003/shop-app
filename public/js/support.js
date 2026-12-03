async function loadProfile() {
  const token = getStaffToken();
  if (!token) {
    window.location.href = '/staff-login.html';
    return;
  }

  try {
    const { profile } = await apiRequest('/support/profile', { token });
    document.getElementById('profile-id').textContent = String(profile.id);
    document.getElementById('profile-role').textContent = profile.role;
    document.getElementById('profile-verified').textContent = profile.verified ? 'Yes' : 'No';
    document.getElementById('profile-email').value = profile.email;

    if (profile.role === 'admin') {
      document.getElementById('admin-link').classList.remove('hidden');
    }
  } catch (err) {
    if (err.status === 401 || err.status === 403) {
      clearStaffSession();
      window.location.href = '/staff-login.html';
      return;
    }
    showMessage('status-msg', err.message, 'error');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  loadProfile();

  document.getElementById('staff-logout-btn').addEventListener('click', () => {
    clearStaffSession();
    window.location.href = '/staff-login.html';
  });

  document.getElementById('profile-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    hideMessage('status-msg');

    const token = getStaffToken();
    const email = document.getElementById('profile-email').value;
    const password = document.getElementById('profile-password').value;

    const body = { email };
    if (password) body.password = password;

    try {
      const data = await apiRequest('/support/update-profile', {
        method: 'POST',
        token,
        body,
      });
      setStaffSession(token, data.profile);
      document.getElementById('profile-password').value = '';
      showMessage('status-msg', data.message, 'success');
    } catch (err) {
      showMessage('status-msg', err.message, 'error');
    }
  });
});
