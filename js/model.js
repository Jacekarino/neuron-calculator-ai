/**
 * Architektura konwolucyjnej sieci neuronowej (CNN) w TensorFlow.js,
 * proces uczenia nadzorowanego (Supervised Learning, Backpropagation)
 * oraz predykcja z rozkładem Softmax dla 14 symboli matematycznych.
 */

(function (global) {
  'use strict';

  let cnnModel = null;
  let isModelReady = false;
  let isTrainingNow = false;

  function createCNNModel() {
    if (cnnModel) {
      cnnModel.dispose();
      cnnModel = null;
    }

    const model = tf.sequential();

    model.add(
      tf.layers.conv2d({
        inputShape: [28, 28, 1],
        filters: 16,
        kernelSize: [3, 3],
        activation: 'relu'
      })
    );

    model.add(
      tf.layers.maxPooling2d({
        poolSize: [2, 2]
      })
    );

    model.add(
      tf.layers.conv2d({
        filters: 32,
        kernelSize: [3, 3],
        activation: 'relu'
      })
    );

    model.add(
      tf.layers.maxPooling2d({
        poolSize: [2, 2]
      })
    );

    model.add(tf.layers.flatten());

    model.add(
      tf.layers.dropout({
        rate: 0.25
      })
    );

    model.add(
      tf.layers.dense({
        units: 64,
        activation: 'relu'
      })
    );

    model.add(
      tf.layers.dense({
        units: global.DatasetGenerator.NUM_CLASSES,
        activation: 'softmax'
      })
    );

    model.compile({
      optimizer: 'adam',
      loss: 'categoricalCrossentropy',
      metrics: ['accuracy']
    });

    cnnModel = model;
    return model;
  }

  function createDatasetTensors(datasetObj) {
    return tf.tidy(() => {
      const xs = tf.tensor4d(datasetObj.xsData, [datasetObj.totalSamples, 28, 28, 1]);
      const labelTensor = tf.tensor1d(datasetObj.ysIndices, 'int32');
      const ys = tf.oneHot(labelTensor, global.DatasetGenerator.NUM_CLASSES).toFloat();
      return { xs, ys };
    });
  }

  async function trainNewModel(params) {
    if (isTrainingNow) return;
    isTrainingNow = true;
    isModelReady = false;

    const epochs = params.epochs || 15;

    try {
      await tf.ready();
      const model = createCNNModel();

      const dataset = await global.DatasetGenerator.generateSyntheticDataset(
        global.DatasetGenerator.DEFAULT_SAMPLES_PER_CLASS,
        params.onDatasetProgress
      );

      const { xs, ys } = createDatasetTensors(dataset);

      try {
        await model.fit(xs, ys, {
          epochs,
          batchSize: 32,
          shuffle: true,
          callbacks: {
            onEpochEnd: async (epoch, logs) => {
              const loss = typeof logs.loss === 'number' ? logs.loss : 0;
              const accuracy =
                typeof logs.acc === 'number'
                  ? logs.acc
                  : typeof logs.accuracy === 'number'
                    ? logs.accuracy
                    : 0;

              if (params.onEpochEnd) {
                params.onEpochEnd(epoch + 1, epochs, { loss, accuracy });
              }
              await tf.nextFrame();
            }
          }
        });
        isModelReady = true;
      } finally {
        xs.dispose();
        ys.dispose();
      }
    } finally {
      isTrainingNow = false;
    }
  }

  function predict28x28(float28Data) {
    if (!cnnModel || !isModelReady || isTrainingNow) {
      return null;
    }

    const probs = tf.tidy(() => {
      const input = tf.tensor4d(float28Data, [1, 28, 28, 1]);
      const output = cnnModel.predict(input);
      return output.dataSync();
    });

    const symbols = global.DatasetGenerator.SYMBOLS;
    const ranked = [];
    for (let i = 0; i < symbols.length; i++) {
      ranked.push({
        symbol: symbols[i],
        probability: probs[i]
      });
    }

    ranked.sort((a, b) => b.probability - a.probability);

    return {
      symbol: ranked[0].symbol,
      confidence: ranked[0].probability,
      top3: ranked.slice(0, 3)
    };
  }

  function getStatus() {
    return {
      isReady: isModelReady,
      isTraining: isTrainingNow,
      backend: typeof tf !== 'undefined' ? tf.getBackend() : 'unknown'
    };
  }

  global.NeuralModel = {
    createCNNModel,
    trainNewModel,
    predict28x28,
    getStatus
  };
})(window);
