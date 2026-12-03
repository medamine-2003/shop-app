function renderOrderDetail(order) {
  const detail = document.getElementById('order-detail');
  detail.textContent = '';

  const box = document.createElement('div');
  box.className = 'card';
  box.style.marginBottom = '0';

  const heading = document.createElement('h3');
  heading.textContent = `Order #${order.id}`;

  const statusP = document.createElement('p');
  statusP.textContent = `Status: ${order.status}`;

  const totalP = document.createElement('p');
  totalP.textContent = `Total: ${formatMoney(order.total)}`;

  const notesP = document.createElement('p');
  notesP.textContent = `Notes: ${order.notes || '(none)'}`;

  box.appendChild(heading);
  box.appendChild(statusP);
  box.appendChild(totalP);
  box.appendChild(notesP);

  detail.appendChild(box);
  detail.classList.remove('hidden');
}

async function fetchOrderById(id) {
  const token = getUserToken();
  if (!token) {
    showMessage('status-msg', 'Please log in to view orders.', 'error');
    return;
  }

  hideMessage('status-msg');
  try {
    const { order } = await apiRequest(`/order/${encodeURIComponent(id)}`, { token });
    renderOrderDetail(order);
  } catch (err) {
    document.getElementById('order-detail').classList.add('hidden');
    showMessage('status-msg', err.message, 'error');
  }
}

async function loadOrders() {
  const listEl = document.getElementById('orders-list');
  const token = getUserToken();

  if (!token) {
    listEl.textContent = 'Please log in to view your order history.';
    return;
  }

  try {
    const { orders } = await apiRequest('/orders', { token });
    listEl.textContent = '';

    if (orders.length === 0) {
      listEl.textContent = 'You have not placed any orders yet.';
      return;
    }

    const table = document.createElement('table');
    const thead = document.createElement('thead');
    const hr = document.createElement('tr');
    for (const label of ['Order ID', 'Total', 'Status', 'Notes', '']) {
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

      const totalTd = document.createElement('td');
      totalTd.textContent = formatMoney(order.total);

      const statusTd = document.createElement('td');
      const badge = document.createElement('span');
      badge.className = `badge badge-${order.status}`;
      badge.textContent = order.status;
      statusTd.appendChild(badge);

      const notesTd = document.createElement('td');
      notesTd.textContent = order.notes || '—';

      const actTd = document.createElement('td');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-secondary btn-sm';
      btn.textContent = 'Inspect';
      btn.addEventListener('click', () => {
        document.getElementById('order-id-input').value = String(order.id);
        fetchOrderById(order.id);
      });
      actTd.appendChild(btn);

      tr.appendChild(idTd);
      tr.appendChild(totalTd);
      tr.appendChild(statusTd);
      tr.appendChild(notesTd);
      tr.appendChild(actTd);
      tbody.appendChild(tr);
    }

    table.appendChild(tbody);
    listEl.appendChild(table);
  } catch (err) {
    showMessage('status-msg', err.message, 'error');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  loadOrders();

  const params = new URLSearchParams(window.location.search);
  const queryId = params.get('id');
  if (queryId) {
    document.getElementById('order-id-input').value = queryId;
    fetchOrderById(queryId);
  }

  document.getElementById('lookup-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('order-id-input').value.trim();
    if (id) {
      fetchOrderById(id);
    }
  });
});
