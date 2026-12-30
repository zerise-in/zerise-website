export interface PreparedTryOnImage {
  dataUrl: string;
  /** Normalized crop box (0..1) of the original photo inside the 768x1024 3:4 canvas */
  cropBox: { x: number; y: number; w: number; h: number };
}

/**
 * Prepares a user photo for IDM-VTON (exact 768x1024 3:4 canvas) WITHOUT squishing/flattening:
 * Scales the image proportionally to fit inside 768x1024 and pads any extra space cleanly,
 * returning cropBox so the generated result can be cropped back to the original aspect ratio.
 */
export async function prepareTryOnImage(
  file: File,
  targetW = 768,
  targetH = 1024
): Promise<PreparedTryOnImage> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image file"));
      img.onload = () => {
        const scale = Math.min(targetW / img.width, targetH / img.height);
        const drawW = Math.round(img.width * scale);
        const drawH = Math.round(img.height * scale);
        const offsetX = Math.round((targetW - drawW) / 2);
        const offsetY = Math.round((targetH - drawH) / 2);

        const canvas = document.createElement("canvas");
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas not supported"));
          return;
        }

        // Neutral studio backdrop fill for padding
        ctx.fillStyle = "#F5F5F5";
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

        resolve({
          dataUrl: canvas.toDataURL("image/jpeg", 0.92),
          cropBox: {
            x: offsetX / targetW,
            y: offsetY / targetH,
            w: drawW / targetW,
            h: drawH / targetH,
          },
        });
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Crops the 768x1024 IDM-VTON output back to the user's original photo proportions
 * so there is zero stretching or flattening.
 */
export async function restoreAspectFromTryOnResult(
  resultDataUrl: string,
  cropBox: { x: number; y: number; w: number; h: number }
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onerror = () => resolve(resultDataUrl);
    img.onload = () => {
      const sx = Math.round(cropBox.x * img.width);
      const sy = Math.round(cropBox.y * img.height);
      const sw = Math.max(1, Math.round(cropBox.w * img.width));
      const sh = Math.max(1, Math.round(cropBox.h * img.height));

      const canvas = document.createElement("canvas");
      canvas.width = sw;
      canvas.height = sh;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(resultDataUrl);
        return;
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
      resolve(canvas.toDataURL("image/jpeg", 0.94));
    };
    img.src = resultDataUrl;
  });
}

/**
 * Compresses product photos client-side to max 1200x1500 WebP (quality 0.86)
 * preserving sharp fabric detail while keeping file sizes ~60-120 KB.
 */
export async function compressProductImage(
  file: File,
  maxWidth = 1200,
  maxHeight = 1500
): Promise<Blob> {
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
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(blob);
            } else {
              canvas.toBlob(
                (jpgBlob) =>
                  jpgBlob
                    ? resolve(jpgBlob)
                    : reject(new Error("Compression failed")),
                "image/jpeg",
                0.88
              );
            }
          },
          "image/webp",
          0.86
        );
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Stamps the official `zérise` logo + product code in the bottom-right corner
 * and downloads the look.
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

      const logo = new Image();
      logo.crossOrigin = "anonymous";
      const finishDownload = (withLogo: boolean) => {
        const margin = Math.max(14, Math.round(img.width * 0.025));
        const fontSize = Math.max(12, Math.round(img.width * 0.024));
        ctx.font = `500 ${fontSize}px -apple-system, BlinkMacSystemFont, sans-serif`;
        const codeText = productCode.toUpperCase();
        const textW = ctx.measureText(codeText).width;

        const logoH = Math.max(16, Math.round(img.width * 0.032));
        const logoW = withLogo ? Math.round(logoH * (1503 / 579)) : 0;
        const gap = withLogo ? Math.round(fontSize * 0.6) : 0;
        const padX = Math.round(fontSize * 0.85);
        const padY = Math.round(fontSize * 0.55);

        const pillW = padX * 2 + logoW + gap + textW;
        const pillH = Math.max(logoH, fontSize) + padY * 2;
        const pillX = img.width - margin - pillW;
        const pillY = img.height - margin - pillH;

        // Sleek dark translucent pill for crisp legibility on any outfit
        ctx.save();
        ctx.fillStyle = "rgba(10, 10, 10, 0.78)";
        ctx.beginPath();
        ctx.roundRect(pillX, pillY, pillW, pillH, pillH / 2);
        ctx.fill();

        if (withLogo) {
          ctx.globalCompositeOperation = "screen";
          ctx.drawImage(
            logo,
            pillX + padX,
            pillY + (pillH - logoH) / 2,
            logoW,
            logoH
          );
          ctx.globalCompositeOperation = "source-over";
        }

        ctx.fillStyle = "#D4AF37";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(
          codeText,
          pillX + padX + logoW + gap,
          pillY + pillH / 2 + 1
        );
        ctx.restore();

        const link = document.createElement("a");
        link.download = `zerise-${productCode.toLowerCase()}-look.jpg`;
        link.href = canvas.toDataURL("image/jpeg", 0.94);
        link.click();
        resolve();
      };

      logo.onload = () => finishDownload(true);
      logo.onerror = () => finishDownload(false);
      logo.src = "/zerise.png";
    };
    img.src = imageDataUrl;
  });
}
