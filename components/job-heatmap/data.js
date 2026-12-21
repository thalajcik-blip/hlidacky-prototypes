// Maps the heatmap can draw: a country, or a city split into districts.
//
// The map SVGs carry no geographic metadata, but both are Web Mercator: each
// one's path bounding box has the aspect ratio its extreme points have under
// Mercator (Czech Republic 1.76 vs 1.74, Prague 1.319 vs 1.314). So a point is
// placed by projecting its lat/lon between those extreme points and the
// bounding box measured at runtime. On Prague, 25 known places from Old Town
// Square to Uhříněves all land in the right district.
//
// `dataset` is a JSON file of { points: [[lat, lon], ...] } — one point per
// job, or [lat, lon, weight] to count a point more than once. The default ones
// are demo data from scripts/generate-heatmap-dataset.js; swap a file for a
// real export without touching the code.
//
// `labels` are drawn for orientation. A label with `side` is a city: a dot
// with its name on that side. A label without one names an area and sits
// centred on its point; `short` replaces the name when the map is narrow.

const MAPS = {
  cz: {
    name: 'Czech Republic',
    asset: '/components/animated-maps/assets/czech-regions.svg',
    dataset: 'data/cz.json',
    // Extreme points: Krásná (W), Bukovec (E), Lobendava (N), Vyšší Brod (S).
    bounds: { west: 12.0906, east: 18.8592, north: 51.0557, south: 48.5525 },
    labels: [
      { name: 'Praha', lat: 50.0755, lon: 14.4378, side: 'right' },
      { name: 'Brno', lat: 49.1951, lon: 16.6068, side: 'right' },
      { name: 'Ostrava', lat: 49.8209, lon: 18.2625, side: 'left' },
      { name: 'Plzeň', lat: 49.7384, lon: 13.3736, side: 'left' },
      { name: 'Liberec', lat: 50.7663, lon: 15.0543, side: 'right' },
      { name: 'Olomouc', lat: 49.5938, lon: 17.2509, side: 'left' },
      { name: 'Č. Budějovice', lat: 48.9745, lon: 14.4743, side: 'right' },
      { name: 'Hradec Králové', lat: 50.2104, lon: 15.8252, side: 'right' },
      { name: 'Ústí n. L.', lat: 50.6607, lon: 14.0323, side: 'left' },
      { name: 'Zlín', lat: 49.2244, lon: 17.6628, side: 'right' },
      { name: 'Jihlava', lat: 49.3961, lon: 15.5912, side: 'right' },
      { name: 'K. Vary', lat: 50.2319, lon: 12.8711, side: 'right' },
    ],
  },
  praha: {
    name: 'Prague',
    asset: '/components/job-heatmap/assets/prague-districts.svg',
    dataset: 'data/praha.json',
    // The city's extreme points: Čimice (N), Lipence (S), Zličín (W), Klánovice (E).
    bounds: { west: 14.2244, east: 14.7068, north: 50.1773, south: 49.9419 },
    labels: [
      { name: 'Praha 1', short: '1', lat: 50.0875, lon: 14.4142 },
      { name: 'Praha 2', short: '2', lat: 50.0719, lon: 14.4282 },
      { name: 'Praha 3', short: '3', lat: 50.0866, lon: 14.4677 },
      { name: 'Praha 4', short: '4', lat: 50.0384, lon: 14.4433 },
      { name: 'Praha 5', short: '5', lat: 50.0537, lon: 14.3817 },
      { name: 'Praha 6', short: '6', lat: 50.0965, lon: 14.3371 },
      { name: 'Praha 7', short: '7', lat: 50.1083, lon: 14.4342 },
      { name: 'Praha 8', short: '8', lat: 50.1353, lon: 14.4570 },
      { name: 'Praha 9', short: '9', lat: 50.1075, lon: 14.5080 },
      { name: 'Praha 10', short: '10', lat: 50.0682, lon: 14.4925 },
      { name: 'Praha 11', short: '11', lat: 50.0231, lon: 14.5259 },
      { name: 'Praha 12', short: '12', lat: 49.9950, lon: 14.4369 },
      { name: 'Praha 13', short: '13', lat: 50.0446, lon: 14.3213 },
      { name: 'Praha 14', short: '14', lat: 50.0979, lon: 14.5604 },
      { name: 'Praha 15', short: '15', lat: 50.0557, lon: 14.5579 },
      { name: 'Praha 16', short: '16', lat: 49.9888, lon: 14.3689 },
      { name: 'Praha 17', short: '17', lat: 50.0643, lon: 14.2905 },
      { name: 'Praha 18', short: '18', lat: 50.1363, lon: 14.5187 },
      { name: 'Praha 19', short: '19', lat: 50.1336, lon: 14.5657 },
      { name: 'Praha 20', short: '20', lat: 50.1114, lon: 14.6215 },
      { name: 'Praha 21', short: '21', lat: 50.0809, lon: 14.6536 },
      { name: 'Praha 22', short: '22', lat: 50.0278, lon: 14.6207 },
    ],
  },
}
