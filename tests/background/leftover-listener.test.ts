import { LeftoverListener } from "../../src/background/leftover-listener";

describe("LeftoverListener", () => {
  it("listens at once, and lets go when the moment is over", () => {
    const listening = { hold: vi.fn(), release: vi.fn() };
    const waiting: (() => void)[] = [];

    new LeftoverListener(listening, (callback) => {
      waiting.push(callback);
    }).clear();

    expect(listening.hold).toHaveBeenCalledTimes(1);
    expect(listening.release).not.toHaveBeenCalled();

    waiting.forEach((callback) => {
      callback();
    });
    expect(listening.release).toHaveBeenCalledTimes(1);
  });
});
