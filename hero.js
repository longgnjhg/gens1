import * as T from 'three'
import { V, group, ball, tube, loft, rod, box, bake, lit, mesh, sin, cos, pi, glow } from './shapes.js'
export const party = [
  {
    name: 'Aria',
    element: 'Flame',
    color: '#ff7340',
    cloth: 0xd62237,
    hair: 0xfff8f6,
    shade: 0xc2bbd7,
    skill: 'Flare arc',
    burst: 'Sunfall',
  },
  {
    name: 'Kael',
    element: 'Frost',
    color: '#59dafa',
    cloth: 0x227dee,
    hair: 0x24447b,
    shade: 0x12274d,
    skill: 'Icebound',
    burst: 'Whiteout',
  },
  {
    name: 'Lumi',
    element: 'Gale',
    color: '#49ecc0',
    cloth: 0x078a7c,
    hair: 0xffb3be,
    shade: 0xcd6383,
    skill: 'Briar wind',
    burst: 'Springtide',
  },
  {
    name: 'Rin',
    element: 'Storm',
    color: '#c197ff',
    cloth: 0x7630bc,
    hair: 0x433371,
    shade: 0x281b53,
    skill: 'Arc flash',
    burst: 'Tempest',
  },
]
export function makeHero(scene, index) {
  const { cloth, hair, shade, color } = party[index],
    skin = 0xffd6b8,
    gold = 0xffc760,
    ivory = 0xfff2d6,
    boot = 0x282037,
    coat = [0x24203f, 0xe1f4ff, 0x103354, 0x35285a][index],
    trim = 0x4d3047
  let root = group(scene),
    body = group(root, 0, 0.96, 0),
    chest = group(body),
    head = group(body, 0, 0.69, -0.008)
  let legs = [],
    arms = [],
    tails = []
  function diamond(o, c, x, y, z, w, h = w * 1.6) {
    ball(o, c, x, y, z, w, h, 0.018, 0)
  }
  for (let k of [-1, 1]) {
    let hip = group(body, k * 0.119, 0, 0),
      leg = group(hip),
      knee = group(hip, 0, -0.432, 0)
    legs.push({ hip, knee, k })
    rod(leg, index === 1 ? boot : skin, [0, 0.04, 0], [0, -0.45, 0], 0.118, 0.081, 12)
    rod(leg, boot, [0, -0.22, 0], [0, -0.46, 0], 0.109, 0.082, 12)
    for (let [y, r, c] of [
      [-0.21, 0.115, boot],
      [-0.24, 0.114, gold],
      [-0.34, 0.103, trim],
    ])
      tube(leg, c, 0, y, 0, r, r, 0.026)
    ball(knee, boot, 0, 0, 0, 0.083, 0.092, 0.082, 1)
    loft(knee, boot, [
      [0, -0.42, 0, 0.074, 0.083],
      [0, -0.34, 0, 0.066, 0.065],
      [0, -0.16, 0.009, 0.096, 0.094],
      [0, 0, 0, 0.081, 0.085],
    ])
    for (let y of [-0.36, -0.11]) tube(knee, gold, 0, y, 0, 0.095, 0.092, 0.027)
    ball(knee, trim, 0, -0.438, -0.045, 0.093, 0.077, 0.161, 1)
    box(knee, boot, 0, -0.49, -0.017, 0.15, 0.059, 0.17)
    diamond(knee, gold, 0, -0.169, 0.105, 0.036, 0.067)
    bake(leg)
    bake(knee)
    let arm = group(body, 0.223 * k, 0.419, 0),
      upper = group(arm),
      elbow = group(arm, k * 0.069, -0.305, 0)
    arms.push({ arm, elbow, k })
    ball(upper, coat, 0.008 * k, -0.04, 0, 0.106, 0.15, 0.124, 1)
    rod(upper, coat, [0, 0, 0], [k * 0.067, -0.31, 0], 0.09, 0.067)
    rod(upper, gold, [k * 0.025, -0.125, 0], [k * 0.032, -0.151, 0], 0.104, 0.1)
    ball(upper, gold, k * 0.041, 0.002, 0, 0.103, 0.069, 0.121, 1)
    ball(upper, coat, k * 0.041, 0.017, 0, 0.098, 0.064, 0.118, 1)
    rod(elbow, boot, [0, 0, 0], [0.024 * k, -0.29, -0.045], 0.068, 0.059)
    rod(elbow, ivory, [0, -0.046, 0], [k * 0.02, -0.219, -0.031], 0.083, 0.058)
    for (let y of [-0.04, -0.23]) tube(elbow, gold, k * 0.015, y, y * 0.15, 0.079, 0.081, 0.038)
    ball(elbow, boot, k * 0.022, -0.309, -0.052, 0.069, 0.096, 0.072, 1)
    bake(upper)
    bake(elbow)
  }
  loft(
    chest,
    coat,
    [
      [0, -0.154, 0, 0.313, 0.211],
      [0, 0.039, 0, 0.193, 0.14],
      [0, 0.164, 0, 0.155, 0.117],
      [0, 0.336, -0.007, 0.227, 0.148],
      [0, 0.443, 0, 0.21, 0.116],
      [0, 0.5, 0, 0.099, 0.099],
    ],
    16,
  )
  for (let k of [-1, 1]) {
    for (let i = -1; i <= 1; i++) {
      let u = k * (i === 0 ? 0.236 : 0.136),
        v = i * 0.159
      loft(
        chest,
        coat,
        [
          [u * 1.38, -0.26, v * 1.62, 0.004, 0.007],
          [u * 1.19, -0.141, v * 1.41, 0.129, 0.089],
          [u * 0.75, 0.062, v * 0.62, 0.1, 0.062],
        ],
        6,
      )
      rod(chest, gold, [u * 1.38, -0.26, v * 1.62], [u * 1.24 + k * 0.068, -0.092, v * 1.45 + 0.041], 0.01)
    }
    rod(chest, gold, [k * 0.1, 0.045, 0.11], [k * 0.173, 0.44, 0.082], 0.013)
  }
  for (let y of [-0.013, 0.068, 0.105]) {
    let m = tube(chest, y === 0.068 ? trim : gold, 0, y, 0, 0.211, 0.222, y === 0.068 ? 0.081 : 0.025, 16)
    m.scale.z *= 0.72
  }
  diamond(chest, gold, 0, 0.057, 0.166, 0.063)
  tube(chest, skin, 0, 0.525, 0, 0.083, 0.092, 0.164)
  ball(chest, cloth, 0, 0.489, 0.008, 0.263, 0.099, 0.199, 2)
  ball(chest, cloth, 0.026, 0.534, 0.022, 0.216, 0.073, 0.197, 1)
  for (let k of [-1, 1]) {
    const tail = group(body, k * 0.056, 0.51, 0.156)
    tails.push(tail)
    let w = (k === 1 ? 0.87 : 1.04) * [1, 0.68, 0.83, 1.03][index]
    for (let [c, a, d] of [
      [cloth, 1, 0],
      [gold, 0.97, 0.006],
      [cloth, 0.82, 0.013],
    ]) {
      loft(
        tail,
        c,
        [
          [0.26 * k, -w * a, 0.48 + d, 0.001, 0.008],
          [0.224 * k, -0.77 * w * a, 0.418 + d, 0.124 * a, 0.016],
          [0.12 * k, -0.42 * w * a, 0.305 + d, 0.091 * a, 0.018],
          [0, 0, 0.001 + d, 0.106 * a, 0.032],
        ],
        6,
      )
    }
    diamond(tail, gold, k * 0.21, -w * 0.705, 0.442, 0.036, 0.076)
    for (let j = 0; j < 3; j++) {
      const u = 0.57 + j * 0.075
      diamond(tail, j === 1 ? ivory : gold, k * (0.103 + j * 0.032), -w * u, 0.378 + j * 0.025, 0.023, 0.039)
    }
    bake(tail)
  }
  if (index === 1) {
    // Kael's fur collar and ice pauldrons.
    for (let i = 0; i < 13; i++) {
      const a = (i * 2 * pi) / 13
      ball(chest, ivory, 0.26 * cos(a), 0.478 + 0.04 * sin(a), 0.193 * sin(a), 0.124, 0.104, 0.108, 1)
    }
    for (let k of [-1, 1])
      for (let j = 0; j < 3; j++) {
        rod(
          chest,
          j % 2 ? 0x9bfaff : 0x419aea,
          [k * 0.25, 0.349, 0.081],
          [k * (0.516 - j * 0.056), 0.43 + j * 0.094, 0.158],
          0.098,
          0.004,
          5,
        )
      }
  }
  if (index === 3) {
    for (let k of [-1, 1]) {
      rod(chest, gold, [k * 0.21, 0.443, 0.069], [k * 0.419, 0.55, 0.079], 0.069, 0.001, 5)
      rod(chest, cloth, [k * 0.21, 0.438, 0.092], [k * 0.384, 0.522, 0.092], 0.055, 0.001, 5)
    }
  }
  bake(chest)
  // Face, bangs and tapered locks.
  ball(head, skin, 0, 0.01, -0.039, 0.226, 0.244, 0.219, 3)
  ball(head, hair, 0, 0.086, 0.021, 0.258, 0.26, 0.249, 3)
  for (let k of [-1, 1]) {
    ball(head, ivory, k * 0.092, 0.005, -0.244, 0.051, 0.058, 0.018, 1)
    ball(head, boot, k * 0.094, 0.009, -0.254, 0.039, 0.059, 0.017, 2)
    ball(head, cloth, k * 0.094, -0.004, -0.26, 0.033, 0.047, 0.016, 1)
    ball(head, 0xffffff, k * 0.082, 0.023, -0.275, 0.014)
    rod(head, boot, [k * 0.04, 0.054, -0.25], [k * 0.153, 0.062, -0.222], 0.009, 0.015)
    rod(head, boot, [k * 0.142, 0.06, -0.227], [k * 0.174, 0.076, -0.206], 0.014, 0.001)
    ball(head, 0xffa798, k * 0.15, -0.057, -0.209, 0.031, 0.008, 0.012)
    ball(head, skin, k * 0.223, -0.031, 0, 0.04, 0.064, 0.041, 1)
    diamond(head, gold, k * 0.245, -0.137, -0.016, 0.027, 0.067)
    for (let j = 0; j < 5; j++) {
      let x = k * (0.068 + j * 0.039)
      loft(head, j === 4 ? shade : hair, [
        [x + 0.025, 0.054 - 0.039 * j, -0.275 + j * 0.047, 0.001],
        [x, 0.143 - 0.018 * j, -0.222 + j * 0.035, 0.066, 0.068],
        [x * 0.51, 0.292, -0.053, 0.086, 0.099],
      ])
    }
    loft(head, hair, [
      [k * 0.245, -0.34, -0.135, 0.002],
      [k * 0.214, -0.144, -0.169, 0.042, 0.039],
      [k * 0.196, 0.046, -0.158, 0.053, 0.065],
      [k * 0.144, 0.213, -0.103, 0.093],
    ])
    for (let j = 0; j < 6; j++) {
      let a = (j + 0.35) * 0.25,
        x = sin(a) * 0.246 * k,
        z = cos(a) * 0.249
      loft(head, j % 2 === 1 ? hair : shade, [
        [x * 1.03, -0.18 + 0.04 * cos(j * 3), z * 0.89, 0.006],
        [x, 0.018, z, 0.063],
        [x * 0.87, 0.176, z * 0.87, 0.068],
        [x * 0.26, 0.326, z * 0.21, 0.049],
      ])
    }
  }
  ball(head, 0xb35752, 0, -0.111, -0.233, 0.034, 0.006, 0.008, 1)
  if (index === 1) {
    for (let i = -3; i < 4; i++)
      rod(
        head,
        hair,
        [i * 0.064, 0.199, 0],
        [i * 0.09 + 0.041, 0.366 + 0.073 * cos(i * 4), 0.086],
        0.093,
        0.001,
      )
  }
  let pony = group(head, 0, 0.204, 0.185)
  if (index === 2) {
    // Lumi's two blossom knots and trailing leaves.
    for (const k of [-1, 1]) {
      ball(head, shade, k * 0.236, 0.15, 0.131, 0.152, 0.17, 0.165, 2)
      ball(head, hair, k * 0.257, 0.158, 0.108, 0.148, 0.154, 0.169, 2)
      for (let j = 0; j < 5; j++) {
        const a = (2 * pi * j) / 5
        ball(
          head,
          ivory,
          k * 0.287 + 0.064 * sin(a),
          0.12 + 0.063 * cos(a),
          0.255,
          0.036,
          0.073,
          0.025,
          1,
        ).rotation.z = -a
      }
      ball(head, gold, k * 0.287, 0.12, 0.29, 0.043, 0.044, 0.027, 1)
      for (let i = 0; i < 3; i++) {
        const leaf = ball(
          head,
          i === 1 ? 0x6bd397 : cloth,
          k * (0.35 + i * 0.044),
          0.15 + i * 0.078,
          0.137,
          0.044,
          0.132,
          0.043,
          1,
        )
        leaf.rotation.z = k * (-1.12 + 0.31 * i)
      }
      loft(pony, hair, [
        [k * 0.38, -0.72, 0.26, 0.002],
        [k * 0.34, -0.56, 0.21, 0.078],
        [k * 0.234, -0.29, 0.157, 0.109],
        [k * 0.23, -0.05, 0.057, 0.044],
      ])
    }
    bake(pony)
  } else if (index !== 1) {
    ball(pony, hair, 0, 0.047, 0.076, 0.14, 0.127, 0.138, 2)
    for (let k of [-1, 1]) {
      ball(head, cloth, 0.155 * k, 0.216, 0.127, 0.175, 0.102, 0.083, 1).rotation.z = 0.58 * k
      ball(head, cloth, k * 0.198, 0.117, 0.146, 0.076, 0.169, 0.061, 1).rotation.z = 0.55 * k
      diamond(head, gold, k * 0.262, 0.172, 0.194, 0.056, 0.084)
    }
    for (let i = -3; i <= 3; i++) {
      let x = i * 0.044,
        z = 0.114 * cos(i * 1.7),
        l = 0.84 + 0.178 * cos(i * 1.42)
      loft(pony, i === -2 || i === 2 ? shade : hair, [
        [x * 1.67 - 0.33, -l, 0.209 + z, 0.001],
        [x * 1.28 - 0.196, -l * 0.81, 0.242 + z, 0.069, 0.046],
        [x - 0.061, -0.415, 0.211 + z, 0.088, 0.061],
        [x * 0.84, -0.162, 0.186 + z * 0.63, 0.094, 0.083],
        [x * 0.59, 0.084, 0.101 + z * 0.41, 0.076, 0.068],
        [0, 0.057, 0, 0.068],
      ])
    }
    if (index === 3) {
      pony.position.set(-0.094, 0.183, 0.201)
      pony.scale.set(0.81, 1.26, 0.95)
      for (const k of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          rod(
            head,
            i % 2 ? 0xccb0ff : gold,
            [k * 0.199, 0.141, 0.105],
            [k * (0.46 - 0.06 * i), 0.28 + i * 0.104, 0.12],
            0.058,
            0.002,
            5,
          )
        }
        rod(head, gold, [k * 0.269, 0.124, 0.19], [k * 0.281, -0.187, 0.23], 0.009)
        diamond(head, 0xdbb6ff, k * 0.281, -0.213, 0.23, 0.039, 0.078)
      }
    } else {
      // A red ribbon with gilded pointed ends rides the ponytail.
      for (const k of [-1, 1]) {
        loft(
          pony,
          cloth,
          [
            [k * 0.32, -0.62, 0.365, 0.001],
            [k * 0.183, -0.49, 0.346, 0.066, 0.014],
            [k * 0.12, -0.26, 0.312, 0.048, 0.019],
            [k * 0.092, 0.081, 0.175, 0.024, 0.013],
          ],
          6,
        )
        rod(pony, gold, [k * 0.14, -0.432, 0.36], [k * 0.24, -0.464, 0.36], 0.014, 0.011)
        diamond(pony, gold, k * 0.14, 0.023, 0.228, 0.051, 0.088)
      }
    }
    bake(pony)
  }
  const face = group(head)
  for (const part of [...head.children]) if (part !== face && part !== pony) face.add(part)
  bake(face)
  let blade = group(root)
  if (index === 3) {
    // A floating focus replaces the sword for Rin's ranged attacks.
    const hoop = mesh(blade, new T.TorusGeometry(0.238, 0.019, 6, 28), gold)
    hoop.rotation.z = 0.44
    for (let k of [-1, 1]) {
      rod(blade, cloth, [k * 0.218, 0, 0], [0, 0.39 * k, 0], 0.043, 0.005, 5)
      diamond(blade, gold, k * 0.231, 0, 0, 0.049, 0.086)
    }
    mesh(blade, new T.OctahedronGeometry(0.105), 0xd4aaff).scale.set(1, 1.53, 1)
  } else {
    const steel = index === 1 ? 0x9effff : 0xdaf8ff
    for (let k of [-1, 1])
      loft(
        blade,
        k > 0 ? steel : 0x7aadd4,
        [
          [0, -1.28, 0, 0.001],
          [k * 0.043, -1.08, 0, 0.041, 0.025],
          [k * 0.057, -0.26, 0, 0.051, 0.038],
          [k * 0.068, -0.085, 0, 0.069, 0.047],
          [k * 0.04, 0, 0, 0.04, 0.04],
        ],
        4,
      )
    rod(blade, 0x28548e, [0, 0, 0], [0, -1.24, 0], 0.038, 0.002)

    for (let k of [-1, 1]) {
      rod(blade, gold, [0, 0, 0], [k * 0.238, 0.079, 0], 0.071, 0.019)
      rod(blade, gold, [k * 0.132, 0, 0], [0, -0.294, 0], 0.026, 0.004)
    }
    tube(blade, boot, 0, 0.199, 0, 0.033, 0.036, 0.392)
    for (let j = 0; j < 5; j++) tube(blade, gold, 0, 0.096 * j, 0, 0.04, 0.042, 0.019)
    diamond(blade, gold, 0, 0.438, 0, 0.066, 0.084)
    diamond(blade, gold, 0, 0, 0, 0.105, 0.178)
    diamond(blade, cloth, 0, 0, 0.03, 0.063, 0.106)
  }
  bake(blade)
  const wings = group(body, 0, 0.43, 0.14)
  const feathers = []
  for (const k of [-1, 1]) {
    const hinge = group(wings)
    const fan = group(hinge)
    // Local Y is the span of each wing. The feathers fan out behind its leading edge.
    fan.rotation.z = -pi / 2
    for (let j = 0; j < 8; j++) {
      const x = 2.18 - 0.187 * j,
        y = 0.52 - j * 0.168,
        z = 0.23 + j * 0.112
      loft(
        fan,
        j % 2 ? ivory : 0x70dfeb,
        [
          [0, 0.16, 0.02, 0.086, 0.047],
          [-y * 0.45 - 0.06, x * 0.52, z * 0.42, 0.17, 0.087],
          [-y * 0.77 - 0.03, x * 0.81, z * 0.7, 0.122, 0.065],
          [-y, x, z, 0.003, 0.003],
        ],
        6,
      )
    }
    const base = bake(fan)
    const crest = group(hinge)
    crest.rotation.z = -pi / 2
    for (let j = 0; j < 9; j++) {
      const x = 2.53 - 0.181 * j,
        y = 0.82 - j * 0.228,
        z = 0.32 + j * 0.103
      loft(
        crest,
        [0x113e71, 0x0e91a3, 0x36edde][j % 3],
        [
          [0, 0.09, 0.04, 0.046, 0.024],
          [-y * 0.43 - 0.13, x * 0.56, z * 0.4, 0.222, 0.074],
          [-y * 0.61 - 0.065, x * 0.81, z * 0.73, 0.16, 0.057],
          [-y, x, z, 0.001, 0.001],
        ],
        6,
      )
      rod(crest, 0xffe28b, [-y * 0.53 - 0.18, x * 0.6, z * 0.45 + 0.06], [-y, x, z], 0.023, 0.004, 5)
    }
    const tide = bake(crest)
    const frame = group(hinge)
    rod(frame, gold, [0, 0, 0.08], [0.92, 0.35, 0.22], 0.099, 0.076)
    rod(frame, gold, [0.92, 0.35, 0.22], [2.07, 0.527, 0.32], 0.079, 0.014)
    rod(frame, gold, [0.92, 0.35, 0.22], [1.31, 0.76, 0.23], 0.087, 0.006)
    rod(frame, gold, [0.36, 0.12, 0.22], [1.21, -0.065, 0.52], 0.042, 0.011)
    diamond(frame, gold, 0.89, 0.28, 0.349, 0.152, 0.256)
    diamond(frame, 0x0c658d, 0.89, 0.28, 0.385, 0.088, 0.168)
    bake(frame)
    const glint = glow(hinge, 0x5bffff, 2.5, 0.78, 0.32, 0.79)
    hinge.scale.x = k
    feathers.push({ hinge, k, base, tide, glint })
  }
  return {
    root,
    animate(t, speed, air, attack, glide, chain, dash, enhanced = false, swimming = false, diving = false) {
      const sweep = chain === 1 ? -1 : 1,
        torque = attack ? sweep * Math.cos(attack * pi) * 0.52 : 0
      body.rotation.y = -torque
      wings.rotation.z = sin(t * 3) * 0.045
      let stride = sin(t * 12) * speed,
        bob = 0.017 * sin(t * 3) + speed * 0.068 * Math.abs(cos(t * 12))
      body.position.y = 0.96 + bob
      body.rotation.x = -speed * 0.19 - (glide ? 0.37 : dash > 0 ? 0.46 : 0)
      chest.rotation.y = 0.12 * stride
      head.rotation.y = 0.066 * sin(t * 1.43)
      pony.rotation.x = -0.22 - speed * 0.46 + 0.086 * cos(t * 3)
      pony.rotation.z = 0.16 * sin(t * 2) - 0.09
      wings.visible = glide
      if (glide) {
        for (const { hinge, k, base, tide, glint } of feathers) {
          hinge.rotation.z = k * (0.058 + 0.105 * sin(t * 3.7))
          base.visible = !enhanced
          tide.visible = glint.visible = enhanced
        }
      }
      if (swimming) {
        body.rotation.x = -0.75 - 0.27 * speed
        body.position.y += 0.12
      }
      if (diving) body.rotation.x = -0.84
      blade.visible = (!swimming && !glide) || !!attack
      for (let { hip, knee, k } of legs) {
        hip.rotation.x = air ? k * 0.38 : k * stride * 0.81 + 0.12 * speed
        knee.rotation.x = air ? -0.63 : -Math.max(0, cos(t * 12) * k) * speed * 1.13
      }
      for (let { arm, elbow, k } of arms) {
        arm.rotation.z = glide ? k * 1.23 : 0.065 * k
        arm.rotation.x = -stride * 0.66 * k
        elbow.rotation.x = 0.14 + speed * 0.51
        if (swimming && !attack) {
          const stroke = t * 4.48 + (k === 1 ? 0 : pi)
          arm.rotation.z = k * (0.87 + 0.34 * cos(stroke))
          arm.rotation.x = 0.66 + speed * 1.82 * sin(stroke)
          elbow.rotation.x = 0.36
        }
        if (attack && k === 1) {
          arm.rotation.z = 0.24
          arm.rotation.x = 1.12 + 0.4 * sin(attack * pi)
          arm.rotation.y = -torque * 1.7
          elbow.rotation.x = 0.29
        } else {
          arm.rotation.y = 0
        }
      }
      tails.forEach((o, i) => {
        o.rotation.x = -0.18 - 0.6 * speed + 0.125 * sin(t * 3 + i)
        o.rotation.z = 0.14 * sin(t * 3.5 + i) + 0.05
      })
      if (diving) {
        blade.position.set(0.22, 0.66, -0.28)
        blade.rotation.set(0.17, t * 8, 0.08)
      } else if (index === 3) {
        blade.position.set(0.584 + 0.061 * sin(t * 1.5), 1.24 + 0.095 * sin(2.2 * t), 0.18)
        blade.rotation.set(0.12, t * 1.47, 0.31 * sin(t))
        if (attack) {
          blade.position.set(0.27, 1.56, -0.71)
          blade.rotation.y = t * 5.6
          blade.rotation.z = t * 11
        }
      } else if (attack) {
        const grip = arms[1].elbow
        blade.rotation.set(pi / 2 + cos(attack * pi) * (chain === 2 ? 0.92 : 0.42), -torque * 2.87, 0, 'YXZ')
        blade.position.set(0.022, -0.309, -0.052)
        for (let node = grip; node !== root; node = node.parent)
          blade.position.applyQuaternion(node.quaternion).add(node.position)
        blade.position.add(V(0, -0.204, 0).applyQuaternion(blade.quaternion))
      } else {
        blade.position.set(0.31, 1.38 + bob, 0.29)
        blade.rotation.set(-0.21, 0.08, -0.72)
      }
    },
  }
}
