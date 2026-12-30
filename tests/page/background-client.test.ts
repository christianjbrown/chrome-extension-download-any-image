import { BackgroundClient } from "../../src/page/background-client";
import { UserFacingError } from "../../src/shared/plain-words";

const log = { error: vi.fn() };

describe("BackgroundClient", () => {
  it.each([
    [
      (client: BackgroundClient) => {
        client.picked("https://x/a.png", "A");
      },
      {
        target: "background",
        type: "save",
        url: "https://x/a.png",
        title: "A",
      },
    ],
    [
      (client: BackgroundClient) => {
        client.disarmed();
      },
      { target: "background", type: "disarmed" },
    ],
    [
      (client: BackgroundClient) => {
        client.failed(new UserFacingError("no"));
      },
      { target: "background", type: "failed", sentence: "no" },
    ],
  ])("sends %#", (send, message) => {
    const sendMessage = vi.fn().mockResolvedValue(undefined);

    send(new BackgroundClient({ sendMessage }, log));

    expect(sendMessage).toHaveBeenCalledWith(message);
  });

  it("keeps an unknown error to this page's console", () => {
    const sendMessage = vi.fn().mockResolvedValue(undefined);
    const error = new TypeError("Failed to fetch https://x/secret");

    new BackgroundClient({ sendMessage }, log).failed(error);

    expect(sendMessage).toHaveBeenCalledWith({
      target: "background",
      type: "failed",
      sentence: undefined,
    });
    expect(log.error).toHaveBeenCalledWith(expect.any(String), error);
  });

  it("does not mind a service worker that is not there", async () => {
    const sendMessage = vi.fn().mockRejectedValue(new Error("gone"));

    new BackgroundClient({ sendMessage }, log).disarmed();

    await expect(sendMessage.mock.results[0]!.value).rejects.toThrow("gone");
  });
});
