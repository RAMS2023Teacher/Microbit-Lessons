// The no-scroll Distance Detector on a Chromebook-sized window: every screen fits, and a student gets from the first
// screen to "Sent!" with wrong taps, a sensor plugged in the other way round, and "I'm stuck".
// Run: node tests/apps_script_app/serve.js dist/apps-script 5055  then  node tests/browser/simple_lesson.js [screenshot folder]
const assert = require('assert');
const { chromium } = require('playwright');
const shots = process.argv[2] || '';
(async () => {
  const b = await chromium.launch(), p = await (await b.newContext({ viewport: { width: 1366, height: 600 } })).newPage();
  p.setDefaultTimeout(6000);
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  const H = 'http://localhost:5055', KID = 'kim' + Date.now() + '@students.school.org', LID = 'distance-detector';
  const run = async (as, fn, args) => (await (await p.request.post(H + '/__run', { data: JSON.stringify({ fn, args, as }) })).json()).value;
  const teach = async (fn, args) => (await run('teacher@school.org', 'api', ['/api/run', JSON.stringify({ fn, args })])).body.value;
  const cls = await teach('createClass', ['Period ' + Date.now() % 1000, 'g7']);
  await run(KID, 'joinClass', [cls.code, 'Kim L.']); await run('pal' + KID, 'joinClass', [cls.code, 'Pal B.']);
  await teach('setSimple', [cls.id, LID, true]);
  await p.request.get(H + '/__advance?ms=90000');
  const open = async (as, path) => { await p.goto(`${H}/exec?as=${as}&p=${encodeURIComponent(path)}`); await p.waitForSelector('#sl-h'); };
  const title = () => p.textContent('#sl-h');
  const fits = async (where) => {
    const r = await p.evaluate(() => ({ h: document.documentElement.scrollHeight, w: document.documentElement.scrollWidth, vh: innerHeight, vw: innerWidth,
      nav: document.querySelector('.sl-nav').getBoundingClientRect().bottom, cut: [...document.querySelectorAll('.sl-code pre, .sl-pop')].some((x) => x.scrollWidth > x.clientWidth + 1 || x.scrollHeight > x.clientHeight + 1),
      hit: (() => { const m = document.querySelector('.sl-mid').getBoundingClientRect(); return [...document.querySelectorAll('.sl-mid *')].some((x) => { const q = x.getBoundingClientRect(); return q.height && q.bottom > m.bottom + 8; }); })() }));
    assert.ok(r.h <= r.vh && r.w <= r.vw && r.nav <= r.vh && !r.cut && !r.hit, `${where} does not fit: ${JSON.stringify(r)}`);
  };
  const seen = [];
  const next = async () => {
    const t = await title(), at = await p.evaluate(() => document.querySelector('#sl-fill').style.width);
    seen.push(t); await fits(t);
    if (shots) await p.screenshot({ path: `${shots}/${String(seen.length).padStart(2, '0')}.png` });
    assert.ok(!(await p.locator('#sl-next.locked').count()), t + ': Next is still locked');
    await p.click('#sl-next');
    await p.waitForFunction((x) => document.querySelector('#sl-fill').style.width !== x, at);
  };
  await open(KID, '/lessons/' + LID);
  await next();                                                       // mission
  assert.ok(await p.locator('#sl-next.locked').count(), 'parts first');
  for (const x of await p.locator('[data-need]').all()) await x.check();
  await next();
  assert.ok(await p.isVisible('#sl-partner select'), 'the partner list is on the screen'); await next();
  assert.ok(await p.locator('#partner-panel #partner-box').count(), 'and back in the menu');
  for (let guard = 0; guard < 60 && !/^Quiz/.test(await p.textContent('#sl-where')); guard++) {
    const t = await title();
    if (t === 'Which label is in row 26?') await p.click('.sl-choice[data-k="1"]');          // GND: the sensor is the other way round
    else if (await p.locator('.sl-choice').count()) {
      for (const k of [0, 1, 2]) {
        const c = p.locator(`.sl-choice[data-k="${k}"]`); if (!(await c.count())) continue;
        await c.click();
        if (await p.locator('.sl-choice.yes').count()) break;
        assert.match(await p.textContent('#sl-hint'), /hint/); await fits(t + ' (hint)');
      }
    } else if (await p.locator('#sl-num').count()) { assert.ok(await p.locator('#sl-next.locked').count()); await p.fill('#sl-num', '12'); }
    else if (t === 'Add the red wire') {
      assert.match(await p.textContent('.sl-lines'), /row 29/, 'the pictures and words follow the student\'s sensor');
      await p.click('#help-ask'); await fits('stuck'); await p.click('#sl-still'); await fits('partner'); await p.click('#sl-call');
      await p.waitForSelector('#sl-wait'); assert.strictEqual((await teach('helpList', [cls.id]))[0].note, t);
      await p.click('#sl-fixed'); await p.waitForTimeout(300); assert.strictEqual((await teach('helpList', [cls.id])).length, 0);
      await open(KID, '/lessons/' + LID); assert.strictEqual(await title(), t, 'reopening comes back to the same screen');
    }
    await next();
  }
  const A = [1, 2, 1, 1, 0];
  for (let i = 0; i < 5; i++) { await p.click('.sl-choice[data-k="3"]'); await next(); }        // fail it once
  assert.match(await title(), /Try again/); await fits('failed quiz'); await p.click('#sl-retry');
  for (let i = 0; i < 5; i++) { await p.click(`.sl-choice[data-k="${A[i]}"]`); await next(); }
  assert.match(await title(), /passed! 5 of 5/); await next();
  await p.click('.sl-tile[data-k="1"]'); await next(); await next();
  assert.ok(await p.locator('#sl-next.locked').count(), 'the starter alone is not an answer');
  await p.focus('#sl-text'); await p.keyboard.type('sounds an alarm.'); await next();
  await p.fill('#sl-share', 'https://makecode.microbit.org/_Kim123abc'); await next();
  await fits('send'); await p.click('#sl-send'); assert.match(await p.textContent('#sl-msg'), /partner/);
  await p.check('#sp-solo'); await p.click('#sl-send'); await p.waitForFunction(() => /Sent/.test(document.querySelector('#sl-h').textContent)); await fits('sent');
  if (shots) await p.screenshot({ path: `${shots}/99-sent.png` });
  const work = await run('teacher@school.org', 'reviewWork', [KID, LID]);
  assert.match(work.reflect[0].a, /my detector sounds an alarm/); assert.strictEqual(work.checks.steps_done, 9);
  await open('teacher@school.org', `/lessons/${LID}/simple`);           // the teacher can jump anywhere, on a smaller window too
  await p.setViewportSize({ width: 1280, height: 600 });
  for (const id of await p.$$eval('#sl-jump option', (o) => o.map((x) => x.value))) { await p.selectOption('#sl-jump', id); await fits('teacher ' + id); }
  assert.deepStrictEqual(errs, []);
  console.log('simple_lesson ok:', seen.length, 'screens walked');
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
