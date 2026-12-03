function ensureAdmin() {
  const token = getStaffToken();
  const info = getStaffInfo();
  if (!token || !info || info.role !== 'admin') {
    window.location.href = '/staff-login.html';
    return null;
  }
  return token;
}

async function loadAdminProducts(token) {
  const container = document.getElementById('admin-products');
  const select = document.getElementById('upload-product-id');

  const { products } = await apiRequest('/products');
  container.textContent = '';
  select.textContent = '';

  if (products.length === 0) {
    container.textContent = 'No products yet.';
    return;
  }

  const table = document.createElement('table');
  const thead = document.createElement('thead');
  const hr = document.createElement('tr');
  for (const label of ['ID', 'Image', 'Name', 'Price', '']) {
    const th = document.createElement('th');
    th.textContent = label;
    hr.appendChild(th);
  }
  thead.appendChild(hr);
  table.appendChild(thead);

  const tbody = document.createElement('tbody');
  for (const product of products) {
    const opt = document.createElement('option');
    opt.value = String(product.id);
    opt.textContent = `#${product.id} — ${product.name}`;
    select.appendChild(opt);

    const tr = document.createElement('tr');

    const idTd = document.createElement('td');
    idTd.textContent = `#${product.id}`;

    const imgTd = document.createElement('td');
    if (product.image_path) {
      const img = document.createElement('img');
      img.src = product.image_path;
      img.alt = product.name;
      img.style.width = '48px';
      img.style.height = '48px';
      img.style.objectFit = 'cover';
      img.style.borderRadius = '4px';
      imgTd.appendChild(img);
    } else {
      imgTd.textContent = '—';
    }

    const nameTd = document.createElement('td');
    nameTd.textContent = product.name;

    const priceTd = document.createElement('td');
    priceTd.textContent = formatMoney(product.price);

    const actTd = document.createElement('td');
    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn btn-danger btn-sm';
    delBtn.textContent = 'Delete';
    delBtn.addEventListener('click', async () => {
      try {
        await apiRequest(`/admin/products/${product.id}`, {
          method: 'DELETE',
          token,
        });
        showMessage('status-msg', `Deleted product #${product.id}.`, 'success');
        await loadAdminProducts(token);
      } catch (err) {
        showMessage('status-msg', err.message, 'error');
      }
    });
    actTd.appendChild(delBtn);

    tr.appendChild(idTd);
    tr.appendChild(imgTd);
    tr.appendChild(nameTd);
    tr.appendChild(priceTd);
    tr.appendChild(actTd);
    tbody.appendChild(tr);
  }

  table.appendChild(tbody);
  container.appendChild(table);
}

async function loadCustomers(token) {
  const select = document.getElementById('refund-email');
  const { users } = await apiRequest('/admin/users', { token });
  select.textContent = '';

  for (const user of users) {
    const opt = document.createElement('option');
    opt.value = user.email;
    opt.textContent = `#${user.id} — ${user.email}`;
    select.appendChild(opt);
  }
}

async function loadAdminOrders(token) {
  const container = document.getElementById('admin-orders');
  const { orders } = await apiRequest('/admin/orders', { token });
  container.textContent = '';

  if (orders.length === 0) {
    container.textContent = 'No orders found.';
    return;
  }

  const table = document.createElement('table');
  const thead = document.createElement('thead');
  const hr = document.createElement('tr');
  for (const label of ['Order ID', 'Customer', 'Total', 'Status', 'Notes']) {
    const th = document.createElement('th');
    th.textContent = label;
    hr.appendChild(th);
  }
  thead.appendChild(hr);
  table.appendChild(thead);

  const tbody = document.createElement('tbody');
  for (const order of orders) {
    const tr = document.createElement('tr');

    const idTd = document.createElement('td');
    idTd.textContent = `#${order.id}`;

    const custTd = document.createElement('td');
    custTd.textContent = order.customer_email;

    const totalTd = document.createElement('td');
    totalTd.textContent = formatMoney(order.total);

    const statusTd = document.createElement('td');
    const badge = document.createElement('span');
    badge.className = `badge badge-${order.status}`;
    badge.textContent = order.status;
    statusTd.appendChild(badge);

    const notesTd = document.createElement('td');
    notesTd.textContent = order.notes || '—';

    tr.appendChild(idTd);
    tr.appendChild(custTd);
    tr.appendChild(totalTd);
    tr.appendChild(statusTd);
    tr.appendChild(notesTd);
    tbody.appendChild(tr);
  }

  table.appendChild(tbody);
  container.appendChild(table);
}

document.addEventListener('DOMContentLoaded', async () => {
  const token = ensureAdmin();
  if (!token) return;

  document.getElementById('staff-logout-btn').addEventListener('click', () => {
    clearStaffSession();
    window.location.href = '/staff-login.html';
  });

  try {
    await Promise.all([
      loadAdminProducts(token),
      loadCustomers(token),
      loadAdminOrders(token),
    ]);
  } catch (err) {
    if (err.status === 401 || err.status === 403) {
      clearStaffSession();
      window.location.href = '/staff-login.html';
      return;
    }
    showMessage('status-msg', err.message, 'error');
  }

  document.getElementById('add-product-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    hideMessage('status-msg');
    const name = document.getElementById('prod-name').value;
    const price = document.getElementById('prod-price').value;

    try {
      const data = await apiRequest('/admin/products', {
        method: 'POST',
        token,
        body: { name, price },
      });
      e.target.reset();
      showMessage('status-msg', `Created product "${data.product.name}".`, 'success');
      await loadAdminProducts(token);
    } catch (err) {
      showMessage('status-msg', err.message, 'error');
    }
  });

  document.getElementById('upload-image-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    hideMessage('status-msg');

    const productId = document.getElementById('upload-product-id').value;
    const fileInput = document.getElementById('upload-file');
    if (!fileInput.files || !fileInput.files[0]) {
      showMessage('status-msg', 'Please select an image file.', 'error');
      return;
    }

    const formData = new FormData();
    formData.append('productId', productId);
    formData.append('image', fileInput.files[0]);

    try {
      const data = await apiRequest('/admin/products/upload-image', {
        method: 'POST',
        token,
        body: formData,
        isFormData: true,
      });
      fileInput.value = '';
      showMessage('status-msg', data.message, 'success');
      await loadAdminProducts(token);
    } catch (err) {
      showMessage('status-msg', err.message, 'error');
    }
  });

  document.getElementById('refund-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    hideMessage('status-msg');

    const targetEmail = document.getElementById('refund-email').value;
    const amount = document.getElementById('refund-amount').value;
    const reason = document.getElementById('refund-reason').value;

    try {
      const data = await apiRequest('/admin/refund', {
        method: 'POST',
        token,
        body: { targetEmail, amount, reason },
      });
      document.getElementById('refund-amount').value = '';
      document.getElementById('refund-reason').value = '';
      showMessage('status-msg', data.message, 'success');
      await loadAdminOrders(token);
    } catch (err) {
      showMessage('status-msg', err.message, 'error');
    }
  });
});
