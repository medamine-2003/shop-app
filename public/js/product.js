async function loadProductDetail() {
  const params = new URLSearchParams(window.location.search);
  const id = params.get('id');
  const container = document.getElementById('product-detail');

  if (!id) {
    showMessage('status-msg', 'Missing product ID.', 'error');
    return;
  }

  try {
    const { product } = await apiRequest(`/products/${encodeURIComponent(id)}`);
    document.title = `Shop App — ${product.name}`;
    container.textContent = '';

    const layout = document.createElement('div');
    layout.className = 'detail-layout';

    if (product.image_path) {
      const img = document.createElement('img');
      img.src = product.image_path;
      img.alt = product.name;
      img.style.width = '100%';
      img.style.borderRadius = '8px';
      img.style.objectFit = 'cover';
      layout.appendChild(img);
    } else {
      const placeholder = document.createElement('div');
      placeholder.className = 'product-img';
      placeholder.style.height = '280px';
      placeholder.style.borderRadius = '8px';
      placeholder.textContent = 'No product image';
      layout.appendChild(placeholder);
    }

    const info = document.createElement('div');

    const title = document.createElement('h1');
    title.textContent = product.name;

    const price = document.createElement('p');
    price.className = 'price';
    price.style.fontSize = '1.5rem';
    price.textContent = formatMoney(product.price);

    const idNote = document.createElement('p');
    idNote.className = 'muted';
    idNote.textContent = `Product #${product.id}`;

    const qtyGroup = document.createElement('div');
    qtyGroup.className = 'form-group';
    qtyGroup.style.maxWidth = '140px';

    const qtyLabel = document.createElement('label');
    qtyLabel.htmlFor = 'qty-input';
    qtyLabel.textContent = 'Quantity';

    const qtyInput = document.createElement('input');
    qtyInput.id = 'qty-input';
    qtyInput.type = 'number';
    qtyInput.min = '1';
    qtyInput.max = '99';
    qtyInput.value = '1';

    qtyGroup.appendChild(qtyLabel);
    qtyGroup.appendChild(qtyInput);

    const addBtn = document.createElement('button');
    addBtn.className = 'btn';
    addBtn.textContent = 'Add to Cart';
    addBtn.addEventListener('click', () => {
      const qty = Math.max(1, Number.parseInt(qtyInput.value, 10) || 1);
      addToCart(product, qty);
      showMessage('status-msg', `Added ${qty} × "${product.name}" to your cart.`, 'success');
    });

    info.appendChild(title);
    info.appendChild(price);
    info.appendChild(idNote);
    info.appendChild(qtyGroup);
    info.appendChild(addBtn);

    layout.appendChild(info);
    container.appendChild(layout);
    container.classList.remove('hidden');
  } catch (err) {
    showMessage('status-msg', err.message, 'error');
  }
}

document.addEventListener('DOMContentLoaded', loadProductDetail);
