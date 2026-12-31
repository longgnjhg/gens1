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
 get state(){return {active,hp,stage:data.stage,stamina,air,glide,paused,time,alive:foes.filter(e=>e.hp>0).length,player,focus:focus?.type,crystals:data.crystals,power:data.power}},
 target(i){const s=sites[i];player.set(s.x,height(s.x,s.z+1),s.z+1)},
 walk(i){
   const s=sites[i],trace=[]
   keys.add('w')
   for(let n=0;n<250&&dist(s)>1.8;n++){
    yaw=Math.atan2(player.x-s.x,player.z-s.z)
    if(n%20===0)trace.push([player.x,player.z])
    frame(prev+50)
   }
   keys.delete('w')
   return {dist:dist(s),trace,obstacles:blocks.filter(([x,z,r])=>Math.hypot(x-player.x,z-player.z)<r+1)}
 },
 crystal(){player.copy(loot[0].position)},
}
`
const code = await build({
  stdin: { contents: harness, resolveDir: process.cwd() },
  bundle: true,
  write: false,
  loader: { '.webp': 'dataurl' },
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
  await key('Escape')
  await p.evaluate(() => test.crystal())
  assert.equal((await step(1)).focus, 'loot')
  await key('f')
  assert.equal((await step()).crystals, 1)
  for (let i = 0; i < 3; i++) {
    const walk = await p.evaluate((i) => test.walk(i), i)
    console.log(walk)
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
  assert.equal((await step()).paused, 'win')
  await p.reload()
  assert.equal((await step()).stage, 3)
  await key('Escape')
  await click('#reset')
  await click('#confirm')
  assert.equal((await step()).stage, 0)
  await p.evaluate(() => test.target(0))
  assert.equal((await step(1600)).paused, 'down')
  await click('#retry')
  assert.equal((await step()).hp, 1000)
  assert.deepEqual(errors, [])
  console.log('Movement, gliding, inventory, combat, victory, persistence and retry passed.')
} finally {
  await browser.close()
}
