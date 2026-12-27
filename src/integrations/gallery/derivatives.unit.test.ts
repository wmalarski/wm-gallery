import { describe, expect, it } from "vite-plus/test";
import { generateImageDerivatives, IMAGE_DERIVATIVE_QUALITY } from "./derivatives";
import { IMAGE_DERIVATIVE_WIDTHS } from "./index";

function readAll(stream: ReadableStream<Uint8Array>): Promise<number[]> {
  return new Response(stream).arrayBuffer().then((buffer) => [...new Uint8Array(buffer)]);
}

function fakeImages(
  info: { width: number; height: number } | { format: "image/svg+xml" },
  transformed: { width: number; body: Uint8Array<ArrayBuffer> }[] = [],
  outputCalls: { width?: number; format?: string; quality?: number; fit?: string }[] = [],
  failures: number[] = [],
): Pick<ImagesBinding, "info" | "input"> {
  let transformIndex = 0;
  return {
    async info(stream) {
      await readAll(stream);
      return "format" in info
        ? info
        : { format: "image/jpeg", fileSize: 3, width: info.width, height: info.height };
    },
    input(stream) {
      const inputBytes = stream;
      const transform = {
        width: undefined as number | undefined,
        fit: undefined as string | undefined,
        transform(options: ImageTransform) {
          transform.width = options.width;
          transform.fit = options.fit;
          return transform;
        },
        output(options: ImageOutputOptions) {
          const width = transform.width;
          outputCalls.push({
            width,
            format: options.format,
            quality: options.quality,
            fit: transform.fit,
          });
          const currentIndex = transformIndex++;
          if (width !== undefined && failures.includes(width)) {
            return {
              response: () => new Response("failed", { status: 500 }),
            } as ImageTransformationResult;
          }
          const candidate = transformed.find((item) => item.width === width);
          return {
            response: () =>
              new Response(candidate ? candidate.body : new Uint8Array([currentIndex]), {
                status: 200,
              }),
            image: () => inputBytes,
            contentType: () => options.format ?? "application/octet-stream",
          } as ImageTransformationResult;
        },
      };
      return transform as unknown as ImageTransformer;
    },
  } as Pick<ImagesBinding, "info" | "input">;
}

describe("image derivatives", () => {
  it("renders standard WebP widths up to the original width", async () => {
    const outputCalls: { width?: number; format?: string; quality?: number; fit?: string }[] = [];
    const images = fakeImages(
      { width: 1000, height: 800 },
      IMAGE_DERIVATIVE_WIDTHS.filter((width) => width <= 1000).map((width) => ({
        width,
        body: new Uint8Array([width % 256, 1, 2]),
      })),
      outputCalls,
    );

    const result = await generateImageDerivatives(images, new Uint8Array([1, 2, 3]));

    expect(result.width).toBe(1000);
    expect(result.height).toBe(800);
    expect(outputCalls).toEqual([
      { width: 320, format: "image/webp", quality: IMAGE_DERIVATIVE_QUALITY, fit: "scale-down" },
      { width: 640, format: "image/webp", quality: IMAGE_DERIVATIVE_QUALITY, fit: "scale-down" },
      { width: 960, format: "image/webp", quality: IMAGE_DERIVATIVE_QUALITY, fit: "scale-down" },
    ]);
    expect(result.derivatives.map((derivative) => derivative.width)).toEqual([320, 640, 960]);
    expect(result.derivatives.every((derivative) => derivative.contentType === "image/webp")).toBe(
      true,
    );
    expect([...(result.derivatives[0]!.body as Uint8Array)]).toEqual([64, 1, 2]);
  });

  it("skips derivatives for images narrower than the smallest width", async () => {
    const outputCalls: { width?: number; format?: string; quality?: number; fit?: string }[] = [];
    const images = fakeImages({ width: 200, height: 150 }, [], outputCalls);

    const result = await generateImageDerivatives(images, new Uint8Array([1, 2, 3]));

    expect(result).toEqual({ width: 200, height: 150, derivatives: [] });
    expect(outputCalls).toEqual([]);
  });

  it("rejects failed transformations and non-raster inputs", async () => {
    const images = fakeImages({ width: 640, height: 480 }, [], [], [640]);
    await expect(generateImageDerivatives(images, new Uint8Array([1, 2, 3]))).rejects.toThrow(
      "status 500",
    );

    const svg = fakeImages({ format: "image/svg+xml" });
    await expect(generateImageDerivatives(svg, new Uint8Array([1, 2, 3]))).rejects.toBeInstanceOf(
      TypeError,
    );
  });
});
