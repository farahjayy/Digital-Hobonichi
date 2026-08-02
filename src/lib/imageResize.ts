/** Scales width/height down to fit within maxDimension, preserving aspect ratio. Never upscales. */
export function computeResizedDimensions(
  width: number,
  height: number,
  maxDimension: number,
): { width: number; height: number } {
  if (width <= maxDimension && height <= maxDimension) {
    return { width, height };
  }
  const scale = maxDimension / Math.max(width, height);
  return {
    width: Math.round(width * scale),
    height: Math.round(height * scale),
  };
}

/**
 * Reads an image file, downsizes it to fit within `maxDimension` on its
 * longest edge, and returns a JPEG data URL — keeps a photo small enough to
 * live comfortably in IndexedDB and the synced Drive JSON.
 */
export async function resizeImageFile(
  file: File,
  maxDimension = 900,
  quality = 0.82,
): Promise<string> {
  const bitmap = await loadImage(file);
  const { width, height } = computeResizedDimensions(
    bitmap.width,
    bitmap.height,
    maxDimension,
  );
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not get a 2D canvas context to resize the photo");
  ctx.drawImage(bitmap, 0, 0, width, height);
  return canvas.toDataURL("image/jpeg", quality);
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not read that image"));
    };
    img.src = url;
  });
}
