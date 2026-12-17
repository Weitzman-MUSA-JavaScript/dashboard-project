import { geometryContains, lookupAddresses, searchPrefix } from './lookup.js';

const byId = (id) => document.getElementById(id);
const address = byId('address');
const clearButton = byId('clear-address');
const suggestionsList = byId('suggestions');
const status = byId('search-status');
const results = byId('results');
const wardSelect = byId('ward-select');
const divisionSelect = byId('division-select');
const findButton = byId('find-division');
const resetButton = byId('reset-map');

const defaultStyle = { color: '#536f81', weight: 0.9, opacity: 0.9, fillColor: '#c8dbe5', fillOpacity: 0.38 };
const selectedStyle = { color: '#103d58', weight: 3, opacity: 1, fillColor: '#3e8eb8', fillOpacity: 0.5 };

let map;
let divisionLayer;
let cityBounds;
let selectedLayer;
let marker;
let leaders = {};
let splitWards = {};
let matches = [];
let activeIndex = -1;
let debounceTimer;
let controller;
let generation = 0;
const layersById = new Map();

function message(text) {
  status.textContent = text;
}

function resetSuggestions() {
  matches = [];
  activeIndex = -1;
  suggestionsList.replaceChildren();
  suggestionsList.hidden = true;
  address.setAttribute('aria-expanded', 'false');
  address.removeAttribute('aria-activedescendant');
}

function cancelSearch() {
  clearTimeout(debounceTimer);
  controller?.abort();
  generation++;
  resetSuggestions();
}

function setActive(index) {
  activeIndex = index;
  [...suggestionsList.children].forEach((item, i) => item.setAttribute('aria-selected', String(i === index)));
  if (index >= 0) {
    const item = suggestionsList.children[index];
    address.setAttribute('aria-activedescendant', item.id);
    item.scrollIntoView({ block: 'nearest' });
  } else {
    address.removeAttribute('aria-activedescendant');
  }
}

function renderSuggestions(items) {
  resetSuggestions();
  matches = items;
  for (let i = 0; i < items.length; i++) {
    const li = document.createElement('li');
    li.id = `suggestion-${i}`;
    li.setAttribute('role', 'option');
    li.setAttribute('aria-selected', 'false');
    li.textContent = items[i].label;
    li.addEventListener('pointerdown', (event) => event.preventDefault());
    li.addEventListener('click', () => selectAddress(items[i]));
    suggestionsList.append(li);
  }
  if (items.length) {
    suggestionsList.hidden = false;
    address.setAttribute('aria-expanded', 'true');
    message(`${items.length} matching address${items.length === 1 ? '' : 'es'}. Use the arrow keys or click to select.`);
  } else {
    message('No matching address. Check the spelling, omit apartment numbers, or select your ward and division below.');
  }
}

async function search(value, token) {
  const prefix = searchPrefix(value);
  if (!prefix) {
    message('Enter a house number and at least two street-name characters.');
    return;
  }
  controller = new AbortController();
  const request = controller;
  message('Searching Philadelphia addresses…');
  try {
    const items = await lookupAddresses(prefix, request.signal);
    if (token === generation && !request.signal.aborted) renderSuggestions(items);
  } catch (error) {
    if (error.name !== 'AbortError' && token === generation) {
      message('Address search is temporarily unavailable. Try again, or choose a ward and division below.');
    }
  }
}

function clearSelection() {
  if (selectedLayer) divisionLayer.resetStyle(selectedLayer);
  if (marker) marker.remove();
  marker = null;
  selectedLayer = null;
  results.hidden = true;
}

function resetView() {
  cancelSearch();
  clearSelection();
  address.value = '';
  clearButton.hidden = true;
  wardSelect.value = '';
  updateDivisionSelect();
  if (cityBounds) map.fitBounds(cityBounds, { padding: [12, 12], animate: false });
  message('Enter your address or select a division on the map.');
}

function updateDivisionSelect() {
  divisionSelect.replaceChildren(new Option('Select division', ''));
  const entries = [...layersById.values()]
    .filter((layer) => layer.feature.properties.ward === wardSelect.value)
    .sort((a, b) => Number(a.feature.properties.division) - Number(b.feature.properties.division));
  for (const layer of entries) {
    const p = layer.feature.properties;
    divisionSelect.append(new Option(String(Number(p.division)), p.division_num));
  }
  divisionSelect.disabled = !entries.length;
  findButton.disabled = !divisionSelect.value;
}

function showDivision(layer, selectedAddress = null) {
  clearSelection();
  selectedLayer = layer;
  layer.setStyle(selectedStyle);
  layer.bringToFront();

  const p = layer.feature.properties;
  const ward = splitWards[p.division_num] || String(Number(p.ward));
  const division = String(Number(p.division));
  const title = `Ward ${ward}, Division ${division}`;
  byId('result-title').textContent = title;
  const addressText = byId('matched-address');
  addressText.hidden = !selectedAddress;
  addressText.textContent = selectedAddress ? selectedAddress.label : '';

  const leader = leaders[ward];
  byId('leader-name').textContent = leader?.name || 'Not listed';
  const contact = byId('leader-contact');
  contact.replaceChildren();
  if (leader?.phone && /^\d{10}$/.test(leader.phone)) {
    const link = document.createElement('a');
    link.href = `tel:+1${leader.phone}`;
    link.textContent = `(${leader.phone.slice(0, 3)}) ${leader.phone.slice(3, 6)}-${leader.phone.slice(6)}`;
    contact.append(link);
  } else {
    contact.textContent = 'No phone number listed.';
  }

  const list = byId('committee-list');
  list.replaceChildren();
  const people = [p.committeeperson_1, p.committeeperson_2];
  for (const person of people) {
    const li = document.createElement('li');
    const vacant = !person || String(person).toLowerCase() === 'vacant';
    li.textContent = vacant ? 'Vacant seat' : person;
    if (vacant) li.classList.add('vacant');
    list.append(li);
  }
  byId('seat-count').textContent = `${p.filled_seats} of 2 seats filled`;
  wardSelect.value = p.ward;
  updateDivisionSelect();
  divisionSelect.value = p.division_num;
  findButton.disabled = false;
  if (selectedAddress) {
    marker = L.circleMarker([selectedAddress.lat, selectedAddress.lng], {
      radius: 8, color: '#fff', weight: 3, fillColor: '#b74d20', fillOpacity: 1, interactive: false,
    }).addTo(map);
  }
  map.fitBounds(layer.getBounds(), { padding: [45, 45], maxZoom: 17, animate: false });
  results.hidden = false;
  message(`${title} selected. ${p.filled_seats} of 2 Committee Person seats filled.`);
}

function selectAddress(item) {
  cancelSearch();
  clearSelection();
  address.value = item.label;
  clearButton.hidden = false;
  const point = [item.lng, item.lat];
  const location = L.latLng(item.lat, item.lng);
  const matchingLayers = [...layersById.values()].filter((layer) =>
    layer.getBounds().contains(location) && geometryContains(point, layer.feature.geometry));
  if (matchingLayers.length === 1) {
    showDivision(matchingLayers[0], item);
    byId('result-title').focus();
  } else {
    message(matchingLayers.length > 1
      ? 'This address is on a division boundary. Confirm your division with the City Commissioners or select it manually.'
      : 'This address could not be matched to a Philadelphia division. Check the address or use the ward and division search.');
  }
}

address.addEventListener('input', () => {
  cancelSearch();
  clearSelection();
  clearButton.hidden = !address.value;
  if (!address.value) {
    message('Enter your address or select a division on the map.');
    return;
  }
  const token = generation;
  debounceTimer = setTimeout(() => search(address.value, token), 300);
});

address.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') {
    cancelSearch();
    return;
  }
  if (suggestionsList.hidden) return;
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    const next = event.key === 'ArrowDown'
      ? (activeIndex + 1) % matches.length
      : (activeIndex <= 0 ? matches.length - 1 : activeIndex - 1);
    setActive(next);
  } else if (event.key === 'Enter') {
    event.preventDefault();
    if (matches.length) selectAddress(matches[Math.max(activeIndex, 0)]);
  }
});

byId('address-form').addEventListener('submit', (event) => {
  event.preventDefault();
  if (matches.length) {
    selectAddress(matches[Math.max(activeIndex, 0)]);
  } else if (address.value) {
    cancelSearch();
    search(address.value, generation);
  }
});

document.addEventListener('pointerdown', (event) => {
  if (!event.target.closest('.search-box')) cancelSearch();
});
address.addEventListener('blur', () => cancelSearch());
clearButton.addEventListener('click', () => {
  resetView();
  address.focus();
});
resetButton.addEventListener('click', resetView);
wardSelect.addEventListener('change', updateDivisionSelect);
divisionSelect.addEventListener('change', () => { findButton.disabled = !divisionSelect.value; });
findButton.addEventListener('click', () => {
  const layer = layersById.get(divisionSelect.value);
  if (!layer) return;
  cancelSearch();
  address.value = '';
  clearButton.hidden = true;
  showDivision(layer);
  byId('result-title').focus();
});

async function loadJSON(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Unable to load ${path}`);
  return response.json();
}

async function initialize() {
  try {
    // A neutral basemap keeps the ward division boundaries prominent.
    map = L.map('map', { preferCanvas: true, scrollWheelZoom: true, minZoom: 10, maxZoom: 19, zoomSnap: 0.25 }).setView([40.0, -75.12], 11);
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
      maxZoom: 19,
      subdomains: 'abcd',
    }).addTo(map);

    const [data, leaderData, crosswalk] = await Promise.all([
      loadJSON('data/divisions.geojson'),
      loadJSON('data/ward-leaders.json'),
      loadJSON('data/split-wards.json'),
    ]);
    leaders = leaderData;
    splitWards = crosswalk;
    divisionLayer = L.geoJSON(data, {
      style: defaultStyle,
      onEachFeature: (feature, layer) => {
        const p = feature.properties;
        layersById.set(p.division_num, layer);
        layer.on('click', () => {
          cancelSearch();
          address.value = '';
          clearButton.hidden = true;
          showDivision(layer);
        });
      },
    }).addTo(map);
    cityBounds = divisionLayer.getBounds();
    // Refit the selection when the viewport changes orientation or width.
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        map.invalidateSize();
        if (selectedLayer) map.fitBounds(selectedLayer.getBounds(), { padding: [45, 45], maxZoom: 17, animate: false });
      }, 150);
    });
    map.fitBounds(cityBounds, { padding: [12, 12], animate: false });
    const wards = [...new Set(data.features.map((f) => f.properties.ward))].sort((a, b) => Number(a) - Number(b));
    for (const ward of wards) wardSelect.append(new Option(String(Number(ward)), ward));
    address.disabled = false;
    wardSelect.disabled = false;
    resetButton.disabled = false;
    message('Enter your address or select a division on the map.');
  } catch (error) {
    console.error(error);
    message('The division map could not load. Please refresh the page, or use the City Commissioners link below.');
  }
}

initialize();
