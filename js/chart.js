/**
 * Wykres na żywo (Chart.js) prezentujący spadek funkcji straty (Loss)
 * oraz wzrost dokładności (Accuracy %) w kolejnych epokach treningu sieci CNN.
 */

(function (global) {
  'use strict';

  let chartInstance = null;

  function initTrainingChart(canvasElement) {
    if (!canvasElement || typeof Chart === 'undefined') return null;

    if (chartInstance) {
      chartInstance.destroy();
    }

    const ctx = canvasElement.getContext('2d');

    chartInstance = new Chart(ctx, {
      type: 'line',
      data: {
        labels: [],
        datasets: [
          {
            label: 'Loss',
            data: [],
            yAxisID: 'yLoss',
            borderColor: '#f2b8b5',
            backgroundColor: 'rgba(242, 184, 181, 0.12)',
            borderWidth: 2.2,
            pointRadius: 3,
            pointHoverRadius: 5,
            pointBackgroundColor: '#f2b8b5',
            tension: 0.28,
            fill: true
          },
          {
            label: 'Accuracy (%)',
            data: [],
            yAxisID: 'yAcc',
            borderColor: '#a8c7fa',
            backgroundColor: 'rgba(168, 199, 250, 0.1)',
            borderWidth: 2.4,
            pointRadius: 3,
            pointHoverRadius: 5,
            pointBackgroundColor: '#a8c7fa',
            tension: 0.28,
            fill: false
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: {
          duration: 220
        },
        interaction: {
          mode: 'index',
          intersect: false
        },
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            backgroundColor: '#272a31',
            titleColor: '#e2e2e9',
            bodyColor: '#c4c6d0',
            borderColor: 'rgba(142, 144, 153, 0.25)',
            borderWidth: 1,
            padding: 10,
            cornerRadius: 12,
            titleFont: {
              family: "'Plus Jakarta Sans', sans-serif",
              size: 12,
              weight: '600'
            },
            bodyFont: {
              family: "'JetBrains Mono', monospace",
              size: 12
            }
          }
        },
        scales: {
          x: {
            grid: {
              color: 'rgba(142, 144, 153, 0.1)'
            },
            ticks: {
              color: '#8e9099',
              font: {
                family: "'JetBrains Mono', monospace",
                size: 11
              }
            }
          },
          yLoss: {
            type: 'linear',
            position: 'left',
            beginAtZero: true,
            title: {
              display: true,
              text: 'Loss',
              color: '#f2b8b5',
              font: {
                family: "'Plus Jakarta Sans', sans-serif",
                size: 11,
                weight: '500'
              }
            },
            grid: {
              color: 'rgba(142, 144, 153, 0.12)'
            },
            ticks: {
              color: '#c4c6d0',
              font: {
                family: "'JetBrains Mono', monospace",
                size: 11
              }
            }
          },
          yAcc: {
            type: 'linear',
            position: 'right',
            min: 0,
            max: 100,
            title: {
              display: true,
              text: 'Accuracy (%)',
              color: '#a8c7fa',
              font: {
                family: "'Plus Jakarta Sans', sans-serif",
                size: 11,
                weight: '500'
              }
            },
            grid: {
              drawOnChartArea: false
            },
            ticks: {
              color: '#a8c7fa',
              callback: function (val) {
                return val + '%';
              },
              font: {
                family: "'JetBrains Mono', monospace",
                size: 11
              }
            }
          }
        }
      }
    });

    return chartInstance;
  }

  function resetChart() {
    if (!chartInstance) return;
    chartInstance.data.labels = [];
    chartInstance.data.datasets[0].data = [];
    chartInstance.data.datasets[1].data = [];
    chartInstance.update('none');
  }

  function appendEpochPoint(label, loss, accuracyRatio) {
    if (!chartInstance) return;
    const lossRounded = Number(loss.toFixed(4));
    const accPercent = Number((accuracyRatio * 100).toFixed(2));

    chartInstance.data.labels.push(label);
    chartInstance.data.datasets[0].data.push(lossRounded);
    chartInstance.data.datasets[1].data.push(accPercent);
    chartInstance.update();
  }

  global.TrainingChart = {
    initTrainingChart,
    resetChart,
    appendEpochPoint
  };
})(window);
