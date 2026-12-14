// Portfolio DOM wiring: theme toggle, project filters, safe icon copy feedback, mobile menu, scroll-spy, and lightbox.

import {
  THEME_STORAGE_KEY,
  resolveTheme,
  toggleTheme,
  computeProjectFilter,
  createCopyFeedbackState,
} from './state.js?v=2';

const root = document.documentElement;
const EMAIL = 'bellomichael964@gmail.com';
const copyStates = new WeakMap();

// Read from localStorage safely when storage access is restricted.
function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

// Persist to localStorage safely when storage access is restricted.
function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore private-mode or quota storage errors.
  }
}

// Apply active theme to document root and update icon toggle accessibility metadata.
function applyTheme(theme) {
  root.dataset.theme = theme;

  const btn = document.getElementById('themeToggle');
  if (btn) {
    const isDark = theme === 'dark';
    btn.setAttribute('aria-pressed', String(!isDark));
    btn.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
  }

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', theme === 'dark' ? '#16161e' : '#eef0f5');
  }
}

// Filter visible project cards and update pressed button states and count.
function applyProjectFilter(requestedFilter) {
  const cards = [...document.querySelectorAll('.project-card')];
  const categories = cards.map((card) => (card.dataset.cat || '').split(/\s+/).filter(Boolean));
  const { filter, visible, shownCount } = computeProjectFilter(categories, requestedFilter);

  cards.forEach((card, index) => {
    card.hidden = !visible[index];
  });

  const countEl = document.getElementById('projShownCount');
  if (countEl) countEl.textContent = String(shownCount);

  document.querySelectorAll('[data-filter]').forEach((btn) => {
    const active = btn.dataset.filter === filter;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-pressed', String(active));
  });
}

// Copy public email address with Clipboard API fallback and icon-safe per-button timers.
async function handleCopyEmail(button) {
  try {
    await navigator.clipboard.writeText(EMAIL);
  } catch {
    const tmp = document.createElement('textarea');
    tmp.value = EMAIL;
    tmp.setAttribute('readonly', '');
    tmp.style.position = 'fixed';
    tmp.style.opacity = '0';
    document.body.appendChild(tmp);
    tmp.select();
    document.execCommand('copy');
    tmp.remove();
  }

  let state = copyStates.get(button);
  if (!state) {
    state = createCopyFeedbackState();
    copyStates.set(button, state);
  }

  const statusEl = document.getElementById('copyStatus');
  const initialLabel = button.dataset.origLabel || button.getAttribute('aria-label') || 'Copy email address';
  button.dataset.origLabel = initialLabel;

  state.trigger(
    initialLabel,
    (label) => {
      const isCopied = label === 'Copied!';
      button.dataset.copied = String(isCopied);
      button.setAttribute('aria-label', isCopied ? 'Email copied to clipboard' : initialLabel);
    },
    (visible) => {
      if (statusEl) statusEl.hidden = !visible;
    },
  );
}

// Open or close the responsive mobile navigation drawer.
function setMobileMenu(open) {
  const drawer = document.getElementById('mobileDrawer');
  const toggle = document.getElementById('menuToggle');
  if (!drawer || !toggle) return;
  drawer.hidden = !open;
  toggle.setAttribute('aria-expanded', String(open));
}

// Highlight the navigation link matching the section currently in view.
function initScrollSpy() {
  const sections = [...document.querySelectorAll('main section[id]')];
  const links = [...document.querySelectorAll('.nav-link[href^="#"]')];
  if (!sections.length || !links.length || typeof IntersectionObserver === 'undefined') return;

  const setActive = (id) => {
    links.forEach((link) => {
      link.classList.toggle('is-active', link.getAttribute('href') === `#${id}`);
    });
  };

  const observer = new IntersectionObserver(
    (entries) => {
      const visible = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) setActive(visible.target.id);
    },
    { rootMargin: '-25% 0px -55% 0px', threshold: [0.1, 0.4] },
  );

  sections.forEach((section) => observer.observe(section));
}

// Open the full-size screenshot preview inside the native lightbox dialog.
function openLightbox(triggerBtn) {
  const dialog = document.getElementById('lightbox');
  const frame = document.getElementById('lightboxFrame');
  const titleEl = document.getElementById('lightboxTitle');
  const img = triggerBtn.querySelector('img');
  if (!dialog || !frame || !titleEl || !img) return;

  titleEl.textContent = triggerBtn.dataset.title || img.alt;
  frame.replaceChildren();

  const fullImg = document.createElement('img');
  fullImg.src = img.currentSrc || img.src;
  fullImg.alt = img.alt;
  fullImg.width = img.naturalWidth || img.width;
  fullImg.height = img.naturalHeight || img.height;
  frame.appendChild(fullImg);

  dialog.showModal();
}

// Close the preview lightbox dialog and release its temporary image element.
function closeLightbox() {
  const dialog = document.getElementById('lightbox');
  const frame = document.getElementById('lightboxFrame');
  if (dialog?.open) dialog.close();
  if (frame) frame.replaceChildren();
}

// Wire DOM events, initial theme, scroll-spy, and keyboard shortcuts on load.
function init() {
  const prefersDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? true;
  const initialTheme = resolveTheme(readStorage(THEME_STORAGE_KEY), prefersDark);
  applyTheme(initialTheme);
  applyProjectFilter('all');
  initScrollSpy();

  const dialog = document.getElementById('lightbox');

  document.addEventListener('click', (event) => {
    const themeBtn = event.target.closest('#themeToggle');
    if (themeBtn) {
      const next = toggleTheme(root.dataset.theme === 'light' ? 'light' : 'dark');
      writeStorage(THEME_STORAGE_KEY, next);
      applyTheme(next);
      return;
    }

    const filterBtn = event.target.closest('[data-filter]');
    if (filterBtn) {
      applyProjectFilter(filterBtn.dataset.filter || 'all');
      return;
    }

    const copyBtn = event.target.closest('[data-action="copy-email"]');
    if (copyBtn) {
      handleCopyEmail(copyBtn);
      return;
    }

    const menuBtn = event.target.closest('#menuToggle');
    if (menuBtn) {
      const isOpen = menuBtn.getAttribute('aria-expanded') === 'true';
      setMobileMenu(!isOpen);
      return;
    }

    if (event.target.closest('#mobileDrawer .nav-link')) {
      setMobileMenu(false);
      return;
    }

    const previewBtn = event.target.closest('.preview-trigger');
    if (previewBtn) {
      openLightbox(previewBtn);
      return;
    }

    if (event.target.closest('#lightboxClose') || event.target === dialog) {
      closeLightbox();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const tag = event.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || event.target.isContentEditable) return;

    if (event.key === 'Escape') {
      setMobileMenu(false);
      return;
    }

    if (event.key.toLowerCase() === 't' && !dialog?.open) {
      const next = toggleTheme(root.dataset.theme === 'light' ? 'light' : 'dark');
      writeStorage(THEME_STORAGE_KEY, next);
      applyTheme(next);
    }
  });
}

init();
