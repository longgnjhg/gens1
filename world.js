import { east, tideHeight } from './koyo.js'
import { court, makeCourt } from './aster.js'
import { atmosphere, foliage } from './atmosphere.js'
import * as T from 'three'
import sky from './assets/sky.webp'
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
export const path = (z) => 0.21 * (26 - z) + 2.4 * sin((26 - z) * 0.29)
export const sites = [
  { x: path(0), z: 0, name: 'Windrise' },
  { x: -22, z: -17, name: 'Moonwell' },
  { x: 24, z: -26, name: 'Sunwatch' },
]
const smooth = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))
export function height(x, z) {
  if (x > east / 2) return tideHeight(x, z)
  if (z < -41 && Math.hypot(x - court.x, z - court.z) < 12.8) return court.y
  return terrainHeight(x, z)
}
function terrainHeight(x, z) {
  const r = Math.hypot(x, z * 0.94) + 2 * sin(x * 0.39 + z * 0.08) + 1.6 * cos(z * 0.36)
  return (
    2.1 +
    0.55 * sin(x * 0.26 + z * 0.19) +
    0.38 * cos(z * 0.45 - x * 0.12) +
    0.2 * cos(x * 0.61) * sin(z * 0.37) +
    6 * smooth((z - 4) / 21) +
    2.6 * smooth((x - 9) / 14) +
    1.8 * cos(x * 0.15) * smooth((-z - 9) / 14) -
    14 * smooth((r - 36) / 10) -
    9 * smooth((-x + z * 0.26 - 12) / 12) * smooth((z + 13) / 20)
  )
}
export function road(x, z) {
  let d = Math.abs(x - path(z))
  if (z < 0)
    d = Math.min(
      Math.abs(x - 6 - z * 1.62 - 2 * sin(z * 0.35)),
      Math.abs(x - 6 + z * 0.73 + 1.6 * sin(z * 0.29)),
    )
  if ((z < -17 && x < 0) || z < -26) d += Math.max(0, -z - (x < 0 ? 17 : 26))
  for (let s of sites) d = Math.min(d, Math.hypot(s.x - x, s.z - z) - 1.7)
  return d + 0.14 * sin(z * 2.5 + x * 1.8) + 0.11 * cos(z * 4 - x * 3)
}
export const trees = [],
  blocks = []
export function buildWorld(scene) {
  scene.background = new T.Color(0xa4e6ff)
  scene.fog = new T.FogExp2(0xade5ff, 0.012)
  const cull = []
  const skyMap = new T.TextureLoader().load(sky)
  skyMap.colorSpace = T.SRGBColorSpace
  skyMap.wrapS = T.MirroredRepeatWrapping
  const sphere = new T.SphereGeometry(260, 70, 48)
  const uv = sphere.attributes.uv
  for (let j = 0; j < uv.count; j++)
    uv.setXY(j, (uv.getX(j) - 0.75) * 2 + 0.27, (uv.getY(j) - 0.5) * 3.1 + 0.072)
  const dome = mesh(
    scene,
    sphere,
    new T.MeshBasicMaterial({ map: skyMap, side: T.BackSide, fog: false, depthWrite: false }),
  )
  dome.castShadow = false
  const sun = new T.DirectionalLight(0xfff1cf, 2.02)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { top: 27, left: -27, right: 27, bottom: -27, near: 1, far: 105 })
  sun.shadow.bias = -0.00035
  sun.shadow.normalBias = 0.022
  sun.shadow.radius = 2
  const skyLight = new T.HemisphereLight(0xfffaff, 0xb9c6e9, 1.88)
  scene.add(skyLight, sun, sun.target)
  const land = new T.PlaneGeometry(100, 100, 215, 215)
  land.rotateX(-pi / 2)
  const colors = [],
    color = new T.Color(),
    grass = new T.Color(),
    sand = new T.Color(0xf6da94)
  let a = land.attributes.position
  for (let i = 0; i < a.count; i++) {
    let x = a.getX(i),
      z = a.getZ(i),
      y = terrainHeight(x, z),
      d = road(x, z)
    a.setY(i, y)
    let l = clamp(
      0.48 +
        0.18 * sin(x + 0.6 * z) +
        0.18 * cos(z * 1.9 - x) +
        0.16 * sin(x * 2.6 + z * 2.1) +
        0.21 * cos(z * 0.48) +
        range(-0.1, 0.1),
      0,
      1,
    )
    grass.set(0x46a964).lerp(new T.Color(0xc4dc53), l)
    color
      .copy(grass)
      .lerp(sand, Math.max(smooth((2.06 - d) * 1.65), smooth((0.95 - y) * 1.6)))
      .multiplyScalar(range(0.94, 1.05))
    colors.push(color.r, color.g, color.b)
  }
  land.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  land.computeVertexNormals()
  const ground = mesh(scene, land, new T.MeshLambertMaterial({ vertexColors: true }))
  ground.castShadow = false
  cull.push(tiles(ground, 18, 115))
  const sea = mesh(
    scene,
    new T.PlaneGeometry(430, 430),
    new T.ShaderMaterial({
      uniforms: { tint: { value: new T.Color() }, time: { value: 0 } },
      vertexShader: `varying vec3 v;void main(){v=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}`,
      fragmentShader: `varying vec3 v;uniform float time;uniform vec3 tint;void main(){
 float d=distance(cameraPosition,v);float a=sin(1.1*v.x+v.z*7.+time)+cos(2.5*v.x-v.z*13.+time)+cos(v.x*.5+v.z*2.5);
 vec3 c=mix(vec3(.04,.83,.78),vec3(.016,.36,.75),smoothstep(15.,60.,d));
 c+=.04*a+smoothstep(2.57,3.,a)*.83;c=mix(c,vec3(.56,.83,1.),smoothstep(40.,165.,d));
 gl_FragColor=vec4(c*tint,1.);
 #include <colorspace_fragment>
 }`,
    }),
  )
  sea.rotation.x = -pi / 2
  sea.castShadow = false
  const bg = group(scene),
    village = group(scene),
    woods = group(scene),
    small = group(scene),
    mills = []
  const stone = 0xf7e3bc,
    white = 0xfff4d6,
    dark = 0x635265,
    gold = 0xffc45b,
    blue = 0x33537d
  function tower(p, x, y, z, s, h, roof = blue) {
    let o = group(p, x, y, z)
    tube(o, stone, 0, h * 0.5, 0, s * 0.86, s, h, 9)
    for (let f of [0.18, 0.74, 0.94, 1])
      tube(o, f === 1 ? dark : white, 0, h * f, 0, s * 1.05, s * 1.03, s * 0.19, 9)
    for (let i = 0; i < 8; i++) {
      const b = group(o)
      b.rotation.y = (i * pi) / 4
      box(b, blue, 0, h * 0.83, s * 0.866, s * 0.25, s * 0.64, 0.05)
    }
    tube(o, roof, 0, h + s * 1.63, 0, 0.03, s * 1.32, s * 3.26, 9)
    tube(o, gold, 0, h + s * 3.48, 0, 0.01, s * 0.14, s, 6)
    box(o, 0xf35c43, s * 0.54, h + s * 3.65, 0, s * 1.05, s * 0.37, 0.08)
  }
  function island(x, y, z, r) {
    const p = group(bg, x, y, z)
    for (let i = 0; i < 17; i++) {
      let a = (i * tau) / 17,
        w = range(0.24, 0.48) * r,
        h = range(0.6, 1.25) * r
      let u = r * 0.7 * cos(a),
        v = r * 0.7 * sin(a)
      loft(
        p,
        pick([0x64799a, 0x475b89, 0x8191ae]),
        [
          [u * 0.35, -h * 1.35, v * 0.35, 0.1],
          [u, -h * 0.32, v, w * 0.9],
          [u, 0, v, w],
          [u, 0.07 * r, v, w * 0.66],
        ],
        6,
      )
      ball(p, 0x6eaf62, u, 0, v, w * 1.11, r * 0.14, w)
    }
    tube(p, 0x779452, 0, 0, 0, r * 0.86, r, 0.1 * r)
    return p
  }
  island(court.x, 14, court.z, 12)
  const citadel = makeCourt(scene, tower)
  // Keep landmark placement stable when changing the tower set.
  for (let i = 0; i < 56; i++) rand()
  for (let [x, z, y, r] of [
    [-43, -59, 23, 4],
    [1, -53, 19, 3],
    [45, -68, 17, 7],
    [-68, 15, 10, 7],
    [41, 66, 16, 10],
    [80, -7, 21, 11],
  ]) {
    let p = island(x, y, z, r)
    tower(p, 0, 0, 0, r * 0.18, r * 0.72)
  }
  for (let i = 0; i < 100; i++) {
    let a = range(0, tau),
      r = range(72, 140),
      x = cos(a) * r,
      z = sin(a) * r,
      h = range(12, 45),
      w = range(9, 27)
    if (z < 0 && Math.abs(x / z) < 1.7) h *= 0.31
    loft(
      bg,
      pick([0x536d99, 0x466e91, 0x365c80]),
      [
        [x, -4, z, w * 1.3],
        [x + 2, h * 0.38, z, w * 0.77],
        [x - 1, h * 0.88, z, w * 0.3],
        [x, h, z, w * 0.19],
      ],
      7,
    )
    ball(bg, 0x639371, x, h * 0.94, z, w * 0.33, h * 0.09, w * 0.31)
  }
  for (let i = 0; i < 26; i++) {
    let a = range(0, tau),
      r = range(48, 70),
      x = cos(a) * r,
      z = sin(a) * r
    if (z < 0 && Math.abs(x / z) < 0.65) continue
    let y = range(1, 8)
    island(x, y, z, range(3, 10))
  }
  const far = bake(bg)
  far.castShadow = false
  cull.push(tiles(far, 48))
  function mill(x, z, s) {
    let p = group(village, x, height(x, z) - 0.32, z)
    p.scale.setScalar(s)
    tube(p, white, 0, 2.25, 0, 1, 1.5, 5, 12)
    tube(p, dark, 0, 4.5, 0, 1.4, 1.4, 0.22)
    tube(p, 0xc64d3a, 0, 5.6, 0, 0.08, 1.53, 2, 12)
    for (let k of [1, 2.8]) box(p, dark, 0, k, 1.3, 0.7, 1, 0.3)
    let fan = group(scene, x, p.position.y + 4 * s, z + 1.6 * s)
    fan.scale.setScalar(s)
    ball(fan, gold, 0, 0, 0, 0.32)
    for (let i = 0; i < 4; i++) {
      let b = group(fan)
      b.rotation.z = pi * 0.5 * i
      box(b, dark, 0, 1.9, 0, 0.105, 4, 0.11)
      box(b, white, 0.36, 2.37, 0, 0.66, 2.9, 0.08)
      for (let y of [1, 3.45, 3.66]) box(b, 0xc35132, 0.36, y, 0.05, 0.65, 0.1, 0.09)
    }
    mills.push(fan)
    bake(fan)
    blocks.push([x, z, 1.6 * s])
  }
  mill(15, -6, 1.55)
  mill(25, 4, 1)
  mill(-26, -11, 1.3)
  mill(-9, -30, 1)
  for (let i = 0; i < 11; i++) {
    let x = -29 + i * 3.7,
      z = -31 + i * 0.5
    box(village, stone, x, 3, z, 1.32, 11, 1.9)
    for (let k of [-1, 1]) box(village, stone, x + 0.86 * k, 7.33, z, 0.67, 2.1, 1.88).rotation.z = -k * 0.61
    box(village, stone, x, 8.5, z, 3.84, 1.2, 2.1).rotation.y = -0.133
    box(village, white, x, 9.16, z, 3.84, 0.32, 2.4).rotation.y = -0.133
    blocks.push([x, z, 1])
  }
  function column(x, z, h, flag = false) {
    const b = group(village, x, height(x, z) - 0.42, z)
    b.rotation.y = range(-0.3, 0.3)
    box(b, stone, 0, h / 2, 0, 0.81, h, 0.81)
    for (let y of [0.52, 0.92, h - 0.3, h])
      box(b, y === h - 0.3 ? 0x978b79 : white, 0, y, 0, y === 0.52 ? 1.4 : 1.08, 0.25, 1.1)
    if (flag) {
      rod(b, dark, [-0.5, h - 0.36, 0], [2.3, h - 0.36, 0], 0.05)
      ball(b, gold, 2.3, h - 0.36, 0, 0.13)
      loft(
        b,
        0x1f81a0,
        [
          [1.31, h - 3, 0, 0.01, 0.02],
          [1.31, h - 2.52, 0, 0.7, 0.04],
          [1.31, h - 0.36, 0, 0.69, 0.04],
        ],
        4,
      )
      for (let i of [-1, 1]) box(b, gold, 1.31, h - 1.46, 0.05, 0.44, 0.81, 0.03).rotation.z = i * 0.65
      box(b, 0x217694, 1.31, h - 1.46, 0.078, 0.35, 0.35, 0.03).rotation.z = 0.8
    }
    blocks.push([x, z, 0.71])
  }
  column(-5.8, 18, 5.2, true)
  column(-7.2, 17.6, 2.6)
  column(8.5, 15, 2.4)
  for (let s of sites) {
    for (let i = 0; i < 5; i++) {
      const t = i * 0.89 - 0.2
      column(s.x + 5.9 * cos(t), s.z - 5.9 * sin(t), range(1.6, 5), i === 3)
    }
    let b = group(village, s.x, height(s.x, s.z), s.z)
    for (let i = 0; i < 3; i++)
      tube(b, i === 1 ? gold : stone, 0, i * 0.16 - 0.08, 0, 1.56 - 0.32 * i, 1.59 - 0.32 * i, 0.28, 8)
  }
  for (let i = 0; i < 90; i++) {
    let z = range(-20, 29),
      x = path(z) + range(-1.6, 1.6)
    if (road(x, z) > 2 || z > 23) continue
    ball(village, 0xe0c78d, x, height(x, z), z, range(0.12, 0.61), 0.052, range(0.08, 0.29), 1)
  }
  // Set stones and little seams along the trail.
  for (let i = 0; i < 230; i++) {
    const z = 28 - i * 0.196,
      x = path(z) + sin(i * 48) * 1.8
    if (road(x, z) > 2.2) continue
    ball(
      village,
      i % 3 ? 0xd8ab72 : 0xffeca1,
      x,
      height(x, z),
      z,
      0.039 + 0.066 * Math.abs(sin(i)),
      0.027,
      0.058,
    )
  }
  const ruins = bake(village)
  cull.push(tiles(ruins, 16))
  function tree(x, z, s, pink = false) {
    let y = height(x, z)
    trees.push([x, z, s, pink])
    blocks.push([x, z, s * 0.35])
    let b = group(woods, x, y - 0.4, z)
    b.scale.setScalar(s)
    b.rotation.y = rand() * tau
    const bark = 0x754e42
    rod(b, bark, [0, 0, 0], [0.24, 2.26, 0], 0.42, 0.24, 7)
    for (let i = 0; i < 6; i++) {
      let a = i * 2.4,
        u = i === 5 ? 0.15 : 1.13,
        dx = cos(a) * u,
        dz = sin(a) * u,
        h = i === 5 ? 4.85 : range(2.96, 4.3)
      rod(b, bark, [0.19, range(1.4, 2.18), 0], [dx, h, dz], 0.2, 0.08, 6)
      let pal = pink ? [0xd64c76, 0xff89a3, 0xffbdc0] : [0x288460, 0x66b742, 0xa3d639]
      for (let j = 0; j < 4; j++) {
        const x = dx + range(-0.65, 0.65),
          z = dz + range(-0.65, 0.65)
        ball(
          b,
          pal[j === 3 ? 2 : j === 0 ? 0 : 1],
          x,
          h + (j - 1) * 0.37,
          z,
          range(0.92, 1.55),
          range(0.69, 1.02),
          range(0.9, 1.5),
          j === 1 ? 1 : 0,
        ).rotation.y = rand() * pi
      }
    }
  }
  tree(8.7, 20, 1.57)
  tree(-10, 13.4, 1.13)
  tree(12.2, 7, 1.14, true)
  tree(-5, 3, 0.82)
  tree(-9, 5, 1.22)
  tree(-10, -6, 1.57, true)
  for (let i = 0; i < 90; i++) {
    let x = range(-38, 38),
      z = range(-40, 36)
    if (
      (z > 1 && Math.abs(x) < 12) ||
      height(x, z) < 1 ||
      road(x, z) < 3.4 ||
      blocks.some(([u, v, r]) => Math.hypot(x - u, z - v) < 2.3 + r)
    )
      continue
    tree(x, z, range(0.52, 1.35), rand() < 0.18)
  }
  for (let i = 0; i < 180; i++) {
    let x = range(-36, 36),
      z = range(-36, 35),
      y = height(x, z),
      s = range(0.21, 1.43)
    if (road(x, z) < 2.2 || y < 0 || (z > 19 && Math.abs(x) < 6)) continue
    ball(
      woods,
      pick([0x80928a, 0x8b9695, 0xa39f8d]),
      x,
      y - 0.15,
      z,
      s,
      s * range(0.4, 1.3),
      s * 0.86,
      0,
    ).rotation.y = rand() * 6
    if (s > 0.68) blocks.push([x, z, 0.74 * s])
  }
  for (let [x, z, r] of [
    [-3.1, 22, 0.83],
    [-3.8, 22.3, 0.51],
    [4.2, 21, 0.92],
    [5.1, 21.5, 0.45],
    [-4, 17, 0.71],
  ])
    ball(woods, 0x909889, x, height(x, z), z, r, 0.65 * r, r * 0.7, 1)
  const forest = bake(woods)
  cull.push(tiles(forest, 13, 104))
  // Blades are painted from deep green roots to bright sunlit tips.
  let verts = [],
    rgb = []
  const base = new T.Color(),
    tip = new T.Color()
  for (let i = 0; i < 22000; i++) {
    let x = range(-39, 39),
      z = range(-40, 39)
    if (i < 4300) {
      x = range(-11, 11)
      z = range(10, 30)
    }
    let y = terrainHeight(x, z),
      d = road(x, z)
    if (y < 0.45 || d < 1.38 || Math.hypot(x, z) > 41) continue
    let s = range(0.1, 0.42) * clamp((d - 1.35) * 1.9, 0.18, 1) * (0.86 + 0.3 * sin(x * 1.61 + z))
    base.set(0x409339)
    tip.set(pick([0xa1d83c, 0xd5ed54, 0x8bd944, 0xe4e860, 0x74bc35]))
    for (let j = -1; j <= 1; j++) {
      let u = x + range(-0.15, 0.15),
        v = z + range(-0.15, 0.15),
        w = s * range(0.09, 0.23),
        h = height(u, v) - 0.05
      verts.push(
        u - w,
        h,
        v - 0.03,
        u + w,
        h,
        v + 0.03,
        u + s * (0.35 * j + 0.18),
        h + s * range(0.65, 1.27),
        v + s * 0.28 * j,
      )
      rgb.push(...base.toArray(), ...base.toArray(), ...tip.toArray())
    }
  }
  let blades = new T.BufferGeometry()
  blades.setAttribute('position', new T.Float32BufferAttribute(verts, 3))
  blades.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  const mat = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true }),
    clock = { value: 0 }
  mat.onBeforeCompile = (s) => {
    s.uniforms.time = clock
    s.vertexShader =
      'uniform float time;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
 if(gl_VertexID%3==2) transformed.x+=.062*sin(time*1.9+position.x+position.z*1.28);`,
      )
  }
  const lawn = mesh(scene, blades, mat)
  lawn.castShadow = false
  cull.push(tiles(lawn, 9, 22))
  for (let i = 0; i < 225; i++) {
    let x = range(-32, 32),
      z = range(-31, 30)
    if (i < 70) {
      x = range(-9, 9)
      z = range(13, 29)
    }
    if (height(x, z) < 0.7 || road(x, z) < 1.94) continue
    let c = pick([0xfffdf2, 0xfffdf2, 0xffb224, 0xffeee7, 0xb99aff, 0xff8692])
    for (let j = 0; j < 4; j++) {
      let u = x + range(-0.64, 0.64),
        v = z + range(-0.56, 0.56),
        y = height(u, v),
        s = range(0.18, 0.52)
      rod(small, 0x568c33, [u, y, v], [u, y + s, v], 0.014, 0.008, 3)
      if (z > 12 && Math.abs(x) < 6) {
        for (let k = 0; k < 5; k++)
          ball(small, c, u + 0.074 * cos(k * 1.257), y + s, v + 0.069 * sin(k * 1.257), 0.064, 0.043, 0.067)
        ball(small, 0xffb013, u, y + s + 0.024, v, 0.057)
      } else ball(small, c, u, y + s, v, 0.104, 0.082, 0.11)
    }
  }
  const flowers = bake(small)
  flowers.castShadow = false
  cull.push(tiles(flowers, 10, 37))
  let motes = new T.BufferGeometry(),
    mp = []
  for (let j = 0; j < 680; j++) mp.push(range(-18, 18), range(-5, 8), range(-18, 18))
  motes.setAttribute('position', new T.Float32BufferAttribute(mp, 3))
  let dust = new T.Points(
    motes,
    new T.PointsMaterial({
      color: 0xfff6a8,
      size: 0.033,
      transparent: true,
      opacity: 0.78,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  scene.add(dust)
  const leaves = foliage(scene, forest, cull)
  const weather = atmosphere(scene, dome, sun, skyLight, sea, mat, leaves)
  // Cut away objects that pass between the hero and the camera.
  const distance = { value: 6 }
  for (let surface of [ruins, forest, citadel]) {
    surface.material.onBeforeCompile = (s) => {
      s.uniforms.playerDepth = distance
      s.fragmentShader =
        'uniform float playerDepth;\n' +
        s.fragmentShader.replace(
          '#include <clipping_planes_fragment>',
          `
    #include <clipping_planes_fragment>
    if(vViewPosition.z<playerDepth-.33 && (vViewPosition.z<playerDepth*.68 || length(vViewPosition.xy - vec2(0.,vViewPosition.z*.10))<vViewPosition.z*.46))discard;
   `,
        )
    }
  }
  leaves.onBeforeCompile = (s) => {
    s.uniforms.playerDepth = distance
    s.vertexShader =
      'uniform float playerDepth;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
     if(-mvPosition.z<playerDepth-.22)gl_Position=vec4(2.,2.,2.,1.);`,
      )
  }
  return (t, camera, hero, fast = false, mood = 0) => {
    weather(t, camera, mood, fast)
    distance.value = camera.position.distanceTo(V(hero.x, hero.y + 1.57, hero.z))
    cull.forEach((fn) => fn(hero, fast))
    dome.position.copy(camera.position)
    sea.position.x = hero.x > east / 2 ? east : 0
    sea.material.uniforms.time.value = t
    clock.value = t
    sun.target.position.copy(hero)
    sun.position.copy(hero).add(V(-25, 41, 18))
    dust.position.copy(hero)
    dust.position.y += sin(t) * 0.52
    dust.rotation.y = t * 0.042
    mills.forEach((o) => (o.rotation.z = t * 0.41 + 0.61))
  }
}
