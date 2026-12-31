import { chromium } from 'playwright-core'
import { build } from 'esbuild'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

// Drive the real game simulation on a fixed clock, independent of the browser GPU.
const harness =
  readFileSync('game.js', 'utf8') +
  `
window.requestAnimationFrame=()=>{}
renderer.render=()=>{}
window.test={
 step(n=1){while(n--)frame(prev+50)},
 get state(){return {active,hp,arena,zoom,diving,race:flight?.state,relic:data.relic,gates:data.gates,times:data.times,koyo:data.koyo,rin:data.rin,bells:data.bells.length,dragon:data.dragon,wave:wave.root.visible,streak,clear:data.clear,opened:data.opened.length,heals:data.heals,trial,boss:foes[0]?.hp,rage:foes[0]?.rage,wind:foes[0]?.wind,stage:data.stage,stamina,air,glide,paused,time,alive:foes.filter(e=>e.hp>0).length,player,focus:focus?.type,crystals:data.crystals,power:data.power}},
 target(i){const s=sites[i];player.set(s.x,height(s.x,s.z+1),s.z+1)},
 walk(i){
   const s=data.koyo?objective():sites[i],trace=[]
   keys.add('w')
   for(let n=0;n<250&&dist(s)>1.8;n++){
    yaw=Math.atan2(player.x-s.x,player.z-s.z)
    if(n%20===0)trace.push([player.x,player.z])
    frame(prev+50)
   }
   keys.delete('w')
   return {dist:dist(s),trace,obstacles:blocks.filter(([x,z,r])=>Math.hypot(x-player.x,z-player.z)<r+1)}
 },
 above(i){const s=sites[i];player.set(s.x,height(s.x,s.z)+12,s.z);air=glide=true;vy=0},
 crystal(){player.copy(loot[0].position)},
 cache(){player.copy(chests[0].position)},
 spring(){const {x,z}=springs[0];player.set(x,height(x,z),z);air=false},
 flyCourse(steer){
   for(let i=0;i<1200&&!paused;i++){
     keys.clear()
     const target=flight.target,s=flight.state
     if(steer&&target){
       if(target[0]-s.x>.2)keys.add('d')
       if(target[0]-s.x<-.2)keys.add('a')
       if(target[1]-s.y>.18)keys.add('w')
       if(target[1]-s.y<-.18)keys.add('s')
     }
     if(s.energy>=1)action('shift')
     frame(prev+50)
   }
   keys.clear()
   return {report,paused,gates:data.gates,crystals:data.crystals}
 },
 settings(){return [data.music,data.mood,data.guide,data.quality,data.shake ]},
}
`
const code = await build({
  stdin: { contents: harness, resolveDir: process.cwd() },
  bundle: true,
  write: false,
  loader: { '.webp': 'dataurl', '.mp3': 'dataurl' },
})
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || '/usr/bin/chromium',
  args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const html = readFileSync('index.html', 'utf8').replace('/*GAME*/', () => code.outputFiles[0].text)
  await p.route('http://localhost:8011/', (r) => r.fulfill({ contentType: 'text/html', body: html }))
  const step = (n) =>
    p.evaluate((n) => {
      window.test.step(n)
      return window.test.state
    }, n)
  const key = (k) => p.keyboard.press(k)
  const click = (s) => p.evaluate((s) => document.querySelector(s).click(), s)
  await p.goto('http://localhost:8011/')
  assert.deepEqual(errors, [])
  const start = await step(1)
  assert.equal(start.hp, 1000)
  await p.keyboard.down('w')
  assert((await step(10)).player.z < 25)
  await p.keyboard.up('w')
  await key('Space')
  assert((await step(4)).air)
  await key('Space')
  assert((await step(4)).glide)
  await step(105)
  await key('m')
  assert.equal((await step(1)).paused, 'm')
  const frozen = await step(1)
  assert.equal((await step(100)).time, frozen.time)
  assert(await p.evaluate(() => document.querySelector('#party').inert))
  await key('Escape')
  await p.evaluate(() => test.crystal())
  assert.equal((await step(1)).focus, 'loot')
  await key('f')
  assert.equal((await step()).crystals, 1)
  for (let i = 0; i < 3; i++) {
    const walk = await p.evaluate((i) => test.walk(i), i)

    assert(walk.dist < 2)
    assert.equal((await step(1)).alive, i + 2)
    if (i === 0) {
      assert((await step(86)).hp < 1000)
      await key('r')
      assert.equal((await step()).hp, 1000)
    }
    for (let k = 0; k < 3; k++) {
      await key(String(k + 1))
      assert.equal((await step()).active, k)
      await key('e')
      await step(10)
      await key('q')
      await step(16)
    }
    await p.keyboard.down('j')
    const state = await step(80)
    await p.keyboard.up('j')
    assert.equal(state.alive, 0)
    assert.equal(state.focus, 'shrine')
    await key('f')
    assert.equal((await step()).stage, i + 1)
    if (i === 0) {
      await key('b')
      await click('#upgrade')
      assert.equal((await step()).power, 1)
      await key('Escape')
    }
    console.log('Shrine', i + 1, 'cleared')
    if (i < 2) await step(290)
  }
  assert.equal((await step()).focus, 'gate')
  await key('f')
  assert.equal((await step()).arena, true)
  await p.keyboard.down('w')
  await step(27)
  await p.keyboard.up('w')
  let end = await step()
  assert(end.wind > 0)
  await key('Shift')
  await step(10)
  let eclipse = false
  for (let n = 0; n < 36; n++) {
    await key(String(1 + (n % 3)))
    await key('e')
    await step(10)
    await key('q')
    await step(15)
    await p.keyboard.down('j')
    end = await step(17)
    await p.keyboard.up('j')
    eclipse ||= end.rage
    if (end.paused) break
    if (end.hp < 650) await key('r')
  }
  console.log('Sunkeeper defeated in both phases')
  assert(eclipse)
  assert.equal(end.paused, 'win')
  assert(end.clear)
  await click('#again')
  assert((await step()).trial)
  assert.equal((await step(1100)).paused, 'down')
  await click('#retry')
  assert.equal((await step()).hp, 1450)
  await key('Escape')
  await click('#leave')
  assert(!(await step()).arena)
  await key('m')
  await click('#travel0')
  assert.equal((await step()).player.z, 26)
  await p.evaluate(() => test.cache())
  assert.equal((await step()).focus, 'cache')
  await key('f')
  assert.equal((await step()).opened, 1)
  await key('b')
  const h = (await step()).heals
  await click('#brew')
  assert.equal((await step()).heals, h + 1)
  await key('Escape')
  await p.evaluate(() => test.spring())
  assert.equal((await step()).focus, 'current')
  await key('f')
  const launched = await step(16)
  assert(launched.glide && launched.player.y > 14)
  await key('Escape')
  for (let toggle of ['music', 'mood', 'quality', 'guidePet', 'shake']) await click('#' + toggle)
  assert.deepEqual(await p.evaluate(() => test.settings()), [false, 1, false, false, false])

  // A save from before Koyo must still restore the completed Aster campaign.
  await p.evaluate(() => {
    const earlier = JSON.parse(localStorage.getItem('starfall-v1'))
    for (const key of ['koyo', 'rin', 'hero', 'dragon', 'bells']) delete earlier[key]
    localStorage.setItem('starfall-v1', JSON.stringify(earlier))
  })
  await p.reload()
  const loaded = await step()
  assert.equal(loaded.stage, 3)
  assert(loaded.clear)
  assert.equal(loaded.opened, 1)
  assert.deepEqual(await p.evaluate(() => test.settings()), [false, 1, false, false, false])
  await key('Escape')
  await click('#reset')
  await click('#confirm')
  assert.equal((await step()).stage, 0)
  await p.evaluate(() => test.target(0))
  assert.equal((await step(1600)).paused, 'down')
  await click('#retry')
  assert.equal((await step()).hp, 1000)

  await key('4')
  assert.notEqual((await step()).active, 3)
  await key('v')
  await click('#sail')
  assert((await step()).koyo)
  async function followMarker() {
    const walk = await p.evaluate(() => test.walk())
    assert(walk.dist < 2, JSON.stringify(walk))
    return step()
  }
  assert.equal((await followMarker()).focus, 'rin')
  await key('f')
  await click('#join')
  assert.equal((await step()).active, 3)
  for (let i = 0; i < 3; i++) {
    await key('4')
    assert.equal((await followMarker()).alive, 1)
    await key('e')
    await step(10)
    await p.keyboard.down('j')
    assert((await step(40)).streak > 2)
    const outcome = await step(100)
    await p.keyboard.up('j')
    assert.equal(outcome.alive, 0, JSON.stringify(outcome))
    assert.equal(outcome.focus, 'bell')
    await key('f')
    assert.equal((await step()).bells, i + 1)
    console.log('Bell', i + 1, 'restored')
  }
  assert.equal((await followMarker()).focus, 'dragon')
  await key('f')
  assert((await step()).arena)
  await key('4')
  let waveSeen = false
  for (let n = 0; n < 30; n++) {
    if ((await step(4)).wave) {
      waveSeen = true
      break
    }
  }
  assert(waveSeen)
  await step(6)
  await key('Space')
  const evaded = await step(18)
  assert.equal(evaded.hp, 1000)
  let tide = false
  for (let n = 0; n < 24; n++) {
    await key(['4', '3', '1', '2'][n % 4])
    await key('e')
    await step(10)
    await key('q')
    await step(15)
    await p.keyboard.down('j')
    end = await step(26)
    await p.keyboard.up('j')
    tide ||= end.rage
    if (end.paused) break
    if (end.hp < 740) await key('r')
  }
  assert(tide)
  assert.equal(end.paused, 'win', JSON.stringify(end))
  assert(end.dragon)
  await click('#again')
  assert((await step()).trial)
  await key('Escape')
  await click('#leave')
  await p.reload()
  const saved = await step()
  assert(saved.rin && saved.bells === 3 && saved.dragon && saved.koyo)
  await key('m')
  await click('#sail')
  assert(!(await step()).koyo)
  await key('4')
  assert.equal((await step()).active, 3)
  await p.evaluate(() => test.spring())
  assert.equal((await step()).focus, 'current')
  await key('f')
  const flight = await step(16)
  const distance = await step(10)
  assert(distance.glide)
  const travel = Math.hypot(distance.player.z - flight.player.z, distance.player.x - flight.player.x)
  assert(Math.abs(travel - 4.5) < 0.01)
  const touch = await p.context().newCDPSession(p)
  const pinch = (type, touchPoints) => touch.send('Input.dispatchTouchEvent', { type, touchPoints })
  const fingers = (x) => [
    { x: 510, y: 300, id: 1 },
    { x, y: 300, id: 2 },
  ]
  await pinch('touchStart', fingers(710))
  await pinch('touchMove', fingers(830))
  await pinch('touchEnd', [])
  assert((await step()).zoom < flight.zoom)
  console.log('Rin, Koyo, Nami, travel, Tidewings and touch zoom passed.')

  await key('g')
  assert(await p.isDisabled('#takeOff'))
  await key('Escape')
  await p.reload()
  await step(2)
  for (const island of [0, 1]) {
    if (island) {
      await key('v')
      await click('#sail')
    }
    const before = await step(2)
    await key('g')
    await click('#takeOff')
    await step(55)
    await key('Shift')
    const boosting = await step()
    assert(boosting.race.speed > 0 && boosting.race.boost > 0)
    await key('Escape')
    assert.equal((await step(30)).race.elapsed, boosting.race.elapsed)
    await click('#return')
    const result = await p.evaluate(() => test.flyCourse(true))
    assert.equal(result.paused, 'finish')
    assert.equal(result.gates[island], 14)
    assert.equal(result.crystals, before.crystals + 3)
    assert.equal(result.report.earned, 3)
    assert(result.report.unlocked)
    await click('#takeOff')
    const missed = await p.evaluate(() => test.flyCourse(false))
    assert(missed.report.hits < 8)
    assert.equal(missed.crystals, result.crystals)
    assert(missed.report.score > result.report.score)
    await click('#land')
    const landed = await step()
    assert.equal(landed.race, undefined)
    assert.deepEqual(landed.player, before.player)
    assert.equal(landed.times[island], result.report.score)
    console.log('Course', island + 1, 'passed in', result.report.score, 'seconds')
  }
  await key('b')
  await click('#relics')
  assert(await p.isDisabled('#relic-amber'))
  await click('#relic-feather')
  assert.equal((await step()).relic, 'feather')
  await key('Escape')
  await key('Shift')
  assert((await step()).stamina > 0.87)
  await step(15)
  await key('Escape')
  await click('#backups')
  const download = p.waitForEvent('download')
  await click('#downloadSave')
  const file = await (await download).path()
  const archive = readFileSync(file)
  assert.equal(JSON.parse(archive).progress.relic, 'feather')
  const upload = (buffer) =>
    p.setInputFiles('#chooseSave', { name: 'save.json', mimeType: 'application/json', buffer })
  await upload(Buffer.from('{"game":"Starfall","version":1,"progress":{"stage":999}}'))
  await p.waitForFunction(
    () =>
      document.querySelector('#saveMessage')?.textContent.includes('invalid') ||
      document.querySelector('#saveMessage')?.textContent.includes('unchanged'),
  )
  assert.equal((await step()).relic, 'feather')
  await click('#settings')
  await click('#reset')
  await click('#confirm')
  assert.equal((await step()).relic, '')
  await key('Escape')
  await click('#backups')
  await upload(archive)
  await p.waitForSelector('#restoreSave')
  await click('#cancelSave')
  assert(!(await step()).rin)
  await upload(archive)
  await p.waitForSelector('#restoreSave')
  await click('#restoreSave')
  await p.reload()
  const imported = await step()
  assert(imported.rin && imported.dragon && imported.koyo && imported.active === 3)
  assert.deepEqual(imported.gates, [14, 14])
  assert.equal(imported.relic, 'feather')
  console.log('Relics, invalid import, cancelled import, backup and restore passed.')
  await key('v')
  await click('#sail')
  await p.evaluate(() => test.above(0))
  assert((await step()).glide)
  await key('j')
  assert((await step()).diving !== null)
  const landing = await step(12)
  assert(!landing.air && landing.alive === 0, JSON.stringify(landing))
  assert.equal(landing.focus, 'shrine')
  await key('f')
  assert.equal((await step()).stage, 1)
  console.log('Plunging strike cleared the guard group.')
  assert.deepEqual(errors, [])
  console.log('Movement, gliding, inventory, combat, victory, persistence and retry passed.')
} finally {
  await browser.close()
}
