// Map legend with the zoning layer toggle

import { GROUP_COLORS } from './config.js';
import { el } from './dom.js';

// color: swatch fill (the one style that comes from data); null for the outline row, styled in CSS
function legendRow(color, label, modifier = '') {
  const row = el('div', null, { className: `legend-row ${modifier}`.trim() });
  const swatch = el('span', null, { className: 'legend-swatch' });
  if (color) swatch.style.background = color;
  row.append(swatch, label);
  return row;
}

// onToggle(visible) runs when the checkbox changes.
// Returns update(zoomedOut): call on zoom so the legend matches what is drawn.
export function createLegend(container, { onToggle }) {
  const legend = el('div', null, { className: 'map-legend' });

  // checkbox that shows or hides the zoning layer
  const toggleLabel = el('label', null, { className: 'legend-toggle' });
  const toggle = el('input', null, { type: 'checkbox', checked: true });
  toggleLabel.append(toggle, 'Zoning districts');

  const hint = el('div', 'Zoom in to see districts', { className: 'legend-hint' });

  // one row per zoning group: 'Residential', 'Commercial', ...
  const zoningRows = el('div', null, { className: 'legend-zoning-rows' });
  for (const [name, color] of Object.entries(GROUP_COLORS)) {
    zoningRows.append(legendRow(color, name.split('/')[0]));
  }

  // the searched district outline stays visible whether the zoning layer is on or off
  const selectedRow = legendRow(null, "Searched property's zoning district", 'legend-row-outline');

  legend.append(toggleLabel, hint, zoningRows, selectedRow);
  container.append(legend);

  let zoomedOut = true;
  const sync = () => {
    zoningRows.hidden = !toggle.checked;
    hint.hidden = !(toggle.checked && zoomedOut);
    // districts are not drawn below MIN_ZONING_ZOOM, so dim their swatches
    zoningRows.classList.toggle('is-dimmed', zoomedOut);
  };

  toggle.addEventListener('change', () => {
    sync();
    onToggle(toggle.checked);
  });

  const update = (isZoomedOut) => {
    zoomedOut = isZoomedOut;
    sync();
  };
  sync();
  return update;
}
