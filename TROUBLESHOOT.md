# Portfolio Troubleshooting & Maintenance

Zero-build static site served directly from `main` on GitHub Pages (`https://furina-star.github.io/`).

## Local preview

Serve the repository over HTTP (ES modules in `js/main.js` and `js/state.js` do not load over `file://`):

```bash
python3 -m http.server 4174 --directory ~/Projects/Furina-star.github.io
```

Open `http://localhost:4174/` in a browser.

## Running automated tests

Run the privacy, link, CSS selector, image, and state-helper suite with Node's built-in test runner:

```bash
node --test ~/Projects/Furina-star.github.io/tests/portfolio.test.mjs
```

## Regenerating the public PDF resume

Edit `resume/public-resume.html`, then print a single-page PDF using headless Brave:

```bash
brave --headless --disable-gpu --no-pdf-header-footer \
  --print-to-pdf=~/Projects/Furina-star.github.io/assets/Michael-Bello_Resume_Public.pdf \
  file:///home/furina/Projects/Furina-star.github.io/resume/public-resume.html
```

Keep personal street addresses, phone numbers, and private repositories out of `resume/public-resume.html` and `index.html`. Private job-application resume files live outside this repository under `~/Documents/`.

## Resetting saved theme preference

Theme selection (`dark` | `light`) persists in `localStorage` under `portfolio.theme` (falling back to `prefers-color-scheme` when unset):

```js
localStorage.removeItem('portfolio.theme');
location.reload();
```

## Common checks

- **Stale CSS or JS after deploy:** Hard-refresh (`Ctrl+Shift+R`) to bypass GitHub Pages CDN caching.
- **Keyboard shortcuts:** Press `t` (outside text inputs and when the screenshot lightbox is closed) to toggle dark/light mode, and `Esc` to close the lightbox or mobile navigation drawer.
- **Deployment:** Pushing to `main` publishes automatically via GitHub Pages with no build step.
- **Profile avatar:** Loaded live from `https://github.com/Furina-star.png?size=160` so it stays synced with GitHub (requires network access to render locally).
- **Project previews & LeetCode section:** `assets/previews/lol-analyst-bot.jpg`, `assets/previews/mc-seed-finder.jpg`, and `assets/previews/furina-classifier.png` store the live `/predict` Discord screenshot, 100B-seed terminal benchmark output, and Streamlit classifier UI; LeetCode links and solved counts live separately in `#leetcode` outside `#projects`.
