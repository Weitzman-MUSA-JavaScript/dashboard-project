# ADU Query Tool

Enter a Philadelphia address, or click a property on the map, to see its zoning and whether an Accessory Dwelling Unit (ADU) is permitted.

**Live site:** https://chloealimurong.github.io/dashboard-project/adu-query-tool/

## Purpose

* **Users:** Homeowners and developers
* **Decision:** Can I build an ADU on this property?
* **Data:** Zoning base districts, zoning overlays, historic register, and the L&I ADU requirements

## How it works

1. Search an address, click a property on the map, or try the example address (1500 S 10th St, zoned RSA-5). The map drops a pin and outlines the property's zoning district.
2. The popup checks the base district, overlays and historic status automatically.
3. It follows the L&I flowchart, asking for structure type and lot size.
4. If an ADU is permitted, confirm the Additional Code Requirements checklist.
5. The result links to the official L&I checklist and lists the data sources so you can verify each answer.

## Sources

All data accessed October 16, 2026.

* **ADU rules:** City of Philadelphia, Department of Licenses and Inspections. (2022). *Accessory Dwelling Unit Checklist* (PZ_004_INF, rev. 3/8/2022). https://www.phila.gov/media/20220308130807/PZ_004_INF_Accessory-Dwelling-Unit-Checklist-rev-3.8.2022.pdf
* **Zoning base districts** (`Zoning_BaseDistricts`): Philadelphia City Planning Commission, via OpenDataPhilly. https://opendataphilly.org/datasets/zoning-base-districts/
* **Zoning overlays** (`Zoning_Overlays`): Philadelphia City Planning Commission, via OpenDataPhilly. https://opendataphilly.org/datasets/zoning-overlays/
* **Historic districts** (`historicdistricts_local`): Philadelphia Historical Commission / City Planning Commission, via OpenDataPhilly. https://opendataphilly.org/datasets/philadelphia-registered-historic-districts/ (last updated 2017)
* **Historic sites** (`historic_sites_philreg`): Philadelphia Historical Commission / City Planning Commission, via OpenDataPhilly. https://opendataphilly.org/datasets/philadelphia-registered-historic-properties/ (last updated 2017)
* **Basemap and geocoding:** Mapbox
* **Colors:** ColorBrewer 2.0

Zoning and overlays are queried live from the City's ArcGIS FeatureServer; the historic register is queried live through the City's CARTO SQL API.

## Tech

Mapbox GL JS, vanilla JavaScript (ES modules), HTML, CSS.

| File | What it does |
| --- | --- |
| `js/config.js` | Mapbox token, data source URLs, ADU rule lists, plain-language names, colors |
| `js/api.js` | Geocoding and the zoning, overlay and historic lookups |
| `js/adu-rules.js` | The L&I checklist logic (no DOM, no network) |
| `js/report-popup.js` | The three-step report popup |
| `js/legend.js` | Legend and zoning layer toggle |
| `js/dom.js` | Small DOM helpers |
| `js/main.js` | Map setup, search form, click-to-check |
| `css/styles.css` | All styles, including the mobile layout |

## Run locally

1. Add your Mapbox access token in `js/config.js`.
2. Serve the `adu-query-tool` folder with a local server (e.g. VS Code Live Server). ES modules don't load from `file://`.

## Limits

* Historic status, structure type and lot size need user confirmation. The historic register was last updated in 2017, so the popup lets you mark a structure as historic (or not) by hand.
* Overlays outside the L&I checklist don't affect the ADU result. Common ones are shown by name (e.g. Narcotics Injection Sites Overlay District, `/NIS`); others are shown by their code only.
* Zoning districts are drawn only at zoom 15 and closer to keep the map fast.
* Informational only, not legal advice. L&I makes the final determination.

## Credits

Built by Chloe Alimurong. Code written with assistance from Claude (Anthropic).