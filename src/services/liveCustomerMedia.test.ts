import { describe, expect, it } from "vitest";
import { cleanMediaFlags } from "./liveCustomerMedia";
describe("permanent customer media flags", () => {
  it("preserves explicit unpublished state", () => expect(cleanMediaFlags({ videos: { "video-1": false } }).videos["video-1"]).toBe(false));
  it("does not turn malformed values into publication consent", () => expect(cleanMediaFlags({ photos: { story: "yes" }, videos: null })).toEqual({ photos: {}, videos: {} }));
});