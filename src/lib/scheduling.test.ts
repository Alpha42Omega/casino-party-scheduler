import { describe, expect, it } from "vitest";
import { rangesOverlap } from "./scheduling";

function range(dateStr: string, startTime: string, endTime: string) {
  return { date: new Date(`${dateStr}T00:00:00`), startTime, endTime };
}

describe("rangesOverlap", () => {
  it("returns true when times overlap on the same day", () => {
    const a = range("2026-12-15", "18:00", "22:00");
    const b = range("2026-12-15", "19:00", "23:00");
    expect(rangesOverlap(a, b)).toBe(true);
  });

  it("returns false for back-to-back ranges that only touch at the boundary", () => {
    const a = range("2026-12-15", "18:00", "20:00");
    const b = range("2026-12-15", "20:00", "22:00");
    expect(rangesOverlap(a, b)).toBe(false);
  });

  it("returns false when the dates differ, even if times overlap", () => {
    const a = range("2026-12-15", "18:00", "22:00");
    const b = range("2026-12-16", "18:00", "22:00");
    expect(rangesOverlap(a, b)).toBe(false);
  });

  it("returns true when one range fully contains the other", () => {
    const a = range("2026-12-15", "18:00", "23:00");
    const b = range("2026-12-15", "19:00", "20:00");
    expect(rangesOverlap(a, b)).toBe(true);
  });

  it("returns true for identical ranges", () => {
    const a = range("2026-12-15", "18:00", "22:00");
    const b = range("2026-12-15", "18:00", "22:00");
    expect(rangesOverlap(a, b)).toBe(true);
  });

  it("is symmetric regardless of argument order", () => {
    const a = range("2026-12-15", "18:00", "22:00");
    const b = range("2026-12-15", "19:00", "23:00");
    expect(rangesOverlap(a, b)).toBe(rangesOverlap(b, a));
  });
});
