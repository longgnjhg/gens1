// The Sun Court, a circular arena on the flying island above the aqueduct.
import * as T from 'three'
import {
  V,
  clamp,
  pi,
  tau,
  sin,
  cos,
  rand,
  range,
  pick,
  group,
  box,
  ball,
  rod,
  tube,
  mesh,
  loft,
  bake,
  lit,
  glow,
  tiles,
} from './shapes.js'
export const court = { x: -19, y: 16.3, z: -54, r: 10.45, name: 'Sun Court' }
const gilt = 0xf7ba59,
  brass = 0xb97a47,
  porcelain = 0xffefcc,
  ink = 0x293155,
  lapis = 0x2b67a0
function band(p, r, w, y, c, n = 80) {
  const m = mesh(p, new T.RingGeometry(r - w, r, n), c, 0, y, 0)
  m.rotation.x = -pi / 2
  return m
}
export function makeCourt(scene, tower) {
  const p = group(scene, court.x, court.y, court.z),
    deck = group(scene, court.x, court.y, court.z)
  tube(deck, ink, 0, -1.03, 0, 11.8, 10.5, 1.91, 48)
  tube(deck, gilt, 0, -0.24, 0, 11.87, 11.85, 0.16, 48)
  tube(deck, 0xe5cda5, 0, -0.086, 0, 11.83, 11.83, 0.17, 48)
  for (let [r, w, c] of [
    [11.75, 1.17, ink],
    [10.55, 0.15, gilt],
    [9.85, 0.03, brass],
    [8.25, 0.45, lapis],
    [7.77, 0.095, brass],
    [6.3, 0.04, brass],
    [3.77, 0.24, ink],
    [3.25, 0.09, gilt],
    [1.69, 1.69, lapis],
  ])
    band(deck, r, w, 0.012, c)
  for (let i = 0; i < 24; i++) {
    let b = group(deck)
    b.rotation.y = (i * tau) / 24
    box(b, brass, 0, 0.014, 6.89, 0.026, 0.009, 5.92)
    box(b, gilt, 0, 0.017, 8.03, 0.24, 0.024, 0.24).rotation.y = pi / 4
    if (i % 3 === 0) {
      for (let k of [-1, 1]) {
        rod(b, gilt, [0, 0.021, 7.41], [k * 1.29, 0.021, 3.66], 0.067, 0.069, 4)
        rod(b, porcelain, [0, 0.029, 3.12], [k * 0.74, 0.029, 0.44], 0.067, 0.112, 4)
      }
    }
    if (i % 2) continue
    let rail = group(p)
    rail.rotation.y = b.rotation.y
    let col = group(rail, 0, 0, 11.47)
    const h = cos(b.rotation.y) < -0.1 ? 6.35 : 0.65
    tube(col, porcelain, 0, h * 0.5, 0, 0.32, 0.5, h, 10)
    for (let y of [0.12, 0.47, h - 0.12, h + 0.14])
      tube(col, y === 0.47 || y === h - 0.12 ? gilt : ink, 0, y, 0, 0.57, 0.55, 0.24, 10)
    ball(col, gilt, 0, h + 0.71, 0, 0.34, 0.76, 0.34)
    if (h > 2) {
      rod(col, gilt, [-1.34, h - 0.36, -0.55], [1.34, h - 0.36, -0.55], 0.055)
      loft(
        col,
        0xa41e40,
        [
          [0, 1, -0.55, 0.001, 0.012],
          [0, 1.8, -0.55, 1, 0.06],
          [0, h - 0.36, -0.55, 1, 0.06],
        ],
        4,
      )
      for (let k of [-1, 1])
        box(col, gilt, 0, 3.68 + k * 0.44, -0.64, 1.02, 1.02, 0.07).rotation.z = pi * 0.25
      box(col, 0xba3050, 0, 3.68, -0.696, 0.78, 0.78, 0.07).rotation.z = pi * 0.25
      rod(col, ink, [0, h - 0.36, 0], [0, h - 0.36, -0.6], 0.12)
    }
  }
  for (let i = -3; i <= 3; i++) {
    let a = i * 0.452
    tower(
      p,
      15 * sin(a),
      -5.4,
      -15 * cos(a),
      i === 0 ? 2.32 : 1.61,
      i === 0 ? 19 : 13 - Math.abs(i),
      i % 2 ? lapis : ink,
    )
    if (i === 3) break
    const wall = group(p)
    wall.rotation.y = -(a + 0.226)
    box(wall, porcelain, 0, 0.42, -14.75, 6.9, 6, 1)
    box(wall, brass, 0, 3.44, -14.75, 6.9, 0.42, 1.35)
    for (let k = -3; k <= 3; k++) box(wall, porcelain, k, 3.93, -14.75, 0.59, 0.62, 1.08)
  }
  bake(deck)
  return bake(p)
}

export const caches = [
  { x: -4.5, z: 15.1, name: 'Banner Hill' },
  { x: 18, z: 5, name: 'Millpond' },
  { x: -11.5, z: -22.5, name: 'The Aqueduct' },
  { x: 3, z: -31.5, name: 'North Bluff' },
  { x: -30, z: -9, name: 'West Cape' },
]
export function treasure(scene, height) {
  return caches.map(({ x, z, name }, id) => {
    const root = group(scene, x, height(x, z) + 0.04, z)
    root.rotation.y = 0.35 * sin(id + 1)
    const body = group(root),
      lid = group(root, 0, 0.58, -0.38)
    for (let [o, y, h] of [
      [body, 0.29, 0.59],
      [lid, 0.14, 0.31],
    ]) {
      const v = o === body ? 0 : 0.38
      box(o, 0x7b3932, 0, y, v, 1.2, h, 0.76)
      for (let k of [-1, 1]) {
        box(o, brass, k * 0.49, y, v, 0.135, h + 0.046, 0.832)
        box(o, gilt, 0, y + k * h * 0.46, v, 1.24, 0.064, 0.795)
        ball(o, gilt, k * 0.49, y, v + 0.413, 0.045)
      }
    }
    box(body, ink, 0, 0.5, 0.421, 0.29, 0.285, 0.064).rotation.z = 0.785
    box(body, gilt, 0, 0.5, 0.47, 0.17, 0.17, 0.04).rotation.z = 0.785
    box(body, 0xffda4b, 0, 0.599, 0, 0.93, 0.04, 0.61)
    bake(body)
    bake(lid)
    const shine = glow(root, 0xffcd55, 0, 1.3, 0, 1.68)
    const spark = group(root, 0, 1.38, 0)
    for (let i = 0; i < 2; i++)
      ball(spark, lit(0xfff3ab), 0, 0, 0, 0.052, 0.242, 0.048).rotation.z = (i * pi) / 2
    return {
      id,
      root,
      name,
      position: root.position,
      update(time, open, dt) {
        lid.rotation.x = T.MathUtils.damp(lid.rotation.x, open ? -1.92 : 0, 10, dt)
        spark.visible = shine.visible = !open
        spark.rotation.y = time * 1.3
        spark.position.y = shine.position.y = 1.38 + 0.115 * sin(time * 2.74 + id)
      },
    }
  })
}

// A floating suit of armor with independent hands and a rotating solar halo.
export function sentinel(root) {
  const core = group(root),
    orbit = group(root, 0, 2.86, -0.63),
    hands = []
  const hot = 0xff5434
  const jewel = (p, x, y, z, w, h) => {
    let m = mesh(p, new T.OctahedronGeometry(w), hot, x, y, z)
    m.scale.y = h / w
  }
  for (let d of [1.18, 1.35]) mesh(orbit, new T.TorusGeometry(d, 0.048, 5, 48), gilt)
  for (let i = 0; i < 12; i++) {
    const a = group(orbit)
    a.rotation.z = (tau * i) / 12
    jewel(a, 0, 1.29, 0, 0.118, 0.24)
    rod(a, gilt, [0, 1.39, 0], [0, i % 2 ? 1.72 : 2, 0], 0.127, 0, 4)
  }
  loft(core, ink, [
    [0, 0.33, 0, 0.03],
    [0, 1, 0, 0.6, 0.36],
    [0, 1.43, 0, 0.45, 0.41],
    [0, 2.25, 0, 1.07, 0.58],
    [0, 2.55, 0, 0.31],
  ])
  for (let y of [1.05, 1.3]) tube(core, gilt, 0, y, 0, 0.58, 0.61, 0.12)
  for (let k of [-1, 1]) {
    const b = group(core, 0.49 * k, 2.1, 0)
    b.rotation.z = 0.48 * k
    ball(b, brass, 0, 0, 0.24, 0.59, 0.47, 0.45, 1)
    ball(b, porcelain, 0, 0.11, 0.25, 0.56, 0.43, 0.44, 1)
    rod(core, gilt, [0.33 * k, 2.91, 0], [0.72 * k, 3.79, -0.22], 0.163, 0, 5)
    loft(core, 0xad2441, [
      [0.76 * k, -0.16, -0.44, 0.01],
      [0.49 * k, 0.68, -0.48, 0.35, 0.07],
      [0.16 * k, 1.21, -0.33, 0.27, 0.133],
    ])
    const hand = group(root, 1.39 * k, 1.52, 0.2)
    hands.push(hand)
    ball(hand, ink, 0, 0, 0, 0.44, 0.63, 0.42, 1)
    tube(hand, porcelain, 0, 0.23, 0, 0.37, 0.49, 0.62, 7)
    for (let y of [-0.1, 0.46]) tube(hand, gilt, 0, y, 0, 0.48, 0.51, 0.139, 7)
    jewel(hand, 0, 0.22, 0.461, 0.137, 0.245)
    for (let j = -1; j <= 1; j++)
      rod(hand, gilt, [j * 0.189, -0.31, 0.24], [j * 0.165, -0.78, 0.31], 0.113, 0.035)
    bake(hand)
  }
  ball(core, ink, 0, 2.82, 0, 0.5, 0.534, 0.477, 1)
  tube(core, gilt, 0, 3.12, 0, 0.51, 0.48, 0.23, 8)
  box(core, hot, 0, 2.854, 0.474, 0.471, 0.096, 0.057)
  jewel(core, 0, 2.06, 0.751, 0.32, 0.49)
  jewel(core, 0, 3.36, 0.46, 0.174, 0.38)
  bake(core)
  bake(orbit)
  const aura = glow(root, 0xff7a26, 0, 2.16, 1, 2.1)
  return (t, charging, rage) => {
    orbit.rotation.z = t * (rage ? 0.87 : 0.32)
    aura.material.opacity = charging ? 1 : 0.56 + 0.19 * sin(4 * t)
    orbit.children[0].material.emissive.set(rage ? 0x732001 : 0x2e1400)
    hands.forEach((h, i) => {
      h.position.y = 1.5 + 0.21 * sin(t * 3 + i * 2) + (charging ? 0.97 : 0)
      h.rotation.z = (i ? 1 : -1) * (charging ? 1.14 : 0.14)
    })
  }
}

export const springs = [
  { x: -4.15, z: 24.9 },
  { x: 2, z: -3.9 },
  { x: -16.8, z: -16.1 },
  { x: 19, z: -23 },
]
export function windCurrents(scene, height) {
  const nodes = springs.map(({ x, z }) => {
    const y = height(x, z),
      p = group(scene, x, y, z),
      base = group(p)
    tube(base, ink, 0, -0.16, 0, 0.88, 0.9, 0.6, 12)
    tube(base, gilt, 0, 0.135, 0, 0.81, 0.86, 0.07, 12)
    tube(base, 0x187c94, 0, 0.176, 0, 0.74, 0.74, 0.045, 12)
    for (let i = 0; i < 8; i++) {
      let b = group(base)
      b.rotation.y = (tau * i) / 8
      box(b, porcelain, 0, 0.203, 0.523, 0.116, 0.026, 0.116).rotation.y = pi * 0.25
    }
    bake(base)
    const waves = group(p)
    const mat = new T.MeshBasicMaterial({
      color: 0x9fffee,
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.69,
      depthWrite: false,
    })
    for (let j = 0; j < 3; j++) {
      let spiral = new T.CatmullRomCurve3(
        Array.from({ length: 23 }, (_, i) => {
          const t = i / 22,
            a = t * 4.82 + j * 2.094,
            r = 0.82 - 0.46 * t
          return V(cos(a) * r, t * 2, sin(a) * r)
        }),
      )
      mesh(waves, new T.TubeGeometry(spiral, 26, 0.019, 4, false), mat).castShadow = false
    }
    const arrow = group(p)
    for (let k of [-1, 1])
      for (let i = 0; i < 2; i++)
        rod(arrow, lit(0xcafff5), [0.206 * k, i * 0.21, 0], [0, 0.21 + i * 0.21, 0], 0.043)
    glow(arrow, 0x4afce8, 0, 0.21, 0, 1.6, 0.84)
    return { p, waves, arrow }
  })
  return (time, yaw, hero) =>
    nodes.forEach(({ p, waves, arrow }) => {
      p.visible = p.position.distanceTo(hero) < 34
      waves.rotation.y = -time * 2.6
      waves.position.y = 0.18 + 0.12 * sin(time * 2.4)
      arrow.rotation.y = yaw
      arrow.position.y = 0.96 + 0.115 * sin(time * 3.74)
    })
}
