/**
 * Przetwarzanie obrazu w standardzie MNIST (28x28x1, zakres [0, 1]):
 * 1. Detekcja ramki ograniczającej znak (bounding box: minX, maxX, minY, maxY).
 * 2. Wycięcie z zachowaniem proporcji (aspect ratio).
 * 3. Wycentrowanie w kwadracie 28x28 px z ok. 4-pikselowym marginesem (pole aktywne 20x20 px).
 * 4. Dwustopniowy antyaliasing przy zmniejszaniu oraz normalizacja kontrastu do [0, 1]
 *    (0.0 = tło, 1.0 = tusz — spójnie dla generatora syntetycznego, douczania i predykcji).
 */

(function (global) {
  'use strict';

  const TARGET_SIZE = 28;
  const DEFAULT_INNER_BOX = 20;
  const INK_THRESHOLD = 0.08;

  const cropCanvas = document.createElement('canvas');
  const cropCtx = cropCanvas.getContext('2d', { willReadFrequently: true });

  const midCanvas = document.createElement('canvas');
  midCanvas.width = 56;
  midCanvas.height = 56;
  const midCtx = midCanvas.getContext('2d', { willReadFrequently: true });

  const outCanvas = document.createElement('canvas');
  outCanvas.width = TARGET_SIZE;
  outCanvas.height = TARGET_SIZE;
  const outCtx = outCanvas.getContext('2d', { willReadFrequently: true });

  function pixelInkIntensity(r, g, b, a) {
    if (a === 0) return 0;
    const alpha = a / 255;
    const luminance = (r + g + b) / (3 * 255);
    return alpha * (1 - luminance);
  }

  function preprocessCanvasTo28x28(sourceCanvas, options) {
    const opts = options || {};
    const innerBox = opts.innerBox || DEFAULT_INNER_BOX;
    const shiftX = opts.shiftX || 0;
    const shiftY = opts.shiftY || 0;

    const width = sourceCanvas.width;
    const height = sourceCanvas.height;
    const srcCtx = sourceCanvas.getContext('2d', { willReadFrequently: true });
    const imgData = srcCtx.getImageData(0, 0, width, height);
    const rgba = imgData.data;

    let minX = width;
    let maxX = -1;
    let minY = height;
    let maxY = -1;
    let activePixels = 0;

    for (let y = 0; y < height; y++) {
      const rowOffset = y * width;
      for (let x = 0; x < width; x++) {
        const idx = (rowOffset + x) * 4;
        const ink = pixelInkIntensity(rgba[idx], rgba[idx + 1], rgba[idx + 2], rgba[idx + 3]);
        if (ink > INK_THRESHOLD) {
          activePixels++;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }

    const minRequiredPixels = Math.max(2, Math.floor(width * height * 0.0003));
    if (activePixels < minRequiredPixels || maxX < minX || maxY < minY) {
      return {
        isEmpty: true,
        data: new Float32Array(TARGET_SIZE * TARGET_SIZE),
        bbox: null
      };
    }

    const bw = maxX - minX + 1;
    const bh = maxY - minY + 1;

    cropCanvas.width = bw;
    cropCanvas.height = bh;
    const cropImg = cropCtx.createImageData(bw, bh);
    const cropData = cropImg.data;

    for (let y = 0; y < bh; y++) {
      const srcY = minY + y;
      for (let x = 0; x < bw; x++) {
        const srcX = minX + x;
        const srcIdx = (srcY * width + srcX) * 4;
        const dstIdx = (y * bw + x) * 4;
        const ink = pixelInkIntensity(
          rgba[srcIdx],
          rgba[srcIdx + 1],
          rgba[srcIdx + 2],
          rgba[srcIdx + 3]
        );
        const val = Math.min(255, Math.round(ink * 255));
        cropData[dstIdx] = val;
        cropData[dstIdx + 1] = val;
        cropData[dstIdx + 2] = val;
        cropData[dstIdx + 3] = 255;
      }
    }
    cropCtx.putImageData(cropImg, 0, 0);

    const maxDim = Math.max(bw, bh);
    const scale = innerBox / maxDim;
    const drawW = Math.max(1.4, bw * scale);
    const drawH = Math.max(1.4, bh * scale);

    let sourceForFinal = cropCanvas;
    let srcW = bw;
    let srcH = bh;

    if (maxDim > 56) {
      const midScale = 40 / maxDim;
      const midW = Math.max(2, Math.round(bw * midScale));
      const midH = Math.max(2, Math.round(bh * midScale));
      midCanvas.width = midW;
      midCanvas.height = midH;
      midCtx.fillStyle = '#000000';
      midCtx.fillRect(0, 0, midW, midH);
      midCtx.imageSmoothingEnabled = true;
      midCtx.imageSmoothingQuality = 'high';
      midCtx.drawImage(cropCanvas, 0, 0, bw, bh, 0, 0, midW, midH);
      sourceForFinal = midCanvas;
      srcW = midW;
      srcH = midH;
    }

    outCtx.fillStyle = '#000000';
    outCtx.fillRect(0, 0, TARGET_SIZE, TARGET_SIZE);
    outCtx.imageSmoothingEnabled = true;
    outCtx.imageSmoothingQuality = 'high';

    const dx = (TARGET_SIZE - drawW) / 2 + shiftX;
    const dy = (TARGET_SIZE - drawH) / 2 + shiftY;
    outCtx.drawImage(sourceForFinal, 0, 0, srcW, srcH, dx, dy, drawW, drawH);

    const finalImg = outCtx.getImageData(0, 0, TARGET_SIZE, TARGET_SIZE).data;
    const floatData = new Float32Array(TARGET_SIZE * TARGET_SIZE);
    let maxInk = 0;

    for (let i = 0; i < TARGET_SIZE * TARGET_SIZE; i++) {
      const v = finalImg[i * 4] / 255;
      floatData[i] = v;
      if (v > maxInk) maxInk = v;
    }

    if (maxInk > 0.05) {
      const invMax = 1 / maxInk;
      for (let i = 0; i < floatData.length; i++) {
        const normalized = Math.min(1, floatData[i] * invMax);
        floatData[i] = normalized < 0.04 ? 0 : normalized;
      }
    }

    return {
      isEmpty: false,
      data: floatData,
      bbox: { minX, maxX, minY, maxY }
    };
  }

  function renderPreview28x28(floatData, previewCanvas, isEmpty) {
    if (!previewCanvas) return;
    const ctx = previewCanvas.getContext('2d');
    if (isEmpty || !floatData) {
      ctx.fillStyle = '#0c0e13';
      ctx.fillRect(0, 0, TARGET_SIZE, TARGET_SIZE);
      return;
    }

    const imgData = ctx.createImageData(TARGET_SIZE, TARGET_SIZE);
    const out = imgData.data;
    for (let i = 0; i < TARGET_SIZE * TARGET_SIZE; i++) {
      const v = Math.max(0, Math.min(1, floatData[i]));
      out[i * 4] = Math.round(12 + v * 215);
      out[i * 4 + 1] = Math.round(14 + v * 228);
      out[i * 4 + 2] = Math.round(19 + v * 250);
      out[i * 4 + 3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);
  }

  global.Preprocessing = {
    TARGET_SIZE,
    preprocessCanvasTo28x28,
    renderPreview28x28
  };
})(window);
