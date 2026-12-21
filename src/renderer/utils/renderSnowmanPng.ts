const toBlob = (canvas: HTMLCanvasElement) =>
  new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Canvas gave no PNG'))),
      'image/png'
    );
  });

export function renderSnowmanPng(
  markup: string,
  width: number,
  height: number
): Promise<Uint8Array> {
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
  return image
    .decode()
    .then(() => {
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context) {
        throw new Error('No 2D canvas context');
      }
      context.drawImage(image, 0, 0, width, height);
      return toBlob(canvas);
    })
    .then((blob) => blob.arrayBuffer())
    .then((buffer) => new Uint8Array(buffer));
}
