import { errorMessage } from "../shared/error-message";
import {
  GENERIC_SENTENCE,
  ownSentence,
  type ErrorLog,
} from "../shared/plain-words";
import type { ErrorExplainer } from "./picking";
import type { ChromeRefusal } from "./refusal-ports";

// Written before the original of a failure in the console.
const LOG_LABEL = "Download failed:";

const sentenceFor = (error: unknown): string =>
  ownSentence(error) ?? GENERIC_SENTENCE;

// Says what Chrome's terser refusals mean for the person who clicked. A new
// refusal is a new one of those it is given, not a change here. Anything else
// Chrome says goes to the console and no further.
export class ChromeErrorExplainer implements ErrorExplainer {
  constructor(
    private readonly refusals: readonly ChromeRefusal[],
    private readonly log: ErrorLog,
  ) {}

  explain(error: unknown): string {
    this.log.error(LOG_LABEL, error);
    const message = errorMessage(error);
    const refusal = this.refusals.find((known) => known.matches(message));
    return refusal === undefined ? sentenceFor(error) : refusal.explanation;
  }
}
