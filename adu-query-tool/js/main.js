/* global mapboxgl */
// Map setup, address search, and click-to-check

import {
  MAPBOX_TOKEN,
  MAP_STYLE,
  CITY_CENTER,
  EXAMPLE_ADDRESS,
  MIN_ZONING_ZOOM,
  GROUP_COLORS,
  FALLBACK_COLOR,
  SELECTED_COLOR,
} from './config.js';
import {
  geocode,
  reverseGeocode,
  zoningInBounds,
  zoningAtPoint,
  overlaysAtPoint,
  historicAtPoint,
} from './api.js';
import { showReport, closeReport, hasSideRoom } from './report-popup.js';
import { createLegend } from './legend.js';

mapboxgl.accessToken = MAPBOX_TOKEN;

const map = new mapboxgl.Map({
  container: 'map',
  style: MAP_STYLE,
  zoom: 10.5,
  center: CITY_CENTER,
});
map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'bottom-right');

const EMPTY = { type: 'FeatureCollection', features: [] };

const zoningColorExpr = ['match', ['get', 'zoninggroup'], ...Object.entries(GROUP_COLORS).flat(), FALLBACK_COLOR];

let zoningVisible = true; // controlled by the legend checkbox
const isZoomedOut = () => map.getZoom() < MIN_ZONING_ZOOM;

// Search card elements

const form = document.querySelector('.map-search-controls');
const input = form.querySelector('[name=address-search]');
const submitBtn = form.querySelector('.search-submit');
const exampleBtn = document.querySelector('.search-example');
const status = document.querySelector('.search-status');

exampleBtn.textContent = EXAMPLE_ADDRESS.replace(/, Philadelphia.*$/, '');

// kind: 'loading' | 'error' | '' (clears the message)
function setStatus(message, kind = '') {
  status.textContent = message;
  status.className = `search-status${kind ? ` is-${kind}` : ''}`;
  const loading = kind === 'loading';
  submitBtn.disabled = loading;
  submitBtn.textContent = loading ? 'Checking…' : 'Search';
  form.setAttribute('aria-busy', String(loading));
}

const LOOKUP_ERROR =
  'Something went wrong reaching the city zoning service. Please try again in a moment.';

// Zoning overlay

async function loadZoningInView() {
  if (!zoningVisible || isZoomedOut()) return;
  const data = await zoningInBounds(map.getBounds());
  map.getSource('zoning').setData(data);
}

// Lookups

let lookupId = 0; // ignore results from an older search if a newer one has started

// runs the three point lookups and opens the report
async function checkLocation(lng, lat, title) {
  const id = ++lookupId;
  setStatus('Checking zoning…', 'loading');
  closeReport();

  map.flyTo({
    center: [lng, lat],
    zoom: Math.max(map.getZoom(), 18),
    padding: {
      right: hasSideRoom(map) ? Math.min(620, Math.round(map.getContainer().clientWidth * 0.55)) : 0,
    },
  });

  try {
    const [zoning, overlays, historicHits] = await Promise.all([
      zoningAtPoint(lng, lat),
      overlaysAtPoint(lng, lat),
      historicAtPoint(lng, lat),
    ]);
    if (id !== lookupId) return;

    map.getSource('selected-zoning').setData(zoning || EMPTY);
    showReport(map, { title, lngLat: [lng, lat], zoning, overlays, historicHits });
    setStatus('');
  } catch (err) {
    if (id !== lookupId) return;
    console.error(err);
    setStatus(LOOKUP_ERROR, 'error');
  }
}

async function searchAddress(query) {
  const id = ++lookupId;
  setStatus('Finding address…', 'loading');
  let place;
  try {
    place = await geocode(query);
  } catch (err) {
    console.error(err);
    if (id === lookupId) setStatus('The address search is not responding. Please try again.', 'error');
    return;
  }
  if (id !== lookupId) return;
  if (!place) {
    setStatus(
      "We couldn't find that address in Philadelphia. Check the spelling, or click a property on the map.",
      'error',
    );
    return;
  }
  const [lng, lat] = place.geometry.coordinates;
  await checkLocation(lng, lat, place.properties.full_address ?? query);
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  const query = input.value.trim();
  if (query) searchAddress(query);
  else setStatus('Type an address first, or click a property on the map.', 'error');
});

exampleBtn.addEventListener('click', () => {
  input.value = EXAMPLE_ADDRESS;
  searchAddress(EXAMPLE_ADDRESS);
});

// clicking the map checks that spot; zoomed out, it zooms in first so the click lands on one parcel
map.on('click', async (e) => {
  const { lng, lat } = e.lngLat;
  if (isZoomedOut()) {
    map.flyTo({ center: [lng, lat], zoom: MIN_ZONING_ZOOM + 2 });
    setStatus('Zoomed in. Click a property to check it.');
    return;
  }
  const before = lookupId;
  const place = await reverseGeocode(lng, lat);
  if (lookupId !== before) return; // a newer search started while we waited
  input.value = place?.properties?.full_address ?? '';
  checkLocation(lng, lat, place?.properties?.full_address ?? 'Selected location');
});

// Legend

const updateLegend = createLegend(map.getContainer(), {
  onToggle(visible) {
    zoningVisible = visible;
    if (!map.getLayer('zoning-fill')) return; // map has not finished loading yet
    for (const layerId of ['zoning-fill', 'zoning-outline']) {
      map.setLayoutProperty(layerId, 'visibility', visible ? 'visible' : 'none');
    }
    if (visible) loadZoningInView().catch(console.error); // districts were not fetched while hidden
  },
});

const syncZoom = () => {
  updateLegend(isZoomedOut());
  map.getContainer().classList.toggle('is-clickable', !isZoomedOut());
};

// Map layers

map.on('load', () => {
  // hide road-number shields; they log a Mapbox expression warning on some tiles
  map.getStyle().layers.forEach((layer) => {
    if (layer.type === 'symbol' && /shield/i.test(layer.id)) {
      map.setLayoutProperty(layer.id, 'visibility', 'none');
    }
  });

  // all districts in view
  map.addSource('zoning', { type: 'geojson', data: EMPTY });
  map.addLayer({
    id: 'zoning-fill',
    type: 'fill',
    source: 'zoning',
    paint: { 'fill-color': zoningColorExpr, 'fill-opacity': 0.6 },
  });
  map.addLayer({
    id: 'zoning-outline',
    type: 'line',
    source: 'zoning',
    paint: { 'line-color': '#999', 'line-width': 0.5 },
  });

  // the district found by search or click
  map.addSource('selected-zoning', { type: 'geojson', data: EMPTY });
  map.addLayer({
    id: 'selected-zoning-outline',
    type: 'line',
    source: 'selected-zoning',
    paint: { 'line-color': SELECTED_COLOR, 'line-width': 3 },
  });

  map.on('moveend', () => loadZoningInView().catch(console.error));
  map.on('zoom', syncZoom);
  syncZoom();
});

window.map = map;
