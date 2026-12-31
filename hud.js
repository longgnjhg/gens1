import { party } from './hero.js'
import { height, road, trees, sites } from './world.js'
import { pi, tau, cos, sin, clamp } from './shapes.js'
const icons = {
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
 <button id="quest" data-key="j">${icon('quest')}<div>Echoes of the Sky<span id="task"></span></div></button>
 <div id="menu">${[
   ['book', 'j', 'Quest journal'],
   ['bag', 'b', 'Inventory'],
   ['gear', 'escape', 'Settings'],
 ]
   .map(([n, k, l]) => '<button data-key="' + k + '" title="' + l + '">' + icon(n) + '</button>')
   .join('')}</div>
 <div id="party">${party.map((p, i) => `<button data-key="${i + 1}" style="--col:${p.color};--offset:${i * 50}%"><span>${p.name}</span><div class="portrait"><i>${icon(p.element.toLowerCase())}</i></div><kbd>${i + 1}</kbd></button>`).join('')}</div>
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
 <div id="stick"><i></i></div><div id="toast"></div>
 <div id="marker">${icon('quest')}<span></span></div>
 <button id="use" data-key="f"><kbd>F</kbd> <span></span></button>
 <div id="hurt"></div>
 <div id="modal" hidden><div id="panel"><button id="close" title="Return to game">×</button><div id="content"></div></div></div>`
}
let terrain
export function map(canvas, x, z, yaw, scale, stage, loot, enemies) {
  if (!terrain) {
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
  g.drawImage(terrain, -50, -50, 100, 100)
  function mark(u, v, c, r, n = 0) {
    g.save()
    g.translate(u, v)
    g.scale(scale / 170, scale / 170)
    g.rotate(pi / 4)
    g.fillStyle = c
    g.strokeStyle = '#fffce9'
    g.lineWidth = 1.7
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
  loot.filter((o) => o.visible).forEach((o) => mark(o.position.x, o.position.z, '#55ebfc', 1.6))
  enemies.filter((o) => o.hp > 0).forEach((o) => mark(o.p.x, o.p.z, '#ed5e55', 1.93))
  sites.forEach((s, i) =>
    mark(s.x, s.z, i === stage ? '#ffbe37' : i < stage ? '#45efc9' : '#78849c', 4.9, scale > 80 ? i + 1 : 0),
  )
  g.translate(x, z)
  g.rotate(-yaw)
  g.scale(scale / 170, scale / 170)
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
