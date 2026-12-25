import * as v from "valibot";

export interface ImageTransforms {
  /** Contrast percentage; 100 leaves the image unchanged. */
  contrast: number;
  grayscale: boolean;
  /** Maximum number of unique colors; 0 keeps the original colors. */
  colors: number;
}

export const DEFAULT_IMAGE_TRANSFORMS: ImageTransforms = {
  contrast: 100,
  grayscale: false,
  colors: 0,
};

export const CONTRAST_MIN = 50;
export const CONTRAST_MAX = 200;
export const CONTRAST_STEP = 1;

/**
 * Per-channel quantization levels are cube roots of these values, so each
 * option keeps at most that many unique RGB colors.
 */
export const COLOR_COUNT_OPTIONS = [8, 27, 64, 125, 216, 343, 512] as const;

export const CONTRAST_PARAM = "contrast";
export const GRAYSCALE_PARAM = "grayscale";
export const COLORS_PARAM = "colors";

function clampContrast(value: number): number {
  return Math.min(CONTRAST_MAX, Math.max(CONTRAST_MIN, Math.round(value)));
}

const contrastParamSchema = v.pipe(
  v.string(),
  v.trim(),
  v.regex(/^\d+(\.\d+)?$/),
  v.transform(Number),
  v.finite(),
  // Accept CSS-style ratios (for example `contrast=1.5`) as well as
  // percentages (`contrast=150`).
  v.transform((value) => (value > 0 && value <= 3 ? value * 100 : value)),
  v.transform(clampContrast),
);

const grayscaleParamSchema = v.pipe(
  v.picklist(["", "1", "true", "on"]),
  v.transform(() => true),
);

const colorsParamSchema = v.pipe(
  v.string(),
  v.trim(),
  v.regex(/^\d+$/),
  v.transform(Number),
  v.safeInteger(),
  v.minValue(COLOR_COUNT_OPTIONS[0]),
  v.transform((value): number => {
    const matchingOption = [...COLOR_COUNT_OPTIONS].reverse().find((option) => option <= value);
    return matchingOption ?? COLOR_COUNT_OPTIONS[0];
  }),
);

const imageTransformSearchSchema = v.object({
  contrast: v.fallback(contrastParamSchema, DEFAULT_IMAGE_TRANSFORMS.contrast),
  grayscale: v.fallback(grayscaleParamSchema, DEFAULT_IMAGE_TRANSFORMS.grayscale),
  colors: v.fallback(colorsParamSchema, DEFAULT_IMAGE_TRANSFORMS.colors),
});

export function parseImageTransforms(search: string | URLSearchParams): ImageTransforms {
  const params = typeof search === "string" ? new URLSearchParams(search) : search;
  const parsed = v.safeParse(imageTransformSearchSchema, {
    contrast: params.get(CONTRAST_PARAM),
    grayscale: params.get(GRAYSCALE_PARAM),
    colors: params.get(COLORS_PARAM),
  });
  return parsed.success ? parsed.output : DEFAULT_IMAGE_TRANSFORMS;
}

export function setImageTransformSearchParams(
  searchParams: URLSearchParams,
  transforms: ImageTransforms,
): void {
  const contrast = clampContrast(transforms.contrast);
  if (contrast === DEFAULT_IMAGE_TRANSFORMS.contrast) {
    searchParams.delete(CONTRAST_PARAM);
  } else {
    searchParams.set(CONTRAST_PARAM, String(contrast));
  }

  if (transforms.grayscale) {
    searchParams.set(GRAYSCALE_PARAM, "1");
  } else {
    searchParams.delete(GRAYSCALE_PARAM);
  }

  if (transforms.colors > 0) {
    searchParams.set(COLORS_PARAM, String(transforms.colors));
  } else {
    searchParams.delete(COLORS_PARAM);
  }
}

export function syncImageTransformsToUrl(transforms: ImageTransforms): void {
  if (typeof window === "undefined") {
    return;
  }
  const url = new URL(window.location.href);
  setImageTransformSearchParams(url.searchParams, transforms);
  if (url.href !== window.location.href) {
    window.history.replaceState(window.history.state, "", url);
  }
}

export function hasActiveImageTransforms(transforms: ImageTransforms): boolean {
  return (
    transforms.contrast !== DEFAULT_IMAGE_TRANSFORMS.contrast ||
    transforms.grayscale ||
    transforms.colors > 0
  );
}

export function getColorLevels(colors: number): number {
  const optionIndex = COLOR_COUNT_OPTIONS.indexOf(colors as (typeof COLOR_COUNT_OPTIONS)[number]);
  return optionIndex === -1 ? 0 : optionIndex + 2;
}

function formatNumber(value: number): string {
  return Number(value.toFixed(4)).toString();
}

export function buildQuantizationTableValues(colors: number): string | undefined {
  const levels = getColorLevels(colors);
  if (levels < 2) {
    return undefined;
  }
  return Array.from({ length: levels }, (_, index) => formatNumber(index / (levels - 1))).join(" ");
}

export function buildImageFilter(
  transforms: ImageTransforms,
  posterizeFilterId?: string,
): string | undefined {
  const filters: string[] = [];
  if (transforms.grayscale) {
    filters.push("grayscale(1)");
  }
  if (transforms.contrast !== DEFAULT_IMAGE_TRANSFORMS.contrast) {
    filters.push(`contrast(${formatNumber(transforms.contrast / 100)})`);
  }
  if (transforms.colors > 0 && posterizeFilterId) {
    filters.push(`url(#${posterizeFilterId})`);
  }
  return filters.length > 0 ? filters.join(" ") : undefined;
}
