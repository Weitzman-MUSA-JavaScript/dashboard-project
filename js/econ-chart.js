/**
 * Module for updating chart information
 */

/* global turf */

let chartData = {
  '0.5 Ft': { "Hawai'i": 0, 'Maui': 0, "O'ahu": 0, "Kaua'i": 0 },
  '1.1 Ft': { "Hawai'i": 0, 'Maui': 0, "O'ahu": 0, "Kaua'i": 0 },
  '2.0 Ft': { "Hawai'i": 0, 'Maui': 0, "O'ahu": 0, "Kaua'i": 0 },
  '3.2 Ft': { "Hawai'i": 0, 'Maui': 0, "O'ahu": 0, "Kaua'i": 0 },
};

let bbChart = null;
let econIslandSelect = null;
let scenarioBoxes = null;

/**
 * Returns array of checked scenario values from the checkboxes.
 */
function getSelectedScenarios() {
  if (!scenarioBoxes) return [];

  return [...scenarioBoxes]
    .filter((cb) => cb.checked)
    .map((cb) => cb.value);
}

/**
 * Initializes the billboard.js economic loss bar chart.
 */
async function initEconChart() {
  econIslandSelect = document.querySelector('#econ-island-select');
  scenarioBoxes = document.querySelectorAll('.scenario-controls input[type="checkbox"]');

  const files = [
    { scenario: '0.5 Ft', url: 'data/econLoss_0ft.json' },
    { scenario: '1.1 Ft', url: 'data/econLoss_1ft.json' },
    { scenario: '2.0 Ft', url: 'data/econLoss_2ft.json' },
    { scenario: '3.2 Ft', url: 'data/econLoss_3ft.json' },
  ];

  for (const file of files) {
    chartData[file.scenario] = { "Hawai'i": 0, 'Maui': 0, "O'ahu": 0, "Kaua'i": 0 };
  }

  for (const file of files) {
    try {
      const res = await fetch(file.url);
      const geojson = await res.json();

      turf.featureEach(geojson, (feature) => {
        const center = turf.center(feature);
        const lng = center.geometry.coordinates[0];

        // Keys must match chartData keys and HTML option values
        let island = "Kaua'i";
        if (lng > -156.5) island = "Hawai'i";
        else if (lng > -157.5) island = 'Maui';
        else if (lng > -158.5) island = "O'ahu";

        const lossValue = feature.properties.totloss / 1000000 || 0;
        chartData[file.scenario][island] += lossValue;
      });
    } catch (err) {
      console.error(`Failed to load ${file.url}:`, err);
    }
  }

  if (econIslandSelect) {
    econIslandSelect.addEventListener('change', renderChart);
  }

  scenarioBoxes.forEach((cb) => {
    cb.addEventListener('change', renderChart);
  });

  renderChart();
}

/**
 * Generate or update the Billboard.js chart.
 */
function renderChart() {
  const scenarios = ['0.5 Ft', '1.1 Ft', '2.0 Ft', '3.2 Ft'];
  const selectedIsland = econIslandSelect ? econIslandSelect.value : 'all';
  const activeScenarios = getSelectedScenarios().length > 0 ? getSelectedScenarios() : scenarios;

  const islands = [...document.querySelectorAll('#econ-island-select option')]
    .map((opt) => opt.value)
    .filter((val) => val !== 'all');

  if (activeScenarios.length === 0) {
    if (bbChart) {
      bbChart.destroy();
      bbChart = null;
    }
    return;
  }

  let columns;
  let categories;

  if (selectedIsland === 'all') {
    categories = islands;
    columns = activeScenarios.map((scenario) => [
      scenario,
      ...islands.map((key) => chartData[scenario][key]),
    ]);
  } else {
    categories = activeScenarios;
    columns = [[
      selectedIsland,
      ...activeScenarios.map((scenario) => chartData[scenario][selectedIsland]),
    ]];
  }

  if (bbChart) {
    bbChart.destroy();
  }

  bbChart = bb.generate({
    bindto: '#chart',
    data: {
      columns: columns,
      type: 'bar',
    },
    bar: {
      opacity: 0.8,
    },
    axis: {
      x: {
        type: 'category',
        categories: categories,
      },
      y: {
        label: 'Total Economic Loss (in thousand $)',
      },
    },
    color: { pattern: ['#2cff02', '#f8e800', '#ff7300', '#eb1004'] },
    transition: { duration: 500 },
  });
}

export {
  initEconChart,
};
