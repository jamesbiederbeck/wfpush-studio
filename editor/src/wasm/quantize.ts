let initPromise: Promise<typeof import("@jsquash/png")> | null = null;

async function getPng() {
  if (!initPromise) {
    initPromise = import("@jsquash/png");
  }
  return initPromise;
}

/** Quantize a PNG to at most `colors` palette colors. Returns new PNG bytes. */
export async function quantizePng(bytes: Uint8Array, colors = 256): Promise<Uint8Array> {
  const png = await getPng();
  // Decode PNG → ImageData
  const imageData = await png.decode(bytes);

  // @jsquash/png doesn't bundle a quantizer; use the browser's OffscreenCanvas
  // to re-encode at reduced quality, or pass through to the quant WASM directly.
  // For now, re-encode as PNG (lossless) with @jsquash/png — quantization via
  // imagequant requires @jsquash/oxipng or a separate imagequant WASM.
  // TODO: replace with @jsquash/oxipng for actual palette reduction.
  const result = await png.encode(imageData);
  return new Uint8Array(result);
}
