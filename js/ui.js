import { filterWineData } from './filter.js';

const flavorsByType = {
  White: new Set(['green apple', 'peach', 'citrus', 'mineral', 'lychee', 'honey', 'flower']),
  Red: new Set(['blackberry', 'cherry', 'plum', 'truffle', 'leather', 'pepper']),
  Rosé: new Set(['citrus', 'flower']),
  Sparkling: new Set(['green apple', 'pear', 'citrus', 'mineral']),
};

function initForm(el, regions, onFilter = null) {
  const containEL = typeof el === 'string' ? document.getElementById(el) : el;
  if (!containEL) {
    throw new Error('A valid DOM element or selector must be provided for the form.');
  }

  const allregions = regions || [];
  const search = containEL.querySelector('#region-search');
  const status = containEL.querySelector('#filter-status');
  const resetBtn = containEL.querySelector('#reset-filters');
  const flavorSelect = containEL.querySelector('#flavor-select');
  const flavorOptions = Array.from(flavorSelect?.options ?? []);

  // --- Helper: read all controls and apply filters ---
  function applyFilters() {
    const selectedTypes = Array.from(
      containEL.querySelectorAll('input[name="type"]:checked'),
    ).map((box) => box.value);

    const selectedfood = Array.from(
      containEL.querySelectorAll('input[name="foodpair"]:checked'),
    ).map((box) => box.value);

    if (flavorSelect) {
      const previousFlavor = flavorSelect.value;
      const availableOptions = flavorOptions.filter(({ value }) =>
        value === '' || selectedTypes.length === 0 ||
        selectedTypes.some((type) => flavorsByType[type]?.has(value.toLowerCase())));
      flavorSelect.replaceChildren(...availableOptions);
      flavorSelect.value = availableOptions.some(({ value }) => value === previousFlavor)
        ? previousFlavor
        : '';
    }
    const selectedflavor = flavorSelect?.value ?? '';

    const query = search?.value ?? '';
    const filtered = filterWineData(allregions, selectedTypes, selectedfood, selectedflavor, query);

    if (status) {
      status.textContent = filtered.length
        ? `Showing ${filtered.length} of ${allregions.length} appellations.`
        : 'No matching appellations. Change your search or reset filters.';
    }

    if (resetBtn) {
      resetBtn.disabled = !selectedTypes.length && !selectedfood.length && !selectedflavor && !query;
    }

    if (onFilter) {
      onFilter(filtered);
    }
  }

  search?.addEventListener('input', applyFilters);
  flavorSelect?.addEventListener('change', applyFilters);
  const checkboxes = containEL.querySelectorAll('input[type="checkbox"]');
  checkboxes.forEach((box) => box.addEventListener('change', applyFilters));

  resetBtn?.addEventListener('click', () => {
    checkboxes.forEach((box) => {
      box.checked = false;
    });
    if (search) search.value = '';
    if (flavorSelect) flavorSelect.value = '';
    applyFilters();
  });

  // Initial filter application
  applyFilters();
}

export { initForm };
