// Countries the heatmap can draw.
//
// The map SVGs are Figma exports without geographic metadata, but the Czech
// artwork is a Web Mercator projection: its path bounding box has the same
// aspect ratio as the country's extreme points under Mercator (1.76 vs 1.74).
// So a point is placed by projecting its lat/lon between those extreme points
// and the bounding box measured at runtime.
//
// `dataset` is a JSON file of { points: [[lat, lon], ...] } — one point per
// job, or [lat, lon, weight] to count a point more than once. The default one
// is demo data from scripts/generate-heatmap-dataset.js; swap the file for a
// real export without touching the code.

const COUNTRIES = {
  cz: {
    name: 'Czech Republic',
    asset: '/components/animated-maps/assets/czech-regions.svg',
    dataset: 'data/cz.json',
    // Extreme points: Krásná (W), Bukovec (E), Lobendava (N), Vyšší Brod (S).
    bounds: { west: 12.0906, east: 18.8592, north: 51.0557, south: 48.5525 },
    // City names drawn for orientation. `side` is where the name sits next to its dot.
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
}
