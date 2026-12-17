# Find Your Ward

A decision support tool for Philadelphians who are interested in running for Democratic Committee Person. It builds on my [story map project](https://github.com/oamartin-upenn/story-map-project).

## Purpose

- **Users:** Philadelphia residents considering running for Committee Person.
- **Decisions:** Determine which ward and division they live in, which Committee People already represent the division, whether a seat was vacant in the 2026 roster, whom to contact, and where to learn about running.
- **Data required:** Political division boundaries, Committee Person roster and seat status, Democratic ward boundaries (including split wards), published ward leader contact information, and geocoded Philadelphia addresses.

## Interface

The dashboard starts with a citywide Leaflet map of political divisions. The user can type a Philadelphia street address and select a suggestion or click a division on the map. An address is matched to the original division polygon using a point-in-polygon test, and the map zooms to the division. The information panel shows the ward leader, published phone number, names of Committee People and vacant seats, plus a link to How Wards Work. Ambiguous boundary matches are not automatically assigned; users are directed to verify with the City Commissioners.

The website is static and does not require users to sign in. It uses a public Mapbox access token for basemap tiles. Address queries go directly from the browser to the City's AIS address-point service. No searches or addresses are stored by this site. Committee People are identified by name only; private residential addresses are not reproduced. The 2026 roster is a snapshot rather than a guarantee of current vacancies.

## Data

- [Division boundaries and 2026 Committee People](https://github.com/oamartin-upenn/story-map-project/blob/main/ScrollyTellyStoryMap/data/Divisions.geojson): 1,703 divisions from the story map project (original boundaries from [OpenDataPhilly](https://opendataphilly.org/datasets/political-ward-divisions/)), with unused properties removed and original coordinates preserved to avoid introducing gaps or boundary misassignments.
- [Democratic wards](https://github.com/oamartin-upenn/story-map-project/blob/main/ScrollyTellyStoryMap/data/DemWards.geojson): each division in wards 39, 40 and 66 was matched to its A/B ward by polygon overlap; other wards map directly by number. The crosswalk contains 143 split-ward divisions.
- [Committee of Seventy Democratic ward leaders](https://seventy.org/get-informed/philadelphia-ward-leaders-committeepeople/philadelphia-democratic-ward-leaders/): published names and contact phone numbers, retrieved December 16, 2026. Ward 2 is listed as vacant.
- [City of Philadelphia AIS Address Points](https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/AIS_Address_Points/FeatureServer/0): live street address suggestions and coordinates. Enter the street address without a unit number.
- [How Wards Work (PDF)](https://app.box.com/s/iz0i3tpcab6g0i68hcv25h8o9bleog96), linked by the [Committee of Seventy resource page](https://seventy.org/get-informed/philadelphia-ward-leaders-committeepeople/).
- Basemap: [Mapbox Light](https://docs.mapbox.com/map-styles/reference/light/) and [OpenStreetMap](https://www.openstreetmap.org/copyright).

## Development

Run from the repository directory using a local static server, e.g.:

```sh
npm ci
python -m http.server 8000
```

Open http://localhost:8000. Leaflet, basemap tiles, and live address search require an internet connection. Division selection by clicking the map is available if the address service is unavailable.

For the Mapbox basemap:

- **Local preview:** copy `js/mapbox-config.example.js` to `js/mapbox-config.js` and replace the empty string with your public Mapbox access token. The configuration file is ignored by Git.
- **GitHub Pages:** in Settings → Secrets and variables → Actions, create a repository secret named `MAPBOX_PUBLIC_TOKEN` with your public Mapbox access token. The deployment workflow generates the config file before uploading the site. Address search and division selection still work if the token is not configured.
- Because Mapbox tiles are loaded by the browser, this public token is visible to visitors in the deployed site. Limit its permissions and allowed URLs in the Mapbox dashboard.

```sh
npm run js-lint
npm run css-lint
```

The existing GitHub Actions workflow publishes the static website to GitHub Pages when Pages is configured to deploy using GitHub Actions and changes are merged into main.
