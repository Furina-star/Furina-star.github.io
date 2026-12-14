// Pure, DOM-free state helpers for theme resolution, project filtering, and timer-safe clipboard feedback.

export const THEME_STORAGE_KEY = 'portfolio.theme';
export const VALID_FILTERS = ['all', 'rust', 'ai'];

// Resolve active theme from stored preference with system dark/light fallback.
export function resolveTheme(stored, prefersDark) {
  if (stored === 'dark' || stored === 'light') return stored;
  return prefersDark ? 'dark' : 'light';
}

// Return the opposite theme identifier.
export function toggleTheme(current) {
  return current === 'dark' ? 'light' : 'dark';
}

// Filter project category lists and compute visible mask plus total count.
export function computeProjectFilter(cardCategories, requestedFilter) {
  const filter = VALID_FILTERS.includes(requestedFilter) ? requestedFilter : 'all';
  const visible = cardCategories.map((cats) => filter === 'all' || cats.includes(filter));
  const shownCount = visible.reduce((sum, isShown) => sum + (isShown ? 1 : 0), 0);
  return { filter, visible, shownCount };
}

// Manage clipboard copy feedback timers without overlapping or corrupting button labels.
export function createCopyFeedbackState(scheduler = { set: setTimeout, clear: clearTimeout }) {
  let activeTimer = 0;
  let originalLabel = '';

  return {
    // Trigger "Copied!" feedback and reset cleanly after delay even on rapid repeat clicks.
    trigger(currentLabel, setLabel, setStatusVisible, delayMs = 1800) {
      if (!originalLabel && currentLabel && currentLabel !== 'Copied!') {
        originalLabel = currentLabel;
      }
      const restoreText = originalLabel || 'Copy Email';

      if (activeTimer) {
        scheduler.clear(activeTimer);
      }

      setLabel('Copied!');
      setStatusVisible(true);

      activeTimer = scheduler.set(() => {
        setLabel(restoreText);
        setStatusVisible(false);
        activeTimer = 0;
      }, delayMs);
    },
  };
}
