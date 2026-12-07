import {escapeHTML, htmlToElement} from './template-tools.js';

export function formatValue(value, digits = 1) {
  return Number.isFinite(value) ? value.toLocaleString('en-US', {
    maximumFractionDigits: digits,
  }) : 'Unavailable';
}

export function profileRows(properties, poverty, svi) {
  const missingRate = !Number.isFinite(properties.early_rate) || !Number.isFinite(properties.late_rate);
  return [
    ['Burden transition', properties.transition],
    ['2020–2022 injury count', formatValue(properties.early_count, 0)],
    ['2020–2022 annualized rate', formatValue(properties.early_rate)],
    ['2023–2025 injury count', formatValue(properties.late_count, 0)],
    ['2023–2025 annualized rate', formatValue(properties.late_rate)],
    ['Change in count (later minus earlier)', formatValue(properties.absolute_count_change, 0)],
    ['Change in rate (later minus earlier)', formatValue(properties.absolute_rate_change_10k)],
    ['Fixed ACS population', formatValue(properties.total_pop, 0)],
    ['Below poverty threshold (ACS 2020–2024)',
      poverty?.value == null ? 'Unavailable' :
        `${formatValue(poverty.value)}% ± ${formatValue(poverty.moe)} percentage points (90% MOE).${poverty.high_uncertainty ?
          ' The margin of error is at least as large as the estimate.' : ''}`],
    ['Overall SVI (2022 national rank, 0–1)', formatValue(svi?.value, 3)],
    ['Rate notes', [
      properties.rate_exclusion_reason || (missingRate ? 'A rate could not be calculated for at least one period' : ''),
      properties.low_population_flag ? 'Small residential population' : '',
      properties.low_count_flag ? 'Low injury count' : '',
    ].filter(Boolean).map((note) => `${note}.`).join(' ')],
  ];
}

export function renderProfile(properties, data) {
  document.querySelector('#profile-title').textContent =
    `Tract ${properties.tract_name} (${properties.tract_geoid})`;
  const [[, transition], [, earlyCount], [, earlyRate], [, lateCount], [, lateRate],
    countChange, rateChange, population, poverty, svi, [, rateNotes]] = profileRows(properties,
    data.records.get(`${properties.tract_geoid}:poverty`),
    data.records.get(`${properties.tract_geoid}:svi_overall`));
  document.querySelector('#profile-transition').textContent = transition;
  document.querySelector('#profile-periods').replaceChildren(
    htmlToElement(`<tr><th scope="row">Injury count</th><td>${escapeHTML(earlyCount)}</td><td>${escapeHTML(lateCount)}</td></tr>`),
    htmlToElement(`<tr><th scope="row">Annualized rate</th><td>${escapeHTML(earlyRate)}</td><td>${escapeHTML(lateRate)}</td></tr>`));
  const rateQuality = document.querySelector('#profile-rate-quality');
  rateQuality.textContent = rateNotes;
  rateQuality.hidden = !rateNotes;
  for (const [selector, rows] of [['#profile-context', [poverty, svi]],
    ['#profile-details', [countChange, rateChange, population]]]) {
    const list = document.querySelector(selector);
    list.replaceChildren(...rows.map(([label, value]) => htmlToElement(
      `<div><dt>${escapeHTML(label)}</dt><dd>${escapeHTML(value)}</dd></div>`)));
  }
  document.querySelector('#map-help').hidden = true;
  document.querySelector('#profile-selection').hidden = false;
}

export function clearProfile() {
  document.querySelector('#profile-title').textContent = 'Tract profile';
  document.querySelector('#profile-selection').hidden = true;
  document.querySelector('#map-help').hidden = false;
  document.querySelector('#profile-rate-definition').removeAttribute('open');
  document.querySelector('#profile-rate-quality').hidden = true;
  for (const selector of ['#profile-transition', '#profile-periods', '#profile-rate-quality', '#profile-context', '#profile-details']) {
    document.querySelector(selector).replaceChildren();
  }
}
