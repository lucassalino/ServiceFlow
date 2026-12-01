/**
 * Reduz uma imagem no browser antes do upload: no máximo `maxWidth` px de
 * largura, convertida para WebP. Uma capa PNG de vários MB passa a centenas
 * de KB — abaixo do limite de corpo das Server Actions.
 * Se o browser não conseguir descodificar a imagem, devolve o ficheiro original.
 */
export async function compressImage(file: File, maxWidth = 1600, quality = 0.85): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxWidth / bitmap.width);
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/webp', quality));
    if (!blob) return file;
    const base = file.name.replace(/\.[^.]+$/, '') || 'capa';
    return new File([blob], `${base}.webp`, { type: 'image/webp' });
  } catch {
    return file;
  }
}
