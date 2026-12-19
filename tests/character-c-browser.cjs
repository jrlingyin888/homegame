const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');

const root = path.join(__dirname, '..');
const release = name => pathToFileURL(path.join(root, 'release', name + '.html')).href;

(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_BIN || undefined,
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader']
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1180, height: 870 }, reducedMotion: 'reduce', offline: true });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(release('小满 C 版动作预览'));
    const stage = page.locator('#clip-stage[data-ready]');
    await stage.waitFor();
    const clips = page.locator('[data-clip]:enabled');
    assert.equal(await clips.count(), 20);
    await page.locator('#clip-closeup').click();
    assert.equal(await page.locator('#clip-closeup').getAttribute('aria-pressed'), 'true');
    if (process.env.C_SCREENSHOTS) {
      await page.waitForTimeout(250);
      await stage.screenshot({ path: path.join(root, 'preview/xiaoman-c-closeup.png') });
    }
    const seek = page.locator('#clip-timeline');
    for (const [name, seconds] of [['Walk', .42], ['Sow', .64], ['Stir', .84], ['SitIdle', .1], ['LieIdle', .1], ['GetUp', .80]]) {
      await page.locator('[data-clip="' + name + '"]').click();
      await seek.fill(String(seconds));
      await page.waitForFunction(time => document.querySelector('#clip-time').textContent.startsWith(time), seconds.toFixed(2));
      if (process.env.C_SCREENSHOTS && ['Sow', 'Stir', 'SitIdle', 'LieIdle'].includes(name)) {
        await stage.screenshot({ path: path.join(root, 'preview/xiaoman-c-' + name.toLowerCase() + '.png') });
      }
    }
    await page.locator('[data-view="right"]').click();
    await page.locator('#clip-speed').selectOption('0.5');
    await page.locator('#clip-play').click();
    await page.waitForFunction(() => document.querySelector('#clip-timeline').valueAsNumber > .85);
    assert.equal(await page.locator('#clip-closeup').getAttribute('aria-pressed'), 'false');
    await page.getByRole('link', { name: '到院子里试试这些动作' }).click();
    await page.locator('#yard[data-character="blender"]').waitFor();
    assert.equal(await page.locator('body').getAttribute('data-variant'), 'c');
    assert.deepEqual(errors, []);
    console.log('C preview passed offline: 20 clips, close-up, scrub, orbit, speed, and playable C model.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
