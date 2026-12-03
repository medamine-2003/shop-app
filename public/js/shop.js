async function loadProducts() {
  const grid = document.getElementById('products-grid');
  try {
    const { products } = await apiRequest('/products');
    grid.textContent = '';

    if (products.length === 0) {
      showMessage('status-msg', 'No products available yet.', 'info');
      return;
    }

    for (const product of products) {
      const card = document.createElement('div');
      card.className = 'product-card';

      if (product.image_path) {
        const img = document.createElement('img');
        img.className = 'product-img';
        img.src = product.image_path;
        img.alt = product.name;
        card.appendChild(img);
      } else {
        const placeholder = document.createElement('div');
        placeholder.className = 'product-img';
        placeholder.textContent = 'No image';
        card.appendChild(placeholder);
      }

      const body = document.createElement('div');
      body.className = 'product-body';

      const title = document.createElement('a');
      title.className = 'product-title';
      title.href = `/product.html?id=${encodeURIComponent(product.id)}`;
      title.textContent = product.name;

      const price = document.createElement('div');
      price.className = 'price';
      price.textContent = formatMoney(product.price);

      const actions = document.createElement('div');
      actions.className = 'row';
      actions.style.marginTop = 'auto';

      const addBtn = document.createElement('button');
      addBtn.className = 'btn btn-sm';
      addBtn.textContent = 'Add to Cart';
      addBtn.addEventListener('click', () => {
        addToCart(product, 1);
        showMessage('status-msg', `Added "${product.name}" to cart.`, 'success');
      });

      const viewLink = document.createElement('a');
      viewLink.className = 'btn btn-secondary btn-sm';
      viewLink.href = `/product.html?id=${encodeURIComponent(product.id)}`;
      viewLink.textContent = 'Details';

      actions.appendChild(addBtn);
      actions.appendChild(viewLink);

      body.appendChild(title);
      body.appendChild(price);
      body.appendChild(actions);
      card.appendChild(body);
      grid.appendChild(card);
    }
  } catch (err) {
    showMessage('status-msg', err.message, 'error');
  }
}

document.addEventListener('DOMContentLoaded', loadProducts);
