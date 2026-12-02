// The library of saved drawings. A drawing is a name and the source of its draw
// function.

// ── localStorage ──────────────────────────────────────────────────────────────

// localStorage can throw: when the browser blocks it for this site, or (on a
// write) when the site is out of space.

/** The string stored in localStorage under key, or null if there isn't one. */
export function storageGet(key: string): string | null {
  try {
    return globalThis.localStorage.getItem(key);
  } catch {
    return null;
  }
}

/**
 * Store value in localStorage under key, replacing anything already there. If that
 * isn't possible, this logs the reason to the browser console.
 */
export function storageSet(key: string, value: string): void {
  try {
    globalThis.localStorage.setItem(key, value);
  } catch (error) {
    console.error(`Couldn't save: ${(error as Error).message}`);
  }
}

// ── The new-drawing prompt ────────────────────────────────────────────────────

/**
 * Prompt the user to name a new drawing; "" (empty string) means they cancelled or
 * left it blank.
 */
export function promptDrawingName(): string {
  return window.prompt("Name for the new drawing:") ?? "";
}
