import maplibregl from 'https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/+esm';

// Define island views in a single configuration object for easy scaling
const ISLAND_VIEWS = {
  'all': { center: [20.9103307, -157.6130472], zoom: 6.5 },
  "Hawai'i": { center: [19.5351817, -155.6250371], zoom: 8.5 },
  'Maui': { center: [20.798363, -156.331925], zoom: 9.5 },
  "O'ahu": { center: [21.438912, -158.000057], zoom: 9.5 },
  "Kaua'i": { center: [22.0552559, -159.5161268], zoom: 9.5 },
};

/**
 * Binds the island select dropdown to fly the map to the chosen island for the econ tab
 *
 * @param {maplibregl.Map} map
 */
function EconIslandSelect(map) {
  const islandSelect = document.querySelector('#econ-island-select');

  if (!islandSelect) return;

  islandSelect.addEventListener('change', (evt) => {
    const view = ISLAND_VIEWS[evt.target.value];

    if (!view) return;

    map.flyTo({
      center: [view.center[1], view.center[0]],
      zoom: view.zoom,
      essential: true,
    });
  });
}

/**
 * Binds the island select dropdown to fly the map to the chosen island for the climate tab
 *
 * @param {maplibregl.Map} map
 */
function ClimateIslandSelect(map) {
  const islandSelect = document.querySelector('#climate-island-select');

  if (!islandSelect) return;

  islandSelect.addEventListener('change', (evt) => {
    const view = ISLAND_VIEWS[evt.target.value];

    if (!view) return;

    map.flyTo({
      center: [view.center[1], view.center[0]],
      zoom: view.zoom,
      essential: true,
    });
  });
}

/**
 * Initializes the MapLibre map. Also handles the selection of different islands.
 *
 * @param {HTMLElement|string} el Element or selector for the map container.
 * @returns {maplibregl.Map} The initialized Leaflet map instance.
 */
function initMap(el) {
  const center = [ISLAND_VIEWS.all.center[1], ISLAND_VIEWS.all.center[0]];

  const map = new maplibregl.Map({
    container: el,
    style: 'https://basemaps.cartocdn.com/gl/positron-gl-style/style.json',
    center: center,
    zoom: ISLAND_VIEWS.all.zoom,
  });

  const btn3D = document.getElementById('generate-3d');
  let is3D = false;

  if (btn3D) {
    btn3D.addEventListener('click', () => {
      is3D = !is3D;

      if (is3D) {
        map.easeTo({ pitch: 80, bearing: -20, duration: 1500 });
        btn3D.innerText = 'Return to Flat 2D View';
        btn3D.classList.add('btn-3d-active');
      } else {
        map.easeTo({ pitch: 0, bearing: 0, duration: 1500 });
        btn3D.innerText = 'Press for 3D View';
        btn3D.classList.remove('btn-3d-active');
      }
    });
  }
  return map;
}

export {
  initMap,
  EconIslandSelect,
  ClimateIslandSelect,
  ISLAND_VIEWS,
};
