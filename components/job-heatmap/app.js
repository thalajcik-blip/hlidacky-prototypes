const SVG_NS = 'http://www.w3.org/2000/svg'

// Per vertical: `fill` tints the whole map (halfway between the -100 and
// -200 tokens) so an empty area still reads as the vertical's own colour,
// and `ramp` runs from -200 to -600 plus one deeper step (-600 mixed 30%
// with black) so the hot spots stay saturated against the tinted base.
// Tokens are Hlídačky's, from their application.css.
const VERTICALS = {
  babysitting: { label: 'Babysitting', fill: '#FFE1E4', ramp: ['#FFD5DA', '#FF9BA7', '#F96073', '#E6213A', '#B8162A', '#810F1D'] },
  'pet-care': { label: 'Pet care', fill: '#B4FDE3', ramp: ['#88FFD4', '#34F5AF', '#00D98B', '#00BD79', '#00A066', '#007047'] },
  cleaning: { label: 'Cleaning', fill: '#D5F8FE', ramp: ['#C3F6FF', '#62E4FB', '#35CFEA', '#00B8D8', '#009CB8', '#006D81'] },
  'senior-care': { label: 'Senior care', fill: '#FFECDB', ramp: ['#FEE7D1', '#FFA945', '#FD8B25', '#ED7000', '#D15F00', '#924300'] },
  tutoring: { label: 'Tutoring', fill: '#EDD6FF', ramp: ['#E4C1FF', '#CD8EFF', '#B85EFF', '#A533FF', '#7900D8', '#550097'] },
}
const RADIUS = { share: 0.032, min: 10, max: 30 }  // kernel radius: share of map width, clamped in CSS px
const CELL = 2            // CSS px per density cell; the grid is upscaled smoothly
const SATURATE = 0.5      // share of the peak density that already reads as full red
const GAMMA = 0.6         // < 1 lifts small towns so Prague doesn't flatten everything else
const CUTOFF = 0.1        // below this (0–1) nothing is drawn, so quiet areas keep the plain tint
const FADE_IN = 0.16      // density at which colour reaches full opacity: short, since the hue already carries intensity
const MAX_OPACITY = 1
const LABEL_PX = 12
const SHORT_LABELS_BELOW = 560  // map width in CSS px under which area labels use `short`

const $ = id => document.getElementById(id)
const stack = $('map-stack')
const base = $('map-base')
const overlay = $('map-overlay')
const canvas = $('heat')

let country           // the MAPS entry on screen: a country or a city
let viewBox
let clipPath = new Path2D()
let points = []      // [x, y, weight] in map units
let labels = []
let palette
const params = new URLSearchParams(location.search)
let vertical = params.get('vertical')
if (!VERTICALS[vertical]) vertical = 'babysitting'
let mapId = params.get('map')
if (!MAPS[mapId]) mapId = 'cz'
let loadToken = 0

const mercY = lat => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))

function makeProjection(box) {
  const { west, east, north, south } = country.bounds
  return (lat, lon) => [
    box.x + ((lon - west) / (east - west)) * box.width,
    box.y + ((mercY(north) - mercY(lat)) / (mercY(north) - mercY(south))) * box.height,
  ]
}

const rampStops = ramp => ramp.map((color, i) => [i / (ramp.length - 1), color])

function buildPalette(ramp) {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 1
  const ctx = c.getContext('2d')
  const g = ctx.createLinearGradient(0, 0, 256, 0)
  rampStops(ramp).forEach(([at, color]) => g.addColorStop(at, color))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 1)
  return ctx.getImageData(0, 0, 256, 1).data
}

const el = (name, attrs) => {
  const node = document.createElementNS(SVG_NS, name)
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v)
  return node
}

function loadMap(markup) {
  const doc = new DOMParser().parseFromString(markup, 'image/svg+xml')
  const ds = [...doc.querySelectorAll('path')].map(p => p.getAttribute('d'))
  base.replaceChildren()
  overlay.replaceChildren()
  clipPath = new Path2D()
  for (const d of ds) {
    base.appendChild(el('path', { d, class: 'region-fill', 'fill-rule': 'evenodd' }))
    clipPath.addPath(new Path2D(d))
  }
  // Borders go under the heat, after every fill so no region paints over a neighbour's edge.
  for (const d of ds) base.appendChild(el('path', { d, class: 'region-line' }))
  const box = base.getBBox()
  const pad = 24
  viewBox = { x: box.x - pad, y: box.y - pad, w: box.width + pad * 2, h: box.height + pad * 2 }
  for (const svg of [base, overlay]) svg.setAttribute('viewBox', `${viewBox.x} ${viewBox.y} ${viewBox.w} ${viewBox.h}`)
  return makeProjection(box)
}

function buildLabels(project) {
  labels = country.labels.map(place => {
    const [x, y] = project(place.lat, place.lon)
    const g = el('g', { class: place.side ? 'city' : 'area' })
    const text = el('text', { class: 'city-name', y, 'dominant-baseline': 'central',
      'text-anchor': !place.side ? 'middle' : place.side === 'left' ? 'end' : 'start' })
    text.textContent = place.name
    // Cities get a dot; areas are named in place.
    const dot = place.side ? el('circle', { class: 'city-dot', cx: x, cy: y }) : null
    if (dot) g.appendChild(dot)
    g.appendChild(text)
    overlay.appendChild(g)
    return { x, side: place.side, name: place.name, short: place.short, dot, text }
  })
}

// Labels are sized in screen pixels, not map units, so they stay legible
// when a phone shrinks the map to a fifth of its artwork size.
function sizeLabels(scale, width) {
  const narrow = width < SHORT_LABELS_BELOW
  for (const label of labels) {
    label.text.style.fontSize = `${LABEL_PX / scale}px`
    if (!label.side) {
      label.text.setAttribute('x', label.x)
      label.text.textContent = narrow && label.short ? label.short : label.name
      continue
    }
    label.dot.setAttribute('r', 2.5 / scale)
    label.text.setAttribute('x', label.x + ((label.side === 'left' ? -6 : 6) / scale))
  }
}

/* Kernel density on a coarse grid, then a colour lookup per cell. Doing the
   sum ourselves, instead of stacking translucent circles, keeps the scale
   linear in job count, so GAMMA is the only thing shaping the look. */
function drawHeat() {
  const rect = stack.getBoundingClientRect()
  if (!rect.width || !viewBox) return   // nothing to draw before the first map loads
  const dpr = window.devicePixelRatio || 1
  canvas.width = Math.round(rect.width * dpr)
  canvas.height = Math.round(rect.height * dpr)
  const scale = rect.width / viewBox.w      // CSS px per map unit
  sizeLabels(scale, rect.width)

  const gw = Math.ceil(rect.width / CELL)
  const gh = Math.ceil(rect.height / CELL)
  const k = gw / viewBox.w                  // cells per map unit
  const radiusPx = Math.min(RADIUS.max, Math.max(RADIUS.min, rect.width * RADIUS.share))
  const rc = radiusPx / CELL
  const span = Math.ceil(rc)
  const kernel = []
  for (let dy = -span; dy <= span; dy++) {
    for (let dx = -span; dx <= span; dx++) {
      const q = (dx * dx + dy * dy) / (rc * rc)
      if (q < 1) kernel.push(dx, dy, (1 - q) * (1 - q))
    }
  }

  const grid = new Float32Array(gw * gh)
  for (const [x, y, w] of points) {
    const cx = Math.round((x - viewBox.x) * k)
    const cy = Math.round((y - viewBox.y) * k)
    for (let i = 0; i < kernel.length; i += 3) {
      const gx = cx + kernel[i]
      const gy = cy + kernel[i + 1]
      if (gx >= 0 && gy >= 0 && gx < gw && gy < gh) grid[gy * gw + gx] += kernel[i + 2] * w
    }
  }

  let max = 0
  for (const v of grid) if (v > max) max = v
  const small = document.createElement('canvas')
  small.width = gw
  small.height = gh
  const sctx = small.getContext('2d')
  const img = sctx.createImageData(gw, gh)
  for (let i = 0; i < grid.length; i++) {
    if (!grid[i]) continue
    const t = Math.min(1, grid[i] / (max * SATURATE)) ** GAMMA
    if (t < CUTOFF) continue
    const p = Math.min(255, Math.round(t * 255)) * 4
    img.data[i * 4] = palette[p]
    img.data[i * 4 + 1] = palette[p + 1]
    img.data[i * 4 + 2] = palette[p + 2]
    img.data[i * 4 + 3] = Math.round(Math.min(1, (t - CUTOFF) / (FADE_IN - CUTOFF)) * MAX_OPACITY * 255)
  }
  sctx.putImageData(img, 0, 0)

  const ctx = canvas.getContext('2d')
  const s = (rect.width * dpr) / viewBox.w  // canvas px per map unit
  ctx.save()
  ctx.setTransform(s, 0, 0, s, -viewBox.x * s, -viewBox.y * s)
  ctx.clip(clipPath)                        // heat stays inside the border
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(small, 0, 0, gw * CELL * dpr, gh * CELL * dpr)
  ctx.restore()
}

function setVertical(id) {
  vertical = id
  const { fill, ramp } = VERTICALS[id]
  palette = buildPalette(ramp)
  stack.style.setProperty('--map-fill', fill)
  // The legend starts at the base tint, which is what "no jobs" looks like on the map.
  document.querySelector('.legend-ramp').style.background =
    `linear-gradient(90deg, ${rampStops([fill, ...ramp]).map(([at, c]) => `${c} ${at * 100}%`).join(', ')})`
  for (const btn of $('vertical-control').querySelectorAll('button')) btn.setAttribute('aria-checked', String(btn.dataset.vertical === id))
  setParam('vertical', id)
}

function setParam(key, value) {
  const url = new URL(location.href)
  url.searchParams.set(key, value)
  history.replaceState(null, '', url)
}

function buildVerticalControl() {
  const control = $('vertical-control')
  control.innerHTML = Object.entries(VERTICALS).map(([id, v]) =>
    `<button type="button" role="radio" data-vertical="${id}" aria-checked="false"><i style="background:${v.ramp[3]}"></i>${v.label}</button>`).join('')
  control.addEventListener('click', e => {
    const btn = e.target.closest('button')
    if (!btn || btn.dataset.vertical === vertical) return
    setVertical(btn.dataset.vertical)
    drawHeat()
  })
}

function buildMapControl() {
  const control = $('map-control')
  control.innerHTML = Object.entries(MAPS).map(([id, m]) =>
    `<button type="button" role="radio" data-map="${id}" aria-checked="${id === mapId}">${m.name}</button>`).join('')
  control.addEventListener('click', e => {
    const btn = e.target.closest('button')
    if (!btn || btn.dataset.map === mapId) return
    showMap(btn.dataset.map).catch(fail)
  })
}

async function showMap(id) {
  const token = ++loadToken
  mapId = id
  for (const btn of $('map-control').querySelectorAll('button')) btn.setAttribute('aria-checked', String(btn.dataset.map === id))
  setParam('map', id)
  country = MAPS[id]
  $('country-name').textContent = country.name
  const [markup, dataset] = await Promise.all([
    fetch(country.asset).then(r => r.text()),
    fetch(country.dataset).then(r => r.json()),
  ])
  if (token !== loadToken) return   // another map was picked while this one loaded
  const project = loadMap(markup)
  points = dataset.points.map(([lat, lon, w = 1]) => [...project(lat, lon), w])
  buildLabels(project)
  overlay.setAttribute('aria-label', `Heatmap of ${points.length} job posts in ${country.name}`)
  drawHeat()
}

function fail(err) {
  console.error(err)
  stack.insertAdjacentHTML('beforeend', `<p style="color:#c2410c">Map failed to load: ${err.message}</p>`)
}

async function init() {
  buildVerticalControl()
  buildMapControl()
  setVertical(vertical)
  await document.fonts.ready
  await showMap(mapId)
  let frame
  new ResizeObserver(() => { cancelAnimationFrame(frame); frame = requestAnimationFrame(drawHeat) }).observe(stack)
}

init().catch(fail)
