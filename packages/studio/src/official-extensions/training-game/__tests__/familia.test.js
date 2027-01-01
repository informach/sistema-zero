import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'

const fixture = (file) =>
  JSON.parse(
    readFileSync(
      new URL(
        '../../../../../familia/src/components/familia/course-tools/' + file + '.json',
        import.meta.url,
      ),
      'utf8',
    ),
  )
const engine = fixture('engine.generated')
const games = fixture('games')
const themes = fixture('themes')
const lexicon = fixture('lexicon')
const svg = 'data:image/svg+xml,%3Csvg/%3E'
const labels = Object.fromEntries(Object.entries(lexicon).map(([id, row]) => [id, row.name]))
const clues = Object.fromEntries(Object.entries(lexicon).map(([id, row]) => [id, row.clues]))
const code = engine.code.replace(
  'window.SZTreino=api',
  'window.readState=function(){return {S:S,plan:plan}};   window.prova=function(theme,level,index,game){     D={};G=game;K=theme;L=level;seed=15;     var c={pick:[],index:index};gridSetup(c);     return {route:plan(c),words:V.NO_CAMINHO[K.hazard||K.obstacle],scene:V.LUGAR[K.scene],image:K.hazard||V.OBSTACULO[K.obstacle]};   };window.SZTreino=api',
)
const run = new Function('window', 'document', 'setTimeout', 'clearTimeout', code)
function play(game, level, age, answer, topic, rounds = 1, edit = false, custom) {
  const shell = {},
    callbacks = new Map()
  let serial = 0,
    returned = false
  run(
    shell,
    document,
    (fn) => {
      callbacks.set(++serial, fn)
      return serial
    },
    (id) => callbacks.delete(id),
  )
  const api = shell.SZTreino
  const kit = {
    ...topic,
    images: { [topic.hero]: svg },
    scene: topic.scene,
    names: labels,
    clues,
    find: topic.hero,
    alternate: Array.from({ length: 10 }, (_, i) => 'Passo ' + i),
    steps: Array.from({ length: 10 }, (_, i) => 'Passo ' + i),
    stories: [0, 1, 2].map(() => ({
      text: 'Espera',
      feeling: 'E agora?',
      art: ['talk', 'help', 'wait'],
      options: ['A', 'B', 'C'],
      outcomes: ['D', 'E', 'F'],
    })),
    situations: ['Sua vez'],
    situationArt: [topic.hero],
    rule: { items: topic.items, yes: topic.sortBy.yes, label: topic.sortBy.label },
  }
  let changed
  expect(
    api.familia(
      {
        kit,
        mode: edit ? 'edit' : 'play',
        custom,
        version: 1,
        game,
        seed: level * 37 + age,
        age,
        answer,
        story: 0,
        title: game,
        adult: 'Mariana',
        child: 'Lara',
        level,
        rounds,
        pair: games[game].pair,
      },
      (e, values) => {
        if (e === 'mudou') changed = values
        if (e === 'acabou') returned = true
      },
    ),
  ).toBe(true)
  const { S, plan } = shell.readState()
  const buttons = () => Array.from(S.root.querySelectorAll('button:not(:disabled)'))
  function tap(x) {
    const b = typeof x === 'string' ? buttons().find((b) => b.textContent === x) : x
    if (!b) throw Error(game + ' ' + level + ' faltou ' + x + ' em ' + S.root.textContent)
    b.click()
  }
  function tick() {
    const entry = callbacks.entries().next().value
    if (!entry) throw Error('sem relógio ' + game + ' ' + level)
    callbacks.delete(entry[0])
    entry[1]()
  }
  function slider(i, v) {
    const input = S.root.querySelectorAll('input')[i]
    input.value = String(v)
    input.dispatchEvent(new Event('input'))
  }
  try {
    if (edit) {
      const options = () => Array.from(S.root.querySelectorAll('.stage button:not(:disabled)'))
      tap(options()[0])
      if (game !== 'igual') tap(options().at(-1))
      tap('Pronto!')
      expect(changed?.length).toBeGreaterThan(0)
      tap('Já tá comigo')
    }
    const snapshot = S.root.textContent
    for (let i = 0; i < 500 && !returned; i++) {
      const c = S.current,
        tiles = Array.from(S.root.querySelectorAll('button.tile'))
      if (!c) {
        tap('Devolver')
        continue
      }
      if (c.pass) {
        tap('Já tá comigo')
        continue
      }
      if (c.done) {
        if (callbacks.size) tick()
        else tap(S.round === rounds ? 'Terminar' : 'Continuar')
        continue
      }
      switch (game) {
        case 'lista':
          if (c.show) {
            tick()
            break
          }
          if (c.pick.length === c.target.length) tap('Pronto')
          else
            tap(
              tiles[
                c.pool.indexOf(
                  c.target[level >= 6 ? c.target.length - 1 - c.pick.length : c.pick.length],
                )
              ],
            )
          break
        case 'rota':
          if (!changed && !custom) {
            expect(new Set(c.target.slice(0, 4)).size).toBe(Math.min(4, c.target.length))
            expect(c.target.every((x, i) => i === 0 || x !== c.target[i - 1])).toBe(true)
          }
          if (c.wait) tick()
          else
            tap(
              S.root.querySelectorAll('.light')[
                c.target[level === 8 ? c.target.length - 1 - c.pick.length : c.pick.length]
              ],
            )
          break
        case 'mudou':
        case 'todos':
          tap(tiles[c.target.find((n) => !c.pick.includes(n))])
          break
        case 'aviao':
          if (c.goal === c.value) tap('Agora!')
          else tick()
          break
        case 'contrario':
          if (!c.ready) tick()
          else tap(S.root.querySelectorAll('.directions .action')[c.same ? c.side : 1 - c.side])
          break
        case 'pousa':
          slider(0, c.x - c.wind)
          if (level >= 7) slider(1, c.y)
          tap('Tentar')
          break
        case 'torre':
          expect(S.root.querySelector('.axis').style.left).toBe('50%')
          slider(0, 5)
          tap('Colocar')
          break
        case 'caminho':
        case 'fechou': {
          if (c.run) {
            tick()
            break
          }
          const path = plan(c)
          const n = c.pick.length
          if (n === path.length) tap('Andar')
          else if (game === 'caminho' && level >= 7 && n && path[n - 1] === path[n]) tap('×2')
          else
            tap(
              S.root.querySelector(
                '.directions [aria-label="' +
                  ['cima', 'direita', 'baixo', 'esquerda'][path[n]] +
                  '"]',
              ),
            )
          break
        }
        case 'ordem':
          if (c.playing !== undefined) tick()
          else tap('Passo ' + ((changed ?? custom)?.[c.pick.length] ?? c.pick.length))
          break
        case 'regra':
        case 'secreta':
          if (game === 'secreta' && level >= 7 && !c.spoken) tap('Já falei')
          else tap(S.root.querySelectorAll('.sheet .soft')[c.correct])
          break
        case 'agora':
        case 'pista':
          if (game === 'pista' && !c.guess) tap('Dei a pista')
          else tap(tiles[c.pool.indexOf(c.target)])
          break
        case 'igual': {
          if (c.compare) tap('Continuar')
          else if (!c.guess) tap('Terminei de explicar')
          else {
            const k = c.picture.findIndex((x, index) => x !== c.copy[index])
            if (k < 0) tap('Comparar')
            else if (c.brush % 8 !== c.picture[k] % 8)
              tap(tiles[c.copy.length + (c.picture[k] % 8)])
            else if (c.brush !== c.picture[k]) tap(c.brush >= 8 ? 'Endireitar' : 'Virar')
            else tap(tiles[k])
          }
          break
        }
        case 'historia':
          if (edit || custom) tap('Já contei')
          else if (c.exit !== undefined || c.spoken) tap('Continuar')
          else if (answer === 2) tap('Já contei')
          else tap(S.root.querySelector('.controls button'))
          break
        case 'quanto':
          if (c.second !== undefined) tap('Outra situação')
          else tap(tiles[0])
          break
      }
    }
    if (!returned)
      throw Error(
        game +
          ' L' +
          level +
          ' ' +
          S.root.textContent +
          ' ' +
          JSON.stringify(S.current).slice(0, 560),
      )
    expect(S.tries).toBe(0)
    return { snapshot, changed }
  } finally {
    api.disposeAll()
  }
}
for (const game of Object.keys(games)) {
  test('Família joga até devolver o aparelho: ' + game, () => {
    if (games[game].skill === 'sentir') {
      for (const age of [4, 6, 9, 12, 15])
        for (const answer of [0, 1, 2]) play(game, 4, age, answer, themes[answer])
    } else
      for (let level = 1; level <= 8; level++)
        play(game, level, level + 4, 1, themes[level % 6], level === 4 ? games[game].rounds : 1)
  }, 15000)
}

for (const game of Object.keys(games)) {
  test('O que a criança montou pode ser resolvido e reaberto: ' + game, () => {
    const rounds = game === 'regra' ? 7 : 1
    const part = play(game, 4, 8, 1, themes[0], rounds, true)
    expect(play(game, 4, 8, 1, themes[0], rounds, false, part.changed).snapshot).toEqual(
      part.snapshot,
    )
  })
}

test('Cada assunto tem lugar, fala, obstáculo e uma rota possível nos oito degraus', () => {
  const shell = {}
  run(shell, document, setTimeout, clearTimeout)
  for (const topic of themes) {
    for (const board of ['caminho', 'fechou'])
      for (let level = 1; level <= 8; level++)
        for (const i of [0, 1]) {
          const info = shell.prova(topic, level, i, board)
          expect(info.route.length).toBeGreaterThan(0)
          expect(info.words).toHaveLength(2)
          expect(info.scene).toBeDefined()
          expect(info.image).toBeTruthy()
        }
  }
})
