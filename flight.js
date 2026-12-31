import * as T from 'three'
import { V, group, rod, mesh, ball, bake, glow, clamp, sin, cos, tau, pi } from './shapes.js'
import { east } from './koyo.js'

// The splines pass above recognizable landmarks. Arc-length sampling keeps
// the glider's speed independent of the spacing between control points.
const routes = [
  [
    [5, 17, 53],
    [-1, 18, 22],
    [-8, 22, -16],
    [-5, 28, -44],
    [14, 25, -58],
    [39, 18, -39],
    [47, 14, -9],
    [36, 19, 21],
    [9, 23, 39],
    [-21, 17, 32],
    [-39, 18, 4],
    [-34, 26, -26],
    [-13, 39, -55],
  ],
  [
    [0, 13, 44],
    [9, 15, 23],
    [30, 14, 11],
    [40, 12, -8],
    [24, 17, -31],
    [2, 15, -42],
    [-18, 11, -27],
    [-38, 13, -13],
    [-41, 15, 11],
    [-20, 19, 25],
    [4, 23, 13],
    [14, 21, -4],
    [0, 17, -27],
    [-13, 22, -40],
  ],
]
const slalom = [
  [
    [0, 0],
    [-3, 1],
    [-4, 2],
    [0, 0],
    [3, -1],
    [4, 1],
    [1, 3],
    [-3, 0],
    [-4, -2],
    [0, -2],
    [4, 1],
    [2, 3],
    [-3, 0],
    [0, 0],
  ],
  [
    [0, 1],
    [3, -2],
    [4, 2],
    [-2, 3],
    [-4, -2],
    [1, -3],
    [4, 1],
    [0, 3],
    [-4, 0],
    [-2, -3],
    [3, 1],
    [4, -2],
    [-3, 1],
    [0, 0],
  ],
]
export const tracks = ['Citadel Circuit', 'Lantern Chase']
export const gateCount = 14
export const medals = (n) => Number(n >= 4) + Number(n >= 8) + Number(n >= 12)
export function raceTime(seconds) {
  if (!seconds) return '—'
  const hundredths = Math.round(100 * seconds)
  return (
    Math.floor(hundredths / 6000) +
    ':' +
    String(Math.floor(hundredths / 100) % 60).padStart(2, '0') +
    '.' +
    String(hundredths % 100).padStart(2, '0')
  )
}
const sky = 0x51fff6,
  gold = 0xffb739,
  pearl = 0xfff1bd,
  navy = 0x214074
const up = V(0, 1, 0)
function basis(curve, d) {
  const point = curve.getPointAt(clamp(d, 0, 1))
  const forward = curve.getTangentAt(clamp(d, 0, 1)).normalize()
  const right = forward.clone().cross(up).normalize()
  const vertical = right.clone().cross(forward)
  return { point, forward, right, vertical }
}
// One shared gate mesh. Scoring uses the same cross section and radius as the art.
function arch(root) {
  const frame = group(root)
  for (let [r, s, c] of [
    [3, 0.12, gold],
    [3.27, 0.055, pearl],
    [3.37, 0.052, navy],
  ])
    mesh(frame, new T.TorusGeometry(r, s, 6, 64), c)
  for (let i = 0; i < 12; i++) {
    const p = group(frame)
    p.rotation.z = (tau * i) / 12
    const len = i % 3 === 0 ? 0.66 : 0.27
    ball(p, navy, 0, 3.23, 0, 0.25, len, 0.156)
    ball(p, gold, 0, 3.24, 0.06, 0.2, len * 0.84, 0.141)
    ball(p, sky, 0, 3.24, 0.16, 0.1, len * 0.53, 0.081)
  }
  for (const k of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const y = 1 - i * 0.43
      rod(frame, pearl, [k * 3.19, y * 0.54, 0], [k * (5.2 - i * 0.42), y + 0.65, 0], 0.211, 0.005, 5)
      rod(frame, gold, [k * 3.21, y * 0.54 - 0.06, 0], [k * (5.2 - i * 0.42), y + 0.53, 0], 0.108, 0.003, 4)
    }
  }
  const solid = bake(frame)
  solid.castShadow = false
  return solid
}
function course(scene) {
  const root = group(scene),
    model = arch(root)
  model.parent.remove(model)
  const glowBand = new T.TorusGeometry(2.84, 0.064, 6, 64)
  const gates = Array.from({ length: gateCount }, () => {
    const g = group(root)
    g.add(model.clone())
    const band = mesh(g, glowBand, new T.MeshBasicMaterial({ color: sky }))
    band.castShadow = false
    const gem = glow(g, sky, 0, 0, 0, 3, 0.7)
    const center = mesh(g, new T.OctahedronGeometry(0.4), new T.MeshBasicMaterial({ color: 0xfffce2 }))
    center.scale.set(0.65, 1.42, 0.65)
    center.castShadow = false
    return { g, band, gem, center }
  })
  const lines = new T.BufferGeometry(),
    coords = new T.BufferAttribute(new Float32Array(44 * 6), 3)
  lines.setAttribute('position', coords)
  const streaks = new T.LineSegments(
    lines,
    new T.LineBasicMaterial({ transparent: true, opacity: 0.63, depthWrite: false, color: 0xfffada }),
  )
  streaks.frustumCulled = false
  root.add(streaks)
  return { root, gates, streaks, coords }
}
let scenery
export function beginFlight(scene, index) {
  scenery ??= course(scene)
  const { root, gates, streaks, coords } = scenery
  root.visible = true
  const curve = new T.CatmullRomCurve3(routes[index].map(([x, y, z]) => V(x + (index ? east : 0), y, z)))
  curve.arcLengthDivisions = 640
  const length = curve.getLength()
  gates.forEach(({ g }, i) => {
    const [u, v] = slalom[index][i]
    const { point, forward, right, vertical } = basis(curve, (i + 1) / (gates.length + 0.5))
    g.position.copy(point).addScaledVector(right, u).addScaledVector(vertical, v)
    g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(right, vertical, forward.negate()))
    g.visible = i < 3
  })
  const state = {
    index,
    x: 0,
    y: 0,
    speed: 0,
    elapsed: 0,
    countdown: 2.6,
    progress: 0,
    next: 0,
    hits: 0,
    boost: 0,
    energy: 1,
    bank: 0,
    done: false,
    results: [],
    notice: '',
    until: 0,
  }
  const race = {
    state,
    get target() {
      return slalom[index][state.next]
    },
    close() {
      root.visible = false
    },
    boost() {
      if (state.countdown > 0 || state.boost > 0 || state.energy < 1 || state.done) return false
      state.energy = 0
      state.boost = 1.55
      return true
    },
    step(dt, dx, dy, onGate) {
      const s = state
      if (s.done) return
      s.countdown = Math.max(0, s.countdown - dt)
      if (s.countdown) return
      s.elapsed += dt
      s.boost = Math.max(0, s.boost - dt)
      s.speed = T.MathUtils.damp(s.speed, s.boost > 0 ? 19 : 11.4, 4, dt)
      s.progress = Math.min(1, s.progress + (s.speed * dt) / length)
      s.bank = T.MathUtils.damp(s.bank, -clamp(dx, -1, 1) * 0.51, 6, dt)
      s.x = clamp(s.x + clamp(dx, -1, 1) * dt * 7, -5.6, 5.6)
      s.y = clamp(s.y + clamp(dy, -1, 1) * dt * 6, -3.9, 3.9)
      if (s.next < gateCount && s.progress >= (s.next + 1) / (gateCount + 0.5)) {
        const [x, y] = race.target
        const d = Math.hypot(x - s.x, y - s.y),
          pass = d <= 3
        s.results.push(pass)
        if (pass) {
          s.hits++
          s.energy = Math.min(1, s.energy + (d < 1.2 ? 0.51 : 0.34))
        }
        s.next++
        s.notice = pass ? (d < 1.2 ? 'Perfect' : 'Through!') : 'Miss  +2s'
        s.until = s.elapsed + 0.83
        onGate(pass, d < 1.2)
      }
      if (s.progress >= 1) {
        s.done = true
        s.score = Math.round((s.elapsed + (gateCount - s.hits) * 2) * 100) / 100
      }
    },
    draw(player, camera, hero, t, dragon) {
      const s = state
      const { point, forward, right, vertical } = basis(curve, s.progress)
      player
        .copy(point)
        .addScaledVector(right, s.x)
        .addScaledVector(vertical, s.y + 0.1 * sin(t * 3))
      hero.root.position.copy(player)
      const future = curve.getTangentAt(Math.min(1, s.progress + 0.021))
      const look = forward.clone().lerp(future, 0.43).normalize()
      const angle = Math.atan2(-forward.x, -forward.z)
      hero.root.rotation.set(Math.asin(forward.y), angle, s.bank, 'YXZ')
      hero.animate(t, 0.32, true, 0, true, 0, 0, dragon)
      const distance = 8.3 * Math.max(1, Math.min(1.85, 0.95 / camera.aspect))
      camera.position
        .copy(player)
        .addScaledVector(look, -distance)
        .addScaledVector(vertical, 1.34 + distance * 0.31)
      camera.up.copy(up)
      camera.lookAt(player.clone().addScaledVector(vertical, 1.1 + distance * 0.141))
      camera.rotateZ(s.bank * 0.14)
      camera.updateMatrixWorld()
      for (let i = 0; i < gates.length; i++) {
        const { g, band, gem, center } = gates[i]
        g.visible = i >= s.next - 1 && i <= s.next + 2
        if (!g.visible) continue
        const current = i === s.next
        gem.visible = center.visible = i >= s.next
        band.material.color.set(i < s.next ? (s.results[i] ? sky : 0xff6471) : current ? sky : 0xffe991)
        center.rotation.y = t * 3
        gem.material.opacity = current ? 0.66 + 0.22 * cos(t * 5) : 0.24
        center.scale.y = current ? 1.52 + 0.24 * sin(t * 4) : 0.8
      }
      streaks.visible = s.speed > 4
      streaks.material.opacity = s.boost ? 0.78 : 0.24
      for (let i = 0; i < 44; i++) {
        const a = i * 2.4,
          r = 3 + (i % 7) * 0.56,
          d = 27 - ((s.progress * length * 1.4 + i * 1.43) % 34)
        const p = player
          .clone()
          .addScaledVector(right, r * cos(a))
          .addScaledVector(vertical, 1 + r * sin(a))
          .addScaledVector(forward, d)
        coords.setXYZ(i * 2, p.x, p.y, p.z)
        p.addScaledVector(forward, s.boost ? 2.7 : 0.78)
        coords.setXYZ(i * 2 + 1, p.x, p.y, p.z)
      }
      coords.needsUpdate = true
    },
  }
  return race
}

// A sky whale follows the outer edge of each island.
export function skyWhale(scene) {
  const p = group(scene),
    body = group(p),
    tail = group(p, -3, 0.15, 0),
    fins = []
  const indigo = 0x25529c,
    opal = 0x75deea,
    blue = 0x387fcd
  ball(body, indigo, 0.73, 0.22, 0, 3.24, 1.23, 1.21, 2)
  ball(body, pearl, 0.92, -0.32, 0, 3.01, 0.89, 1.095, 2)
  ball(body, blue, 1, 0.41, 0, 2.94, 1.12, 1.19, 2)
  rod(body, indigo, [-0.91, 0.25, 0], [-3.55, 0.09, 0], 1.05, 0.47, 12)
  rod(body, pearl, [-0.93, -0.38, 0], [-3.44, -0.11, 0], 0.59, 0.295, 10)
  rod(body, indigo, [0.02, 1.19, 0], [-1.33, 1.89, 0], 0.41, 0.013)
  rod(tail, indigo, [0, 0, 0], [-2.57, 0.66, 0], 0.61, 0.21)
  for (const k of [-1, 1]) {
    ball(body, navy, 2.58, 0.01, 0.978 * k, 0.173)
    ball(body, pearl, 2.61, 0.035, 1.092 * k, 0.064)
    for (let i = 0; i < 6; i++)
      ball(
        body,
        opal,
        1.9 - i * 0.72,
        0.45 + 0.14 * sin(i * 1.3),
        k * (1.195 - 0.031 * (i - 1) ** 2),
        0.102,
        0.17,
        0.093,
      )
    for (let i = 0; i < 3; i++)
      rod(
        tail,
        i === 0 ? gold : opal,
        [-2.23, 0.57, 0],
        [-3.63 + i * 0.56, 1.59 - i * 0.28, k * (2.07 - i * 0.38)],
        0.39,
        0.025,
      )
    const fin = group(p, 1.07, -0.22, k * 0.99)
    for (let i = 0; i < 4; i++)
      rod(
        fin,
        i === 0 ? pearl : opal,
        [0, 0, 0],
        [-1.17 - i * 0.41, -0.4 - i * 0.15, k * (3.13 - i * 0.52)],
        0.38,
        0.02,
      )
    bake(fin)
    fins.push(fin)
  }
  bake(body)
  bake(tail)
  p.traverse((m) => {
    m.castShadow = false
  })
  return (t, koyo) => {
    p.position.set(
      (koyo ? east : 0) + 11.4 + 7.3 * sin(t * 0.147),
      13.9 + 1.63 * sin(t * 0.48),
      koyo ? -49 : -26 - 4 * cos(t * 0.147),
    )
    p.rotation.set(0.24, 0.41 * cos(t * 0.088), 0.085 * cos(t * 0.48))
    p.scale.setScalar(1.19)
    tail.rotation.z = 0.34 * sin(t * 1.12)
    fins.forEach((fin, i) => (fin.rotation.x = (i * 2 - 1) * (0.41 * sin(t * 1.3) + 0.07)))
  }
}
