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
} from './shapes.js'
import { height, road, trees, blocks, sites, buildWorld } from './world.js'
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
  active = 0
function view() {
  const dist = zoom * Math.max(1, Math.min(1.45, 1 / camera.aspect))
  camera.position.set(
    player.x + sin(yaw) * cos(pitch) * dist,
    player.y + 1.57 + sin(pitch) * dist,
    player.z + cos(yaw) * cos(pitch) * dist,
  )
  camera.position.y = Math.max(camera.position.y, height(camera.position.x, camera.position.z) + 0.48)
  camera.lookAt(player.x, player.y + 1.57, player.z)
  camera.updateMatrixWorld()
}
import { initHud, map, icon } from './hud.js'
initHud()
const hud = $('hud'),
  keys = new Set(),
  foes = [],
  loot = [],
  fx = [],
  shrines = [],
  saveKey = 'starfall-v1'
const initial = { stage: 0, collected: [], heals: 3, crystals: 0, power: 0, sound: true, quality: true }
let data = { ...initial }
try {
  Object.assign(data, JSON.parse(localStorage.getItem(saveKey)))
} catch {}
function save() {
  try {
    localStorage.setItem(saveKey, JSON.stringify(data))
  } catch {}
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
  hold = false,
  focus = null
const cd = party.map(() => [0, 0])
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
  if (mode === 'slash') g.rotation.z = range(-0.51, 0.51)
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
    g.rotation.y = t * 2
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
  let halo = mesh(g, new T.TorusGeometry(1.04, 0.054, 6, 8), 0xffce62)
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
    scene.remove(e.root, e.warning)
  }
  foes.length = 0
  if (i === 3) return
  const s = sites[i]
  for (let n = 0; n < i + 2; n++) {
    const boss = i === 2 && n === 0,
      sz = boss ? 1.62 : 0.89
    const root = group(scene, s.x + cos(n * 2 + 1) * 3.2, 0, s.z + sin(n * 2 + 1) * 3.2),
      g = group(root)
    let purple = boss ? 0x902846 : 0x624494,
      armor = boss ? 0xffc44d : 0xaf86fd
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
    const warning = mesh(
      scene,
      new T.RingGeometry(0.72, 1, 36),
      new T.MeshBasicMaterial({
        color: 0xff352e,
        transparent: true,
        opacity: 0.65,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    )
    warning.rotation.x = -pi / 2
    warning.visible = false
    warning.castShadow = false
    let label = document.createElement('div')
    label.className = 'enemy'
    hud.append(label)
    label.innerHTML = '<span>' + (boss ? 'Crown Warden' : 'Lv. ' + (i + 1)) + '</span><div><i></i></div>'
    label.hidden = true
    const life = boss ? 1250 : 250 + i * 88
    foes.push({
      root,
      g,
      p: root.position,
      hp: life,
      max: life,
      boss,
      sz,
      warning,
      label,
      recover: n * 0.34,
      wind: 0,
      chill: 0,
      element: -1,
      mark: 0,
    })
  }
}
function resumePoint() {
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
if (data.stage) resumePoint()
else spawn(0)
function switchHero(i, silent = false) {
  if (i === active && !silent) return
  if (!silent) strike = 0
  active = i
  models.forEach((m, n) => {
    m.root.visible = i === n
    $('party').children[n].classList.toggle('on', i === n)
  })
  hud.style.setProperty('--el', party[i].color)
  $('a1').querySelector('svg').outerHTML = icon(party[i].element.toLowerCase())
  $('a1').title = party[i].skill + ' (E)'
  $('a0').title = party[i].burst + ' (Q)'
  if (!silent) {
    sfx(460, 900)
    ring(player, party[i].color, 1.53)
  }
}
switchHero(0, true)
function attack(kind) {
  if (lock > 0 || cd[active][kind] > 0 || paused) return
  const basic = kind === 2,
    burst = kind === 0,
    c = party[active].color
  if (!basic) cd[active][kind] = burst ? 14 : 4.8
  lock = basic ? 0.32 : burst ? 0.68 : 0.41
  strike = 0.32
  if (basic) {
    chain = (chain + 1) % 3
    sfx(360, 56, 0.17, 'triangle', 0.086)
  } else {
    sfx(burst ? 68 : 510, burst ? 610 : 72, 0.7, 'triangle', 0.14)
    inv = Math.max(inv, burst ? 0.84 : 0.34)
  }
  let r = basic ? 3.4 : burst ? 10 : 6.4
  const targets = foes
    .filter((e) => e.hp > 0 && dist(e.p) < r && Math.abs(e.p.y - player.y) < 4)
    .sort((a, b) => dist(a.p) - dist(b.p))
  if (targets.length) angle = Math.atan2(player.x - targets[0].p.x, player.z - targets[0].p.z)
  ring(player, basic ? '#fff0bc' : c, r, basic ? 0.28 : 0.61, basic ? 'slash' : 'pulse')
  if (burst) {
    ring(player, '#fff6ce', r * 0.74, 0.83)
    shake = 0.14
  }
  if (!basic && active === 2) {
    let h = burst ? 430 : 135
    hp = Math.min(maxHp(), hp + h)
    floating(player, '+' + h, c)
  }
  for (let e of targets) {
    let hit = Math.round(
      (basic ? 55 + chain * 12 : burst ? 275 : 126) * (1 + data.power * 0.23 + data.stage * 0.11),
    )
    if (!basic) {
      if (e.mark > 0 && e.element !== active) {
        const reaction = ['', 'Shatter', 'Wildfire', 'Blizzard'][active + e.element]
        floating(e.p, reaction, c, 3.2)
        hit *= 2
        e.mark = 0
        ring(e.p, c, 2.7)
      } else {
        e.mark = 6
        e.element = active
      }
      if (active === 1) e.chill = burst ? 4 : 2.4
    }
    e.hp -= hit
    shake = Math.max(shake, 0.052)
    floating(e.p, hit, basic ? 'white' : c)
    e.g.rotation.z = 0.24
    if (e.hp <= 0) {
      ring(e.p, 0xf0cbff, 1.55)
      e.label.hidden = true
      e.root.visible = e.warning.visible = false
      sfx(720, 193, 0.42)
    }
  }
}
function enemyStep(e, dt) {
  if (e.hp <= 0) return
  let d = dist(e.p),
    r = e.boss ? 3.7 : 2.58
  e.recover -= dt
  e.chill -= dt
  e.mark -= dt
  e.g.rotation.z *= Math.exp(-12 * dt)
  e.root.rotation.y = Math.atan2(player.x - e.p.x, player.z - e.p.z)
  e.g.position.y = 0.075 + 0.138 * Math.abs(sin(time * 3))
  if (e.chill <= 0) {
    if (e.wind > 0) {
      e.wind -= dt
      e.warning.material.opacity = 0.46 + 0.3 * sin(time * 24)
      if (e.wind <= 0) {
        e.warning.visible = false
        ring(e.p, 0xff5045, r, 0.28)
        e.recover = 1.72
        if (d < r && inv <= 0 && player.y - e.p.y < 1.5) {
          let damage = e.boss ? 260 : 92 + data.stage * 18
          hp = Math.max(0, hp - damage)
          inv = 0.67
          shake = 0.17
          flash = 0.7
          floating(player, '−' + damage, '#ff987a')
          sfx(151, 33, 0.33, 'triangle', 0.14)
          if (hp === 0) openPanel('down')
        }
      }
    } else if (d < 11) {
      if (d > r * 0.67) {
        let a = e.root.rotation.y
        e.p.x += sin(a) * dt * 1.87
        e.p.z += cos(a) * dt * 1.87
        for (let f of foes)
          if (f !== e && f.hp > 0) {
            let v = e.p.clone().sub(f.p)
            v.y = 0
            if (v.length() < 1.55) e.p.addScaledVector(v.normalize(), dt * 1.35)
          }
      } else if (e.recover <= 0) {
        e.wind = 0.91
        e.warning.visible = true
        e.warning.position.copy(e.p)
        e.warning.position.y += 0.14
        e.warning.scale.setScalar(r)
        const { x, z } = e.p
        e.warning.quaternion.setFromUnitVectors(
          V(0, 0, 1),
          V(height(x - 1, z) - height(x + 1, z), 2, height(x, z - 1) - height(x, z + 1)).normalize(),
        )
      }
    }
  }
  const site = sites[data.stage]
  if (Math.hypot(e.p.x - site.x, e.p.z - site.z) > 10) {
    const a = Math.atan2(e.p.x - site.x, e.p.z - site.z)
    e.p.x = site.x + 10 * sin(a)
    e.p.z = site.z + 10 * cos(a)
  }
  e.p.y = height(e.p.x, e.p.z)
  e.g.scale.y = e.sz * (e.wind > 0 ? 0.72 : 1 + 0.04 * sin(time * 5))
  if (d < 12) {
    e.label.querySelector('i').style.width = (e.hp / e.max) * 100 + '%'
    let l = e.label.firstChild
    l.textContent =
      (e.boss ? 'Crown Warden' : 'Lv. ' + (data.stage + 1)) +
      (e.mark > 0 ? ' · ' + party[e.element].element : '')
    l.style.color = e.mark > 0 ? party[e.element].color : 'white'
    screen(e.label, e.p, e.sz * 1.77 + 0.44)
  } else e.label.hidden = true
}
function interact() {
  if (!focus) return
  if (focus.type === 'loot') {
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
    if (data.stage === 3) openPanel('win')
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
  drag = null
  joy = null
  keys.clear()
  hold = false
  stickX = stickY = 0
  $('stick').firstChild.style.transform = ''
}
function closePanel() {
  if (hp <= 0) return
  paused = ''
  $('modal').hidden = true
  clearInput()
}
function heal() {
  if (!data.heals || hp === maxHp()) return
  hp = Math.min(maxHp(), hp + 450)
  data.heals--
  save()
  sfx(428, 855)
  toast('Healing tonic used')
  closePanel()
}
function openPanel(id) {
  clearInput()
  paused = id
  $('modal').hidden = false
  $('close').hidden = id === 'down'
  const btn = (id, title, disabled = false) =>
    '<button id="' + id + '" ' + (disabled ? 'disabled' : '') + '>' + title + '</button>'
  const row = (a, b) => '<div class="row"><span>' + a + '</span><span>' + b + '</span></div>'
  const heading = (t) => '<h2>' + t + '</h2>'
  let html = ''
  if (id === 'down' || id === 'win') {
    html =
      id === 'down'
        ? heading('The party has fallen') +
          '<p>Return with full health to your last awakened shrine. Your items and upgrades are safe.</p>' +
          btn('retry', 'Try again')
        : heading('The skies awaken') +
          '<p>You restored all three shrines and lifted the curse of the Crown Warden. The Isles of Aster are safe again.</p>' +
          btn('return', 'Keep exploring') +
          btn('reset', 'New journey')
  } else if (id === 'm') {
    html =
      heading('Isles of Aster') +
      '<canvas id="large" width="680" height="680"></canvas><p>Gold marks the current shrine. Cyan crystals can upgrade your weapons.</p>'
  } else if (id === 'h') {
    html =
      heading('Controls') +
      [
        ['Move', 'W A S D  /  joystick'],
        ['Camera', 'Drag  /  arrow keys'],
        ['Zoom', 'Mouse wheel'],
        ['Attack', 'Click or hold J'],
        ['Skill  /  burst', 'E  /  Q'],
        ['Switch hero', '1  2  3'],
        ['Jump  /  glide', 'Space  /  twice'],
        ['Dodge', 'Shift'],
        ['Collect  /  awaken', 'F'],
        ['Map  /  bag  /  tonic', 'M  /  B  /  R'],
        ['Journal  /  pause', 'T  /  Esc'],
      ]
        .map((a) => row(...a))
        .join('') +
      '<p>Tap portraits and action icons on touchscreens.</p>'
  } else if (id === 'j') {
    html =
      heading('Echoes of the Sky') +
      '<p>Awaken the three shrines of Aster. Defeat each group of guardians, then approach the golden crystal and press F.</p>' +
      sites
        .map((s, i) =>
          row(i + 1 + ' · ' + s.name, i < data.stage ? 'Awakened' : i === data.stage ? 'Tracked' : 'Sealed'),
        )
        .join('') +
      '<p>Chain skills from different heroes within six seconds for double damage. Dodge the red rings or jump before they strike.</p>' +
      party.map((p) => row(p.name + ' · ' + p.element, p.skill + ' / ' + p.burst)).join('') +
      '<p>Kael freezes enemies and Lumi heals the party. All heroes share health.</p>' +
      btn('openMap', 'View map')
  } else if (id === 'b') {
    html =
      heading('Travel bag') +
      row('Sky crystals', data.crystals) +
      row('Healing tonics', data.heals) +
      row('Weapon bonus', '+' + data.power * 23 + '%') +
      '<p>Use a tonic to restore up to 450 HP or spend three crystals to increase party damage by 23%.</p>' +
      btn('drink', 'Use tonic', !data.heals || hp === maxHp()) +
      btn('upgrade', 'Upgrade · 3 crystals', data.crystals < 3 || data.power >= 5)
  } else if (id === 'reset') {
    html =
      heading('New journey') +
      '<p>Starting over will clear the saved quest and inventory on this device.</p>' +
      btn('confirm', 'Start over') +
      btn('return', 'Cancel')
  } else {
    html =
      heading('Starfall') +
      row('Sound effects', btn('sound', data.sound ? 'On' : 'Off')) +
      row('Graphics', btn('quality', data.quality ? 'High' : 'Performance')) +
      row('How to play', btn('guide', 'Controls')) +
      '<p>Awakened shrines and items save automatically on this device.</p>' +
      btn('return', 'Resume') +
      btn('reset', 'New journey')
  }
  $('content').innerHTML = html
  $('content').scrollTop = 0
  if (id === 'm') map($('large'), 0, 0, yaw, 97, data.stage, loot, foes)
  for (let [el, fn] of Object.entries({
    retry: () => {
      resumePoint()
      closePanel()
    },
    return: closePanel,
    reset: () => openPanel('reset'),
    confirm: () => {
      data = { ...initial, collected: [], quality: data.quality, sound: data.sound }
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
  if (['m', 'b', 'escape', 'h', 'j'].includes(k)) openPanel(k)
  else if (k === 'f') interact()
  else if (k === 'r') heal()
  else if (['1', '2', '3'].includes(k)) switchHero(+k - 1)
  else if (k === 'e' || k === 'q' || k === 'attack') attack(k === 'e' ? 1 : k === 'q' ? 0 : 2)
  else if (k === ' ') {
    if (!air) {
      vy = 7.3
      air = true
      sfx(155, 420, 0.23)
    } else glide = !glide
  } else if (k === 'shift' && stamina > 0.21 && dash <= 0) {
    stamina -= 0.21
    dash = 0.24
    inv = 0.39
    sfx(370, 73, 0.27, 'triangle')
  }
}
window.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return
  let k = e.key.toLowerCase()
  if (k === ' ' || k.startsWith('arrow')) e.preventDefault()
  if (!e.repeat) {
    keys.add(k)
    action(k === 'j' ? 'attack' : k === 't' ? 'j' : k)
  }
})
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()))
window.addEventListener('blur', clearInput)
document.addEventListener('visibilitychange', () => {
  if (document.hidden && !paused && hp > 0) openPanel('escape')
})
window.addEventListener('contextmenu', (e) => e.preventDefault())
for (let b of document.querySelectorAll('[data-key]')) {
  b.onclick = (e) => action(b.dataset.key)
  if (b.dataset.key === 'attack')
    b.onpointerdown = (e) => {
      hold = true
      enableAudio()
      attack(2)
    }
}
const world = $('world')
let drag = null
world.onpointerdown = (e) => {
  if (paused || drag) return
  world.setPointerCapture(e.pointerId)
  enableAudio()
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0 }
}
world.onpointermove = (e) => {
  if (!drag || drag.id !== e.pointerId || paused) return
  let dx = e.clientX - drag.x,
    dy = e.clientY - drag.y
  drag.x = e.clientX
  drag.y = e.clientY
  drag.moved += Math.abs(dx) + Math.abs(dy)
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
  hold = false
  if (drag?.id === e.pointerId) {
    if (drag.moved < 7 && e.type === 'pointerup') attack(2)
    drag = null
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
  if (len > 0.06 && strike < 0.19) angle = yaw + Math.atan2(-x, -z)
  if (glide) stamina = Math.max(0, stamina - dt * 0.16)
  else if (!air && dash <= 0) stamina = Math.min(1, stamina + dt * 0.175)
  if (stamina === 0) glide = false
  run = T.MathUtils.damp(run, Math.min(1, len), 13, dt)
  let speed = dash > 0 ? 15 : glide ? 7 : Math.min(1, len) * 5.8
  let dir = dash > 0 || len < 0.06 ? angle : yaw + Math.atan2(-x, -z)
  let u = player.x - dt * speed * sin(dir),
    v = player.z - dt * speed * cos(dir)
  for (let [a, b, r] of blocks) {
    const d = Math.hypot(u - a, v - b)
    if (d < r + 0.28 && d > 0.001) {
      u = a + ((u - a) * (r + 0.28)) / d
      v = b + ((v - b) * (r + 0.28)) / d
    }
  }
  if (height(u, v) > 0.16) {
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
  const m = models[active]
  m.root.position.copy(player)
  m.root.rotation.y +=
    Math.atan2(sin(angle - m.root.rotation.y), cos(angle - m.root.rotation.y)) * (1 - Math.exp(-dt * 22))
  m.animate(time, run, air, strike > 0 ? 1 - strike / 0.32 : 0, glide)
}
function updateHud() {
  const stage = data.stage,
    s = sites[stage],
    alive = foes.filter((e) => e.hp > 0).length
  const close = s && dist(s) < 10
  $('task').textContent = close
    ? alive
      ? 'Defeat the guardians · ' + alive + ' left'
      : 'Awaken ' + s.name
    : stage === 3
      ? 'All shrines awakened'
      : 'Awaken the shrines  (' + stage + '/3)'
  $('level').textContent = 'Lv. ' + (1 + stage)
  $('hp').textContent = Math.ceil(hp) + ' / ' + maxHp()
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
    b.querySelector('b').textContent = left > 0 ? Math.ceil(left) : ''
  }
  focus = null
  for (let o of loot)
    if (o.visible) {
      o.rotation.y = time * 1.64
      o.position.y = o.userData.y + 0.136 * sin(time * 2 + o.userData.i)
      if (dist(o.position) < 2.12) focus = { type: 'loot', obj: o }
    }
  shrines.forEach(({ g, crystal, light, beam }, i) => {
    g.rotation.y = time * 0.82
    g.position.y = 2 + 0.18 * sin(2 * time)
    beam.visible = i === stage
    light.visible = i <= stage
    crystal.material.color.set(i < stage ? 0x38f4c6 : i === stage ? 0xffb235 : 0x645d84)
  })
  if (s && !alive && dist(s) < 3.26) focus = { type: 'shrine' }
  $('use').hidden = !focus
  if (focus) $('use').lastElementChild.textContent = focus.type === 'loot' ? 'Sky crystal' : 'Awaken shrine'
  if (!s || (close && alive && foes.some((e) => e.hp > 0 && dist(e.p) < 9)) || focus?.type === 'shrine')
    $('marker').hidden = true
  else {
    screen($('marker'), shrines[stage].p.position, 5.45, true)
    if (innerWidth < 750 && parseFloat($('marker').style.left) > 79) $('marker').style.left = '79%'
    $('marker').lastElementChild.textContent = Math.round(dist(s)) + ' m'
  }
  map($('mini'), player.x, player.z, yaw, 64, stage, loot, foes)
}
function quality() {
  resize()
  if (!data.quality) {
    renderer.setPixelRatio(Math.min(0.78, 790 / innerWidth, 650 / innerHeight))
    renderer.shadowMap.enabled = false
  } else renderer.shadowMap.enabled = true
}
quality()
const shadow = mesh(
  scene,
  new T.CircleGeometry(0.47, 24),
  new T.MeshBasicMaterial({ color: 0x302129, depthWrite: false, transparent: true, opacity: 0.24 }),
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
  for (let c of cd) {
    c[0] -= dt
    c[1] -= dt
  }
  lock -= dt
  strike -= dt
  dash -= dt
  inv -= dt
  flash = Math.max(0, flash - dt * 1.5)
  if (keys.has('j') || hold) attack(2)
  move(dt)
  view()
  const { x, z } = player,
    ground = height(x, z)
  shadow.position.set(x, ground + 0.054, z)
  shadow.quaternion.setFromUnitVectors(
    V(0, 0, 1),
    V(height(x - 0.18, z) - height(x + 0.18, z), 0.36, height(x, z - 0.18) - height(x, z + 0.18)).normalize(),
  )
  shadow.material.opacity = 0.23 / (1 + Math.abs(player.y - ground))
  if (shake > 0) {
    camera.position.y += shake * sin(time * 91)
    shake = Math.max(0, shake - dt * 0.81)
  }
  landscape(time, camera, player, !data.quality)
  for (let e of foes) enemyStep(e, dt)
  updateFx()
  updateHud()
  renderer.render(scene, camera)
}
requestAnimationFrame(frame)
