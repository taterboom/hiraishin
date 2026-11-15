// Hold the configured key (Option on macOS, Alt elsewhere) while flicking. Release (or left-click)
// runs the selected action; destructive actions require confirmation. With one hand on the pointer,
// drawing a circle summons the wheel too (spec R53): it then stays without a key held, and a click
// runs or cancels. A closed shadow root keeps page styles and scripts out of the UI.
import { createRoot, type Root } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { HINT_DELAY, OUTER_RADIUS, WHEEL_SIZE, Wheel, sectorAt } from './Wheel';
import { Confirmation, type CloseConfirmation } from './Confirmation';
import { traceEnd, traceMove, traceOpen } from './trace';
import { createStepper, scrollAmount } from '../../src/scroll-steps.js';
import { createCircleDetector } from '../../src/circle.js';
import { MODIFIER_KEYS, isHoldKey, otherModifierDown, resolveHoldCode } from '../../src/keys.js';
import { LOCALE_TAGS, getLocale, setLocale, t } from '../../src/i18n.js';
import { unavailableReason, type AvailabilityState } from '../shared/availability';
import type { ActionInfo } from '../shared/types';
import sharedMarkCss from '../shared/action-mark.css';
import overlayCss from './styles.css';

interface OverlayState extends AvailabilityState {
  slots: (ActionInfo | null)[]; platform: string; backReach: number; forwardReach: number;
}

const HOST_ATTR = 'data-hiraishin-overlay';
/** How far the mouse has to move, once the key has been held long enough, before the wheel shows.
 *  Small enough to feel immediate, large enough that a resting hand never trips it. */
const FLICK_START = 6;
/** A wheel summoned by drawing a circle has no key to release: a click this far past its rim
 *  cancels rather than runs, and it closes by itself after this long without a move or scroll. */
const LATCH_OUTSIDE = OUTER_RADIUS + 40;
const LATCH_IDLE = 5000;
const localeTag = () => LOCALE_TAGS[getLocale() as keyof typeof LOCALE_TAGS];
const guard = globalThis as Record<string, unknown>;
if (!guard.__hiraishinOverlay) {
  guard.__hiraishinOverlay = true;
  let host: HTMLElement | null = null;
  // Keep the root attachShadow returns: a closed root is not readable through host.shadowRoot,
  // so without this reference hover picking silently matched nothing.
  let shadow: ShadowRoot | null = null;
  let root: Root | null = null;
  let mount: HTMLElement | null = null;
  let armTimer = 0;
  let open = false;
  let state: OverlayState | null = null;
  let activeIndex: number | null = null;
  let hintTimer = 0;
  let hintVisible = false;
  let confirmation: CloseConfirmation | null = null;
  let gestureVersion = 0;
  let consumeClick = false;
  /** Summoned by drawing a circle, not by a held key: nothing will be released, so a click runs. */
  let latched = false;
  let lastActivity = 0;
  let idleTimer = 0;
  const circles = createCircleDetector();
  /** Where the selected stepping action lands, in steps: minus is left or back, plus is right
   *  or forward, 0 stays put. Its target is selected in the tab strip as soon as the sector is;
   *  null while no stepping sector is selected. */
  let offset: number | null = null;
  /** The centre shows the number only once the wheel has been scrolled. */
  let scrolled = false;
  /** The selected sector's target is selected in the tab strip and has to be cleared. */
  let previewing = false;
  const stepper = createStepper();
  /** The selected sector counts steps, so its hint says the wheel can be scrolled. */
  function cueWanted() {
    const action = activeIndex === null ? null : state?.slots[activeIndex];
    return Boolean(state && steppable(action) && !unavailableReason(action, state));
  }
  /** Previews, clears and the action that ends the gesture leave one at a time: messages may
   *  otherwise overtake one another, and a preview landing after its clear would leave a tab
   *  selected in the strip. */
  let outbox: Promise<unknown> = Promise.resolve();
  function sendInOrder(message: Record<string, unknown>) {
    const reply = outbox.then(() => chrome.runtime.sendMessage(message));
    outbox = reply.catch(() => {});
    return reply;
  }
  /** The wheel's centre in viewport coordinates; every direction is measured from here. */
  let position = { left: 0, top: 0 };
  /** Held long enough; now waiting for the flick that actually opens the wheel. */
  let armed = false;
  /** Where the pointer was when the hold completed: the wheel opens around that point, so the
   *  movement that revealed it already counts as the first part of the flick. */
  const origin = { x: 0, y: 0 };
  let opening = false;
  const pointer = { x: 0, y: 0 };
  /** Whether `pointer` is where the mouse really is. A page only learns the position from mouse
   *  events, so it is unknown until the mouse first moves over a freshly loaded page, and stale
   *  after the tab or window was left (the mouse moved elsewhere meanwhile). */
  let pointerKnown = false;
  /** Armed while the position was unknown: the origin is the first sample of the movement. */
  let originPending = false;
  /** A gesture an embedded frame relayed (page-shortcuts.js): where it began on the screen, and
   *  how many of this page's pixels one screen pixel spans at the tab's zoom. */
  let remote: { gesture: string; screenX: number; screenY: number; scale: number; placed: boolean } | null = null;
  /** Covers the page from a relayed flick until the wheel opens, so the rest of the movement
   *  lands in this document instead of the frame it started over. */
  let catcher: HTMLElement | null = null;
  let config = { enabled: false, extensionPages: false, holdCode: 'auto', holdMs: 0, circle: false };
  /** Extension pages (the settings page) load this same bundle from a <script> tag: no content
   *  script, no host permission, and a separate flag in the published config. Browser pages such
   *  as `chrome://extensions` stay out of reach — nothing may run there at all. */
  const ownPage = location.protocol === 'chrome-extension:';
  const armable = () => (ownPage ? config.extensionPages : config.enabled);
  /** The hold key resolved for this platform: `auto` cannot be compared against an event. */
  const holdKey = () => resolveHoldCode(config.holdCode, navigator.platform.startsWith('Mac') ? 'mac' : 'other');

  const isEditable = () => {
    const node = document.activeElement as HTMLElement | null;
    if (!node) return false;
    return node.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(node.tagName);
  };

  function ensureHost() {
    if (host) return host;
    host = document.createElement('div');
    host.setAttribute(HOST_ATTR, '');
    // The host stays a zero-sized anchor: the backdrop and the panel inside are both fixed and
    // cover what they need to. A host that blankets the viewport only adds a full-page hit-test
    // layer over every page we run in.
    host.style.cssText = 'position:fixed;top:0;left:0;width:0;height:0;z-index:2147483646;display:none;';
    // Not passive: an open wheel turns scrolling into steps, so the page must not scroll too. It
    // sits on the host, which is only displayed during a gesture, so ordinary scrolling pays nothing.
    host.addEventListener('wheel', onWheel, { passive: false });
    shadow = host.attachShadow({ mode: 'closed' });
    const style = document.createElement('style');
    style.textContent = `${sharedMarkCss}\n${overlayCss}`;
    catcher = document.createElement('div');
    // Same cover as the open wheel's, which is what keeps a cross-site frame from taking the pointer.
    catcher.className = 'backdrop';
    catcher.style.display = 'none';
    mount = document.createElement('div');
    mount.lang = localeTag();
    shadow.append(style, catcher, mount);
    (document.body || document.documentElement).append(host);
    root = createRoot(mount);
    return host;
  }

  /** Rendered synchronously: the gesture reads the wheel back from the DOM in the same frame. */
  function render() {
    if (!root || !state) return;
    flushSync(() => root!.render(
      confirmation ? <Confirmation state={confirmation} onCancel={hide} onConfirm={() => { void confirmClose(); }} />
      : <Wheel slots={state!.slots} activeIndex={activeIndex} position={position}
        hint={t(latched ? 'overlay.hint.click' : 'overlay.hint.release')} rightCount={state!.rightCount} offset={scrolled ? offset : null}
        scrollCue={cueWanted()}
        unavailable={action => unavailableReason(action, state!)}
        // Locked, a quick flick must not end in silence: show why straight away, not after a dwell.
        showHint={open && (hintVisible || scrolled || Boolean(state!.locked))}
        idleTitle={state!.locked ? t(`popup.license.${state!.locked}`) : undefined}
        idleHint={state!.locked ? t('overlay.wheel.lockedHint') : undefined} />,
    ));
  }

  /** Open around where the flick started, but never so close to an edge that it would run out of
   *  screen: the centre keeps one full radius of room on every side. */
  function place() {
    const margin = WHEEL_SIZE / 2 + 8;
    const fit = (at: number, limit: number) => (margin * 2 >= limit
      ? limit / 2
      : Math.max(margin, Math.min(at, limit - margin)));
    position = { left: fit(origin.x, window.innerWidth), top: fit(origin.y, window.innerHeight) };
  }

  async function show() {
    const version = gestureVersion;
    const reply = await chrome.runtime.sendMessage({ type: 'overlay-state' }).catch(() => null);
    // A late state response must not reopen the wheel after release, Escape, or window blur.
    if (!armed || version !== gestureVersion) { if (latched) unlatch(); return; }
    if (!reply?.ok || !reply.state?.slots?.some((slot: ActionInfo | null) => slot)) {
      // Nothing to show: lift a relayed gesture's cover too, or it would swallow the page's clicks.
      // A circle has no key going up to end it, so it ends here.
      if (remote || latched) hide();
      return;
    }
    state = reply.state;
    activeIndex = null;
    place();
    ensureHost().style.display = 'block';
    open = true;
    if (latched) { lastActivity = performance.now(); watchIdle(); }
    scheduleHint();
    render();
    if (__TRACE__) traceOpen(origin, { x: position.left, y: position.top }, pointer, state!.slots.length);
    // The flick that revealed the wheel is part of the gesture, so it selects straight away.
    pick(pointer.x, pointer.y);
  }

  /** A circle was drawn: open where it ended, and stay until a click, a key, or a while idle. */
  function summon(x: number, y: number) {
    latched = true;
    armed = true;
    origin.x = x;
    origin.y = y;
    opening = true;
    void show().finally(() => { opening = false; });
  }

  /** One timer for the whole time open: moves only note the time, and the timer re-arms itself
   *  for whatever is left, instead of being replaced on every move. */
  function watchIdle() {
    window.clearTimeout(idleTimer);
    const left = LATCH_IDLE - (performance.now() - lastActivity);
    if (left <= 0) { idleTimer = 0; hide(); return; }
    idleTimer = window.setTimeout(watchIdle, left);
  }

  function unlatch() {
    latched = false;
    window.clearTimeout(idleTimer);
    idleTimer = 0;
    circles.reset();
  }

  function hide() {
    if (__TRACE__) traceEnd('cancel', activeIndex);
    unlatch();
    cancelArm();
    clearHint();
    open = false;
    activeIndex = null;
    resetSteps();
    confirmation = null;
    remote = null;
    if (catcher) catcher.style.display = 'none';
    if (host) host.style.display = 'none';
    // Render the cleared selection too: leaving it in the DOM would flash the last highlight for
    // one frame the next time the wheel opens.
    if (state) render();
  }

  function run(index: number | null) {
    const action = index === null ? null : state?.slots[index];
    if (action && state && !unavailableReason(action, state)) {
      if (action.kind === 'close-right') {
        void prepareClose();
        return;
      }
      // Scrolled back to 0 means staying here: nothing runs, and hide() clears the selection.
      if (offset !== 0) {
        // A relayed gesture names itself, so a send reads the selection in the frame it began in.
        // The worker clears the preview selection itself before running, in order.
        sendInOrder({ type: 'overlay-action', id: action.id, gesture: remote?.gesture, offset: offset ?? undefined }).catch(() => {});
        offset = null;
        previewing = false;
      }
    }
    hide();
  }

  async function prepareClose() {
    cancelArm();
    clearHint();
    // The card takes over from a relayed gesture: its key going up is no longer an ending.
    remote = null;
    unlatch();
    if (catcher) catcher.style.display = 'none';
    open = false;
    activeIndex = null;
    const pending: CloseConfirmation = {
      count: state!.rightCount, token: null, busy: true, error: '',
      center: { x: position.left, y: position.top },
    };
    confirmation = pending;
    render();
    try {
      const reply = await chrome.runtime.sendMessage({ type: 'overlay-action', id: 'close-right' });
      if (confirmation !== pending) return;
      if (!reply?.ok || !reply.confirmation) throw new Error(reply?.error || t('overlay.error.verify'));
      pending.count = reply.confirmation.count;
      pending.token = reply.confirmation.token;
    } catch (error) {
      if (confirmation !== pending) return;
      pending.error = error instanceof Error ? error.message : t('overlay.error.verifyRetry');
    }
    pending.busy = false;
    render();
  }

  async function confirmClose() {
    const pending = confirmation;
    if (!pending?.token || pending.busy || pending.error) return;
    pending.busy = true;
    render();
    try {
      const reply = await chrome.runtime.sendMessage({ type: 'overlay-confirm-action', id: 'close-right', token: pending.token });
      if (confirmation !== pending) return;
      if (!reply?.ok || reply.status !== 'ok') throw new Error(reply?.error || t('overlay.error.notClosed'));
      hide();
    } catch (error) {
      if (confirmation !== pending) return;
      pending.busy = false;
      pending.token = null;
      pending.error = error instanceof Error ? error.message : t('overlay.error.closeFailed');
      render();
    }
  }

  function clearHint() {
    window.clearTimeout(hintTimer);
    hintTimer = 0;
    hintVisible = false;
  }

  function scheduleHint() {
    clearHint();
    const index = activeIndex;
    // The centre has guidance too; empty configured sectors still stay quiet.
    if (index !== null && !state?.slots[index]) return;
    hintTimer = window.setTimeout(() => {
      hintTimer = 0;
      if (!open || activeIndex !== index) return;
      hintVisible = true;
      render();
    }, HINT_DELAY);
  }

  /** Actions whose steps add up into one jump. */
  const steppable = (action: ActionInfo | null | undefined): action is ActionInfo =>
    action?.kind === 'activate-relative' || action?.kind === 'history';
  /** How far each way the action can go: the strip wraps, so one lap reaches every tab; the
   *  history stops at its ends. The worker applies the same limits (tab-ops.relativeTarget,
   *  history.walkHistory), so the number shown is always where the jump lands. */
  function reach(action: ActionInfo) {
    if (action.kind === 'history') return { min: -(state?.backReach ?? 0), max: state?.forwardReach ?? 0 };
    const lap = Math.max(1, (state?.tabCount ?? 1) - 1);
    return { min: -lap, max: lap };
  }

  /** Actions whose target is shown in the tab strip as soon as their sector is selected. */
  const previewable = (action: ActionInfo | null | undefined): action is ActionInfo =>
    action?.kind === 'previous-tab' || steppable(action);

  /** A tab-switching sector was selected: show where it goes, a walk's first step included. */
  function startPreview(action: ActionInfo) {
    stepper.reset();
    scrolled = false;
    offset = steppable(action) ? action.offset ?? 0 : null;
    previewing = true;
    sendInOrder({ type: 'overlay-preview', id: action.id, offset: offset ?? undefined }).catch(() => {});
  }

  /** No such sector selected any more: drop the count and the tab strip selection. */
  function resetSteps() {
    stepper.reset();
    scrolled = false;
    offset = null;
    if (!previewing) return;
    previewing = false;
    sendInOrder({ type: 'overlay-preview-clear' }).catch(() => {});
  }

  function onWheel(event: WheelEvent) {
    if (!open) return;
    // Pinch-zoom arrives as a wheel event with ctrlKey; neither may reach the page. Held as the
    // trigger, Control sets ctrlKey on every scroll too, so then the flag says nothing.
    event.preventDefault();
    if (latched) lastActivity = event.timeStamp;
    const pinch = event.ctrlKey && holdKey() !== 'Control';
    if (!event.isTrusted || pinch || activeIndex === null || !state) return;
    const action = state.slots[activeIndex];
    if (!steppable(action) || unavailableReason(action, state)) return;
    // A page cannot read the system setting; macOS ships with natural scrolling on.
    const delta = stepper.feed(scrollAmount(event, state.platform === 'mac'), event.timeStamp);
    if (!delta) return;
    // The flick already took the first step; scrolling carries on from there, through 0 if need be.
    const { min, max } = reach(action);
    const next = Math.max(min, Math.min(max, (offset ?? action.offset ?? 0) + delta));
    const first = !scrolled;
    scrolled = true;
    if (next === offset) { if (first) render(); return; }
    offset = next;
    render();
    sendInOrder({ type: 'overlay-preview', id: action.id, offset }).catch(() => {});
  }

  /** Which sector the pointer is pointing at, by direction from the centre. Distance only decides
   *  whether anything is selected at all, never which one. */
  function pick(x: number, y: number) {
    if (!open || !state) return;
    const next = sectorAt(x - position.left, y - position.top, state.slots.length);
    if (next === activeIndex) return;
    activeIndex = next;
    const action = next === null ? null : state.slots[next];
    if (previewable(action) && !unavailableReason(action, state)) startPreview(action);
    else resetSteps();
    scheduleHint();
    render();
  }

  // Armed with an unknown position, the wheel must open where the flick began, not at (0, 0) or
  // wherever the mouse was last seen. No API reports the cursor before it moves, so the closest
  // point is the movement's first sample: pointerrawupdate delivers samples before they are
  // coalesced into a frame (secure contexts only), and pointermove carries the coalesced ones.
  // Both are listened to only while that origin is pending, so ordinary pages pay nothing.
  const earlySample = (event: Event) => {
    const move = event as PointerEvent;
    if (!armed || !originPending || !move.isTrusted || move.pointerType !== 'mouse') return;
    const first = move.getCoalescedEvents?.()[0] ?? move;
    resolveOrigin(first.clientX, first.clientY);
  };
  const SAMPLE_EVENTS = ['pointerrawupdate', 'pointermove'];
  function awaitOrigin() {
    originPending = true;
    for (const type of SAMPLE_EVENTS) window.addEventListener(type, earlySample, { capture: true, passive: true });
  }
  function resolveOrigin(x: number, y: number) {
    origin.x = x;
    origin.y = y;
    originPending = false;
    for (const type of SAMPLE_EVENTS) window.removeEventListener(type, earlySample, { capture: true });
  }

  // Passive: this handler never cancels the event, and saying so keeps pointer moves on the
  // compositor's fast path on every page the user visits, panel open or not.
  document.addEventListener('mousemove', event => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointerKnown = true;
    if (remote && event.isTrusted) {
      // The hold key went up where this frame could not hear it (focus in the frame whose relay
      // never reported back): end here rather than leave the page covered.
      if (holdReleased(event)) { hide(); return; }
      if (!remote.placed) {
        remote.placed = true;
        // Where the flick began, in this page's pixels: this sample, minus how far the pointer has
        // travelled since on the screen both frames share.
        origin.x = event.clientX - (event.screenX - remote.screenX) * remote.scale;
        origin.y = event.clientY - (event.screenY - remote.screenY) * remote.scale;
      }
    }
    if (open) {
      if (latched) lastActivity = event.timeStamp;
      if (__TRACE__) traceMove(event.clientX, event.clientY);
      pick(event.clientX, event.clientY);
      return;
    }
    // No key, no button, nothing under way: the pointer alone may be drawing the circle. A drag
    // is the page's, so it starts the drawing over.
    if (config.circle && armable() && event.isTrusted && !event.buttons && !armed && !opening && !remote && !confirmation) {
      if (circles.feed(event.clientX, event.clientY, event.timeStamp)) { summon(event.clientX, event.clientY); return; }
    } else circles.reset();
    // No earlier sample reached us (an insecure page has no pointerrawupdate): this event is the
    // first known point of the movement, so it becomes the origin rather than opening the wheel.
    if (armed && originPending) { resolveOrigin(event.clientX, event.clientY); return; }
    // Armed and the mouse starts moving: that is the flick, and it opens the wheel.
    if (armed && !opening && Math.hypot(pointer.x - origin.x, pointer.y - origin.y) >= FLICK_START) {
      opening = true;
      void show().finally(() => { opening = false; });
    }
  }, { capture: true, passive: true });

  document.addEventListener('keydown', event => {
    if (!event.isTrusted) return;
    if (confirmation) {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); hide(); }
      // Keep typing out of the page while allowing the card's buttons and Tab focus loop.
      if (!['Tab', 'Enter', ' '].includes(event.key)) event.stopPropagation();
      return;
    }
    // A circle-summoned wheel is not a chord in progress: any key just puts it away.
    if (latched) { hide(); return; }
    if (!armable() || !chrome.runtime?.id) return;
    const hold = holdKey();
    if (!isHoldKey(event, hold)) {
      // Any other key means a real shortcut is being typed, not the gesture: disarm, and close an
      // already open panel without running anything.
      cancelArm();
      if (open || remote) hide();
      return;
    }
    // A held modifier repeats; only the first press starts the timer.
    if (open || armed || armTimer || event.repeat) return;
    // Modifier gestures also work in editors that autofocus on load. Character triggers stay
    // disabled there so ordinary typing plus a mouse movement never summons the wheel.
    if (otherModifierDown(event, hold) || (!MODIFIER_KEYS.includes(hold) && isEditable())) { cancelArm(); return; }
    const arm = () => {
      armTimer = 0;
      armed = true;
      if (pointerKnown) resolveOrigin(pointer.x, pointer.y);
      else awaitOrigin();
    };
    // Arm immediately by default; movement reveals the wheel.
    if (config.holdMs > 0) armTimer = window.setTimeout(arm, config.holdMs);
    else arm();
  }, true);

  const cancelArm = () => {
    gestureVersion++;
    if (armTimer) { clearTimeout(armTimer); armTimer = 0; }
    armed = false;
    if (originPending) resolveOrigin(origin.x, origin.y);
  };
  document.addEventListener('keyup', event => {
    if (!event.isTrusted || latched || !isHoldKey(event, holdKey())) return;
    cancelArm();
    if (confirmation) { event.preventDefault(); return; }
    if (!open) { if (remote) hide(); return; }
    // Releasing the key commits the highlighted action. Cancel the default too: on Windows and
    // Linux, releasing Alt alone otherwise opens Chrome's menu.
    event.preventDefault();
    if (__TRACE__) traceEnd('release', activeIndex, state?.slots);
    run(activeIndex);
  }, true);

  document.addEventListener('mousedown', event => {
    consumeClick = false;
    if (confirmation) {
      // A document listener cannot see nodes inside a closed shadow root in composedPath().
      // Use the retained shadow reference and the card's actual bounds instead.
      const rect = shadow?.querySelector('[data-confirm-card]')?.getBoundingClientRect();
      const inside = rect && event.clientX >= rect.left && event.clientX <= rect.right
        && event.clientY >= rect.top && event.clientY <= rect.bottom;
      if (event.button === 2 || !inside) {
        event.preventDefault();
        event.stopPropagation();
        consumeClick = event.button === 0;
        hide();
      }
      return;
    }
    if (!open) { if (remote) hide(); else cancelArm(); return; }
    event.preventDefault();
    event.stopPropagation();
    if (event.button === 2) hide();
    else if (event.button === 0) {
      consumeClick = true;
      // Held by a key, a click anywhere runs: the flick decides, not the distance. A circle-summoned
      // wheel waits for a deliberate click, so one well away from it is the user going elsewhere.
      if (latched && Math.hypot(event.clientX - position.left, event.clientY - position.top) > LATCH_OUTSIDE) { hide(); return; }
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointerKnown = true;
      pick(event.clientX, event.clientY);
      if (__TRACE__) traceEnd('click', activeIndex, state?.slots);
      run(activeIndex);
    }
  }, true);
  // The click completing the wheel's mousedown must never activate the newly mounted card.
  document.addEventListener('click', event => {
    if (!consumeClick) return;
    consumeClick = false;
    event.preventDefault();
    event.stopPropagation();
  }, true);
  document.addEventListener('contextmenu', event => { if (open || remote || confirmation) { event.preventDefault(); hide(); } }, true);
  document.addEventListener('keydown', event => { if ((open || remote) && event.key === 'Escape') { event.preventDefault(); hide(); } }, true);

  const MODIFIER_FLAGS: Record<string, 'metaKey' | 'altKey' | 'ctrlKey' | 'shiftKey'> = {
    Meta: 'metaKey', Alt: 'altKey', Control: 'ctrlKey', Shift: 'shiftKey',
  };
  /** True when a modifier hold key shows as up on this event. A character key has no such flag. */
  function holdReleased(event: MouseEvent) {
    const flag = MODIFIER_FLAGS[holdKey()];
    return Boolean(flag) && !event[flag];
  }

  /** Milestones of a gesture that started inside an embedded frame, passed on by the service
   *  worker (controller.onRelayConnect). Only the extension itself can send these. */
  chrome.runtime.onMessage.addListener((message, sender) => {
    if (sender.id !== chrome.runtime.id || sender.tab || message?.type !== 'overlay-relay') return;
    if (message.kind === 'flick') {
      if (!armable() || open || opening || confirmation || !Number.isFinite(message.screenX) || !Number.isFinite(message.screenY)) return;
      cancelArm();
      remote = { gesture: String(message.gesture), screenX: message.screenX, screenY: message.screenY,
        scale: 1 / (Number(message.zoom) || 1), placed: false };
      armed = true;
      ensureHost().style.display = 'block';
      catcher!.style.display = 'block';
      return;
    }
    if (!remote || message.gesture !== remote.gesture) return;
    if (message.kind === 'release' && open) run(activeIndex);
    else if (!confirmation) hide();
  });
  // Leaving the window, the tab, or the page itself means the mouse may be anywhere next time.
  window.addEventListener('blur', () => { pointerKnown = false; cancelArm(); hide(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pointerKnown = false; hide(); } });
  document.addEventListener('mouseout', event => { if (!event.relatedTarget) pointerKnown = false; }, { capture: true, passive: true });

  /** The service worker resolves the preference into pageConfig: a page has no settings access,
   *  and chrome.i18n here would only know the browser language, not the saved choice. */
  function applyLocale(locale: string | undefined) {
    if (!locale || locale === getLocale()) return;
    setLocale(locale, { labelDocument: false });
    if (mount) mount.lang = localeTag();
    if (state && (open || confirmation)) render();
  }

  const apply = (value: { overlay?: typeof config; locale?: string } | undefined) => {
    const next = { ...config, ...(value?.overlay ?? {}) };
    const enabledHere = ownPage ? next.extensionPages : next.enabled;
    if (!enabledHere || next.holdCode !== config.holdCode || next.holdMs !== config.holdMs || next.circle !== config.circle) hide();
    config = next;
    applyLocale(value?.locale);
  };
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.pageConfig) apply(changes.pageConfig.newValue);
  });
  chrome.storage.local.get('pageConfig').then(result => apply(result.pageConfig)).catch(() => {});
}
