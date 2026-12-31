import * as T from 'three'
export const pi = Math.PI,
  tau = pi * 2,
  sin = Math.sin,
  cos = Math.cos,
  V = (...a) => new T.Vector3(...a)
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
let seed = 555
export const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
export const range = (a, b) => a + (b - a) * rand(),
  pick = (a) => a[Math.floor(rand() * a.length)]
export function group(p, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  p.add(g)
  return g
}
const colors = new Map(),
  shapes = new Map()
function geom(k, f) {
  if (!shapes.has(k)) shapes.set(k, f())
  return shapes.get(k)
}
export function material(c) {
  if (typeof c === 'object' && c.isMaterial) return c
  if (!colors.has(c)) colors.set(c, new T.MeshLambertMaterial({ color: c, side: T.DoubleSide }))
  return colors.get(c)
}
export const lit = (c) => new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })
export function mesh(p, geo, c, x = 0, y = 0, z = 0) {
  let m = new T.Mesh(geo, material(c))
  m.position.set(x, y, z)
  m.castShadow = m.receiveShadow = true
  p.add(m)
  return m
}
export function box(p, c, x, y, z, w, h, d) {
  let m = mesh(
    p,
    geom('b', () => new T.BoxGeometry()),
    c,
    x,
    y,
    z,
  )
  m.scale.set(w, h, d)
  return m
}
export function ball(p, c, x, y, z, w, h = w, d = w, l = 0) {
  let m = mesh(
    p,
    geom('s' + l, () => new T.IcosahedronGeometry(1, l)),
    c,
    x,
    y,
    z,
  )
  m.scale.set(w, h, d)
  return m
}
export function tube(p, c, x, y, z, rt, rb, h, n = 10) {
  let k = rt / rb,
    m = mesh(
      p,
      geom(k + ':' + n, () => new T.CylinderGeometry(k, 1, 1, n)),
      c,
      x,
      y,
      z,
    )
  m.scale.set(rb, h, rb)
  return m
}
export function rod(p, c, a, b, r, t = r, n = 8) {
  let v = V(...b).sub(V(...a)),
    m = tube(
      p,
      c,
      ...V(...a)
        .addScaledVector(v, 0.5)
        .toArray(),
      t,
      r,
      v.length(),
      n,
    )
  m.quaternion.setFromUnitVectors(V(0, 1, 0), v.normalize())
  return m
}
// Loft closed cross sections along a curve. Each section has a center and two radii.
export function loft(p, c, sections, n = 10) {
  let pos = [],
    ind = []
  sections.forEach(([x, y, z, w, d = w, rot = 0], j) => {
    for (let i = 0; i < n; i++) {
      let a = (tau * i) / n,
        u = w * cos(a),
        v = d * sin(a)
      pos.push(x + u * cos(rot) - v * sin(rot), y, z + v * cos(rot) + u * sin(rot))
      if (j) {
        let k = j * n + i,
          l = j * n + ((i + 1) % n)
        ind.push(k - n, k, l, l, l - n, k - n)
      }
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(ind)
  g.computeVertexNormals()
  return mesh(p, g, c)
}
// Combine static, opaque parts into a single draw call, retaining local pivots for animation.
export function bake(parent) {
  parent.updateWorldMatrix(true, true)
  const inv = parent.matrixWorld.clone().invert(),
    mat = new T.Matrix4(),
    norm = new T.Matrix3(),
    v = V()
  let count = 0,
    idx = 0
  parent.traverse((o) => {
    if (o.isMesh) {
      count += o.geometry.attributes.position.count
      idx += o.geometry.index?.count || o.geometry.attributes.position.count
    }
  })
  if (!count) return
  const pos = new Float32Array(count * 3),
    rgb = new Float32Array(count * 3),
    ns = new Float32Array(count * 3),
    indices = new Uint32Array(idx)
  let start = 0,
    j = 0
  parent.traverse((o) => {
    if (!o.isMesh) return
    mat.multiplyMatrices(inv, o.matrixWorld)
    norm.getNormalMatrix(mat)
    let g = o.geometry,
      a = g.attributes
    for (let i = 0; i < a.position.count; i++) {
      const off = (start + i) * 3
      v.fromBufferAttribute(a.position, i).applyMatrix4(mat).toArray(pos, off)
      v.fromBufferAttribute(a.normal, i).applyNormalMatrix(norm).toArray(ns, off)
      if (a.color) v.fromBufferAttribute(a.color, i).toArray(rgb, off)
      else o.material.color.toArray(rgb, off)
    }
    for (let i = 0; i < (g.index?.count || a.position.count); i++)
      indices[j++] = start + (g.index ? g.index.array[i] : i)
    start += a.position.count
  })
  parent.clear()
  let g = new T.BufferGeometry()
  for (let [k, b] of Object.entries({ position: pos, normal: ns, color: rgb }))
    g.setAttribute(k, new T.BufferAttribute(b, 3))
  g.setIndex(new T.BufferAttribute(indices, 1))
  return mesh(parent, g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }))
}
let glowMap
export function glow(p, c, x, y, z, s, opacity = 0.7) {
  if (!glowMap) {
    let el = document.createElement('canvas')
    el.width = el.height = 128
    let ctx = el.getContext('2d')
    let r = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
    for (let [u, a] of [
      [0, 1],
      [0.12, 0.62],
      [0.35, 0.26],
      [0.69, 0.07],
      [1, 0],
    ])
      r.addColorStop(u, 'rgba(255,255,255,' + a + ')')
    ctx.fillStyle = r
    ctx.fillRect(0, 0, 128, 128)
    glowMap = new T.CanvasTexture(el)
  }
  let m = new T.Sprite(
    new T.SpriteMaterial({
      map: glowMap,
      color: c,
      transparent: true,
      opacity,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  m.scale.set(s, s, 1)
  m.position.set(x, y, z)
  p.add(m)
  return m
}

// Group the static scenery by ground tile for frustum culling. Buffers are
// shared across tiles. Keep blade vertex indices intact for the wind shader.
export function tiles(m, size, maxDistance = Infinity) {
  const geo = m.geometry,
    a = geo.attributes.position,
    idx = geo.index?.array
  const cells = new Map(),
    out = []
  for (let i = 0; i < (idx?.length || a.count); i += 3) {
    let k = idx ? idx[i] : i,
      x = Math.floor(a.getX(k) / size),
      z = Math.floor(a.getZ(k) / size),
      id = x * 1000 + z
    if (!cells.has(id)) cells.set(id, [])
    cells.get(id).push(k, idx ? idx[i + 1] : i + 1, idx ? idx[i + 2] : i + 2)
  }
  for (let indices of cells.values()) {
    const g = new T.BufferGeometry(),
      bounds = new T.Box3(),
      v = V()
    g.attributes = geo.attributes
    g.setIndex(indices)
    for (let i of indices) bounds.expandByPoint(v.fromBufferAttribute(a, i))
    g.boundingSphere = bounds.getBoundingSphere(new T.Sphere())
    const tile = new T.Mesh(g, m.material)
    tile.castShadow = m.castShadow
    tile.receiveShadow = m.receiveShadow
    m.parent.add(tile)
    out.push(tile)
  }
  m.removeFromParent()
  return (hero, fast) => {
    for (let tile of out) {
      const s = tile.geometry.boundingSphere
      tile.visible = s.center.distanceTo(hero) < s.radius + maxDistance * (fast ? 0.51 : 1)
    }
  }
}
