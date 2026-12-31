import * as T from 'three'
import { V, pi, sin, cos, group, mesh, ball, rod, lit, bake, glow, range } from './shapes.js'

const jade = 0x10b9ba,
  azure = 0x176992,
  pearl = 0xfff7de,
  gold = 0xffbb42,
  deep = 0x152d50

export function dragon(root) {
  root.scale.setScalar(1.12)
  const head = group(root, 0, 2.4, 0),
    face = group(head)
  ball(face, jade, 0, 0, 0, 1.01, 0.86, 1.05, 2)
  ball(face, pearl, 0, -0.42, 0.71, 0.75, 0.386, 1.02, 2)
  ball(face, deep, 0, -0.35, 1.09, 0.64, 0.111, 0.76, 1)
  ball(face, jade, 0, -0.131, 1.05, 0.718, 0.34, 0.854, 2)
  ball(face, gold, 0, 0.63, 0.69, 0.189, 0.411, 0.177)
  for (let k of [-1, 1]) {
    ball(face, deep, k * 0.312, 0.06, 1.694, 0.086, 0.084, 0.148)
    ball(face, deep, k * 0.609, 0.138, 0.719, 0.328, 0.271, 0.29, 2)
    ball(face, gold, k * 0.609, 0.154, 0.79, 0.278, 0.237, 0.259, 2)
    ball(face, deep, k * 0.621, 0.167, 1.001, 0.055, 0.179, 0.043)
    ball(face, pearl, k * 0.552, 0.22, 1.063, 0.046)
    rod(face, pearl, [k * 0.257, 0.254, 0.991], [k * 1.33, 0.736, 0.18], 0.171, 0.004)
    rod(face, pearl, [k * 0.49, -0.22, 1.44], [k * 0.49, -0.571, 1.436], 0.106, 0.004)
    for (let i = 0; i < 7; i++) {
      let a = i * 0.46
      rod(
        face,
        i % 2 ? 0xa4faff : pearl,
        [k * 0.616, 0.62 * cos(a), 0.15],
        [k * (1.29 + 0.38 * sin(a)), 1.26 * cos(a) + 0.27, -1.051 + 0.39 * cos(i * 2)],
        0.315,
        0.013,
        6,
      )
    }
    const horn = [k * 0.99, 1.159, -0.686]
    rod(face, gold, [k * 0.461, 0.495, -0.294], horn, 0.224, 0.139)
    rod(face, gold, horn, [k * 1.08, 1.646, -1.5], 0.153, 0.008)
    rod(face, gold, horn, [k * 1.435, 1.692, -0.763], 0.14, 0.009)
    const curve = new T.CatmullRomCurve3([
      V(k * 0.451, -0.04, 1.68),
      V(k * 1.22, -0.218, 1.42),
      V(k * 2.185, 0.23, 1.076),
      V(k * 2.374, 0.794, 0.058),
      V(k * 1.987, 0.812, -0.331),
    ])
    mesh(face, new T.TubeGeometry(curve, 24, 0.034, 5, false), gold)
  }
  bake(face)
  const glint = glow(head, 0x59ffff, 0, 0.694, 0.95, 1.28)
  const segments = []
  for (let j = 0; j < 15; j++) {
    const p = group(root)
    let s = 0.89 - j * 0.048
    p.scale.setScalar(s)
    ball(p, azure, 0, 0, 0, 0.91, 0.95, 1.16, 1)
    ball(p, pearl, 0, -0.274, 0, 0.856, 0.754, 1.082, 1)
    ball(p, jade, 0, 0.24, 0, 0.897, 0.732, 1.21, 1)
    rod(p, j % 2 ? gold : pearl, [0, 0.64, 0], [0, 1.69, -0.766], 0.294, 0.016)
    for (let k of [-1, 1]) {
      rod(p, 0x57e4e3, [0.634 * k, 0.017, 0], [1.29 * k, 0.68, -1.18], 0.253, 0.009)
      if (j === 3 || j === 8) {
        rod(p, jade, [0.54 * k, 0, 0], [1.59 * k, -1, -0.27], 0.42, 0.29)
        rod(p, azure, [1.59 * k, -1, -0.27], [1.94 * k, -1.56, 0.56], 0.31, 0.23)
        for (let u = -1; u < 2; u++)
          rod(p, gold, [1.94 * k, -1.56, 0.56], [(1.94 + u * 0.43) * k, -1.87, 1.31], 0.179, 0.005)
      }
      if (j === 14)
        for (let u = 0; u < 4; u++)
          rod(p, u % 2 ? pearl : jade, [0, 0, 0], [k * (1 + u), 0.75 * u, -6 + u * 0.72], 0.712, 0.012)
    }
    bake(p)
    segments.push(p)
  }
  // Sample the spine with decreasing distances between joints toward the tail.
  const position = (d, t) =>
    V(
      (0.27 + d * 0.645) * sin(d * 0.34 - t * 1.26),
      2.16 + 0.34 * sin(d * 0.92 + t * 2) + 0.26 * d + 0.41 * sin(d * 0.91),
      -d * 0.74,
    )
  return (t, charge, rage) => {
    head.position.copy(position(0, t))
    head.position.y += charge ? 0.46 : 0.05
    head.rotation.x = 0.16 + 0.134 * sin(t * 3) - (charge ? 0.32 : 0)
    glint.material.opacity = charge ? 1 : 0.36
    glint.material.color.set(rage ? 0xff387f : 0x59ffff)
    let d = 0.39
    segments.forEach((p, i) => {
      d += 0.788 - i * 0.041
      p.position.copy(position(d, t))
      const v = position(d - 0.04, t)
        .sub(position(d + 0.04, t))
        .normalize()
      p.quaternion.setFromUnitVectors(V(0, 0, 1), v)
      p.children[0].material.emissive.set(rage ? 0x68225e : 0)
    })
  }
}

// A circular wave is dangerous only while the moving edge intersects the player.
export function waveEffect(scene) {
  const root = group(scene)
  const mat = new T.MeshBasicMaterial({
    color: 0x41dafa,
    transparent: true,
    opacity: 0.82,
    side: T.DoubleSide,
    depthWrite: false,
  })
  const wall = mesh(root, new T.CylinderGeometry(1, 0.977, 0.72, 96, 1, true), mat)
  wall.position.y = 0.35
  mesh(root, new T.TorusGeometry(1, 0.012, 6, 90), lit(0xd9ffff), 0, 0.711).rotation.x = pi / 2
  mesh(root, new T.RingGeometry(0.85, 1, 80), mat).rotation.x = -pi / 2
  root.traverse((m) => {
    m.castShadow = false
  })
  root.visible = false
  let distance = 0,
    hit = false
  return {
    root,
    launch(p) {
      root.position.copy(p)
      root.position.y += 0.046
      root.visible = true
      distance = 0.16
      hit = false
    },
    step(dt, player, onImpact) {
      if (!root.visible) return
      const old = distance
      distance += dt * 8.88
      root.scale.set(distance, 1, distance)
      const d = Math.hypot(player.x - root.position.x, player.z - root.position.z)
      if (!hit && d + 0.34 > old && d - 0.34 <= distance) {
        hit = true
        if (player.y - root.position.y < 0.66) onImpact()
      }
      if (distance >= 24) root.visible = false
    },
  }
}

export function makeBolt(scene) {
  const root = group(scene)
  const path = new T.BufferGeometry(),
    pts = new Float32Array(14 * 3)
  path.setAttribute('position', new T.BufferAttribute(pts, 3))
  const bolt = mesh(root, new T.CylinderGeometry(0.02, 0.02, 1, 4), lit(0xe4caff))
  const sparks = new T.Line(path, new T.LineBasicMaterial({ color: 0xb273ff }))
  root.add(sparks)
  const light = glow(root, 0xb87aff, 0, 0, 0, 1.51)
  bolt.castShadow = false
  sparks.frustumCulled = false
  root.visible = false
  let remaining = 0
  return {
    clear() {
      remaining = 0
      root.visible = false
    },
    cast(p, q) {
      root.visible = true
      remaining = 0.146
      const delta = q.clone().sub(p)
      bolt.position.lerpVectors(p, q, 0.5)
      bolt.scale.y = delta.length()
      bolt.quaternion.setFromUnitVectors(V(0, 1, 0), delta.normalize())
      light.position.copy(q)
      for (let i = 0; i < 14; i++) {
        let v = p.clone().lerp(q, i / 13)
        if (i && i < 13) v.add(V(range(-0.25, 0.25), range(-0.32, 0.32), range(-0.23, 0.23)))
        v.toArray(pts, i * 3)
      }
      path.attributes.position.needsUpdate = true
    },
    step(dt) {
      remaining -= dt
      root.visible = remaining > 0
    },
  }
}

// Enchanted fox masks guard the three shrines.
export function mask(g, accent) {
  ball(g, deep, 0, 0.93, 0, 0.773, 0.67, 0.51, 1)
  ball(g, pearl, 0, 0.97, 0.27, 0.714, 0.678, 0.46, 2)
  for (const k of [-1, 1]) {
    rod(g, pearl, [k * 0.436, 1.28, 0.24], [k * 0.714, 1.982, 0.13], 0.274, 0.02, 4)
    rod(g, accent, [k * 0.436, 1.36, 0.39], [k * 0.651, 1.837, 0.29], 0.148, 0.02, 4)
    ball(g, deep, k * 0.311, 1.018, 0.659, 0.205, 0.088, 0.047, 1).rotation.z = k * 0.44
    ball(g, accent, k * 0.31, 1.022, 0.703, 0.096, 0.049, 0.027)
    rod(g, accent, [k * 0.242, 0.72, 0.653], [k * 0.542, 0.867, 0.51], 0.059, 0.046)
    for (let i = 0; i < 3; i++) {
      rod(
        g,
        i === 1 ? pearl : accent,
        [0, 0.53, -0.24],
        [k * (1.18 - i * 0.22), 1.67 - i * 0.57, -0.87],
        0.263,
        0.01,
      )
    }
  }
  ball(g, deep, 0, 0.714, 0.743, 0.086, 0.063, 0.063)
  ball(g, gold, 0, 0.215, 0, 0.204, 0.211, 0.162)
  ball(g, accent, 0, 1.375, 0.632, 0.113, 0.221, 0.063)
}
