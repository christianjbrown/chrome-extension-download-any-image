// Chrome's own words in the downloads API.

// A file of the same name already there gets a number added, rather than
// being overwritten or asking.
export const UNIQUIFY = "uniquify";

// The states a download reports that this extension acts on. The third,
// interrupted, is anything else.
export const IN_PROGRESS = "in_progress";
export const COMPLETE = "complete";

// The one answer to onDeterminingFilename that Chrome skips. There is no
// proper way to say "no opinion": staying silent, suggest() with nothing and an
// empty filename all reach Chromium with no conflict action, which counts as
// naming the file "" and beats the name another extension chose. A filename
// that is not safe to save under is blanked by Chromium after the conflict
// action has been read, and blank with uniquify is what it ignores
// (DeterminerCallback in
// chrome/browser/extensions/api/downloads/downloads_api.cc).
const UNSAFE_FILENAME = "..";
export const NO_OPINION = {
  filename: UNSAFE_FILENAME,
  conflictAction: UNIQUIFY,
} as const;
