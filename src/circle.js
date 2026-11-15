// Drawing a circle with the pointer, no key or button held, summons the wheel: the one-handed way
// in. Everything here is pure so the feel can be tuned without touching the gesture code.

/** How many times the pointer has to go round, either way. One lap happens by accident while
 *  reading; a lap and a half does not. */
export const CIRCLE_TURNS = 1.5;
/** The whole drawing has to fit in this many milliseconds. */
export const CIRCLE_WINDOW = 800;
/** Moves shorter than this are joined to the next: a few pixels of jitter point anywhere. */
const MIN_STEP = 4;
/** A pause this long ends the drawing; what follows is a new movement. */
const PAUSE = 150;
/** A turn sharper than this (about 115°) between two samples is a shake, not a curve. */
const SHARP_TURN = 2;
/** The drawing's bounding box: not a twitch, not a sweep across the screen, and not a flat loop. */
const MIN_SIZE = 24;
const MAX_SIZE = 320;
const MIN_ROUNDNESS = 0.45;

const wrap = angle => (angle > Math.PI ? angle - 2 * Math.PI : angle <= -Math.PI ? angle + 2 * Math.PI : angle);

/** Feed it every pointer position; it answers true on the sample that completes a circle, and
 *  starts over from there. */
export function createCircleDetector() {
  /** @type {{ turn: number, x: number, y: number, time: number }[]} */
  let turns = [];
  /** @type {{ x: number, y: number, time: number, heading: number | null } | null} */
  let last = null;
  const reset = () => { turns = []; last = null; };

  /** The newest run of samples that winds far enough one way, if it is shaped like a circle. */
  function complete() {
    const need = CIRCLE_TURNS * 2 * Math.PI;
    let sum = 0;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (let index = turns.length - 1; index >= 0; index--) {
      const sample = turns[index];
      sum += sample.turn;
      minX = Math.min(minX, sample.x); maxX = Math.max(maxX, sample.x);
      minY = Math.min(minY, sample.y); maxY = Math.max(maxY, sample.y);
      if (Math.abs(sum) < need) continue;
      const short = Math.min(maxX - minX, maxY - minY);
      const long = Math.max(maxX - minX, maxY - minY);
      return short >= MIN_SIZE && long <= MAX_SIZE && short / long >= MIN_ROUNDNESS;
    }
    return false;
  }

  return {
    /** @param {number} x @param {number} y @param {number} time milliseconds @returns {boolean} */
    feed(x, y, time) {
      if (!last || time - last.time > PAUSE) {
        turns = [];
        last = { x, y, time, heading: null };
        return false;
      }
      const dx = x - last.x;
      const dy = y - last.y;
      if (Math.hypot(dx, dy) < MIN_STEP) return false;
      const heading = Math.atan2(dy, dx);
      if (last.heading !== null) {
        const turn = wrap(heading - last.heading);
        if (Math.abs(turn) > SHARP_TURN) turns = [];
        else turns.push({ turn, x, y, time });
      }
      last = { x, y, time, heading };
      while (turns.length && time - turns[0].time > CIRCLE_WINDOW) turns.shift();
      if (!complete()) return false;
      reset();
      return true;
    },
    reset,
  };
}
