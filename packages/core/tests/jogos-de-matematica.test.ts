import { expect, test } from 'bun:test'
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { FAISCA_TRAILS } from '../src/activity-games'
import {
  FAIXAS_COM_TREINO,
  familyWithoutTraining,
  JOGOS_DE_MATEMATICA,
  NIVEIS_DE_MATEMATICA,
  TREINO_NA_FAMILIA,
  type TreinoDaQuestao,
  trainingGameOf,
  trechoDoTreino,
} from '../src/activity-games/jogos-de-matematica'
import { canguruBaseOf, canguruQuestionPoints, obmepItemOf } from '../src/activity-learning'
import {
  ActivityPublicationContentSchema,
  toActivityAssessmentReview,
  toLearnerActivityContent,
} from '../src/activity-library'
import { interactiveFixture } from './support/activity-interactive-fixture'
import { first } from './support/activity-library-fixture'
import {
  questionChoice,
  questionJustification,
  questionNumeric,
} from './support/activity-question-fixtures'

const docs = resolve(import.meta.dir, '../../../docs/aulas-interativas')

type Mapa = {
  jogos: { numero: number; titulo: string; rodadas: { chave: string; etapa: number }[][] }[]
}
const json = (caminho: string) => JSON.parse(readFileSync(caminho, 'utf8'))
const mapaDe = (faixa: string, nivel: string): Mapa =>
  faixa === 'explorador'
    ? mapaDaTrilha(faixa, nivel)
    : {
        // No Construtor, os jogos do quadro (o arquivo) e, depois deles, os da trilha.
        jogos: [
          ...(
            json(
              resolve(docs, faixa, 'bibliotecas/matematica-olimpica', `mapa-${nivel}.json`),
            ) as Mapa
          ).jogos,
          ...(faixa === 'construtor' ? mapaDaTrilha(faixa, nivel).jogos : []),
        ],
      }
/** Na trilha, cada jogo é uma atividade de três rodadas. */
const mapaDaTrilha = (faixa: 'explorador' | 'construtor', nivel: string): Mapa => {
  const trilha = FAISCA_TRAILS.find((t) => t.perfil === faixa && t.level === nivel)
  return {
    jogos: [...(trilha?.stops ?? [])]
      .sort((a, b) => a.number - b.number)
      .map(({ number, title }) => ({
        numero: number,
        titulo: title,
        rodadas: [1, 2, 3].map((r) => [{ chave: CHAVE(faixa, nivel, number), etapa: r }]),
      })),
  }
}
const NIVEL_NA_CHAVE: Record<string, string> = { basico: 'basic', intermediario: 'intermediate' }
const CHAVE = (faixa: string, nivel: string, numero: number) =>
  `mo.${faixa}.jogo.${NIVEL_NA_CHAVE[nivel] ?? 'advanced'}.${String(numero).padStart(2, '0')}`

test('os títulos dos jogos são os dos mapas, na ordem', () => {
  for (const faixa of FAIXAS_COM_TREINO)
    for (const nivel of NIVEIS_DE_MATEMATICA) {
      const mapa = mapaDe(faixa, nivel)
      expect(mapa.jogos.map((j) => j.numero)).toEqual(mapa.jogos.map((_, i) => i + 1))
      expect([...JOGOS_DE_MATEMATICA[faixa][nivel]]).toEqual(mapa.jogos.map((j) => j.titulo))
    }
})

/** Todas as questões do gabarito editorial (`*.privado.json`) que escrevem um destino. */
function* questoesComTreino(valor: unknown): Generator<{ tema?: string; treino: TreinoDaQuestao }> {
  if (!valor || typeof valor !== 'object') return
  if ('treino' in valor) yield valor as { tema?: string; treino: TreinoDaQuestao }
  for (const filho of Object.values(valor)) yield* questoesComTreino(filho)
}

for (const faixa of FAIXAS_COM_TREINO)
  test(`${faixa}: cada destino dos simulados existe no mapa do nível, com o caso que treina a conta`, () => {
    const pasta = resolve(docs, faixa, 'matematica-olimpica/simulados')
    const mapas = Object.fromEntries(NIVEIS_DE_MATEMATICA.map((n) => [n, mapaDe(faixa, n)]))
    const erros: string[] = []
    for (const arquivo of readdirSync(pasta).filter((nome) => nome.endsWith('.privado.json')))
      for (const { tema, treino } of questoesComTreino(json(resolve(pasta, arquivo)))) {
        const [chave, etapa] = treino.caso.split('#')
        const jogo = mapas[treino.nivel]?.jogos.find((j) => j.numero === treino.jogo)
        const achou = jogo?.rodadas
          .flat()
          .some((c) => c.chave === chave && (!etapa || c.etapa === Number(etapa)))
        if (!achou) erros.push(`${arquivo} · ${tema}: ${JSON.stringify(treino)}`)
      }
    // O que foi para a biblioteca: nenhum trecho mal escrito nem jogo que o mapa não tem.
    for (const arquivo of readdirSync(resolve(pasta, 'importacao')).filter((n) => /json$/.test(n)))
      for (const [, familia = ''] of readFileSync(
        resolve(pasta, 'importacao', arquivo),
        'utf8',
      ).matchAll(/"problemFamilyKey": "([^"]*:treino[^"]*)"/g)) {
        const destino = trainingGameOf(familia)
        if (!destino || !JOGOS_DE_MATEMATICA[faixa][destino.level][destino.game - 1])
          erros.push(`${arquivo}: ${familia}`)
      }
    expect(erros).toEqual([])
  })

test('o destino sai da família da questão; prova sem destino, de outra matéria ou mal escrita, não', () => {
  expect(trainingGameOf('simulado-realizador:intermediaria:treino-intermediario-07')).toEqual({
    level: 'intermediario',
    game: 7,
  })
  expect(trainingGameOf('simulado-construtor:canguru-p:treino-basico-12:3pts')).toEqual({
    level: 'basico',
    game: 12,
  })
  const caso = 'mo.realizador.fracoes.basic.4'
  expect(trechoDoTreino({ nivel: 'basico', jogo: 7, caso })).toBe(':treino-basico-07')
  expect(trechoDoTreino()).toBe('')
  for (const familia of [
    'simulado-realizador:intermediaria',
    'simulado-realizador:base:treino-basico-7',
    'simulado-realizador:base:treino-basico-00',
    'simulado-realizador:base:treino-basico-77',
    'simulado-realizador:base:treino-facil-07',
    'simulado-faisca:desafio:treino-basico-07',
    'mo:ciclo:basic:treino-basico-07',
    null,
  ])
    expect(trainingGameOf(familia)).toBeNull()
})

test('com o destino, a família, os pontos do Canguru e o item da 2ª fase continuam os mesmos', () => {
  const canguru = 'simulado-visionario:canguru-s:treino-avancado-17:3pts'
  expect(familyWithoutTraining(canguru)).toBe('simulado-visionario:canguru-s:3pts')
  expect(canguruQuestionPoints(canguru)).toBe(3)
  expect(canguruBaseOf([canguru])).toBe(30)
  const item = (letra: string) =>
    `simulado-realizador:olimpica:obmep-3-fase-2:treino-basico-16:q1:${letra}`
  expect(obmepItemOf(item('a'))).toEqual({ question: 1, item: 'a' })
  expect(obmepItemOf(item('c'))).toEqual({ question: 1, item: 'c' })
  expect(familyWithoutTraining(item('b'))).toBe('simulado-realizador:olimpica:obmep-3-fase-2:q1:b')
  // Duas questões da mesma prova com destinos diferentes são da mesma família.
  const familia = 'simulado-inventor:obmep-1-fase-1'
  for (const destino of [':treino-basico-04', ':treino-avancado-21', ''])
    expect(familyWithoutTraining(familia + destino)).toBe(familia)
  // O mesmo texto vai para o Postgres: sem nada que só o JavaScript entenda.
  expect(TREINO_NA_FAMILIA).toMatch(/^[a-z:()|[\]{}\d-]+$/)
})

function prova(problemFamilyKey: string) {
  const base = interactiveFixture()
  const variant = first(base.variants)
  const interactions = [questionChoice, questionNumeric, questionJustification]
  return ActivityPublicationContentSchema.parse({
    ...base,
    variants: [
      {
        ...variant,
        interactionPolicy: { mode: 'assessment' },
        steps: interactions.map((interaction, i) => ({
          ...first(variant.steps),
          id: `00000000-0000-4000-8000-00000000000${i + 1}`,
          workspace: { kind: 'interactive', interaction: { ...interaction, hints: [] } },
          learning: {
            skillKey: 'realizador-aula-49',
            problemFamilyKey,
            purpose: 'assessment',
            domain: 'common',
            sourceItemId: `questao-${i + 1}`,
          },
        })),
      },
    ],
  })
}

test('o destino chega na correção da prova entregue, em todo tipo de questão, e nunca no conteúdo da prova', () => {
  const content = prova('simulado-realizador:base:treino-intermediario-07')
  const variantId = first(content.variants).id
  const review = toActivityAssessmentReview(content, variantId)
  expect(review.map((item) => item.trainingGame)).toEqual([
    { level: 'intermediario', game: 7 },
    { level: 'intermediario', game: 7 },
    { level: 'intermediario', game: 7 },
  ])
  const aberta = JSON.stringify(toLearnerActivityContent(content, variantId))
  expect(aberta).not.toContain('treino-')
  expect(aberta).not.toContain('trainingGame')
  const antiga = prova('simulado-realizador:base')
  for (const item of toActivityAssessmentReview(antiga, first(antiga.variants).id))
    expect('trainingGame' in item).toBe(false)
})

test('a missão de Educação financeira também não muda a família da questão', () => {
  const familia = 'simulado-construtor:educacao-financeira:avaliacao:peso-4'
  expect(familyWithoutTraining(`${familia}:missao-07`)).toBe(familia)
  expect(familyWithoutTraining('ef:jogo:missao-saber')).toBe('ef:jogo:missao-saber')
})
