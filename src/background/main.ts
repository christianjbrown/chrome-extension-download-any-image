// The service worker: builds the object graph and connects it to Chrome's events.
import { CommandRouter } from "../shared/command-router";
import { TrustedMessages } from "../shared/trusted-messages";
import { SerialQueue } from "../shared/serial-queue";
import { DISARMED, DisarmedGuard } from "../shared/disarmed-message";
import { FAILED, FailedGuard } from "../shared/failed-message";
import { BACKGROUND } from "../shared/message-targets";
import type { BackgroundMessage } from "../shared/messages";
import type { CommandSet, GuardSet } from "../shared/routing";
import { SAVE, SaveGuard } from "../shared/save-message";
import { SCHEME, SchemeGuard } from "../shared/scheme-message";
import { DisarmedCommand } from "./disarmed-command";
import { FailedCommand } from "./failed-command";
import { SaveCommand } from "./save-command";
import { SchemeCommand } from "./scheme-command";
import type { LookSet } from "./button-looks";
import { ARMED, ERROR, IDLE } from "./button-states";
import { ChromeErrorExplainer } from "./chrome-errors";
import {
  ActiveTabRefusal,
  FileUrlRefusal,
  OwnPageRefusal,
  WebStoreRefusal,
} from "./chrome-refusals";
import { ClickScheme } from "./click-scheme";
import { ClosedTabAction } from "./closed-tab-action";
import { BACKGROUND_CONFIG } from "./config";
import { CrosshairCursor } from "./cursor-style";
import { DownloadWatcher } from "./download-completion";
import { OFFSCREEN_DOCUMENT_FILE, PAGE_SCRIPT_FILE } from "./entry-files";
import { MimeExtensions } from "./file-extensions";
import { ImageFilenameChooser } from "./filename-chooser";
import { FilenameListening } from "./filename-listening";
import { FilenameSuggester, type Suggest } from "./filename-suggester";
import { KebabText, SafeStemText } from "./filename-text";
import { ImageSaver } from "./image-saver";
import {
  AvifType,
  BmpType,
  GifType,
  HeicType,
  HeifType,
  IconType,
  JpegType,
  JxlType,
  PngType,
  SvgType,
  TiffType,
  WebpType,
} from "./image-types";
import { LeftoverListener } from "./leftover-listener";
import { MeaningfulNames } from "./meaningful-names";
import { NavigationReset } from "./navigation-reset";
import { UrlOriginalNames } from "./original-name";
import { PageScript } from "./page-script";
import { PendingNames } from "./pending-names";
import { PickReports } from "./pick-reports";
import { SchemeDocument } from "./scheme-document";
import { SCHEME_POLICY, UNKNOWN_SCHEME } from "./scheme-state";
import { SchemeStore } from "./scheme-store";
import { TabOfSender } from "./sender-tab";
import { SystemClock } from "./system-clock";
import { TabPicker } from "./tab-picker";
import { TabScheme } from "./tab-scheme";
import { TimestampedName } from "./timestamped-name";
import { ToggleController } from "./toggle-controller";
import { ToolbarIcon } from "./toolbar-icon";
import { ToolbarIndicator } from "./toolbar-indicator";
import { ArmedLook, ErrorLook, IdleLook } from "./toolbar-looks";
import { ToolbarScheme } from "./toolbar-scheme";

const indicator = new ToolbarIndicator(new ClosedTabAction(chrome.action), {
  [IDLE]: new IdleLook(),
  [ARMED]: new ArmedLook(),
  [ERROR]: new ErrorLook(),
} satisfies LookSet);
const toolbarScheme = new ToolbarScheme(
  new SchemeStore(chrome.storage.local, UNKNOWN_SCHEME),
  new ToolbarIcon(chrome.action),
  SCHEME_POLICY,
  new SerialQueue(),
);
const clickScheme = new ClickScheme(
  new TabScheme(chrome.scripting),
  toolbarScheme,
);
const schemeDocument = new SchemeDocument(
  chrome.offscreen,
  chrome.runtime,
  OFFSCREEN_DOCUMENT_FILE,
);
const errors = new ChromeErrorExplainer(
  [
    new OwnPageRefusal(),
    new WebStoreRefusal(),
    new FileUrlRefusal(),
    new ActiveTabRefusal(),
  ],
  console,
);
const picker = new TabPicker(
  new PageScript(chrome.scripting, chrome.tabs, PAGE_SCRIPT_FILE),
  new CrosshairCursor(chrome.scripting),
);
// Chrome's filename listener is only registered while one of this
// extension's downloads is waiting for a name, and for a moment at the start.
// The suggester it calls is built
// below, from the names that hold it.
const listening = new FilenameListening(
  chrome.downloads.onDeterminingFilename,
  (item: chrome.downloads.DownloadItem, suggest: Suggest) => {
    suggester.suggest(item, suggest);
  },
);
const names = new PendingNames(listening);
const leftoverListener = new LeftoverListener(listening, (callback) => {
  setTimeout(callback, BACKGROUND_CONFIG.leftoverListenerMs);
});
const toggle = new ToggleController(picker, indicator, errors);
const reports = new PickReports(
  picker,
  new ImageSaver(
    chrome.downloads,
    names,
    new DownloadWatcher(chrome.downloads),
  ),
  indicator,
  errors,
);
const suggester = new FilenameSuggester(
  chrome.runtime.id,
  names,
  new ImageFilenameChooser(
    new UrlOriginalNames(
      BACKGROUND_CONFIG.maxExtensionLength,
      new SafeStemText(BACKGROUND_CONFIG.maxStemLength),
      new MeaningfulNames(BACKGROUND_CONFIG.originalNames),
    ),
    new TimestampedName(
      new SystemClock(Date),
      new KebabText(BACKGROUND_CONFIG.maxTitleLength),
    ),
    new MimeExtensions([
      new JpegType(),
      new PngType(),
      new GifType(),
      new WebpType(),
      new AvifType(),
      new SvgType(),
      new BmpType(),
      new IconType(),
      new TiffType(),
      new HeicType(),
      new HeifType(),
      new JxlType(),
    ]),
  ),
);
const senderTabs = new TabOfSender();
const router = new CommandRouter<BackgroundMessage>(
  new TrustedMessages<BackgroundMessage>(
    BACKGROUND,
    Object.values({
      [SAVE]: new SaveGuard(BACKGROUND_CONFIG.maxMessageText),
      [DISARMED]: new DisarmedGuard(),
      [FAILED]: new FailedGuard(BACKGROUND_CONFIG.maxMessageText),
      [SCHEME]: new SchemeGuard(),
    } satisfies GuardSet<BackgroundMessage>),
    chrome.runtime.id,
  ),
  Object.values({
    [SAVE]: new SaveCommand(reports, senderTabs),
    [DISARMED]: new DisarmedCommand(reports, senderTabs),
    [FAILED]: new FailedCommand(reports, senderTabs),
    [SCHEME]: new SchemeCommand(toolbarScheme),
  } satisfies CommandSet<BackgroundMessage>),
);
const navigation = new NavigationReset(indicator);

chrome.action.onClicked.addListener((tab) => {
  void toggle.toggle(tab);
});
chrome.action.onClicked.addListener((tab) => {
  void clickScheme.clicked(tab);
});
chrome.runtime.onMessage.addListener((message, sender, reply) =>
  router.route(message, sender, reply),
);
chrome.tabs.onUpdated.addListener((tabId, change) => {
  void navigation.changed(tabId, change);
});
// Before the first await, so Chrome finds a listener for the event that woke it.
leftoverListener.clear();
// Chrome starts with no offscreen document, and nothing else wakes the service
// worker then.
chrome.runtime.onStartup.addListener(() => {
  void schemeDocument.open();
});
void schemeDocument.open();
