import {formatValue} from './profile.js';
import {escapeHTML, htmlToElement} from './template-tools.js';
import {measureDescription} from './comparison-copy.js';
import {transitionColors} from './map.js';

/**
 * Position an exported ACS margin of error on the percentage display scale.
 * @param {Object} row R-exported estimate and margin of error.
 * @return {?Object} Display bounds; original bounds remain available in text.
 */
export function intervalPosition(row) {
  if (!Number.isFinite(row.value) || !Number.isFinite(row.moe) || row.moe < 0) return null;
  const lower = row.value - row.moe;
  const upper = row.value + row.moe;
  const left = Math.max(0, Math.min(100, lower));
  const right = Math.max(0, Math.min(100, upper));
  return {lower, upper, left, width: right - left, clipped: lower < 0 || upper > 100};
}

/**
 * Reuse the map palette while keeping category text as the accessible label.
 * @param {string} group Canonical transition category.
 * @return {string} Decorative map-color icon.
 */
function categoryIcon(group) {
  return `<span class="swatch" aria-hidden="true" style="background:${transitionColors[group]}"></span>`;
}

/**
 * Format display precision while keeping very small positive values distinct.
 * @param {number} value Exported number.
 * @param {Object} definition Indicator metadata.
 * @return {string} Formatted value without its unit.
 */
export function measureNumber(value, definition) {
  const isSVI = definition.domain === 'SVI';
  if (value > 0 && value < (isSVI ? 0.001 : 0.1)) {
    return value.toLocaleString('en-US', {maximumSignificantDigits: 2});
  }
  return formatValue(value, isSVI ? 3 : 1);
}

/**
 * Choose an existing R estimate for the visual; never combine observations.
 * @param {Object} row Weighted summary.
 * @param {Object} tract Typical-tract summary.
 * @param {Array} observations R-exported small-group observations.
 * @param {string} mode Selected comparison approach.
 * @return {?number} Value to draw, or null when there is no single estimate.
 */
export function overviewValue(row, tract, observations, mode) {
  if (mode === 'population') return row.value;
  if (Number.isFinite(tract?.median)) return tract.median;
  return observations.length === 1 ? observations[0].value : null;
}

/**
 * Format an R-derived comparison; never estimate group values in the browser.
 * @param {Object} row Population/denominator-weighted comparison.
 * @param {Object} tract Unweighted tract summary.
 * @param {Array} observations Individual R-exported small-group observations.
 * @param {string} mode Population or typical-tract display mode.
 * @param {Object} definition Indicator definition and unit.
 * @return {Object} Estimate and concise data-availability note.
 */
export function comparisonCell(row, tract, observations, mode, definition) {
  const isSVI = definition.domain === 'SVI';
  const format = (value) => measureNumber(value, definition);
  const suffix = isSVI ? '' : '%';
  let estimate = 'Unavailable';
  if (mode === 'population' && row.value !== null) {
    estimate = `${format(row.value)}${suffix}`;
    if (!isSVI) estimate += row.moe === null ? ' (MOE unavailable)' : ` ± ${format(row.moe)} pp`;
  } else if (mode === 'tract') {
    if (tract?.median !== null && tract?.median !== undefined) {
      estimate = `${format(tract.median)}${suffix} [${format(tract.q25)}–${format(tract.q75)}]`;
    } else if (observations.length) {
      estimate = observations.map((r) => `${format(r.value)}${suffix}`).join(', ') + (observations.length === 1 ? ' (individual tract)' : ' (individual tracts)');
    }
  }
  const n = mode === 'population' ? row.n_valid : (tract?.n_valid || 0);
  const total = mode === 'population' ? row.n_total : (tract?.n_total || 0);
  const notes = [`n = ${n}/${total}`];
  if (mode === 'population') {
    if (row.high_uncertainty) notes.push('MOE ≥ estimate');
    if (row.n_population_unavailable) notes.push('missing population weights');
  }
  return {estimate, note: notes.join('; ')};
}

/**
 * Present fixed R summaries for all four categories, highlighting the filter.
 * @param {Object} data Validated export set.
 * @return {Function} Update the active category without recomputing summaries.
 */
export function initializeCategorySummary(data) {
  const modeSelect = document.querySelector('#comparison-mode');
  const measureSelect = document.querySelector('#comparison-measure');
  const axis = document.querySelector('.comparison-axis');
  let activeCategory = 'all';
  const updateHighlight = (category) => {
    activeCategory = category;
    for (const cell of document.querySelectorAll('#category-comparison [data-category]')) {
      cell.classList.toggle('active-category', cell.dataset.category === category);
    }
    const highlight = data.metadata.transition_groups.includes(category) ? ` ${category} highlighted by the map filter.` : '';
    const definition = data.definitions.get(measureSelect.value);
    const approach = modeSelect.value === 'tract' ? 'Typical Census tract' :
      (definition.domain === 'SVI' ? 'Population-weighted tract ranks' : 'Pooled population and household estimates');
    const message = `${approach}. Comparing all four groups using all tracts with data.${highlight}`;
    const status = document.querySelector('#comparison-status');
    if (status.textContent !== message) status.textContent = message;
  };
  for (const domain of [...new Set(data.metadata.indicators.map((d) => d.domain))]) {
    const optionGroup = htmlToElement(`<optgroup label="${escapeHTML(domain === 'SVI' ? 'Social Vulnerability Index (SVI)' : domain)}"></optgroup>`);
    for (const definition of data.metadata.indicators.filter((d) => d.domain === domain)) {
      const option = htmlToElement(`<option value="${escapeHTML(definition.id)}"${definition.id === 'poverty' ? ' selected' : ''}>${escapeHTML(measureDescription(definition).label)}</option>`);
      optionGroup.append(option);
    }
    measureSelect.append(optionGroup);
  }
  const renderOverview = () => {
    const definition = data.definitions.get(measureSelect.value);
    const isSVI = definition.domain === 'SVI';
    const copy = measureDescription(definition);
    document.querySelector('#measure-title').textContent = copy.label;
    document.querySelector('#measure-description').textContent = `${copy.description} ${isSVI ? 'SVI 2022, based on 2018–2022 Census estimates.' : 'American Community Survey, 2020–2024.'}`;
    document.querySelector('#comparison-reading-guide').textContent = isSVI ?
      `${modeSelect.value === 'population' ? 'Population-weighted mean tract ranks' : 'Typical-tract ranks'}, 0–1. Higher means higher relative social vulnerability, not a percentage of vulnerable residents or a firearm-violence score. Margins of error are not available for SVI here.` :
      (modeSelect.value === 'population' ? 'Shading shows the approximate 90% margin-of-error range. “pp” means percentage points.' : 'Typical-tract percentages give each tract equal weight.');
    const list = document.createDocumentFragment();
    const details = document.createDocumentFragment();
    let hasBars = false;
    for (const group of data.metadata.transition_groups) {
      const weighted = data.populationGroups.get(`${group}:${definition.id}`);
      const profile = data.categoryProfiles.get(group);
      const tract = data.comparisons.groups.find((r) => r.transition === group && r.indicator === definition.id);
      const observations = data.comparisons.observations.filter((r) => r.transition === group && r.indicator === definition.id);
      const value = overviewValue(weighted, tract, observations, modeSelect.value);
      const cell = comparisonCell(weighted, tract, observations, modeSelect.value, definition);
      const n = modeSelect.value === 'population' ? weighted.n_valid : (tract?.n_valid || 0);
      const estimate = Number.isFinite(value) ? `${measureNumber(value, definition)}${isSVI ? ' / 1' : '%'}` : cell.estimate;
      const interval = modeSelect.value === 'population' && !isSVI ? intervalPosition(weighted) : null;
      const uncertainty = modeSelect.value === 'population' && !isSVI && weighted.value !== null ?
        (interval === null ? 'Margin of error unavailable.' : `Approximate margin of error: ±${measureNumber(weighted.moe, definition)} percentage points (90%). Range: ${measureNumber(interval.lower, definition)}%–${measureNumber(interval.upper, definition)}%.${interval.clipped ? ' Band clipped at the 0–100% display limits.' : ''}`) :
        (modeSelect.value === 'tract' && Number.isFinite(tract?.median) ? `Middle half of tract values: ${measureNumber(tract.q25, definition)}–${measureNumber(tract.q75, definition)}${isSVI ? '' : '%'}. This shows variation, not a confidence interval.` : '');
      const margin = interval ? `±${measureNumber(weighted.moe, definition)} pp` : (uncertainty && modeSelect.value === 'population' ? 'Margin of error unavailable' : '');
      const item = htmlToElement(`<li class="comparison-item" data-category="${escapeHTML(group)}">
        <div><strong>${categoryIcon(group)}${escapeHTML(group)}</strong>
          <span class="comparison-note">${n === profile.n_tracts ? n : `${n} of ${profile.n_tracts}`} ${profile.n_tracts === 1 ? 'tract' : 'tracts'}${n < profile.n_tracts ? ' with data' : ''}</span>
        </div>
        <div class="comparison-track" aria-hidden="true"><span class="comparison-bar"></span>${interval ? '<span class="comparison-interval"></span>' : ''}</div>
        <div class="comparison-stat"><strong class="comparison-estimate">${escapeHTML(estimate)}</strong>
          ${margin ? `<span class="comparison-note">${escapeHTML(margin)}</span>` : ''}
        </div>
        ${modeSelect.value === 'population' && weighted.high_uncertainty ? '<p class="comparison-caution">The margin of error is at least as large as the estimate.</p>' : ''}
        ${n > 0 && n < 5 ? `<p class="comparison-caution">${n === 1 ? '<em>One tract only, interpret with care</em>' : 'Fewer than five measured tracts. Interpret with care.'}</p>` : ''}
      </li>`);
      const track = item.querySelector('.comparison-track');
      track.hidden = !Number.isFinite(value);
      if (!track.hidden) {
        hasBars = true;
        item.querySelector('.comparison-bar').style.width = `${isSVI ? value * 100 : value}%`;
      }
      if (interval) {
        const band = item.querySelector('.comparison-interval');
        band.style.left = `${interval.left}%`;
        band.style.width = `${interval.width}%`;
      }
      list.append(item);
      const population = formatValue(profile.total_population, 0);
      details.append(htmlToElement(`<li><strong>${escapeHTML(group)}</strong> · ${escapeHTML(population)} estimated residents · ${escapeHTML(cell.note)}${uncertainty ? `<p>${escapeHTML(uncertainty)}</p>` : ''}</li>`));
    }
    document.querySelector('#comparison-overview').replaceChildren(list);
    document.querySelector('#comparison-measure-details').replaceChildren(details);
    axis.firstElementChild.textContent = isSVI ? '0' : '0%';
    axis.lastElementChild.textContent = isSVI ? '1' : '100%';
    axis.hidden = !hasBars;
    updateHighlight(activeCategory);
  };
  const render = () => {
    const head = document.querySelector('#comparison-head');
    const header = htmlToElement('<tr><th scope="col">Measure</th></tr>');
    for (const group of data.metadata.transition_groups) {
      const profile = data.categoryProfiles.get(group);
      header.append(htmlToElement(`<th scope="col" data-category="${escapeHTML(group)}">
        ${categoryIcon(group)}${escapeHTML(group)}<span class="comparison-note">${profile.n_tracts} tracts; estimated population ${escapeHTML(formatValue(profile.total_population, 0))}</span>
      </th>`));
    }
    head.replaceChildren(header);
    const body = document.createDocumentFragment();
    for (const definition of data.metadata.indicators) {
      const isSVI = definition.domain === 'SVI';
      const row = htmlToElement(`<tr><th scope="row">${escapeHTML(definition.label)}
        <span class="comparison-note">${escapeHTML(isSVI ? 'National tract ranks (0–1)' : definition.universe)}</span>
      </th></tr>`);
      for (const group of data.metadata.transition_groups) {
        const weighted = data.populationGroups.get(`${group}:${definition.id}`);
        const tract = data.comparisons.groups.find((r) => r.transition === group && r.indicator === definition.id);
        const observations = data.comparisons.observations.filter((r) => r.transition === group && r.indicator === definition.id);
        const cell = comparisonCell(weighted, tract, observations, modeSelect.value, definition);
        row.append(htmlToElement(`<td data-category="${escapeHTML(group)}">
          ${escapeHTML(cell.estimate)}<span class="comparison-note">${escapeHTML(cell.note)}</span>
        </td>`));
      }
      body.append(row);
    }
    document.querySelector('#comparison-rows').replaceChildren(body);
    document.querySelector('#comparison-method').textContent = modeSelect.value === 'population' ?
      'ACS pooled percentages use each measure’s population or household denominator. SVI uses population-weighted mean tract ranks, not official group percentiles.' :
      'Each tract has equal weight. The median is the middle value; the middle 50% shows variation, not confidence intervals. Small groups show individual observations.';
    renderOverview();
  };
  modeSelect.disabled = false;
  measureSelect.disabled = false;
  modeSelect.addEventListener('change', render);
  measureSelect.addEventListener('change', renderOverview);
  render();
  return updateHighlight;
}
