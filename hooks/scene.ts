// SVG version of the underwater scene. It shows wherever the GPU shader doesn't (Reduce Motion,
// mobile, no GPU), so it is a finished picture on its own. Pure vector; only transform and opacity
// animate. (The chunky pixel look is the shader's alone: an SVG pixelate filter blanks the scene in some renderers.)

const W = 1600, H = 1000

// Sunbeams: x at the surface, lean, width, sway seconds
const RAYS: Array<[number, number, number, number]> = [
  [130, 260, 80, 34], [350, 200, 52, 26], [590, 240, 96, 41], [880, 170, 64, 30], [1120, 230, 110, 38], [1380, 140, 58, 28],
]
// Bubbles: x, radius, rise seconds, delay, depth 0..1
const BUBBLES: Array<[number, number, number, number, number]> = [
  [70, 30, 26, 0, 0.9], [115, 14, 34, -12, 0.6], [160, 9, 44, -30, 0.3], [205, 20, 30, -7, 0.75], [270, 6, 50, -22, 0.2],
  [1330, 24, 28, -4, 0.85], [1395, 11, 38, -18, 0.5], [1440, 34, 24, -14, 1.0], [1505, 8, 46, -2, 0.25], [1540, 17, 32, -26, 0.65],
  [480, 7, 52, -40, 0.15], [1060, 10, 46, -9, 0.35], [770, 6, 56, -33, 0.1],
]
// Seagrass: x, height, lean, sway seconds
const GRASS: Array<[number, number, number, number]> = [
  [150, 300, -40, 9], [196, 220, 30, 11], [242, 170, -20, 8], [288, 110, 40, 12], [118, 150, 25, 10],
  [1312, 120, -30, 10], [1358, 200, 20, 9], [1404, 270, -30, 12], [1450, 160, 20, 8], [1482, 230, -25, 11],
]

const f = (n: number) => n.toFixed(0)

const rays = RAYS.map(([x, lean, w, s], i) => {
  const bx = x + lean
  return `<polygon class="ray" style="animation-duration:${s}s;animation-delay:-${i * 5}s" points="${f(x - w * 0.35)},0 ${f(x + w * 0.35)},0 ${f(bx + w)},${H} ${f(bx - w)},${H}"/>`
}).join('')

// Each bubble rests at its own height (what Reduce Motion shows) and rises from below the floor to above the surface.
let bubbleKeys = ''
const bubbles = BUBBLES.map(([x, r, s, d, z], i) => {
  const o = (0.45 + 0.55 * z).toFixed(2)
  const y = Math.round(H * (0.12 + ((i * 0.37) % 1) * 0.72))
  bubbleKeys += `@keyframes b${i} { from { transform: translate(0, ${H + 60 - y}px); } to { transform: translate(0, ${-80 - y}px); } }\n`
  const hx = f(x - r * 0.38), hy = f(y - r * 0.38)
  return `<g class="bub" style="animation-name:b${i};animation-duration:${s}s;animation-delay:${d}s;opacity:${o}">` +
    `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#bubG)" stroke="#eafdff" stroke-opacity=".75" stroke-width="${Math.max(1, r * 0.1).toFixed(1)}"/>` +
    `<ellipse cx="${hx}" cy="${hy}" rx="${(r * 0.32).toFixed(1)}" ry="${(r * 0.2).toFixed(1)}" transform="rotate(-35 ${hx} ${hy})" fill="#fff"/>` +
    `<circle cx="${f(x + r * 0.42)}" cy="${f(y + r * 0.42)}" r="${(r * 0.1).toFixed(1)}" fill="#fff" fill-opacity=".7"/></g>`
}).join('')

const grass = GRASS.map(([x, h, lean, s], i) => {
  const top = H - h
  const w = 13
  return `<path class="blade" style="animation-duration:${s}s;animation-delay:-${i * 1.7}s;transform-origin:${x}px ${H}px" fill="url(#grassG)" ` +
    `d="M${x - w} ${H}C${x - w} ${f(H - h * 0.5)} ${f(x + lean - 4)} ${f(top + h * 0.2)} ${f(x + lean)} ${f(top)}C${f(x + lean + 3)} ${f(top + h * 0.25)} ${x + w} ${f(H - h * 0.5)} ${x + w} ${H}Z"/>`
}).join('')

// Caustic net: wobbling soft rings scattered near the surface and on the sand.
const caustics = (() => {
  let out = ''
  let seed = 7
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280 }
  for (let i = 0; i < 34; i++) {
    const nearTop = i < 24
    const x = f(rnd() * W)
    const y = f(nearTop ? 40 + rnd() * 360 : H - 70 + rnd() * 60)
    const rx = f(nearTop ? 40 + rnd() * 60 : 30 + rnd() * 40)
    const ry = f(nearTop ? 22 + rnd() * 30 : 6 + rnd() * 6)
    out += `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}"/>`
  }
  return out
})()

export const SCENE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
<defs>
<linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="#bff6ff"/><stop offset=".08" stop-color="#5fe0f7"/><stop offset=".45" stop-color="#18a8e0"/><stop offset=".85" stop-color="#0a66b0"/><stop offset="1" stop-color="#0a5aa0"/>
</linearGradient>
<linearGradient id="rayG" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="#e8feff" stop-opacity=".55"/><stop offset=".6" stop-color="#bff4ff" stop-opacity=".16"/><stop offset="1" stop-color="#bff4ff" stop-opacity="0"/>
</linearGradient>
<linearGradient id="surfG" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="#f4feff"/><stop offset=".6" stop-color="#d9fbff" stop-opacity=".7"/><stop offset="1" stop-color="#bff6ff" stop-opacity="0"/>
</linearGradient>
<linearGradient id="sandG" x1="0" y1="0" x2="0" y2="1">
<stop offset="0" stop-color="#d9f4e6"/><stop offset="1" stop-color="#a9d6c4"/>
</linearGradient>
<linearGradient id="grassG" x1="0" y1="1" x2="1" y2="0">
<stop offset="0" stop-color="#16804a"/><stop offset=".55" stop-color="#3fbf5a"/><stop offset="1" stop-color="#a6f27a"/>
</linearGradient>
<radialGradient id="bubG" cx=".5" cy=".5" r=".5">
<stop offset="0" stop-color="#c9f7ff" stop-opacity=".08"/><stop offset=".8" stop-color="#c9f7ff" stop-opacity=".22"/><stop offset="1" stop-color="#ffffff" stop-opacity=".6"/>
</radialGradient>
<filter id="soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="14"/></filter>
<filter id="net" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter>
</defs>
<style>
.ray { fill: url(#rayG); filter: url(#soft); transform-origin: 50% 0; animation: sway ease-in-out infinite alternate; }
@keyframes sway { from { transform: skewX(-3deg); opacity: .65; } to { transform: skewX(3deg); opacity: 1; } }
.net { fill: #f2feff; fill-opacity: .16; filter: url(#net); animation: drift 30s ease-in-out infinite alternate; }
@keyframes drift { from { transform: translate(-24px, 0); opacity: .7; } to { transform: translate(24px, 10px); opacity: 1; } }
.bub { animation-timing-function: linear; animation-iteration-count: infinite; }
${bubbleKeys}
.blade { animation: wave ease-in-out infinite alternate; }
@keyframes wave { from { transform: rotate(-3deg); } to { transform: rotate(3deg); } }
@media (prefers-reduced-motion: reduce) { .ray, .net, .bub, .blade { animation: none; } }
</style>
<g>
<rect width="${W}" height="${H}" fill="url(#water)"/>
<path d="M0 0H${W}V46C1400 62 1250 30 1050 48S700 66 520 44 180 30 0 52Z" fill="url(#surfG)"/>
<g>${rays}</g>
<g class="net">${caustics}</g>
<path d="M0 ${H}V920C220 890 420 935 640 915S1040 880 1260 905 1480 925 ${W} 900V${H}Z" fill="url(#sandG)"/>
<g>${grass}</g>
<g>${bubbles}</g>
</g>
</svg>`
