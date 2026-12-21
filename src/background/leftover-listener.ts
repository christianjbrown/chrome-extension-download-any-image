import type { ListenerHold } from "./name-requests";

// Runs something once, a little later.
export type Later = (callback: () => void) => void;

// Chrome remembers a service worker's listeners after it stops. One stopped
// while an image was still on its way leaves the filename listener behind, and
// Chrome then wakes the worker for every download and waits for an answer that
// nothing is there to give. So a worker that has just started listens for a
// moment, which answers the download that woke it, and then lets go, which
// makes Chrome forget the listener.
export class LeftoverListener {
  constructor(
    private readonly listening: ListenerHold,
    private readonly later: Later,
  ) {}

  clear(): void {
    this.listening.hold();
    this.later(() => {
      this.listening.release();
    });
  }
}
