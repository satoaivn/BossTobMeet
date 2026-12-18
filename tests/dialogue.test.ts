import { it, expect } from "vitest";
import { pickDialogue } from "../src/game/dialogue";
it("has Vietnamese lines for every situation", () => {
  for (const k of [
    "start",
    "hit",
    "brawl",
    "walker",
    "coffee",
    "trash",
    "mop",
    "heal",
    "boost",
    "elevator",
    "wobble",
    "nearFinish",
    "win",
  ] as const) {
    expect(pickDialogue(k, 1, "male")).toMatch(/[^\x00-\x7F]/);
    expect(pickDialogue(k, 1, "female")).toMatch(/[^\x00-\x7F]/);
  }
  expect(pickDialogue("coffee", 0, "female")).toContain("chị");
  expect(pickDialogue("coffee", 0, "male")).toContain("vest");
});
