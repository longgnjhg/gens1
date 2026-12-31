import * as T from 'three'
import {
  V,
  pi,
  tau,
  sin,
  cos,
  rand,
  range,
  pick,
  ball,
  rod,
  mesh,
  group,
  bake,
  lit,
  glow,
  tiles,
} from './shapes.js'

// Leaf silhouettes in little fans catch the light at the edges of each crown.
export function foliage(scene, forest, cull) {
  const pos = [],
    colors = [],
    a = forest.geometry.attributes,
    c = new T.Color()
  for (let i = 0; i < a.position.count; i += 3) {
    c.fromBufferAttribute(a.color, i)
    if (!(c.g > c.r * 1.18 || (c.r > 0.65 && c.b > c.g * 0.92 && c.b > 0.16 && c.r > 1.22 * c.b))) continue
    const p = V().fromBufferAttribute(a.position, i),
      q = V().fromBufferAttribute(a.position, i + 1),
      r = V().fromBufferAttribute(a.position, i + 2)
    const n = Math.ceil(q.clone().sub(p).cross(r.clone().sub(p)).length() * 1.22)
    for (let k = 0; k < n; k++) {
      const u = rand(),
        v = rand() * (1 - u),
        s = range(0.093, 0.265)
      const anchor = p
        .clone()
        .multiplyScalar(u)
        .addScaledVector(q, v)
        .addScaledVector(r, 1 - u - v)
      for (let j = 0; j < 3; j++) {
        let ang = range(0, tau),
          x = cos(ang) * s,
          z = sin(ang) * s
        let start = anchor.clone().add(V(x * 0.12, -0.02, z * 0.12)),
          end = anchor.clone().add(V(x * 1.46, range(-0.62, 1.25) * s, z * 1.46))
        const tip = c.clone().multiplyScalar(range(1.08, 1.95))
        pos.push(
          ...start.toArray(),
          anchor.x + x * 0.65 - z * 0.48,
          anchor.y + s * 0.58,
          anchor.z + z * 0.65 + x * 0.48,
          ...end.toArray(),
        )
        colors.push(...c.toArray(), ...tip.toArray(), ...tip.toArray())
      }
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const surface = mesh(scene, g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
  surface.castShadow = false
  cull.push(tiles(surface, 10, 32))
  return surface.material
}
export function atmosphere(scene, dome, sun, skyLight, sea, blades, leaves) {
  let stars = new T.BufferGeometry(),
    sky = []
  for (let j = 0; j < 1400; j++) {
    let a = range(0, tau),
      y = range(0.06, 1),
      r = Math.sqrt(1 - y * y)
    sky.push(105 * r * cos(a), 105 * y, 105 * r * sin(a))
  }
  stars.setAttribute('position', new T.Float32BufferAttribute(sky, 3))
  const lights = new T.Points(
    stars,
    new T.PointsMaterial({ color: 0xfffbed, size: 0.25, transparent: true, fog: false, depthWrite: false }),
  )
  scene.add(lights)
  const flock = group(scene)
  const birds = []
  for (let i = 0; i < 8; i++) {
    const b = group(flock, i * 1.6, sin(i * 3) * 0.92, Math.abs(4 - i) * 2.42)
    birds.push(
      [-1, 1].map((k) => {
        const w = group(b)
        rod(w, 0x3c507c, [0, 0, 0], [0.37 * k, 0.15, 0], 0.047, 0.063, 4)
        rod(w, 0x3c507c, [0.37 * k, 0.15, 0], [0.81 * k, 0.04, 0.15], 0.062, 0.004, 4)
        bake(w).castShadow = false
        return w
      }),
    )
  }
  const tones = [
    [0xffffff, 0xfff2d9, 0xfffaff, 0xb8e4ff, 0xffffff, 0xf6fffa],
    [0xffaa83, 0xff8e4b, 0xf9b8cf, 0xffbeae, 0xeba575, 0xe199bf],
    [0x495990, 0x759aec, 0x7875bb, 0x273866, 0x495185, 0x293d74],
  ].map((a) => a.map((x) => new T.Color(x)))
  const targets = [
    dome.material.color,
    sun.color,
    skyLight.color,
    scene.fog.color,
    blades.color,
    sea.material.uniforms.tint.value,
  ]
  let last
  return (t, camera, mood, fast) => {
    if (last !== mood) {
      targets.forEach((c, j) => c.copy(tones[mood][j]))
      leaves.color.copy(blades.color).multiplyScalar(0.79)
      skyLight.groundColor.set([0xb5c6eb, 0xc28298, 0x49478e][mood])
      last = mood
    }
    lights.visible = mood === 2
    lights.position.copy(camera.position)
    lights.rotation.y = t * 0.004
    flock.visible = !fast
    flock.position.set(-5 + 22 * sin(t * 0.12), 17 + 1.6 * sin(t * 0.29), -18 + 15 * sin(t * 0.17))
    flock.rotation.y = 0.86 + 0.43 * cos(t * 0.12)
    birds.forEach((pair, i) =>
      pair.forEach((wing, j) => (wing.rotation.z = (j * 2 - 1) * (0.2 + 0.45 * sin(t * 4.5 + i * 0.97)))),
    )
  }
}

// Sol accompanies the party, drifting just over the left shoulder.
export function makeGuide(scene) {
  const g = group(scene),
    body = group(g),
    wings = []
  const teal = 0x237483
  ball(body, 0xffe292, 0, 0.018, 0, 0.132, 0.149, 0.116, 2)
  ball(body, teal, 0, 0.02, 0.06, 0.115, 0.094, 0.083, 2)
  for (let k of [-1, 1]) {
    ball(body, 0xffffff, k * 0.046, 0.035, 0.138, 0.015, 0.031, 0.012, 1)
    const wing = group(g, k * 0.079, 0.03, -0.025)
    rod(wing, 0xffcf66, [0, 0, 0], [k * 0.284, 0.205, 0], 0.055, 0.003, 5)
    ball(wing, 0x98fcff, 0.146 * k, 0.089, 0, 0.181, 0.051, 0.022, 1).rotation.z = k * 0.64
    ball(wing, 0x53dbe8, 0.118 * k, -0.021, 0, 0.126, 0.032, 0.019, 1).rotation.z = -k * 0.25
    bake(wing)
    wings.push(wing)
  }
  rod(body, 0xffc261, [0, -0.085, 0], [0, -0.273, 0], 0.078, 0.005)
  mesh(body, new T.TorusGeometry(0.105, 0.012, 6, 18), 0xffd272, 0, 0.218, 0).rotation.x = 1.24
  bake(body)
  glow(g, 0x67fffc, 0, 0, -0.07, 1.05, 0.57)
  let prev = -1
  const goal = V()
  return (t, dt, player, yaw, show) => {
    g.visible = show
    if (!show) {
      prev = -1
      return
    }
    let x = -0.99 + 0.086 * cos(1.82 * t),
      z = -0.36 + 0.23 * cos(1.14 * t)
    goal.set(
      player.x + cos(yaw) * x + sin(yaw) * z,
      player.y + 1.91 + 0.12 * sin(t * 2.44),
      player.z - sin(yaw) * x + cos(yaw) * z,
    )
    g.position.lerp(goal, prev < 0 || goal.distanceTo(g.position) > 4 ? 1 : 1 - Math.exp(-6 * dt))
    prev = t
    g.rotation.y = yaw + 0.24 * sin(t)
    g.rotation.z = 0.09 * sin(2.36 * t)
    wings.forEach((wing, j) => (wing.rotation.z = (j * 2 - 1) * 0.51 * sin(13 * t)))
  }
}
