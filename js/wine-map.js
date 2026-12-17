const WINE_COLORS = {
  'Rosé': '#C75B7A',
  'Sparkling': '#E3A857',
  'White': '#D4AF37',
  'Red': '#722F37',
  'Default': '#93385F',
};

function getWineColor(type) {
  const wine = type ?? '';
  if (wine.includes('Rosé')) return WINE_COLORS['Rosé'];
  if (wine.includes('Sparkling')) return WINE_COLORS['Sparkling'];
  if (wine.includes('White') && !wine.includes('Red')) return WINE_COLORS['White'];
  if (wine.includes('Red') && !wine.includes('White')) return WINE_COLORS['Red'];
  return WINE_COLORS['Default'];
}

function addWineLegend(map) {
  const legend = L.control({ position: 'bottomright' });

  legend.onAdd = () => {
    const div = L.DomUtil.create('div', 'wine-legend');

    div.innerHTML = `
    <strong>Wine types</strong>
    <ul>
      ${Object.entries(WINE_COLORS).map(([type, color]) => `
        <li>
          <span style="background-color: ${color}" aria-hidden="true"></span>
          ${type === 'Default' ? 'Red and white, or other' : type}
        </li>
      `).join('')}
    </ul>
  `;
    return div;
  };

  legend.addTo(map);
}

function wineStyle(feature) {
  const color = getWineColor(feature?.properties?.type);
  return {
    color: color,
    weight: 1.5,
    opacity: 0.85,
    fillColor: color,
    fillOpacity: 0.4,
  };
}

async function loadwinelayer(map) {
  const resp = await fetch('data/wine.geojson');
  if (!resp.ok) throw new Error(`Wine data request failed (${resp.status})`);
  const allWineData = await resp.json();

  const wineLayer = L.geoJSON(allWineData, {
    style: wineStyle,
    onEachFeature: (feature, layer) => {
      const props = feature.properties ?? {};
      const { region, type, grapes, flavor, foodpair } = props;
      const appellation = props.name || 'the appellation shown on the map';
      const grapeNames = (grapes ?? '').split(',').map((grape) => grape.trim()).filter(Boolean).join(', ');
      const grapeTip = grapeNames
        ? `Use ${grapeNames} as grape clues. If the label omits the grape, check the back label or shelf tag.`
        : 'Check the back label or shelf tag for grape details.';
      layer.bindTooltip(props.name || 'No title');

      layer.bindPopup(`
        <h3>${appellation}</h3>
          <p><strong>Region:</strong> ${region || 'Unknown'}</p>
          <p><strong>Wine Type:</strong> ${type || 'Unknown'}</p>
          <p><strong>Grapes:</strong> ${grapes || 'Unknown'}</p>
          <p><strong>Flavor:</strong> ${flavor || 'Unknown'}</p>
          <p><strong>Food Pairings:</strong> ${foodpair || 'Unknown'}</p>
          <p>
            <strong>What to look for on a bottle label</strong><br>
            Start with <strong>${appellation}</strong>. ${grapeTip}
          </p>
        `, { className: 'wine-popup' });
    },
  }).addTo(map);
  return { wineLayer, allWineData };
}

function initFranceWineMap(elementOrId) {
  const map = L.map(elementOrId).setView([46.2276, 2.2137], 6);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);

  addWineLegend(map);

  return map;
}

function updateWineLayer(wineLayer, filteredFeatures) {
  if (!wineLayer) return;
  wineLayer.clearLayers();
  wineLayer.addData({
    type: 'FeatureCollection',
    features: filteredFeatures,
  });
}

export {
  initFranceWineMap,
  loadwinelayer,
  wineStyle,
  getWineColor,
  updateWineLayer,
  addWineLegend,
};
