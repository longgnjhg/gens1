import * as T from 'three'
import { V, group, rod, box, ball, mesh, tube, bake, glow, lit, pi, tau, sin, cos } from './shapes.js'
import { makeHero } from './hero.js'

// Region coordinates are separated so that only the current landscape is rendered.
export const east = 500
export const harbor = { x: east, z: 32, name: 'Lantern Quay' }
export const rin = { x: east + 1.5, z: 22, name: 'Rin' }
export const pool = { x: east, z: -28, y: 1.2, r: 10.8, name: 'Mirror Lake' }
export const bells = [
  { x: east, z: 0, name: 'Flame', hero: 'Aria', tint: 0xff6327 },
  { x: east - 26, z: 0, name: 'Frost', hero: 'Kael', tint: 0x55d7ff },
  { x: east + 26, z: 0, name: 'Gale', hero: 'Lumi', tint: 0x4ce8ab },
]
const islands = [
  [0, 21, 9],
  [0, 0, 9.5],
  [-26, 0, 9.1],
  [26, 0, 9.1],
  [0, -28, 12.5],
]
const spans = [
  [0, 10.5, 6, 0],
  [-13, 0, 10, pi / 2],
  [13, 0, 10, pi / 2],
  [0, -13, 9, 0],
]
export function tideHeight(x, z) {
  x -= east
  if (Math.abs(x) <= 1.85 && z >= 26 && z <= 34) return 1.2
  for (const [a, b, length, angle] of spans) {
    const u = angle ? z - b : x - a,
      v = angle ? x - a : z - b
    if (Math.abs(u) < 1.77 && Math.abs(v) < length / 2) return 1.2 + 1.15 * cos((v * pi) / length) ** 2
  }
  return islands.some(([a, b, r]) => Math.hypot(a - x, b - z) < r - 0.14) ? 1.2 : -0.82
}
export function koyoGoal(data) {
  if (!data.rin) return rin
  return bells.find((b, i) => !data.bells.includes(i)) || pool
}
const scarlet = 0xd83421,
  navy = 0x263857,
  brass = 0xffbd50,
  plaster = 0xfff0d0,
  wood = 0x833530,
  fir = 0x235356
export function buildKoyo(scene) {
  const root = group(scene, east, 0, 0),
    land = group(root),
    buildings = group(root),
    mountains = group(root)
  let seed = 83
  const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const obstacles = []
  function roof(p, y, w, d) {
    // Curved eaves and a ceramic ridge.
    for (let k of [-1, 1]) {
      const half = group(p, 0, y, 0)
      half.rotation.y = k === -1 ? pi : 0
      for (let j = 0; j < 3; j++) {
        let z = d * (0.17 + j * 0.33),
          r = [0.66, 0.43, 0.11][j],
          v = [0.47, 0.16, 0.033][j] * d
        box(half, navy, 0, v, z, 2 * w, 0.12, 0.45 * d).rotation.x = r
        for (let i = -6; i <= 6; i++)
          box(half, 0x435b75, (i * w) / 6, v + 0.062, z, 0.064, 0.059, 0.42 * d).rotation.x = r
      }
      box(half, scarlet, 0, -0.074, d, w * 2.06, 0.15, 0.13)
      for (let side of [-1, 1])
        box(half, navy, side * w * 0.95, 0.15, d, 0.64, 0.15, 0.2).rotation.z = side * 0.34
    }
    box(p, navy, 0, d * 0.608, 0, w * 2.1, 0.21, 0.2)
    for (let k of [-1, 1]) ball(p, brass, w * k, d * 0.654, 0, 0.09, 0.24, 0.09)
  }
  function lantern(p, x, y, z, s = 1) {
    const b = group(p, x, y, z)
    b.scale.setScalar(s)
    tube(b, navy, 0, 0.44, 0, 0.013, 0.015, 0.52, 5)
    ball(b, 0xff712e, 0, 0, 0, 0.216, 0.316, 0.215, 1)
    for (let k of [-1, 1]) tube(b, wood, 0, k * 0.253, 0, 0.134, 0.134, 0.066)
    tube(b, brass, 0, -0.414, 0, 0.023, 0.059, 0.26)
    box(b, plaster, 0, 0, 0.205, 0.099, 0.178, 0.014).rotation.z = 0.68
  }
  function inn(x, z, a, floors = 1, s = 1, base = 1.2, backdrop = false) {
    let p = group(backdrop ? mountains : buildings, x, base, z)
    p.rotation.y = a
    p.scale.setScalar(s)
    if (!backdrop) obstacles.push([east + x, z, 2.21 * s])
    for (let i = 0; i < floors; i++) {
      const b = group(p, 0, 2.75 * i, 0)
      b.scale.set(1 - 0.1 * i, 1, 1 - 0.1 * i)
      box(b, plaster, 0, 1.43, 0, 4.2, 2.92, 3.36)
      for (let y of [0.2, 2.33, 2.66]) box(b, wood, 0, y, 0, 4.42, 0.166, 3.6)
      for (let k of [-1, 1]) {
        box(b, scarlet, 2.01 * k, 1.29, 0, 0.21, 2.68, 3.62)
        for (let j = -2; j <= 2; j++) {
          let g = group(b, j, 1.26, k * 1.71)
          box(g, wood, 0, 0, 0, 0.098, 2.58, 0.17)
          if (j === 2) continue
          box(g, j === 0 && i === 0 ? navy : 0xffc267, 0.49, 0, 0, 0.839, 1.38, 0.078)
          for (let v of [-0.7, 0, 0.7]) box(g, wood, 0.49, v, 0, 0.875, 0.063, 0.114)
          box(g, wood, 0.49, 0, 0, 0.046, 1.44, 0.112)
        }
        if (!i) lantern(b, 1.66 * k, 1.97, 2.09)
      }
      roof(b, 2.67, 2.69, 2.3)
    }
    if (floors > 1) tube(p, brass, 0, floors * 2.75 + 2.21, 0, 0.014, 0.23, 2.75)
  }
  function cherry(x, z, s) {
    const b = group(buildings, x, 1.05, z)
    b.scale.setScalar(s)
    obstacles.push([x + east, z, 0.34 * s])
    rod(b, 0x592d37, [0, 0, 0], [0.25, 1.95, 0], 0.33, 0.206)
    for (let j = 0; j < 7; j++) {
      const a = j * 2.4,
        u = j === 6 ? 0 : 1.25 * cos(a),
        v = j === 6 ? 0 : 1.25 * sin(a),
        h = j === 6 ? 4.62 : 2.76 + rnd()
      rod(b, 0x592d37, [0.2, 1.39, 0], [u, h, v], 0.151, 0.054)
      for (let k = 0; k < 6; k++) {
        let m = ball(
          b,
          [0xcd486e, 0xf76d94, 0xff96ab, 0xffa9be, 0xffc5d5, 0xffe0d7][k],
          u + rnd() - 0.5,
          h - 0.29 + k * 0.175,
          v + rnd() - 0.5,
          1.11 + rnd() * 0.31,
          0.61,
          1.19,
          k === 3 ? 1 : 0,
        )
        m.rotation.y = a + k
      }
    }
  }
  function gate(x, z, a = 0, s = 1) {
    const b = group(buildings, x, 1.2, z)
    b.rotation.y = a
    b.scale.setScalar(s)
    for (let k of [-1, 1]) {
      const u = 2.56 * k
      tube(b, scarlet, u, 2.34, 0, 0.188, 0.24, 4.76)
      for (let y of [0.36, 4.02]) tube(b, navy, u, y, 0, 0.275, 0.28, y < 1 ? 0.74 : 0.24)
      for (let y of [0.76, 3.91, 4.44]) tube(b, brass, u, y, 0, 0.26, 0.28, 0.097)
      box(b, navy, k * 3.25, 5.04, 0, 1.5, 0.255, 0.67).rotation.z = k * 0.17
      lantern(b, k * 1.99, 3.03, 0, 1.12)
    }
    box(b, scarlet, 0, 3.77, 0, 6.63, 0.264, 0.29)
    box(b, scarlet, 0, 4.64, 0, 7.39, 0.441, 0.55)
    box(b, navy, 0, 4.952, 0, 6.26, 0.27, 0.66)
    box(b, brass, 0, 4.09, 0.244, 0.77, 1.21, 0.21)
    box(b, navy, 0, 4.09, 0.366, 0.68, 1.11, 0.104)
    box(b, brass, 0, 4.09, 0.43, 0.384, 0.384, 0.06).rotation.z = pi / 4
  }
  for (let [x, z, r] of islands) {
    tube(land, 0x47607a, x, 0.32, z, r, r + 0.56, 1.34, 48)
    tube(land, 0xe3c593, x, 1.05, z, r, r + 0.06, 0.27, 48)
    tube(land, z === -28 ? 0x94c5c3 : 0x72b75c, x, 1.167, z, r - 0.15, r - 0.16, 0.064, 48)
    if (z !== -28) {
      tube(land, 0xe6cb9a, x, 1.192, z, 4.5, 4.5, 0.024, 40)
      for (let k = 0; k < 55; k++) {
        const a = rnd() * tau,
          rr = rnd() * (r - 4.5) + 4.4,
          u = x + cos(a) * rr,
          v = z + sin(a) * rr
        if (Math.abs(u) < 2.25 || Math.abs(v) < 2.25) continue
        ball(land, k % 2 ? 0x349367 : 0x84be52, u, 1.18, v, 0.54, 0.397, 0.49)
        for (let j = -1; j <= 1; j++)
          ball(land, k % 2 ? 0xffbdcf : 0xffedf2, u + j * 0.151, 1.55, v + rnd() * 0.21, 0.09)
      }
    } else {
      for (let d of [2, 3, 8.8, 10.7]) {
        const m = mesh(land, new T.RingGeometry(d - 0.15, d, 64), brass, x, 1.213, z)
        m.rotation.x = -pi / 2
      }
      for (let i = 0; i < 12; i++) {
        const a = (i * tau) / 12
        box(land, navy, x + 9.7 * cos(a), 1.206, z + 9.7 * sin(a), 0.76, 0.02, 0.76).rotation.y = pi / 4 + a
      }
    }
    for (let k = 0; k < 56; k++) {
      const a = (k * tau) / 56
      ball(land, 0x788091, x + r * cos(a), 0.31, z + r * sin(a), 0.65 + rnd(), 0.37 + rnd() * 0.66, 0.79)
    }
  }
  for (const [x, z, len, a] of spans) {
    const b = group(land, x, 0, z)
    b.rotation.y = a
    for (let i = 0; i < len * 3; i++) {
      const u = (i + 0.5) / 3 - len / 2,
        h = 1.2 + 1.15 * cos((u * pi) / len) ** 2
      box(b, i % 2 ? 0xb8613b : 0xc7754d, 0, h - 0.091, u, 3.7, 0.18, 0.352).rotation.x =
        ((1.15 * pi) / len) * sin((2 * u * pi) / len)
      for (let k of [-1, 1]) {
        const v = k * 1.787
        if (i % 4 === 0) {
          tube(b, scarlet, v, h + 0.36, u, 0.073, 0.09, 1.24)
          ball(b, brass, v, h + 1.02, u, 0.095)
        }
        for (let y of [0.37, 0.876])
          box(b, scarlet, v, h + y, u, 0.12, 0.124, 0.452).rotation.x =
            ((1.15 * pi) / len) * sin((2 * u * pi) / len)
      }
    }
  }
  for (let i = 0; i < 20; i++) {
    box(land, i % 2 ? 0xa76847 : 0xbc805b, 0, 1.114, 26.21 + i * 0.4, 3.82, 0.186, 0.392)
    if (!(i % 4))
      for (let k of [-1, 1]) {
        tube(land, wood, k * 1.85, 0.58, 26.2 + i * 0.4, 0.118, 0.146, 2.1)
        tube(land, brass, k * 1.85, 1.55, 26.2 + i * 0.4, 0.13, 0.132, 0.077)
      }
  }
  for (const [x, z, w, d] of [
    [0, 21, 3.68, 14.64],
    [0, 0, 3.48, 15.16],
    [0, 0, 15.15, 3.51],
    [24, 0, 11.09, 3.57],
    [-24, 0, 11.09, 3.57],
  ])
    box(land, 0xf1d5aa, x, 1.197, z, w, 0.021, d)
  gate(0, 26.4)
  gate(0, -7.15, 0, 0.88)
  gate(0, -39, 0, 1.42)
  for (let k of [-1, 1]) {
    inn(5.58 * k, 21.5, (-k * pi) / 2, k === -1 ? 2 : 1)
    cherry(k * 4.23, 25.66, 1.03)
    cherry(5.88 * k, 16.3, 1.18)
    cherry(5.24 * k, 4.83, 1.13)
    cherry(6.11 * k, -5.05, 1.41)
    inn(30 * k, -3.65, -k * 0.54, 3, 0.88)
    cherry(22 * k, 5.29, 1.31)
    cherry(29 * k, 5.27, 1.18)
    cherry(22 * k, -5.27, 1.08)
    for (let z of [15.1, 19, 23.29, 28.32]) {
      const post = group(buildings, k * 2.01, 1.2, z)
      tube(post, navy, 0, 1.04, 0, 0.056, 0.084, 2.11)
      box(post, wood, 0, 2.13, 0, 1.16, 0.085, 0.092)
      lantern(post, -k * 0.45, 1.64, 0, 0.88)
    }
    for (let i = 0; i < 4; i++) {
      const a = (i + 0.55) * 0.68
      const u = sin(a) * 11.86 * k,
        v = -28 + cos(a) * 11.86
      tube(buildings, navy, u, 2.26, v, 0.251, 0.41, 2.31)
      ball(buildings, brass, u, 3.74, v, 0.261, 0.69, 0.261)
    }
  }
  inn(-4.24, -4.47, 0.8, 4, 0.94)
  inn(5.8, -2.7, -0.75, 2, 0.75)
  for (let i = 0; i < 57; i++) {
    let a = (tau * i) / 57,
      r = rangeRadius(i),
      x = r * cos(a),
      z = r * sin(a),
      h = 4 + rnd() * 20,
      w = 4 + rnd() * 6
    if (z < 0 && Math.abs(x) < 13) h *= 0.34
    tube(mountains, i % 2 ? 0x42628a : 0x3e798a, x, h * 0.41, z, w * 0.56, w, h * 1.22, 8)
    ball(mountains, fir, x, h, z, w * 0.69, 1.62, w * 0.69)
    if (i % 4 === 0) inn(x, z, 0, 4, 1.27, h, true)
  }
  function rangeRadius(i) {
    return 58 + (i % 3) * 14 + rnd() * 10
  }
  // Three independent bronze bells with moving clappers.
  const shrines = bells.map(({ x, z, tint }, i) => {
    const bell = group(root, x - east, 1.2, z)
    for (let k of [-1, 1]) tube(buildings, wood, x - east + k * 1.42, 2.78, z, 0.128, 0.191, 3.31)
    const top = group(buildings, x - east, 4.44, z)
    roof(top, 0, 2.14, 1.06)
    const bellBody = group(bell, 0, 3.23, 0)
    rod(bellBody, brass, [0, 0.06, 0], [0, -1.1, 0], 0.062)
    tube(bellBody, 0x215565, 0, -1.19, 0, 0.38, 0.68, 1.24, 16)
    for (let y of [-0.66, -1.38, -1.78])
      tube(bellBody, brass, 0, y, 0, 0.31 - y * 0.246, 0.31 - y * 0.246, 0.095, 16)
    ball(bellBody, brass, 0, -2.11, 0, 0.18, 0.34, 0.18)
    bake(bellBody)
    const gem = mesh(bellBody, new T.OctahedronGeometry(0.25), lit(tint), 0, -1.14, 0.587)
    const halo = glow(bell, tint, 0, 2.04, 0.67, 2.83, 0.79)
    return { bellBody, gem, halo }
  })
  const host = makeHero(root, 3)
  host.root.position.set(rin.x - east, 1.2, rin.z)
  const petals = new T.BufferGeometry(),
    pv = []
  for (let i = 0; i < 480; i++) pv.push(rnd() * 44 - 22, rnd() * 10, rnd() * 44 - 22)
  petals.setAttribute('position', new T.Float32BufferAttribute(pv, 3))
  const flower = new T.Points(petals, new T.PointsMaterial({ color: 0xffbbcf, size: 0.077 }))
  root.add(flower)
  bake(land)
  const structures = bake(buildings),
    far = bake(mountains)
  far.castShadow = false
  const depth = { value: 5 }
  structures.material.onBeforeCompile = (s) => {
    s.uniforms.follow = depth
    s.fragmentShader =
      'uniform float follow;\n' +
      s.fragmentShader.replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
   if(vViewPosition.z < follow-.48 && (vViewPosition.z<follow*.46 || length(vViewPosition.xy)<vViewPosition.z*.38))discard;`,
      )
  }
  return {
    root,
    obstacles,
    update(t, camera, hero, data) {
      depth.value = camera.position.distanceTo(V(hero.x, hero.y + 1.57, hero.z))
      host.root.visible = !data.rin
      if (!data.rin) {
        host.root.rotation.y = Math.atan2(rin.x - hero.x, rin.z - hero.z)
        host.animate(t, 0, false, 0, false, 0, 0)
      }
      shrines.forEach(({ bellBody, gem, halo }, i) => {
        const hit = data.bells.includes(i)
        gem.material.color.set(hit ? 0xfff3bf : bells[i].tint)
        halo.material.opacity = hit ? 0.22 : 0.8
        bellBody.rotation.z = (hit ? 0.18 : 0.026) * sin(t * 3 + i)
      })
      flower.position.set(hero.x - east, -1, hero.z)
      flower.rotation.y = t * 0.067
      const v = petals.attributes.position
      for (let i = 0; i < v.count; i++) v.setY(i, 10 - ((i * 0.716 + t * 0.855) % 10))
      v.needsUpdate = true
      flower.frustumCulled = false
    },
  }
}
