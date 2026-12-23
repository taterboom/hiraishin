// Where the film's pieces sit in the frame. The film itself (show.ts) is the same for every shape;
// only these positions change. `wide` is the 16:9 master; `tall` is 9:16 for phone feeds, with the
// caption above the window and the bottom quarter left calm for the app's own title and buttons.

export type Shape = 'wide' | 'tall';

export interface Layout {
  w: number;
  h: number;
  /** Frame point the camera's target lands on, and the window scale at camera scale 1. */
  stage: { x: number; y: number };
  base: number;
  /** How much harder the camera pushes in than the master (1 = same). The tall frame is narrow,
   *  so the wheel needs a closer shot to read on a phone. */
  zoom: number;
  /** Cap on that pushed-in scale, so the opening close-up still shows whole lines of text. */
  maxScale: number;
  /** Fade behind the caption, for when the camera pushes the window under it. */
  captionFade: 'bottom' | 'top';
  caption: { top: number; main: number; sub: number; width: number };
  keycap: { left: number; top: number; scale: number };
  sectors: { x: number; y: number; scale: number };
}

export const LAYOUTS: Record<Shape, Layout> = {
  wide: {
    w: 1920, h: 1080,
    // At camera scale 1 the whole window fits above the caption slot.
    stage: { x: 960, y: 455 }, base: 1376 / 1200, zoom: 1, maxScale: Infinity,
    captionFade: 'bottom',
    caption: { top: 892, main: 54, sub: 30, width: 1920 },
    keycap: { left: 92, top: 902, scale: 1 },
    sectors: { x: 960, y: 440, scale: 1.55 },
  },
  tall: {
    w: 1080, h: 1920,
    // Full-bleed window; the key sits on top, then the caption, then the window, so the lower
    // part of the frame stays clear for the feed's overlay.
    stage: { x: 540, y: 1040 }, base: 1080 / 1200, zoom: 2, maxScale: 1.6,
    captionFade: 'top',
    caption: { top: 380, main: 66, sub: 38, width: 980 },
    keycap: { left: 540 - 66 * 1.3, top: 200, scale: 1.3 },
    sectors: { x: 540, y: 900, scale: 1.55 },
  },
};
