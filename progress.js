export const relics = [
  {
    id: 'amber',
    name: 'Hearthstone',
    effect: 'Take 15% less damage.',
    goal: 'Open a treasure chest',
    icon: 'cache',
    ready: (d) => d.opened.length >= 1,
  },
  {
    id: 'petal',
    name: 'Blossom seal',
    effect: 'Restore 80 HP with every elemental reaction.',
    goal: 'Ring any bell in Koyo',
    icon: 'gale',
    ready: (d) => d.bells.length > 0,
  },
  {
    id: 'feather',
    name: 'Wind feather',
    effect: 'Spend 40% less stamina on gliding and dodging.',
    goal: 'Pass 8 gates over Aster',
    icon: 'wings',
    ready: (d) => d.gates[0] >= 8,
  },
  {
    id: 'lantern',
    name: 'Thunder pearl',
    effect: 'Perfect dodges instantly refresh your burst.',
    goal: 'Pass 8 gates over Koyo',
    icon: 'storm',
    ready: (d) => d.gates[1] >= 8,
  },
  {
    id: 'sun',
    name: 'Sun crown',
    effect: 'The third basic attack in a combo deals 65% more damage.',
    goal: 'Defeat the Sunkeeper',
    icon: 'fire',
    ready: (d) => d.clear,
  },
  {
    id: 'azure',
    name: 'Azure scale',
    effect: 'Deal 25% more burst damage.',
    goal: 'Free Nami at Mirror Lake',
    icon: 'frost',
    ready: (d) => d.dragon,
  },
]

export function fresh() {
  return {
    koyo: false,
    rin: false,
    bells: [],
    dragon: false,
    hero: 0,
    music: true,
    mood: 0,
    guide: true,
    shake: true,
    opened: [],
    clear: false,
    stage: 0,
    collected: [],
    heals: 3,
    crystals: 0,
    power: 0,
    sound: true,
    quality: true,
    relic: '',
    times: [0, 0],
    gates: [0, 0],
  }
}
function choices(values, limit) {
  return [...new Set(values.filter((n) => Number.isInteger(n) && n >= 0 && n < limit))]
}
// Only copy known, typed fields. Pre-expansion saves are still valid.
export function readSave(input) {
  const d = fresh()
  if (!input || !Number.isInteger(input.stage) || input.stage < 0 || input.stage > 3)
    throw Error('Unknown save')
  for (const key of Object.keys(d)) {
    const value = input[key]
    if (Array.isArray(d[key]) ? Array.isArray(value) : typeof d[key] === typeof value) d[key] = value
  }
  d.collected = choices(d.collected, 17)
  d.opened = choices(d.opened, 5)
  d.bells = d.rin ? [0, 1, 2].slice(0, d.bells.length) : []
  d.dragon = d.dragon && d.bells.length === 3
  d.clear = d.clear && d.stage === 3
  if (!Number.isInteger(d.hero) || d.hero < 0 || d.hero > (d.rin ? 3 : 2)) d.hero = 0
  if (![0, 1, 2].includes(d.mood)) d.mood = 0
  for (const key of ['power', 'heals', 'crystals']) {
    if (!Number.isSafeInteger(d[key]) || d[key] < 0 || d[key] > (key === 'power' ? 5 : 99999))
      throw Error('Invalid inventory')
  }
  d.gates = [0, 1].map((i) =>
    Number.isInteger(d.gates[i]) && d.gates[i] >= 0 && d.gates[i] <= 14 ? d.gates[i] : 0,
  )
  d.times = [0, 1].map((i) =>
    Number.isFinite(d.times[i]) && d.times[i] > 0 && d.times[i] < 600 ? d.times[i] : 0,
  )
  if (!relics.some((r) => r.id === d.relic && r.ready(d))) d.relic = ''
  return d
}
export function backup(data) {
  const contents = JSON.stringify({ game: 'Starfall', version: 1, progress: data }, null, 2)
  const uri = URL.createObjectURL(new Blob([contents], { type: 'application/json' }))
  const a = document.createElement('a')
  a.download = 'Starfall-' + new Date().toISOString().slice(0, 10) + '.json'
  a.href = uri
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(uri), 30000)
}
export async function previewBackup(file) {
  if (file.size > 64000) throw Error('Bad size')
  const save = JSON.parse(await file.text())
  if (
    save.game !== 'Starfall' ||
    save.version !== 1 ||
    !Number.isInteger(save.progress?.hero) ||
    !Array.isArray(save.progress?.collected)
  )
    throw Error('Unknown save format')
  return readSave(save.progress)
}
