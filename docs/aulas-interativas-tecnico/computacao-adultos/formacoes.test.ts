import { expect, test } from 'bun:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  evaluateLearning,
  isInteractiveBlock,
  isLearningManifest,
  publicInteractiveBlock,
  sectionCompletionIssues,
} from '../../../packages/core/src/learning'
import {
  courseServesSession,
  distributionChoiceRefusal,
} from '../../../packages/members/src/domain/course/course-distribution'
import catalogo from '../../aulas-interativas/computacao/_producao/catalogo-nativo.json'

const raiz = resolve(import.meta.dir, '../../..')
const ler = (path: string) => JSON.parse(readFileSync(resolve(raiz, path), 'utf8'))
test('formações de Computação • percurso adulto e práticas de mediação distintas', () => {
  const casos = new Set<string>()
  expect(catalogo.courses.map((c) => [c.audience, c.learner, c.distribution])).toEqual([
    ['kids', 'parents', 'familia'],
    ['adult', 'child', 'escola'],
  ])
  for (const curso of catalogo.courses) {
    const lengths: number[][] = []
    const indice = ler(curso.folder + '/curso.json')
    const refs = ler(curso.folder + '/referencias-bncc.json')
    expect(indice.courseSlug).toBe(curso.slug)
    expect(indice.learner).toBe(curso.learner)
    expect(indice.lessonFiles.map((f: string) => curso.folder + '/' + f)).toEqual(curso.lessons)
    expect(curso.lessons).toHaveLength(22)
    // Vídeos próprios: dois por aula. As duas formações reaproveitam, na primeira parte das aulas 1 a 15, os
    // dois vídeos da Computação do Realizador (reusedFrom), sem gravar outra versão deles.
    const proprios = curso.videoParts.filter((v) => !('reusedFrom' in v))
    const reaproveitados = curso.videoParts.filter((v) => 'reusedFrom' in v)
    expect(new Set(proprios.map((v) => v.partKey)).size).toBe(42)
    expect(reaproveitados.map((v) => v.partKey)).toEqual(
      Array.from({ length: 15 }, (_, i) =>
        [1, 2].map((p) => `computacao-realizador-a${String(i + 1).padStart(2, '0')}-p0${p}`),
      ).flat(),
    )
    for (const [i, path] of curso.lessons.slice(0, 21).entries()) {
      const doc: unknown = ler(path)
      assert(isLearningManifest(doc), path)
      const sections = doc.sections.map((s) => ({
        ...s,
        id: s.key,
        blockIds: s.blockKeys,
        workspaceBlockId: s.workspaceKey,
      }))
      const blocks = doc.blocks.map((b) => ({
        id: b.key,
        content: 'content' in b ? b.content : { kind: 'video' },
      }))
      expect(doc.blocks.some((b) => 'plannedVideo' in b)).toBe(false)
      expect(doc.sections.every((s) => s.blockKeys.length >= 2)).toBe(true)
      expect(sectionCompletionIssues(sections, blocks)).toEqual([])
      expect(doc.courseSlug).toBe(curso.slug)
      expect(doc.lessonSlug).toBe(curso.slug + '-aula-' + (i + 1))
      expect(refs[doc.lessonSlug].length).toBeGreaterThan(0)
      expect(doc.sections.map((s) => s.completion?.blockIds)).toEqual([['faca-voce'], ['mediacao']])
      const exercicios = doc.blocks.flatMap((b) =>
        'content' in b && isInteractiveBlock(b.content) ? [b.content] : [],
      )
      expect(exercicios).toHaveLength(2)
      // A leitura das aulas da Oficina do Bairro é escrita para ler (producao-flat2d/leituras.json do
      // Realizador), sem a voz do vídeo: apresentação, pausas, perguntas, ganchos e falas de personagem.
      const leitura = doc.blocks.find((b) => b.key === 'leitura-1')
      const texto = leitura && 'content' in leitura ? JSON.stringify(leitura.content) : ''
      if (i < 15)
        expect(texto).not.toMatch(
          /Responda|Pense e|Diga o|Guarde essa ideia|Agora é a sua vez|Vamos começar|Eu acompanho|Zappy|\?/,
        )
      // A segunda parte da formação de responsáveis fala com quem acompanha crianças de 5 a 10 anos e
      // com quem convive com adolescentes de 11 a 17, e nenhum texto chama quem faz o curso de "pais".
      if (curso.profile === 'realizador-responsaveis') {
        const familia = doc.blocks.find((b) => b.key === 'leitura-2')
        const em = familia && 'content' in familia ? JSON.stringify(familia.content) : ''
        if (i < 15) expect(em).toMatch(/Com crianças de 5 a 10 anos.+Com quem tem de 11 a 17 anos/)
        expect(JSON.stringify(doc)).not.toMatch(/\bpais\b/i)
      }
      // A segunda parte da formação de educadores fala com quem ensina turmas de 5 a 10 anos e turmas de 11 a
      // 17, e cada parágrafo cita a habilidade da BNCC Computação da turma.
      if (curso.profile === 'realizador-educadores') {
        const sala = doc.blocks.find((b) => b.key === 'leitura-2')
        const texto = sala && 'content' in sala ? JSON.stringify(sala.content) : ''
        if (i < 15) {
          expect(texto).toMatch(/Com turmas de 5 a 10 anos.+Com turmas de 11 a 17 anos/)
          expect(texto.match(/\b(?:EI|EF|EM)\d{2}CO\d{2,3}\b/g)).toHaveLength(2)
        } else expect(texto).toContain('"markdown":"Com turmas de')
      }
      if (i < 15) {
        const original = ler(
          'docs/aulas-interativas/realizador/computacao/nativo/aula-' + (i + 1) + '.manifesto.json',
        )
        expect(exercicios[0]).toEqual(original.blocks.at(-1).content)
      }
      for (const [j, block] of exercicios.entries()) {
        expect(block.required).toBe(true)
        if (j === 0 && i < 15) continue
        assert(block.activity.type === 'html' && block.checkpoint)
        expect(block.hints).toHaveLength(1)
        expect(block.activity.html).toContain('window.learning.participated()')
        expect(JSON.stringify(publicInteractiveBlock(block))).not.toContain('correctChoiceId')
        if (j === 1) {
          casos.add(block.checkpoint.prompt)
          const q = block.checkpoint
          lengths.push(
            q.choices
              .slice()
              .sort(
                (a, b) => Number(b.id === q.correctChoiceId) - Number(a.id === q.correctChoiceId),
              )
              .map((c) => c.label.length),
          )
        }
        const certo = block.checkpoint.correctChoiceId
        expect(evaluateLearning(block, { checkpoint: certo }).passed).toBe(false)
        for (const { id } of block.checkpoint.choices)
          expect(evaluateLearning(block, { participated: true, checkpoint: id }).passed).toBe(
            id === certo,
          )
      }
    }
    for (const extreme of [Math.min, Math.max]) {
      expect(lengths.filter((row) => row[0] === extreme(...row)).length).toBeLessThan(14)
    }
  }
  expect(casos.size).toBe(42)
})

test('a formação só atende a conta adulta no aplicativo correspondente', () => {
  for (const course of catalogo.courses) {
    const teacher = course.profile === 'realizador-educadores'
    const expected = teacher
      ? ({ audience: 'adult', learner: 'child', destination: 'escola' } as const)
      : ({ audience: 'kids', learner: 'parents', destination: 'familia' } as const)
    expect(course.audience).toEqual(expected.audience)
    expect(course.learner).toEqual(expected.learner)
    expect(course.distribution).toEqual(expected.destination)
    expect(distributionChoiceRefusal(expected, expected.destination)).toBeNull()
    const target = { origin: 'app_specific' as const, ...expected }
    for (const app of ['escola', 'familia', 'kids'] as const) {
      expect(
        courseServesSession(target, { app, subjectKind: 'learner_profile', schoolStaff: false }),
      ).toBe(false)
      expect(
        courseServesSession(target, { app, subjectKind: 'adult_account', schoolStaff: true }),
      ).toBe(teacher ? app === 'escola' : app !== 'escola')
    }
    expect(
      courseServesSession(target, {
        app: 'escola',
        subjectKind: 'adult_account',
        schoolStaff: false,
      }),
    ).toBe(false)
  }
})

test('as fontes das formações e os sete roteiros de Computação apontam para documentos locais existentes', () => {
  const base = resolve(raiz, 'docs/aulas-interativas')
  const fontes = catalogo.courses.map((c) => resolve(raiz, c.folder, '../fontes.md'))
  const roteiros = [
    'faisca',
    'explorador',
    'construtor',
    'inventor',
    'arquiteto',
    'visionario',
    'realizador',
  ].map((faixa) => resolve(base, faixa, 'computacao/roteiros/BNCC.md'))
  for (const arquivo of [...fontes, ...roteiros]) {
    const texto = readFileSync(arquivo, 'utf8')
    expect(texto).toContain('bncc-computacao-anexo-parecer-cne-ceb-2-2022.txt)')
    for (const [, url] of texto.matchAll(/\]\(([^)\s]+)\)/g)) {
      if (!url || /^(?:https?:|#)/.test(url)) continue
      const destino = resolve(arquivo, '..', decodeURIComponent(url.split('#')[0] ?? ''))
      assert(existsSync(destino), arquivo + ' → ' + url)
    }
  }
})
