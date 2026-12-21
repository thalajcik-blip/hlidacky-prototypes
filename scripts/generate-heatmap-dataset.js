#!/usr/bin/env node
// Generates the default demo dataset for /components/job-heatmap/: one point
// per job post over 12 weeks, as [lat, lon]. Deterministic, so re-running it
// gives the same file.
//
// Usage: node scripts/generate-heatmap-dataset.js
//
// Cities get a Gaussian cluster sized by their weekly volume. Jobs outside the
// cities are spread over small "village" clusters placed by rejection sampling
// inside their region's outline, read from the map SVG, so no point falls
// outside the country or in the wrong region.

const fs = require('fs')
const path = require('path')

const ROOT = path.resolve(__dirname, '..')
const WEEKS = 12

const CZ = {
  svg: 'components/animated-maps/assets/czech-regions.svg',
  out: 'components/job-heatmap/data/cz.json',
  bounds: { west: 12.0906, east: 18.8592, north: 51.0557, south: 48.5525 },
  regionOrder: ['zlinsky', 'vysocina', 'ustecky', 'jihomoravsky', 'jihocesky', 'praha', 'plzensky',
    'pardubicky', 'olomoucky', 'moravskoslezsky', 'liberecky', 'karlovarsky', 'kralovohradecky', 'stredocesky'],
  // [lat, lon, new jobs per week]
  cities: [
    [50.0755, 14.4378, 96], [49.1951, 16.6068, 41], [49.8209, 18.2625, 19], [49.7384, 13.3736, 16],
    [49.5938, 17.2509, 11], [50.7663, 15.0543, 9], [48.9745, 14.4743, 10], [50.2104, 15.8252, 9],
    [50.0343, 15.7812, 8], [50.6607, 14.0323, 6], [49.2244, 17.6628, 7], [50.1473, 14.1029, 6],
    [50.4114, 14.9032, 5], [49.3961, 15.5912, 5], [50.2319, 12.8711, 4], [49.9387, 17.9026, 4],
    [50.6404, 13.8245, 3], [49.6834, 18.3500, 3], [49.7799, 18.4370, 3], [50.7703, 15.1584, 2],
    [49.9711, 14.0787, 2], [49.5555, 17.7322, 2], [49.4718, 17.1067, 2], [48.8555, 16.0488, 2],
  ],
  // New jobs per week outside the cities above, by region. Spread over small
  // towns of about one job a week each, so they show as faint spots across
  // the whole map rather than vanishing under the heatmap's cutoff.
  otherTowns: {
    praha: 0, stredocesky: 40, jihocesky: 13, plzensky: 11, karlovarsky: 5, ustecky: 11, liberecky: 7,
    kralovohradecky: 10, pardubicky: 9, vysocina: 11, jihomoravsky: 15, olomoucky: 9, zlinsky: 8, moravskoslezsky: 13,
  },
}

function seededRandom(seed) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const rand = seededRandom(20261218)
const gauss = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand())

// The paths use only absolute M, L, H, V and Z, so each is a set of polygons.
function parsePolygons(d) {
  const polys = []
  let poly = null
  let x = 0
  let y = 0
  for (const [, cmd, args] of d.matchAll(/([MLHVZ])([^MLHVZ]*)/g)) {
    const n = args.trim() ? args.trim().split(/[\s,]+/).map(Number) : []
    if (cmd === 'M') { poly = []; polys.push(poly); [x, y] = n; poly.push([x, y]); for (let i = 2; i < n.length; i += 2) poly.push([x = n[i], y = n[i + 1]]) }
    if (cmd === 'L') for (let i = 0; i < n.length; i += 2) poly.push([x = n[i], y = n[i + 1]])
    if (cmd === 'H') for (const v of n) poly.push([x = v, y])
    if (cmd === 'V') for (const v of n) poly.push([x, y = v])
  }
  return polys
}

function inside(polys, px, py) {
  let hit = false   // even-odd across all rings, matching fill-rule="evenodd"
  for (const poly of polys) {
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i]
      const [xj, yj] = poly[j]
      if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) hit = !hit
    }
  }
  return hit
}

function generate(country) {
  const svg = fs.readFileSync(path.join(ROOT, country.svg), 'utf8')
  const regions = [...svg.matchAll(/<path[^>]* d="([^"]+)"/g)].map((m, i) => ({ id: country.regionOrder[i], polys: parsePolygons(m[1]) }))
  if (regions.length !== country.regionOrder.length) throw new Error(`Expected ${country.regionOrder.length} paths, got ${regions.length}`)

  const all = regions.flatMap(r => r.polys.flat())
  const box = { x: Math.min(...all.map(p => p[0])), y: Math.min(...all.map(p => p[1])) }
  box.w = Math.max(...all.map(p => p[0])) - box.x
  box.h = Math.max(...all.map(p => p[1])) - box.y
  const { west, east, north, south } = country.bounds
  const mercY = lat => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))
  const project = (lat, lon) => [box.x + ((lon - west) / (east - west)) * box.w, box.y + ((mercY(north) - mercY(lat)) / (mercY(north) - mercY(south))) * box.h]
  const inCountry = (lat, lon) => { const [x, y] = project(lat, lon); return regions.some(r => inside(r.polys, x, y)) }

  const points = []
  const push = (lat, lon) => { if (inCountry(lat, lon)) points.push([+lat.toFixed(4), +lon.toFixed(4)]) }

  // Cities: spread grows with size, so Prague reads as a metro area and a
  // small town as a tight spot. 0.01° of latitude is about 1.1 km.
  for (const [lat, lon, perWeek] of country.cities) {
    const sigma = 0.012 + 0.0045 * Math.sqrt(perWeek)
    for (let i = 0; i < perWeek * WEEKS; i++) push(lat + gauss() * sigma, lon + (gauss() * sigma) / Math.cos((lat * Math.PI) / 180))
  }

  // Small towns: 5–18 jobs each over the 12 weeks, inside their own region.
  // Fewer than about 5 would stay below the heatmap's cutoff and not show.
  for (const region of regions) {
    let left = country.otherTowns[region.id] * WEEKS
    while (left > 0) {
      const lat = south + rand() * (north - south)
      const lon = west + rand() * (east - west)
      const [x, y] = project(lat, lon)
      if (!inside(region.polys, x, y)) continue
      const n = Math.min(left, 5 + Math.floor(rand() * 14))
      for (let i = 0; i < n; i++) push(lat + gauss() * 0.01, lon + gauss() * 0.015)
      left -= n
    }
  }
  return points
}

const points = generate(CZ)
const out = {
  country: 'cz',
  description: 'Demo data: one point per job posted over the last 12 weeks. Generated by scripts/generate-heatmap-dataset.js.',
  points,
}
fs.mkdirSync(path.dirname(path.join(ROOT, CZ.out)), { recursive: true })
fs.writeFileSync(path.join(ROOT, CZ.out), JSON.stringify(out).replace(/\],\[/g, '],\n['))
console.log(`Wrote ${points.length} points to ${CZ.out}`)
