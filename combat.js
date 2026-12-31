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
