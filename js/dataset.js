/**
 * Automatyczny generator syntetycznego zbioru treningowego w pamięci przeglądarki
 * (14 symboli: 0-9, +, -, *, /) z augmentacją danych:
 * - mnożenie (*) rozpoznaje również znak "x"/"×" oraz kropkę pośrodku "·",
 * - dzielenie (/) rozpoznaje również dwukropek ":" oraz znak "÷",
 * - różne kroje pisma, warianty odręczne, rotacja -18° do +18°, przesunięcie, skalowanie i pogrubienie linii.
 */

(function (global) {
  'use strict';

  const SYMBOLS = [
    '0', '1', '2', '3', '4', '5', '6', '7', '8', '9',
    '+', '-', '*', '/'
  ];

  const NUM_CLASSES = SYMBOLS.length;
  const DEFAULT_SAMPLES_PER_CLASS = 120;

  const FONT_FAMILIES = [
    'sans-serif',
    'Arial, Helvetica, sans-serif',
    'Verdana, Geneva, sans-serif',
    'serif',
    'Georgia, "Times New Roman", serif',
    'monospace',
    '"Courier New", Courier, monospace',
    'cursive',
    '"Comic Sans MS", "Segoe Print", "Bradley Hand", cursive',
    '"Trebuchet MS", sans-serif'
  ];

  const MULT_FONT_GLYPHS = ['*', 'x', '×', '·', '•'];
  const DIV_FONT_GLYPHS = ['/', ':', '÷'];

  const workCanvas = document.createElement('canvas');
  workCanvas.width = 64;
  workCanvas.height = 64;
  const workCtx = workCanvas.getContext('2d', { willReadFrequently: true });

  function randRange(min, max) {
    return min + Math.random() * (max - min);
  }

  function randChoice(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function drawFontVariant(ctx, symbol) {
    ctx.clearRect(0, 0, 64, 64);

    let glyph = symbol;
    if (symbol === '*') {
      glyph = randChoice(MULT_FONT_GLYPHS);
    } else if (symbol === '/') {
      glyph = randChoice(DIV_FONT_GLYPHS);
    }

    const font = randChoice(FONT_FAMILIES);
    const weight = randChoice(['400', '500', '600', '700']);
    const italic = Math.random() < 0.16 && glyph !== '/' && glyph !== '1' ? 'italic ' : '';
    const fontSize = Math.round(randRange(34, 44));

    let maxDeg = 18;
    if (glyph === '1' || glyph === '/') maxDeg = 9;
    if (symbol === '+' || symbol === '-') maxDeg = 13;
    const angleRad = (randRange(-maxDeg, maxDeg) * Math.PI) / 180;

    const scaleX = randRange(0.88, 1.14);
    const scaleY = randRange(0.88, 1.14);

    ctx.save();
    ctx.translate(32 + randRange(-3, 3), 32 + randRange(-3, 3));
    ctx.rotate(angleRad);
    ctx.scale(scaleX, scaleY);

    ctx.font = `${italic}${weight} ${fontSize}px ${font}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#000000';
    ctx.fillText(glyph, 0, 0);

    const extraStroke = randRange(0, 2.2);
    if (extraStroke > 0.45) {
      ctx.lineWidth = extraStroke;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#000000';
      ctx.strokeText(glyph, 0, 0);
    }
    ctx.restore();
  }

  function drawHandwrittenStrokeVariant(ctx, symbol, variantIndex) {
    ctx.clearRect(0, 0, 64, 64);

    let maxDeg = 16;
    if (symbol === '1' || symbol === '/') maxDeg = 8;
    if (symbol === '+' || symbol === '-') maxDeg = 11;
    const angleRad = (randRange(-maxDeg, maxDeg) * Math.PI) / 180;

    ctx.save();
    ctx.translate(32, 32);
    ctx.rotate(angleRad);
    ctx.scale(randRange(0.88, 1.12), randRange(0.88, 1.12));
    ctx.translate(-32, -32);

    ctx.fillStyle = '#000000';
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = randRange(3.4, 6.2);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const j = () => randRange(-2.2, 2.2);

    switch (symbol) {
      case '0': {
        ctx.beginPath();
        const rx = randRange(12, 16);
        const ry = randRange(17, 21);
        ctx.ellipse(32 + j(), 32 + j(), rx, ry, randRange(-0.12, 0.12), 0, Math.PI * 2);
        ctx.stroke();
        break;
      }
      case '1': {
        ctx.beginPath();
        const topX = 32 + randRange(-2, 2);
        const botX = topX + randRange(-2, 2);
        if (Math.random() < 0.55) {
          ctx.moveTo(topX, 12 + j());
          ctx.lineTo(botX, 52 + j());
        } else {
          ctx.moveTo(topX - randRange(7, 11), 21 + j());
          ctx.lineTo(topX, 12 + j());
          ctx.lineTo(botX, 52 + j());
        }
        ctx.stroke();
        break;
      }
      case '2': {
        ctx.beginPath();
        ctx.moveTo(19 + j(), 22 + j());
        ctx.bezierCurveTo(22, 10, 44, 10, 44 + j(), 22 + j());
        ctx.bezierCurveTo(44, 32, 22, 40, 18 + j(), 50 + j());
        ctx.lineTo(46 + j(), 50 + j());
        ctx.stroke();
        break;
      }
      case '3': {
        ctx.beginPath();
        ctx.moveTo(20 + j(), 16 + j());
        ctx.bezierCurveTo(44, 10, 46, 30, 29 + j(), 31 + j());
        ctx.bezierCurveTo(48, 33, 45, 54, 19 + j(), 49 + j());
        ctx.stroke();
        break;
      }
      case '4': {
        ctx.beginPath();
        if (Math.random() < 0.75) {
          ctx.moveTo(21 + j(), 13 + j());
          ctx.lineTo(18 + j(), 35 + j());
          ctx.lineTo(46 + j(), 35 + j());
          ctx.moveTo(38 + j(), 14 + j());
          ctx.lineTo(38 + j(), 52 + j());
        } else {
          ctx.moveTo(38 + j(), 52 + j());
          ctx.lineTo(38 + j(), 13 + j());
          ctx.lineTo(17 + j(), 37 + j());
          ctx.lineTo(46 + j(), 37 + j());
        }
        ctx.stroke();
        break;
      }
      case '5': {
        ctx.beginPath();
        ctx.moveTo(43 + j(), 14 + j());
        ctx.lineTo(22 + j(), 14 + j());
        ctx.lineTo(20 + j(), 30 + j());
        ctx.bezierCurveTo(46, 26, 48, 52, 19 + j(), 49 + j());
        ctx.stroke();
        break;
      }
      case '6': {
        ctx.beginPath();
        ctx.moveTo(40 + j(), 13 + j());
        ctx.bezierCurveTo(18, 18, 15, 49, 31 + j(), 51 + j());
        ctx.bezierCurveTo(47, 52, 47, 31, 31 + j(), 31 + j());
        ctx.bezierCurveTo(20, 31, 18, 40, 20 + j(), 45 + j());
        ctx.stroke();
        break;
      }
      case '7': {
        ctx.beginPath();
        ctx.moveTo(18 + j(), 15 + j());
        ctx.lineTo(45 + j(), 15 + j());
        ctx.lineTo(26 + j(), 52 + j());
        if (Math.random() < 0.5) {
          ctx.moveTo(24 + j(), 33 + j());
          ctx.lineTo(42 + j(), 33 + j());
        }
        ctx.stroke();
        break;
      }
      case '8': {
        ctx.beginPath();
        ctx.moveTo(32 + j(), 31 + j());
        ctx.bezierCurveTo(47, 25, 45, 12, 32 + j(), 13 + j());
        ctx.bezierCurveTo(19, 12, 17, 25, 32 + j(), 31 + j());
        ctx.bezierCurveTo(48, 37, 47, 52, 32 + j(), 51 + j());
        ctx.bezierCurveTo(17, 52, 16, 37, 32 + j(), 31 + j());
        ctx.stroke();
        break;
      }
      case '9': {
        ctx.beginPath();
        ctx.moveTo(43 + j(), 26 + j());
        ctx.bezierCurveTo(43, 12, 20, 12, 20 + j(), 25 + j());
        ctx.bezierCurveTo(20, 36, 42, 36, 43 + j(), 25 + j());
        ctx.lineTo(39 + j(), 52 + j());
        ctx.stroke();
        break;
      }
      case '+': {
        ctx.beginPath();
        ctx.moveTo(32 + j(), 14 + j());
        ctx.lineTo(32 + j(), 50 + j());
        ctx.moveTo(14 + j(), 32 + j());
        ctx.lineTo(50 + j(), 32 + j());
        ctx.stroke();
        break;
      }
      case '-': {
        ctx.beginPath();
        ctx.moveTo(14 + j(), 32 + j());
        ctx.lineTo(50 + j(), 32 + j());
        ctx.stroke();
        break;
      }
      case '*': {
        const mode = variantIndex % 3;
        if (mode === 0) {
          ctx.beginPath();
          ctx.moveTo(17 + j(), 17 + j());
          ctx.lineTo(47 + j(), 47 + j());
          ctx.moveTo(47 + j(), 17 + j());
          ctx.lineTo(17 + j(), 47 + j());
          ctx.stroke();
        } else if (mode === 1) {
          ctx.beginPath();
          ctx.moveTo(17 + j(), 17 + j());
          ctx.lineTo(47 + j(), 47 + j());
          ctx.moveTo(47 + j(), 17 + j());
          ctx.lineTo(17 + j(), 47 + j());
          if (Math.random() < 0.5) {
            ctx.moveTo(32 + j(), 13 + j());
            ctx.lineTo(32 + j(), 51 + j());
          } else {
            ctx.moveTo(13 + j(), 32 + j());
            ctx.lineTo(51 + j(), 32 + j());
          }
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(32 + j(), 32 + j(), randRange(6.5, 10.5), 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case '/': {
        const mode = variantIndex % 3;
        if (mode === 0) {
          ctx.beginPath();
          ctx.moveTo(45 + j(), 12 + j());
          ctx.lineTo(19 + j(), 52 + j());
          ctx.stroke();
        } else if (mode === 1) {
          const r1 = randRange(4.2, 6.2);
          const r2 = randRange(4.2, 6.2);
          ctx.beginPath();
          ctx.arc(32 + j(), 20 + j(), r1, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(32 + j(), 44 + j(), r2, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(14 + j(), 32 + j());
          ctx.lineTo(50 + j(), 32 + j());
          ctx.stroke();
          const rTop = randRange(3.8, 5.4);
          const rBot = randRange(3.8, 5.4);
          ctx.beginPath();
          ctx.arc(32 + j(), 18 + j(), rTop, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(32 + j(), 46 + j(), rBot, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
    }
    ctx.restore();
  }

  function generateSingleSample(classIdx, useHandwrittenStroke, variantIndex) {
    const symbol = SYMBOLS[classIdx];
    if (useHandwrittenStroke) {
      drawHandwrittenStrokeVariant(workCtx, symbol, variantIndex);
    } else {
      drawFontVariant(workCtx, symbol);
    }

    const innerBox = randRange(18.2, 21.4);
    const shiftX = randRange(-1.4, 1.4);
    const shiftY = randRange(-1.4, 1.4);

    const processed = global.Preprocessing.preprocessCanvasTo28x28(workCanvas, {
      innerBox,
      shiftX,
      shiftY
    });

    return processed.data;
  }

  function shuffleInPlace(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
  }

  function packSamplesToBuffers(list, count) {
    const xsData = new Float32Array(count * 784);
    const ysIndices = new Int32Array(count);

    for (let i = 0; i < count; i++) {
      xsData.set(list[i].data, i * 784);
      ysIndices[i] = list[i].label;
    }

    return {
      xsData,
      ysIndices,
      totalSamples: count
    };
  }

  async function generateSyntheticDataset(samplesPerClass, onProgress) {
    const perClass = samplesPerClass || DEFAULT_SAMPLES_PER_CLASS;
    const totalSamples = NUM_CLASSES * perClass;
    const rawList = [];

    for (let c = 0; c < NUM_CLASSES; c++) {
      for (let i = 0; i < perClass; i++) {
        const useHandwritten = i >= Math.floor(perClass * 0.5);
        const sampleData = generateSingleSample(c, useHandwritten, i);
        rawList.push({ data: sampleData, label: c });
      }

      if (onProgress) {
        onProgress((c + 1) * perClass, totalSamples);
      }
      if (c % 4 === 3) {
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    shuffleInPlace(rawList);
    return packSamplesToBuffers(rawList, totalSamples);
  }

  global.DatasetGenerator = {
    SYMBOLS,
    NUM_CLASSES,
    DEFAULT_SAMPLES_PER_CLASS,
    generateSyntheticDataset
  };
})(window);
