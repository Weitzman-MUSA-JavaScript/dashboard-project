import { initMap, EconIslandSelect, ClimateIslandSelect } from './map.js';
import { loadErosionLine, loadEconLoss, erosionChange } from './erosion-scenarios.js';
import { setupSidebarTabs } from './tabs.js';
import { initEconChart } from './econ-chart.js';
import { initClimateMap, initMapSync, updateClimatePlot, initYearSlider } from './climate-scenarios.js';
import { CROP_COLORS, loadAgriculture, agricultureChange } from './land-use.js';

/**
 * Initializes the dashboard application.
 */
function initApp() {
  const mapEl = document.querySelector('#map');
  const map = initMap(mapEl);

  map.on('load', () => {
    setupSidebarTabs();
    loadEconLoss(map);
    erosionChange(map);
    loadAgriculture(map);
    agricultureChange(map);
    EconIslandSelect(map);
    ClimateIslandSelect(map);
    initEconChart();
    initYearSlider();
  });
}

document.addEventListener('DOMContentLoaded', initApp);
