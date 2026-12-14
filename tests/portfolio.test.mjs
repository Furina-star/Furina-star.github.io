// Reproducing and regression tests for portfolio privacy, assets, CSS selectors, typography, and JS state helpers.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Read a UTF-8 file relative to the repository root.
function readRepoFile(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

// Extract linked local stylesheet paths from index.html (stripping cache-busting query strings).
function getLinkedStylesheets(html) {
  const matches = [...html.matchAll(/<link[^>]+rel=["']stylesheet["'][^>]+href=["']([^"']+)["']/gi)];
  return matches
    .map((m) => m[1])
    .filter((href) => !href.startsWith('http'))
    .map((href) => href.split('?')[0]);
}

// Extract unique CSS #id selectors (ignoring hex colors and attribute values).
function extractCssIdSelectors(css) {
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const selectorBlocks = stripped.match(/[^{}]+(?=\{)/g) || [];
  const ids = new Set();

  for (const block of selectorBlocks) {
    const matches = block.match(/#([a-zA-Z_-][a-zA-Z0-9_-]*)/g) || [];
    for (const id of matches) {
      ids.add(id.slice(1));
    }
  }
  return [...ids];
}

// Load js/state.js dynamically so missing module fails tests cleanly during TDD red phase.
async function loadStateModule() {
  const statePath = path.join(ROOT, 'js', 'state.js');
  return import(pathToFileURL(statePath).href);
}

test('no private repositories or sensitive personal data leaked in index.html', () => {
  const html = readRepoFile('index.html');
  const forbidden = /kunon|furina-dotfiles|vigango|docbrief|0168|Labut|Santa,\s*Ilocos\s*Sur|928-383|Lagro|hidenoritabata|drive\.google\.com/i;
  const match = html.match(forbidden);
  assert.equal(match, null, `Found forbidden private/sensitive content: ${match?.[0]}`);
});

test('1-to-1 featured public GitHub projects, live demo, email, and public resume link present', () => {
  const html = readRepoFile('index.html');
  const requiredUrls = [
    'https://github.com/Furina-star/hyprpage',
    'https://furina-star.github.io/hyprpage/',
    'https://github.com/Furina-star/fast-rs',
    'https://github.com/Furina-star/ghview',
    'https://github.com/Furina-star/python-rust-transpiler',
    'https://github.com/Furina-star/doodle-recognizer',
    'https://github.com/Furina-star/house-price-regression',
    'https://github.com/Furina-star/mc-seed-finder',
    'https://github.com/Furina-star/league-of-legends-analyst-discord-bot',
    'https://github.com/Furina-star/furina-fanart-image-classifier',
    'https://furina-fanart-image-classifier-r2cgvmhbbhz6ysemn9gtvy.streamlit.app/',
    'https://leetcode.com/u/furina-star/',
    'https://github.com/Furina-star/leetcode-solutions',
    'https://www.linkedin.com/in/michael-lorenz-bello-2424b4456/',
    'bellomichael964@gmail.com',
    'assets/Michael-Bello_Resume_Public.pdf',
  ];

  for (const url of requiredUrls) {
    assert.ok(html.includes(url), `Missing required reference in index.html: ${url}`);
  }
});

test('every CSS #id selector in linked stylesheets exists in index.html', () => {
  const html = readRepoFile('index.html');
  const stylesheets = getLinkedStylesheets(html);
  assert.ok(stylesheets.length > 0, 'Expected at least one local stylesheet');

  for (const sheet of stylesheets) {
    const css = readRepoFile(sheet);
    const ids = extractCssIdSelectors(css);
    for (const id of ids) {
      const idPattern = new RegExp(`id=["']${id}["']`);
      assert.ok(idPattern.test(html), `Dead CSS selector #${id} in ${sheet} (not found in index.html)`);
    }
  }
});

test('visual preview assets exist and every <img> has alt, dimensions, and existing src', () => {
  const expectedAssets = [
    'assets/previews/hyprpage-simulate.png',
    'assets/previews/doodle-recognizer.png',
    'assets/previews/house-price-regression.png',
    'assets/previews/lol-analyst-bot.jpg',
    'assets/previews/mc-seed-finder.jpg',
    'assets/previews/furina-classifier.png',
  ];

  for (const asset of expectedAssets) {
    const full = path.join(ROOT, asset);
    assert.ok(fs.existsSync(full) && fs.statSync(full).size > 0, `Missing preview asset: ${asset}`);
  }

  const html = readRepoFile('index.html');
  const imgs = [...html.matchAll(/<img\b[^>]*>/gi)].map((m) => m[0]);
  assert.ok(imgs.length >= 6, `Expected at least 6 <img> elements for project previews, found ${imgs.length}`);

  for (const imgTag of imgs) {
    const srcMatch = imgTag.match(/\bsrc=["']([^"']+)["']/i);
    const altMatch = imgTag.match(/\balt=["']([^"']+)["']/i);
    const widthMatch = imgTag.match(/\bwidth=["'](\d+)["']/i);
    const heightMatch = imgTag.match(/\bheight=["'](\d+)["']/i);

    assert.ok(srcMatch, `<img> missing src: ${imgTag}`);
    assert.ok(altMatch && altMatch[1].trim().length > 0, `<img> missing descriptive alt: ${imgTag}`);
    assert.ok(widthMatch && Number(widthMatch[1]) > 0, `<img> missing numeric width: ${imgTag}`);
    assert.ok(heightMatch && Number(heightMatch[1]) > 0, `<img> missing numeric height: ${imgTag}`);

    if (!srcMatch[1].startsWith('http') && !srcMatch[1].startsWith('data:')) {
      const assetPath = path.join(ROOT, srcMatch[1]);
      assert.ok(fs.existsSync(assetPath), `<img> src does not exist on disk: ${srcMatch[1]}`);
    }
  }
});

test('typographic hierarchy distinguishes h1 from body font size', () => {
  const html = readRepoFile('index.html');
  const css = getLinkedStylesheets(html).map(readRepoFile).join('\n');

  const flatReset = /h1,\s*h2,\s*h3,\s*h4\s*\{[^}]*font-size:\s*13px/i.test(css);
  assert.equal(flatReset, false, 'Headings must not be flattened to 13px');
  assert.match(css, /h1|\.hero-title/, 'Expected dedicated styling for h1 or .hero-title');
});

test('copy-email state helper prevents timer overlap and label corruption on rapid clicks', async () => {
  const { createCopyFeedbackState } = await loadStateModule();
  const timers = [];
  let nextId = 1;

  // Deterministic fake timer registry to test rapid repeat clicks.
  const scheduler = {
    set(fn, ms) {
      const id = nextId++;
      timers.push({ id, fn, ms, cleared: false });
      return id;
    },
    clear(id) {
      const entry = timers.find((t) => t.id === id);
      if (entry) entry.cleared = true;
    },
  };

  const labels = [];
  const statuses = [];
  const state = createCopyFeedbackState(scheduler);

  state.trigger('Copy Email', (text) => labels.push(text), (visible) => statuses.push(visible));
  // Rapid second click while button still reads "Copied!" must preserve "Copy Email" and clear first timer.
  state.trigger('Copied!', (text) => labels.push(text), (visible) => statuses.push(visible));

  assert.equal(timers.length, 2);
  assert.equal(timers[0].cleared, true, 'Prior timer should be cleared on rapid click');
  assert.equal(timers[1].cleared, false);

  timers[1].fn();
  assert.equal(labels.at(-1), 'Copy Email', 'Original button label must be restored, never "Copied!"');
  assert.equal(statuses.at(-1), false, 'Status banner should hide after timeout');
});

test('filterProjects state helper counts categories and falls back to all on invalid filter', async () => {
  const { computeProjectFilter } = await loadStateModule();
  const categories = [
    ['rust'], // hyprpage
    ['rust'], // fast-rs
    ['rust'], // ghview
    ['rust'], // python-rust-transpiler
    ['ai'],   // doodle-recognizer
    ['ai'],   // house-price-regression
  ];

  const allRes = computeProjectFilter(categories, 'all');
  assert.equal(allRes.filter, 'all');
  assert.equal(allRes.shownCount, 6);
  assert.deepEqual(allRes.visible, [true, true, true, true, true, true]);

  const rustRes = computeProjectFilter(categories, 'rust');
  assert.equal(rustRes.filter, 'rust');
  assert.equal(rustRes.shownCount, 4);
  assert.deepEqual(rustRes.visible, [true, true, true, true, false, false]);

  const aiRes = computeProjectFilter(categories, 'ai');
  assert.equal(aiRes.filter, 'ai');
  assert.equal(aiRes.shownCount, 2);
  assert.deepEqual(aiRes.visible, [false, false, false, false, true, true]);

  const invalidRes = computeProjectFilter(categories, 'unknown');
  assert.equal(invalidRes.filter, 'all');
  assert.equal(invalidRes.shownCount, 6);
});

test('theme persistence helper resolves stored values, system preference, and toggle', async () => {
  const { resolveTheme, toggleTheme } = await loadStateModule();

  assert.equal(resolveTheme('light', true), 'light');
  assert.equal(resolveTheme('dark', false), 'dark');
  assert.equal(resolveTheme('bogus', false), 'light');
  assert.equal(resolveTheme(null, true), 'dark');
  assert.equal(resolveTheme(null, false), 'light');
  assert.equal(toggleTheme('dark'), 'light');
  assert.equal(toggleTheme('light'), 'dark');
});

test('no gradients or lighting glows in stylesheets', () => {
  const html = readRepoFile('index.html');
  const css = getLinkedStylesheets(html).map(readRepoFile).join('\n');
  const forbidden = /linear-gradient|radial-gradient|conic-gradient|--hero-glow|box-shadow/i;
  const match = css.match(forbidden);
  assert.equal(match, null, `Found forbidden gradient, glow, or drop shadow: ${match?.[0]}`);
});

test('strictly sharp square corners across CSS and SVGs', () => {
  const html = readRepoFile('index.html');
  const css = getLinkedStylesheets(html).map(readRepoFile).join('\n');

  const radii = [...css.matchAll(/border-radius\s*:\s*([^;]+);/gi)].map((m) => m[1].trim());
  const nonZeroRadius = radii.find((val) => val !== '0' && val !== '0px');
  assert.equal(nonZeroRadius, undefined, `Found non-zero border-radius: ${nonZeroRadius}`);

  const svgRx = [...html.matchAll(/\brx=["']([^"']+)["']/gi)].map((m) => m[1].trim());
  const nonZeroRx = svgRx.find((val) => val !== '0');
  assert.equal(nonZeroRx, undefined, `Found rounded SVG rect rx="${nonZeroRx}"`);
});

test('icon-only and interactive icon buttons include accessible aria-label', () => {
  const html = readRepoFile('index.html');
  const iconTargets = [
    ...html.matchAll(/<(?:button|a)\b[^>]*\b(?:icon-only|id=["'](?:themeToggle|menuToggle|lightboxClose)["']|data-action=["']copy-email["'])[^>]*>/gi),
  ].map((m) => m[0]);

  assert.ok(iconTargets.length >= 5, `Expected at least 5 icon controls, found ${iconTargets.length}`);
  for (const tag of iconTargets) {
    const label = tag.match(/\baria-label=["']([^"']+)["']/i);
    assert.ok(label && label[1].trim().length > 0, `Icon control missing aria-label: ${tag}`);
  }
});

test('all inline icon SVGs declare explicit width and height', () => {
  const html = readRepoFile('index.html');
  const iconSvgs = [...html.matchAll(/<svg\b[^>]*class=["'][^"']*\bicon\b[^"']*["'][^>]*>/gi)].map((m) => m[0]);

  assert.ok(iconSvgs.length >= 15, `Expected at least 15 icon SVGs, found ${iconSvgs.length}`);
  for (const svgTag of iconSvgs) {
    assert.match(svgTag, /\bwidth=["']16["']/, `Icon SVG missing width="16": ${svgTag}`);
    assert.match(svgTag, /\bheight=["']16["']/, `Icon SVG missing height="16": ${svgTag}`);
  }
});

test('local CSS and JS assets in index.html carry cache-busting query versions', () => {
  const html = readRepoFile('index.html');
  const versionedAssets = [
    /href=["']styles\/tokens\.css\?v=[^"']+["']/,
    /href=["']styles\/main\.css\?v=[^"']+["']/,
    /src=["']js\/main\.js\?v=[^"']+["']/,
  ];

  for (const pattern of versionedAssets) {
    assert.match(html, pattern, `Expected cache-busting ?v= query string matching ${pattern}`);
  }
});

test('header omits resume button, theme toggle is borderless, and hero shows profile + domain cards', () => {
  const html = readRepoFile('index.html');
  const css = readRepoFile('styles/main.css');

  const headerMatch = html.match(/<header\b[^>]*class=["'][^"']*site-header[^"']*["'][^>]*>[\s\S]*?<\/header>/i);
  assert.ok(headerMatch, 'Expected <header class="site-header"> in index.html');
  assert.equal(/Michael-Bello_Resume_Public\.pdf|Resume/i.test(headerMatch[0]), false, 'Header must not include Resume button');

  assert.match(headerMatch[0], /id=["']themeToggle["'][^>]*class=["'][^"']*\btheme-toggle\b/i, '#themeToggle should carry theme-toggle class');
  assert.match(css, /\.btn\.theme-toggle\s*\{[^}]*border:\s*0;[^}]*background:\s*transparent;/is, '.btn.theme-toggle must be borderless with transparent background');

  const heroMatch = html.match(/<section\b[^>]*id=["']top["'][^>]*>[\s\S]*?<\/section>/i);
  assert.ok(heroMatch, 'Expected <section id="top"> in index.html');
  assert.ok(heroMatch[0].includes('https://github.com/Furina-star.png'), 'Hero must include GitHub profile image');
  assert.match(heroMatch[0], /<h1\b[^>]*class=["'][^"']*\bhero-name\b[^"']*["'][^>]*>Michael Bello<\/h1>/i);
  assert.ok(heroMatch[0].includes('@Furina-star'), 'Hero must include @Furina-star handle');

  assert.equal(html.includes('Building fast Rust systems, OS visualizers, and applied ML tools.'), false, 'Old hero headline must be removed');
  assert.equal(html.includes('hero-cta'), false, 'Hero CTA buttons must be removed');
  assert.equal(html.includes("(BSCS '27)"), false, "(BSCS '27) must be removed");
  assert.equal(/verifiable/i.test(html), false, '"verifiable" must be removed');

  assert.ok(heroMatch[0].includes('Systems &amp; Compilers'), 'Proof strip must include Systems & Compilers');
  assert.ok(heroMatch[0].includes('Linux &amp; Terminal Tooling'), 'Proof strip must include Linux & Terminal Tooling');
  assert.ok(heroMatch[0].includes('Applied Machine Learning'), 'Proof strip must include Applied Machine Learning');
});

test('nav text-only hover, clickable project titles, hyprpage badge link, leetcode section, and disclaimer', () => {
  const html = readRepoFile('index.html');
  const css = readRepoFile('styles/main.css');

  const headerMatch = html.match(/<header\b[^>]*class=["'][^"']*site-header[^"']*["'][^>]*>[\s\S]*?<\/header>/i);
  assert.ok(headerMatch, 'Expected <header class="site-header"> in index.html');
  assert.equal(headerMatch[0].includes('michael-bello'), false, 'Header must not include michael-bello');
  assert.ok(headerMatch[0].includes('@Furina-star'), 'Header must include @Furina-star');
  assert.ok(headerMatch[0].includes('href="#leetcode"'), 'Header must include LeetCode nav link');

  assert.match(css, /\.nav-link:hover\s*\{[^}]*background:\s*transparent;/is, '.nav-link:hover must use transparent background');
  assert.match(css, /\.nav-link\.is-active\s*\{[^}]*background:\s*transparent;/is, '.nav-link.is-active must use transparent background');

  assert.equal(html.includes('class="project-actions"'), false, 'Project cards must not render bottom action buttons');

  const projectCards = [...html.matchAll(/<article\b[^>]*class=["'][^"']*\bproject-card\b[^"']*["'][^>]*>[\s\S]*?<\/article>/gi)].map((m) => m[0]);
  assert.equal(projectCards.length, 9, `Expected 9 project cards, found ${projectCards.length}`);
  for (const card of projectCards) {
    assert.match(
      card,
      /<h3\b[^>]*class=["'][^"']*\bproject-title\b[^"']*["'][^>]*>\s*<a\b[^>]*class=["'][^"']*\bproject-title-link\b[^"']*["'][^>]*target=["']_blank["']/is,
      'Each project card title must be a clickable external link',
    );
  }

  assert.match(
    html,
    /<a\b[^>]*class=["'][^"']*\bbadge\b[^"']*\bbadge-live\b[^"']*\bbadge-link\b[^"']*["'][^>]*href=["']https:\/\/furina-star\.github\.io\/hyprpage\/["'][^>]*target=["']_blank["']/is,
    'hyprpage must have clickable Live Demo badge link next to title',
  );

  const transpilerCard = projectCards.find((card) => card.includes('python-rust-transpiler'));
  assert.ok(transpilerCard, 'Expected python-rust-transpiler card');
  assert.ok(transpilerCard.includes('WHAT THIS IS'), 'python-rust-transpiler preview should explain WHAT THIS IS');
  assert.equal(transpilerCard.includes('1. Lexer'), false, 'Old pipeline SVG should be replaced');
  assert.equal(
    transpilerCard.includes('Built now: Indentation-aware Lexer, Spans &amp; Diagnostics (Rust 2024)'),
    false,
    'Overflowing transpiler text must be shortened',
  );
  const transpilerTextLines = [...transpilerCard.matchAll(/<text\b[^>]*>([\s\S]*?)<\/text>/gi)].map((m) =>
    m[1].replace(/&amp;/g, '&').replace(/&gt;/g, '>').replace(/&lt;/g, '<').trim(),
  );
  for (const line of transpilerTextLines) {
    assert.ok(line.length <= 58, `Transpiler SVG text line too long (${line.length} chars): ${line}`);
  }

  assert.match(html, /src=["']assets\/previews\/lol-analyst-bot\.jpg["'][^>]*width=["']657["'][^>]*height=["']619["']/i);
  assert.match(html, /src=["']assets\/previews\/mc-seed-finder\.jpg["'][^>]*width=["']1115["'][^>]*height=["']628["']/i);

  const projectsSection = html.match(/<section\b[^>]*id=["']projects["'][^>]*>[\s\S]*?<\/section>/i)?.[0] || '';
  assert.equal(projectsSection.includes('leetcode-solutions'), false, 'LeetCode must not be inside Projects section');

  const leetcodeSection = html.match(/<section\b[^>]*id=["']leetcode["'][^>]*>[\s\S]*?<\/section>/i)?.[0];
  assert.ok(leetcodeSection, 'Expected separate <section id="leetcode">');
  assert.ok(leetcodeSection.includes('https://leetcode.com/u/furina-star/'), 'LeetCode section must link to LeetCode profile');
  assert.ok(leetcodeSection.includes('https://github.com/Furina-star/leetcode-solutions'), 'LeetCode section must link to leetcode-solutions repo');

  const footer = html.match(/<footer\b[^>]*class=["'][^"']*site-footer[^"']*["'][^>]*>[\s\S]*?<\/footer>/i)?.[0] || '';
  assert.ok(footer.includes('Furina'), 'Footer disclaimer must mention Furina');
  assert.ok(footer.includes('Genshin Impact'), 'Footer disclaimer must mention Genshin Impact');
  assert.ok(footer.includes('HoYoverse'), 'Footer disclaimer must mention HoYoverse');
});

test('classifier preview + live demo, aligned panels, stacked contact actions, and softened light theme', () => {
  const html = readRepoFile('index.html');
  const css = readRepoFile('styles/main.css');
  const tokens = readRepoFile('styles/tokens.css');

  const classifierCard = html
    .match(/<article\b[^>]*class=["'][^"']*\bproject-card\b[^"']*["'][^>]*>[\s\S]*?<\/article>/gi)
    ?.find((card) => card.includes('furina-fanart-image-classifier'));
  assert.ok(classifierCard, 'Expected furina-fanart-image-classifier card');
  assert.match(classifierCard, /src=["']assets\/previews\/furina-classifier\.png["'][^>]*width=["']790["'][^>]*height=["']489["']/i);
  assert.match(
    classifierCard,
    /<a\b[^>]*class=["'][^"']*\bbadge\b[^"']*\bbadge-live\b[^"']*\bbadge-link\b[^"']*["'][^>]*href=["']https:\/\/furina-fanart-image-classifier-r2cgvmhbbhz6ysemn9gtvy\.streamlit\.app\/["'][^>]*target=["']_blank["']/is,
    'furina-fanart-image-classifier must include clickable Live Demo badge',
  );
  assert.ok(classifierCard.includes('Computer Vision'), 'Classifier card must retain Computer Vision badge');

  assert.match(css, /\.contact-panel\s*\{[^}]*flex-direction:\s*column;/is, '.contact-panel must stack buttons below text');
  assert.match(css, /\.about-grid\s*\{[^}]*align-items:\s*stretch;/is, '.about-grid panels must stretch to equal height');

  const lightTheme = tokens.match(/\[data-theme='light'\]\s*\{[\s\S]*?\}/i)?.[0] || '';
  assert.ok(lightTheme.includes('--surface: #f8f9fc;'), 'Light theme surface should be softened #f8f9fc');
  assert.ok(lightTheme.includes('--blue: #4a6fb5;'), 'Light theme blue should be softened #4a6fb5');
  assert.ok(lightTheme.includes('--green: #547a46;'), 'Light theme green should be softened #547a46');
  assert.equal(lightTheme.includes('#ffffff'), false, 'Light theme must not use stark #ffffff');
  assert.equal(lightTheme.includes('#2558c9'), false, 'Light theme must not use harsh #2558c9');
});

test('LinkedIn link present in #contact and public resume without leaking private data', () => {
  const html = readRepoFile('index.html');
  const publicResume = readRepoFile('resume/public-resume.html');
  const linkedInUrl = 'https://www.linkedin.com/in/michael-lorenz-bello-2424b4456/';

  const contactSection = html.match(/<section\b[^>]*id=["']contact["'][^>]*>[\s\S]*?<\/section>/i)?.[0] || '';
  assert.ok(contactSection, 'Expected <section id="contact"> in index.html');
  assert.match(
    contactSection,
    /<a\b[^>]*href=["']https:\/\/www\.linkedin\.com\/in\/michael-lorenz-bello-2424b4456\/["'][^>]*target=["']_blank["'][^>]*aria-label=["']LinkedIn profile["']/is,
    '#contact must include LinkedIn external icon link with aria-label',
  );
  assert.ok(contactSection.includes('#ic-linkedin'), '#contact LinkedIn button must reference #ic-linkedin');

  assert.ok(publicResume.includes(linkedInUrl), 'Public resume HTML must include LinkedIn URL');
  assert.equal(/928-383|Ilocos Sur/i.test(publicResume), false, 'Public resume must not leak phone or address');
});
