// The code box says what it is for, and its Copy buttons only copy what the student should add.
//   new program: "Copy all"            add lines: gray lines + a Copy button on each run of yellow lines, no "Copy all"
//   replace: "Copy all" + yellow lines  checkpoint: no button in the box, a "copy the whole program" link under it
//   extensions (Ship it): only the new lines can be copied, and "Where it goes" stands out
// Run: IFRAME=1 node tests/apps_script_app/serve.js dist/apps-script  then  node tests/browser/code_box.js [screenshot folder]
const assert = require('assert');
const path = require('path');
const { chromium } = require('playwright');
const shots = process.argv[2] || '';
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1366, height: 1100 } });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const H = 'http://localhost:5055', T = H + '/exec', fr = () => p.frames().find((x) => x.url().includes('127.0.0.1'));
  const run = async (as, fn, args) => (await (await p.request.post(H + '/__run', { data: JSON.stringify({ fn, args, as }) })).json()).value;
  const TEACH = 'teacher@school.org';
  const D = require('../apps_script_app/fake_google').makeWorld(path.resolve(__dirname, '../../dist/apps-script')).g.DATA;
  await run(TEACH, 'setup', []);
  const open = async (lesson, step) => {
    await p.goto(`${T}?as=${TEACH}&p=${encodeURIComponent('/lessons/' + lesson)}`); await p.waitForTimeout(1500);
    await fr().evaluate(() => { for (let i = 0; i < 20; i++) try { localStorage.setItem('ml-lesson-tour-' + i, '1'); } catch (e) { /* fine */ } });
    await fr().click('.stage[data-stage="build"]'); await p.waitForTimeout(400);
    await fr().click(`.step-dots button[data-step="${step}"]`); await p.waitForTimeout(700);
  };
  const shot = async (name) => { if (shots) await fr().locator('.code-note').first().evaluate((n) => n.scrollIntoView({ block: 'start' })).then(() => p.waitForTimeout(200)).then(() => fr().locator('.panel').first().screenshot({ path: `${shots}/code-${name}.png` })); };
  const clip = async () => { await p.waitForTimeout(150); return p.evaluate(() => navigator.clipboard.readText()); };   // the app's own frame may not read the clipboard
  const step = (lesson, i) => D.lessons[lesson].build[i];

  // every step with code says what its code is for
  Object.values(D.lessons).forEach((L) => L.build.forEach((s, i) => {
    if (s.code || s.blocks) assert.ok(['new', 'add', 'replace', 'check'].includes(s.code_is), `${L.id} step ${i + 1} has code_is`);
    if (s.code_is === 'add') assert.ok(s.new.length, `${L.id} step ${i + 1}: "add" has new lines`);
  }));

  // a new program: type every line, and Copy all copies all of it
  await open('reaction-game', 2);
  assert.strictEqual(step('reaction-game', 2).code_is, 'new');
  assert.match(await fr().textContent('.code-note'), /A new program\. Type every line\./);
  assert.strictEqual(await fr().locator('.code-box .ln.new, .code-box .ln.old, .code-box .copy-part').count(), 0);
  await fr().click('.code-box .copy-all');
  assert.strictEqual(await clip(), step('reaction-game', 2).code);
  await shot('1-new');

  // add lines: the lines they already have are gray, each run of new lines has its own Copy, and there is no Copy all
  await open('reaction-game', 3);
  const S = step('reaction-game', 3), src = S.code.split('\n');
  assert.strictEqual(S.code_is, 'add'); assert.strictEqual(S.new.join(), '3,4,5,6');
  assert.match(await fr().textContent('.code-note'), /Add only the yellow lines\. The gray lines are already in your code\./);
  assert.strictEqual(await fr().locator('.code-box .copy-all').count(), 0, 'no way to copy the whole box');
  assert.strictEqual(await fr().locator('.code-box .ln.new').count(), 4);
  assert.strictEqual(await fr().locator('.code-box .ln.old').count(), src.length - 4);
  assert.strictEqual(await fr().locator('.code-box .copy-part').count(), 1);
  await fr().click('.code-box .copy-part');
  assert.strictEqual(await clip(), src.slice(2, 6).join('\n'), 'only the new lines are copied');
  assert.match(await fr().textContent('.code-box .copy-part'), /Copied/);
  const colors = await fr().evaluate(() => [getComputedStyle(document.querySelector('.code-box .ln.old')).color, getComputedStyle(document.querySelector('.code-box .ln.new')).color]);
  assert.notStrictEqual(colors[0], colors[1], 'old lines are grayed');
  await shot('2-add');

  // two separate runs of new lines: two buttons, each copies its own run
  await open('heartbeat-monitor', 7);
  const HB = step('heartbeat-monitor', 7).code.split('\n');
  assert.strictEqual(step('heartbeat-monitor', 7).new.join(), '2,7,10,11');
  assert.strictEqual(await fr().locator('.code-box .copy-part').count(), 3);
  await fr().locator('.code-box .copy-part').nth(2).click();
  assert.strictEqual(await clip(), HB.slice(9, 11).join('\n'));
  await shot('3-add-runs');

  // a program that replaces theirs: Copy all is back, and the yellow lines are "the new idea"
  await open('heartbeat-monitor', 9);
  assert.match(await fr().textContent('.code-note'), /This replaces your whole program\. The yellow lines are the new idea\./);
  assert.strictEqual(await fr().locator('.code-box .copy-all').count(), 1);
  assert.strictEqual(await fr().locator('.code-box .copy-part, .code-box .ln.old').count(), 0);
  assert.ok(await fr().locator('.code-box .ln.new').count() > 5);
  await shot('4-replace');

  // new lines with nothing around them: the step says where they go
  await open('traffic-light', 6);
  assert.match(await fr().textContent('.code-note'), /Yellow lines to add to your program\. The step tells you where they go\./);
  assert.strictEqual(await fr().locator('.code-box .copy-all').count(), 0);
  assert.strictEqual(await fr().locator('.code-box .copy-part').count(), 1);
  await shot('5-piece');

  // a checkpoint: compare, with a quiet way out for a program that can't be fixed
  await open('name-badge', 9);
  assert.match(await fr().textContent('.code-note'), /Checkpoint\. Compare this with your program, line by line\./);
  assert.strictEqual(await fr().locator('.code-box .copy').count(), 0);
  await fr().click('.code-rescue .copy');
  assert.strictEqual(await clip(), step('name-badge', 9).code);
  await shot('6-check');

  // Ship it: an extension's code is new code to place, and "Where it goes" stands out
  await fr().click('.stage[data-stage="ship"]'); await p.waitForTimeout(600);
  await fr().locator('details.ext').first().evaluate((x) => { x.open = true; });
  const ext = fr().locator('details.ext').first();
  assert.match(await ext.locator('.code-where').textContent(), /Where it goes:/);
  assert.strictEqual(await ext.locator('.code-box .copy-all').count(), 0);
  assert.ok(await ext.locator('.code-box .copy-part').count() >= 1);
  if (shots) await ext.screenshot({ path: `${shots}/code-7-extension.png` });

  // 6th grade (Blocks): the same sentence, about glowing blocks
  const g6 = Object.values(D.lessons).find((L) => L.course === 'g6' && L.build.some((s) => s.blocks && s.code_is === 'add'));
  await open(g6.id, g6.build.findIndex((s) => s.blocks && s.code_is === 'add'));
  assert.match(await fr().textContent('.code-note'), /Add only the glowing blocks\. The other blocks are already in your code\./);
  await shot('8-blocks');

  assert.deepStrictEqual(errs, []);
  console.log('code box checks passed');
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
