import { IMAGE_DERIVATIVE_WIDTHS } from "./index";
import type { ImageDerivativeUpload } from "./index";

export const IMAGE_DERIVATIVE_QUALITY = 80;

export interface GeneratedImageDerivatives {
  width: number;
  height: number;
  derivatives: ImageDerivativeUpload[];
}

function bytesToStream(bytes: Uint8Array<ArrayBuffer>): ReadableStream<Uint8Array<ArrayBuffer>> {
  return new ReadableStream({
    start(controller) {
      controller.enqueue(bytes);
      controller.close();
    },
  });
}

/**
 * Reads the source dimensions and renders WebP derivatives for the standard
 * responsive widths that fit within the original image. Larger widths are
 * skipped so smaller uploads are never upscaled.
 */
export async function generateImageDerivatives(
  images: Pick<ImagesBinding, "info" | "input">,
  bytes: Uint8Array<ArrayBuffer>,
): Promise<GeneratedImageDerivatives> {
  const info = await images.info(bytesToStream(bytes));
  if (!("width" in info) || info.width < 1 || info.height < 1) {
    throw new TypeError("Unsupported image dimensions");
  }

  const derivatives: ImageDerivativeUpload[] = [];
  for (const width of IMAGE_DERIVATIVE_WIDTHS) {
    if (width > info.width) {
      continue;
    }
    const result = await images
      .input(bytesToStream(bytes))
      .transform({ width, fit: "scale-down" })
      .output({ format: "image/webp", quality: IMAGE_DERIVATIVE_QUALITY });
    const response = result.response();
    if (!response.ok) {
      throw new Error(`Image derivative generation failed with status ${response.status}`);
    }
    derivatives.push({
      width,
      contentType: "image/webp",
      body: new Uint8Array(await response.arrayBuffer()),
    });
  }

  return {
    width: info.width,
    height: info.height,
    derivatives,
  };
}
