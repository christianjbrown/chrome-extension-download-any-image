import { PickReports } from "../../src/background/pick-reports";
import { GENERIC_SENTENCE } from "../../src/shared/plain-words";
import { fakeIndicator, fakePicker, plainErrors } from "./fakes";

function setup() {
  const picker = fakePicker();
  const indicator = fakeIndicator();
  const saver = { save: vi.fn().mockResolvedValue(undefined) };
  return {
    picker,
    indicator,
    saver,
    reports: new PickReports(picker, saver, indicator, plainErrors),
  };
}

describe("PickReports", () => {
  it("stops the other frames, saves the image and clears the button", async () => {
    const { picker, indicator, saver, reports } = setup();

    await reports.picked(9, "https://x/cat.png", "Cats");

    expect(picker.disarm).toHaveBeenCalledWith(9);
    expect(saver.save).toHaveBeenCalledWith("https://x/cat.png", "Cats");
    expect(indicator.show).toHaveBeenCalledWith(9, { kind: "idle" });
  });

  it("shows why a download failed", async () => {
    const { indicator, saver, reports } = setup();
    saver.save.mockRejectedValueOnce(new Error("SERVER_FORBIDDEN"));

    await reports.picked(9, "https://x/cat.png", "Cats");

    expect(indicator.show).toHaveBeenCalledWith(9, {
      kind: "error",
      reason: "explained: SERVER_FORBIDDEN",
    });
  });

  it("clears the button when the page stopped by itself", async () => {
    const { picker, indicator, reports } = setup();

    await reports.disarmed(9);

    expect(picker.disarm).toHaveBeenCalledWith(9);
    expect(indicator.show).toHaveBeenCalledWith(9, { kind: "idle" });
  });

  it("shows the page's reason when it could not read the image", async () => {
    const { picker, indicator, reports } = setup();

    await reports.failed(9, "tainted");

    expect(picker.disarm).toHaveBeenCalledWith(9);
    expect(indicator.show).toHaveBeenCalledWith(9, {
      kind: "error",
      reason: "tainted",
    });
  });

  it("says only that something went wrong when the page had no sentence", async () => {
    const { indicator, reports } = setup();

    await reports.failed(9, undefined);

    expect(indicator.show).toHaveBeenCalledWith(9, {
      kind: "error",
      reason: GENERIC_SENTENCE,
    });
  });
});
