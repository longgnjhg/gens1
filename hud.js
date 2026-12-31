import { east, pool, harbor, bells, koyoGoal } from './koyo.js'
import { court, caches, springs } from './aster.js'
import { party } from './hero.js'
import { height, road, trees, sites } from './world.js'
import { pi, tau, cos, sin, clamp } from './shapes.js'
const icons = {
  wings:
    '<path fill="currentColor" d="M22 20L2 7q-1 7 10 12l-7-1q2 6 12 8l-7 0q5 7 9 6l3 5 3-5q4 1 9-6h-7q10-2 12-8l-7 1Q43 14 42 7Zm0 9-4-6 4-4 4 4Z"/>',
  storm: '<path fill="currentColor" d="M29 1 5 26l13-1-4 18L39 16l-14 2Z"/>',
  sail: '<path fill="currentColor" d="M20 3 4 26h16zm4 0v23h15C34 15 30 10 24 3ZM2 29l6 8h28l6-8z"/><path d="M5 40q4-3 8 0t9 0t9 0t8 0" fill="none" stroke="currentColor" stroke-width="2"/>',

  tonic:
    '<path d="M15 2h14v5H15zM16 9h12v6a14 14 0 1 1-12 0z" fill="currentColor"/><circle cx="22" cy="28" r="11" fill="#db5262"/><path stroke="white" stroke-width="3" d="M22 21v14m-7-7h14"/>',
  crystal:
    '<path d="M22 2L38 20 22 42 6 20Z" fill="#34c8e1" stroke="#c4ffff" stroke-width="2"/><path d="M22 2L26 20 22 42 6 20Z" fill="#94efff"/>',
  cache:
    '<path d="M3 18h38v20H3zM3 16q0-10 8-10h22q8 0 8 10z" fill="#ae563b" stroke="#ffcf72" stroke-width="3"/><path d="M8 8h4v30H8zm24 0h4v30h-4zM16 16h12v10H16z" fill="#ffcc62"/>',
  focus:
    '<path fill="none" stroke="currentColor" stroke-width="3" d="M4 17V5h12M28 5h12v12M4 27v12h12M40 27v12H28"/><path d="M22 9l4 9 9 4-9 4-4 9-4-9-9-4 9-4z" fill="currentColor"/>',

  map: '<path d="M4 8l12-5 12 5 12-5v33l-12 5-12-5-12 5zM16 3v33M28 8v33" fill="#fff7de" stroke="#657392"/><path d="M26 22l5-12 4 12-4-2z" fill="#e08548"/>',
  book: '<path fill="currentColor" d="M2 8Q11 5 21 11V38Q10 32 2 35ZM42 8Q33 5 23 11V38Q34 32 42 35Z"/><path d="M8 4q8 0 14 5Q29 4 36 4M13 16v10M9 21h8" fill="none" stroke="currentColor" stroke-width="2"/><path fill="#71809b" d="M12 14l2 5 4 2-4 2-2 5-2-5-4-2 4-2zM29 17l8-3v2l-8 3zm0 6l8-3v2l-8 3z"/>',
  bag: '<path fill="currentColor" fill-rule="evenodd" d="M14 8Q14 1 22 1T30 8Q39 10 39 21V35Q39 41 33 41H11Q5 41 5 35V21Q5 10 14 8M18 8H26Q26 4 22 4T18 8M9 19Q22 27 35 19V16Q22 23 9 16M10 29H34V27H10Z"/><path d="M22 15l6 6-6 6-6-6Z" fill="#d69d46"/>',
  gear: '<path fill="currentColor" fill-rule="evenodd" d="M18 2h8l2 6 3 1 6-2 4 7-4 5v6l4 5-4 7-6-2-3 1-2 6h-8l-2-6-3-1-6 2-4-7 4-5v-6l-4-5 4-7 6 2 3-1zM14 22a8 8 0 1 0 16 0 8 8 0 1 0-16 0"/>',
  sword:
    '<path fill="currentColor" d="M14 26L33 5l8-2-2 9-21 18zM7 21l5 2 10 10 1 5-4-1-5-5-7 8-4-4 8-7-5-5Z"/><path d="M19 26L37 8" stroke="#8497ae" stroke-width="1.3"/>',
  fire: '<path fill="currentColor" d="M18 1C22 14 7 15 12 27 7 24 6 19 6 19-1 34 14 42 20 42 12 35 17 30 23 22 20 31 33 32 25 42 40 38 44 21 34 12Q35 19 30 21 33 10 18 1"/>',
  frost:
    '<g stroke="currentColor" stroke-width="3" fill="none">' +
    [0, 60, 120]
      .map((a) => '<path transform="rotate(' + a + ' 22 22)" d="M22 1V43M15 5l7 7 7-7M15 39l7-7 7 7"/>')
      .join('') +
    '</g>',
  gale: '<path fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="4" d="M4 16h14a6 6 0 1 0-6-7M2 23h30a7 7 0 1 0-6-9M7 30h16a5 5 0 1 1-5 5"/>',
  star: '<path fill="currentColor" d="M22 0l4 15 12-9-9 12 15 4-15 4 9 12-12-9-4 15-4-15-12 9 9-12-15-4 15-4L6 6l12 9Z"/><path d="M22 12l5 10-5 10-5-10Z" fill="#ffae57"/>',
  quest:
    '<path stroke="#fff5ce" stroke-width="2" fill="#a26b28" d="M22 2L41 22 22 42 3 22Z"/><path fill="#ffda73" d="M22 6L36 22 22 38 8 22Z"/><path fill="white" d="M22 11l3 8 7 3-7 3-3 8-3-8-7-3 7-3Z"/>',
  jump: '<path fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="4" d="M22 32V6L10 18M22 6l12 12M10 38h24"/>',
  dash: '<path fill="currentColor" d="M7 35L24 21 13 8l8 1 14 13-20 13ZM1 28l13-7-8-7h7l7 7-13 7Z"/>',
  keys: '<rect x="2" y="9" width="40" height="26" rx="5" stroke="currentColor" stroke-width="3" fill="none"/><path d="M8 16h4m4 0h4m4 0h4m4 0h4M8 22h4m4 0h4m4 0h4m4 0h4M13 28h18" stroke="currentColor" stroke-width="3"/>',
}
icons.flame = icons.fire
export const icon = (n) => '<svg aria-hidden="true" viewBox="0 0 44 44">' + icons[n] + '</svg>'
const $ = (id) => document.getElementById(id)
export function initHud() {
  $('hud').innerHTML = `
 <button id="map" data-key="m" title="Island map (M)"><canvas id="mini" width="340" height="340"></canvas><b>N</b></button>
 <button id="voyage" data-key="v" title="Travel between regions (V)">${icon('sail')}<span id="destination"></span></button>
 <button id="race" data-key="g" title="Sky races (G)">${icon('wings')}<span>Sky races</span></button>
 <div id="raceUI" hidden>
   <div class="raceScore"><div><b id="rClock"></b><span id="rHits"></span></div><div id="gateList"></div></div>
   <div id="rGuide"><canvas width="320" height="220" id="rScope"></canvas><span id="rHint">Steer to the ring</span></div>
   <div id="rCall"></div>
   <button id="pauseFlight" data-key="escape" title="Pause" aria-label="Pause"></button>
   <button id="boost" data-key="shift" aria-label="Boost">${icon('dash')}<span id="boostLabel">Boost</span><kbd>Shift</kbd></button>
   <div id="rSpeed"></div>
 </div>
 <div id="compass"><canvas id="bearing" width="680" height="76"></canvas></div>
 <div id="boss" hidden><span id="phase"></span><div><i id="bossLife"></i></div></div>
 <button id="quest" data-key="j">${icon('quest')}<div><span id="questName">Echoes of the Sky</span><span id="task"></span></div></button>
 <div id="menu"><button data-key="r" id="tonic" title="Use tonic (R)">${icon('tonic')}<b id="dose"></b></button>${[
   ['book', 'j', 'Quest journal'],
   ['bag', 'b', 'Inventory'],
   ['gear', 'escape', 'Settings'],
 ]
   .map(([n, k, l]) => '<button data-key="' + k + '" title="' + l + '">' + icon(n) + '</button>')
   .join('')}</div>
 <div id="party">${party.map((p, i) => `<button aria-label="Switch to ${p.name}" data-key="${i + 1}" style="--col:${p.color};--offset:${i * 50}%"><span>${p.name}</span><div class="portrait hero${i}"><i>${icon(p.element.toLowerCase())}</i></div><kbd>${i + 1}</kbd></button>`).join('')}</div>
 <div id="combo" hidden><strong id="comboCount"></strong><span>Skill −1s</span><i id="timer"></i></div>
 <div id="status"><div id="stats"><b id="level"></b><span id="hp"></span></div><div class="bar"><div id="life"></div></div><div id="stamina"></div></div>
 <button id="help" data-key="h">${icon('keys')}Controls</button>
 <div id="actions">${[
   ['q', 'star', 'Burst'],
   ['e', 'fire', 'Elemental skill'],
   ['attack', 'sword', 'Attack'],
   [' ', 'jump', 'Jump or glide'],
   ['shift', 'dash', 'Dash'],
 ]
   .map(
     ([k, n, name], i) =>
       `<button data-key="${k}" title="${name}" id="a${i}">${icon(n)}<b></b><kbd>${i === 2 ? '<em></em>' : k.toUpperCase()}</kbd></button>`,
   )
   .join('')}</div>
 <button id="aim" data-key="c" title="Focus target (C)">${icon('focus')}</button>
 <div id="stick"><i></i></div><div id="toast" role="status"></div>
 <div id="marker">${icon('quest')}<span></span></div>
 <button id="use" data-key="f"><kbd>F</kbd> <span></span></button>
 <div id="skyDiving" hidden>Attack to plunge</div>
 <div id="hurt"></div>
 <div id="modal" role="dialog" aria-modal="true" aria-label="Game menu" hidden><div id="panel"><button id="close" title="Return to game">×</button><div id="content"></div></div></div>`
}
export function bearing(yaw, goal) {
  const g = $('bearing').getContext('2d')
  g.clearRect(0, 0, 680, 76)
  g.save()
  g.translate(340, 0)
  const dir = (-yaw * 180) / pi
  g.shadowBlur = 6
  g.shadowColor = '#203968'
  g.textAlign = 'center'
  g.font = 'bold 26px Nunito'
  for (let j = Math.floor(dir / 15) - 6; j < dir / 15 + 7; j++) {
    let x = (j * 15 - dir) * 4.3
    g.fillStyle = '#fffdf3'
    if (j % 3 === 0) g.fillText(['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][(((j / 3) % 8) + 8) % 8], x, 31)
    g.fillRect(x - 1, 43, 2, j % 3 === 0 ? 13 : 7)
  }
  g.fillStyle = '#fff9e0'
  g.fillRect(-320, 42, 640, 1.5)
  g.beginPath()
  g.moveTo(-9, 68)
  g.lineTo(9, 68)
  g.lineTo(0, 52)
  g.fill()
  if (goal !== null) {
    let x = ((Math.atan2(sin(yaw - goal), cos(yaw - goal)) * 180) / pi) * 4.3
    g.translate(clamp(x, -300, 300), 43)
    g.rotate(pi * 0.25)
    g.fillStyle = '#ffba33'
    g.strokeStyle = '#fff2ae'
    g.lineWidth = 3
    g.fillRect(-7, -7, 14, 14)
    g.strokeRect(-7, -7, 14, 14)
  }
  g.restore()
}
let terrain, coastalMap
export function map(canvas, player, yaw, scale, data, loot, enemies, arena) {
  const stage = data.stage,
    large = canvas.id === 'large'
  const x = large ? (data.koyo ? east : 0) : player.x,
    z = large ? (data.koyo ? -3 : -10) : player.z
  if (large && data.koyo) scale = 92
  if (!data.koyo && !terrain) {
    terrain = document.createElement('canvas')
    terrain.width = terrain.height = 600
    const ctx = terrain.getContext('2d')
    for (let u = 0; u < 600; u += 2)
      for (let v = 0; v < 600; v += 2) {
        const a = u / 6 - 50,
          b = v / 6 - 50,
          y = height(a, b)
        ctx.fillStyle =
          y < 0
            ? '#388fb2'
            : y < 0.47
              ? '#89d3c5'
              : y < 0.78
                ? '#f6dea3'
                : road(a, b) < 1.45
                  ? '#f5d896'
                  : y > 7
                    ? '#aacc67'
                    : y > 4
                      ? '#92be64'
                      : y > 2
                        ? '#81bb68'
                        : '#62a870'
        ctx.fillRect(u, v, 2, 2)
      }
    for (let [a, b, r] of trees) {
      ctx.beginPath()
      ctx.arc(300 + 6 * a, 300 + 6 * b, r * 8, 0, tau)
      ctx.fillStyle = '#398668'
      ctx.fill()
      ctx.strokeStyle = '#63ab68'
      ctx.lineWidth = 3
      ctx.stroke()
    }
  }
  const g = canvas.getContext('2d'),
    w = canvas.width
  g.save()
  g.fillStyle = '#388fb2'
  g.fillRect(0, 0, w, w)
  g.translate(w / 2, w / 2)
  g.scale(w / scale, w / scale)
  g.translate(-x, -z)
  function mark(u, v, c, r, n = 0) {
    g.save()
    g.translate(u, v)
    g.scale(scale / (large ? 204 : 170), scale / (large ? 204 : 170))
    g.rotate(pi / 4)
    g.fillStyle = c
    g.strokeStyle = '#fffce9'
    g.lineWidth = large ? 0.89 : 1.15
    g.beginPath()
    g.rect(-r, -r, 2 * r, 2 * r)
    g.fill()
    g.stroke()
    if (n) {
      g.fillStyle = '#313751'
      g.rotate(-pi / 4)
      g.font = 'bold 7px sans-serif'
      g.textAlign = 'center'
      g.fillText(n, 0, 2.3)
    }
    g.restore()
  }
  if (data.koyo) {
    if (!coastalMap) {
      coastalMap = document.createElement('canvas')
      coastalMap.width = coastalMap.height = 600
      const c = coastalMap.getContext('2d')
      for (let i = 0; i < 600; i += 2)
        for (let j = 0; j < 600; j += 2) {
          let u = i / 6 - 50,
            v = j / 6 - 50,
            h = height(east + u, v)
          if (h < 0) continue
          c.fillStyle = h > 1.2 ? '#bc614a' : Math.min(Math.abs(v), Math.abs(u)) < 1.8 ? '#f7cf86' : '#75b281'
          c.fillRect(i, j, 2, 2)
        }
      for (const [u, v] of [
        [4, 25],
        [-4, 25],
        [5, 16],
        [-5, 16],
        [6, 5],
        [-6, 5],
        [23, 5],
        [23, -5],
        [-23, 5],
        [-23, -5],
        [29, 4],
        [-29, 4],
      ]) {
        c.fillStyle = '#ffa7bb'
        c.beginPath()
        c.arc(300 + u * 6, 300 + v * 6, 13, 0, tau)
        c.fill()
      }
    }
    g.drawImage(coastalMap, east - 50, -50, 100, 100)
    g.beginPath()
    g.arc(pool.x, pool.z, 10.8, 0, tau)
    g.fillStyle = '#668eb0'
    g.fill()
    g.strokeStyle = '#f9db87'
    g.lineWidth = 0.46
    g.stroke()
    for (const [i, b] of bells.entries())
      mark(b.x, b.z, data.bells.includes(i) ? '#27d5b7' : '#735f9e', 4, large ? i + 1 : 0)
    if (!data.dragon) {
      const goal = koyoGoal(data)
      mark(goal.x, goal.z, '#ffb23a', 4)
    }
    for (const e of enemies) if (e.hp > 0) mark(e.p.x, e.p.z, '#ed5e55', 2.15)
    if (large) {
      g.textAlign = 'center'
      g.fillStyle = 'white'
      g.shadowColor = '#1a2345'
      g.shadowBlur = 4
      g.font = 'bold 3.97px Alegreya,serif'
      for (let place of [harbor, pool, ...bells]) g.fillText(place.name, place.x, place.z - 5)
    }
  } else {
    g.drawImage(terrain, -50, -50, 100, 100)
    for (let { x, z } of springs) {
      g.lineWidth = large ? 0.62 : 0.81
      for (let i of [0, 1]) {
        g.beginPath()
        g.moveTo(x - 1, z + i)
        g.lineTo(x, z + i - 0.91)
        g.lineTo(x + 1, z + i)
        g.strokeStyle = '#216478'
        g.stroke()
        g.strokeStyle = 'white'
        g.translate(0, -0.33)
        g.stroke()
        g.translate(0, 0.33)
      }
    }
    g.strokeStyle = '#f9e9be'
    g.lineWidth = 0.35
    g.fillStyle = '#586998'
    g.beginPath()
    g.arc(court.x, court.z, 11, 0, tau)
    g.fill()
    g.stroke()
    g.beginPath()
    g.arc(court.x, court.z, 7.4, 0, tau)
    g.stroke()
    g.fillStyle = '#fff3bb'
    for (let k = 0; k < 8; k++) {
      const a = (k * pi) / 4
      g.beginPath()
      g.arc(court.x + 9 * cos(a), court.z + 9 * sin(a), 0.55, 0, tau)
      g.fill()
    }
    if (large) {
      g.strokeStyle = '#fff4bead'
      g.setLineDash([1, 1.2])
      g.beginPath()
      g.moveTo(0, 26)
      for (let s of sites) g.lineTo(s.x, s.z)
      g.lineTo(court.x, court.z)
      g.stroke()
      g.setLineDash([])
    }

    loot.filter((o) => o.visible).forEach((o) => mark(o.position.x, o.position.z, '#55ebfc', 1.6))
    enemies.filter((o) => o.hp > 0).forEach((o) => mark(o.p.x, o.p.z, '#ed5e55', 1.93))
    sites.forEach((s, i) =>
      mark(
        s.x,
        s.z,
        i === stage ? '#ffbe37' : i < stage ? '#45efc9' : '#78849c',
        4.9,
        scale > 80 ? i + 1 : 0,
      ),
    )
    if (stage >= 3 && !arena && !data.clear) mark(sites[2].x, sites[2].z, '#ffd565', 5, large ? 3 : 0)
    caches.forEach(({ x, z }, i) => {
      if (!data.opened.includes(i)) mark(x, z, '#bc6635', 2.48)
    })
    if (large) {
      g.font = 'bold 4.2px Alegreya,serif'
      g.textAlign = 'center'
      g.fillStyle = '#fff'
      g.shadowColor = '#1d3753'
      g.shadowBlur = 5
      g.shadowOffsetY = 2
      for (let s of [...sites, court]) {
        const y = s === court ? s.z - 3 : s.z - 6.1
        g.fillText(s.name, s.x, y)
        g.fillText(s.name, s.x, y)
      }
    }
  }
  g.translate(player.x, player.z)
  g.rotate(-yaw)
  g.scale(scale / (large ? 280 : 170), scale / (large ? 280 : 170))
  g.beginPath()
  g.moveTo(0, -12)
  g.lineTo(8, 8)
  g.lineTo(0, 5)
  g.lineTo(-8, 8)
  g.closePath()
  g.fillStyle = '#35eaff'
  g.lineWidth = 2
  g.shadowColor = '#143f5f'
  g.shadowBlur = 4
  g.strokeStyle = 'white'
  g.fill()
  g.stroke()
  g.restore()
}

// Show the player's exact horizontal and vertical offsets in the wind corridor.
export function flightHud(race, clock) {
  const s = race.state,
    target = race.target
  const display = (id, msg) => {
    if ($(id).textContent !== msg) $(id).textContent = msg
  }
  const track = $('gateList')
  if (track.children.length !== 14) track.innerHTML = '<i></i>'.repeat(14)
  for (let i = 0; i < 14; i++) {
    const name = i < s.next ? (s.results[i] ? 'passed' : 'missed') : i === s.next ? 'current' : ''
    if (track.children[i].className !== name) track.children[i].className = name
  }
  display('rClock', clock)
  display('rHits', s.hits + ' / 14 gates')
  display('rSpeed', Math.round(s.speed * 3.6) + ' km/h')
  const message = s.countdown
    ? String(Math.ceil(s.countdown))
    : s.elapsed < 0.64
      ? 'Go!'
      : s.until > s.elapsed
        ? s.notice
        : ''
  display('rCall', message)
  $('rCall').classList.toggle('counting', s.countdown > 0)
  const b = $('boost')
  b.style.setProperty('--charge', s.energy * 360 + 'deg')
  b.disabled = s.countdown > 0 || s.energy < 1 || s.boost > 0
  display('boostLabel', s.boost ? 'Surge' : s.energy === 1 ? 'Boost' : Math.round(s.energy * 100) + '%')
  const c = $('rScope').getContext('2d')
  c.clearRect(0, 0, 320, 220)
  c.save()
  c.translate(160, 110)
  c.lineWidth = 2
  c.strokeStyle = '#ffffff42'
  c.beginPath()
  c.moveTo(-160, 0)
  c.lineTo(160, 0)
  c.moveTo(0, -110)
  c.lineTo(0, 110)
  c.stroke()
  if (target) {
    const [x, y] = target
    const good = Math.hypot(x - s.x, y - s.y) <= 3
    c.beginPath()
    c.arc(x * 21, -y * 21, 63, 0, tau)
    c.fillStyle = good ? '#63ffcc54' : '#ffe2a628'
    c.fill()
    c.strokeStyle = good ? '#6effd8' : '#ffcb6d'
    c.lineWidth = 5
    c.stroke()
    display('rHint', s.next === 0 ? 'Steer to the ring' : good ? 'On course' : 'Line up')
  }
  c.translate(s.x * 21, -s.y * 21)
  c.rotate(-s.bank)
  c.fillStyle = '#fff'
  c.strokeStyle = '#1a345e'
  c.lineWidth = 4
  c.beginPath()
  c.moveTo(-23, -6)
  c.lineTo(0, -1)
  c.lineTo(23, -6)
  c.lineTo(0, 12)
  c.closePath()
  c.stroke()
  c.fill()
  c.restore()
}
