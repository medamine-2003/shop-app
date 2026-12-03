function renderCart() {
  const container = document.getElementById('cart-container');
  const checkoutCard = document.getElementById('checkout-card');
  const cart = getCart();

  container.textContent = '';

  if (cart.length === 0) {
    const p = document.createElement('p');
    p.textContent = 'Your cart is empty.';
    const link = document.createElement('a');
    link.href = '/index.html';
    link.className = 'btn btn-secondary btn-sm';
    link.textContent = 'Browse Products';
    container.appendChild(p);
    container.appendChild(link);
    checkoutCard.classList.add('hidden');
    return;
  }

  const table = document.createElement('table');
  const thead = document.createElement('thead');
  const headRow = document.createElement('tr');
  for (const label of ['Product', 'Unit Price', 'Quantity', 'Subtotal', '']) {
    const th = document.createElement('th');
    th.textContent = label;
    headRow.appendChild(th);
  }
  thead.appendChild(headRow);
  table.appendChild(thead);

  const tbody = document.createElement('tbody');
  let grandTotal = 0;

  cart.forEach((item, index) => {
    const subtotal = Number(item.price) * item.quantity;
    grandTotal += subtotal;

    const tr = document.createElement('tr');

    const nameTd = document.createElement('td');
    nameTd.textContent = item.name;

    const priceTd = document.createElement('td');
    priceTd.textContent = formatMoney(item.price);

    const qtyTd = document.createElement('td');
    const qtyInput = document.createElement('input');
    qtyInput.type = 'number';
    qtyInput.min = '1';
    qtyInput.max = '99';
    qtyInput.value = String(item.quantity);
    qtyInput.style.width = '72px';
    qtyInput.addEventListener('change', () => {
      const nextQty = Math.max(1, Number.parseInt(qtyInput.value, 10) || 1);
      cart[index].quantity = nextQty;
      saveCart(cart);
      renderCart();
    });
    qtyTd.appendChild(qtyInput);

    const subTd = document.createElement('td');
    subTd.textContent = formatMoney(subtotal);

    const actionTd = document.createElement('td');
    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'btn btn-danger btn-sm';
    removeBtn.textContent = 'Remove';
    removeBtn.addEventListener('click', () => {
      cart.splice(index, 1);
      saveCart(cart);
      renderCart();
    });
    actionTd.appendChild(removeBtn);

    tr.appendChild(nameTd);
    tr.appendChild(priceTd);
    tr.appendChild(qtyTd);
    tr.appendChild(subTd);
    tr.appendChild(actionTd);
    tbody.appendChild(tr);
  });

  table.appendChild(tbody);
  container.appendChild(table);

  const totalLine = document.createElement('p');
  totalLine.style.textAlign = 'right';
  totalLine.style.fontSize = '1.15rem';
  totalLine.style.fontWeight = '700';
  totalLine.style.marginTop = '1rem';
  totalLine.textContent = `Total: ${formatMoney(grandTotal)}`;
  container.appendChild(totalLine);

  checkoutCard.classList.remove('hidden');
}

document.addEventListener('DOMContentLoaded', () => {
  renderCart();

  const form = document.getElementById('checkout-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    hideMessage('status-msg');

    const token = getUserToken();
    if (!token) {
      showMessage('status-msg', 'Please log in as a customer before checking out.', 'error');
      return;
    }

    const cart = getCart();
    if (cart.length === 0) {
      showMessage('status-msg', 'Your cart is empty.', 'error');
      return;
    }

    const notes = document.getElementById('order-notes').value;

    try {
      const data = await apiRequest('/checkout', {
        method: 'POST',
        token,
        body: {
          items: cart.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
          })),
          notes,
        },
      });

      saveCart([]);
      document.getElementById('order-notes').value = '';
      renderCart();
      showMessage(
        'status-msg',
        `Order #${data.order.id} placed for ${formatMoney(data.order.total)}! View it on your Orders page.`,
        'success'
      );
    } catch (err) {
      showMessage('status-msg', err.message, 'error');
    }
  });
});
