const { test, expect } = require('@playwright/test');

const PHONE = { width: 390, height: 844 };
const DESKTOP = { width: 1440, height: 900 };

// The page embeds a video, whose player would hold up every test.
test.beforeEach(({ page }) =>
  page.route('https://www.youtube.com/**', route => route.fulfill({ contentType: 'text/html', body: '' })));

const columns = (page, id) => page.locator(`section#${id} .column`).evaluateAll(
  cols => cols.map(c => {
    const r = c.getBoundingClientRect();
    return { left: r.left, top: r.top, bottom: r.bottom, width: r.width };
  }));

test('nothing makes a page wider than a phone', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto('lecture.html');
  await expect(page.locator('.katex').first()).toBeAttached();
  const width = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(width).toBe(PHONE.width);
});

test('columns sit side by side on a desktop and stack on a phone', async ({ page }) => {
  await page.goto('lecture.html');
  await page.setViewportSize(DESKTOP);
  let [a, b] = await columns(page, 'columns');
  expect(b.left).toBeGreaterThan(a.left);
  expect(b.top).toBeLessThan(a.bottom);
  expect(b.width / a.width).toBeCloseTo(70 / 30, 0);

  await page.setViewportSize(PHONE);
  [a, b] = await columns(page, 'columns');
  expect(b.top).toBeGreaterThan(a.bottom - 1);
  expect(a.width).toBeCloseTo(b.width, 0);
});

test('a column too narrow for its code goes under the others', async ({ page }) => {
  await page.goto('lecture.html');
  await page.setViewportSize(DESKTOP);
  const [a, b] = await columns(page, 'wide-code');
  expect(b.top).toBeGreaterThanOrEqual(a.bottom);
  const clipped = await page.locator('section#wide-code pre').evaluate(p => p.scrollWidth - p.clientWidth);
  expect(clipped).toBeLessThanOrEqual(0);
});

test('spaces added by hand to a slide leave no gap', async ({ page }) => {
  await page.goto('lecture.html');
  const gaps = await page.locator('section#spaces p', { hasText: /\w/ }).evaluateAll(
    ps => ps.slice(1).map((p, i) => p.getBoundingClientRect().top - ps[i].getBoundingClientRect().bottom));
  expect(gaps).toHaveLength(3);
  for (const gap of gaps) expect(gap).toBeCloseTo(gaps[0], 0);
});

// Where the middle of each column's content is, as text alone is shorter than its column.
const middles = (page, id) => page.locator(`section#${id} .column`).evaluateAll(
  cols => cols.map(c => {
    const boxes = [...c.children].filter(e => e.textContent.trim() || e.querySelector('img')).map(e => e.getBoundingClientRect());
    return (boxes[0].top + boxes.at(-1).bottom) / 2;
  }));

for (const id of ['blank-above', 'picture'])
  test(`a short column is centred: ${id}`, async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto('lecture.html');
    const [a, b] = await middles(page, id);
    expect(Math.abs(a - b)).toBeLessThan(12);
  });

test('two columns of text line up at the top', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await page.goto('lecture.html');
  const [a, b] = await page.locator('section#texts .column strong').evaluateAll(
    els => els.map(e => e.getBoundingClientRect().top));
  expect(a).toBeCloseTo(b, 0);
});

test('titles repeated from slide to slide appear once', async ({ page }) => {
  await page.goto('lecture.html');
  const titles = await page.locator('main h2').allTextContents();
  expect(titles.slice(-3)).toEqual(['Repeated title', 'Next title', 'Title on both']);
  // Quarto 2 makes its contents list before the filter runs.
  if (!process.env.DECKS) await expect(page.locator('#TOC a', { hasText: 'Repeated title' })).toHaveCount(1);
  for (const id of ['second', 'third', 'blank']) await expect(page.locator(`#${id}`)).toHaveCount(1);
});

test('a picture or embed with no description is named after its caption or section', async ({ page }) => {
  await page.goto('lecture.html');
  const section = page.locator('section#undescribed');
  expect(await section.locator('img').evaluateAll(els => els.map(e => e.alt)))
    .toEqual(['Undescribed things', 'A described picture', 'A caption']);
  await expect(section.locator('iframe')).toHaveAttribute('title', 'Undescribed things');
});

// Quarto 2 can't tell the filter how big a picture is, so there they all load with the page.
if (!process.env.DECKS) test('pictures wait to be scrolled to, and their space is kept until then', async ({ page }) => {
  let load;
  const allowed = new Promise(resolve => load = resolve);
  await page.route('**/*.{png,svg}', async route => { await allowed; await route.continue(); });
  await page.goto('lecture.html', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('main img[loading="lazy"]')).toHaveCount(10);
  const pictures = page.locator('main img[style*="aspect-ratio"]');
  const sizes = () => pictures.evaluateAll(els => els.map(e => [e.offsetWidth, e.offsetHeight]));
  const before = await sizes();
  load();
  await pictures.evaluateAll(els => Promise.all(els.map(e => { e.loading = 'eager'; return e.decode(); })));
  expect(await sizes()).toEqual(before);
  const shapes = await pictures.evaluateAll(els => els.map(e => [e.src.endsWith('.svg') ? 60 / 40 : 485 / 491, e.clientWidth / e.clientHeight]));
  for (const [own, shape] of shapes) expect(Math.abs(shape - own)).toBeLessThan(0.02);
  expect(await page.locator('main img[src="drawing-with-size.svg"]').evaluate(e => e.offsetWidth)).toBe(160);
});

for (const [address, waits] of [['lecture.html', true], ['lecture.html#pictures', false]]) {
  test(`formulas far down wait for the first screen, unless it is not the top: ${address}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 100 });
    await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => {
      // A theme can correct each formula once KaTeX has drawn it.
      const render = katex.render;
      katex.render = (tex, el, options) => {
        render(tex, el, options);
        el.querySelector('.katex')?.classList.add('corrected');
      };
      requestAnimationFrame(() => window.waiting = document.querySelectorAll('.math:not(:has(.katex))').length);
    }));
    await page.goto(address);
    expect(await page.evaluate(() => window.waiting > 0)).toBe(waits);
    await expect(page.locator('.math:not(:has(.corrected))')).toHaveCount(0);
  });
}

test('a page is fetched once the pointer rests on its link', async ({ page }) => {
  await page.goto('lecture.html');
  const asked = [];
  await page.route('**/{next,passed}.html', route => {
    asked.push(route.request().url().split('/').pop());
    return route.fulfill({ body: '' });
  });
  await page.evaluate(() => {
    for (const name of ['passed', 'next']) document.body.insertAdjacentHTML('afterbegin',
      `<a id="${name}" href="${name}.html" style="position: fixed; z-index: 9999; top: 0; left: ${name === 'next' ? 200 : 0}px">${name}</a>`);
    document.querySelector('#passed').dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' }));
    document.body.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType: 'mouse' }));
  });
  await page.locator('#next').hover();
  await expect.poll(() => asked).toEqual(['next.html']);
});

test('pictures far down load once the page has, without scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 100 });
  await page.goto('lecture.html');
  await expect.poll(() => page.evaluate(() =>
    [...document.querySelectorAll('main img')].filter(img => !img.complete || !img.naturalWidth).length)).toBe(0);
});

// Safari and Firefox print without the pictures that are still waiting.
test('printing from the keyboard loads every picture first', async ({ page }) => {
  await page.route('**/*.{png,svg}', async route => { await new Promise(resolve => setTimeout(resolve, 300)); await route.continue(); });
  await page.goto('lecture.html');
  await page.evaluate(() => window.print = () => {
    window.printed = [...document.images].filter(img => !img.complete || !img.naturalWidth).length;
  });
  await page.keyboard.press('ControlOrMeta+p');
  await expect.poll(() => page.evaluate(() => window.printed)).toBe(0);
});

test('a picture whose size is not known loads with the page', async ({ page }) => {
  await page.goto('lecture.html');
  await expect(page.locator('section#pictures img[src$=".svg"]').last()).not.toHaveAttribute('loading');
});

test('a hidden answer opens from the keyboard', async ({ page }) => {
  await page.goto('lecture.html');
  const header = page.locator('section#hidden-answer .callout-header');
  await expect(header).toHaveRole('button');
  await header.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByText('Forty-two.')).toBeVisible();
});

test('only things that scroll take the keyboard', async ({ page }) => {
  const table = page.locator('section#wide-things table');
  await page.setViewportSize(PHONE);
  await page.goto('lecture.html');
  await expect(table).toHaveAttribute('tabindex', '0');
  await page.setViewportSize(DESKTOP);
  await page.reload();
  await expect(page.locator('#hidden-answer .callout-header')).toHaveAttribute('tabindex', '0');
  await expect(table).not.toHaveAttribute('tabindex');
});

test('a formula is measured once its font has arrived', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.addInitScript(() => addEventListener('load', () => document.querySelector('main').insertAdjacentHTML('beforeend',
    '<p id="late" style="font: 20px KaTeX_Fraktur, monospace; width: 180px; white-space: nowrap; overflow-x: auto">iiiiiiiiiiiiiiiiiiii</p>'), true));
  await page.goto('lecture.html');
  await expect(page.locator('section#wide-things table')).toHaveAttribute('tabindex', '0');
  expect(await page.locator('#late').evaluate(async el => { await document.fonts.ready; return el.scrollWidth > el.clientWidth; })).toBe(false);
  await expect(page.locator('#late')).not.toHaveAttribute('tabindex');
});

test('a blank corner is not a table heading', async ({ page }) => {
  await page.goto('lecture.html');
  await expect(page.locator('section#corner').getByRole('columnheader')).toHaveCount(2);
});

// Quarto removes an empty "# References" at the end only if nothing is in it.
test('nothing is added to the last section', async ({ page }) => {
  await page.goto('lecture.html');
  await expect(page.locator('main section script')).toHaveCount(0);
});

for (const colorScheme of ['light', 'dark'])
  test.describe(colorScheme, () => {
    test.use({ colorScheme });

    test('words can be read against what is behind them', async ({ page }) => {
      await page.goto('lecture.html');
      const faint = await page.evaluate(() => {
        const channels = color => (color.match(/[\d.]+/g) || []).map(Number);
        const luminance = rgb => rgb.slice(0, 3)
          .map(c => (c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
          .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
        const behind = el => {
          const layers = [];
          for (; el; el = el.parentElement) {
            const [r, g, b, a = 1] = channels(getComputedStyle(el).backgroundColor);
            if (a) layers.push([r, g, b, a]);
            if (a === 1) break;
          }
          return layers.reverse().reduce((under, [r, g, b, a]) => [r, g, b].map((c, i) => c * a + under[i] * (1 - a)), [255, 255, 255]);
        };
        return [...document.querySelectorAll('body *')]
          .filter(el => el.checkVisibility() && [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()))
          .map(el => {
            const [a, b] = [luminance(channels(getComputedStyle(el).color)), luminance(behind(el))].sort((x, y) => y - x);
            return { text: el.textContent.trim().slice(0, 30), contrast: (a + 0.05) / (b + 0.05) };
          })
          .filter(({ contrast }) => contrast < 4.5);
      });
      expect(faint).toEqual([]);
    });

    test('the current section stands out in the list of contents', async ({ page }) => {
      await page.goto('lecture.html');
      const colour = (selector, property) => page.locator(selector).first()
        .evaluate((el, property) => getComputedStyle(el)[property], property);
      const link = await colour('main .citation a', 'color');
      await expect(page.locator('#TOC a.active').first()).toBeVisible();
      expect(await colour('#TOC a.active', 'color')).toBe(link);
      expect(await colour('#TOC a.active', 'borderLeftColor')).toBe(link);
    });

    test('a citation is marked by more than its colour', async ({ page }) => {
      await page.goto('lecture.html');
      await expect(page.locator('main .citation a')).toHaveCSS('text-decoration-line', 'underline');
    });

    // Quarto 1.10 makes it a link; later versions, a button.
    for (const tag of ['button', 'a']) {
      test(`the light/dark button is in the corner with its icon in the middle, as a <${tag}>`, async ({ page }) => {
        await page.goto('lecture.html');
        const button = page.locator('.quarto-color-scheme-toggle.top-right');
        await expect(button).toBeVisible();
        await button.evaluate((el, tag) => {
          const same = document.createElement(tag);
          same.className = el.className;
          same.innerHTML = el.innerHTML;
          el.replaceWith(same);
        }, tag);
        const [outer, inner] = [await button.boundingBox(), await button.locator('.bi').boundingBox()];
        expect(outer.y).toBeLessThan(20);
        expect(outer.x + outer.width).toBeGreaterThan(page.viewportSize().width - 40);
        expect(Math.abs(outer.x + outer.width / 2 - inner.x - inner.width / 2)).toBeLessThan(1);
        expect(Math.abs(outer.y + outer.height / 2 - inner.y - inner.height / 2)).toBeLessThan(1);
      });
    }
  });

// A website's header, which only a phone shows, as tall as the page's name in it.
for (const lines of [1, 3])
  test(`the light/dark button is level with the search in a header of ${lines} lines`, async ({ page }) => {
    await page.route('**/lecture.html', async route => {
      const response = await route.fetch();
      await route.fulfill({ response, body: (await response.text()).replace(/<body[^>]*>/, `$&
        <style>#quarto-header > nav { padding: 0 1em; } @media (min-width: 992px) { .quarto-secondary-nav { display: none; } }</style>
        <header id="quarto-header" class="fixed-top"><nav class="quarto-secondary-nav"><div class="container-fluid d-flex">
          <nav class="quarto-page-breadcrumbs flex-grow-1">${'Module<br>'.repeat(lines)}</nav>
          <button class="btn quarto-search-button"><i class="bi bi-search"></i></button>
        </div></nav></header>`) });
    });
    await page.setViewportSize(PHONE);
    await page.goto('lecture.html');
    const button = page.locator('.quarto-color-scheme-toggle.top-right');
    const middle = async locator => { const box = await locator.boundingBox(); return box.y + box.height / 2; };
    const search = page.locator('.quarto-search-button');
    expect(Math.abs(await middle(button) - await middle(page.locator('.quarto-secondary-nav')))).toBeLessThan(1.5);
    expect(Math.abs(await middle(button) - await middle(search))).toBeLessThan(1.5);
    const [left, right] = [await search.boundingBox(), await button.boundingBox()];
    expect(right.x - left.x - left.width).toBeGreaterThan(10);
    expect(right.x + right.width).toBeLessThan(PHONE.width - 5);

    await page.setViewportSize(DESKTOP);
    await expect(button).toBeVisible();
    expect((await button.boundingBox()).y).toBeLessThan(20);
  });

test('pictures on a dark page are off-white until pointed at', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('lecture.html');
  const picture = page.locator('section#picture img');
  await expect(picture).toHaveCSS('filter', 'brightness(0.92) sepia(0.14)');
  await picture.hover();
  await expect(picture).toHaveCSS('filter', 'none');

  await page.emulateMedia({ colorScheme: 'light' });
  await page.reload();
  await expect(picture).toHaveCSS('filter', 'none');
});
