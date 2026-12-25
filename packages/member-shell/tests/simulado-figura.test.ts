import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  ActivityPublicationContentSchema,
  toLearnerActivityContent,
} from '@sistemazero/core/activity-library'
import {
  materializeActivityManifestContent,
  parseActivityManifestJson,
} from '@sistemazero/core/activity-manifests'
import { lerSimulado } from '../src/components/activity-library/explorador-simulado/modelo'

const docs = resolve(import.meta.dirname, '../../../docs/aulas-interativas/arquiteto')
function provaDe(arquivo: string) {
  const manifesto = parseActivityManifestJson(readFileSync(resolve(docs, arquivo), 'utf8'))
  const atividade = manifesto.kind === 'library' ? manifesto.activities[0]! : manifesto.activity
  const conteudo = ActivityPublicationContentSchema.parse(
    materializeActivityManifestContent(atividade.content, randomUUID),
  )
  const aluno = toLearnerActivityContent(conteudo, conteudo.variants[0]!.id)!
  return { aluno, simulado: lerSimulado(aluno)! }
}
const ilustradas = ({ aluno }: ReturnType<typeof provaDe>) =>
  aluno.steps.flatMap(({ workspace }, i) =>
    workspace.kind === 'interactive' && workspace.interaction.figure?.kind === 'illustration'
      ? [i + 1]
      : [],
  )

test('o desenho da questão aparece na prova de Educação financeira', () => {
  const prova = provaDe(
    'bibliotecas/educacao-financeira/importacao/educacao-financeira-arquiteto-avaliacao-parte-01.biblioteca.json',
  )
  expect(ilustradas(prova)).toEqual([4])
  expect(prova.simulado.questoes.filter((q) => q.figura).map((q) => q.numero)).toEqual([4])
})
test('a ilustração que só repete o enunciado continua fora da prova antiga de Matemática', () => {
  const prova = provaDe('matematica-olimpica/simulados/importacao/canguru-b.json')
  expect(ilustradas(prova).length).toBeGreaterThan(0)
  expect(prova.simulado.questoes.some((q) => q.figura?.kind === 'illustration')).toBe(false)
})
