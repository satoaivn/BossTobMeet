import { describe, it, expect } from "vitest";
import {
  TOTAL_DISTANCE,
  FLOOR_LENGTH,
  MAX_HEARTS,
  FLOORS,
  DEFAULT_SETTINGS,
} from "../src/types/game";

describe("game constants", () => {
  it("defines 2000m across 4 floors of 500m each and 5 hearts", () => {
    expect(TOTAL_DISTANCE).toBe(2000);
    expect(FLOOR_LENGTH).toBe(500);
    expect(MAX_HEARTS).toBe(5);
    expect(FLOORS).toHaveLength(4);
    expect(DEFAULT_SETTINGS.assist).toBe(true);
    expect(DEFAULT_SETTINGS.quality).toBe(2);
  });
});
