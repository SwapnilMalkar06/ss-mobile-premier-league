/**
 * Resizes and compresses an uploaded image file into a crisp square data URL
 * so custom team logos fit safely inside localStorage and sync quickly across tabs.
 */
export function compressLogoImage(file: File, maxSize = 200): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read selected file.'));
    reader.onload = () => {
      const dataUrl = String(reader.result);
      // Preserve crisp SVGs directly if small
      if (file.type === 'image/svg+xml' && dataUrl.length < 150000) {
        resolve(dataUrl);
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        // Use PNG for transparency if input is PNG/WEBP, otherwise JPEG
        const outType = file.type === 'image/png' || file.type === 'image/webp' ? 'image/webp' : 'image/jpeg';
        resolve(canvas.toDataURL(outType, 0.86));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}
