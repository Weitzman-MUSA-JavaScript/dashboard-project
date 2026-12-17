# France Wine Map

France Wine Map helps beginners choose a French wine for a meal or a preferred flavor. It covers 136 appellations. An appellation is a place name shoppers can look for on a bottle. Individual producers and vintages can vary.

## Using the map

1. Search for a region or appellation, or choose a wine type, food pairing, and flavor. Searches ignore accents, so try "Rhone" or "Cote-Rotie".
2. Select a highlighted area to see grapes, tasting notes, and food pairings. A color represents one category, so check the popup for the full list of wine types.
3. Look for the appellation on the bottle. Open Help for an annotated label or use Reset filters to start again.

## Data and credits

- [Project GeoJSON](data/wine.geojson) contains boundaries, wine types, grapes, flavors, and pairings. Original sources for the boundaries and wine characteristics are undocumented. The dataset contains no winery names.
- Map tiles and map data ? [OpenStreetMap contributors](https://www.openstreetmap.org/copyright).
- [Annotated bottle label](AOC.jpg) credited to Matt Miller in the Help dialog.

## Local development

Serve the project folder with a local HTTP server and open index.html. The map uses Leaflet and requires internet access for the library and basemap.

Run npm ci to install development dependencies, then npm run js-lint and npm run css-lint to check the code.
