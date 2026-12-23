// Every no-scroll lesson on Chromebook-sized windows. A teacher opens each screen, and each one fits with nothing to
// scroll. Then a student goes from the first screen to "Sent!". Lessons with screens for one kind of robot or sensor
// are walked once for each kind. Distance Detector's own test is simple_lesson.js.
// Run: node tests/apps_script_app/serve.js dist/apps-script 5055  then  node tests/browser/simple_all.js [lesson ids, or all] [screenshot folder]
const assert = require('assert'), path = require('path');
const { chromium } = require('playwright');
const { DATA, SCREENS } = require('../apps_script_app/fake_google').makeWorld(path.join(__dirname, '../../dist/apps-script')).g;
const ids = !process.argv[2] || process.argv[2] === 'all' ? Object.keys(SCREENS) : process.argv[2].split(','), shots = process.argv[3] || '';
const H = 'http://localhost:5055', flat = (h) => String(h).replace(/<[^>]+>/g, '').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
(async () => {
  const b = await chromium.launch(), problems = [];
  const measure = (p) => p.evaluate(() => {
    const out = [], mid = document.querySelector('.sl-mid').getBoundingClientRect(), nav = document.querySelector('.sl-nav').getBoundingClientRect(), doc = document.documentElement;
    if (doc.scrollHeight > innerHeight || doc.scrollWidth > innerWidth || nav.bottom > innerHeight) out.push(`the page is ${doc.scrollWidth}x${doc.scrollHeight}`);
    [...document.querySelectorAll('.sl-mid *')].forEach((x) => {
      const q = x.getBoundingClientRect();
      if (q.height && q.width && !x.parentElement.closest('svg') && (q.bottom > mid.bottom + 8 || q.right > innerWidth)) out.push(`${x.tagName}.${x.className.baseVal === undefined ? x.className : 'svg'} is ${Math.round(q.bottom - mid.bottom)} too low`);
    });
    document.querySelectorAll('.sl-code pre').forEach((x) => { if (x.scrollWidth > x.clientWidth + 1 || x.scrollHeight > x.clientHeight + 1) out.push(`code is cut: ${x.scrollWidth}/${x.clientWidth}x${x.scrollHeight}/${x.clientHeight}`); });
    document.querySelectorAll('.sl-mid img').forEach((x) => { if (x.complete && !x.naturalWidth) out.push('a picture is broken'); });
    return out.slice(0, 3);
  });
  const fit = async (p, where) => { const r = await measure(p); if (r.length) problems.push(`${where}: ${r.join('; ')}`); };

  async function lesson(LID) {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 600 } }), p = await ctx.newPage(); p.setDefaultTimeout(6000);
    p.on('pageerror', (e) => problems.push(`${LID}: ${e.message}`));
    const run = async (as, fn, args) => (await (await p.request.post(H + '/__run', { data: JSON.stringify({ fn, args, as }) })).json()).value;
    const teach = async (fn, args) => (await run('teacher@school.org', 'api', ['/api/run', JSON.stringify({ fn, args })])).body.value;
    const open = async (as, at) => { await p.goto(`${H}/exec?as=${as}&p=${encodeURIComponent(at)}`); await p.waitForSelector('#sl-h'); };
    // the teacher's look at every screen, on two window sizes
    await open('teacher@school.org', `/lessons/${LID}/simple`);
    const all = await p.$$eval('#sl-jump option', (o) => o.map((x) => x.value));
    for (const id of all) {
      await p.setViewportSize({ width: 1366, height: 600 }); await p.selectOption('#sl-jump', id);
      await fit(p, `${LID} ${id} at 1366x600`);
      if (shots) await p.addStyleTag({ content: '*, *::before { animation: none !important; transition: none !important; }' });
      if (shots && /^s|addon|parts/.test(id)) await p.screenshot({ path: `${shots}/${LID}-${id}.png` });
      await p.click('#help-ask'); const pop = await p.$eval('.sl-pop', (x) => { const r = x.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight && x.scrollHeight <= x.clientHeight + 1; });
      if (!pop) problems.push(`${LID} ${id}: the help box does not fit`);
      await p.setViewportSize({ width: 1280, height: 600 }); await p.selectOption('#sl-jump', id); await fit(p, `${LID} ${id} at 1280x600`);
    }
    // a student, once for each kind of robot or sensor
    const kinds = SCREENS[LID].steps.some((s) => s.some((c) => c.when)) ? [0, 1] : [0];
    let walked = 0;
    for (const kind of kinds) {
      const KID = `kid${kind}-${LID}-${Date.now()}@students.school.org`, seen = new Set();
      const cls = await teach('createClass', [`P ${LID} ${kind}`, 'g7']); await run(KID, 'joinClass', [cls.code, 'Kim L.']); await teach('setSimple', [cls.id, '*', true]);
      await p.request.get(H + '/__advance?ms=90000');
      await open(KID, '/lessons/' + LID);
      for (let guard = 0; guard < 150; guard++) {
        const t = await p.textContent('#sl-h'), where = await p.textContent('#sl-where'), at = await p.evaluate(() => document.querySelector('#sl-fill').style.width + document.querySelector('#sl-h').textContent + document.querySelector('.sl-mid').textContent.length);
        await fit(p, `${LID} (student ${kind}) ${where}: ${t}`); walked++;
        const has = async (sel) => (await p.locator(sel).count()) > 0;
        if (await has('#sl-send')) { if (await has('#sp-solo')) await p.check('#sp-solo'); await p.click('#sl-send'); await p.waitForFunction(() => /Sent/.test(document.querySelector('#sl-h').textContent)); await fit(p, LID + ' sent'); break; }
        if (await has('[data-need]')) for (const x of await p.locator('[data-need]').all()) await x.check();
        else if (/^Quiz \d/.test(where)) await p.click(`.sl-choice[data-k="${DATA.lessons[LID].quiz[+where.split(' ')[1] - 1].answer}"]`);
        else if (await has('.sl-tile')) await p.click(`.sl-tile[data-k="${kind}"]`);
        else if (await has('#sl-num')) await p.fill('#sl-num', (await has('.sl-number.words')) ? 'Robo Max' : '12');
        else if (await has('#sl-text')) { await p.focus('#sl-text'); await p.keyboard.type(' beeps.'); }
        else if (await has('#sl-share')) await p.fill('#sl-share', 'https://makecode.microbit.org/_Kim123abc');
        else if (await has('.sl-choice')) {
          const n = await p.locator('.sl-choice').count();
          if (!(await has('#sl-hint'))) await p.click(`.sl-choice[data-k="${Math.min(LID === 'dc-robot' ? 1 - kind : kind, n - 1)}"]`);        // no wrong answer
          else for (let k = n - 1; k >= 0 && !(await has('.sl-choice.yes')); k--) { await p.click(`.sl-choice[data-k="${k}"]`); await fit(p, `${LID} ${t} (hint)`); }
        }
        assert.ok(!(await has('#sl-next.locked')), `${LID} ${where} ${t}: Next is still locked`);
        const card = SCREENS[LID].steps.flat().find((c) => c.when && flat(c.title) === t); if (card) seen.add(t);
        await p.click('#sl-next');
        await p.waitForFunction((x) => document.querySelector('#sl-fill').style.width + document.querySelector('#sl-h').textContent + document.querySelector('.sl-mid').textContent.length !== x, at)
          .catch(async () => { throw new Error(`${LID} ${where} ${t}: did not move on: ${await p.textContent('#sl-msg')}`); });
      }
      const work = await run('teacher@school.org', 'reviewWork', [KID, LID]);
      assert.strictEqual(work.checks.steps_done, DATA.lessons[LID].build.length, LID + ': every step is saved');
    }
    await ctx.close();
    console.log(`${LID}: ${all.length} screens fit, ${walked} walked`);
  }
  const todo = ids.slice();
  await Promise.all([0, 1, 2].map(async () => { while (todo.length) { const id = todo.shift(); await lesson(id).catch((e) => problems.push(`${id}: ${String(e.message).split('\n')[0]}`)); } }));
  await b.close();
  if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
  console.log('simple_all ok');
})();
