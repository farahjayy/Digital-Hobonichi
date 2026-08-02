import { describe, expect, test } from "vitest";
import { computeResizedDimensions } from "../src/lib/imageResize";

describe("computeResizedDimensions", () => {
  test("leaves an image untouched when already within bounds", () => {
    expect(computeResizedDimensions(400, 300, 900)).toEqual({ width: 400, height: 300 });
  });

  test("scales down a landscape image, preserving aspect ratio", () => {
    expect(computeResizedDimensions(3000, 1500, 900)).toEqual({ width: 900, height: 450 });
  });

  test("scales down a portrait image by its longest edge", () => {
    expect(computeResizedDimensions(1500, 3000, 900)).toEqual({ width: 450, height: 900 });
  });

  test("never upscales a small image", () => {
    expect(computeResizedDimensions(200, 150, 900)).toEqual({ width: 200, height: 150 });
  });

  test("handles a square image exactly at the boundary", () => {
    expect(computeResizedDimensions(900, 900, 900)).toEqual({ width: 900, height: 900 });
  });
});
