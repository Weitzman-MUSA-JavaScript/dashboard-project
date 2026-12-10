/* global mapboxgl */
// The three-step report shown in a popup beside the searched address

import { BASE_FIELDS, CHECKLIST_URL, SOURCES, SELECTED_COLOR } from './config.js';
import {
  firstField,
  overlayName,
  baseName,
  spatialCheck,
  PROPERTY_ITEMS,
  REQUIREMENT_ITEMS,
  itemText,
  evaluate,
} from './adu-rules.js';
import { el, link } from './dom.js';

const STAGE_NAMES = ['Spatial check', 'Your answers', 'Result'];
const STATUS_ICONS = { pass: '✓', fail: '✕', none: '–', skip: '–', unknown: '?' };

let popup = null;
let marker = null;

// true when there is room to open the report beside the pin
export const hasSideRoom = (map) => map.getContainer().clientWidth >= 700;

// Building blocks

function button(text, onClick, { primary = false, disabled = false, small = false } = {}) {
  const b = el('button', text, { type: 'button', disabled });
  b.className = ['btn', primary && 'btn-primary', small && 'btn-small'].filter(Boolean).join(' ');
  if (onClick && !disabled) b.addEventListener('click', onClick);
  return b;
}

function actionsRow(...buttons) {
  const row = el('div', null, { className: 'report-actions' });
  row.append(...buttons);
  return row;
}

// small tag shown when the answer differs from what the data suggested
function manualTag() {
  return el('span', 'manually set', {
    className: 'tag-manual',
    title: 'This answer differs from what the register data suggests',
  });
}

function bulletList(items) {
  const ul = el('ul', null, { className: 'report-list' });
  for (const text of items) ul.append(el('li', text));
  return ul;
}

// the three-step progress bar at the top of the popup
function stepper(state) {
  const skipAnswers = spatialCheck(state).outcome !== 'pass';
  const wrap = el('ol', null, { className: 'stepper' });

  STAGE_NAMES.forEach((name, i) => {
    const n = i + 1;
    const current = n === state.stage;
    const skipped = n === 2 && skipAnswers && state.stage === 3;
    const done = n < state.stage && !skipped;

    let prefix = `${n}`;
    if (done) prefix = '✓';
    if (skipped) prefix = '–';

    const pill = el('li', `${prefix} ${name}`, { className: 'step-pill' });
    if (current) {
      pill.classList.add('step-pill-current');
      pill.setAttribute('aria-current', 'step');
    } else if (done) {
      pill.classList.add('step-pill-done');
    }
    wrap.append(pill);
  });
  return wrap;
}

function checkRow(check, state, rerender) {
  const row = el('div', null, { className: `check check-${check.status}` });
  const icon = el('div', STATUS_ICONS[check.status], { className: 'check-icon' });
  icon.setAttribute('aria-hidden', 'true');

  const text = el('div');
  text.append(el('div', check.label, { className: 'check-label' }));
  if (check.detail) text.append(el('div', check.detail, { className: 'check-detail' }));

  // the historic answer can be changed by hand if the register data is wrong or out of date
  if (check.id === 'historic' && check.status !== 'skip' && check.status !== 'unknown') {
    const controls = el('div', null, { className: 'check-controls' });
    controls.append(
      button(
        state.historic ? 'Mark as not historic' : 'Mark as historic',
        () => {
          state.historic = !state.historic;
          rerender();
        },
        { small: true },
      ),
    );
    if (state.historic !== state.suggestedHistoric) controls.append(manualTag());
    text.append(controls);
  }

  row.append(icon, text);
  return row;
}

// a statement the user taps; it turns green when selected
function pickRow(item, text, state, rerender) {
  const on = Boolean(state.picked[item.id]);
  const row = el('button', null, { type: 'button', className: 'pick' });
  row.setAttribute('role', 'checkbox');
  row.setAttribute('aria-checked', String(on));

  row.append(el('span', `${on ? '✓ ' : ''}${text}`));
  if (item.hint) row.append(el('span', item.hint, { className: 'pick-hint' }));

  row.addEventListener('click', () => {
    state.picked[item.id] = !on;
    rerender();
  });
  return row;
}

// Stages

function renderSpatial(box, state, rerender, go) {
  const spatial = spatialCheck(state);

  let overlayText = 'none';
  if (state.overlays === null) overlayText = 'unavailable';
  else if (state.overlays.length) overlayText = state.overlays.map(overlayName).join(', ');

  const facts = el('p', null, { className: 'report-facts' });
  facts.append(
    el('strong', 'Base zoning district: '),
    baseName(state.base),
    el('br'),
    el('strong', 'Overlay districts: '),
    overlayText,
  );
  box.append(facts);

  for (const check of spatial.checks) box.append(checkRow(check, state, rerender));

  const titles = {
    pass: 'Passed the spatial checks',
    blocked: 'Stopped by a spatial check',
    unknown: 'Spatial check incomplete',
  };
  const banner = el('div', null, { className: `banner banner-${spatial.outcome}` });
  banner.append(el('strong', titles[spatial.outcome]), el('br'), spatial.reason);
  box.append(banner);

  if (spatial.outcome === 'pass') {
    box.append(actionsRow(button('Next: your answers', () => go(2), { primary: true })));
  } else if (spatial.outcome === 'blocked') {
    box.append(actionsRow(button('See result', () => go(3), { primary: true })));
  } else {
    box.append(actionsRow(button('Next', null, { disabled: true })));
  }
}

function renderAnswers(box, state, rerender, go) {
  box.append(
    el('p', 'Select each statement that is true for your property. Selected statements turn green.', {
      className: 'report-intro',
    }),
  );

  if (state.historic) {
    box.append(
      el('p', 'Structure type and lot size are skipped for historic structures.', {
        className: 'report-note report-note-muted',
      }),
    );
  } else {
    box.append(el('h4', 'About the property', { className: 'section-heading' }));
    for (const item of PROPERTY_ITEMS) box.append(pickRow(item, item.text, state, rerender));
  }

  box.append(el('h4', 'Additional code requirements', { className: 'section-heading' }));
  let lastGroup = null;
  for (const item of REQUIREMENT_ITEMS) {
    if (item.group !== lastGroup) {
      box.append(el('div', item.group, { className: 'group-heading' }));
      lastGroup = item.group;
    }
    box.append(pickRow(item, itemText(item, state), state, rerender));
  }

  box.append(
    actionsRow(
      button('Back', () => go(1)),
      button('See result', () => go(3), { primary: true }),
    ),
  );
}

// next step + data citations at the bottom of the result
function sourcesFooter() {
  const footer = el('footer', null, { className: 'report-footer' });

  const next = el('p', null, { className: 'report-next' });
  next.append(
    el('strong', 'Next step: '),
    'confirm each item with the official ',
    link('L&I Accessory Dwelling Unit Checklist (PDF)', CHECKLIST_URL),
    '.',
  );

  const note = el('p', 'Historic status is confirmed by the Historical Commission during L&I review.', {
    className: 'report-note report-note-muted',
  });

  const details = el('details', null, { className: 'sources' });
  details.append(el('summary', 'Data sources'));
  const list = el('ul');
  for (const s of SOURCES) {
    const li = el('li');
    li.append(link(s.label, s.url));
    list.append(li);
  }
  details.append(list);

  footer.append(next, note, details);
  return footer;
}

function renderResult(box, state, rerender, go) {
  const r = evaluate(state);

  const banner = el('div', null, { className: `banner banner-result banner-${r.status}` });
  banner.setAttribute('role', 'status');
  banner.append(
    el('div', r.headline, { className: 'banner-headline' }),
    el('div', r.summary, { className: 'banner-summary' }),
  );
  box.append(banner);

  if (r.reasons) box.append(el('strong', 'Why not:'), bulletList(r.reasons));
  if (r.unmet) box.append(el('strong', 'Still to meet:'), bulletList(r.unmet));
  if (r.hint) box.append(el('p', r.hint, { className: 'report-note' }));
  if (r.note) box.append(el('p', r.note, { className: 'report-note' }));

  box.append(sourcesFooter());

  const backTo = spatialCheck(state).outcome === 'pass' ? 2 : 1;
  box.append(actionsRow(button('Back', () => go(backTo))));
}

// Popup

export function closeReport() {
  if (popup) popup.remove();
  if (marker) marker.remove();
  popup = null;
  marker = null;
}

// title: heading text; lngLat: where to pin; zoning: base-district feature (null = no district found)
export function showReport(map, { title, lngLat, zoning, overlays, historicHits, message }) {
  closeReport();

  const root = el('div', null, { className: 'report' });

  if (!zoning) {
    root.append(el('p', message || 'No zoning district found at that location.'));
  } else {
    const suggestedHistoric = Boolean(historicHits?.length);
    const state = {
      base: firstField(zoning.properties, BASE_FIELDS),
      overlays,
      historicHits,
      suggestedHistoric, // what the register data says
      historic: suggestedHistoric, // what the user has chosen (starts at the register answer)
      picked: {}, // statement id -> true when the user selects it
      stage: 1,
    };

    const progress = el('div');
    const body = el('div');

    let go = null;
    const rerender = () => {
      progress.replaceChildren(stepper(state));
      body.replaceChildren();
      if (state.stage === 1) renderSpatial(body, state, rerender, go);
      else if (state.stage === 2) renderAnswers(body, state, rerender, go);
      else renderResult(body, state, rerender, go);
    };
    go = (stage) => {
      state.stage = stage;
      rerender();
      root.scrollTop = 0;
    };

    root.append(el('h3', title, { className: 'report-title' }), progress, body);
    rerender();
  }

  popup = new mapboxgl.Popup({
    closeOnClick: false,
    maxWidth: 'none',
    anchor: hasSideRoom(map) ? 'left' : undefined, // 'left' = box opens to the right of the pin
  }).setDOMContent(root);

  if (zoning) {
    // pin on the property, report box opens beside it
    marker = new mapboxgl.Marker({ color: SELECTED_COLOR }).setLngLat(lngLat).setPopup(popup).addTo(map);
    marker.togglePopup();
  } else {
    popup.setLngLat(lngLat).addTo(map);
  }
}
