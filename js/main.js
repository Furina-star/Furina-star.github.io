// Portfolio state, tab navigation, project filters, keyboard shortcuts, and preferences dialog.

const STORE = {
  theme: 'portfolio.theme',
  palette: 'portfolio.palette',
  wallpaper: 'portfolio.wallpaper',
};

const VIEWS = ['overview', 'projects', 'resume', 'contact'];

const PALETTES = [
  { id: 'tokyo', name: 'Tokyo Night', dots: ['#7aa2f7', '#7dcfff'], roles: ['blue', 'cyan', 'green'] },
  { id: 'catppuccin', name: 'Catppuccin', dots: ['#cba6f7', '#89dceb'], roles: ['purple', 'cyan', 'green'] },
  { id: 'gruvbox', name: 'Gruvbox', dots: ['#fabd2f', '#8ec07c'], roles: ['yellow', 'teal', 'green'] },
  { id: 'nord', name: 'Nord', dots: ['#88c0d0', '#81a1c1'], roles: ['cyan', 'blue', 'green'] },
  { id: 'rosepine', name: 'Rosé Pine', dots: ['#c4a7e7', '#9ccfd8'], roles: ['purple', 'cyan', 'green'] },
  { id: 'dracula', name: 'Dracula', dots: ['#bd93f9', '#8be9fd'], roles: ['blue', 'cyan', 'green'] },
  { id: 'everforest', name: 'Everforest', dots: ['#a7c080', '#7fbbb3'], roles: ['green', 'blue', 'teal'] },
  { id: 'kanagawa', name: 'Kanagawa', dots: ['#7e9cd8', '#7fb4ca'], roles: ['blue', 'cyan', 'green'] },
  { id: 'solarized', name: 'Solarized', dots: ['#268bd2', '#2aa198'], roles: ['blue', 'cyan', 'green'] },
  { id: 'one', name: 'One', dots: ['#61afef', '#56b6c2'], roles: ['blue', 'cyan', 'green'] },
  { id: 'flexoki', name: 'Flexoki', dots: ['#4385be', '#3aa99f'], roles: ['blue', 'cyan', 'green'] },
];

const WALLPAPERS = [
  { id: 'ridges', name: 'Mountain Ridges' },
  { id: 'frames', name: 'Tiled Frames' },
  { id: 'tiles', name: 'Hyprland Windows' },
  { id: 'stars', name: 'Night Sky' },
  { id: 'contours', name: 'Topographic Contours' },
];

const root = document.documentElement;
const appEl = document.getElementById('main-view');
const dialog = document.getElementById('prefsDialog');
const titleEl = document.getElementById('titleText');
let introTimer = 0;
let copyTimer = 0;

// Safely read a key from localStorage when storage may be restricted.
function readStore(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

// Safely persist a key to localStorage.
function writeStore(key, val) {
  try {
    localStorage.setItem(key, val);
  } catch {
    // Ignore storage quota or private mode restrictions.
  }
}

// Remove all saved preference keys.
function clearStore() {
  try {
    Object.values(STORE).forEach((key) => localStorage.removeItem(key));
  } catch {
    // Ignore storage errors.
  }
}

// Sync role CSS custom properties (--blue, --cyan, --green) to match the chosen palette.
function applyPaletteRoles(paletteId) {
  const entry = PALETTES.find((p) => p.id === paletteId) || PALETTES[0];
  const [primary, secondary, hit] = entry.roles;
  root.style.setProperty('--blue', `var(--a-${primary})`);
  root.style.setProperty('--cyan', `var(--a-${secondary})`);
  root.style.setProperty('--green', `var(--a-${hit})`);
  root.style.setProperty('--red', 'var(--a-red)');
}

// Update browser theme-color metadata to match the active chrome color.
function syncThemeMeta() {
  const meta = document.querySelector('meta[name="theme-color"]');
  if (!meta) return;
  const chrome = getComputedStyle(root).getPropertyValue('--chrome').trim();
  if (chrome) meta.setAttribute('content', chrome);
}

// Apply theme, palette, and wallpaper attributes and update matching UI controls.
function syncAppearance() {
  const theme = root.dataset.theme === 'light' ? 'light' : 'dark';
  const palette = PALETTES.some((p) => p.id === root.dataset.palette) ? root.dataset.palette : 'tokyo';
  const wallpaper = WALLPAPERS.some((w) => w.id === root.dataset.wallpaper) ? root.dataset.wallpaper : 'ridges';

  root.dataset.theme = theme;
  root.dataset.palette = palette;
  root.dataset.wallpaper = wallpaper;
  applyPaletteRoles(palette);
  syncThemeMeta();

  const themeBtn = document.getElementById('themeBtn');
  if (themeBtn) themeBtn.textContent = theme === 'dark' ? 'Dark' : 'Light';

  document.querySelectorAll('[data-action="theme-set"]').forEach((btn) => {
    btn.classList.toggle('on', btn.dataset.v === theme);
  });
  document.querySelectorAll('[data-action="palette"]').forEach((btn) => {
    btn.classList.toggle('on', btn.dataset.v === palette);
  });
  document.querySelectorAll('[data-action="wallpaper"]').forEach((btn) => {
    btn.classList.toggle('on', btn.dataset.v === wallpaper);
  });

  const wallMeta = WALLPAPERS.find((w) => w.id === wallpaper);
  const wallName = document.getElementById('wallName');
  if (wallName && wallMeta) wallName.textContent = wallMeta.name;
}

// Set theme ('dark' | 'light') and persist preference.
function setTheme(theme) {
  root.dataset.theme = theme === 'light' ? 'light' : 'dark';
  writeStore(STORE.theme, root.dataset.theme);
  syncAppearance();
}

// Set palette id and persist preference.
function setPalette(id) {
  if (!PALETTES.some((p) => p.id === id)) return;
  root.dataset.palette = id;
  writeStore(STORE.palette, id);
  syncAppearance();
}

// Cycle to the next color palette in the list.
function nextPalette() {
  const idx = PALETTES.findIndex((p) => p.id === root.dataset.palette);
  const next = PALETTES[(idx + 1) % PALETTES.length];
  setPalette(next.id);
}

// Set wallpaper id and persist preference.
function setWallpaper(id) {
  if (!WALLPAPERS.some((w) => w.id === id)) return;
  root.dataset.wallpaper = id;
  writeStore(STORE.wallpaper, id);
  syncAppearance();
}

// Switch the visible portfolio tab and optionally update the URL hash.
function setView(name, updateHash = true) {
  const target = VIEWS.includes(name) ? name : 'overview';

  VIEWS.forEach((viewId) => {
    const panel = document.getElementById(`view-${viewId}`);
    const tab = document.getElementById(`tab-${viewId}`);
    const active = viewId === target;
    if (panel) panel.hidden = !active;
    if (tab) {
      tab.classList.toggle('on', active);
      tab.setAttribute('aria-selected', String(active));
    }
  });

  if (appEl) appEl.scrollTop = 0;

  if (updateHash && window.location.hash !== `#${target}`) {
    history.replaceState(null, '', `#${target}`);
  }
}

// Filter featured project cards by category ('all' | 'rust' | 'ai-web').
function filterProjects(filter) {
  let shown = 0;
  document.querySelectorAll('#view-projects .proj-card').forEach((card) => {
    const cats = (card.dataset.cat || '').split(' ');
    const match = filter === 'all' || cats.includes(filter);
    card.hidden = !match;
    if (match) shown += 1;
  });

  const countEl = document.getElementById('projCount');
  if (countEl) countEl.textContent = String(shown);

  document.querySelectorAll('[data-action="filter-proj"]').forEach((btn) => {
    const on = btn.dataset.filter === filter;
    btn.classList.toggle('on', on);
    btn.setAttribute('aria-pressed', String(on));
  });
}

// Switch tabs inside the Settings modal dialog.
function setDialogTab(id) {
  dialog.querySelectorAll('[data-dlg-tab]').forEach((btn) => {
    const on = btn.dataset.dlgTab === id;
    btn.classList.toggle('on', on);
    btn.setAttribute('aria-selected', String(on));
  });
  dialog.querySelectorAll('[id^="dlgPanel-"]').forEach((panel) => {
    panel.hidden = panel.id !== `dlgPanel-${id}`;
  });
}

// Open or close the preferences dialog.
function openSettings() {
  if (dialog.open) return;
  setDialogTab('look');
  dialog.showModal();
}

function closeSettings() {
  if (dialog.open) dialog.close();
}

// Build palette and wallpaper selector buttons inside Settings once on startup.
function buildSettingsChoices() {
  const palettesEl = document.getElementById('palettes');
  const wallpapersEl = document.getElementById('wallpapers');

  if (palettesEl) {
    palettesEl.innerHTML = PALETTES.map(
      (p) =>
        `<button class="btn" type="button" data-action="palette" data-v="${p.id}">` +
        `<span class="dots" aria-hidden="true">${p.dots.map((c) => `<i style="background:${c}"></i>`).join('')}</span>` +
        `${p.name}</button>`,
    ).join('');
  }

  if (wallpapersEl) {
    wallpapersEl.innerHTML = WALLPAPERS.map(
      (w) =>
        `<button class="wp-choice" type="button" data-action="wallpaper" data-v="${w.id}" title="${w.name}" aria-label="${w.name}">` +
        `<span class="thumb"><svg viewBox="0 0 160 90" aria-hidden="true"><use href="#art-${w.id}"/></svg></span>` +
        `</button>`,
    ).join('');
  }
}

// Copy primary email address with inline feedback and fallback for restricted contexts.
async function copyEmail() {
  const email = 'bellomichael964@gmail.com';
  const statusEl = document.getElementById('copyStatus');
  try {
    await navigator.clipboard.writeText(email);
  } catch {
    const tmp = document.createElement('textarea');
    tmp.value = email;
    tmp.setAttribute('readonly', '');
    tmp.style.position = 'fixed';
    tmp.style.opacity = '0';
    document.body.appendChild(tmp);
    tmp.select();
    document.execCommand('copy');
    tmp.remove();
  }

  if (statusEl) {
    statusEl.hidden = false;
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      statusEl.hidden = true;
    }, 2000);
  }

  document.querySelectorAll('[data-action="copy-email"]').forEach((btn) => {
    const orig = btn.dataset.orig || btn.textContent;
    btn.dataset.orig = orig;
    btn.textContent = 'Copied!';
    setTimeout(() => {
      btn.textContent = orig;
    }, 1600);
  });
}

// Run the opening animation once, or replay it on demand from Settings.
function playIntro() {
  clearTimeout(introTimer);
  if (titleEl) {
    root.style.setProperty('--type-steps', String(Math.max(1, titleEl.textContent.length)));
  }
  root.dataset.intro = 'wait';
  void root.offsetWidth;
  root.dataset.intro = 'play';
  introTimer = setTimeout(() => {
    delete root.dataset.intro;
  }, 950);
}

// Reset all visual preferences to Tokyo Night defaults.
function resetPreferences() {
  clearStore();
  root.dataset.theme = 'dark';
  root.dataset.palette = 'tokyo';
  root.dataset.wallpaper = 'ridges';
  syncAppearance();
}

// Handle delegated clicks for navigation, filters, theme controls, and Settings actions.
function handleClick(e) {
  const gotoBtn = e.target.closest('[data-goto]');
  if (gotoBtn) {
    setView(gotoBtn.dataset.goto);
    return;
  }

  const tabBtn = e.target.closest('[data-view]');
  if (tabBtn) {
    setView(tabBtn.dataset.view);
    return;
  }

  const dlgTab = e.target.closest('[data-dlg-tab]');
  if (dlgTab) {
    setDialogTab(dlgTab.dataset.dlgTab);
    return;
  }

  const actionEl = e.target.closest('[data-action]');
  if (!actionEl) return;

  switch (actionEl.dataset.action) {
    case 'filter-proj':
      filterProjects(actionEl.dataset.filter || 'all');
      break;
    case 'theme-toggle':
      setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');
      break;
    case 'theme-set':
      setTheme(actionEl.dataset.v || 'dark');
      break;
    case 'palette':
      setPalette(actionEl.dataset.v || 'tokyo');
      break;
    case 'wallpaper':
      setWallpaper(actionEl.dataset.v || 'ridges');
      break;
    case 'settings-open':
      openSettings();
      break;
    case 'settings-close':
      closeSettings();
      break;
    case 'copy-email':
      copyEmail();
      break;
    case 'intro-replay':
      closeSettings();
      playIntro();
      break;
    case 'prefs-reset':
      resetPreferences();
      break;
    default:
      break;
  }
}

// Handle global keyboard shortcuts while respecting active text inputs and modifiers.
function handleKeydown(e) {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const tag = e.target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target.isContentEditable) return;

  const key = e.key.toLowerCase();
  if (key === 'escape' && dialog.open) {
    closeSettings();
    return;
  }
  if (key === 's') {
    e.preventDefault();
    if (dialog.open) closeSettings();
    else openSettings();
    return;
  }
  if (dialog.open) return;

  if (key >= '1' && key <= '4') {
    setView(VIEWS[Number(key) - 1]);
  } else if (key === 't') {
    setTheme(root.dataset.theme === 'dark' ? 'light' : 'dark');
  } else if (key === 'c') {
    nextPalette();
  }
}

// Initialize DOM state, event listeners, hash routing, and opening animation.
function init() {
  buildSettingsChoices();

  // Re-apply stored preferences in case synchronous head script was skipped.
  const t = readStore(STORE.theme);
  const p = readStore(STORE.palette);
  const w = readStore(STORE.wallpaper);
  if (t === 'dark' || t === 'light') root.dataset.theme = t;
  if (p) root.dataset.palette = p;
  if (w) root.dataset.wallpaper = w;
  syncAppearance();

  const initialHash = window.location.hash.replace('#', '');
  setView(VIEWS.includes(initialHash) ? initialHash : 'overview', false);

  document.addEventListener('click', handleClick);
  document.addEventListener('keydown', handleKeydown);

  // Close dialog when clicking directly on its backdrop area.
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) closeSettings();
  });

  window.addEventListener('hashchange', () => {
    const hash = window.location.hash.replace('#', '');
    if (VIEWS.includes(hash)) setView(hash, false);
  });

  playIntro();
}

init();
