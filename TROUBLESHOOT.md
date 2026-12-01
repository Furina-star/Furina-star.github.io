# Portfolio Troubleshooting & Maintenance

Zero-build static site served directly from `main` on GitHub Pages (`https://furina-star.github.io/`).

## Local preview

Serve the repository over HTTP (ES modules in `js/main.js` do not load over `file://`):

```bash
python3 -m http.server 4174 --directory ~/Projects/Furina-star.github.io
```

Open `http://localhost:4174/` in a browser.

## Resetting saved appearance preferences

Theme, palette, and wallpaper choices persist in `localStorage` under:

- `portfolio.theme` (`dark` | `light`)
- `portfolio.palette` (`tokyo`, `catppuccin`, `gruvbox`, `nord`, `rosepine`, `dracula`, `everforest`, `kanagawa`, `solarized`, `one`, `flexoki`)
- `portfolio.wallpaper` (`ridges`, `frames`, `tiles`, `stars`, `contours`)

Reset either from **Settings -> Saved preferences -> Reset defaults** or in DevTools Console:

```js
localStorage.removeItem('portfolio.theme');
localStorage.removeItem('portfolio.palette');
localStorage.removeItem('portfolio.wallpaper');
location.reload();
```

## Common checks

- **Stale CSS or JS after deploy:** Hard-refresh (`Ctrl+Shift+R`) to bypass GitHub Pages CDN caching.
- **Shortcuts (`1`-`4`, `t`, `c`, `s`) not firing:** Shortcuts pause while Settings is open (`Esc` or `s` closes it) or while an input/select has focus.
- **Hash routes:** Direct links support `#overview`, `#projects`, `#resume`, and `#contact`.
- **Deployment:** Pushing to `main` publishes automatically via GitHub Pages with no build step.
