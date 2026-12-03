// Shared frontend helpers for auth tokens, API calls, cart, and navigation

const USER_TOKEN_KEY = 'shop_user_token';
const USER_INFO_KEY = 'shop_user_info';
const STAFF_TOKEN_KEY = 'shop_staff_token';
const STAFF_INFO_KEY = 'shop_staff_info';
const CART_KEY = 'shop_cart';

function getUserToken() {
  return localStorage.getItem(USER_TOKEN_KEY);
}

function getUserInfo() {
  try {
    return JSON.parse(localStorage.getItem(USER_INFO_KEY) || 'null');
  } catch {
    return null;
  }
}

function setUserSession(token, user) {
  localStorage.setItem(USER_TOKEN_KEY, token);
  localStorage.setItem(USER_INFO_KEY, JSON.stringify(user));
}

function clearUserSession() {
  localStorage.removeItem(USER_TOKEN_KEY);
  localStorage.removeItem(USER_INFO_KEY);
}

function getStaffToken() {
  return localStorage.getItem(STAFF_TOKEN_KEY);
}

function getStaffInfo() {
  try {
    return JSON.parse(localStorage.getItem(STAFF_INFO_KEY) || 'null');
  } catch {
    return null;
  }
}

function setStaffSession(token, user) {
  localStorage.setItem(STAFF_TOKEN_KEY, token);
  localStorage.setItem(STAFF_INFO_KEY, JSON.stringify(user));
}

function clearStaffSession() {
  localStorage.removeItem(STAFF_TOKEN_KEY);
  localStorage.removeItem(STAFF_INFO_KEY);
}

async function apiRequest(path, { method = 'GET', body, token, isFormData = false } = {}) {
  const headers = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (body && !isFormData) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(path, {
    method,
    headers,
    body: body ? (isFormData ? body : JSON.stringify(body)) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

// Cart helpers
function getCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveCart(items) {
  localStorage.setItem(CART_KEY, JSON.stringify(items));
  updateCartBadge();
}

function addToCart(product, qty = 1) {
  const cart = getCart();
  const existing = cart.find((item) => item.productId === product.id);
  if (existing) {
    existing.quantity += qty;
  } else {
    cart.push({
      productId: product.id,
      name: product.name,
      price: Number(product.price),
      quantity: qty,
    });
  }
  saveCart(cart);
}

function updateCartBadge() {
  const badge = document.getElementById('cart-count');
  if (!badge) return;
  const total = getCart().reduce((sum, item) => sum + item.quantity, 0);
  badge.textContent = total > 0 ? `(${total})` : '';
}

function showMessage(containerId, text, type = 'info') {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.textContent = text;
  el.className = `alert alert-${type}`;
  el.classList.remove('hidden');
}

function hideMessage(containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.classList.add('hidden');
}

function formatMoney(value) {
  const num = Number(value);
  return num < 0 ? `-$${Math.abs(num).toFixed(2)}` : `$${num.toFixed(2)}`;
}

function renderCustomerNav() {
  const nav = document.getElementById('main-nav');
  if (!nav) return;
  const user = getUserInfo();

  nav.textContent = '';

  const links = [
    { href: '/index.html', label: 'Products' },
    { href: '/cart.html', label: 'Cart ', hasCartCount: true },
    { href: '/orders.html', label: 'Orders' },
  ];

  for (const item of links) {
    const a = document.createElement('a');
    a.href = item.href;
    a.textContent = item.label;
    if (item.hasCartCount) {
      const span = document.createElement('span');
      span.id = 'cart-count';
      a.appendChild(span);
    }
    nav.appendChild(a);
  }

  if (user && getUserToken()) {
    const emailSpan = document.createElement('span');
    emailSpan.className = 'muted';
    emailSpan.textContent = user.email;
    nav.appendChild(emailSpan);

    const logoutBtn = document.createElement('button');
    logoutBtn.type = 'button';
    logoutBtn.textContent = 'Logout';
    logoutBtn.addEventListener('click', () => {
      clearUserSession();
      window.location.href = '/index.html';
    });
    nav.appendChild(logoutBtn);
  } else {
    const loginLink = document.createElement('a');
    loginLink.href = '/login.html';
    loginLink.textContent = 'Login';
    nav.appendChild(loginLink);

    const regLink = document.createElement('a');
    regLink.href = '/register.html';
    regLink.textContent = 'Register';
    nav.appendChild(regLink);
  }

  updateCartBadge();
}

document.addEventListener('DOMContentLoaded', renderCustomerNav);
