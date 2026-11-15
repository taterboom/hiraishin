// Wheel slots built from the extension's real action registry and dictionaries, the same way the
// service worker describes them to the overlay (src/controller.js describeActions).
import { getAction } from '../../src/actions.js';
import { BUILTIN_TARGETS, targetMonogram } from '../../src/targets.js';
import type { ActionInfo } from '../../ui/shared/types';

const targets = new Map<string, { name: string }>((BUILTIN_TARGETS as Array<{ id: string; name: string }>).map((target) => [target.id, target]));

export function actionInfo(id: string): ActionInfo {
  const action = getAction(id) as Record<string, any>;
  const target = action.kind === 'transfer' ? targets.get(action.targetId === 'default' ? 'chatgpt' : action.targetId) : undefined;
  return {
    id: action.id, name: action.name, category: action.category, keywords: action.keywords ?? [],
    command: Boolean(action.command), web: Boolean(action.web), panelInput: action.panelInput ?? null,
    requiresSelection: Boolean(action.requiresSelection), kind: action.kind, mode: action.mode ?? null,
    targetId: action.targetId ?? null, offset: action.offset ?? action.direction ?? 0,
    monogram: target ? targetMonogram(target) : '',
    native: '', nativeCombo: '', suggested: '', webBinding: '', shadowed: false, conflict: false,
  };
}

/** The default compass (src/settings.js DEFAULT_SLOTS), with the up-left sector pointed at
 *  ChatGPT by name instead of "default target" so the label says where the text goes. */
export const COMPASS = [
  'history-back', 'duplicate-tab', 'activate-right-tab', 'switch-previous-tab',
  'history-forward', 'close-right', 'activate-left-tab', 'send-chatgpt',
];

/** Layouts for the "4, 6, 8 or 12 sectors" beat. */
export const LAYOUTS: string[][] = [
  ['history-back', 'activate-right-tab', 'history-forward', 'activate-left-tab'],
  ['history-back', 'duplicate-tab', 'activate-right-tab', 'history-forward', 'close-right', 'activate-left-tab'],
  COMPASS,
  [
    'history-back', 'copy-links', 'duplicate-tab', 'activate-right-tab', 'move-to-new-window', 'switch-previous-tab',
    'history-forward', 'send-claude', 'close-right', 'activate-left-tab', 'copy-links-markdown', 'send-chatgpt',
  ],
];
