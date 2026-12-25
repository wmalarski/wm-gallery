import { describe, expect, it } from "vite-plus/test";
import {
  DEFAULT_IMAGE_TRANSFORMS,
  buildImageFilter,
  buildQuantizationTableValues,
  getColorLevels,
  hasActiveImageTransforms,
  parseImageTransforms,
  setImageTransformSearchParams,
} from ".";
import type { ImageTransforms } from ".";

describe("image transforms", () => {
  it("parses defaults from an empty search", () => {
    expect(parseImageTransforms("")).toEqual(DEFAULT_IMAGE_TRANSFORMS);
    expect(parseImageTransforms(new URLSearchParams())).toEqual(DEFAULT_IMAGE_TRANSFORMS);
  });

  it("parses contrast as a percentage or CSS ratio and clamps it", () => {
    expect(parseImageTransforms("?contrast=150").contrast).toBe(150);
    expect(parseImageTransforms("?contrast=1.5").contrast).toBe(150);
    expect(parseImageTransforms("?contrast=0.5").contrast).toBe(50);
    expect(parseImageTransforms("?contrast=999").contrast).toBe(200);
    expect(parseImageTransforms("?contrast=10").contrast).toBe(50);
    expect(parseImageTransforms("?contrast=abc").contrast).toBe(100);
  });

  it("parses grayscale flags", () => {
    expect(parseImageTransforms("?grayscale=1").grayscale).toBe(true);
    expect(parseImageTransforms("?grayscale=true").grayscale).toBe(true);
    expect(parseImageTransforms("?grayscale").grayscale).toBe(true);
    expect(parseImageTransforms("?grayscale=0").grayscale).toBe(false);
  });

  it("parses supported color counts and snaps others down to a supported preset", () => {
    expect(parseImageTransforms("?colors=8").colors).toBe(8);
    expect(parseImageTransforms("?colors=216").colors).toBe(216);
    expect(parseImageTransforms("?colors=16").colors).toBe(8);
    expect(parseImageTransforms("?colors=4").colors).toBe(0);
    expect(parseImageTransforms("?colors=1000").colors).toBe(512);
    expect(parseImageTransforms("?colors=abc").colors).toBe(0);
  });

  it("writes only non-default values to search params", () => {
    const params = new URLSearchParams("page=2&contrast=150&grayscale=1&colors=8");
    setImageTransformSearchParams(params, DEFAULT_IMAGE_TRANSFORMS);

    expect(params.get("page")).toBe("2");
    expect(params.has("contrast")).toBe(false);
    expect(params.has("grayscale")).toBe(false);
    expect(params.has("colors")).toBe(false);

    setImageTransformSearchParams(params, {
      contrast: 125,
      grayscale: true,
      colors: 27,
    });

    expect(params.get("page")).toBe("2");
    expect(params.get("contrast")).toBe("125");
    expect(params.get("grayscale")).toBe("1");
    expect(params.get("colors")).toBe("27");
  });

  it("detects active adjustments", () => {
    expect(hasActiveImageTransforms(DEFAULT_IMAGE_TRANSFORMS)).toBe(false);
    expect(hasActiveImageTransforms({ ...DEFAULT_IMAGE_TRANSFORMS, contrast: 120 })).toBe(true);
    expect(hasActiveImageTransforms({ ...DEFAULT_IMAGE_TRANSFORMS, grayscale: true })).toBe(true);
    expect(hasActiveImageTransforms({ ...DEFAULT_IMAGE_TRANSFORMS, colors: 8 })).toBe(true);
  });

  it("maps color counts to per-channel levels and discrete tables", () => {
    expect(getColorLevels(0)).toBe(0);
    expect(getColorLevels(8)).toBe(2);
    expect(getColorLevels(64)).toBe(4);
    expect(getColorLevels(512)).toBe(8);
    expect(buildQuantizationTableValues(0)).toBeUndefined();
    expect(buildQuantizationTableValues(8)).toBe("0 1");
    expect(buildQuantizationTableValues(64)).toBe("0 0.3333 0.6667 1");
  });

  it("builds a CSS filter for the selected adjustments", () => {
    const transform = (overrides: Partial<ImageTransforms> = {}): ImageTransforms => ({
      ...DEFAULT_IMAGE_TRANSFORMS,
      ...overrides,
    });

    expect(buildImageFilter(transform(), "posterize")).toBeUndefined();
    expect(buildImageFilter(transform({ grayscale: true }), "posterize")).toBe("grayscale(1)");
    expect(buildImageFilter(transform({ contrast: 150 }), "posterize")).toBe("contrast(1.5)");
    expect(buildImageFilter(transform({ colors: 8 }), "posterize")).toBe("url(#posterize)");
    expect(
      buildImageFilter(transform({ contrast: 125, grayscale: true, colors: 64 }), "posterize"),
    ).toBe("grayscale(1) contrast(1.25) url(#posterize)");
  });
});
