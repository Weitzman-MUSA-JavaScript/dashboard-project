// Settings, data sources, and ADU rules shared by every module

export const MAPBOX_TOKEN =
  'pk.eyJ1IjoiY2hsb2VhbGltdXJvbmciLCJhIjoiY210dWR0cjcyMDBiNjM0cHFvN2p4b2RpMiJ9.EHtMZkiC7TklHIn836JPoQ';
export const MAP_STYLE = 'mapbox://styles/chloealimurong/cmuyof1fv00l301rwe8m15eoy';
export const CITY_CENTER = [-75.165222, 39.952583];
export const CITY_BBOX = '-75.28,39.86,-74.95,40.14';

// address used by the "Try an example" button
export const EXAMPLE_ADDRESS = '1500 S 10th St, Philadelphia, PA';

// Data sources

export const ZONING_URL =
  'https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/Zoning_BaseDistricts/FeatureServer/0/query';
export const OVERLAY_URL =
  'https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/Zoning_Overlays/FeatureServer/0/query';
export const CARTO_SQL = 'https://phl.carto.com/api/v2/sql';

export const CHECKLIST_URL =
  'https://www.phila.gov/media/20220308130807/PZ_004_INF_Accessory-Dwelling-Unit-Checklist-rev-3.8.2022.pdf';

// shown in the search card and in the report footer
export const SOURCES = [
  {
    label: 'L&I Accessory Dwelling Unit Checklist (PZ_004_INF, rev. 3.2022)',
    url: CHECKLIST_URL,
  },
  {
    label: 'Zoning base districts, City of Philadelphia (OpenDataPhilly)',
    url: 'https://opendataphilly.org/datasets/zoning-base-districts/',
  },
  {
    label: 'Zoning overlays, City of Philadelphia (OpenDataPhilly)',
    url: 'https://opendataphilly.org/datasets/zoning-overlays/',
  },
  {
    label: 'Philadelphia Registered Historic Districts (OpenDataPhilly)',
    url: 'https://opendataphilly.org/datasets/philadelphia-registered-historic-districts/',
  },
  {
    label: 'Philadelphia Registered Historic Sites (OpenDataPhilly)',
    url: 'https://opendataphilly.org/datasets/philadelphia-registered-historic-properties/',
  },
];

// distanceM: 0 = point-in-polygon (district tables); >0 = search radius in meters (point tables)
// columns: what to SELECT; describe: turns a row into the text shown in the popup
export const HISTORIC_TABLES = [
  {
    table: 'historicdistricts_local',
    columns: 'name',
    distanceM: 0,
    describe: (r) => `Historic district${r.name ? `: ${r.name}` : ''}`,
  },
  {
    table: 'historic_sites_philreg',
    columns: 'loc, district',
    distanceM: 10,
    describe: (r) =>
      `Historic site${r.loc ? `: ${r.loc}` : ''}${r.district ? ` (${r.district} district)` : ''}`,
  },
];

export const MIN_ZONING_ZOOM = 15; // do not request zoning when zoomed out further than this

// field names confirmed against the live services
export const BASE_FIELDS = ['long_code', 'code']; // e.g. 'RSA-5', falling back to 'RSA5'
export const OVERLAY_FIELDS = ['overlay_symbol']; // e.g. '/NE'; supplemental controls are '[N/A]'

// ADU rules from the L&I checklist flowchart
export const BLOCK_OVERLAYS_ALWAYS = ['FNE', 'NE']; // not permitted, even for historic structures
export const BLOCK_OVERLAYS_OTHER = ['FDO', 'VDO', 'NDO', 'EDO']; // not permitted unless historic
export const ALLOWED_BASE = ['RSA-5', 'CMX-1'];

// plain-language names (from the L&I checklist and the Philadelphia zoning code)
export const OVERLAY_NAMES = {
  FNE: 'Far Northeast',
  NE: 'Northeast',
  FDO: 'Fourth District',
  VDO: 'Fifth District',
  NDO: 'Ninth District',
  EDO: 'Eighth District',
  // not an ADU rule; named so it reads in plain language when it shows up (14-540)
  NIS: 'Narcotics Injection Sites',
};
export const BASE_NAMES = {
  'RSA-5': 'Residential Single-Family Attached',
  'CMX-1': 'Neighborhood Commercial Mixed-Use',
};

// Map colors

// colors by zoninggroup; anything not listed falls back to gray
export const GROUP_COLORS = {
  'Residential/Multi-Family/Residential Mixed-Use': '#a6611a',
  'Commercial/Commercial Mixed-Use': '#dfc27d',
  'Industrial/Industrial Mixed-Use': '#80cdc1',
  'Special Purpose': '#018571',
};
export const FALLBACK_COLOR = '#b0b0b0';
export const SELECTED_COLOR = '#f1b6da';
