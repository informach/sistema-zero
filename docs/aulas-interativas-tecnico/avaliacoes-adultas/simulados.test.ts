import { expect, test } from 'bun:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  gradeLearningQuiz,
  isLearningManifest,
  sectionCompletionIssues,
} from '../../../packages/core/src/learning'
import { certificateLessonIssues } from '../../../packages/members/src/domain/course/certificate-lesson'
import {
  toMemberFacingQuizContent,
  validateQuizAuthoring,
} from '../../../packages/members/src/domain/course/quiz'
import computacao from '../../aulas-interativas/computacao/_producao/catalogo-nativo.json'
import financeiro from '../../aulas-interativas/educacao-financeira/_producao/catalogo-nativo.json'
import matematica from '../../aulas-interativas/matematica-olimpica/producao/catalogo-staging.json'

const raiz = resolve(import.meta.dir, '../../..')
const cursos = [
  ...matematica.courses
    .filter((curso) => ['pais', 'professores'].includes(curso.profile))
    .map((curso) => ({
      slug: curso.slug,
      aulas: curso.modules.flatMap((modulo) => modulo.lessons),
    })),
  ...computacao.courses.map((curso) => ({ slug: curso.slug, aulas: curso.lessons })),
  ...financeiro.courses
    .filter((curso) => ['realizador-responsaveis', 'realizador-educadores'].includes(curso.profile))
    .map((curso) => ({ slug: curso.slug, aulas: curso.lessons })),
]

test('as seis formações terminam com uma aula que pode ser concluída pelo quiz nativo', () => {
  expect(cursos).toHaveLength(6)
  const enunciados = new Set<string>()
  for (const { slug, aulas } of cursos) {
    const ultima = aulas.at(-1)
    assert(ultima, slug)
    assert(ultima.endsWith('/simulado-final-formacao.manifesto.json'), slug)
    expect(aulas.filter((aula) => aula === ultima)).toHaveLength(1)
    const aula: unknown = JSON.parse(readFileSync(resolve(raiz, ultima), 'utf8'))
    assert(isLearningManifest(aula), slug)
    expect(aula.courseSlug).toBe(slug)
    expect(aula.lessonSlug).toBe(`${slug}-simulado-final`)
    expect(aula.blocks.some((bloco) => 'plannedVideo' in bloco)).toBe(false)

    const blocos = aula.blocks.flatMap((bloco) =>
      'content' in bloco ? [{ id: bloco.key, content: bloco.content }] : [],
    )
    const partes = aula.sections.map((parte) => ({
      ...parte,
      id: parte.key,
      blockIds: parte.blockKeys,
      workspaceBlockId: parte.workspaceKey,
    }))
    expect(sectionCompletionIssues(partes, blocos)).toEqual([])
    const emite = [
      'apoiar-a-preparacao-matematica',
      'educacao-financeira-realizador-responsaveis',
    ].includes(slug)
    expect(partes.map((parte) => parte.completion?.blockIds)).toEqual(
      emite ? [['simulado-final'], ['certificado']] : [['simulado-final']],
    )
    expect(blocos.filter((b) => b.content.kind === 'certificate')).toHaveLength(emite ? 1 : 0)
    const publicaveis = blocos.map(({ id, content }) => {
      assert(
        content.kind === 'certificate' || content.kind === 'rich_text' || content.kind === 'quiz',
      )
      return { id, content }
    })
    expect(certificateLessonIssues(partes, publicaveis)).toEqual([])
    if (emite) {
      const anterior = JSON.parse(readFileSync(resolve(raiz, aulas.at(-2) ?? ''), 'utf8'))
      assert(isLearningManifest(anterior))
      expect(anterior.retireBlockKeys).toContain('certificado')
      expect(anterior.blocks.some((b) => b.key === 'certificado')).toBe(false)
      expect(
        anterior.blocks.filter(
          (b) => 'content' in b && b.content.kind === 'interactive' && b.content.required,
        ),
      ).toHaveLength(2)
    }
    const quiz = blocos.find((bloco) => bloco.id === 'simulado-final')?.content
    assert(quiz?.kind === 'quiz', slug)
    expect(validateQuizAuthoring(quiz)).toBeNull()
    expect(quiz.questions).toHaveLength(10)

    // A extensão das alternativas não deve garantir aprovação, mesmo nos empates.
    for (const extreme of [Math.min, Math.max]) {
      const hits = quiz.questions.filter((q) => {
        const options = q.choices.filter((c) => c.id !== 'blank')
        const length = extreme(...options.map((c) => c.label.length))
        return options.some((c) => c.label.length === length && q.correctChoiceIds.includes(c.id))
      })
      expect(hits.length * 10).toBeLessThan(quiz.passingScore)
    }
    const publicado = toMemberFacingQuizContent(quiz)
    for (const [i, questao] of quiz.questions.entries()) {
      expect(questao.choices).toHaveLength(5)
      expect(questao.choices.at(-1)?.id).toBe('blank')
      expect(questao.correctChoiceIds).not.toContain('blank')
      expect(publicado.questions[i]).not.toHaveProperty('correctChoiceIds')
      expect(publicado.questions[i]).not.toHaveProperty('explanation')
      expect(enunciados.has(questao.prompt)).toBe(false)
      enunciados.add(questao.prompt)
    }
    for (const acertos of [0, 6, 7, 10]) {
      const respostas = Object.fromEntries(
        quiz.questions.map((pergunta, i) => [
          pergunta.id,
          i < acertos ? pergunta.correctChoiceIds : ['blank'],
        ]),
      )
      const resultado = gradeLearningQuiz(quiz, respostas)
      expect(resultado.score).toBe(acertos * 10)
      expect(resultado.passed).toBe(acertos >= 7)
      expect(resultado.questions.every((pergunta) => pergunta.explanation)).toBe(true)
    }
  }
  expect(enunciados.size).toBe(60)
})
