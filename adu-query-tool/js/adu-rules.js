// The L&I ADU checklist as data and logic (no DOM, no network)

import {
  BLOCK_OVERLAYS_ALWAYS,
  BLOCK_OVERLAYS_OTHER,
  ALLOWED_BASE,
  OVERLAY_NAMES,
  BASE_NAMES,
} from './config.js';

// Helpers

export const firstField = (props, names) => {
  for (const n of names) if (props?.[n]) return String(props[n]);
  return null;
};

export const normalizeOverlay = (s) => s.trim().replace(/^\//, '').toUpperCase();

// 'NE' -> 'Northeast Overlay District (/NE)'; codes without a known name fall back to '/CTR overlay district'
export const overlayName = (code) =>
  OVERLAY_NAMES[code] ? `${OVERLAY_NAMES[code]} Overlay District (/${code})` : `/${code} overlay district`;

// 'RSA-5' -> 'Residential Single-Family Attached (RSA-5)'
export const baseName = (code) => (BASE_NAMES[code] ? `${BASE_NAMES[code]} (${code})` : code ?? 'unknown');

const joinOr = (items) => items.join(' or ');

// Step 1: spatial check (automatic, follows the top of the L&I flowchart)

// Runs the four map-based checks in flowchart order and stops at the first failure.
// Each check has a status: 'pass' | 'fail' | 'none' | 'skip' | 'unknown'.
export function spatialCheck(state) {
  const { base, overlays, historic, historicHits } = state;
  const hit = (list) => overlays?.filter((o) => list.includes(o)) ?? [];
  const names = (list) => hit(list).map(overlayName).join(', ');

  const checks = [
    {
      id: 'fne',
      label: `Not in the ${joinOr(BLOCK_OVERLAYS_ALWAYS.map(overlayName))}`,
    },
    { id: 'historic', label: 'The structure is historic (14-604(11)(d)(.1))' },
    {
      id: 'other-overlay',
      label: `Not in the ${joinOr(BLOCK_OVERLAYS_OTHER.map(overlayName))}`,
    },
    {
      id: 'base',
      label: `Base zoning district is ${joinOr(ALLOWED_BASE.map(baseName))}`,
    },
  ].map((c) => ({ ...c, status: 'skip', detail: 'not reached' }));
  const [fne, hist, other, baseCheck] = checks;

  if (overlays === null) {
    fne.status = 'unknown';
    fne.detail = 'Overlay districts could not be loaded';
    return {
      checks,
      outcome: 'unknown',
      reason: 'Overlay districts could not be loaded, so this cannot be checked automatically.',
    };
  }

  // 1. /FNE or /NE: no exception, not even for historic structures
  if (hit(BLOCK_OVERLAYS_ALWAYS).length) {
    fne.status = 'fail';
    fne.detail = `The property is in the ${names(BLOCK_OVERLAYS_ALWAYS)}`;
    return {
      checks,
      outcome: 'blocked',
      canBeHistoric: false,
      reason: `The property is in the ${names(BLOCK_OVERLAYS_ALWAYS)}. ADUs are not allowed there, even for historic structures.`,
    };
  }
  fne.status = 'pass';
  fne.detail = '';

  // 2. historic structure skips the remaining spatial checks
  if (historicHits === null) hist.detail = 'Register lookup unavailable';
  else if (historicHits.length) hist.detail = `Register: ${historicHits.join('; ')}`;
  else hist.detail = 'No register match found';

  if (historic) {
    hist.status = 'pass';
    other.detail = 'skipped (historic structure)';
    baseCheck.detail = 'skipped (historic structure)';
    return {
      checks,
      outcome: 'pass',
      reason: 'The structure is historic, so the remaining overlay and zoning checks are skipped.',
    };
  }
  hist.status = 'none';

  // 3. /FDO /VDO /NDO /EDO
  if (hit(BLOCK_OVERLAYS_OTHER).length) {
    other.status = 'fail';
    other.detail = `The property is in the ${names(BLOCK_OVERLAYS_OTHER)}`;
    return {
      checks,
      outcome: 'blocked',
      canBeHistoric: true,
      reason: `The property is in the ${names(BLOCK_OVERLAYS_OTHER)}. ADUs are not allowed there unless the structure is historic.`,
    };
  }
  other.status = 'pass';
  other.detail = '';

  // 4. base district
  if (!ALLOWED_BASE.includes(base)) {
    baseCheck.status = 'fail';
    baseCheck.detail = `The base zoning district is ${baseName(base)}`;
    return {
      checks,
      outcome: 'blocked',
      canBeHistoric: true,
      reason: `The base zoning district is ${baseName(base)}. An ADU needs ${joinOr(ALLOWED_BASE.map(baseName))}.`,
    };
  }
  baseCheck.status = 'pass';
  baseCheck.detail = baseName(base);

  return {
    checks,
    outcome: 'pass',
    reason: 'The overlay districts and base zoning district allow an ADU. Next, tell us about the property.',
  };
}

// Step 2: user input (statements the user selects)

export const PROPERTY_ITEMS = [
  {
    id: 'structure',
    text: 'The principal structure is semi-detached or detached',
    blocker: 'Principal structure must be detached or semi-detached',
  },
  {
    id: 'lot',
    text: 'The lot is at least 1,600 sq ft AND no more than one dwelling unit is otherwise permitted',
    hint: 'Check your deed or a survey for lot area, and the use table in 14-602 for permitted units.',
    blocker: 'Lot must be at least 1,600 sq ft and allow no more than one dwelling unit',
  },
];

export const REQUIREMENT_ITEMS = [
  { id: 'owner-lives', group: 'Owner occupied', text: 'The owner lives in the principal unit or the ADU' },
  {
    id: 'owner-deed',
    group: 'Owner occupied',
    text: 'Owner will record an affidavit and deed restriction before final occupancy',
  },
  { id: 'one-adu', group: 'Maximum of one ADU', text: 'No more than one ADU on the lot' },
  {
    id: 'floor-area',
    group: 'Floor area',
    text: 'The ADU is 800 sq ft or less',
    historicText: 'The ADU may exceed 800 sq ft (historic structure)',
  },
  {
    id: 'entrances',
    group: 'Number of entrances',
    text: 'Only one entrance on the street-facing front façade, unless the building already had an additional one before the ADU',
  },
  {
    id: 'location',
    group: 'Location',
    text: 'The ADU is inside the principal building or an existing detached accessory building (e.g. a detached garage)',
  },
];

// the 800 sq ft limit does not apply to historic structures
export const itemText = (item, state) => (item.historicText && state.historic ? item.historicText : item.text);

// Step 3: result

export function evaluate(state) {
  const spatial = spatialCheck(state);
  const hint = 'Unless the ADU is within a historic structure. You can change this in step 1.';

  if (spatial.outcome === 'unknown') {
    return { status: 'unknown', headline: 'Check incomplete', summary: spatial.reason };
  }
  if (spatial.outcome === 'blocked') {
    return {
      status: 'no',
      headline: 'ADU not permitted',
      summary: 'You cannot build an ADU on this property.',
      reasons: [spatial.reason],
      hint: spatial.canBeHistoric ? hint : '',
    };
  }

  // structure type and lot size are skipped for historic structures
  const reasons = state.historic
    ? []
    : PROPERTY_ITEMS.filter((i) => !state.picked[i.id]).map((i) => `${i.blocker} (not selected)`);
  if (reasons.length) {
    return {
      status: 'no',
      headline: 'ADU not permitted',
      summary: 'You cannot build an ADU on this property as answered.',
      reasons,
      hint,
    };
  }

  const unmet = REQUIREMENT_ITEMS.filter((i) => !state.picked[i.id]).map((i) => itemText(i, state));
  if (unmet.length) {
    return {
      status: 'pending',
      headline: 'ADU permitted, pending additional requirements',
      summary: 'You can build an ADU once these requirements are met.',
      unmet,
    };
  }

  return {
    status: 'yes',
    headline: 'ADU permitted',
    summary: 'You can build an ADU on this property.',
    note: 'All checks passed and all additional code requirements are confirmed. L&I verifies these during review.',
  };
}
