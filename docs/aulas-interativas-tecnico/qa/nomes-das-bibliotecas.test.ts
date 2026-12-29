import { expect, test } from 'bun:test'
import {
  LIBRARY_LEARNER_SLUGS,
  LibraryLearnerPresentationSchema,
  libraryLearnerName,
} from '../../../packages/core/src/activity-library'
import { conferirNomes } from './nomes-das-bibliotecas'

test('todo manifesto de biblioteca leva o nome que a criança lê', async () => {
  expect(await conferirNomes()).toEqual([])
}, 60_000)

test('o nome da criança cabe no contrato e não traz palavra da equipe', () => {
  for (const slug of LIBRARY_LEARNER_SLUGS) {
    const nome = libraryLearnerName(slug)
    expect({ slug, ok: LibraryLearnerPresentationSchema.safeParse(nome).success }).toEqual({
      slug,
      ok: true,
    })
    expect(`${nome?.title} ${nome?.invitation}`).not.toMatch(
      /básico|intermediário|avançado|faísca|explorador|construtor|inventor\b|arquiteto|visionário|realizador|avaliação|reservad|biblioteca/i,
    )
  }
})

test('dentro de cada matéria e público, os nomes não se repetem', () => {
  const deMapa = LIBRARY_LEARNER_SLUGS.filter((slug) =>
    /-(basico|intermediario|avancado)$/.test(slug),
  ).map((slug) => libraryLearnerName(slug)?.title)
  expect(new Set(deMapa).size).toBe(deMapa.length)
})
