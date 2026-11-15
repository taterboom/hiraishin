// Time grid of the whole film. The music sets it, not the pictures (playbook rule 1).
//
// Music: "Full of Energy" (Freesound 520192, CC0), about 138 BPM. Measured with a 120 Hz kick
// envelope: phrase hits every 6.96 s (four bars of 1.74 s) at 5.68 / 12.65 / 19.60 / 26.56 s of the
// file, the last hit at 31.36 s, decaying to silence by about 33.5 s.
// The film starts MUSIC_IN seconds into the file, so the phrase hits land at 1.74, 8.70, 15.66, 22.62
// and the last hit at 27.42 — that is where the title, two beat changes, the send release and the
// end card sit.

export const FPS = 30;
export const DURATION = 30;
export const MUSIC_IN = 3.94;
export const BEAT = 0.435;
export const BAR = BEAT * 4;
export const PHRASE = BAR * 4;
/** Seconds of the film at which a phrase of the music starts. */
export const phrase = (k: number) => BAR + PHRASE * k;
export const LAST_HIT = 31.36 - MUSIC_IN;

/** Beat sheet: one main action per beat (brand-launch rule). Times are film seconds. */
export const BEATS = {
  hook: [0, BAR],
  title: [BAR, BAR + BEAT * 6],               // 1.74 – 4.35
  previous: [BAR + BEAT * 6, phrase(1)],      // 4.35 – 8.70
  back: [phrase(1), phrase(1) + BEAT * 6],    // 8.70 – 11.31
  scroll: [phrase(1) + BEAT * 6, phrase(2)],  // 11.31 – 15.66
  close: [phrase(2), phrase(2) + BAR * 2],    // 15.66 – 19.14
  sectors: [phrase(2) + BAR * 2, phrase(3) - BAR], // 19.14 – 20.88
  send: [phrase(3) - BAR, phrase(3) + BAR],   // 20.88 – 24.36
  points: [phrase(3) + BAR, LAST_HIT],        // 24.36 – 27.42
  end: [LAST_HIT, DURATION],                  // 27.42 – 30
} as const satisfies Record<string, readonly [number, number]>;

export type BeatId = keyof typeof BEATS;
