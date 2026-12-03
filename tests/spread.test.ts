import { describe, expect, it } from "vitest";
import { overlapOffsets } from "@/lib/map/spread";

describe("overlapOffsets", () => {
  it("leaves lone points alone", () => {
    const m = overlapOffsets([{ id: "a", lat: 60.1, lon: 24.9 }, { id: "b", lat: 60.2, lon: 24.9 }]);
    expect(m.size).toBe(0);
  });

  it("puts co-located points on a circle, far enough apart to click", () => {
    const pts = [
      { id: "maria01", lat: 60.16716, lon: 24.92137 },
      { id: "saidot", lat: 60.16716, lon: 24.92137 },
      { id: "third", lat: 60.16717, lon: 24.92138 },
    ];
    const m = overlapOffsets(pts);
    const offs = pts.map((p) => m.get(p.id)!);
    for (let i = 0; i < offs.length; i++)
      for (let j = i + 1; j < offs.length; j++)
        expect(Math.hypot(offs[i]![0] - offs[j]![0], offs[i]![1] - offs[j]![1])).toBeGreaterThanOrEqual(36);
  });
});
