export interface CompressedImage {
  dataUrl: string;
  base64: string;
  mimeType: "image/jpeg";
  sizeKB: number;
  originalKB: number;
}

/**
 * Compresses a smartphone photo client-side using HTML5 Canvas so it stays
 * under ~95 KB for patchy 2G/3G networks in rural Bihar.
 */
export async function compressCropPhoto(file: File): Promise<CompressedImage> {
  const originalKB = Math.round(file.size / 1024);

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Invalid image format."));
      img.onload = () => {
        const maxDim = 768;
        let { width, height } = img;
        if (width > height && width > maxDim) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else if (height >= width && height > maxDim) {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas unavailable."));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);

        let quality = 0.72;
        let dataUrl = canvas.toDataURL("image/jpeg", quality);
        while (dataUrl.length * 0.75 > 95 * 1024 && quality > 0.35) {
          quality -= 0.1;
          dataUrl = canvas.toDataURL("image/jpeg", quality);
        }

        const base64 = dataUrl.split(",")[1] || "";
        const sizeKB = Math.max(1, Math.round((base64.length * 0.75) / 1024));

        resolve({
          dataUrl,
          base64,
          mimeType: "image/jpeg",
          sizeKB,
          originalKB,
        });
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}
