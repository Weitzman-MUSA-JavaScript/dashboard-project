/**
 * Helper to normalize strings
 */
const normalizeText = (str) =>
  (str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

/**
 * Filter wine features
 */
function filterByList(features, property, values) {
  const selected = values.map(normalizeText).filter(Boolean);
  if (!selected.length) return features;

  return features.filter(({ properties }) => {
    const items = (properties?.[property] ?? '').split(',').map(normalizeText);
    return selected.some((value) => items.some((item) => item.includes(value)));
  });
}

const filtertype = (types = [], features = []) =>
  filterByList(features, 'type', types);

const filterfood = (foods = [], features = []) =>
  filterByList(features, 'foodpair', foods);

const filterflavor = (flavor = '', features = []) =>
  filterByList(features, 'flavor', [flavor]);

function filterWineData(features = [], types = [], foods = [], flavor = '', search = '') {
  let result = filtertype(types, features);
  result = filterfood(foods, result);
  result = filterflavor(flavor, result);

  const query = normalizeText(search);
  if (!query) return result;

  return result.filter(({ properties }) =>
    normalizeText(properties?.name).includes(query) ||
    normalizeText(properties?.region).includes(query));
}

export {
  filtertype,
  filterfood,
  filterflavor,
  filterWineData,
};
