
// Initialize basemap
const map = L.map("map").setView([37.5, -119], 7);
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap contributors",
    maxZoom: 19
}).addTo(map);

// Store peak data and markers
let peaks = [];
const markers = L.layerGroup().addTo(map);

const categories = {
    "#0000FF": "emblem",
    "#00CD00": "mountaineer",
    "#FF0000": "listed"
};

const colors = {
    emblem: "blue",
    mountaineer: "green",
    listed: "red"
};

// Load SPS data
fetch("sps.json")
    .then(response => response.json())
    .then(data => {

        // Extract peak point features
        peaks = data.features
            .filter(feature => feature.geometry?.type === "Point")
            .map(feature => {

                const properties = feature.properties;
                const [lon, lat] = feature.geometry.coordinates;

                return {
                    name: properties.title,
                    lat: lat,
                    lon: lon,
                    category: categories[
                        properties["marker-color"].toUpperCase()
                    ]
                };
            });

        updateStatistics();
        displayPeaks(peaks);

        // Zoom to the extent of farthest peaks
        map.fitBounds(
            peaks.map(peak => [peak.lat, peak.lon]),
            { padding: [30, 30] }
        );
    })
    .catch(error => {
        console.error("Error loading SPS data:", error);
        document.getElementById("peak-list").textContent =
            "Unable to load SPS peak data.";
    });


// Display peaks
function displayPeaks(filteredPeaks) {

    markers.clearLayers();

    const peakList = document.getElementById("peak-list");
    peakList.innerHTML = "";

    filteredPeaks.forEach(peak => {

        const color = colors[peak.category];

        // Map marker creation
        const marker = L.circleMarker([peak.lat, peak.lon], {
            radius: 6,
            color: "white",
            weight: 1,
            fillColor: color,
            fillOpacity: 1
        }).addTo(markers);

        const popup = document.createElement("strong");
        popup.textContent = peak.name;

        marker.bindPopup(popup);

        // Sidebar
        const item = document.createElement("button");
        item.className = "peak-item";

        const dot = document.createElement("span");
        dot.className = "peak-dot";
        dot.style.backgroundColor = color;

        item.appendChild(dot);
        item.appendChild(document.createTextNode(peak.name));

        // Zoom to peak when clicked
        item.addEventListener("click", () => {
            map.setView([peak.lat, peak.lon], 12);
            marker.openPopup();
        });

        peakList.appendChild(item);
    });
}


// Update stats
function updateStatistics() {

    document.getElementById("total-count").textContent =
        peaks.length;

    document.getElementById("emblem-count").textContent =
        peaks.filter(p => p.category === "emblem").length;

    document.getElementById("mountaineer-count").textContent =
        peaks.filter(p => p.category === "mountaineer").length;

    document.getElementById("listed-count").textContent =
        peaks.filter(p => p.category === "listed").length;
}


// Filter by name and category
function filterPeaks() {

    const search = document.getElementById("search")
        .value.toLowerCase();

    const category = document.getElementById("category").value;

    const filtered = peaks.filter(peak => {

        const matchesSearch =
            peak.name.toLowerCase().includes(search);

        const matchesCategory =
            category === "all" || peak.category === category;

        return matchesSearch && matchesCategory;
    });

    displayPeaks(filtered);
}


// Listening for user input
document.getElementById("search")
    .addEventListener("input", filterPeaks);

document.getElementById("category")
    .addEventListener("change", filterPeaks);
