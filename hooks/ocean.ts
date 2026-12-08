// Aquatic Frutiger Aero, drawn on the GPU at a slightly chunky pixel size.
// Bright turquoise water seen from below: a rippling silver surface at the top, swaying sunbeams,
// caustic light nets that dance across the water and the sand, glossy bubbles rising at three
// depths, and seagrass waving in the corners. Everything drifts slowly; nothing flashes.
import {
  abs, clamp, composer, cos, exp, floor, fract, length, max, mix, mod, picture, px,
  res, shader, sin, smoothstep, still, table, time, vec2, vec3, vec4,
} from 'claude-code/shader'

// The pixel look: each block is this many points wide, and colours step in this many levels.
const BLOCK = 4
const LEVELS = 32

// Sunbeams: [x at the surface (0..1 of width), lean, width, sway speed]
const RAYS = table([
  [0.08, 0.30, 0.050, 0.11], [0.22, 0.22, 0.032, 0.17], [0.37, 0.27, 0.060, 0.08],
  [0.55, 0.18, 0.040, 0.14], [0.70, 0.25, 0.070, 0.09], [0.86, 0.15, 0.036, 0.16],
])
// Bubbles: [x (0..1 of width), start, radius (of height), depth 0 far .. 1 near]
const BUBBLES = table([
  [0.04, 0.10, 0.030, 0.9], [0.07, 0.55, 0.014, 0.6], [0.10, 0.82, 0.009, 0.3], [0.13, 0.30, 0.020, 0.75],
  [0.17, 0.66, 0.006, 0.2], [0.83, 0.20, 0.024, 0.85], [0.87, 0.70, 0.011, 0.5], [0.90, 0.45, 0.034, 1.0],
  [0.94, 0.05, 0.008, 0.25], [0.96, 0.88, 0.017, 0.65], [0.30, 0.15, 0.007, 0.15], [0.66, 0.60, 0.010, 0.35],
  [0.48, 0.92, 0.006, 0.1], [0.76, 0.36, 0.008, 0.3],
])
// Light orbs (soft bokeh): [x (0..1 of width), y, radius (of height), drift speed]
const ORBS = table([
  [0.20, 0.62, 0.090, 0.010], [0.42, 0.80, 0.060, 0.014], [0.64, 0.50, 0.110, 0.008], [0.80, 0.74, 0.050, 0.016],
  [0.33, 0.36, 0.045, 0.012], [0.92, 0.42, 0.075, 0.009], [0.08, 0.84, 0.055, 0.013],
])
// A small school of fish: [lane height, size, speed, offset along the loop]
const FISH = table([
  [0.70, 0.030, 0.022, 0.00], [0.745, 0.025, 0.022, 0.06], [0.655, 0.024, 0.022, 0.08], [0.72, 0.021, 0.022, 0.13],
  [0.775, 0.019, 0.022, 0.16], [0.68, 0.018, 0.022, 0.20],
])
// Seagrass blades: [x (0..1 of width), height, lean, phase]
const GRASS = table([
  [0.015, 0.30, -0.04, 0.0], [0.045, 0.22, 0.03, 1.3], [0.075, 0.17, -0.02, 2.2], [0.105, 0.11, 0.04, 3.1],
  [0.895, 0.12, -0.03, 0.7], [0.93, 0.20, 0.02, 1.9], [0.96, 0.27, -0.03, 2.8], [0.985, 0.16, 0.02, 4.0],
])

const SURFACE = vec3(0.86, 0.98, 1.00)  // #dbfaff, light through the surface
const SHALLOW = vec3(0.30, 0.86, 0.96)  // #4cdbf5
const MID = vec3(0.07, 0.62, 0.86)      // #129edb
const DEEP = vec3(0.03, 0.36, 0.66)     // #085ca8
const SAND = vec3(0.93, 0.97, 0.88)     // #edf7e0, pale sunlit sand
const SAND_LO = vec3(0.62, 0.84, 0.80)  // #9ed6cc, sand in shadow
const GRASS_LO = vec3(0.10, 0.55, 0.30) // #1a8c4d
const GRASS_HI = vec3(0.55, 0.92, 0.38) // #8ceb61

// Caustics: a few rounds of warping sines make the bright, knotted net of light seen in a pool.
function caustic(x: number, y: number, t: number) {
  let ax = x, ay = y
  let c = 0
  for (let i = 0; i < 3; i++) {
    const nx = ax + 0.55 * sin(ay * 1.7 + t * 0.9 + i * 1.9)
    const ny = ay + 0.55 * cos(ax * 1.5 - t * 0.7 + i * 2.7)
    ax = nx; ay = ny
    c = c + abs(sin(ax * 2.0) * sin(ay * 2.0))
  }
  // Thin bright lines where the waves meet, dark gaps between.
  return pow8(1 - clamp(c / 3, 0, 1))
}
function pow8(v: number) { const a = v * v; const b = a * a; return b * b }

const sea = picture(p => {
  // Snap to the block grid first, so every block shows one colour.
  const blockPx = BLOCK / max(px, 0.25)
  const cell = vec2(floor(p.uv.x * res.x / blockPx), floor(p.uv.y * res.y / blockPx))
  const uv = vec2((cell.x + 0.5) * blockPx / res.x, (cell.y + 0.5) * blockPx / res.y)
  const aspect = res.x / max(res.y, 1)
  const q = vec2(uv.x * aspect, uv.y)            // y up, 0..1 tall
  const t = (time + 40) * (1 - still) + 40 * still // Reduce Motion rests on a finished frame

  // Water column: silver-white at the surface through turquoise to deep blue below.
  const depth = 1 - uv.y
  let col = vec3(mix(SHALLOW, MID, smoothstep(0.05, 0.55, depth)))
  col = vec3(mix(col, DEEP, smoothstep(0.45, 1.0, depth)))

  // The surface from below: a bright rippling band at the very top.
  const ripple = 0.012 * sin(q.x * 9 + t * 0.6) + 0.008 * sin(q.x * 17 - t * 0.9)
  const surf = smoothstep(0.962 + ripple, 0.992 + ripple, uv.y)
  const shimmer = 0.5 + 0.5 * sin(q.x * 40 + 6 * sin(q.x * 3 + t * 0.5) + t * 0.8)
  const silver = vec3(mix(vec3(0.55, 0.93, 1.0), vec3(1.0, 1.0, 1.0), shimmer))
  col = vec3(mix(col, silver, surf * 0.9))
  col = vec3(col + SURFACE * 0.18 * exp(-(1 - uv.y) * 9))

  // Sunbeams fanning down from the surface, swaying gently, fading with depth.
  let beams = 0
  for (let i = 0; i < 6; i++) {
    const r = RAYS.at(i)
    const sway = 0.035 * sin(t * r.w + i * 1.7)
    const cx = (r.x + sway) * aspect + (r.y + 0.04 * sin(t * r.w * 0.7 + i)) * (1 - uv.y)
    const w = r.z * (0.6 + 0.9 * (1 - uv.y))
    const d = (q.x - cx) / w
    beams = beams + exp(-d * d) * (0.55 + 0.45 * sin(t * r.w * 1.3 + i * 2.3))
  }
  col = vec3(col + vec3(0.80, 0.98, 1.0) * beams * 0.20 * smoothstep(0.0, 0.85, uv.y))

  // Caustic light, strongest near the surface.
  const cz = caustic(q.x * 5.0, q.y * 5.0 + t * 0.05, t * 0.32)
  col = vec3(col + vec3(0.75, 1.0, 1.0) * cz * (0.10 + 0.22 * smoothstep(0.25, 0.95, uv.y)))

  // Sandy floor with soft dunes, caught by its own caustic net.
  const dune = 0.085 + 0.025 * sin(q.x * 2.3 + 0.6) + 0.012 * sin(q.x * 6.1 + 1.9)
  const floorMask = smoothstep(dune + 0.012, dune - 0.012, uv.y)
  const sandCz = caustic(q.x * 9.0, q.y * 26.0, t * 0.4)
  const sand = vec3(mix(SAND_LO, SAND, smoothstep(-0.02, dune, uv.y)) + vec3(0.9, 1, 0.95) * sandCz * 0.30)
  col = vec3(mix(col, sand, floorMask))

  // Soft light orbs drifting up, with a faint bright rim: the Aero bokeh.
  for (let i = 0; i < 7; i++) {
    const o = ORBS.at(i)
    const oy = fract(o.y + t * o.w) * 1.3 - 0.15
    const ox = o.x * aspect + 0.04 * sin(t * o.w * 6 + i * 1.3)
    const od = length(vec2(q.x - ox, q.y - oy))
    const disc = smoothstep(o.z, o.z * 0.55, od)
    const ofs = (od - o.z * 0.94) / (o.z * 0.06)
    const lift = smoothstep(o.z, 0, length(vec2(q.x - ox + o.z * 0.3, q.y - oy - o.z * 0.3)))
    col = vec3(col + vec3(0.75, 0.97, 1.0) * (disc * 0.05 + lift * 0.06 + exp(-ofs * ofs) * 0.07))
  }

  // A small school of fish crossing slowly from right to left near the top.
  for (let i = 0; i < 6; i++) {
    const fsh = FISH.at(i)
    const span = aspect + 0.4
    const fx = aspect + 0.2 - fract(fsh.w + t * fsh.z / span) * span
    const fy = fsh.x + 0.012 * sin(t * 0.8 + i * 1.7)
    const L = fsh.y * 1.6, Hh = fsh.y * 0.8
    const bx = (q.x - fx) / L, by = (q.y - fy) / Hh
    const body = smoothstep(1.0, 0.8, bx * bx + by * by)
    const tx = q.x - (fx + L * 0.85)
    const wag = 0.25 * sin(t * 4 + i)
    const tail = smoothstep(0, 0.002, tx) * smoothstep(L * 0.75, L * 0.6, tx) * smoothstep(tx * 0.9 + 0.001, tx * 0.6, abs(q.y - fy - wag * tx))
    const shape = max(body, tail)
    // Deep blue back, aqua flank, white belly, with a glossy streak along the top.
    const shade = vec3(mix(mix(vec3(0.95, 1.0, 1.0), vec3(0.20, 0.75, 0.95), smoothstep(-0.9, -0.1, by)), vec3(0.04, 0.32, 0.66), smoothstep(0.1, 0.9, by)))
    const gloss = exp(-((by - 0.45) / 0.12) * ((by - 0.45) / 0.12)) * smoothstep(0.9, 0.0, abs(bx))
    col = vec3(mix(col, shade + vec3(0.5) * gloss, shape * 0.85))
    const eye = smoothstep(fsh.y * 0.16, fsh.y * 0.08, length(vec2(q.x - (fx - L * 0.55), q.y - (fy + Hh * 0.2))))
    col = vec3(mix(col, vec3(1), eye * 0.8))
  }

  // Seagrass in the corners, glossy along one edge.
  for (let i = 0; i < 8; i++) {
    const g = GRASS.at(i)
    const h = g.y
    const along = clamp(uv.y / h, 0, 1)
    const bend = (g.z + 0.02 * sin(t * 0.45 + g.w)) * along * along
    const x0 = g.x * aspect + bend
    const half = 0.012 * (1 - along * 0.85)
    const dx = q.x - x0
    const inside = smoothstep(half, half * 0.6, abs(dx)) * step01(h - uv.y)
    const shine = smoothstep(-half, half, dx)
    const blade = vec3(mix(GRASS_LO, GRASS_HI, 0.35 + 0.65 * along * (0.4 + 0.6 * shine)))
    col = vec3(mix(col, blade, inside))
  }

  // Glossy bubbles rising at three depths, wobbling as they go.
  for (let i = 0; i < 14; i++) {
    const b = BUBBLES.at(i)
    const speed = 0.018 + 0.035 * b.w
    const y = fract(b.y + t * speed) * 1.25 - 0.12
    const x = b.x * aspect + 0.012 * sin(t * (0.9 + b.w) + i * 2.1) * (0.4 + b.w)
    const r = b.z * 1.35
    const dist = length(vec2(q.x - x, q.y - y))
    const body = smoothstep(r, r * 0.86, dist)
    const ring = exp(-((dist - r * 0.9) / (r * 0.12)) * ((dist - r * 0.9) / (r * 0.12)))
    const hl = length(vec2(q.x - (x - r * 0.38), q.y - (y + r * 0.38)))
    const spec = smoothstep(r * 0.30, r * 0.12, hl)
    const glint = smoothstep(r * 0.14, r * 0.04, length(vec2(q.x - (x + r * 0.42), q.y - (y - r * 0.42))))
    const a = 0.35 + 0.65 * b.w
    col = vec3(col + vec3(0.70, 0.95, 1.0) * body * 0.10 * a + vec3(0.92, 1, 1) * ring * 0.42 * a)
    col = vec3(mix(col, vec3(1), (spec * 0.9 + glint * 0.5) * a))
  }

  // Keep the message box area calm.
  const inBox = smoothstep(composer.x - 0.04, composer.x + 0.02, uv.x) * smoothstep(composer.z + 0.04, composer.z - 0.02, uv.x)
    * smoothstep(composer.w + 0.08, composer.w - 0.01, uv.y) * smoothstep(composer.y - 0.04, composer.y + 0.01, uv.y)
  col = vec3(mix(col, col * 0.85 + vec3(0.02, 0.06, 0.09), inBox * 0.4))

  // Soft cap that keeps whites white (tanh would grey them), then step the colours with a 2x2
  // ordered dither on the block grid for the pixel look.
  col = vec3(col - max(col - 0.88, 0) * 0.55)
  const bayer = mod(cell.x * 2 + cell.y * 3, 4) / 4
  col = vec3(floor(col * LEVELS + bayer) / LEVELS)
  return vec4(clamp(col, 0, 1), 1)
})

function step01(v: number) { return smoothstep(0, 0.004, v) }

export default shader({ fps: 30, passes: [sea] })
