// Network requests: geocoding, ArcGIS zoning queries, CARTO historic lookups

import {
  MAPBOX_TOKEN,
  CITY_CENTER,
  CITY_BBOX,
  ZONING_URL,
  OVERLAY_URL,
  CARTO_SQL,
  HISTORIC_TABLES,
  OVERLAY_FIELDS,
} from './config.js';
import { firstField, normalizeOverlay } from './adu-rules.js';

// Geocoding

export async function geocode(query) {
  const url = new URL('https://api.mapbox.com/search/geocode/v6/forward');
  url.search = new URLSearchParams({
    q: query,
    proximity: CITY_CENTER.join(','),
    bbox: CITY_BBOX,
    types: 'address',
    limit: 1,
    access_token: MAPBOX_TOKEN,
  });
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Geocoding failed: ${res.status}`);
  const data = await res.json();
  return data.features[0] || null;
}

// nearest address to a clicked point; null if none (the report still works without it)
export async function reverseGeocode(lng, lat) {
  const url = new URL('https://api.mapbox.com/search/geocode/v6/reverse');
  url.search = new URLSearchParams({
    longitude: lng,
    latitude: lat,
    types: 'address',
    limit: 1,
    access_token: MAPBOX_TOKEN,
  });
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    return data.features[0] || null;
  } catch (err) {
    console.error('Reverse geocoding failed', err);
    return null;
  }
}

// ArcGIS FeatureServer (base districts + overlays)

async function queryService(baseUrl, extraParams) {
  const params = new URLSearchParams({
    f: 'geojson',
    where: '1=1',
    inSR: 4326,
    outSR: 4326,
    spatialRel: 'esriSpatialRelIntersects',
    outFields: '*',
    ...extraParams,
  });
  const res = await fetch(`${baseUrl}?${params}`);
  if (!res.ok) throw new Error(`Query failed: ${res.status}`);
  const data = await res.json();
  if (data.type !== 'FeatureCollection') {
    throw new Error(`Service did not return GeoJSON: ${JSON.stringify(data).slice(0, 200)}`);
  }
  return data;
}

const pointParams = (lng, lat) => ({
  geometry: `${lng},${lat}`,
  geometryType: 'esriGeometryPoint',
});

// districts inside a map view (the colored overlay)
export function zoningInBounds(bounds) {
  return queryService(ZONING_URL, {
    geometry: [bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth()].join(','),
    geometryType: 'esriGeometryEnvelope',
    resultRecordCount: 2000,
  });
}

// 1. base district containing the point
export async function zoningAtPoint(lng, lat) {
  const data = await queryService(ZONING_URL, { ...pointParams(lng, lat), resultRecordCount: 1 });
  return data.features[0] || null;
}

// 2. overlay codes at the point, e.g. ['NE']; null if the lookup failed
export async function overlaysAtPoint(lng, lat) {
  try {
    const data = await queryService(OVERLAY_URL, pointParams(lng, lat));
    const codes = data.features
      .map((f) => firstField(f.properties, OVERLAY_FIELDS))
      .filter((s) => s && s.startsWith('/')) // skips '[N/A]' supplemental controls
      .map(normalizeOverlay);
    return [...new Set(codes)]; // /CTR etc. come back as many sub-areas
  } catch (err) {
    console.error('Overlay lookup failed', err);
    return null;
  }
}

// 3. historic register hits near the point (CARTO SQL); [] if none, null if a lookup failed
export async function historicAtPoint(lng, lat) {
  try {
    const results = await Promise.all(
      HISTORIC_TABLES.map(async (t) => {
        const sql = `SELECT ${t.columns} FROM ${t.table}
          WHERE ST_DWithin(the_geom::geography,
                           ST_SetSRID(ST_MakePoint(${Number(lng)}, ${Number(lat)}), 4326)::geography,
                           ${t.distanceM ?? 0})
          LIMIT 5`;
        const res = await fetch(`${CARTO_SQL}?q=${encodeURIComponent(sql)}`);
        if (!res.ok) throw new Error(`CARTO query failed (${t.table}): ${res.status}`);
        const data = await res.json();
        return data.rows.map(t.describe);
      }),
    );
    return [...new Set(results.flat())];
  } catch (err) {
    console.error('Historic lookup failed', err);
    return null;
  }
}
