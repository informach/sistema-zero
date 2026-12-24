import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { ActivityPublicationContentSchema } from '@sistemazero/core/activity-library'
import {
  materializeActivityManifestContent,
  parseActivityManifestJson,
} from '@sistemazero/core/activity-manifests'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { ComputingAssessmentReview } from '../src/components/activity-library/computing-assessment-review'
import {
  corrigir,
  lerSimulado,
  valeTreinar,
} from '../src/components/activity-library/explorador-simulado/modelo'
import {
  textoDaSuaResposta,
  textosDaAbertura,
} from '../src/components/activity-library/explorador-simulado/telas'
import { tentativaDoSimulado } from './support/simulado-falso'

test('a correção de Computação só aparece após a entrega e diferencia acerto de branco', () => {
  const file = resolve(
    import.meta.dir,
    '../../../docs/aulas-interativas/explorador/computacao/avaliacoes/computacao-explorador-simulado-final.json',
  )
  const manifest = parseActivityManifestJson(readFileSync(file, 'utf8'))
  if (manifest.kind !== 'library') throw Error('Simulado sem biblioteca')
  const content = materializeActivityManifestContent(manifest.activities[0]!.content, () =>
    randomUUID(),
  )
  const workspace = content.variants[0]?.steps[0]?.workspace
  if (workspace?.kind !== 'interactive' || workspace.interaction.kind !== 'choice')
    throw Error('Primeira questão sem alternativas')
  const publicacao = ActivityPublicationContentSchema.parse(content)
  const inProgress = tentativaDoSimulado(publicacao).view()
  const second = publicacao.variants[0]?.steps[1]?.workspace
  if (second?.kind !== 'interactive' || second.interaction.kind !== 'choice')
    throw Error('Segunda questão sem alternativas')
  const { answerId } = second.interaction.solution
  const wrong = second.interaction.config.choices.find(
    ({ id }) => id !== answerId && id !== 'blank',
  )
  expect(wrong).toBeDefined()
  const done = tentativaDoSimulado(publicacao, {
    respostas: [workspace.interaction.solution.answerId, wrong!.id],
  }).view()
  expect(inProgress.content.assessmentSubject).toBe('computacao')
  // No Explorador ele abre na mesma tela do simulado de Matemática; nas outras faixas, não.
  expect(lerSimulado({ ...inProgress.content, ageBand: 'construtor' })).toBeNull()
  // A publicação sem classificação não manda a faixa: valem os códigos do 2º e do 3º ano.
  const deOutroAno = inProgress.content.criteria.map((c) => ({
    ...c,
    statement: c.statement.replace(/EF0\dCO/, 'EF05CO'),
  }))
  expect(inProgress.content.ageBand).toBeUndefined()
  expect(lerSimulado({ ...inProgress.content, criteria: deOutroAno })).toBeNull()
  const simulado = lerSimulado(inProgress.content)
  if (!simulado) throw Error('O simulado de Computação não abriu na tela do Explorador')
  expect(simulado.materia).toBe('computacao')
  expect(simulado.questoes).toHaveLength(15)
  expect(simulado.trechos).toEqual([{ inicio: 0, fim: 14 }])
  expect(simulado.questoes.every((q) => q.emFrases && q.alternativas.length === 4)).toBe(true)
  // O código da BNCC é do adulto: a criança vê só o tema.
  expect(new Set(simulado.questoes.map((q) => q.tema))).toEqual(
    new Set(['Pensamento Computacional', 'Mundo Digital', 'Cultura Digital']),
  )
  const abertura = textosDaAbertura(simulado, false)
  expect(abertura.cartoes[0]).toEqual(['15 questões', 'Você vai no seu tempo.'])
  expect(abertura.relogio).toBe('Não tem relógio na tela. Leva uns 45 minutos.')
  expect(abertura.convite).not.toContain('olimpíada')
  expect(corrigir(simulado, inProgress)).toBeNull()
  const correcao = corrigir(simulado, done)
  if (!correcao) throw Error('O simulado entregue ficou sem correção')
  expect(correcao.map((c) => c.acertou)).toEqual([
    true,
    ...Array(simulado.questoes.length - 1).fill(false),
  ])
  expect(correcao[1]?.escolha).toBe(wrong!.id)
  expect(correcao[2]?.escolha).toBeNull()
  expect(correcao.every((c) => c.certa && c.comoPensar && c.aula === null)).toBe(true)
  expect(valeTreinar(simulado, correcao, 3)).toContain('2. Pensamento Computacional')
  expect(textoDaSuaResposta(simulado.questoes[1]!, correcao[1]!)).toMatch(
    /^[A-D]\. Essa não é a certa\.$/,
  )
  const html = (view: typeof done) =>
    renderToStaticMarkup(createElement(ComputingAssessmentReview, { view }))
  expect(html(inProgress)).toBe('')
  expect(html(done)).toContain('Resultado do simulado')
  expect(html(done).replaceAll('<!-- -->', '')).toContain('Acertou 1 de 15 questões.')
  expect(html(done)).toContain('Em branco')
  expect(html(done)).toContain('Para rever')
  expect(html(done)).toContain(workspace.interaction.solution.explanation)
  expect(html({ ...done, attempt: { ...done.attempt, state: 'in_progress' } })).toBe('')
})
