import { formatPercent, scoreTone } from "@/utils/format";

describe("format helpers", () => {
  it("formats positive percent with explicit plus sign", () => {
    expect(formatPercent(2.345)).toBe("+2.35%");
  });

  it("returns score tone by threshold", () => {
    expect(scoreTone(80)).toBe("text-emerald-300");
    expect(scoreTone(55)).toBe("text-amber-300");
    expect(scoreTone(20)).toBe("text-zinc-300");
  });
});
