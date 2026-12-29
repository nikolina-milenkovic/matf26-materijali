// The page doesn't know where the API is: it comes from the address, ?api=http://...
const API_URL = new URLSearchParams(location.search).get("api");
const SERBIA_CENTER = [44.0165, 21.0059];

const status = document.querySelector("#status");
const verifiedOnly = document.querySelector("#verifiedOnly");
let allChargers = [];

// The map of Serbia, with OpenStreetMap tiles. The markers go into one group, so they are easy to clear.
const map = L.map("map").setView(SERBIA_CENTER, 7);
L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: "&copy; OpenStreetMap contributors",
}).addTo(map);
const markers = L.layerGroup().addTo(map);

// TODO: the popup for one charger: naziv, adresa, grad i poštanski broj, broj priključaka, verifikovan, ID.
//       Write "N/A" when a value is missing. Use textContent, not innerHTML: the text comes from OCM.

const orNA = (value) => (value === undefined || value === "" ? "N/A" : value);
const popupFor = (charger) => {
  const popup = document.createElement("div");
  const rows = [
    ["Naziv", orNA(charger.title)],
    ["Adresa", orNA(charger.addressLine1)],
    ["Grad", `${orNA(charger.townRaw ?? charger.town)}, ${orNA(charger.postcode)}`],
    ["Broj priključaka", orNA(charger.numberOfPoints)],
    ["Verifikovan", charger.isRecentlyVerified === undefined ? "N/A" : charger.isRecentlyVerified ? "Da" : "Ne"],
    ["ID", orNA(charger.chargerId)],
  ];  

  for (const [label, value] of rows){
    const row = document.createElement("div");
    row.textContent = `${label}: ${value}`;
    popup.append(row);
  }
  
  return popup;
}
// TODO: one marker per charger, L.marker([latitude, longitude]).bindPopup(...).addTo(markers),
//       zoom the map to them (map.fitBounds) and write "Prikazano N punjača" into status.
const showChargers = (data) => {
  allChargers = data.chargers;
  renderChargers();
};

const loadChargers = async (town) => {
  // TODO: GET `${API_URL}/chargers?town=...` with fetch, then showChargers(...) with the answer
  status.textContent = "Učitavanje...";

  const params = new URLSearchParams({ town });
  if (verifiedOnly.checked) {
    params.set("verified", "true");
  }
  const response = await fetch(`${API_URL}/chargers?${params}`);  const data = await response.json();
  
  if (!response.ok) {
    throw new Error(data.error) ;
  }
  showChargers(data);
};

const markerColor = (charger) => {
  if (charger.isRecentlyVerified === true) return "green";
  if (charger.isRecentlyVerified === false) return "red";
  return "gray";
};

const renderChargers = () => {
  markers.clearLayers();

  for (const charger of allChargers) {
  L.marker(
    [charger.latitude, charger.longitude],
    {
      icon: L.divIcon({
        className: "custom-marker",
        html: `<div style="background-color: ${markerColor(charger)}"></div>`,
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34]
      })
    }
  )
    .bindPopup(popupFor(charger))
    .addTo(markers);
}

  if (allChargers.length > 0) {
    map.fitBounds(
      allChargers.map(charger => [
        charger.latitude,
        charger.longitude
      ]),
      { padding: [40, 40] }
    );
  }

  status.textContent = `Prikazano ${allChargers.length} punjača`;
};

document.querySelector("#search").addEventListener("submit", (event) => {
  event.preventDefault();
  loadChargers(document.querySelector("#town").value).catch((error) => {
    status.textContent = `Greška: ${error.message}. Detalji su u konzoli browsera.`;
  });
});

verifiedOnly.addEventListener("change", () => {
  loadChargers(document.querySelector("#town").value).catch((error) => {
    status.textContent = `Greška: ${error.message}. Detalji su u konzoli browsera.`;
  });
});

const legend = L.control({ position: "bottomright" });

legend.onAdd = () => {
  const div = L.DomUtil.create("div", "map-legend");

  div.innerHTML = `
    <strong>Legenda</strong>
    <div class="legend-item">
      <span class="legend-circle" style="background: green"></span>
      Verifikovan
    </div>
    <div class="legend-item">
      <span class="legend-circle" style="background: red"></span>
      Neverifikovan
    </div>
    <div class="legend-item">
      <span class="legend-circle" style="background: gray"></span>
      Nepoznat status
    </div>
  `;

  return div;
};

legend.addTo(map);

if (!API_URL) {
  status.textContent = "Dodaj ?api=<URL iz npm run url> na kraj adrese stranice.";
}
