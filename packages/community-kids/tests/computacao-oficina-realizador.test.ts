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
import avancado from '../public/computacao-realizador/avancado/roteiro.json'
import basico from '../public/computacao-realizador/basico/roteiro.json'
import intermediario from '../public/computacao-realizador/intermediario/roteiro.json'
import { ordemDosJogos } from '../src/components/kids/computacao/catalogo'
import { resposta } from '../src/components/kids/computacao/tentativas'
import { abrirTela } from './support/computacao-tela'

interface Campo {
  nome: string
  certo?: number
  enganos?: Record<string, string>
  exige?: { tem: string[]; falta: string }[]
  trocado?: string
}
interface Tela {
  pergunta: string
  dica: string
  fim: string
  tabela?: { cabeca: string[]; linhas: string[][] }
  ordem?: { fichas: string[]; certa: number[]; enganos: string[] }
  itens?: string[]
  destinos?: string[]
  certa?: number[]
  enganos?: string[]
  campos?: Campo[]
  grupos?: { nome: string; opcoes: string[]; certa: number; enganos: (string | null)[] }[]
  passos?: number
  prova?: { cabeca: string[]; casos: Record<string, string[][]> }
}
/** As três etapas de forma fixa. As atividades com as três `telas` não têm estes campos. */
interface Antigas {
  sequence: number[]
  target: number
  correct: number
  min: number
  choices: string[]
  replies: string[]
  clue: string
  hint: string
  formula: string
}
interface Jogo extends Antigas {
  slug: string
  title: string
  bncc: string[]
  fases?: string[]
  telas?: (Tela | null)[]
  exemplos: string[]
}
type Nivel = { games: Jogo[]; mapa?: number[] }
const levels = { basico, intermediario, avancado } as unknown as Record<
  'basico' | 'intermediario' | 'avancado',
  Nivel
>
const quantas = { basico: 12, intermediario: 9, avancado: 6 }
const doJogo = (arquivo: string) =>
  readFileSync(resolve(import.meta.dirname, '../public', arquivo), 'utf8')
interface Feito {
  list: number[]
  picks: number[]
  itens: number[]
  campos: string[]
}
/** O mesmo `novas` que a tela usa, com o roteiro do nível. */
const conta = (games: Jogo[]) =>
  runInNewContext(doJogo('computacao-comum/rodadas.js') + ';novas', { games }) as {
    responder: (i: number, j: number, s: Feito) => string
  }
/** Uma frase com tudo o que o campo pede: a primeira palavra aceita de cada informação. */
const frase = (c: Campo) => c.exige!.map(({ tem }) => tem[0]!.replace('*', '')).join(' ')
const certo = (tela: Tela): Feito => ({
  list: tela.ordem?.certa ?? [],
  itens: tela.certa ?? [],
  campos: (tela.campos ?? []).map((c) => (c.exige ? frase(c) : String(c.certo).replace('.', ','))),
  picks: [0, 1, 2].map((k) => tela.grupos?.[k]?.certa ?? -1),
})
/** Cada parte da etapa errada uma vez, com o resto certo. */
function errados(tela: Tela): Feito[] {
  const bom = certo(tela)
  const troca = (xs: number[], k: number, v: number) => xs.map((x, i) => (i === k ? v : x))
  return [
    ...(tela.ordem ? [{ ...bom, list: [...bom.list].reverse() }] : []),
    ...bom.itens.map((v, k) => ({
      ...bom,
      itens: troca(bom.itens, k, (v + 1) % tela.destinos!.length),
    })),
    ...(tela.campos ?? []).map((c, k) => ({
      ...bom,
      campos: bom.campos.map((v, i) => (i !== k ? v : c.exige ? 'não sei' : String(c.certo! + 1))),
    })),
    ...(tela.grupos ?? []).flatMap((g, k) =>
      g.opcoes.flatMap((_, n) =>
        n === g.certa ? [] : [{ ...bom, picks: troca(bom.picks, k, n) }],
      ),
    ),
  ]
}
test('os três níveis trabalham as 26 habilidades de referência do Ensino Médio', () => {
  expect(
    [...new Set(Object.values(levels).flatMap((l) => l.games.flatMap((g) => g.bncc)))].sort(),
  ).toEqual(Array.from({ length: 26 }, (_, i) => 'EM13CO' + String(i + 1).padStart(2, '0')))
})
for (const nivel of ['basico', 'intermediario', 'avancado'] as const) {
  const lib = levels[nivel]
  const { responder } = conta(lib.games)
  test('o mapa identifica o nível e todas as etapas recebem correção do Core em ' + nivel, () => {
    const manifest = parseActivityManifestJson(
      readFileSync(
        resolve(
          import.meta.dirname,
          '../../../docs/aulas-interativas/realizador/bibliotecas/computacao',
          nivel + '.json',
        ),
        'utf8',
      ),
    )
    if (manifest.kind !== 'library') throw Error()
    const items = manifest.activities.map((a, i) => {
      const game = lib.games[i]!
      const draft = materializeActivityManifestContent(a.content, () => crypto.randomUUID())
      const { issues, content } = diagnoseActivityDraft(draft, manifest.library)
      if (!content || issues.length) throw Error(JSON.stringify(issues))
      const v = content.variants[0]!,
        home = toLearnerActivityContent(content, v.id)!
      expect(content.curricularReferences.map((x) => x.code)).toEqual(game.bncc)
      const telas = game.telas ?? [null, null, null]
      const antigas = telas.some((tela) => !tela)
      const answers = antigas
        ? [game.sequence.map((n) => 's' + n), String(game.target), 'c' + game.correct]
        : []
      const wrong = antigas
        ? [['s0', 's1', 's2'], String(game.min), 'c' + ((game.correct + 1) % 3)]
        : []
      if (!telas[2]) {
        // Na etapa Decidir, cada escolha errada tem o seu recado, e a pista não é a da etapa 1.
        expect(game.replies).toHaveLength(game.choices.length)
        expect(game.replies[game.correct]).toBe('')
        const replies = game.replies.filter(Boolean)
        expect(new Set([...replies, game.clue, game.hint, game.formula]).size).toBe(
          replies.length + 3,
        )
        const decidir = v.steps[2]!.workspace
        if (decidir.kind !== 'interactive' || decidir.interaction.kind !== 'choice') throw Error()
        expect(decidir.interaction.hints).toEqual([game.clue])
        const { feedbackByChoiceId } = decidir.interaction.solution
        expect(game.choices.map((_, n) => feedbackByChoiceId['c' + n] ?? '')).toEqual(game.replies)
      }
      for (const [j, step] of v.steps.entries()) {
        const { workspace } = step
        if (workspace.kind !== 'interactive') throw Error()
        const corrige = (answer: string | string[]) =>
          evaluateActivityInteraction(workspace.interaction, resposta(home.steps[j]!, answer))
            .result
        const tela = telas[j]
        if (game.fases) expect(step.title).toBe(game.fases[j]!)
        expect(corrige(tela ? responder(i, j, certo(tela)) : answers[j]!)).toBe('passed')
        const erros = tela ? errados(tela).map((s) => responder(i, j, s)) : [wrong[j]!]
        expect(erros.length).toBeGreaterThan(0)
        for (const erro of erros) expect(corrige(erro)).not.toBe('passed')
      }
      return {
        title: content.title,
        activityId: crypto.randomUUID(),
        revisionId: crypto.randomUUID(),
        variants: content.variants.map((v) => ({ id: v.id, title: v.title })),
        number: i + 1,
        levels: null,
        ageBand: 'realizador' as const,
        learningArea: 'computacao',
        publishedAt: new Date().toISOString(),
      }
    })
    expect(items).toHaveLength(quantas[nivel])
    expect(ordemDosJogos([...items].reverse())).toEqual(items)
  })
  test('cada escolha errada das etapas do roteiro tem o seu recado em ' + nivel, () => {
    for (const game of lib.games)
      for (const [j, tela] of (game.telas ?? []).entries()) {
        if (!tela) continue
        const onde = game.slug + ' ' + (j + 1)
        // Um exemplo sem começo combinado vira parte da pergunta.
        expect(game.exemplos[j], onde).toStartWith('Exemplo: ')
        expect(new Set([tela.dica, tela.fim, game.exemplos[j]]).size, onde).toBe(3)
        for (const g of tela.grupos ?? []) {
          expect(g.enganos, onde).toHaveLength(g.opcoes.length)
          expect(g.enganos[g.certa], onde).toBeNull()
          const recados = g.enganos.filter(Boolean)
          expect(new Set(recados).size, onde).toBe(g.opcoes.length - 1)
        }
        if (tela.itens) expect(tela.enganos, onde).toHaveLength(tela.itens.length)
        if (tela.ordem) expect(tela.ordem.enganos, onde).toHaveLength(tela.ordem.certa.length)
        for (const c of tela.campos ?? [])
          expect(Object.keys(c.enganos ?? {}), onde).not.toContain(String(c.certo))
        for (const { cabeca, linhas } of tela.tabela ? [tela.tabela] : [])
          for (const linha of linhas) expect(linha, onde).toHaveLength(cabeca.length)
        if (!tela.prova) continue
        // O teste mostra um resultado para qualquer combinação de escolhas, uma linha por passo.
        const combinacoes = (tela.grupos ?? []).reduce<string[]>(
          (feitas, g) =>
            feitas.flatMap((x) => g.opcoes.map((_, n) => (x ? x + '-' : '') + String(n))),
          [''],
        )
        expect(Object.keys(tela.prova.casos).sort(), onde).toEqual(combinacoes.sort())
        for (const linhas of Object.values(tela.prova.casos)) {
          expect(linhas, onde).toHaveLength(tela.passos!)
          for (const linha of linhas) expect(linha).toHaveLength(tela.prova.cabeca.length)
        }
      }
  })
}
test('planejar, simular e decidir ficam em no máximo metade das atividades de cada nível', () => {
  for (const { games } of Object.values(levels))
    expect(games.filter((g) => !g.telas).length).toBeLessThanOrEqual(games.length / 2)
})
test('o mapa do Básico começa pelas atividades de entrada, sem mudar as chaves', () => {
  expect(levels.basico.mapa).toEqual([6, 7, 8, 9, 10, 11, 0, 1, 2, 3, 4, 5])
  expect(levels.basico.games.slice(0, 6).map((g) => g.title)).toEqual([
    'Reservas sem duplicar',
    'A lista de presença',
    'O formulário mínimo',
    'O aviso corrigido',
    'Um painel para todos',
    'O grupo do turno',
  ])
})
test('os campos aceitam o jeito de escrever de cada pessoa e recusam o valor trocado', () => {
  const { responder } = conta(levels.basico.games)
  const vazio = { list: [], picks: [-1, -1, -1], itens: [] }
  const escreve = (jogo: string, j: number, campos: string[]) =>
    responder(
      levels.basico.games.findIndex((g) => g.title === jogo),
      j,
      { ...vazio, campos },
    )
  expect(escreve('O caixa do dia', 0, ['R$ 8', ' 13 ', '25,00'])).toBe('certa')
  expect(escreve('O caixa do dia', 0, ['8', '5', '12'])).toBe('outra')
  expect(escreve('Um painel para todos', 1, ['TERÇA-FEIRA: 12', 'quarta (8)'])).toBe('certa')
  expect(escreve('Um painel para todos', 1, ['Verde', 'Laranja'])).toBe('outra')
  const descreve = (texto: string) => escreve('Um painel para todos', 2, [texto])
  expect(descreve('Caiu de 12 na terça para 8 na quarta.')).toBe('certa')
  expect(descreve('Terça teve 8 e quarta teve 12, menos')).toBe('outra')
})

test('o carrinho da oficina aparece batido, encostado ou parado conforme a conta', () => {
  const { correr } = abrirTela('realizador', 'avancado', {})
  const track = (y: number) => correr(`track(${y})`) as string
  const trackText = (y: number) => correr(`trackText(${y})`) as string
  // A frente do carrinho é a direita do desenho dele.
  const frente = (y: number) => 138 + Number(/translate\((-?\d+) 86\)/.exec(track(y))![1])
  const parede = correr('PAREDE') as number,
    metro = correr('METRO') as number
  expect(frente(-2)).toBeGreaterThan(parede)
  expect(frente(0)).toBe(parede)
  expect(frente(2)).toBe(parede - 2 * metro)
  // A maior distância do controle, 12 m, ainda cabe no desenho.
  expect(frente(12) - 138).toBeGreaterThanOrEqual(0)
  // Só a batida ganha a marca.
  expect([-1, 0, 1, 2].map((y) => track(y).includes('#ffc537'))).toEqual([
    true,
    false,
    false,
    false,
  ])
  expect([-2, -1, 0, 1, 2].map(trackText)).toEqual([
    'Bateu: faltaram 2 m para parar.',
    'Bateu: faltou 1 m para parar.',
    'Parou encostado. O combinado é deixar 2 m.',
    'Parou a 1 m da parede. O combinado é deixar 2 m.',
    'Parou a 2 m da parede. Os 2 m livres ficaram guardados.',
  ])
})
