const MAX_SOURCE_BYTES = 15 * 1024 * 1024;
const MAX_GIF_BYTES = 2 * 1024 * 1024;
const MAX_STILL_BYTES = 500 * 1024;
const MAX_SIDE = 960;
const GIF_SIDES = [480, 360, 280, 200];
const MAX_FRAMES = 120;
const MAX_FRAMES_FALLBACK = 60;

const EXT_TYPES = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  jfif: "image/jpeg",
  png: "image/png",
  apng: "image/apng",
  gif: "image/gif",
  webp: "image/webp",
  avif: "image/avif",
  bmp: "image/bmp",
  ico: "image/x-icon",
  heic: "image/heic",
  heif: "image/heif",
  tif: "image/tiff",
  tiff: "image/tiff",
};

const ANIMATED = new Set(["image/gif", "image/webp", "image/avif", "image/apng", "image/png"]);

export const IMAGE_ACCEPT = [
  ...new Set(Object.values(EXT_TYPES)),
  ...Object.keys(EXT_TYPES).map((ext) => `.${ext}`),
].join(",");

function realType(file) {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (ext === "apng") return "image/apng";
  return file.type || EXT_TYPES[ext] || "";
}

function makeCanvas(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return [canvas, canvas.getContext("2d", { willReadFrequently: true })];
}

function fit(width, height, side) {
  const scale = Math.min(1, side / Math.max(width, height));
  return [Math.max(1, Math.round(width * scale)), Math.max(1, Math.round(height * scale))];
}

function toBlob(canvas, type, quality) {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

function hasAlpha(ctx, width, height) {
  const data = ctx.getImageData(0, 0, width, height).data;
  for (let i = 3; i < data.length; i += 16) if (data[i] < 250) return true;
  return false;
}

async function openDecoder(file, type) {
  if (typeof ImageDecoder === "undefined" || !ANIMATED.has(type)) return null;
  const decoderType = type === "image/apng" ? "image/png" : type;

  try {
    if (!(await ImageDecoder.isTypeSupported(decoderType))) return null;
    const decoder = new ImageDecoder({ data: await file.arrayBuffer(), type: decoderType });
    await decoder.tracks.ready;
    const frames = decoder.tracks.selectedTrack?.frameCount ?? 1;
    if (frames > 1) return { decoder, frames };
    decoder.close();
  } catch {}
  return null;
}

async function readFrames(decoder, total, limit) {
  const step = Math.max(1, Math.ceil(total / limit));
  const frames = [];

  for (let i = 0; i < total; i += step) {
    let delay = 0;
    let image;
    for (let j = i; j < Math.min(total, i + step); j++) {
      const result = await decoder.decode({ frameIndex: j });
      delay += (result.image.duration ?? 100_000) / 1000;
      if (j === i) image = result.image;
      else result.image.close();
    }
    frames.push({ image, delay: Math.max(20, Math.round(delay)) });
  }

  return frames;
}

async function encodeGif(frames, side) {
  const { GIFEncoder, quantize, applyPalette } = await import("gifenc");
  const [width, height] = fit(frames[0].image.displayWidth, frames[0].image.displayHeight, side);
  const [, ctx] = makeCanvas(width, height);
  const gif = GIFEncoder();

  for (const { image, delay } of frames) {
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(image, 0, 0, width, height);
    const { data } = ctx.getImageData(0, 0, width, height);

    const palette = quantize(data, 256, { format: "rgba4444", oneBitAlpha: true });
    const index = applyPalette(data, palette, "rgba4444");
    const transparentIndex = palette.findIndex((color) => color[3] === 0);

    gif.writeFrame(index, width, height, {
      palette,
      delay,
      dispose: 2,
      transparent: transparentIndex >= 0,
      transparentIndex: Math.max(0, transparentIndex),
    });
  }

  gif.finish();
  return new Blob([gif.bytes()], { type: "image/gif" });
}

async function animatedToGif(decoder, total) {
  for (const limit of [MAX_FRAMES, MAX_FRAMES_FALLBACK]) {
    const frames = await readFrames(decoder, total, limit);
    try {
      for (const side of GIF_SIDES) {
        const blob = await encodeGif(frames, side);
        if (blob.size <= MAX_GIF_BYTES) return new File([blob], "nota.gif", { type: "image/gif" });
      }
    } finally {
      frames.forEach(({ image }) => image.close());
    }
  }
  throw new Error("pesada");
}

async function stillImage(file, type) {
  const bitmap = await createImageBitmap(file);
  const [width, height] = fit(bitmap.width, bitmap.height, MAX_SIDE);
  const [canvas, ctx] = makeCanvas(width, height);
  ctx.drawImage(bitmap, 0, 0, width, height);

  if (type !== "image/jpeg" && hasAlpha(ctx, width, height)) {
    const png = await toBlob(canvas, "image/png");
    if (png && png.size <= MAX_STILL_BYTES) {
      bitmap.close?.();
      return new File([png], "nota.png", { type: "image/png" });
    }
  }

  ctx.globalCompositeOperation = "destination-over";
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  bitmap.close?.();

  for (const quality of [0.85, 0.72, 0.6, 0.45]) {
    const blob = await toBlob(canvas, "image/jpeg", quality);
    if (blob && blob.size <= MAX_STILL_BYTES) return new File([blob], "nota.jpg", { type: "image/jpeg" });
  }

  throw new Error("pesada");
}

export async function shrinkImage(file) {
  const type = realType(file);
  if (!type.startsWith("image/") || type === "image/svg+xml") throw new Error("tipo");
  if (file.size > MAX_SOURCE_BYTES) throw new Error("pesada");

  if (type === "image/gif" && file.size <= MAX_GIF_BYTES) return file;

  const animated = await openDecoder(file, type);
  if (animated) {
    try {
      return await animatedToGif(animated.decoder, animated.frames);
    } finally {
      animated.decoder.close();
    }
  }

  try {
    return await stillImage(file, type);
  } catch (error) {
    throw error?.message === "pesada" ? error : new Error("tipo");
  }
}
