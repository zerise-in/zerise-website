/**
 * Resizes an image File client-side to max 768x1024 WebP/JPEG before sending to /api/try-on.
 */
export async function compressImageClientSide(
  file: File,
  maxWidth = 768,
  maxHeight = 1024
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file"));
      img.onload = () => {
        let { width, height } = img;
        const ratio = Math.min(maxWidth / width, maxHeight / height, 1);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas not supported"));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.86));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Stamps a subtle `zerise.in` watermark in the bottom-right corner and downloads the look.
 */
export async function downloadLookWithWatermark(
  imageDataUrl: string,
  productCode: string
): Promise<void> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onerror = () => reject(new Error("Failed to load result image"));
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas not supported"));
        return;
      }
      ctx.drawImage(img, 0, 0);

      const fontSize = Math.max(14, Math.round(img.width * 0.028));
      ctx.font = `600 ${fontSize}px -apple-system, BlinkMacSystemFont, sans-serif`;
      ctx.textAlign = "right";
      ctx.textBaseline = "bottom";

      const pad = Math.round(fontSize * 0.85);
      const text = `zerise.in • ${productCode}`;

      // Subtle shadow for legibility on any garment/background
      ctx.fillStyle = "rgba(10, 10, 10, 0.55)";
      ctx.fillText(text, img.width - pad + 1, img.height - pad + 1);

      ctx.fillStyle = "rgba(255, 255, 255, 0.90)";
      ctx.fillText(text, img.width - pad, img.height - pad);

      const link = document.createElement("a");
      link.download = `zerise-${productCode.toLowerCase()}-look.jpg`;
      link.href = canvas.toDataURL("image/jpeg", 0.92);
      link.click();
      resolve();
    };
    img.src = imageDataUrl;
  });
}
