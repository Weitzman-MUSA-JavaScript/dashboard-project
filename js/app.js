import { initFranceWineMap, loadwinelayer, updateWineLayer } from './wine-map.js';

import { initForm } from './ui.js';

const helpDialog = document.getElementById('infoPopup');
const helpButton = document.getElementById('open-help');

const map = initFranceWineMap('map');
loadwinelayer(map).then(({ wineLayer, allWineData }) => {
  initForm('filter-panel', allWineData.features, (filtered) => {
    updateWineLayer(wineLayer, filtered);
  });
}).catch(() => {
  document.getElementById('filter-status').textContent =
    'Unable to load appellations. Refresh the page to try again.';
});

if (helpButton && typeof helpDialog?.showModal === 'function') {
  helpButton.addEventListener('click', () => helpDialog.showModal());
  helpDialog.addEventListener('close', () => helpButton.focus());
  helpDialog.showModal();
}
