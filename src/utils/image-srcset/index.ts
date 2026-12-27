import type { GalleryImage } from "@/integrations/gallery";

/**
 * Matches the responsive gallery grid: one column on mobile, two from `sm`,
 * and three from `lg` inside the max-w-4xl page container.
 */
export const CARD_IMAGE_SIZES =
  "(min-width: 1024px) 272px, (min-width: 640px) calc((100vw - 64px) / 2), calc(100vw - 48px)";

const FALLBACK_DERIVATIVE_WIDTH = 640;

function imageUrl(mediaBaseUrl: string, key: string): string {
  return `${mediaBaseUrl}/${encodeURIComponent(key)}`;
}

function derivativeUrl(mediaBaseUrl: string, image: GalleryImage, width: number): string {
  return `${imageUrl(mediaBaseUrl, image.key)}?w=${width}`;
}

function sortedDerivatives(image: GalleryImage) {
  return (image.derivatives ?? []).toSorted((a, b) => a.width - b.width);
}

export function imageSrc(image: GalleryImage, mediaBaseUrl: string): string {
  const derivatives = sortedDerivatives(image);
  if (derivatives.length === 0) {
    return imageUrl(mediaBaseUrl, image.key);
  }
  const fallback = derivatives.reduce((best, candidate) =>
    Math.abs(candidate.width - FALLBACK_DERIVATIVE_WIDTH) <
    Math.abs(best.width - FALLBACK_DERIVATIVE_WIDTH)
      ? candidate
      : best,
  );
  return derivativeUrl(mediaBaseUrl, image, fallback.width);
}

export function imageSrcSet(image: GalleryImage, mediaBaseUrl: string): string | undefined {
  const derivatives = sortedDerivatives(image);
  if (derivatives.length === 0) {
    return undefined;
  }
  return derivatives
    .map(
      (derivative) =>
        `${derivativeUrl(mediaBaseUrl, image, derivative.width)} ${derivative.width}w`,
    )
    .join(", ");
}
