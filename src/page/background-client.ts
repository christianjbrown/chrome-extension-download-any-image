import { DISARMED } from "../shared/disarmed-message";
import { FAILED } from "../shared/failed-message";
import { ownSentence, type ErrorLog } from "../shared/plain-words";
import { BACKGROUND } from "../shared/message-targets";
import type {
  BackgroundMessage,
  BackgroundMessenger,
} from "../shared/messages";
import { SAVE } from "../shared/save-message";
import type { PickReporter } from "./pick-control";

// Written before the original of a failure in the console.
const LOG_LABEL = "The image could not be read:";

// Nobody waits for an answer: the service worker shows the outcome on the
// button, and a worker that is gone has nothing to show it on.
export class BackgroundClient implements PickReporter {
  constructor(
    private readonly channel: BackgroundMessenger,
    private readonly log: ErrorLog,
  ) {}

  picked(url: string, title: string): void {
    this.send({ target: BACKGROUND, type: SAVE, url, title });
  }

  disarmed(): void {
    this.send({ target: BACKGROUND, type: DISARMED });
  }

  // The original stays in this page's console: only a sentence written for the
  // person leaves it.
  failed(error: unknown): void {
    this.log.error(LOG_LABEL, error);
    const sentence = ownSentence(error);
    this.send({ target: BACKGROUND, type: FAILED, sentence });
  }

  private send(message: BackgroundMessage): void {
    this.channel.sendMessage(message).catch(() => undefined);
  }
}
