/**
 * Module for land cover and climate data used in the climate analysis tab
 */

import { contours } from 'https://cdn.jsdelivr.net/npm/d3-contour@4/+esm';
import { scaleSequential } from 'https://cdn.jsdelivr.net/npm/d3-scale@4/+esm';
import { interpolateRdBu, interpolateBlues } from 'https://cdn.jsdelivr.net/npm/d3-scale-chromatic@3/+esm';

// ── Time range ────────────────────────────────────────────────
const START_YEAR = 2026;
const END_YEAR = 2050;

// ── Hawaii bounding box ───────────────────────────────────────
const BOUNDS = {
  minLon: -160.5,
  maxLon: -154.5,
  minLat: 18.5,
  maxLat: 22.5,
};

// ── Grid resolution ───────────────────────────────────────────
const GRID_WIDTH = 120;
const GRID_HEIGHT = 80;

// ── Variable configuration ────────────────────────────────────
const VAR_CONFIG = {
  temp: {
    variable: 'tas',
    colorInterp: (t) => interpolateRdBu(1 - t),
  },
  precip: {
    variable: 'pr',
    colorInterp: interpolateBlues,
  },
};

const TEMPORAL_PROP = {
  annual: 'avg_annual',
  summer: 'avg_summer',
  winter: 'avg_winter',
};

const climateState = {
  'climate-var': 'temp',
  'temporal': 'annual',
  'season': 'summer',
  'ssp': 'ssp126',
  'year': START_YEAR,
};

const geojsonCache = {};
let _map = null;
let _svg = null;
let _contourData = null;
let _valueRange = [0, 1];
let _currentVar = 'temp';

/**
 * Returns the GeoJSON property name to display for the current state.
 *
 * @param {{ temporal: string }} state
 * @returns {string}
 */
function getDisplayProp(state) {
  return TEMPORAL_PROP[state.temporal] ?? 'avg_annual';
}

/**
 * Fetches and caches a GeoJSON file.
 *
 * @param {string} url
 * @returns {Promise<GeoJSON.FeatureCollection>}
 */
async function fetchGeojson(url) {
  if (geojsonCache[url]) return geojsonCache[url];

  const res = await fetch(url);
  const geojson = await res.json();
  geojsonCache[url] = geojson;

  return geojson;
}

/**
 * Stores the map reference for use across all climate functions.
 *
 * @param {maplibregl.Map} map
 */
function initClimateMap(map) {
  _map = map;
}

/**
 * Creates or returns the SVG overlay element positioned over the map.
 *
 * @returns {SVGElement}
 */
function getOrCreateSVG() {
  if (_svg) return _svg;

  const mapEl = document.getElementById('map');
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');

  svg.id = 'climate-svg';
  svg.style.position = 'absolute';
  svg.style.top = '0';
  svg.style.left = '0';
  svg.style.width = '100%';
  svg.style.height = '100%';
  svg.style.pointerEvents = 'none';
  svg.style.zIndex = '1';

  mapEl.appendChild(svg);
  _svg = svg;

  return svg;
}

/**
 * IDW interpolation onto a regular GRID_WIDTH × GRID_HEIGHT grid.
 *
 * @param {GeoJSON.Feature[]} features
 * @param {string}            prop
 * @returns {number[]}
 */
function interpolateToGrid(features, prop) {
  const values = new Array(GRID_WIDTH * GRID_HEIGHT).fill(NaN);

  for (let row = 0; row < GRID_HEIGHT; row++) {
    for (let col = 0; col < GRID_WIDTH; col++) {
      const lon = BOUNDS.minLon + (col / (GRID_WIDTH - 1)) * (BOUNDS.maxLon - BOUNDS.minLon);
      const lat = BOUNDS.minLat + (row / (GRID_HEIGHT - 1)) * (BOUNDS.maxLat - BOUNDS.minLat);

      let weightedSum = 0;
      let weightTotal = 0;

      for (const feature of features) {
        const fLon = feature.geometry.coordinates[0];
        const fLat = feature.geometry.coordinates[1];
        const val = feature.properties[prop];

        if (val === null || isNaN(val)) continue;

        const dist = Math.sqrt((lon - fLon) ** 2 + (lat - fLat) ** 2);

        if (dist < 0.0001) {
          weightedSum = val;
          weightTotal = 1;
          break;
        }

        const weight = 1 / dist ** 2;
        weightedSum += weight * val;
        weightTotal += weight;
      }

      values[row * GRID_WIDTH + col] = weightTotal > 0
        ? weightedSum / weightTotal
        : NaN;
    }
  }

  return values;
}

/**
 * Computes d3 contours from GeoJSON features.
 * Stores value range for color scaling.
 *
 * @param {GeoJSON.FeatureCollection} geojson
 * @param {string}                   prop
 * @returns {Object[]} d3 contour array
 */
function computeContours(geojson, prop) {
  const features = geojson.features.filter(
    (f) => f.properties[prop] !== null && !isNaN(f.properties[prop]),
  );

  const values = interpolateToGrid(features, prop);
  const validVals = values.filter((v) => !isNaN(v));

  _valueRange = [Math.min(...validVals), Math.max(...validVals)];

  return contours()
    .size([GRID_WIDTH, GRID_HEIGHT])
    .thresholds(15)(values);
}

// ─────────────────────────────────────────────────────────────
// SVG rendering
// ─────────────────────────────────────────────────────────────

/**
 * Converts grid [col, row] → geo [lon, lat] → screen [x, y]
 * using the current MapLibre viewport projection.
 *
 * @param {[number, number]} point
 * @returns {[number, number]}
 */
function gridToScreen([col, row]) {
  const lon = BOUNDS.minLon + (col / GRID_WIDTH) * (BOUNDS.maxLon - BOUNDS.minLon);
  const lat = BOUNDS.minLat + (row / GRID_HEIGHT) * (BOUNDS.maxLat - BOUNDS.minLat);
  const screen = _map.project([lon, lat]);

  return [screen.x, screen.y];
}

/**
 * Converts a single d3 contour polygon to an SVG path string.
 *
 * @param {Object} contour
 * @returns {string}
 */
function contourToPath(contour) {
  return contour.coordinates
    .map((polygon) =>
      polygon
        .map((ring) => {
          const pts = ring.map(gridToScreen);
          return 'M' + pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join('L') + 'Z';
        })
        .join(' '),
    )
    .join(' ');
}

/**
 * Re-projects cached contours and redraws all SVG paths.
 * Called on every map move or zoom — no data refetch needed.
 */
function renderSVG() {
  if (!_contourData || !_map) return;

  const svg = getOrCreateSVG();
  const { colorInterp } = VAR_CONFIG[_currentVar];
  const [minVal, maxVal] = _valueRange;
  const range = maxVal - minVal || 1;

  const colorScale = scaleSequential()
    .domain([minVal, maxVal])
    .interpolator(colorInterp);

  while (svg.firstChild) svg.removeChild(svg.firstChild);

  for (const contour of _contourData) {
    const d = contourToPath(contour);

    if (!d) continue;

    const fill = colorScale(contour.value);
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');

    path.setAttribute('d', d);
    path.setAttribute('fill', fill);
    path.setAttribute('fill-opacity', '0.65');
    path.setAttribute('stroke', 'rgba(0,0,0,0.15)');
    path.setAttribute('stroke-width', '0.5');

    svg.appendChild(path);
  }
}

/**
 * Fetches GeoJSON, recomputes contours, and re-renders the SVG overlay.
 */
async function updateClimatePlot() {
  if (!_map) {
    console.warn('Map not initialized.');
    return;
  }

  const climateVar = climateState['climate-var'];
  const { variable } = VAR_CONFIG[climateVar];
  const displayProp = getDisplayProp(climateState);
  const { ssp, year } = climateState;

  _currentVar = climateVar;

  const url = `data/MIROC6/geojson/${variable}/${ssp}/${variable}_${ssp}_${year}_monthly.geojson`;

  try {
    const geojson = await fetchGeojson(url);
    _contourData = computeContours(geojson, displayProp);
    renderSVG();
  } catch (err) {
    console.warn(`Failed to load climate data: ${url}`, err);
  }
}

/**
 * Binds MapLibre map movement to SVG re-projection.
 */
function initMapSync() {
  if (!_map) return;

  _map.on('move', renderSVG);
  _map.on('zoom', renderSVG);
  _map.on('resize', renderSVG);
  _map.on('rotate', renderSVG);
  _map.on('pitchstart', () => {
    const svg = document.getElementById('climate-svg');
    if (svg) svg.style.display = 'none';
  });
  _map.on('pitchend', () => {
    const svg = document.getElementById('climate-svg');
    if (svg) svg.style.display = 'block';
  });
}

/**
 * Initializes the year slider and live display label.
 */
function initYearSlider() {
  const slider = document.getElementById('year-slider');
  const currentLabel = document.getElementById('year-current-display');

  if (!slider || !currentLabel) {
    console.warn('Year slider elements not found in DOM.');
    return;
  }

  function getThumbPosition(input) {
    const min = parseFloat(input.min) || 0;
    const max = parseFloat(input.max) || 100;
    const value = parseFloat(input.value) || min;
    const percent = (value - min) / (max - min);

    const thumbRadius = 10;
    const trackWidth = input.offsetWidth;
    const offset = thumbRadius + percent * (trackWidth - thumbRadius * 2);

    return input.offsetLeft + offset;
  }

  function updateLabel() {
    currentLabel.textContent = slider.value;
    currentLabel.style.left = `${getThumbPosition(slider)}px`;
    climateState.year = parseInt(slider.value);
  }

  updateLabel();

  slider.addEventListener('input', updateLabel);
  window.addEventListener('resize', renderSVG);
}

export {
  initClimateMap,
  initMapSync,
  initYearSlider,
  updateClimatePlot,
};
