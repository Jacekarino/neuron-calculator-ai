/**
 * Główny kontroler aplikacji SPA:
 * - obsługa jednego wspólnego pola rysowania podzielonego pionowymi liniami na 10 kolumn,
 * - predykcja na żywo dla każdej kolumny z rozkładem Top-3 Softmax i podglądem 28x28 MNIST,
 * - składanie wyrażenia matematycznego i obliczanie wyniku w czasie rzeczywistym,
 * - sterowanie treningiem sieci CNN z wyborem liczby epok.
 */

(function () {
  'use strict';

  const COL_WIDTH = 110;
  const CANVAS_HEIGHT = 140;
  const STROKE_WIDTH = 8;
  const slotCount = 10;

  let selectedEpochs = 15;
  const slotStates = [];

  const sliceCanvas = document.createElement('canvas');
  sliceCanvas.width = COL_WIDTH;
  sliceCanvas.height = CANVAS_HEIGHT;
  const sliceCtx = sliceCanvas.getContext('2d', { willReadFrequently: true });

  const els = {
    tfBackendPill: document.getElementById('tf-backend-pill'),
    modelStatusBadge: document.getElementById('model-status-badge'),
    modelStatusText: document.getElementById('model-status-text'),
    epochSlider: document.getElementById('epoch-slider'),
    epochValueBadge: document.getElementById('epoch-value-badge'),
    btnTrainModel: document.getElementById('btn-train-model'),
    btnTrainLabel: document.getElementById('btn-train-label'),
    trainingStageLabel: document.getElementById('training-stage-label'),
    epochCounterLabel: document.getElementById('epoch-counter-label'),
    trainingProgressbar: document.getElementById('training-progressbar'),
    trainingProgressFill: document.getElementById('training-progress-fill'),
    metricLoss: document.getElementById('metric-loss'),
    metricAcc: document.getElementById('metric-acc'),
    trainingChartCanvas: document.getElementById('training-chart'),

    untrainedHintPill: document.getElementById('untrained-hint-pill'),
    expressionString: document.getElementById('expression-string'),
    expressionError: document.getElementById('expression-error'),
    expressionResult: document.getElementById('expression-result'),

    btnClearAll: document.getElementById('btn-clear-all'),
    unifiedStage: document.getElementById('unified-stage'),
    unifiedPadWrapper: document.getElementById('unified-pad-wrapper'),
    unifiedCanvas: document.getElementById('unified-canvas'),
    unifiedDividers: document.getElementById('unified-dividers'),
    slotPredsContainer: document.getElementById('slot-preds-container')
  };

  const unifiedCtx = els.unifiedCanvas.getContext('2d', { willReadFrequently: true });

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  function renderEmptyTop3(container) {
    container.innerHTML = '';
    for (let i = 0; i < 3; i++) {
      const row = document.createElement('div');
      row.className = 'grid grid-cols-12 items-center gap-1 text-[10px] font-mono-math text-[#8e9099]/60';
      row.innerHTML = `
        <span class="col-span-2 text-center">·</span>
        <div class="col-span-6 prob-bar-track"><div class="prob-bar-fill rank-${i + 1}" style="width: 0%"></div></div>
        <span class="col-span-4 text-right">0%</span>
      `;
      container.appendChild(row);
    }
  }

  function renderTop3Bars(container, top3) {
    container.innerHTML = '';
    top3.forEach((item, idx) => {
      const pct = (item.probability * 100).toFixed(0);
      const row = document.createElement('div');
      row.className =
        idx === 0
          ? 'grid grid-cols-12 items-center gap-1 text-[10px] font-mono-math text-[#e2e2e9]'
          : 'grid grid-cols-12 items-center gap-1 text-[10px] font-mono-math text-[#8e9099]';

      row.innerHTML = `
        <span class="col-span-2 text-center font-semibold">${escapeHtml(item.symbol)}</span>
        <div class="col-span-6 prob-bar-track">
          <div class="prob-bar-fill rank-${idx + 1}" style="width: ${Math.max(3, item.probability * 100).toFixed(1)}%"></div>
        </div>
        <span class="col-span-4 text-right">${pct}%</span>
      `;
      container.appendChild(row);
    });
  }

  function buildColumnsLayout() {
    els.unifiedStage.style.setProperty('--slot-count', String(slotCount));

    const targetWidth = slotCount * COL_WIDTH;
    els.unifiedCanvas.width = targetWidth;
    els.unifiedCanvas.height = CANVAS_HEIGHT;
    els.unifiedCanvas.style.width = '100%';
    els.unifiedCanvas.style.height = `${CANVAS_HEIGHT}px`;

    els.unifiedDividers.innerHTML = '';
    for (let i = 0; i < slotCount; i++) {
      const cell = document.createElement('div');
      cell.className = 'unified-divider-cell';
      const idxBadge = document.createElement('span');
      idxBadge.className = 'unified-divider-index';
      idxBadge.textContent = String(i + 1);
      cell.appendChild(idxBadge);
      els.unifiedDividers.appendChild(cell);
    }

    els.slotPredsContainer.innerHTML = '';
    slotStates.length = 0;

    for (let i = 0; i < slotCount; i++) {
      const card = document.createElement('div');
      card.className = 'md-card-elevated p-2 flex flex-col space-y-1.5 min-w-0 overflow-hidden';

      const header = document.createElement('div');
      header.className = 'flex items-center justify-between gap-1 min-w-0';

      const leftGroup = document.createElement('div');
      leftGroup.className = 'flex items-center gap-1 min-w-0';

      const titleEl = document.createElement('span');
      titleEl.className = 'text-[10px] font-mono-math font-medium text-[#8e9099] shrink-0';
      titleEl.textContent = `#${i + 1}`;

      const previewCanvas = document.createElement('canvas');
      previewCanvas.width = 28;
      previewCanvas.height = 28;
      previewCanvas.className = 'mnist-preview';
      previewCanvas.title = 'Znormalizowany wycinek 28×28 px';

      leftGroup.appendChild(titleEl);
      leftGroup.appendChild(previewCanvas);

      const clearBtn = document.createElement('button');
      clearBtn.type = 'button';
      clearBtn.className = 'md-btn-outlined px-1.5 py-0.5 text-[10px] leading-none shrink-0';
      clearBtn.textContent = 'x';
      clearBtn.title = `Wyczyść pole #${i + 1}`;

      header.appendChild(leftGroup);
      header.appendChild(clearBtn);

      const predBox = document.createElement('div');
      predBox.className =
        'bg-[#16181e] rounded-xl px-2 py-1.5 border border-[#44474e]/30 flex items-center justify-between gap-1 min-w-0';

      const predSymbolEl = document.createElement('span');
      predSymbolEl.className = 'font-mono-math text-xs font-semibold text-[#8e9099]';
      predSymbolEl.textContent = 'Puste';

      const predConfEl = document.createElement('span');
      predConfEl.className = 'font-mono-math text-[10px] text-[#8e9099]';
      predConfEl.textContent = '—';

      predBox.appendChild(predSymbolEl);
      predBox.appendChild(predConfEl);

      const top3Container = document.createElement('div');
      top3Container.className = 'space-y-1';

      card.appendChild(header);
      card.appendChild(predBox);
      card.appendChild(top3Container);
      els.slotPredsContainer.appendChild(card);

      const state = {
        index: i,
        previewCanvas,
        predSymbolEl,
        predConfEl,
        top3Container,
        hasInk: false,
        prediction: null
      };

      clearBtn.addEventListener('click', () => {
        clearColumn(i);
        updateExpressionAndResult();
      });

      renderEmptyTop3(top3Container);
      window.Preprocessing.renderPreview28x28(null, previewCanvas, true);
      slotStates.push(state);
    }

    for (let i = 0; i < slotCount; i++) {
      evaluateColumn(i);
    }
    updateExpressionAndResult();
  }

  function clearColumn(colIdx) {
    if (colIdx < 0 || colIdx >= slotCount) return;
    unifiedCtx.clearRect(colIdx * COL_WIDTH, 0, COL_WIDTH, CANVAS_HEIGHT);
    const st = slotStates[colIdx];
    st.hasInk = false;
    st.prediction = null;
    st.predSymbolEl.textContent = 'Puste';
    st.predSymbolEl.className = 'font-mono-math text-xs font-semibold text-[#8e9099]';
    st.predConfEl.textContent = '—';
    st.predConfEl.className = 'font-mono-math text-[10px] text-[#8e9099]';
    renderEmptyTop3(st.top3Container);
    window.Preprocessing.renderPreview28x28(null, st.previewCanvas, true);
  }

  function clearAllColumns() {
    unifiedCtx.clearRect(0, 0, els.unifiedCanvas.width, els.unifiedCanvas.height);
    for (let i = 0; i < slotCount; i++) {
      clearColumn(i);
    }
    updateExpressionAndResult();
  }

  function evaluateColumn(colIdx) {
    const st = slotStates[colIdx];
    if (!st) return;

    sliceCtx.clearRect(0, 0, COL_WIDTH, CANVAS_HEIGHT);
    sliceCtx.drawImage(
      els.unifiedCanvas,
      colIdx * COL_WIDTH,
      0,
      COL_WIDTH,
      CANVAS_HEIGHT,
      0,
      0,
      COL_WIDTH,
      CANVAS_HEIGHT
    );

    const res = window.Preprocessing.preprocessCanvasTo28x28(sliceCanvas);
    if (res.isEmpty) {
      st.hasInk = false;
      st.prediction = null;
      st.predSymbolEl.textContent = 'Puste';
      st.predSymbolEl.className = 'font-mono-math text-xs font-semibold text-[#8e9099]';
      st.predConfEl.textContent = '—';
      st.predConfEl.className = 'font-mono-math text-[10px] text-[#8e9099]';
      renderEmptyTop3(st.top3Container);
      window.Preprocessing.renderPreview28x28(null, st.previewCanvas, true);
      return;
    }

    st.hasInk = true;
    window.Preprocessing.renderPreview28x28(res.data, st.previewCanvas, false);

    const status = window.NeuralModel.getStatus();
    if (!status.isReady) {
      st.prediction = null;
      st.predSymbolEl.textContent = 'Puste';
      st.predSymbolEl.className = 'font-mono-math text-[11px] font-medium text-[#f5c77e]';
      st.predConfEl.textContent = '—';
      st.predConfEl.className = 'font-mono-math text-[10px] text-[#8e9099] whitespace-nowrap';
      renderEmptyTop3(st.top3Container);
      return;
    }

    const pred = window.NeuralModel.predict28x28(res.data);
    st.prediction = pred;

    if (pred) {
      const pctText = (pred.confidence * 100).toFixed(1) + '%';
      st.predSymbolEl.textContent = pred.symbol;
      st.predSymbolEl.className = 'font-mono-math text-base font-bold text-[#a8c7fa] leading-none';
      st.predConfEl.textContent = pctText;
      st.predConfEl.className = 'font-mono-math text-[11px] font-medium text-[#c4c6d0] whitespace-nowrap';
      renderTop3Bars(st.top3Container, pred.top3);
    }
  }

  function reevaluateAllColumns() {
    for (let i = 0; i < slotCount; i++) {
      if (slotStates[i].hasInk) {
        evaluateColumn(i);
      }
    }
    updateExpressionAndResult();
  }

  function updateExpressionAndResult() {
    const anyInk = slotStates.some((s) => s.hasInk);
    const modelStatus = window.NeuralModel.getStatus();

    if (!anyInk) {
      els.expressionString.textContent = 'Narysuj znaki w polu poniżej...';
      els.expressionString.className =
        'text-lg sm:text-xl font-mono-math font-normal text-[#8e9099] break-all';
      els.expressionError.classList.add('hidden');
      els.expressionError.textContent = '';
      els.expressionResult.textContent = '= —';
      els.expressionResult.className =
        'text-3xl sm:text-4xl lg:text-5xl font-mono-math font-bold tracking-tight text-[#8e9099]';
      return;
    }

    if (!modelStatus.isReady) {
      els.expressionString.textContent =
        'Wykryto rysunek — kliknij „Trenuj sieć”, aby rozpoznać równanie.';
      els.expressionString.className =
        'text-base sm:text-lg font-mono-math font-medium text-[#f5c77e] break-all';
      els.expressionError.classList.add('hidden');
      els.expressionResult.textContent = '= ?';
      els.expressionResult.className =
        'text-3xl sm:text-4xl lg:text-5xl font-mono-math font-bold tracking-tight text-[#8e9099]';
      return;
    }

    const recognizedSymbols = [];
    for (const st of slotStates) {
      if (st.hasInk && st.prediction) {
        recognizedSymbols.push(st.prediction.symbol);
      }
    }

    const evalRes = window.MathEvaluator.evaluateSymbols(recognizedSymbols);

    els.expressionString.textContent = evalRes.expression || '—';
    els.expressionString.className =
      'text-2xl sm:text-3xl font-mono-math font-semibold text-[#e2e2e9] break-all';

    if (evalRes.error) {
      els.expressionError.textContent = evalRes.error;
      els.expressionError.classList.remove('hidden');
      els.expressionResult.textContent = '= …';
      els.expressionResult.className =
        'text-3xl sm:text-4xl lg:text-5xl font-mono-math font-bold tracking-tight text-[#f2b8b5]';
    } else {
      els.expressionError.classList.add('hidden');
      els.expressionError.textContent = '';
      els.expressionResult.textContent = `= ${evalRes.formattedResult}`;
      els.expressionResult.className =
        'text-3xl sm:text-4xl lg:text-5xl font-mono-math font-bold tracking-tight text-[#a8c7fa]';
    }
  }

  function setupUnifiedDrawing() {
    const canvas = els.unifiedCanvas;
    let drawing = false;
    let lastPt = null;
    let debounceTimer = null;
    const dirtyColumns = new Set();

    function getCanvasPoint(evt) {
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      return {
        x: (evt.clientX - rect.left) * scaleX,
        y: (evt.clientY - rect.top) * scaleY
      };
    }

    function markColumnTouched(x) {
      const idx = Math.max(0, Math.min(slotCount - 1, Math.floor(x / COL_WIDTH)));
      dirtyColumns.add(idx);
    }

    function flushDirtyColumns() {
      if (dirtyColumns.size === 0) return;
      dirtyColumns.forEach((colIdx) => evaluateColumn(colIdx));
      dirtyColumns.clear();
      updateExpressionAndResult();
    }

    function scheduleEvaluate(immediate) {
      if (debounceTimer) {
        clearTimeout(debounceTimer);
        debounceTimer = null;
      }
      if (immediate) {
        flushDirtyColumns();
      } else {
        debounceTimer = setTimeout(flushDirtyColumns, 110);
      }
    }

    canvas.addEventListener('pointerdown', (evt) => {
      if (evt.button !== undefined && evt.button !== 0) return;
      evt.preventDefault();
      canvas.setPointerCapture(evt.pointerId);
      drawing = true;
      els.unifiedPadWrapper.classList.add('is-drawing');

      const pt = getCanvasPoint(evt);
      lastPt = pt;
      markColumnTouched(pt.x);

      unifiedCtx.fillStyle = '#111318';
      unifiedCtx.beginPath();
      unifiedCtx.arc(pt.x, pt.y, STROKE_WIDTH / 2, 0, Math.PI * 2);
      unifiedCtx.fill();
    });

    canvas.addEventListener('pointermove', (evt) => {
      if (!drawing || !lastPt) return;
      evt.preventDefault();
      const pt = getCanvasPoint(evt);
      const midX = (lastPt.x + pt.x) / 2;
      const midY = (lastPt.y + pt.y) / 2;

      unifiedCtx.strokeStyle = '#111318';
      unifiedCtx.lineWidth = STROKE_WIDTH;
      unifiedCtx.lineCap = 'round';
      unifiedCtx.lineJoin = 'round';

      unifiedCtx.beginPath();
      unifiedCtx.moveTo(lastPt.x, lastPt.y);
      unifiedCtx.quadraticCurveTo(lastPt.x, lastPt.y, midX, midY);
      unifiedCtx.lineTo(pt.x, pt.y);
      unifiedCtx.stroke();

      markColumnTouched(lastPt.x);
      markColumnTouched(pt.x);
      lastPt = pt;
      scheduleEvaluate(false);
    });

    function finishStroke(evt) {
      if (!drawing) return;
      drawing = false;
      lastPt = null;
      els.unifiedPadWrapper.classList.remove('is-drawing');
      if (evt && evt.pointerId !== undefined && canvas.hasPointerCapture(evt.pointerId)) {
        try {
          canvas.releasePointerCapture(evt.pointerId);
        } catch (_) {
          // ignore
        }
      }
      scheduleEvaluate(true);
    }

    canvas.addEventListener('pointerup', finishStroke);
    canvas.addEventListener('pointercancel', finishStroke);
  }

  function setModelStatusUI(state) {
    els.modelStatusBadge.classList.remove('status-untrained', 'status-training', 'status-ready');
    if (state === 'training') {
      els.modelStatusBadge.classList.add('status-training');
      els.modelStatusText.textContent = 'W trakcie treningu';
    } else if (state === 'ready') {
      els.modelStatusBadge.classList.add('status-ready');
      els.modelStatusText.textContent = 'Gotowy do pracy';
      els.untrainedHintPill.classList.add('hidden');
    } else {
      els.modelStatusBadge.classList.add('status-untrained');
      els.modelStatusText.textContent = 'Nieprzeszkolony';
      els.untrainedHintPill.classList.remove('hidden');
    }
  }

  function setProgressUI(percent, stageText, epochText) {
    const clamped = Math.max(0, Math.min(100, Math.round(percent)));
    els.trainingProgressFill.style.width = `${clamped}%`;
    els.trainingProgressbar.setAttribute('aria-valuenow', String(clamped));
    if (stageText !== undefined) els.trainingStageLabel.textContent = stageText;
    if (epochText !== undefined) els.epochCounterLabel.textContent = epochText;
  }

  async function handleTrainClick() {
    const epochs = selectedEpochs;
    els.btnTrainModel.disabled = true;
    els.epochSlider.disabled = true;
    els.btnTrainLabel.textContent = 'Trenowanie sieci CNN...';

    setModelStatusUI('training');
    window.TrainingChart.resetChart();
    setProgressUI(2, 'Generowanie syntetycznego zbioru danych (14 klas)...', `Epoka 0 / ${epochs}`);

    try {
      await window.NeuralModel.trainNewModel({
        epochs,
        onDatasetProgress: (done, total) => {
          const genPct = Math.round((done / total) * 12);
          setProgressUI(
            genPct,
            `Generowanie i augmentacja próbek: ${done} / ${total}`,
            `Epoka 0 / ${epochs}`
          );
        },
        onEpochEnd: (epochNum, totalEpochs, metrics) => {
          const pct = 12 + (epochNum / totalEpochs) * 88;
          setProgressUI(
            pct,
            'Uczenie nadzorowane (propagacja wsteczna)...',
            `Epoka ${epochNum} / ${totalEpochs}`
          );

          els.metricLoss.textContent = metrics.loss.toFixed(4);
          els.metricAcc.textContent = `${(metrics.accuracy * 100).toFixed(1)}%`;

          window.TrainingChart.appendEpochPoint(`E${epochNum}`, metrics.loss, metrics.accuracy);
        }
      });

      setModelStatusUI('ready');
      setProgressUI(100, 'Trening zakończony pomyślnie — sieć gotowa do klasyfikacji', `Epoka ${epochs} / ${epochs}`);
      reevaluateAllColumns();
    } catch (err) {
      console.error(err);
      setModelStatusUI('untrained');
      setProgressUI(0, `Błąd podczas treningu: ${err.message}`, `Epoka 0 / ${epochs}`);
    } finally {
      els.btnTrainModel.disabled = false;
      els.epochSlider.disabled = false;
      els.btnTrainLabel.textContent = 'Trenuj sieć ponownie (Generuj dane i ucz)';
    }
  }

  async function initApp() {
    window.TrainingChart.initTrainingChart(els.trainingChartCanvas);

    els.epochSlider.addEventListener('input', () => {
      selectedEpochs = Number(els.epochSlider.value) || 15;
      els.epochValueBadge.textContent = `${selectedEpochs} epok`;
      if (!window.NeuralModel.getStatus().isReady && !window.NeuralModel.getStatus().isTraining) {
        els.epochCounterLabel.textContent = `Epoka 0 / ${selectedEpochs}`;
      }
    });

    els.btnTrainModel.addEventListener('click', handleTrainClick);
    els.btnClearAll.addEventListener('click', clearAllColumns);

    setupUnifiedDrawing();
    buildColumnsLayout();

    if (typeof tf !== 'undefined') {
      try {
        await tf.ready();
        const backend = (tf.getBackend() || 'cpu').toUpperCase();
        els.tfBackendPill.textContent = `TF.js ${tf.version.tfjs} · ${backend}`;
      } catch (_) {
        els.tfBackendPill.textContent = 'TF.js gotowy';
      }
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }
})();
