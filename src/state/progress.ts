// "Mark as done" per step (iteration 07). Kept in this browser only, per plan link. Never required:
// if storage is blocked, progress simply isn't remembered.

import { signal } from '@preact/signals';

const PREFIX = 'focus.done.';
export const done = signal<Record<string, boolean>>({});
let key = '';

export function loadProgress(planKey: string): void {
  key = PREFIX + planKey;
  try {
    done.value = JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, boolean>;
  } catch {
    done.value = {};
  }
}

export function toggleDone(id: string): void {
  const next = { ...done.value };
  if (next[id]) delete next[id];
  else next[id] = true;
  done.value = next;
  try {
    localStorage.setItem(key, JSON.stringify(next));
  } catch {
    // storage blocked: progress lives for this visit only
  }
}
