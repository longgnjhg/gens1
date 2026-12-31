import { beginFlight, skyWhale, medals, tracks, raceTime } from './flight.js'
import { fresh, readSave, backup, previewBackup, relics } from './progress.js'
import { east, harbor, rin, pool, bells, koyoGoal, buildKoyo } from './koyo.js'
import { dragon, mask, waveEffect, makeBolt } from './storm.js'
import song from './assets/aster.mp3'
import { court, treasure, sentinel, windCurrents, springs } from './aster.js'
import { makeGuide } from './atmosphere.js'
import { impactZone, enchantments, crests } from './combat.js'
import * as T from 'three'
import {
  V,
  clamp,
  pi,
  tau,
  sin,
  cos,
  range,
  group,
  ball,
  rod,
  tube,
  mesh,
  bake,
  lit,
  glow,
} from './shapes.js'
import { height, blocks, sites, buildWorld } from './world.js'
import { makeHero, party } from './hero.js'
const $ = (s) => document.getElementById(s)
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(52, 1, 0.08, 330)
const context = $('world').getContext('webgl2', {
  antialias: true,
  alpha: false,
  powerPreference: 'high-performance',
})
if (!context) {
  $('world').hidden = true
  $('hud').innerHTML =
    '<div id="modal"><div id="panel"><h2>Starfall</h2>Enable hardware acceleration or open this game in a browser with WebGL 2 support.</div></div>'
  throw new Error('WebGL 2 unavailable')
}
const renderer = new T.WebGLRenderer({ canvas: $('world'), context, antialias: true, alpha: false })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
function resize() {
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5, 1600 / innerWidth))
  renderer.setSize(innerWidth, innerHeight, false)
}
resize()
window.addEventListener('resize', quality)
const landscape = buildWorld(scene),
  models = party.map((_, i) => makeHero(scene, i))
const player = V(0, height(0, 26), 26)
let time = 0,
  yaw = camera.aspect < 0.85 ? 0.096 : 0,
  pitch = 0.105,
  zoom = 5.6,
  active = 0,
  arena = false,
  trial = false,
  cameraLift = 0,
  focused = false,
  recenter = false,
  queued = null,
  lastBasic = -10,
  dodgeTime = 0
function view() {
  const liftPitch = cameraLift * (arena && data.koyo ? 0.108 : 0.19)
  const dist = (zoom + cameraLift * 1.45) * Math.max(1, Math.min(1.45, 1 / camera.aspect))
  camera.position.set(
    player.x + sin(yaw) * cos(pitch + liftPitch) * dist,
    player.y + 1.57 + sin(pitch + liftPitch) * dist,
    player.z + cos(yaw) * cos(pitch + liftPitch) * dist,
  )
  camera.position.y = Math.max(
    camera.position.y,
    (arena ? battlefield().y : height(camera.position.x, camera.position.z)) + 0.48,
  )
  camera.lookAt(player.x, player.y + 1.57, player.z)
  camera.updateMatrixWorld()
}
import { initHud, map, icon, bearing, flightHud } from './hud.js'
initHud()
const hud = $('hud'),
  keys = new Set(),
  foes = [],
  loot = [],
  fx = [],
  shrines = [],
  saveKey = 'starfall-v1'
let data = fresh(),
  storageOK = true,
  pendingSave = null
try {
  const saved = localStorage.getItem(saveKey)
  if (saved) data = readSave(JSON.parse(saved))
} catch {
  storageOK = false
}
function save() {
  try {
    localStorage.setItem(saveKey, JSON.stringify(data))
    storageOK = true
  } catch {
    storageOK = false
  }
}
const whale = skyWhale(scene),
  aura = crests(scene)
let diving = null
let flight, landing, report
const currents = windCurrents(scene, height),
  chests = treasure(scene, height),
  guide = makeGuide(scene),
  effects = enchantments(scene)
const bolt = makeBolt(scene),
  wave = waveEffect(scene)
let coast,
  nextMap = 0
function region(koyo) {
  data.koyo = koyo
  if (koyo && !coast) coast = buildKoyo(scene)
  if (coast) coast.root.visible = koyo
  $('hud').classList.toggle('east', koyo)
  $('questName').textContent = koyo ? 'The Bells of Koyo' : 'Echoes of the Sky'
  $('destination').textContent = koyo ? 'Aster' : 'Koyo'
}
function objective() {
  if (data.koyo) return koyoGoal(data)
  return sites[data.stage] || sites[2]
}
const battlefield = () => (data.koyo ? pool : court)
const music = new Audio(song)
music.loop = true
music.volume = 0.43
function syncMusic() {
  if (data.music && !document.hidden) {
    if (music.paused) music.play().catch(() => {})
  } else music.pause()
}
let audio
function sfx(f, end, duration = 0.18, type = 'sine', gain = 0.055) {
  if (!data.sound || !audio) return
  let a = audio.createOscillator(),
    g = audio.createGain(),
    t = audio.currentTime
  a.type = type
  a.frequency.value = f
  a.frequency.exponentialRampToValueAtTime(end, t + duration)
  g.gain.setValueAtTime(gain, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  a.connect(g).connect(audio.destination)
  a.start()
  a.stop(t + duration)
}
function enableAudio() {
  syncMusic()
  if (window.AudioContext && data.sound) {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') audio.resume()
  }
}
function screen(el, p, offset = 0, edge = false) {
  const v = V(p.x, p.y + offset, p.z).project(camera)
  if (!edge && (v.z > 1 || v.z < 0 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1)) {
    el.hidden = true
    return
  }
  el.hidden = false
  if (v.z > 1) {
    v.x = v.x > 0 ? -1 : 1
    v.y = 0
  }
  el.style.left = clamp(50 + 50 * v.x, 5, 95) + '%'
  el.style.top = clamp(50 - 50 * v.y, 8, 92) + '%'
}
const maxHp = () => 1000 + data.stage * 150,
  dist = (p) => Math.hypot(p.x - player.x, p.z - player.z)
let hp = maxHp(),
  stamina = 1,
  run = 0,
  angle = 0,
  vy = 0,
  air = false,
  glide = false,
  dash = 0,
  inv = 0,
  lock = 0,
  strike = 0,
  chain = 0,
  shake = 0,
  paused = '',
  toastUntil = 0,
  flash = 0,
  stickX = 0,
  stickY = 0,
  hold = null,
  focus = null
const cd = party.map(() => [0, 0])
// Each fifth connected strike hastens the party's next elemental skills.
let streak = 0,
  hitUntil = 0
function connect() {
  if (time > hitUntil) streak = 0
  hitUntil = time + 2.6
  streak++
  if (streak % 5 === 0) {
    cd.forEach((pair) => (pair[1] = Math.max(0, pair[1] - 1)))
    sfx(580, 1180, 0.16, 'sine', 0.04)
  }
}
function toast(msg) {
  $('toast').textContent = msg
  $('toast').style.opacity = 1
  toastUntil = time + 2.5
}
function floating(p, msg, color, offset = 2) {
  const n = document.createElement('div')
  n.className = 'number'
  n.style.color = color
  n.textContent = msg
  hud.append(n)
  screen(n, p, offset)
  setTimeout(() => n.remove(), 890)
}
function ring(p, c, r, life = 0.46, mode = 'pulse') {
  const g = group(scene, p.x, p.y + (mode === 'slash' ? 0.9 : 0.19), p.z)
  if (mode === 'slash') {
    g.rotation.z = chain === 2 ? 0.5 : chain === 0 ? 0.24 : -0.26
    g.rotation.y = angle - 0.39
  }
  const a = mesh(
    g,
    new T.RingGeometry(
      mode === 'slash' ? 0.92 : 0.966,
      1,
      52,
      1,
      mode === 'slash' ? 0 : pi * 0.1,
      mode === 'slash' ? pi * 1.28 : tau,
    ),
    new T.MeshBasicMaterial({
      color: c,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  a.rotation.x = -pi / 2
  a.castShadow = false
  for (let i = 0; i < 12; i++) {
    const ang = (tau * i) / 12
    const b = ball(g, a.material, 0.85 * cos(ang), range(-0.09, 0.13), 0.85 * sin(ang), 0.015, 0.11, 0.016)
    b.castShadow = false
  }
  fx.push({ g, a, r, life, start: time, mode })
}
function updateFx() {
  for (let i = fx.length - 1; i >= 0; i--) {
    let { g, a, r, life, start, mode } = fx[i],
      t = (time - start) / life
    if (t >= 1) {
      scene.remove(g)
      a.geometry.dispose()
      a.material.dispose()
      fx.splice(i, 1)
      continue
    }
    const s = r * (0.18 + 0.82 * (1 - (1 - t) ** 3))
    g.scale.set(s, 1 + t * 2, s)
    if (mode === 'slash') g.rotation.y = angle - 0.39 + (chain === 1 ? -1 : 1) * (t - 0.5) * 1.45
    else g.rotation.y = t * 2
    a.material.opacity = 1 - t
    g.children.forEach((o, k) => {
      if (k) o.position.y = t * (k % 3) * 0.34
    })
  }
}
for (let [i, s] of sites.entries()) {
  let p = group(scene, s.x, height(s.x, s.z), s.z),
    g = group(p, 0, 1.97, 0)
  let crystal = mesh(g, new T.OctahedronGeometry(0.59), 0xffb235)
  crystal.material = crystal.material.clone()
  crystal.scale.y = 1.85
  mesh(g, new T.TorusGeometry(1.04, 0.054, 6, 8), 0xffce62)
  for (let k of [-1, 1]) ball(g, 0xffe3a1, k * 1.04, 0, 0, 0.17, 0.34, 0.14)
  const light = glow(p, 0xffd543, 0, 2, 0, 5)
  let beam = tube(
    p,
    new T.MeshBasicMaterial({
      color: 0xffdc75,
      transparent: true,
      opacity: 0.29,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
    0,
    5,
    0,
    0.054,
    0.47,
    9,
  )
  beam.castShadow = false
  shrines.push({ p, g, crystal, light, beam })
}
for (let [i, [x, z]] of [
  [2.9, 21],
  [-2.8, 16],
  [6.4, 12],
  [1.1, 7],
  [11, 1],
  [-2, -2],
  [-7, -10],
  [-16, -11],
  [-26, -21],
  [4, -20],
  [9, -27],
  [18, -19],
  [30, -17],
  [21, -33],
  [-6, 25],
  [19, 11],
  [-24, -8],
].entries()) {
  let g = group(scene, x, height(x, z) + 0.6, z)
  g.visible = !data.collected.includes(i)
  const m = mesh(g, new T.OctahedronGeometry(0.21), lit(0x81ffff))
  m.scale.y = 1.7
  glow(g, 0x30eeff, 0, 0, 0, 1.45)
  g.userData = { i, y: g.position.y }
  loot.push(g)
}
function spawn(i) {
  for (let e of foes) {
    e.label.remove()
    e.zones.forEach((z) => z.dispose())
    scene.remove(e.root)
    e.g.traverse((o) => {
      if (o.isSprite) o.material.dispose()
      if (o.isMesh && o.geometry.attributes.color) {
        o.geometry.dispose()
        o.material.dispose()
      }
    })
  }
  foes.length = 0
  const shrineGuard = data.koyo && !arena
  if (!arena && (data.koyo ? !data.rin || data.bells.length >= 3 : i === 3)) return
  const s = arena ? battlefield() : objective()
  for (let n = 0; n < (arena || shrineGuard ? 1 : i + 2); n++) {
    const boss = !data.koyo && i === 2 && n === 0,
      ranged = shrineGuard ? data.bells.length !== 1 : !boss && i > 0 && n === 1,
      sz = boss ? 1.62 : 0.89
    const root = group(scene, s.x + cos(n * 2 + 1) * 3.2, 0, s.z + sin(n * 2 + 1) * 3.2),
      g = group(root)
    let animate
    if (arena) {
      root.position.set(s.x, s.y, s.z - 2.22)
      animate = data.koyo ? dragon(g) : sentinel(g)
    } else if (shrineGuard) {
      root.position.set(s.x, 1.2, s.z + 2.75)
      mask(g, s.tint)
      bake(g)
      g.scale.setScalar(1.1)
    } else {
      let purple = ranged ? 0x226890 : boss ? 0x902846 : 0x624494,
        armor = ranged ? 0x5fffee : boss ? 0xffc44d : 0xaf86fd
      ball(g, purple, 0, 0.63, 0, 0.82, 0.66, 0.73, 2)
      for (let k of [-1, 1]) {
        ball(g, 0x26203e, k * 0.197, 0.68, 0.62, 0.221, 0.196, 0.107, 1)
        ball(g, 0xffca55, k * 0.19, 0.68, 0.719, 0.057, 0.095, 0.018, 1).rotation.z = 0.22 * k
        rod(g, armor, [k * 0.35, 1, 0], [k * 0.64, 1.58, 0], 0.225, 0.005)
        ball(g, armor, k * 0.697, 0.525, 0, 0.234, 0.26, 0.285, 1)
      }
      ball(g, armor, 0, 1.09, 0.53, 0.17, 0.244, 0.105)
      if (boss)
        for (let k = -1; k <= 1; k++)
          rod(g, 0xffb625, [k * 0.184, 1.2, 0.32], [k * 0.304, 1.78, 0.35], 0.153, 0.003)
      bake(g)
      g.scale.setScalar(sz)
    }
    const zones = Array.from({ length: arena ? 3 : 1 }, () => impactZone(scene))
    let label = document.createElement('div')
    label.className = 'enemy'
    hud.append(label)
    label.innerHTML = '<span>' + (boss ? 'Crown Warden' : 'Lv. ' + (i + 1)) + '</span><div><i></i></div>'
    label.hidden = true
    const life = data.koyo
      ? arena
        ? trial
          ? 7400
          : 4250
        : 590 + data.bells.length * 180
      : arena
        ? trial
          ? 5100
          : 3600
        : boss
          ? 1580
          : 315 + i * 115
    foes.push({
      root,
      g,
      p: root.position,
      hp: life,
      max: life,
      boss,
      sz,
      zones,
      animate,
      ranged,
      cycle: 0,
      rage: false,
      charge: 0,
      label,
      recover: arena ? 1.3 : n * 0.34,
      wind: 0,
      chill: 0,
      element: -1,
      mark: 0,
    })
  }
}
function warp(place, enter = false) {
  region(place.x > east / 2)
  trial = enter && (data.koyo ? data.dragon : data.clear)
  wave.root.visible = false
  arena = enter
  $('voyage').hidden = enter
  focused = enter
  queued = null
  recenter = false
  run = 0
  dodgeTime = 0
  cameraLift = 0
  nextMap = 0
  clearCombat()
  player.set(place.x, 0, place.z + (arena ? 7.4 : place === start || place === harbor ? 0 : 2.32))
  player.y = height(player.x, player.z)
  const target = arena ? battlefield() : objective()
  yaw = angle = place === start || place === harbor ? 0 : Math.atan2(player.x - target.x, player.z - target.z)
  pitch = arena ? (data.koyo ? 0.125 : 0.21) : 0.105
  models.forEach((m) => (m.root.rotation.y = angle))
  air = glide = false
  vy = dash = strike = lock = 0
  focus = null
  stamina = 1
  inv = 1.2
  cd.forEach((c) => c.fill(0))
  if (hp <= 0 || enter) hp = maxHp()
  spawn(data.stage)
  ring(player, 0xffeea8, 3.8)
  save()
}
function clearCombat() {
  diving = null
  aura.clear()
  streak = hitUntil = 0
  bolt.clear()
  effects.clear()
  fx.forEach(({ g, a }) => {
    scene.remove(g)
    a.geometry.dispose()
    a.material.dispose()
  })
  fx.length = 0
  hud.querySelectorAll('.number').forEach((n) => n.remove())
}
const start = { x: 0, z: 26, name: 'Dawn Meadow' }
function resumePoint() {
  clearCombat()
  focused = false
  queued = null
  dodgeTime = 0
  if (arena) {
    warp(battlefield(), true)
    return
  }
  if (data.koyo) {
    warp(harbor)
    hp = maxHp()
    return
  }
  const s = sites[data.stage - 1]
  player.set(s ? s.x : 0, 0, s ? s.z + 2 : 26)
  player.y = height(player.x, player.z)
  const target = sites[data.stage]
  yaw = angle = target ? Math.atan2(player.x - target.x, player.z - target.z) : 0
  vy = 0
  air = glide = false
  hp = maxHp()
  stamina = 1
  inv = 2
  lock = 0
  strike = dash = 0
  cd.forEach((c) => c.fill(0))
  spawn(data.stage)
}
region(data.koyo)
if (data.stage || data.koyo) resumePoint()
else spawn(0)
function switchHero(i, silent = false) {
  if (i === 3 && !data.rin) return
  if (i === active && !silent) return
  $('party').children[3].hidden = !data.rin
  $('party').classList.toggle('four', data.rin)
  data.hero = i
  if (!silent) save()
  if (!silent) {
    strike = 0
    lock = 0
    queued = null
    models[i].root.rotation.y = models[active].root.rotation.y
  }
  active = i
  models.forEach((m, n) => {
    m.root.visible = i === n
    $('party').children[n].classList.toggle('on', i === n)
  })
  hud.style.setProperty('--el', party[i].color)
  $('a2').querySelector('svg').outerHTML = icon(i === 3 ? 'storm' : 'sword')
  $('a2').title = i === 3 ? 'Lightning bolt' : 'Sword attack'
  $('a1').querySelector('svg').outerHTML = icon(party[i].element.toLowerCase())
  $('a1').title = party[i].skill + ' (E)'
  $('a0').title = party[i].burst + ' (Q)'
  if (!silent) {
    sfx(460, 900)
    ring(player, party[i].color, 1.53)
    effects.cast(player, i === 3 ? 4 : i, 15, 1)
  }
}
switchHero(data.hero, true)
function ringBell() {
  if (!data.koyo || !data.rin || arena || data.bells.length === 3) return
  const bell = objective()
  if (dist(bell) > 4.5 || foes.some((e) => e.hp > 0)) return
  if (active !== data.bells.length) {
    toast('Use ' + bell.hero + '’s ' + bell.name + ' skill')
    return
  }
  data.bells.push(active)
  data.crystals += 2
  data.heals++
  hp = maxHp()
  effects.cast(V(bell.x, 2, bell.z), active, 66, 3.7)
  sfx(808, 414, 1.27, 'sine', 0.14)
  toast(data.bells.length === 3 ? 'Mirror Lake is open' : bell.name + ' bell  ·  Sky crystals +2')
  spawn(data.stage)
  nextMap = 0
  save()
}
function attack(kind, drop = 0) {
  if (diving !== null) return
  if (paused || flight || cd[active][kind] > 0) return
  if (lock > 0) {
    if (kind !== 2 && lock < 0.42) queued = kind
    return
  }
  queued = null
  if (kind === 2 && air && player.y - height(player.x, player.z) > 1.16) {
    diving = player.y
    glide = false
    vy = -19
    strike = 0
    dash = 0
    sfx(880, 111, 0.42, 'triangle')
    return
  }
  const basic = kind === 2 && drop === 0,
    burst = kind === 0,
    c = party[active].color
  if (!basic && !drop) cd[active][kind] = burst ? 14 : 4.8
  lock = basic ? 0.32 : burst ? 0.68 : 0.41
  strike = 0.32
  if (basic) {
    chain = time - lastBasic > 0.72 ? 0 : (chain + 1) % 3
    lastBasic = time
    sfx(360, 56, 0.17, 'triangle', 0.086)
  } else {
    sfx(burst ? 68 : 510, burst ? 610 : 72, 0.7, 'triangle', 0.14)
    inv = Math.max(inv, burst ? 0.84 : 0.34)
  }
  let r = basic ? 3.4 : burst ? 10 : 6.4
  const storm = active === 3
  if (storm) r = basic ? 10 : burst ? 15 : 12
  if (drop) {
    r = Math.min(7.5, 4.4 + drop * 0.27)
    shake = 0.124
    sfx(123, 39, 0.42, 'triangle', 0.11)
    toast('Plunge  ·  ' + party[active].element)
  }
  const targets = foes
    .filter((e) => e.hp > 0 && dist(e.p) < r && Math.abs(e.p.y - player.y) < 4)
    .sort((a, b) => dist(a.p) - dist(b.p))
  if (targets.length) connect()
  if (targets.length) angle = Math.atan2(player.x - targets[0].p.x, player.z - targets[0].p.z)
  if (storm) {
    if (basic) targets.splice(1)
    const p = player.clone().add(V(0, 1.37, 0))
    const q =
      targets[0]?.p.clone().add(V(0, arena ? 2 : 1, 0)) ||
      p.clone().add(V(-sin(angle) * r, 0, -cos(angle) * r))
    bolt.cast(p, q)
    ring(q, c, basic ? 0.76 : 2.86, 0.28)
    if (!basic) ring(player, c, r, 0.52)
    sfx(727, 59, 0.16, 'sawtooth', 0.019)
  } else ring(player, basic ? '#fff0bc' : c, r, basic ? 0.28 : 0.61, basic ? 'slash' : 'pulse')
  if (!basic) {
    aura.add(player, active, burst || drop >= 6)
    effects.cast(player, storm ? 4 : active, burst ? 90 : 42, r * 0.75)
    if (burst) toast(party[active].burst)
  }
  if (burst) {
    ring(player, '#fff6ce', r * 0.74, 0.83)
    shake = 0.14
  }
  if (!basic && !drop && active === 2) {
    let h = Math.min(maxHp() - hp, burst ? 430 : 135)
    hp = Math.min(maxHp(), hp + h)
    if (h) floating(player, '+' + h, c)
  }
  for (let e of targets) {
    let hit = Math.round(
      (drop ? Math.min(375, 95 + drop * 21) : basic ? 55 + chain * 12 : burst ? 275 : 126) *
        (1 + data.power * 0.23 + data.stage * 0.11),
    )
    if (!basic) {
      if (e.mark > 0 && e.element !== active) {
        const reaction =
          storm || e.element === 3
            ? ['Overload', 'Hailstorm', 'Cyclone'][Math.min(active, e.element)]
            : ['', 'Shatter', 'Wildfire', 'Blizzard'][active + e.element]
        floating(e.p, reaction, c, 3.2)
        hit *= 2
        if (data.relic === 'petal' && hp < maxHp()) {
          const restored = Math.min(maxHp() - hp, 80)
          hp += restored
          floating(player, '+' + restored, '#80ffb1')
        }
        e.mark = 0
        ring(e.p, c, 2.7)
      } else {
        e.mark = 6
        e.element = active
      }
      if (storm) e.recover += 0.75
      if (active === 0) hit = Math.round(hit * 1.29)
      if (active === 2 && !e.animate && e.wind <= 0 && dist(e.p) > 2) {
        const v = player.clone().sub(e.p)
        v.y = 0
        e.p.addScaledVector(v.normalize(), Math.min(2.5, dist(e.p) - 1.7))
      }
      if (active === 1) e.chill = burst ? 4 : 2.4
    }
    if (storm && basic) hit = Math.round(hit * 0.73)
    if (data.relic === 'sun' && basic && chain === 2) hit = Math.round(hit * 1.65)
    if (data.relic === 'azure' && burst) hit = Math.round(hit * 1.25)
    if (e.animate && !e.rage && e.hp - hit <= e.max * 0.5) {
      hit = e.hp - e.max * 0.5
      e.surge = false
      e.rage = true
      e.chill = e.wind = 0
      e.recover = 0.25
      e.zones.forEach((z) => (z.root.visible = false))
      ring(e.p, 0xff3d48, 8)
      toast(data.koyo ? 'High tide  ·  Jump over the waves' : 'Eclipse  ·  Dodge the falling stars')
    }
    e.hp -= hit
    effects.cast(e.p, storm ? 4 : basic ? 3 : active, basic ? 8 : 22, basic ? 0.83 : 1.44)
    if (basic && chain === 2 && !e.animate) e.recover = Math.max(e.recover, 0.45)
    shake = Math.max(shake, 0.052)
    floating(e.p, hit, basic ? 'white' : c)
    e.g.rotation.z = e.animate ? 0.095 : 0.24
    if (e.animate) e.chill = Math.min(0.65, e.chill)
    if (e.hp <= 0) {
      e.hp = 0
      ring(e.p, 0xf0cbff, 1.55)
      e.label.hidden = true
      e.root.visible = false
      e.zones.forEach((z) => (z.root.visible = false))
      if (arena) {
        if (data.koyo) {
          if (!data.dragon) data.crystals += 5
          data.dragon = true
          wave.root.visible = false
        } else data.clear = true
        save()
        openPanel('win')
      }
      sfx(720, 193, 0.42)
    }
  }
  if (!basic && !drop) ringBell()
}
function hurt(e, zone) {
  let p = zone.root.position
  ring(p, 0xff5045, zone.radius, 0.33)
  effects.cast(p, 0, 18, zone.radius)
  if (dist(p) > zone.radius || player.y - p.y > 1.26) return
  takeHit(e)
}
function takeHit(e) {
  if (inv > 0) {
    if (dodgeTime > 0) {
      dodgeTime = 0
      cd[active][1] = 0
      stamina = 1
      if (data.relic === 'lantern') cd[active][0] = 0
      toast(data.relic === 'lantern' ? 'Perfect dodge  ·  Burst ready' : 'Perfect dodge  ·  Skill ready')
      effects.cast(player, 3, 38, 2.4)
      sfx(290, 1280, 0.42)
    }
    return
  }
  let damage = e.animate ? (e.rage ? 325 : 260) : e.boss ? 238 : 92 + data.stage * 18
  if (data.relic === 'amber') damage = Math.round(damage * 0.85)
  hp = Math.max(0, hp - damage)
  inv = 0.69
  shake = 0.17
  flash = 0.7
  floating(player, '−' + damage, '#ff987a')
  sfx(151, 33, 0.33, 'triangle', 0.14)
  if (hp === 0) openPanel('down')
}
function charge(e) {
  if (data.koyo && e.animate && e.cycle % 2 === 0) {
    e.cycle++
    e.surge = true
    e.charge = e.wind = e.rage ? 0.94 : 1.27
    toast('Tidal wave  ·  Jump or dodge')
    sfx(91, 306, 0.81, 'triangle')
    return
  }
  let ranged = e.ranged || (e.animate && (e.cycle++ % 3 !== 1 || dist(e.p) > 4.6))
  e.wind = e.charge = e.rage ? 0.78 : e.animate ? 1.16 : 0.93
  if (!ranged) e.zones[0].aim(e.p.x, e.p.z, e.animate ? 5 : e.boss ? 3.76 : 2.65, false)
  else {
    const a = time * 2
    for (let i = 0; i < (e.rage ? 3 : 1); i++) {
      const k = i === 1 ? 1 : i === 2 ? -1 : 0
      e.zones[i].aim(player.x + cos(a) * k * 3.82, player.z + sin(a) * k * 3.82, e.animate ? 2.23 : 1.8, true)
    }
  }
  if (e.animate) sfx(150, 361, e.charge, 'triangle', 0.09)
}
function enemyStep(e, dt) {
  if (e.hp <= 0) return
  let d = dist(e.p)
  e.recover -= dt
  e.chill -= dt
  e.mark -= dt
  e.g.rotation.z *= Math.exp(-12 * dt)
  e.root.rotation.y = Math.atan2(player.x - e.p.x, player.z - e.p.z)
  e.g.position.y = e.animate
    ? 0.15 + 0.11 * sin(time * 2)
    : 0.075 + 0.138 * Math.abs(sin(time * 3)) + (e.ranged ? 0.55 : 0)
  e.animate?.(time, e.wind > 0, e.rage)
  if (e.chill <= 0) {
    if (e.wind > 0) {
      e.wind -= dt
      if (e.surge && e.wind <= 0) {
        wave.launch(e.p)
        e.surge = false
        sfx(327, 50, 0.58, 'triangle')
      }
      for (let zone of e.zones)
        if (zone.root.visible) {
          zone.charge(1 - e.wind / e.charge)
          if (e.wind <= 0) {
            zone.root.visible = false
            hurt(e, zone)
          }
        }
      if (e.wind <= 0) e.recover = e.rage ? 0.74 : e.animate ? 1.15 : 1.7
    } else if (d < (arena ? 30 : 12)) {
      let reach = e.animate ? 3 : e.ranged ? 7 : e.boss ? 2.5 : 1.74
      if (e.recover <= 0 && (d <= reach || e.animate || e.ranged)) charge(e)
      else if (d > reach) {
        let a = e.root.rotation.y,
          speed = e.rage ? 2.66 : 1.94
        e.p.x += sin(a) * dt * speed
        e.p.z += cos(a) * dt * speed
        for (let f of foes)
          if (f !== e && f.hp > 0) {
            let v = e.p.clone().sub(f.p)
            v.y = 0
            if (v.length() < 1.68) e.p.addScaledVector(v.normalize(), dt * 1.35)
          }
      }
    }
  }
  const site = arena ? battlefield() : objective(),
    bound = arena ? 8 : data.koyo ? 6.3 : 9.4
  if (Math.hypot(e.p.x - site.x, e.p.z - site.z) > bound) {
    const a = Math.atan2(e.p.x - site.x, e.p.z - site.z)
    e.p.x = site.x + bound * sin(a)
    e.p.z = site.z + bound * cos(a)
  }
  e.p.y = Math.max(0.15, height(e.p.x, e.p.z))
  if (!arena) {
    e.g.scale.y = e.sz * (e.wind > 0 ? 0.72 : 1 + 0.04 * sin(time * 5))
    e.g.children[0].material.emissive.set(e.chill > 0 ? 0x1597ca : e.wind > 0 ? 0x7c1c19 : 0)
  }
  if (!arena && d < 13) {
    e.label.querySelector('i').style.width = (e.hp / e.max) * 100 + '%'
    let l = e.label.firstChild
    l.textContent =
      (data.koyo
        ? 'Veil fox'
        : e.boss
          ? 'Crown Warden'
          : e.ranged
            ? 'Starcaller'
            : 'Lv. ' + (data.stage + 1)) + (e.mark > 0 ? ' · ' + party[e.element].element : '')
    l.style.color = e.mark > 0 ? party[e.element].color : 'white'
    screen(e.label, e.p, e.sz * 1.77 + 0.44)
  } else e.label.hidden = true
}
function interact() {
  if (!focus) return
  if (focus.type === 'rin') {
    openPanel('rin')
    return
  }
  if (focus.type === 'dragon') {
    warp(pool, true)
    toast('Mirror Lake  ·  Nami')
    return
  }
  if (focus.type === 'bell') {
    if (active !== data.bells.length) switchHero(data.bells.length)
    if (cd[active][1] > 0) {
      toast('Skill ready in ' + Math.ceil(cd[active][1]) + 's')
      return
    }
    attack(1)
    return
  }
  if (focus.type === 'current') {
    vy = 16.5
    air = glide = true
    stamina = 1
    angle = yaw
    focus = null
    sfx(112, 870, 0.72, 'triangle')
    effects.cast(player, 2, 25, 1.42)
    toast('Gliding  ·  Jump again to land')
    return
  }
  if (focus.type === 'gate') {
    trial = data.clear
    warp(battlefield(), true)
    toast(trial ? 'Sun Court  ·  Rematch' : 'Sun Court  ·  The last guardian')
    return
  }
  if (focus.type === 'cache') {
    data.opened.push(focus.obj.id)
    data.heals++
    data.crystals += 2
    effects.cast(focus.obj.position, 3, 45, 1.6)
    sfx(415, 1350, 0.52)
    toast('Sky crystals +2  ·  Tonic +1')
  } else if (focus.type === 'loot') {
    const o = focus.obj
    o.visible = false
    data.collected.push(o.userData.i)
    data.crystals++
    sfx(789, 1480, 0.37)
    toast('Sky crystal  +1')
    ring(o.position, 0x6ffaf4, 1.27)
  } else {
    data.stage++
    data.heals++
    hp = maxHp()
    data.crystals += 2
    sfx(258, 1099, 0.83)
    ring(player, 0xffe17b, 6, 0.9)
    spawn(data.stage)
    if (data.stage === 3) toast('Sun Court unlocked  ·  Enter the portal')
    else {
      toast('Shrine awakened  ·  Level ' + (data.stage + 1))
      const s = sites[data.stage]
      yaw = Math.atan2(player.x - s.x, player.z - s.z)
    }
  }
  focus = null
  save()
}
function clearInput() {
  pinch = drag = null
  joy = null
  keys.clear()
  hold = null
  stickX = stickY = 0
  $('stick').firstChild.style.transform = ''
}
function closePanel() {
  if (hp <= 0) return
  if (paused === 'finish') endFlight()
  if (paused === 'win') {
    warp(data.koyo ? harbor : sites[2])
    trial = false
  }
  paused = ''
  syncMusic()
  $('modal').hidden = true
  for (const n of hud.children) if (n !== $('modal')) n.inert = false
  clearInput()
}
function heal() {
  if (!data.heals || hp === maxHp()) {
    if (!paused) toast(!data.heals ? 'No tonics left' : 'Health is full')
    return
  }
  hp = Math.min(maxHp(), hp + 450)
  data.heals--
  save()
  sfx(428, 855)
  toast('Healing tonic used')
  closePanel()
}
function startFlight() {
  if (!flight) landing = { p: player.clone(), yaw, angle, pitch }
  flight = beginFlight(scene, Number(data.koyo))
  clearCombat()
  hud.classList.add('flying')
  $('raceUI').hidden = false
  $('toast').style.opacity = 0
  shadow.visible = false
  shake = 0
  guide(time, 0, player, yaw, false)
  paused = ''
  closePanel()
  sfx(170, 760, 0.36)
}
function endFlight() {
  flight.close()
  flight = null
  hud.classList.remove('flying')
  $('raceUI').hidden = true
  player.copy(landing.p)
  yaw = landing.yaw
  angle = landing.angle
  pitch = landing.pitch
  models[active].root.rotation.set(0, angle, 0, 'XYZ')
  clearCombat()
  nextMap = 0
  paused = ''
}
function fly(dt) {
  const s = flight.state
  const dx = pressed('d') + pressed('arrowright') - pressed('a') - pressed('arrowleft') + stickX
  const dy = pressed('w') + pressed('arrowup') - pressed('s') - pressed('arrowdown') - stickY
  flight.step(dt, dx, dy, (pass, perfect) => {
    if (pass) {
      effects.cast(player, perfect ? 3 : 2, 42, 2.56)
      sfx(450, perfect ? 1700 : 1210, 0.27)
    } else sfx(189, 89, 0.2, 'triangle')
  })
  flight.draw(player, camera, models[active], time, data.dragon)
  landscape(time, camera, player, !data.quality, data.mood)
  if (data.koyo) coast.update(time, camera, player, data)
  effects.step(dt)
  flightHud(flight, raceTime(s.elapsed || 0.001))
  renderer.render(scene, camera)
  if (!s.done) return
  const previous = data.times[s.index],
    last = data.gates[s.index]
  const reward = medals(s.hits) - medals(last)
  report = {
    ...s,
    record: !previous || s.score < previous,
    earned: Math.max(0, reward),
    unlocked: last < 8 && s.hits >= 8,
  }
  if (report.record) data.times[s.index] = s.score
  data.gates[s.index] = Math.max(s.hits, last)
  data.crystals += report.earned
  save()
  sfx(410, 1150, 0.5)
  openPanel('finish')
}
function restoreSave() {
  if (!pendingSave) return
  data = pendingSave
  pendingSave = null
  arena = trial = false
  $('voyage').hidden = false
  wave.root.visible = false
  focus = null
  pitch = 0.105
  zoom = 5.6
  recenter = false
  nextMap = 0
  loot.forEach((o, i) => (o.visible = !data.collected.includes(i)))
  region(data.koyo)
  switchHero(data.hero, true)
  quality()
  resumePoint()
  save()
  closePanel()
  toast('Journey restored')
}
function openPanel(id) {
  if (flight && id !== 'finish') id = 'racePause'
  clearInput()
  paused = id
  $('modal').hidden = false
  for (const n of hud.children) if (n !== $('modal')) n.inert = true
  $('close').hidden = id === 'down' || id === 'win'
  const btn = (id, title, disabled = false) =>
    '<button id="' + id + '" ' + (disabled ? 'disabled' : '') + '>' + title + '</button>'
  const row = (a, b) => '<div class="row"><span>' + a + '</span><span>' + b + '</span></div>'
  const heading = (t) => '<h2>' + t + '</h2>'
  const inFight = arena || foes.some((e) => e.hp > 0 && dist(e.p) < 10)
  const travel = data.koyo
    ? [harbor, ...bells.slice(0, data.bells.length)]
    : [start, ...sites.slice(0, data.stage)]
  const crossing = data.koyo ? 'Aster' : 'Koyo'
  const travelButton = btn('sail', 'Travel to ' + crossing, inFight)
  const unavailable = inFight ? '<p>Finish the fight or move to a safe area to travel.</p>' : ''
  const intro = '<div class="villageArt" role="img" aria-label="Koyo and its guardian Nami"></div>'
  $('panel').className = id === 'm' ? 'atlas' : ''
  let html = ''
  const route = Number(data.koyo)
  const stars = (n) =>
    '<div class="medals">' +
    [1, 2, 3].map((v) => '<i class="' + (medals(n) >= v ? 'gold' : '') + '">★</i>').join('') +
    '</div>'
  const relicName = route ? 'Thunder pearl' : 'Wind feather'
  const banner =
    '<div class="raceBanner">' +
    icon('wings') +
    '<h3>' +
    tracks[route] +
    '</h3><span>' +
    (route ? 'Koyo' : 'Aster') +
    ' &nbsp; · &nbsp; 14 gates</span></div>'
  if (id === 'g') {
    html =
      heading('Sky races') +
      banner +
      '<p>Steer with WASD, arrow keys or the joystick. Move up to climb. Follow the small guide to line up with each gate.</p>' +
      '<p>Press Shift or tap Boost for extra speed. Gates recharge it. Each miss adds two seconds.</p>' +
      row('Best time', raceTime(data.times[route])) +
      row('Best run · ' + data.gates[route] + ' gates', stars(data.gates[route])) +
      '<p>Earn a star at 4, 8 and 12 gates. ' +
      (data.gates[route] >= 8 ? relicName + ' unlocked.' : 'Pass 8 to unlock the ' + relicName + '.') +
      '</p>' +
      unavailable +
      (air ? '<p>Land before starting a race.</p>' : '') +
      btn('takeOff', 'Start race', inFight || air) +
      btn('cross', 'Change island')
  } else if (id === 'racePause') {
    html =
      heading('Race paused') +
      banner +
      '<p>Steer into the rings and use Shift or Boost when charged. Restarting or leaving this race discards this run.</p>' +
      btn('return', 'Resume') +
      btn('takeOff', 'Restart') +
      btn('land', 'Leave race')
  } else if (id === 'finish') {
    html =
      heading(report.record ? 'New best time' : 'Finish line') +
      banner +
      stars(report.hits) +
      row('Gates cleared', report.hits + ' / 14') +
      row('Flight time', raceTime(report.elapsed)) +
      row('Miss penalty', '+' + 2 * (14 - report.hits) + ' s') +
      row('Final time', raceTime(report.score)) +
      row('Best time', raceTime(data.times[route])) +
      (report.earned ? row('Sky crystals', '+' + report.earned) : '') +
      (report.unlocked ? '<p>' + relicName + ' unlocked. Equip it in the travel bag.</p>' : '') +
      btn('takeOff', 'Race again') +
      btn('land', 'Return to island')
  } else if (id === 'relics') {
    html =
      heading('Party relics') +
      '<p>Equip one relic to give the whole party its effect.</p><div class="relicGrid">' +
      relics
        .map((r) => {
          const current = data.relic === r.id,
            locked = !r.ready(data)
          return (
            '<button id="relic-' +
            r.id +
            '" aria-pressed="' +
            current +
            '" ' +
            (locked ? 'disabled' : '') +
            '>' +
            icon(r.icon) +
            '<strong>' +
            r.name +
            '</strong><span>' +
            r.effect +
            '</span><em>' +
            (locked ? r.goal : current ? 'Equipped · Remove' : 'Equip') +
            '</em></button>'
          )
        })
        .join('') +
      '</div>' +
      btn('bag', 'Travel bag')
  } else if (id === 'backup') {
    pendingSave = null
    html =
      heading('Save files') +
      '<p>Download your quests, party, race records and settings. To continue on another device, open Starfall there and import this file.</p>' +
      row('Aster shrines', data.stage + ' / 3') +
      row('Koyo bells', data.bells.length + ' / 3') +
      row('Sky crystals', data.crystals) +
      '<p id="saveMessage" role="status">' +
      (storageOK
        ? 'Saves stay in this browser.'
        : 'Automatic saving is unavailable. Download a copy before leaving.') +
      '</p>' +
      '<input id="chooseSave" type="file" accept=".json,application/json" hidden>' +
      btn('downloadSave', 'Download save') +
      btn('uploadSave', 'Import save') +
      btn('settings', 'Settings')
  } else if (id === 'loadSave' && pendingSave) {
    html =
      heading('Restore journey?') +
      '<p>Restoring this file will replace your current journey on this device.</p>' +
      row('Island', pendingSave.koyo ? 'Koyo' : 'Aster') +
      row('Aster shrines', pendingSave.stage + ' / 3') +
      row('Koyo bells', pendingSave.bells.length + ' / 3') +
      row('Sky crystals', pendingSave.crystals) +
      btn('restoreSave', 'Restore journey') +
      btn('cancelSave', 'Cancel')
  } else if (id === 'voyage') {
    html =
      heading('The crossing') +
      intro +
      '<h3>' +
      (data.koyo ? 'Aster · Echoes of the Sky' : 'Koyo · The three bells') +
      '</h3><p>' +
      (data.koyo
        ? 'Return to Dawn Meadow to awaken the shrines and open the Sun Court.'
        : 'Meet Rin in a village of red bridges and cherry trees. Ring the three bells to call the dragon of Mirror Lake.') +
      '</p>' +
      unavailable +
      travelButton +
      btn('openMap', 'Local map')
  } else if (id === 'rin') {
    html =
      '<div class="rinArt"></div>' +
      heading('Rin · Storm keeper') +
      '<p>“Nami used to swim beneath these bridges. Then the foxes stole the voices of our bells. Help me bring her back.”</p><p>Strike from a distance with Rin. Defeat each fox, then use the matching hero’s skill beside the bell.</p>' +
      btn('join', 'Invite Rin to the party') +
      btn('return', 'Later')
  } else if (id === 'j' && data.koyo) {
    html =
      heading('The Bells of Koyo') +
      intro +
      '<p>' +
      (data.dragon
        ? 'Nami is free. Visit Mirror Lake to challenge her again.'
        : arena
          ? 'Jump over Nami’s waves and dodge the falling stars.'
          : !data.rin
            ? 'Find Rin under the lanterns at the quay.'
            : data.bells.length < 3
              ? 'Defeat the fox and use ' +
                objective().hero +
                '’s skill near the ' +
                objective().name +
                ' bell.'
              : 'Walk to the center of Mirror Lake and call Nami.') +
      '</p>' +
      bells
        .map((b, i) =>
          row(
            b.name + ' · ' + b.hero,
            data.bells.includes(i) ? 'Ringing' : i === data.bells.length && data.rin ? 'Tracked' : 'Silent',
          ),
        )
        .join('') +
      row('Mirror Lake', data.dragon ? 'Restored' : data.bells.length === 3 ? 'Open' : 'Sealed') +
      btn('openMap', 'View map')
  } else if (id === 'win' && data.koyo) {
    html =
      heading(trial ? 'Trial complete' : 'The voice of the lake') +
      intro +
      '<p>Three notes drift over the water. The shadows leave Nami’s eyes and the tide settles around the village.</p>' +
      (!trial
        ? row('Sky crystals', '+5') +
          row('Glider unlocked', 'Tidewings') +
          '<p>Your party now glides 29% faster on both islands.</p>'
        : '') +
      btn('leave', 'Return to the quay') +
      btn('again', 'Rematch')
  } else if (id === 'down' || id === 'win') {
    html =
      id === 'down'
        ? heading('The party has fallen') +
          (arena
            ? '<p>Try again with full health, or leave to explore and upgrade your weapons.</p>'
            : '<p>Return to your last checkpoint with full health. Your items and upgrades are safe.</p>') +
          btn('retry', 'Try again') +
          (arena ? btn('leave', data.koyo ? 'Return to the quay' : 'Return to Sunwatch') : '')
        : heading(trial ? 'Trial complete' : 'The skies awaken') +
          '<div class="seal">' +
          icon('star') +
          '</div><p>The Sunkeeper lowers its guard. Light pours through the citadel, and the three shrines answer from below.</p>' +
          row('Treasure found', data.opened.length + ' / ' + caches.length) +
          row('Crystals gathered', data.collected.length + ' / ' + loot.length) +
          '<p>Visit the Sunwatch portal to challenge a stronger Sunkeeper.</p>' +
          btn('leave', 'Return to Aster') +
          btn('again', 'Rematch')
  } else if (id === 'm') {
    html =
      heading(data.koyo ? 'Koyo' : 'Isles of Aster') +
      '<div class="mapgrid"><canvas id="large" width="820" height="820"></canvas><section><h3>Fast travel</h3>' +
      (inFight ? '<p>Unavailable in combat.</p>' : '') +
      travel.map((s, i) => btn('travel' + i, s.name, inFight)).join('') +
      travelButton +
      (data.koyo
        ? '<h3>Map key</h3><p class="legend eastKey"><span>◆</span> Objective<br><span>◆</span> Bell<br><span>◆</span> Veil fox</p></section></div>'
        : '<h3>Map key</h3><p class="legend"><span>◆</span>  Objective<br><span>◆</span>  Sky crystal<br><span>◆</span>  Treasure chest<br><span>◆</span>  Guardian<br>↟  Wind current</p></section></div>')
  } else if (id === 'h') {
    html =
      heading('Controls') +
      [
        ['Move', 'W A S D  /  joystick'],
        ['Camera', 'Drag  /  arrow keys'],
        ['Zoom', 'Mouse wheel  /  pinch'],
        ['Attack', 'Click or hold J'],
        ['Plunging strike', 'Attack while gliding'],
        ['Skill  /  burst', 'E  /  Q'],
        ['Sky races', 'G'],
        ['Switch hero', '1  2  3  4'],
        ['Travel between regions', 'V'],
        ['Jump  /  glide', 'Space  /  twice'],
        ['Dodge', 'Shift'],
        ['Focus target', 'C  /  crosshair'],
        ['Collect  /  awaken', 'F'],
        ['Map  /  bag  /  tonic', 'M  /  B  /  R'],
        ['Journal  /  pause', 'T  /  Esc'],
      ]
        .map((a) => row(...a))
        .join('') +
      '<p>Tap portraits and action icons on touchscreens. Chain five hits to shorten every hero’s skill cooldown by a second. The numbers on portraits show how long until their next skill.</p>'
  } else if (id === 'j') {
    html =
      heading('Echoes of the Sky') +
      '<p>' +
      (data.clear
        ? 'The Sun Court is free. Return to Sunwatch for a harder rematch.'
        : arena
          ? 'Defeat the Sunkeeper. Sidestep marked strikes or dodge just before impact to refresh your skill.'
          : data.stage === 3
            ? 'Approach the Sunwatch shrine and use the portal to reach the Sun Court.'
            : 'Defeat the guardians at each shrine, then approach the golden crystal and awaken it.') +
      '</p>' +
      sites
        .map((s, i) =>
          row(i + 1 + ' · ' + s.name, i < data.stage ? 'Awakened' : i === data.stage ? 'Tracked' : 'Sealed'),
        )
        .join('') +
      row('4 · Sun Court', data.clear ? 'Restored' : data.stage === 3 ? 'Open' : 'Sealed') +
      '<p>Chain skills from different heroes within six seconds for double damage. Dodge the red rings or jump before they strike.</p>' +
      party
        .slice(0, data.rin ? 4 : 3)
        .map(
          (p, i) =>
            '<div class="row"><div class="portrait hero' +
            i +
            '" style="--offset:' +
            i * 50 +
            '%"></div><strong>' +
            p.name +
            '</strong><span>' +
            p.skill +
            ' / ' +
            p.burst +
            '</span></div>',
        )
        .join('') +
      '<p>Aria deals extra damage. Kael freezes enemies. Lumi draws foes in and heals the party. ' +
      (data.rin ? 'Rin strikes from a distance.' : 'Visit Koyo to recruit a fourth hero.') +
      '</p>' +
      btn('openMap', 'View map')
  } else if (id === 'b') {
    html =
      heading('Travel bag') +
      '<div class="supplies">' +
      [
        ['crystal', data.crystals, 'Crystals'],
        ['tonic', data.heals, 'Tonics'],
        ['cache', data.opened.length + '/' + chests.length, 'Chests'],
      ]
        .map(([i, n, t]) => '<div>' + icon(i) + '<strong>' + n + '</strong>' + t + '</div>')
        .join('') +
      '</div>' +
      row('Party relic', btn('relics', relics.find((r) => r.id === data.relic)?.name || 'Choose relic')) +
      row('Weapon bonus', '+' + data.power * 23 + '%') +
      row('Glider', data.dragon ? 'Tidewings · +29% speed' : 'Skyfeather') +
      '<p>Use a tonic to restore up to 450 HP or spend three crystals to increase party damage by 23%.</p>' +
      btn('drink', 'Use tonic', !data.heals || hp === maxHp()) +
      btn(
        'upgrade',
        data.power >= 5 ? 'Max level' : 'Upgrade · 3 crystals',
        data.crystals < 3 || data.power >= 5,
      ) +
      btn('brew', 'Brew tonic · 2 crystals', data.crystals < 2)
  } else if (id === 'reset') {
    html =
      heading('New journey') +
      '<p>Starting over will clear the saved quest and inventory on this device.</p>' +
      btn('confirm', 'Start over') +
      btn('return', 'Cancel')
  } else {
    html =
      heading('Starfall') +
      row('Music', btn('music', data.music ? 'On' : 'Off')) +
      row('Sound effects', btn('sound', data.sound ? 'On' : 'Off')) +
      row('Time of day', btn('mood', ['Day', 'Dusk', 'Night'][data.mood])) +
      row('Companion', btn('guidePet', data.guide ? 'On' : 'Off')) +
      row('Camera shake', btn('shake', data.shake ? 'On' : 'Off')) +
      row('Graphics', btn('quality', data.quality ? 'High' : 'Performance')) +
      row('Save files', btn('backups', 'Manage')) +
      row('How to play', btn('guide', 'Controls')) +
      '<p>' +
      (storageOK
        ? 'Quest progress saves automatically in this browser.'
        : 'Automatic saving is unavailable. Download a save before leaving.') +
      '</p>' +
      btn('return', 'Resume') +
      (arena ? btn('leave', data.koyo ? 'Leave lake' : 'Leave court') : '') +
      btn('reset', 'New journey')
  }
  $('content').innerHTML = html
  $('content').scrollTop = 0
  if (id === 'relics')
    for (const r of relics) {
      $('relic-' + r.id).onclick = () => {
        if (!r.ready(data)) return
        data.relic = data.relic === r.id ? '' : r.id
        sfx(526, 1190)
        save()
        openPanel('relics')
      }
    }
  if (id === 'backup')
    $('chooseSave').onchange = async (e) => {
      const file = e.target.files[0]
      if (!file) return
      try {
        const preview = await previewBackup(file)
        if (!e.target.isConnected) return
        pendingSave = preview
        openPanel('loadSave')
      } catch {
        if (e.target.isConnected)
          $('saveMessage').textContent = 'This file is not a valid Starfall save. Your journey is unchanged.'
        e.target.value = ''
      }
    }
  if (id === 'm') {
    map($('large'), player, yaw, 116, data, loot, foes, arena)
    travel.forEach(
      (s, i) =>
        ($('travel' + i).onclick = () => {
          if (!inFight) {
            warp(s)
            closePanel()
            toast(s.name)
          }
        }),
    )
  }
  for (const [id, prop] of [
    ['music', 'music'],
    ['guidePet', 'guide'],
    ['shake', 'shake'],
    ['mood', 'mood'],
  ]) {
    if ($(id))
      $(id).onclick = () => {
        data[prop] = prop === 'mood' ? (data.mood + 1) % 3 : !data[prop]
        syncMusic()
        save()
        openPanel('escape')
      }
  }
  for (let [el, fn] of Object.entries({
    takeOff: () => {
      if (flight || (!inFight && !air)) startFlight()
    },
    land: () => {
      endFlight()
      closePanel()
    },
    cross: () => openPanel('voyage'),
    bag: () => openPanel('b'),
    relics: () => openPanel('relics'),
    backups: () => openPanel('backup'),
    settings: () => openPanel('escape'),
    downloadSave: () => backup(data),
    uploadSave: () => $('chooseSave').click(),
    cancelSave: () => openPanel('backup'),
    restoreSave,
    sail: () => {
      if (!inFight) {
        warp(data.koyo ? start : harbor)
        closePanel()
        toast(data.koyo ? 'Koyo  ·  Lantern Quay' : 'Aster  ·  Dawn Meadow')
      }
    },
    join: () => {
      data.rin = true
      switchHero(3)
      spawn(data.stage)
      closePanel()
      nextMap = 0
      toast('Rin joined  ·  Storm')
    },
    leave: () => {
      paused = ''
      trial = false
      warp(data.koyo ? harbor : sites[2])
      closePanel()
    },
    again: () => {
      paused = ''
      trial = true
      warp(battlefield(), true)
      closePanel()
    },
    brew: () => {
      data.crystals -= 2
      data.heals++
      save()
      sfx(440, 980)
      openPanel('b')
    },
    retry: () => {
      resumePoint()
      closePanel()
    },
    return: closePanel,
    reset: () => openPanel('reset'),
    confirm: () => {
      arena = trial = false
      $('voyage').hidden = false
      data = {
        ...fresh(),
        quality: data.quality,
        sound: data.sound,
        mood: data.mood,
        guide: data.guide,
        music: data.music,
        shake: data.shake,
      }
      region(false)
      wave.root.visible = false
      clearCombat()
      focus = null
      queued = null
      pitch = 0.105
      zoom = 5.6
      recenter = false
      save()
      loot.forEach((o) => (o.visible = true))
      cd.forEach((a) => a.fill(0))
      switchHero(0, true)
      resumePoint()
      closePanel()
    },
    drink: heal,
    upgrade: () => {
      data.crystals -= 3
      data.power++
      save()
      sfx(364, 1180, 0.6)
      openPanel('b')
    },
    sound: () => {
      data.sound = !data.sound
      enableAudio()
      sfx(466, 571)
      save()
      openPanel('escape')
    },
    quality: () => {
      data.quality = !data.quality
      save()
      quality()
      openPanel('escape')
    },
    guide: () => openPanel('h'),
    openMap: () => openPanel('m'),
  }))
    if ($(el)) $(el).onclick = fn
}
$('close').onclick = closePanel
$('modal').onclick = (e) => {
  if (e.target === $('modal')) closePanel()
}
function action(k) {
  enableAudio()
  if (paused) {
    if (k === 'escape' || k === paused) closePanel()
    return
  }
  if (flight) {
    if (k === 'escape') openPanel('racePause')
    else if ((k === 'shift' || k === ' ') && flight.boost()) sfx(141, 790, 0.4, 'triangle')
    return
  }
  if (diving !== null && k !== 'escape') return
  if (k === 'g') openPanel('g')
  else if (k === 'v') openPanel('voyage')
  else if (['m', 'b', 'escape', 'h', 'j'].includes(k)) openPanel(k)
  else if (k === 'c') {
    const nearby = foes.some((e) => e.hp > 0 && (arena || dist(e.p) < 11))
    focused = nearby && !focused
    recenter = !nearby
  } else if (k === 'f') interact()
  else if (k === 'r') heal()
  else if (['1', '2', '3', '4'].includes(k)) switchHero(+k - 1)
  else if (k === 'e' || k === 'q' || k === 'attack') attack(k === 'e' ? 1 : k === 'q' ? 0 : 2)
  else if (k === ' ') {
    if (!air) {
      vy = 7.3
      air = true
      sfx(155, 420, 0.23)
    } else glide = !glide
  } else if (k === 'shift' && stamina >= (data.relic === 'feather' ? 0.126 : 0.21) && dash <= 0) {
    const x = pressed('d') - pressed('a') + stickX,
      z = pressed('s') - pressed('w') + stickY
    if (Math.hypot(x, z) > 0.06) angle = yaw + Math.atan2(-x, -z)
    stamina -= data.relic === 'feather' ? 0.126 : 0.21
    dash = 0.24
    inv = 0.39
    dodgeTime = 0.31
    effects.cast(player, 3, 14, 0.84)
    sfx(370, 73, 0.27, 'triangle')
  }
}
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return
  let k = e.key.toLowerCase()
  if (k === ' ' && paused && e.target.tagName === 'BUTTON') return
  if (k === ' ' || k.startsWith('arrow')) e.preventDefault()
  if (!e.repeat) {
    if (k.startsWith('arrow')) focused = recenter = false
    keys.add(k)
    action(k === 'j' ? 'attack' : k === 't' ? 'j' : k)
  }
})
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()))
window.addEventListener('blur', clearInput)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) music.pause()
  if (document.hidden && !paused && hp > 0) openPanel('escape')
})
window.addEventListener('contextmenu', (e) => e.preventDefault())
for (let b of document.querySelectorAll('[data-key]')) {
  b.onclick = (e) => action(b.dataset.key)
  if (b.dataset.key === 'attack')
    b.onpointerdown = (e) => {
      hold = e.pointerId
      enableAudio()
      attack(2)
    }
}
const world = $('world')
let drag = null,
  pinch = null
function fingerSpan() {
  return Math.hypot(drag.x - pinch.x, drag.y - pinch.y)
}
world.onpointerdown = (e) => {
  if (paused || pinch || flight) return
  if (drag) {
    if (e.pointerType !== 'touch') return
    world.setPointerCapture(e.pointerId)
    drag.moved = Infinity
    pinch = { id: e.pointerId, x: e.clientX, y: e.clientY }
    return
  }
  world.setPointerCapture(e.pointerId)
  enableAudio()
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 }
}
world.onpointermove = (e) => {
  if (!drag || paused) return
  if (pinch) {
    const finger = e.pointerId === drag.id ? drag : e.pointerId === pinch.id ? pinch : null
    if (!finger) return
    const last = fingerSpan()
    finger.x = e.clientX
    finger.y = e.clientY
    zoom = clamp(zoom + (last - fingerSpan()) * 0.021, 3.65, 9)
    return
  }
  if (drag.id !== e.pointerId) return
  let dx = e.clientX - drag.x,
    dy = e.clientY - drag.y
  drag.x = e.clientX
  drag.y = e.clientY
  drag.moved += Math.abs(dx) + Math.abs(dy)
  focused = recenter = false
  yaw -= dx * 0.005
  pitch = clamp(pitch + dy * 0.004, -0.23, 1.04)
}
world.onwheel = (e) => {
  zoom = clamp(zoom + 0.004 * e.deltaY, 3.65, 9)
}
let joy
const stick = $('stick')
stick.onpointerdown = (e) => {
  joy = e.pointerId
  stick.setPointerCapture(joy)
  stick.onpointermove(e)
}
stick.onpointermove = (e) => {
  if (e.pointerId !== joy) return
  let r = stick.getBoundingClientRect(),
    x = e.clientX - r.left - r.width / 2,
    y = e.clientY - r.top - r.width / 2
  let d = Math.max(Math.hypot(x, y), r.width * 0.38)
  stickX = x / d
  stickY = y / d
  stick.firstChild.style.transform =
    'translate(' + stickX * r.width * 0.34 + 'px,' + stickY * r.width * 0.34 + 'px)'
}
function release(e) {
  if (e.pointerId === hold) hold = null
  if (pinch?.id === e.pointerId) pinch = null
  if (drag?.id === e.pointerId) {
    if (drag.moved < 7 && e.type === 'pointerup') attack(2)
    drag = pinch ? { ...pinch, moved: Infinity } : null
    pinch = null
  }
  if (e.pointerId === joy) {
    stickX = stickY = 0
    joy = null
    stick.firstChild.style.transform = ''
  }
}
window.addEventListener('pointerup', release)
window.addEventListener('pointercancel', release)
const pressed = (k) => Number(keys.has(k))
function move(dt) {
  yaw += (pressed('arrowleft') - pressed('arrowright')) * dt * 2.14
  pitch = clamp(pitch + (pressed('arrowdown') - pressed('arrowup')) * dt, -0.23, 1.04)
  let x = pressed('d') - pressed('a') + stickX,
    z = pressed('s') - pressed('w') + stickY
  let len = Math.hypot(x, z)
  if (len > 0.06 && strike < 0.19 && dash <= 0) angle = yaw + Math.atan2(-x, -z)
  if (glide) stamina = Math.max(0, stamina - dt * (data.relic === 'feather' ? 0.096 : 0.16))
  else if (!air && dash <= 0) stamina = Math.min(1, stamina + dt * 0.175)
  if (stamina === 0) glide = false
  run = T.MathUtils.damp(run, Math.min(1, len), 13, dt)
  let speed =
    dash > 0
      ? 15
      : glide
        ? data.dragon
          ? 9
          : 7
        : Math.min(1, len) * (data.koyo && !air && player.y < 0 ? 4.1 : 5.8)
  let dir = dash > 0 || len < 0.06 ? angle : yaw + Math.atan2(-x, -z)
  let u = player.x - dt * speed * sin(dir),
    v = player.z - dt * speed * cos(dir)
  for (let [a, b, r] of data.koyo ? coast.obstacles : blocks) {
    const d = Math.hypot(u - a, v - b)
    if (d < r + 0.28 && d > 0.001 && (!air || player.y - height(a, b) < 2)) {
      u = a + ((u - a) * (r + 0.28)) / d
      v = b + ((v - b) * (r + 0.28)) / d
    }
  }
  if (arena) {
    const boss = foes[0]
    if (boss?.hp > 0 && dash <= 0) {
      let a = Math.atan2(u - boss.p.x, v - boss.p.z)
      if (Math.hypot(u - boss.p.x, v - boss.p.z) < 1.62) {
        u = boss.p.x + 1.62 * sin(a)
        v = boss.p.z + 1.62 * cos(a)
      }
    }
    const court = battlefield()
    const d = Math.max(court.r, Math.hypot(u - court.x, v - court.z))
    player.x = court.x + ((u - court.x) * court.r) / d
    player.z = court.z + ((v - court.z) * court.r) / d
  } else if (data.koyo) {
    player.x = clamp(u, east - 40, east + 40)
    player.z = clamp(v, -43, 37)
  } else if (height(u, v) > 0.16) {
    player.x = u
    player.z = v
  }
  const y = height(player.x, player.z)
  if (air) {
    vy = Math.max(glide ? -1.04 : -19, vy - dt * 17)
    player.y += vy * dt
    if (player.y <= y) {
      player.y = y
      air = glide = false
      vy = 0
    }
  } else player.y = y
  if (diving !== null && !air) {
    const drop = Math.max(1, diving - player.y)
    diving = null
    lock = 0
    attack(2, drop)
  }
  const m = models[active]
  m.root.position.copy(player)
  if (data.koyo && player.y < 0) {
    m.root.position.y += 0.055 * sin(time * 5)
    if (run > 0.14 && Math.floor((time - dt) * 3) !== Math.floor(time * 3))
      ring(V(player.x, -0.137, player.z), 0xa6ffff, 0.63, 0.44)
  }
  m.root.rotation.y +=
    Math.atan2(sin(angle - m.root.rotation.y), cos(angle - m.root.rotation.y)) * (1 - Math.exp(-dt * 22))
  m.animate(
    time,
    run,
    air,
    strike > 0 ? 1 - strike / 0.32 : 0,
    glide,
    chain,
    dash,
    data.dragon,
    data.koyo && player.y < 0 && !air,
    diving !== null,
  )
}
function label(id, msg) {
  const node = $(id)
  if (node.textContent !== String(msg)) node.textContent = msg
}
function updateHud() {
  $('skyDiving').hidden = !glide || diving !== null || player.y - height(player.x, player.z) < 1.16
  const stage = data.stage,
    s = sites[stage],
    alive = foes.filter((e) => e.hp > 0).length
  const close = s && dist(s) < 10
  let task = close
    ? alive
      ? 'Defeat the guardians · ' + alive + ' left'
      : 'Awaken ' + s.name
    : stage === 3
      ? arena
        ? 'Defeat the Sunkeeper'
        : data.clear
          ? 'Sun Court restored'
          : 'Enter the Sunwatch portal'
      : 'Awaken the shrines  (' + stage + '/3)'
  const target = objective()
  const nearBell = data.koyo && data.rin && !arena && data.bells.length < 3 && dist(target) < 4.5
  if (data.koyo) {
    task = arena
      ? 'Break the curse on Nami'
      : !data.rin
        ? 'Meet Rin at Lantern Quay'
        : data.bells.length === 3
          ? data.dragon
            ? 'Koyo is safe'
            : 'Go to Mirror Lake'
          : (alive ? 'Defeat the ' + target.name + ' fox' : 'Ring the ' + target.name + ' bell') +
            '  ·  ' +
            data.bells.length +
            '/3'
  }
  if (time > hitUntil) streak = 0
  const combo = $('combo')
  combo.hidden = streak < 3
  if (streak >= 3) {
    label('comboCount', streak + ' hits')
    combo.classList.toggle('reward', streak % 5 === 0)
    $('timer').style.transform = 'scaleX(' + (hitUntil - time) / 2.6 + ')'
  }
  label('task', task)
  for (let i = 0; i < party.length; i++) {
    const seconds = Math.max(0, Math.ceil(cd[i][1]))
    const pic = $('party').children[i]
    const text = seconds > 0 && active !== i ? String(seconds) : ''
    if (pic.dataset.wait !== text) pic.dataset.wait = text
  }
  $('aim').classList.toggle('on', focused)
  label('dose', data.heals)
  label('level', 'Lv. ' + (1 + stage) + '   ·   ' + party[active].name)
  label('hp', Math.ceil(hp) + ' / ' + maxHp())
  $('life').style.width = (hp / maxHp) * 100 + '%'
  $('life').style.background = hp / maxHp < 0.26 ? '#ff6956' : '#76f1a1'
  $('stamina').style.width = stamina * 100 + '%'
  $('stamina').style.opacity = stamina < 1 ? 1 : 0
  if (time > toastUntil) $('toast').style.opacity = 0
  $('hurt').style.opacity = flash
  for (let i = 0; i < 2; i++) {
    const b = $('a' + i),
      left = cd[active][i]
    b.classList.toggle('cool', left > 0)
    if (left > 0) b.style.setProperty('--remaining', (left / (i ? 4.8 : 14)) * 360 + 'deg')
    const counter = b.querySelector('b'),
      text = left > 0 ? String(Math.ceil(left)) : ''
    if (counter.textContent !== text) counter.textContent = text
  }
  focus = null
  if (!data.koyo) {
    for (let o of loot)
      if (o.visible) {
        o.rotation.y = time * 1.64
        o.position.y = o.userData.y + 0.136 * sin(time * 2 + o.userData.i)
        if (dist(o.position) < 2.12 && Math.abs(player.y - o.position.y) < 2) focus = { type: 'loot', obj: o }
      }
    shrines.forEach(({ g, crystal, light, beam }, i) => {
      g.rotation.y = time * 0.82
      g.position.y = 2 + 0.18 * sin(2 * time)
      beam.visible = i === stage || (stage === 3 && i === 2 && !arena)
      light.visible = i <= stage
      crystal.material.color.set(i < stage ? 0x38f4c6 : i === stage ? 0xffb235 : 0x645d84)
    })
    for (let spring of springs) if (!air && dist(spring) < 1.45) focus = { type: 'current' }
    for (let c of chests)
      if (!air && !data.opened.includes(c.id) && dist(c.position) < 2.08) focus = { type: 'cache', obj: c }
    if (stage === 3 && !arena && !air && dist(sites[2]) < 3.26) focus = { type: 'gate' }
    if (s && !air && !alive && dist(s) < 3.26) focus = { type: 'shrine' }
  } else if (!arena && !air) {
    if (!data.rin && dist(rin) < 3) focus = { type: 'rin' }
    else if (nearBell && !alive) focus = { type: 'bell' }
    else if (data.bells.length === 3 && dist(pool) < 5.5) focus = { type: 'dragon' }
  }
  $('use').hidden = !focus
  if (focus)
    $('use').lastElementChild.textContent = {
      rin: 'Talk to Rin',
      bell: target.hero + ' · Ring the ' + target.name + ' bell',
      dragon: data.dragon ? 'Rematch · Nami' : 'Challenge Nami',
      current: 'Ride the wind',
      loot: 'Take sky crystal',
      cache: 'Open treasure',
      gate: data.clear ? 'Rematch · Sun Court' : 'Ascend to Sun Court',
      shrine: 'Awaken shrine',
    }[focus.type]
  $('race').hidden = arena
  $('boss').hidden = !arena || !alive
  if (arena && alive) {
    const e = foes[0]
    $('bossLife').style.width = (e.hp / e.max) * 100 + '%'
    label(
      'phase',
      data.koyo
        ? e.rage
          ? 'Nami · High tide'
          : 'Nami, Spirit of the Lake'
        : e.rage
          ? 'Eclipse'
          : 'Sunkeeper',
    )
  }
  if (
    arena ||
    (data.koyo ? data.dragon || focus || (alive && nearBell) : data.clear) ||
    focus?.type === 'gate' ||
    (close && alive && foes.some((e) => e.hp > 0 && dist(e.p) < 9)) ||
    focus?.type === 'shrine'
  )
    $('marker').hidden = true
  else {
    const waypoint = data.koyo ? V(target.x, 1.2, target.z) : shrines[Math.min(stage, 2)].p.position
    screen($('marker'), waypoint, data.koyo ? (data.rin ? 4.4 : 2.68) : 5.45, true)
    if (innerWidth < 750 && parseFloat($('marker').style.left) > 79) $('marker').style.left = '79%'
    $('marker').lastElementChild.textContent = Math.round(dist(target)) + ' m'
  }
  if (time >= nextMap) {
    const target = (data.koyo ? data.dragon : data.clear) ? null : objective()
    $('compass').hidden = arena
    if (!arena) bearing(yaw, target ? Math.atan2(player.x - target.x, player.z - target.z) : null)
    map($('mini'), player, yaw, arena ? 31 : 64, data, loot, foes, arena)
    nextMap = time + 0.065
  }
}
function quality() {
  resize()
  if (!data.quality) {
    renderer.setPixelRatio(Math.min(0.78, 790 / innerWidth, 650 / innerHeight))
    renderer.shadowMap.enabled = false
  } else renderer.shadowMap.enabled = true
}
quality()
function softShadow() {
  const el = document.createElement('canvas')
  el.width = el.height = 64
  const c = el.getContext('2d'),
    grad = c.createRadialGradient(32, 32, 0, 32, 32, 32)
  grad.addColorStop(0, 'white')
  grad.addColorStop(0.33, '#ffffffc9')
  grad.addColorStop(1, '#ffffff00')
  c.fillStyle = grad
  c.fillRect(0, 0, 64, 64)
  return new T.CanvasTexture(el)
}
const shadow = mesh(
  scene,
  new T.PlaneGeometry(1.42, 1.42),
  new T.MeshBasicMaterial({ map: softShadow(), color: 0x231830, depthWrite: false, transparent: true }),
)
shadow.castShadow = false
shadow.receiveShadow = false
shadow.rotation.x = -pi / 2
let prev = performance.now()
function frame(now) {
  requestAnimationFrame(frame)
  const dt = clamp((now - prev) * 0.001, 0, 0.105)
  prev = now
  if (paused) return
  time += dt
  whale(time, data.koyo)
  if (flight) {
    fly(dt)
    return
  }
  for (let c of cd) {
    c[0] = Math.max(0, c[0] - dt)
    c[1] = Math.max(0, c[1] - dt)
  }
  lock -= dt
  strike -= dt
  dash -= dt
  inv -= dt
  flash = Math.max(0, flash - dt * 1.5)
  dodgeTime -= dt
  if (queued !== null && lock <= 0) attack(queued)
  if (keys.has('j') || hold !== null) attack(2)
  if (paused) return
  const fighting = arena || foes.some((e) => e.hp > 0 && dist(e.p) < 8)
  cameraLift = T.MathUtils.damp(cameraLift, fighting ? 1 : 0, 4, dt)
  if (focused || recenter) {
    const nearest = foes.filter((e) => e.hp > 0).sort((a, b) => dist(a.p) - dist(b.p))[0]
    if (!nearest || (!arena && dist(nearest.p) > 13)) focused = false
    const dest = focused ? nearest.p : objective()
    const a = Math.atan2(player.x - dest.x, player.z - dest.z) - yaw
    if (focused || recenter) yaw += Math.atan2(sin(a), cos(a)) * (1 - Math.exp(-(focused ? 5 : 11) * dt))
    if (Math.abs(sin(a)) < 0.002 && cos(a) > 0) recenter = false
  }
  move(dt)
  view()
  const { x, z } = player,
    ground = height(x, z)
  shadow.position.set(x, ground + 0.054, z)
  shadow.quaternion.setFromUnitVectors(
    V(0, 0, 1),
    V(height(x - 0.18, z) - height(x + 0.18, z), 0.36, height(x, z - 0.18) - height(x, z + 0.18)).normalize(),
  )
  shadow.visible = ground >= 0
  shadow.material.opacity = 0.47 / (1 + Math.abs(player.y - ground))
  if (shake > 0) {
    if (data.shake) camera.position.y += shake * sin(time * 91)
    shake = Math.max(0, shake - dt * 0.81)
  }
  landscape(time, camera, player, !data.quality, data.mood)
  if (data.koyo) coast.update(time, camera, player, data)
  if (!data.koyo) currents(time, yaw, player)
  guide(time, dt, player, yaw, data.guide && !fighting)
  if (!data.koyo) chests.forEach((c) => c.update(time, data.opened.includes(c.id), dt))
  effects.step(dt)
  aura.step(dt)
  bolt.step(dt)
  if (wave.root.visible && data.koyo && arena) wave.step(dt, player, () => takeHit(foes[0]))
  if (!paused) for (let e of foes) enemyStep(e, dt)
  updateFx()
  updateHud()
  renderer.render(scene, camera)
}
requestAnimationFrame(frame)
