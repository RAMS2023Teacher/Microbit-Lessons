// The starter robot step in Servo Motors and DC Motors shows the teacher's two photos, with no book and no tape.
//   node tests/browser/chassis_step.js [folder for screenshots]   (serve.js running with IFRAME=1 on port 5055)
const { chromium } = require('playwright');
const assert = require('assert');
(async () => {
  const out = process.argv[2], b = await chromium.launch();
  const errs = [];
  const T = 'http://localhost:5055/exec';
  for (const [width, tag] of [[1280, 'wide'], [390, 'phone']]) {
    const p = await (await b.newContext({ viewport: { width, height: 1000 }, deviceScaleFactor: out ? 2 : 1 })).newPage();
    p.on('pageerror', (e) => errs.push(e.message));
    const fr = () => p.frames().find((x) => x.url().includes('127.0.0.1'));
    for (const [lesson, step, word, mounts] of [['servo-robot', 2, 'servo', 2], ['dc-robot', 3, 'motor', 3]]) {
      await p.goto(`${T}?as=teacher@school.org&p=${encodeURIComponent('/lessons/' + lesson)}`); await p.waitForTimeout(1500);
      await fr().evaluate(() => { for (let i = 0; i < 20; i++) try { localStorage.setItem('ml-lesson-tour-' + i, '1'); } catch (e) {} });
      // the parts list on the first page names the plate, the pins and the pin remover
      const need = await fr().textContent('#need-box');
      assert.match(need, /VEX 4x12 plate, 2x1 pins and a pin remover/, lesson);
      assert.ok(!/\bbook\b|\btape\b/i.test(need), lesson + ': no book or tape in the parts list');
      await fr().click('.stage[data-stage="build"]'); await p.waitForTimeout(400);
      await fr().click(`.step-dots button[data-step="${step}"]`); await p.waitForTimeout(1200);
      const text = await fr().textContent('body');
      assert.match(text, /Build your starter robot/, lesson);
      assert.match(text, /pin remover/, lesson);
      assert.ok(text.includes(word), lesson);
      const pics = await fr().$$eval('.vz-photos .photo-card img', (a) => a.map((i) => ({ w: i.naturalWidth, shown: i.getBoundingClientRect().width, alt: i.alt, right: i.getBoundingClientRect().right })));
      assert.strictEqual(pics.length, 2, lesson + ': two photos');
      for (const x of pics) assert.ok(x.w === 720 && x.shown > 120 && x.alt.length > 20 && x.right <= width + 1, lesson + ' ' + JSON.stringify(x));
      assert.strictEqual(await fr().locator('.mount-card').count(), mounts, lesson + ': mount cards');
      // the starter robot carries its board and batteries, and the step is short: one thing to do, the rest folded away
      assert.match(await fr().locator('.mount-card').allInnerTexts().then((x) => x.join(' ')), /board mount[\s\S]*Battery pack mount/i, lesson);
      assert.match(await fr().innerText('.box-new p.do-now'), /^Pin all four mounts on, the way your teacher shows\./, lesson);
      assert.strictEqual(await fr().locator('.box-new > p').count(), 1, lesson + ': only the action shows');
      assert.ok(!(await fr().locator('.tell-more-text').isVisible()), lesson + ': the idea is folded');
      await fr().click('.tell-more summary'); assert.ok(await fr().locator('.tell-more-text').isVisible(), lesson + ': one tap opens it');
      assert.match(await fr().innerText('.tell-more-text'), /starter robot/, lesson);
      await fr().click('.tell-more summary');
      assert.match(await fr().locator('.step-video').innerText(), /How to build your starter robot/, lesson + ': the teacher\'s build video');
      assert.ok(await fr().evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), lesson + ' ' + tag + ': nothing sticks out sideways');
      if (out) await p.screenshot({ path: `${out}/${lesson}-${tag}.png`, fullPage: true });
    }
    await p.close();
  }
  assert.deepStrictEqual(errs, []);
  console.log('chassis step ok: 2 photos in both lessons, wide and phone');
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
