// 📖 🎬 Less reading, more help. On a lesson page:
//  * the lesson's words are marked in the text; tapping one opens a small card with its meaning (Escape closes it);
//  * the side has "Word cards" that turn over; a word used in its everyday meaning is not marked;
//  * every question has a "Start with: ..." button that begins the answer;
//  * the "Not working?" box starts closed;
//  * the teacher's intro video sits at the top of the home page's robot card;
//  * the teacher's how-to videos sit on the wiring steps they show (driver board and battery, DC motor, heartbeat
//    sensor, distance detector circuit);
//  * the two steps that connect the battery pack open with a big red safety box (batteries out, red and black never touch);
//  * starter videos stay hidden until the teacher ticks them on the Videos page; the teacher's own link comes first.
// Run: IFRAME=1 node tests/apps_script_app/serve.js dist/apps-script  then  node tests/browser/words_videos.js
const assert = require('assert');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1366, height: 1400 } })).newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.route(/youtube|ytimg|vimeo|drive\.google/, (r) => r.fulfill({ contentType: 'text/html', body: '<p>video</p>' }));   // no internet needed
  const H = 'http://localhost:5055', T = H + '/exec', fr = () => p.frames().find((x) => x.url().includes('127.0.0.1'));
  const run = async (as, fn, args) => { const r = await (await p.request.post(H + '/__run', { data: JSON.stringify({ fn, args, as }) })).json(); if (r.ok === false) throw new Error(fn + ': ' + r.error); return r.value; };
  const TEACH = 'teacher@school.org', KID = 'sam@students.school.org';
  await run(TEACH, 'setup', []);
  const cls = await run(TEACH, 'createClass', ['Period 3', 'g7']);
  await run(KID, 'joinClass', [cls.code, 'Sam K.']);
  const go = async (path, as) => {
    await p.goto(`${T}?as=${as || KID}&p=${encodeURIComponent(path)}`); await p.waitForTimeout(1500);
    await fr().evaluate(() => { for (let i = 0; i < 20; i++) try { localStorage.setItem('ml-lesson-tour-' + i, '1'); } catch (e) { /* fine */ } });
  };

  // ---- the teacher's intro video opens the "Build your robot" card on the home page
  await go('/'); let f0 = fr();
  assert.strictEqual(await f0.locator('#robot-card > *').nth(1).getAttribute('id'), 'robot-intro', 'the video comes first, right under the heading');
  assert.match(await f0.locator('#robot-intro').innerText(), /Watch first: Welcome to Maker Lab/);
  assert.strictEqual(await f0.locator('#robot-intro iframe').count(), 0, 'nothing loads until a student presses play');
  await f0.locator('#robot-intro .watch-play').click(); await p.waitForTimeout(400);
  assert.strictEqual(await f0.locator('#robot-intro iframe').getAttribute('src'), 'https://drive.google.com/file/d/1A5ApLP6W4-o_pG2XkSpgfz7LIDdlZgqJ/preview');
  // under the player: a link that opens the same video in Google Drive, for when it will not play inside the page
  const out0 = f0.locator('#robot-intro .video-open a');
  assert.strictEqual(await out0.getAttribute('href'), 'https://drive.google.com/file/d/1A5ApLP6W4-o_pG2XkSpgfz7LIDdlZgqJ/view'); assert.strictEqual(await out0.getAttribute('target'), '_blank');
  assert.match(await f0.locator('#robot-intro .video-open').innerText(), /Video not playing\? Open it in a new tab/);
  assert.ok(await f0.locator('#robot-intro iframe').getAttribute('title'));
  if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/home-intro-open.png' });
  await f0.locator('#robot-intro .watch-play').click(); await p.waitForTimeout(200);
  assert.strictEqual(await f0.locator('#robot-intro iframe').count(), 0, 'a second press closes it');
  if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/home-intro.png' });

  // ---- nothing to watch yet: starter videos are off until the teacher turns them on
  await go('/lessons/blink-an-led'); await go('/lessons/blink-an-led');
  let f = fr();
  assert.strictEqual(await f.locator('.watch-first').count(), 0, 'no videos before the teacher picks any');

  // ---- marked words on the mission, and the card with the meaning
  const marked = await f.locator('.goal .vocab-word').allInnerTexts();
  assert.ok(marked.length >= 4, 'words marked in the goal: ' + marked);
  assert.strictEqual(new Set(marked.map((w) => w.toLowerCase())).size, marked.length, 'each word is marked once');
  assert.strictEqual(await f.locator('code .vocab-word, pre .vocab-word, h1 .vocab-word, h2 .vocab-word, h3 .vocab-word, button .vocab-word').count(), 0, 'never inside code, headings or buttons');
  await f.locator('.goal .vocab-word', { hasText: /^circuit$/i }).click(); await p.waitForTimeout(200);
  assert.match(await f.locator('#vocab-pop').innerText(), /Circuit[\s\S]*A loop that electricity flows around\./);
  await p.keyboard.press('Escape'); await p.waitForTimeout(100);
  assert.strictEqual(await f.locator('#vocab-pop').count(), 0, 'Escape closes the card');
  await f.locator('.goal .vocab-word').first().click(); await p.waitForTimeout(150);
  await f.locator('h2').first().click(); await p.waitForTimeout(150);
  assert.strictEqual(await f.locator('#vocab-pop').count(), 0, 'a click somewhere else closes the card');

  // ---- word cards on the side turn over
  const cards = f.locator('#words-panel .word-card');
  assert.ok(await cards.count() >= 4 && await cards.count() <= 8, 'a handful of word cards');
  assert.deepStrictEqual(await cards.locator('b').allInnerTexts().then((x) => x.slice(0, 2)), ['Circuit', 'LED']);
  assert.strictEqual(await cards.nth(1).locator('.word-back').isVisible(), false);
  await cards.nth(1).click();
  assert.strictEqual(await cards.nth(1).getAttribute('aria-expanded'), 'true');
  assert.match(await cards.nth(1).locator('.word-back').innerText(), /tiny light/);
  await cards.nth(1).click();
  assert.strictEqual(await cards.nth(1).locator('.word-back').isVisible(), false);

  // ---- a build step: sentence starter, closed "Not working?" box, words marked once
  await go('/lessons/blink-an-led', TEACH); f = fr();
  await f.click('.stage[data-stage="build"]'); await p.waitForTimeout(400);
  await f.click('.step-dots button[data-step="5"]'); await p.waitForTimeout(1200);
  const starter = f.locator('#ask-starter');
  assert.match(await starter.innerText(), /Start with: .+\.\.\./);
  const box = f.locator('textarea').first();
  assert.strictEqual(await box.inputValue(), '');
  await starter.click();
  const begun = await box.inputValue();
  assert.ok(begun.length > 2 && !/\.\.\.$/.test(begun), 'the starter begins the answer: ' + begun);
  assert.strictEqual(await f.locator('details.box-stuck').count(), 1);
  assert.strictEqual(await f.locator('details.box-stuck').getAttribute('open'), null, '"Not working?" starts closed');
  assert.match(await f.locator('details.box-stuck summary').innerText(), /Not working\?.*\d+ things? to check/);
  await f.locator('details.box-stuck summary').click();
  assert.ok(await f.locator('details.box-stuck li').first().isVisible());
  const seen = (await f.locator('.vocab-word').evaluateAll((xs) => xs.filter((x) => x.offsetParent).map((x) => x.dataset.word)));
  assert.ok(seen.length >= 3 && new Set(seen).size === seen.length, 'each word marked once on the step: ' + seen);

  // ---- a word used in its everyday meaning is not marked ("Call it row A" is not calling a function)
  for (let n = 0; n < 6; n++) {
    await f.click(`.step-dots button[data-step="${n}"]`); await p.waitForTimeout(700);
    assert.strictEqual(await f.locator('.vocab-word[data-word="call"]').count(), 0, 'step ' + n);
  }

  // ---- the teacher's Videos page: tick one starter video, add an own link, save
  await go('/teacher/videos', TEACH); f = fr();
  assert.match(await f.locator('.video-how').innerText(), /none is shown to students until you turn it on/);
  assert.strictEqual(await f.locator('.vid-on:checked').count(), 0, 'all starter videos start off');
  const row = f.locator('.video-lesson', { hasText: 'Blink an LED' });
  assert.ok(await row.locator('.vid-on').count() >= 1);
  for (const a of await row.locator('a').evaluateAll((as) => as.map((x) => [x.href, x.target, x.rel]))) {
    assert.match(a[0], /^https:\/\/www\.youtube\.com\/(watch\?v=|shorts\/)[\w-]{11}$/); assert.strictEqual(a[1], '_blank'); assert.match(a[2], /noopener/);
  }
  await row.locator('.vid-on').first().check();
  assert.match(await f.locator('#vid-count').innerText(), /^1 of \d+ ticked/);
  await f.locator('#vid-go').click(); await p.waitForTimeout(900);
  await go('/lessons/blink-an-led'); f = fr();
  assert.strictEqual(await f.locator('.watch-first .watch-card').count(), 1, 'the ticked video shows to students');
  assert.strictEqual(await f.locator('.watch-first iframe').count(), 0, 'nothing loads until a student presses play');
  await f.locator('.watch-first .watch-card').first().click(); await p.waitForTimeout(500);
  assert.match(await f.locator('.watch-first iframe').getAttribute('src'), /^https:\/\/www\.youtube-nocookie\.com\/embed\/[\w-]{11}/);

  await go('/teacher/videos', TEACH); f = fr();
  assert.strictEqual(await f.locator('.vid-on:checked').count(), 1, 'the tick is remembered');
  await f.locator('.video-lesson', { hasText: 'Blink an LED' }).locator('.vid').fill('https://vimeo.com/123456789/abcdef1234?share=copy');   // an unlisted Vimeo video, as its Share button gives it
  await f.locator('#vid-go').click(); await p.waitForTimeout(900);
  await go('/lessons/blink-an-led'); f = fr();
  assert.strictEqual(await f.locator('.watch-first .watch-card').count(), 2);
  assert.match(await f.locator('.watch-first .watch-card').first().innerText(), /teacher/i, 'the teacher\'s own video comes first');
  await f.locator('.watch-first .watch-card').first().click(); await p.waitForTimeout(500);
  assert.strictEqual(await f.locator('.watch-first iframe').first().getAttribute('src'), 'https://player.vimeo.com/video/123456789?h=abcdef1234&dnt=1', 'a pasted Vimeo link plays in Vimeo\'s player');
  assert.strictEqual(await f.locator('.watch-first .video-open a').getAttribute('href'), 'https://vimeo.com/123456789/abcdef1234?share=copy', 'with a link to open it in a new tab');

  // ---- untick all: back to only the teacher's video
  await go('/teacher/videos', TEACH); f = fr();
  await f.locator('#vid-none').click(); await f.locator('#vid-go').click(); await p.waitForTimeout(900);
  await go('/lessons/blink-an-led'); f = fr();
  assert.strictEqual(await f.locator('.watch-first .watch-card').count(), 1);

  // ---- the teacher's how-to videos sit on the wiring steps they show, above the wiring list
  const HOW = { board: ['How to connect the motor driver board and the battery', '1HuO3UGS6HNZ9Bp2jVL5uKZvW3JKtCTRa'], dc: ['How to add a DC motor', '1JDyMZrNffXmWifKKLwLBEkK0w1y5jSbc'],
                pulse: ['How to attach the heartbeat sensor', '1I_rsZwo90GtnRHC1yjCOBqhmuGFDpYVM'], dist: ['How to build the distance detector circuit', '1XCll6Gr3bFgPJ6mU5pwy6VJw2iXSVvbv'],
                robot: ['How to build your starter robot', '1aYaYkEtRrdjblf7bukowIUL7Q3_O0Cqe'] };
  const WHERE = { 'servo-robot': { 'Plug in the servos': ['board'], 'Build your starter robot': ['robot'] }, 'dc-robot': { 'Connect the motors and the battery': ['board', 'dc'], 'Build your starter robot': ['robot'] },
                  'heartbeat-monitor': { 'Wire it to the micro:bit': ['pulse'] }, 'robot-eyes': { 'Wire the sensor': ['board'] },
                  'distance-detector': { 'Plug the sensor into the breadboard': ['dist'], 'Wire it to the micro:bit': ['dist'] } };
  for (const id of Object.keys(WHERE)) {
    await go('/lessons/' + id, TEACH); f = fr();
    await f.click('.stage[data-stage="build"]'); await p.waitForTimeout(400);
    const found = {}, steps = await f.locator('.step-dots button').count();
    for (let n = 0; n < steps; n++) {
      await f.click(`.step-dots button[data-step="${n}"]`); await p.waitForTimeout(600);
      const cards = f.locator('.step-video');
      if (!await cards.count()) continue;
      const title = await f.locator('.step-title').innerText(), want = WHERE[id][title];
      assert.ok(want, id + ': no video expected on "' + title + '"');
      found[title] = 1;
      assert.deepStrictEqual(await cards.locator('b').allInnerTexts(), want.map((k) => '🎬 Watch how: ' + HOW[k][0]), id + ' ' + title);
      assert.ok(await f.evaluate(() => document.querySelector('.step-video').compareDocumentPosition(document.querySelector('.box-what, .box-test')) & 4), 'the video is above the wiring list (or the test, on a step with no list)');
      // ⚠️ the steps that connect the battery open with the big safety box, above everything else in the step
      if (want.includes('board') && id !== 'robot-eyes') {      // (Robot with Eyes adds a sensor to a board that is already wired: the video is a reminder)
        const danger = await f.locator('.danger-box').innerText();
        assert.match(danger, /Safety first/); assert.match(danger, /No batteries in the pack until everything is connected/); assert.match(danger, /Never let the red and black wires touch\./);
        assert.match(danger, /Take the batteries out at the end of class/);
        assert.ok(await f.evaluate(() => document.querySelector('.danger-box').compareDocumentPosition(document.querySelector('.box-new')) & 4), 'the safety box comes first');
        assert.ok(await f.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.danger-box li')).fontSize) > parseFloat(getComputedStyle(document.querySelector('.box-new p')).fontSize)), 'and it is bigger than the rest');
        const list = await f.locator('.box-what ol.do-list li').allInnerTexts();
        assert.match(list[0], /^Take the batteries out of the pack and unplug the USB/); assert.match(list[list.length - 1], /Keep the batteries out until Step \d\./);
      } else assert.strictEqual(await f.locator('.danger-box').count(), 0);
      assert.strictEqual(await f.locator('.step-video iframe').count(), 0, 'nothing loads until a student presses play');
      for (let k = 0; k < want.length; k++) {
        await cards.nth(k).locator('.watch-play').click(); await p.waitForTimeout(350);
        assert.strictEqual(await f.locator('.step-video iframe').count(), 1, 'one video plays at a time');
        assert.strictEqual(await cards.nth(k).locator('iframe').getAttribute('src'), 'https://drive.google.com/file/d/' + HOW[want[k]][1] + '/preview');
        assert.strictEqual(await cards.nth(k).locator('.video-open a').getAttribute('href'), 'https://drive.google.com/file/d/' + HOW[want[k]][1] + '/view', 'and a link opens it in Drive');
      }
      if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/step-video-' + id + '-' + n + '.png' });
      await cards.nth(want.length - 1).locator('.watch-play').click(); await p.waitForTimeout(200);
      assert.strictEqual(await f.locator('.step-video iframe').count(), 0, 'a second press closes it');
    }
    assert.deepStrictEqual(Object.keys(found).sort(), Object.keys(WHERE[id]).sort(), id);
    if (WHERE[id][Object.keys(WHERE[id])[0]].includes('board')) {       // the last step: batteries out before the kit goes away
      await f.click(`.step-dots button[data-step="${steps - 1}"]`); await p.waitForTimeout(600);
      assert.match(await f.locator('.danger-box').innerText(), /Take the batteries out of the pack before you put your kit away\./, id);
    }
  }

  assert.deepStrictEqual(errs, []);
  console.log('PASS words_videos');
  await b.close();
})().catch((e) => { console.error('FAIL words_videos', e); process.exit(1); });
