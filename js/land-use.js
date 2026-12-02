/**
 * Module for loading agricultural land use polygons and managing map overlays.
 */

import { MaplibreLegendControl } from 'https://esm.sh/@watergis/maplibre-gl-legend';

// Color palette mapped to exact 'crops_2020' attribute values
const CROP_COLORS = {
  'Aquaculture': '#00bcd4',
  'Banana': '#ffe119',
  'Coffee': '#6f4e37',
  'Commercial Forestry': '#1b5e20',
  'Dairy': '#f5f5f5',
  'Diversified Crop': '#8bc34a',
  'Flowers/Foliage/Landscape': '#e91e63',
  'Macadamia Nuts': '#a1887f',
  'Nuts': '#8d6e63',
  'Papaya': '#ff9800',
  'Pasture': '#cddc39',
  'Sugar': '#9c27b0',
  'Taro': '#4caf50',
  'Tropical Fruits': '#ff5722',
  'Pineapple': '#ff9478',
};

/**
 * Loads agricultural polygon data and styles it by the 'crops_2020' category.
 *
 * @param {maplibregl.Map} map MapLibre map instance created by initMap.
 * @param {string} [dataUrl='data/2020_Agricultural_Land_Use.geojson'] Path to the GeoJSON file.
 */
function loadAgriculture(map, dataUrl = 'data/2020_Agricultural_Land_Use.geojson') {
  const colorMatchExpression = ['match', ['get', 'crops_2020']];

  Object.entries(CROP_COLORS).forEach(([crop, color]) => {
    colorMatchExpression.push(crop, color);
  });

  colorMatchExpression.push('#cccccc');

  map.addSource('agriculture_source', {
    type: 'geojson',
    data: dataUrl,
  });

  map.addLayer({
    id: 'agriculture_layer',
    type: 'fill',
    source: 'agriculture_source',
    layout: {
      visibility: 'none',
    },
    paint: {
      'fill-color': colorMatchExpression,
      'fill-opacity': 0.75,
    },
  });

  map.addLayer({
    id: 'agriculture_outline_layer',
    type: 'line',
    source: 'agriculture_source',
    layout: {
      visibility: 'none',
    },
    paint: {
      'line-color': '#333333',
      'line-width': 0.5,
      'line-opacity': 0.5,
    },
  });

  const PopupClass = window.maplibregl?.Popup || map.constructor.Popup;
  const tooltip = new PopupClass({
    closeButton: false,
    closeOnClick: false,
  });

  map.on('mousemove', 'agriculture_layer', (e) => {
    map.getCanvas().style.cursor = 'pointer';

    const props = e.features[0].properties;
    const crop = props.crops_2020 ?? 'Unknown';
    const acreage = props.acreage ? Number(props.acreage).toLocaleString() : '0';

    tooltip
      .setLngLat(e.lngLat)
      .setHTML(`
        <dl>
          <dt>Crop Category</dt>
          <dd>${crop}</dd>

          <dt>Acreage</dt>
          <dd>${acreage}</dd>
        </dl>
      `)
      .addTo(map);
  });

  map.on('mouseleave', 'agriculture_layer', () => {
    map.getCanvas().style.cursor = '';
    tooltip.remove();
  });
}

// Create the legend control instance targeting your agriculture layer
const agricultureLegend = new MaplibreLegendControl(
  { agriculture_layer: 'Agricultural Land Use (2020)' },
  {
    showDefault: true,
    showCheckbox: false,
    onlyRendered: false,
    reverseOrder: false,
  },
);

/**
 * Toggles the agriculture layer and adds/removes the maplibre-gl-legend control.
 *
 * @param {maplibregl.Map} map MapLibre map instance created by initMap.
 */
function agricultureChange(map) {
  const checkbox = document.querySelector('#land-use');
  if (!checkbox) return;

  let legendAdded = false;

  const syncLegendAndLayer = () => {
    const isVisible = checkbox.checked;
    const visibility = isVisible ? 'visible' : 'none';

    ['agriculture_layer', 'agriculture_outline_layer'].forEach((layerId) => {
      if (map.getLayer(layerId)) {
        map.setLayoutProperty(layerId, 'visibility', visibility);
      }
    });

    if (isVisible && !legendAdded) {
      map.addControl(agricultureLegend, 'bottom-left');
      legendAdded = true;
    } else if (!isVisible && legendAdded) {
      map.removeControl(agricultureLegend);
      legendAdded = false;
    }
  };

  checkbox.addEventListener('change', syncLegendAndLayer);
  syncLegendAndLayer();
}

export {
  CROP_COLORS,
  loadAgriculture,
  agricultureChange,
};
