import test from 'node:test';
import assert from 'node:assert/strict';
import { CIRCLE_TURNS, CIRCLE_WINDOW, createCircleDetector } from '../src/circle.js';

/** Feeds a path and reports whether any sample completed a circle. Points are [x, y]; `step` is
 *  the time between samples. */
function draw(points, { step = 8, start = 1000, detector = createCircleDetector() } = {}) {
  let fired = 0;
  points.forEach(([x, y], index) => { if (detector.feed(x, y, start + index * step)) fired++; });
  return fired;
}

/** `laps` times round a circle (negative for counter-clockwise), `per` samples a lap. */
function circle(laps, { radius = 40, per = 40, cx = 300, cy = 300, squash = 1 } = {}) {
  const count = Math.ceil(Math.abs(laps) * per);
  return Array.from({ length: count + 1 }, (_, index) => {
    const angle = Math.sign(laps) * 2 * Math.PI * index / per;
    return [cx + radius * Math.cos(angle), cy + radius * squash * Math.sin(angle)];
  });
}

test('a lap and a half fires once, either way round', () => {
  assert.equal(CIRCLE_TURNS, 1.5);
  assert.equal(draw(circle(1.6)), 1, 'clockwise');
  assert.equal(draw(circle(-1.6)), 1, 'counter-clockwise');
});

test('a single lap is not enough: that much happens while reading', () => {
  assert.equal(draw(circle(1.1)), 0);
  assert.equal(draw(circle(-1.3)), 0);
});

test('lines, shakes and S curves never fire', () => {
  const line = Array.from({ length: 60 }, (_, index) => [100 + index * 8, 300]);
  const shake = Array.from({ length: 60 }, (_, index) => [300 + (index % 2 ? 40 : -40), 300 + index]);
  // Half a lap clockwise, then half a lap counter-clockwise round the next centre, and so on: each
  // half starts where the last ended, heading the same way, so the line is smooth but the turns
  // cancel out.
  const wave = [300, 220, 140, 60].flatMap((cx, index) => circle(index % 2 ? -0.5 : 0.5, { cx }).slice(index ? 1 : 0));
  assert.equal(draw(line), 0, 'a straight move');
  assert.equal(draw(shake), 0, 'a back-and-forth shake');
  assert.equal(draw(wave), 0, 'an S curve');
});

test('the drawing has to fit in the time window', () => {
  // 64 samples for 1.6 laps: 20ms apart is 1280ms in all, well past the window.
  assert.ok(64 * 20 > CIRCLE_WINDOW);
  assert.equal(draw(circle(1.6), { step: 20 }), 0, 'drawn slowly');
  assert.equal(draw(circle(1.6), { step: 10 }), 1, 'the same path drawn in time');
});

test('a twitch, a sweep across the screen and a flat loop are not circles', () => {
  assert.equal(draw(circle(1.6, { radius: 8, per: 12 })), 0, 'smaller than a deliberate circle');
  assert.equal(draw(circle(1.6, { radius: 200 })), 0, 'larger than a hand draws in place');
  assert.equal(draw(circle(1.6, { squash: 0.3 })), 0, 'too flat');
});

test('a pause starts over', () => {
  const detector = createCircleDetector();
  const path = circle(1.6);
  const first = path.slice(0, 40);
  const rest = path.slice(40);
  assert.equal(draw(first, { detector }), 0);
  // The remaining 0.6 lap arrives after a pause: on its own it is not a circle.
  assert.equal(draw(rest, { detector, start: 1000 + 40 * 8 + 400 }), 0);
});

test('a completed circle starts over too: going on round needs another lap and a half', () => {
  const detector = createCircleDetector();
  assert.equal(draw(circle(1.6), { detector }), 1);
  assert.equal(draw(circle(1), { detector, start: 1000 + 65 * 8 }), 0, 'one more lap straight after');
  assert.equal(draw(circle(3.2), { detector: createCircleDetector(), step: 4 }), 2, 'three laps in a row are two circles');
});

test('reset forgets the drawing so far', () => {
  const detector = createCircleDetector();
  const path = circle(1.6);
  draw(path.slice(0, 50), { detector });
  detector.reset();
  assert.equal(draw(path.slice(50), { detector, start: 1000 + 50 * 8 }), 0);
});
