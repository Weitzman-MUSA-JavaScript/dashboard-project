import {loadData} from './data.js';
import {createMap} from './map.js';
import {formatValue} from './profile.js';
import {initializeDashboard} from './dashboard.js';
import {initializeAddressSearch} from './address-search.js';

async function start() {
  const status = document.querySelector('#status');
  try {
    const data = await loadData();
    const benchmark = formatValue(data.metadata.benchmark_rate_10k, 2);
    document.querySelector('#benchmark').textContent = benchmark;
    document.querySelector('#profile-benchmark').textContent = benchmark;
    let map;
    if (typeof L === 'undefined') {
      document.querySelector('#map-status').textContent = 'Map library unavailable. Use the tract table to select a profile.';
      document.querySelector('#map').hidden = true;
    } else {
      map = createMap(data.collection, (geoid) => dashboard?.selectTract(geoid));
    }
    const dashboard = initializeDashboard(data, map);
    initializeAddressSearch(data, dashboard.selectAddressTract);
    status.textContent = `Loaded ${data.collection.features.length} tracts and ${data.definitions.size} contextual measures. Search, filter, or select a tract.`;
    status.classList.add('visually-hidden');
  } catch (error) {
    status.textContent = 'The dashboard data could not load.';
    document.querySelector('#data-recovery').hidden = false;
    console.error(error);
  }
}

start();
