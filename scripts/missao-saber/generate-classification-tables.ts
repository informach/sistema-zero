import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { AGE_BAND_DEFINITIONS } from '../../packages/core/src/age-bands'
import { findBnccSkill } from '../../packages/core/src/bncc'
import { learningDifficultyLabel } from '../../packages/core/src/learning-difficulty'
import { repositoryRoot } from './files'
import { createPedagogicalReviewQueue } from './generate-review-queue'

type Queue = Awaited<ReturnType<typeof createPedagogicalReviewQueue>>

function csvValue(value: unknown): string {
  const text = String(value ?? '')
  // Arquivos editoriais abertos em planilhas não devem executar um valor como fórmula.
  const safe = /^[=+@\-\t\r]/u.test(text) ? `'${text}` : text
  return `"${safe.replaceAll('"', '""')}"`
}

function csv(headers: readonly string[], rows: readonly (readonly unknown[])[]): string {
  return `\uFEFF${[headers, ...rows].map((row) => row.map(csvValue).join(';')).join('\n')}\n`
}

/** Uma linha por atividade, uma por vínculo e uma por questão reservada, sem duplicar variantes. */
export function classificationTables(queue: Queue) {
  const band = (value: Queue['activities'][number]['referenceBand']) =>
    value ? AGE_BAND_DEFINITIONS[value].defaultName : ''
  const activities = queue.activities.map((row) => [
    row.sourceNamespace,
    row.key,
    row.title,
    row.libraryKey,
    band(row.referenceBand),
    row.reserved ? 'Avaliação reservada' : 'Prática',
    row.classifications.map((entry) => entry.topic).join(' | '),
    row.classifications
      .map((entry) => `${entry.topic}: ${learningDifficultyLabel(entry.difficulty)}`)
      .join(' | '),
    'Revisão editorial do conteúdo',
    row.classifications.map((entry) => `${entry.topic}: ${entry.rationale}`).join('\n'),
    row.classifications.map((entry) => `${entry.topic}: ${entry.objective}`).join('\n'),
    row.classifications
      .map((entry) => `${entry.topic}: ${entry.prerequisites.join(' / ')}`)
      .join('\n'),
    row.classifications.map((entry) => `${entry.topic}: ${entry.supports.join(' / ')}`).join('\n'),
    row.bncc.map((entry) => entry.code).join(' | '),
    row.bnccState === 'mapped'
      ? 'Vínculos parciais com evidência'
      : 'Sem vínculo direto defensável',
    row.bncc
      .map((entry) => `${entry.code} [${entry.stepKeys.join(', ')}]: ${entry.evidence}`)
      .join('\n'),
    row.bnccNote,
    row.contentNotes.join('\n'),
    row.contentVersion,
    row.file,
    row.reviewedContentSha256,
  ])
  const links = queue.activities.flatMap((row) =>
    row.bncc.map((entry) => [
      row.sourceNamespace,
      row.key,
      row.title,
      band(row.referenceBand),
      entry.code,
      entry.stepKeys.join(' | '),
      entry.evidence,
      'Parcial',
      entry.printedPage,
      entry.sourceDocument,
      row.bnccNote,
    ]),
  )
  const questions = queue.activities.flatMap((row) =>
    (row.questionReviews ?? []).map((entry) => [
      row.sourceNamespace,
      row.key,
      row.title,
      band(row.referenceBand),
      entry.stepKey,
      entry.topic,
      learningDifficultyLabel({ from: entry.difficulty, to: entry.difficulty }),
      entry.bnccCodes.join(' | '),
      entry.rationale,
      entry.bnccCodes.length ? 'Vínculos parciais' : 'Sem vínculo direto defensável',
    ]),
  )
  const skills = [
    ...new Set(queue.activities.flatMap((row) => row.bncc.map((entry) => entry.code))),
  ]
    .sort()
    .map((code) => {
      const skill = findBnccSkill(code)
      if (!skill) throw new Error(`Código BNCC inexistente: ${code}`)
      return [
        code,
        skill.text,
        skill.page,
        skill.document === 'computacao' ? 'BNCC Computação (2022)' : 'BNCC (2018)',
        queue.sources[skill.document],
      ]
    })
  return [
    {
      name: 'classificacao-atividades.csv',
      content: csv(
        [
          'Origem',
          'Identificador',
          'Atividade',
          'Biblioteca',
          'Faixa',
          'Uso',
          'Assuntos',
          'Dificuldade por assunto',
          'Tipo de revisão',
          'Justificativa da dificuldade',
          'Objetivos',
          'Pré-requisitos',
          'Apoios',
          'Códigos BNCC',
          'Situação BNCC',
          'Evidências por código e etapa',
          'Limites do alinhamento',
          'Observações de conteúdo',
          'Versão',
          'Manifesto',
          'Hash do conteúdo examinado',
        ],
        activities,
      ),
    },
    {
      name: 'classificacao-bncc-vinculos.csv',
      content: csv(
        [
          'Origem',
          'Identificador',
          'Atividade',
          'Faixa',
          'Código BNCC',
          'Etapas',
          'Evidência',
          'Cobertura',
          'Página impressa',
          'Fonte oficial',
          'Limites',
        ],
        links,
      ),
    },
    {
      name: 'classificacao-questoes-reservadas.csv',
      content: csv(
        [
          'Origem',
          'Banco',
          'Título do banco',
          'Faixa',
          'Questão',
          'Assunto',
          'Dificuldade',
          'Códigos BNCC',
          'Justificativa e evidência',
          'Situação BNCC',
        ],
        questions,
      ),
    },
    {
      name: 'habilidades-bncc-utilizadas.csv',
      content: csv(
        [
          'Código',
          'Texto da habilidade na fonte curricular',
          'Página impressa',
          'Documento',
          'Fonte oficial',
        ],
        skills,
      ),
    },
  ]
}

if (import.meta.main) {
  const queue = await createPedagogicalReviewQueue()
  const root = resolve(
    repositoryRoot,
    'docs/aulas-interativas-tecnico/manifestos-bibliotecas/expansao-missao-saber',
  )
  for (const output of classificationTables(queue)) {
    const path = resolve(root, output.name)
    if (process.argv.includes('--check')) {
      if ((await readFile(path, 'utf8')) !== output.content)
        throw new Error(`Tabela de classificação desatualizada: ${output.name}`)
    } else await writeFile(path, output.content)
  }
  console.log(
    `Conferência editorial: ${queue.counts.activities} atividades, ${queue.counts.bnccLinks} vínculos e ${queue.counts.questionsReviewed} questões reservadas.`,
  )
}
