import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { runInNewContext } from 'node:vm'
import { evaluateActivityInteraction } from '@sistemazero/core/activity-interactions/evaluate'
import { diagnoseActivityDraft, toLearnerActivityContent } from '@sistemazero/core/activity-library'
import {
  materializeActivityManifestContent,
  parseActivityManifestJson,
} from '@sistemazero/core/activity-manifests'
import icons from '../public/computacao-visionario/intermediario/icons.json'
import roteiro from '../public/computacao-visionario/intermediario/roteiro.json'
import {
  cidadeEmMovimento,
  mapaDeComputacao,
  ordemDosJogos,
} from '../src/components/kids/computacao/catalogo'
import { resposta } from '../src/components/kids/computacao/tentativas'
import { trechoDaResposta } from './support/computacao-tela'

const dir = resolve(
  import.meta.dirname,
  '../../../docs/aulas-interativas/visionario/bibliotecas/computacao',
)
const library = parseActivityManifestJson(readFileSync(resolve(dir, 'intermediario.json'), 'utf8'))
if (library.kind !== 'library') throw Error()
const games = library.activities.map((a) => {
  const draft = materializeActivityManifestContent(a.content, () => crypto.randomUUID())
  const { issues, content } = diagnoseActivityDraft(draft, library.library)
  if (!content || issues.length) throw Error(JSON.stringify(issues))
  return content
})
const items = games.map((g) => ({
  title: g.title,
  activityId: crypto.randomUUID(),
  revisionId: crypto.randomUUID(),
  variants: g.variants.map((v) => ({ id: v.id, title: v.title })).reverse(),
  number: 1,
  levels: null,
  ageBand: 'visionario' as const,
  learningArea: 'computacao',
  publishedAt: new Date().toISOString(),
}))
test('a Cidade em Movimento exige as doze atividades, a área, a faixa e as variantes do intermediário', () => {
  expect(mapaDeComputacao(items)).toBe('visionario-intermediario')
  expect(ordemDosJogos([...items].reverse())).toEqual(items)
  expect(ordemDosJogos(items.slice(1))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, ageBand: 'faisca' })))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, variants: [] })))).toBeNull()
  expect(ordemDosJogos(items.map((a) => ({ ...a, learningArea: 'matematica' })))).toBeNull()
})
test('as 36 rodadas e suas evidências correspondem ao roteiro e às onze habilidades do nível', () => {
  const map = JSON.parse(readFileSync(resolve(dir, 'mapa-intermediario.json'), 'utf8'))
  expect(map.biblioteca).toBe('computacao-visionario-intermediario')
  expect(map.paradas).toHaveLength(12)
  expect(games.map((g) => g.title)).toEqual([...cidadeEmMovimento])
  for (const [i, g] of games.entries()) {
    const game = roteiro.games[i]!
    expect(game.title).toBe(g.title)
    expect(Object.hasOwn(icons, game.icon)).toBe(true)
    expect(g.record?.pedagogicalClassifications?.[0]?.difficulty.from).toBe('intermediate')
    expect(g.record?.ageBand).toBe('visionario')
    expect(g.curricularReferences.map((ref) => ref.code)).toEqual(game.bncc.split(' · '))
    expect(map.paradas[i].bncc).toEqual(game.bncc.split(' · '))
    expect(map.paradas[i].evidencias).toEqual(roteiro.evidence[i])
    expect(g.criteria.map((c) => c.statement)).toEqual(roteiro.evidence[i]!)
    for (const v of g.variants) {
      expect(v.steps).toHaveLength(3)
      expect(v.steps.map((step) => step.title)).toEqual(map.paradas[i].rodadas)
      expect(v.steps.map((step) => step.title)).toEqual(game.rounds.map((r) => r[0]!))
    }
  }
  expect([...new Set(roteiro.games.flatMap((g) => g.bncc.split(' · ')))].sort()).toEqual([
    'EM13CO02',
    'EM13CO03',
    'EM13CO06',
    'EM13CO07',
    'EM13CO10',
    'EM13CO12',
    'EM13CO15',
    'EM13CO17',
    'EM13CO20',
    'EM13CO23',
    'EM13CO25',
  ])
})
const js = readFileSync(
  resolve(import.meta.dirname, '../public/computacao-visionario/intermediario/jogos.js'),
  'utf8',
)
const rodadas = readFileSync(
  resolve(import.meta.dirname, '../public/computacao-comum/rodadas.js'),
  'utf8',
)
const encode = runInNewContext(rodadas + trechoDaResposta(js) + ';answer', {
  answers: roteiro.answers,
  sequences: roteiro.sequences,
  games: roteiro.games,
}) as (i: number, j: number, state: object) => string | string[]
function verify(i: number, j: number, state: object) {
  const g = games[i]!,
    v = g.variants[0]!
  const home = toLearnerActivityContent(g, v.id)!
  const ws = v.steps[j]!.workspace
  if (ws.kind !== 'interactive') throw Error()
  return evaluateActivityInteraction(
    ws.interaction,
    resposta(home.steps[j]!, encode(i, j, { picks: [], marked: [], ...state })),
  ).result
}

test('o avaliador aceita as 36 soluções sem receber anotações pessoais', () => {
  const rounds = [
    { marked: [2, 0] },
    { list: [2, 0, 1] },
    { picks: [1, 0] },
    { picks: [1] },
    { picks: [0, 0] },
    { picks: [4, 1] },
    { list: [1, 2, 0] },
    { picks: [1] },
    { picks: [2] },
    { marked: [3, 1, 0], picks: [1] },
    { picks: [2] },
    { picks: [1, 1] },
    { picks: [0, 2] },
    { marked: [2] },
    { picks: [2, 1] },
    { picks: [1] },
    { picks: [2, 0] },
    { picks: [1] },
    { picks: [1, 1] },
    { picks: [0, 1] },
    { picks: [0, 1] },
    { picks: [1, 0] },
    { picks: [0, 1] },
    { picks: [1, 0] },
    { marked: [3, 0, 1, 2], picks: [1] },
    { picks: [1, 2] },
    { picks: [0, 1] },
    { picks: [1, 0] },
    { picks: [1, 1] },
    { picks: [0, 1] },
    { itens: [0, 1, 0, 0, 1] },
    { picks: [1, 2] },
    { picks: [1, 2] },
    { itens: [0, 1, 2, 2] },
    { picks: [1, 2] },
    { itens: [0, 1, 0, 1, 1] },
  ]
  expect(rounds).toHaveLength(games.length * 3)
  for (const [m, state] of rounds.entries()) {
    const i = Math.floor(m / 3),
      j = m % 3
    expect(verify(i, j, state)).toBe('passed')
    const play = { picks: [], marked: [], ...state }
    expect(
      encode(i, j, { ...play, notes: 'Previsão pessoal', headline: 'Meu gráfico', format: 1 }),
    ).toEqual(encode(i, j, play))
  }
})
test('aceita retirar qualquer cópia das 17 h e rejeita outra leitura ou conclusão inválida', () => {
  expect(verify(4, 1, { marked: [3] })).toBe('passed')
  expect(verify(4, 1, { marked: [1] })).toBe('not_yet')
  expect(verify(4, 2, { picks: [2, 0] })).toBe('not_yet')
  const csv = readFileSync(
    resolve(import.meta.dirname, '../public/computacao-visionario/intermediario/Fremont.csv'),
    'utf8',
  )
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((row) => row.split(';'))
  expect(csv.map((r) => r[2])).toEqual(['15:00', '16:00', '17:00', '18:00'])
  expect(csv.map((r) => Number(r[5]))).toEqual([152, 278, 563, 381])
  for (const row of csv) expect(Number(row[3]) + Number(row[4])).toBe(Number(row[5]))
})
test('as seis rodadas novas rejeitam o engano mais comum de cada uma', () => {
  expect(verify(10, 0, { itens: [0, 0, 0, 1, 1] })).toBe('not_yet')
  expect(verify(10, 1, { picks: [0, 0] })).toBe('not_yet')
  expect(verify(10, 1, { picks: [1, 1] })).toBe('not_yet')
  expect(verify(10, 2, { picks: [0, 2] })).toBe('not_yet')
  expect(verify(11, 0, { itens: [0, 1, 1, 2] })).toBe('not_yet')
  expect(verify(11, 1, { picks: [0, 2] })).toBe('not_yet')
  expect(verify(11, 2, { itens: [0, 0, 0, 1, 1] })).toBe('not_yet')
})
test('rejeita baixa antes da verificação, custo incompleto e acesso aberto', () => {
  expect(verify(0, 1, { list: [2, 1, 0] })).toBe('not_yet')
  expect(verify(1, 1, { picks: [1, 1] })).toBe('not_yet')
  expect(verify(6, 0, { picks: [0, 1] })).toBe('not_yet')
})
test('o painel associa as evidências das onze habilidades ao intermediário', () => {
  const panel = readFileSync(
    resolve(import.meta.dirname, '../public/computacao-explorador/bncc.html'),
    'utf8',
  )
  const lessons = runInNewContext(
    panel.slice(panel.indexOf('const rows ='), panel.indexOf('const ages =')) + ';lessons',
  ) as Record<string, unknown[][]>
  for (const [i, g] of games.entries())
    for (const ref of g.curricularReferences) {
      const lesson = lessons[ref.code]?.find((l) => l[0] === 'Intermediário' && l[1] === g.title)
      expect(lesson?.[2]).toEqual(g.variants[0]!.steps.map((step) => step.title))
      expect(lesson?.[4]).toBe('Manifesto')
      expect(lesson?.[5]).toEqual(roteiro.evidence[i]!)
    }
})

test('em "Estudo com teclado", o Zappy diz o que falta: voltar a Ajuda ou ativar', () => {
  const inicio = js.indexOf('function falta()')
  const trecho = js.slice(inicio, js.indexOf('\n}\n', inicio) + 2)
  const falta = (cycled: boolean, tried: number) =>
    runInNewContext(trecho + ';falta()', {
      id: 5,
      novas: { tem: () => false },
      mode: () => 15,
      marks: {},
      sequences: {},
      fala: { grupo: () => 'nada' },
      root: { querySelector: () => null },
      s: { cycled, tried },
    })
  expect(falta(false, 0)).toBe('Falta avançar o foco até voltar a Ajuda.')
  expect(falta(false, 3)).toBe('Falta avançar o foco até voltar a Ajuda.')
  expect(falta(true, 1)).toBe('Falta tocar em Ativar uma vez.')
  expect(falta(true, 3)).toBe('nada')
})
