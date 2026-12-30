import { ChromeErrorExplainer } from "../../src/background/chrome-errors";
import {
  ActiveTabRefusal,
  FileUrlRefusal,
  OwnPageRefusal,
  WebStoreRefusal,
} from "../../src/background/chrome-refusals";
import {
  GENERIC_SENTENCE,
  UserFacingError,
} from "../../src/shared/plain-words";

// The refusals the service worker is wired with.
const REFUSALS = [
  new OwnPageRefusal(),
  new WebStoreRefusal(),
  new FileUrlRefusal(),
  new ActiveTabRefusal(),
];

describe("ChromeErrorExplainer", () => {
  it.each([
    [
      "Cannot access a chrome:// URL",
      "Chrome does not let extensions into its own pages",
    ],
    [
      'Cannot access contents of url "chrome-extension://abc/x.html".',
      "Chrome does not let extensions into its own pages",
    ],
    [
      "The extensions gallery cannot be scripted.",
      "Chrome does not let extensions into the Web Store",
    ],
    [
      'Cannot access contents of url "file:///Users/me/a.html".',
      "Turn on Allow access to file URLs for this extension to use it on local files",
    ],
    [
      "Either the 'activeTab' permission is required, or host permissions",
      "Click the button on the tab itself, then pick the image",
    ],
  ])("explains %s", (message, explained) => {
    const explainer = new ChromeErrorExplainer(REFUSALS, { error: vi.fn() });

    expect(explainer.explain(new Error(message))).toBe(explained);
  });

  it.each([
    new Error("NETWORK_FAILED"),
    new TypeError("Cannot read properties of undefined"),
    "Invalid filename at /tmp/x",
  ])("keeps an unknown error to the console: %s", (error) => {
    const log = { error: vi.fn() };

    const shown = new ChromeErrorExplainer(REFUSALS, log).explain(error);

    expect(shown).toBe(GENERIC_SENTENCE);
    expect(log.error).toHaveBeenCalledWith(expect.any(String), error);
  });

  it("shows a sentence written for the person", () => {
    const explainer = new ChromeErrorExplainer(REFUSALS, { error: vi.fn() });

    expect(explainer.explain(new UserFacingError("Try another one"))).toBe(
      "Try another one",
    );
  });

  it("explains only by the refusals it is given", () => {
    const explainer = new ChromeErrorExplainer(
      [
        {
          matches: (message: string) => message.startsWith("Nope"),
          explanation: "Try again",
        },
      ],
      { error: vi.fn() },
    );

    expect(explainer.explain(new Error("Nope, not today"))).toBe("Try again");
    expect(explainer.explain("Cannot access a chrome:// URL")).toBe(
      GENERIC_SENTENCE,
    );
  });
});
