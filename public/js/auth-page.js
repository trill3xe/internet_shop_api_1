import { apiFetch, setSession, showToast } from './api.js';
import { renderHeader } from './auth.js';

renderHeader();

const loginTab = document.getElementById('loginTab');
const registerTab = document.getElementById('registerTab');
const loginPanel = document.getElementById('loginPanel');
const registerPanel = document.getElementById('registerPanel');

function showAuthTab(tab) {
  const showLogin = tab === 'login';
  loginTab.classList.toggle('is-active', showLogin);
  registerTab.classList.toggle('is-active', !showLogin);
  loginTab.setAttribute('aria-selected', String(showLogin));
  registerTab.setAttribute('aria-selected', String(!showLogin));
  loginPanel.hidden = !showLogin;
  registerPanel.hidden = showLogin;

  const focusTarget = showLogin
    ? loginPanel.querySelector('input')
    : registerPanel.querySelector('input');
  focusTarget?.focus();
}

loginTab.addEventListener('click', () => showAuthTab('login'));
registerTab.addEventListener('click', () => showAuthTab('register'));
document.getElementById('showRegisterBtn').addEventListener('click', () => showAuthTab('register'));
document.getElementById('showLoginBtn').addEventListener('click', () => showAuthTab('login'));

document.getElementById('loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = Object.fromEntries(new FormData(e.target));
  try {
    const data = await apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
      redirectOnUnauthorized: false,
    });
    setSession(data.user);
    window.location.href = '/index.html';
  } catch (err) {
    showToast(err.message, 'error');
  }
});

document.getElementById('registerForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = Object.fromEntries(new FormData(e.target));
  try {
    const data = await apiFetch('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
      redirectOnUnauthorized: false,
    });
    setSession(data.user);
    window.location.href = '/index.html';
  } catch (err) {
    showToast(err.message, 'error');
  }
});