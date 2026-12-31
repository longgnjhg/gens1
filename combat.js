import * as T from 'three'
import { group, mesh, pi, tau, ball, lit, glow, V, sin, cos, range, clamp } from './shapes.js'
import { height } from './world.js'

// The expanding inner disk reaches the rim on impact. Red marks are locked
// to a position when the attack starts, so moving out is always effective.
export function impactZone(scene) {
  const root = group(scene),
    floor = group(root)
  const mat = (color, opacity) =>
    new T.MeshBasicMaterial({
      color,
      opacity,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      depthTest: false,
    })
  const rim = mesh(floor, new T.RingGeometry(0.94, 1, 60), mat(0xff3a27, 0.86))
  const disc = mesh(floor, new T.CircleGeometry(0.94, 60), mat(0xff352c, 0.34))
  floor.rotation.x = -pi / 2
  const comet = mesh(root, new T.OctahedronGeometry(0.34), lit(0xffb64d))
  comet.scale.y = 1.65
  glow(comet, 0xff4034, 0, 0.14, 0, 2.65)
  for (let m of [rim, disc, comet]) {
    m.renderOrder = 4
    m.castShadow = false
  }
  root.visible = false
  return {
    root,
    radius: 0,
    aim(x, z, r, meteor) {
      const y = height(x, z)
      root.visible = true
      root.position.set(x, y + 0.095, z)
      floor.scale.setScalar(r)
      floor.quaternion.setFromUnitVectors(
        V(0, 0, 1),
        V(height(x - 1, z) - height(x + 1, z), 2, height(x, z - 1) - height(x, z + 1)).normalize(),
      )
      comet.visible = meteor
      this.radius = r
      this.charge(0)
    },
    charge(f) {
      disc.scale.setScalar(f)
      disc.material.opacity = 0.16 + f * 0.24
      comet.position.y = 0.28 + 7.8 * (1 - f * f)
      comet.rotation.y = f * 7
    },
    dispose() {
      scene.remove(root)
      for (const o of [rim, disc, comet]) {
        o.material.dispose()
        o.geometry.dispose()
      }
      comet.children[0].material.dispose()
    },
  }
}

// Reuse a single mesh pool for elemental spells, sword impacts and perfect dodges.
export function enchantments(scene) {
  const geo = new T.OctahedronGeometry(1)
  const body = new T.InstancedMesh(
    geo,
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.9, depthWrite: false }),
    320,
  )
  body.frustumCulled = false
  scene.add(body)
  let motes = [],
    dummy = new T.Object3D()
  const colors = [
    [0xffb111, 0xff5132, 0xffe570],
    [0x4adeff, 0x79a1ff, 0xd6ffff],
    [0x29f0b8, 0xffaccd, 0xcdffac],
    [0xffe299, 0xffffff, 0xffb853],
    [0xe7beff, 0x966dff, 0xd6a1ff],
  ]
  return {
    cast(p, element, count, r) {
      for (let i = 0; i < count; i++)
        motes.push({
          x: p.x,
          y: p.y,
          z: p.z,
          element,
          a: (tau * i) / count + range(-0.17, 0.17),
          r: r * range(0.4, 1),
          age: 0,
          life: range(0.48, 0.85),
          color: new T.Color(colors[element][i % 3]),
        })
      if (motes.length > 320) motes.splice(0, motes.length - 320)
    },
    step(dt) {
      let n = 0
      for (let m of motes) {
        m.age += dt
        let t = m.age / m.life
        if (t >= 1) continue
        let { x, y, z, element: e, a, r } = m,
          arc = sin(t * pi)
        const u = e === 1 ? 0.77 : 1 - (1 - t) ** 2
        a += e === 2 ? t * 4 : e === 0 ? t : 0
        const h = e === 1 ? arc * 0.8 : e === 3 ? 0.9 + arc * 0.74 : 0.23 + t * 2.36
        dummy.position.set(x + cos(a) * r * u, y + h, z + sin(a) * r * u)
        dummy.scale.set(0.065, e === 1 ? 0.98 : e === 2 ? 0.195 : 0.27, 0.075).multiplyScalar(arc)
        dummy.rotation.set(0, -a, e === 1 ? -0.32 : e === 2 ? 1.96 : -t * 1.2, 'YXZ')
        dummy.updateMatrix()
        body.setMatrixAt(n, dummy.matrix)
        body.setColorAt(n, m.color)
        motes[n++] = m
      }
      motes.length = body.count = n
      if (n) {
        body.instanceMatrix.needsUpdate = true
        body.instanceColor.needsUpdate = true
      }
    },
    clear() {
      body.count = motes.length = 0
    },
  }
}

// Translucent elemental crests are instanced. Each cast reuses the same
// geometry and material, including when several party members swap in.
export function crests(scene) {
  const crystals = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.76,
      depthWrite: false,
      side: T.DoubleSide,
    }),
    144,
  )
  crystals.count = 0
  crystals.frustumCulled = false
  scene.add(crystals)
  const unit = new T.Object3D()
  const shades = [
    [0xff6836, 0xffdc5f],
    [0x6adaff, 0xd0faff],
    [0x6cffcb, 0xffb6db],
    [0xb289ff, 0xffddff],
  ].map((pair) => pair.map((c) => new T.Color(c)))
  let casts = []
  return {
    clear() {
      casts = []
      crystals.count = 0
    },
    add(origin, element, burst) {
      if (casts.length === 4) casts.shift()
      casts.push({ p: origin.clone(), element, burst, t: 0 })
    },
    step(dt) {
      if (!casts.length && !crystals.count) return
      let count = 0
      for (const cast of casts) {
        const { p, element: k, burst } = cast
        const t = (cast.t += dt / (burst ? 1.12 : 0.77))
        if (t >= 1) continue
        const n = burst ? 36 : 22
        const size = burst ? 1.45 : 1
        for (let i = 0; i < n; i++) {
          const u = clamp(t * 1.33 - (i % 3) * 0.12, 0, 1)
          if (u <= 0 || u >= 1) continue
          const a = (tau * i) / n + u * [1.09, 0.085, 2.32, 0.46][k]
          const reach = size * (1.24 + (1 - (1 - u) ** 3) * (1.24 + 0.74 * (i % 3)))
          const wave = sin(pi * u)
          const h = size * wave * (0.45 + 0.2 * (i % 4))
          let y = h
          if (k === 0) {
            unit.scale.set(0.18 * h, 0.88 * h, 0.25 * h)
            unit.rotation.set(-0.18, a, -0.66, 'YXZ')
            y = h + u * 0.78
          } else if (k === 1) {
            unit.scale.set(0.28 * h, 1.61 * h, 0.27 * h)
            unit.rotation.set(0.41, a, 0, 'YXZ')
            y = 0.97 * h
          } else if (k === 2) {
            unit.scale.set(0.105 * h, 0.42 * h, 0.056 * h)
            unit.rotation.set(a, 0.53, a + u * 7)
            y = u * 2.62 + h * 0.7
          } else {
            unit.scale.set(0.042 * h, 2.62 * h, 0.096 * h)
            unit.rotation.set(0, a, 0.165 * sin(i * 11), 'YXZ')
            y = h * 2.4
          }
          unit.position.set(p.x + sin(a) * reach, p.y + y, p.z + cos(a) * reach)
          unit.updateMatrix()
          crystals.setMatrixAt(count, unit.matrix)
          crystals.setColorAt(count++, shades[k][i % 2])
        }
      }
      casts = casts.filter((c) => c.t < 1)
      crystals.count = count
      if (count) {
        crystals.instanceMatrix.needsUpdate = true
        crystals.instanceColor.needsUpdate = true
      }
    },
  }
}
