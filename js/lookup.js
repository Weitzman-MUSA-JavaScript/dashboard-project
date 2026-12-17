// Keep geocoding and geometry logic separate from the UI so they can be tested.
export const addressService = 'https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/AIS_Address_Points/FeatureServer/0/query';

const directions = { NORTH: 'N', SOUTH: 'S', EAST: 'E', WEST: 'W' };
const suffixes = {
  STREET: 'ST', AVENUE: 'AVE', ROAD: 'RD', BOULEVARD: 'BLVD',
  DRIVE: 'DR', LANE: 'LN', COURT: 'CT', PLACE: 'PL', TERRACE: 'TER',
  PARKWAY: 'PKWY', CIRCLE: 'CIR', HIGHWAY: 'HWY', WAY: 'WAY',
};

export function searchPrefix(value) {
  const cleaned = value.split(',')[0].toUpperCase().replace(/[.]/g, '').trim().replace(/\s+/g, ' ');
  // Only send a street address, never an arbitrary SQL expression.
  if (!/^[0-9]+[A-Z]?(?:-[0-9]+)? [A-Z0-9][A-Z0-9 '-]*$/.test(cleaned)) return null;
  const parts = cleaned.split(' ');
  if (parts.slice(1).join('').length < 2) return null;
  if (parts.length > 2 && directions[parts[1]]) parts[1] = directions[parts[1]];
  const last = parts.length - 1;
  if (last > 1 && suffixes[parts[last]]) parts[last] = suffixes[parts[last]];
  return parts.join(' ');
}

export async function lookupAddresses(prefix, signal) {
  const params = new URLSearchParams({
    where: `address = ${Number.parseInt(prefix, 10)} AND street_address LIKE '${prefix.replaceAll("'", "''")}%'`,
    outFields: 'address_full,street_predir,street_name,street_suffix,street_postdir,zip_code',
    returnGeometry: 'true',
    outSR: '4326',
    resultRecordCount: '60',
    f: 'json',
  });
  const url = `${addressService}?${params}`;
  let response = await fetch(url, { signal });
  // The public service can return a temporary upstream error; retry once.
  if (response.status >= 500 && !signal.aborted) {
    await new Promise((resolve) => setTimeout(resolve, 700));
    response = await fetch(url, { signal });
  }
  if (!response.ok) throw new Error('Address service unavailable');
  const data = await response.json();
  if (data.error || !Array.isArray(data.features)) throw new Error('Address service returned an error');

  // Addresses with multiple units often share a point. Offer one suggestion per building.
  const matches = new Map();
  for (const feature of data.features) {
    const a = feature.attributes;
    const address = [a.address_full, a.street_predir, a.street_name, a.street_suffix, a.street_postdir].filter(Boolean).join(' ');
    const label = [address, a.zip_code].filter(Boolean).join(', ');
    const { x, y } = feature.geometry || {};
    if (address && Number.isFinite(x) && Number.isFinite(y) && !matches.has(label)) {
      matches.set(label, { label, lat: y, lng: x });
    }
  }
  return [...matches.values()].slice(0, 8);
}

// Ray casting on GeoJSON longitude/latitude coordinates. Treat polygon edges as inside;
// callers reject ambiguous multiple matches rather than silently choosing a division.
export function ringContains(point, ring) {
  const [x, y] = point;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[j];
    const [bx, by] = ring[i];
    const dx = bx - ax;
    const dy = by - ay;
    const length = Math.hypot(dx, dy);
    if (length > 0 && Math.abs((x - ax) * dy - (y - ay) * dx) / length < 1e-10 &&
      x >= Math.min(ax, bx) - 1e-10 && x <= Math.max(ax, bx) + 1e-10 &&
      y >= Math.min(ay, by) - 1e-10 && y <= Math.max(ay, by) + 1e-10) return true;
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

export function geometryContains(point, geometry) {
  const polygons = geometry.type === 'MultiPolygon' ? geometry.coordinates : [geometry.coordinates];
  return polygons.some(([outer, ...holes]) => ringContains(point, outer) && !holes.some((hole) => ringContains(point, hole)));
}
