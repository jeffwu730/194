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

// ── The library of drawings ───────────────────────────────────────────────────

/** One saved drawing: its name and the source code of its draw function. */
export interface Drawing {
  readonly name: string;
  readonly source: string;
}

/** Every saved drawing, in menu order, and the name of the one that is open. */
export interface Library {
  readonly drawings: ReadonlyArray<Drawing>;
  readonly current: string;
}

// The single localStorage key that holds the whole library.
const LIBRARY_KEY = "animator-library";
const FORMAT_HEADER = "animator-library v1";

// The library is stored as one string with three parts, separated by newlines:
//
//   animator-library v1
//   {"current":"fan","drawings":[{"name":"fan","length":321}, ...]}
//   <source of drawing 1><source of drawing 2>...
//
// The first two lines are a header and a JSON index of names and source lengths.
// The sources follow, back to back and exactly as typed (not JSON-escaped), so the
// stored text contains the user's code character for character.

function encodeLibrary(library: Library): string {
  const index = {
    current: library.current,
    drawings: library.drawings.map((d) => ({
      name: d.name,
      length: d.source.length,
    })),
  };
  const sources = library.drawings.map((d) => d.source).join("");
  return `${FORMAT_HEADER}\n${JSON.stringify(index)}\n${sources}`;
}

// The library encoded in text, or null if the text isn't a valid library.
function decodeLibrary(text: string): Library | null {
  const headerEnd = text.indexOf("\n");
  if (headerEnd < 0 || text.slice(0, headerEnd) !== FORMAT_HEADER) return null;
  const indexEnd = text.indexOf("\n", headerEnd + 1);
  if (indexEnd < 0) return null;
  let index: unknown;
  try {
    index = JSON.parse(text.slice(headerEnd + 1, indexEnd));
  } catch {
    return null;
  }
  if (typeof index !== "object" || index === null) return null;
  const { current, drawings } = index as {
    current?: unknown;
    drawings?: unknown;
  };
  if (typeof current !== "string" || !Array.isArray(drawings)) return null;
  const result: Drawing[] = [];
  let pos = indexEnd + 1;
  for (const entry of drawings) {
    const { name, length } = (entry ?? {}) as { name?: unknown; length?: unknown };
    if (typeof name !== "string" || typeof length !== "number" || length < 0) {
      return null;
    }
    result.push({ name, source: text.slice(pos, pos + length) });
    pos += length;
  }
  if (pos !== text.length || result.length === 0) return null;
  const open = result.some((d) => d.name === current) ? current : result[0].name;
  return { drawings: result, current: open };
}

/**
 * The library saved in localStorage, or, if none is saved (or it can't be read),
 * a new library holding the given starting drawings with the first one open.
 */
export function loadLibrary(defaults: ReadonlyArray<Drawing>): Library {
  const saved = storageGet(LIBRARY_KEY);
  const library = saved === null ? null : decodeLibrary(saved);
  if (library) return library;
  return {
    drawings: defaults.map((d) => ({ name: d.name, source: d.source })),
    current: defaults.length > 0 ? defaults[0].name : "",
  };
}

/** Save the whole library to localStorage, replacing what was saved before. */
export function saveLibrary(library: Library): void {
  storageSet(LIBRARY_KEY, encodeLibrary(library));
}
