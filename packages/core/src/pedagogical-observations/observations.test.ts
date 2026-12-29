import { expect, test } from 'bun:test'
import { observationFixture } from '../../tests/fixtures/pedagogical-observation'
import { validatePedagogicalObservation } from '../pedagogical-guide/observation'
import {
  currentPedagogicalObservations,
  PEDAGOGICAL_OBSERVATION_STATES,
  type PedagogicalObservationRevision,
  PedagogicalObservationSaveSchema,
  PedagogicalObservationSchema,
} from '.'

test('observação separa decisão de operação e exige contexto e assinatura de correção', () => {
  const observation = observationFixture(),
    at = new Date('2026-12-11T15:00:00Z')
  expect(PedagogicalObservationSchema.safeParse(observation).success).toBe(true)
  expect(validatePedagogicalObservation(observation, at)).toBeNull()
  expect(
    validatePedagogicalObservation({ ...observation, observedOn: '2026-02-30' }, at),
  ).not.toBeNull()
  expect(
    validatePedagogicalObservation({ ...observation, observedOn: '2026-12-12' }, at),
  ).not.toBeNull()
  expect(
    validatePedagogicalObservation({ ...observation, objectiveRef: '2026-12-06:p1' }, at),
  ).not.toBeNull()
  const command = {
    id: crypto.randomUUID(),
    expectedRevision: 1,
    observation,
    correctionReason: '',
  }
  expect(PedagogicalObservationSaveSchema.safeParse(command).success).toBe(false)
  expect(
    PedagogicalObservationSaveSchema.safeParse({
      ...command,
      correctionReason: 'Ajuste do contexto observado.',
    }).success,
  ).toBe(true)
  expect(
    PedagogicalObservationSchema.safeParse({ ...observation, masteryScore: 100 }).success,
  ).toBe(false)
})
test('projeção usa a versão mais recente, sem transformar estados em nota global', () => {
  const id = crypto.randomUUID(),
    base = {
      id,
      observation: observationFixture(),
      createdBy: crypto.randomUUID(),
      createdAt: '2026-12-11T15:00:00Z',
      correctionReason: '',
      contentRevision: 'revision-1',
      planningRevision: 0,
    }
  const rows: PedagogicalObservationRevision[] = [
    { ...base, revision: 1 },
    {
      ...base,
      revision: 2,
      observation: { ...base.observation, state: PEDAGOGICAL_OBSERVATION_STATES[0] },
    },
  ]
  expect(currentPedagogicalObservations(rows)).toEqual([rows[1]!])
  expect(PEDAGOGICAL_OBSERVATION_STATES).toEqual([
    'Ainda não observado',
    'Com modelo ou colaboração',
    'Com pista durante a tarefa',
    'Com autonomia nesta situação',
  ])
})

test('metadados antigos permanecem desconhecidos; apoio de acessibilidade não muda autonomia', () => {
  const old = PedagogicalObservationSchema.parse(observationFixture())
  expect(old.taskDifficulty).toBeUndefined()
  expect(old.supportKinds).toBeUndefined()
  expect(old.tool).toBeUndefined()
  const accessible = PedagogicalObservationSchema.parse({
    ...old,
    state: 'Com autonomia nesta situação',
    decisionBy: 'learner',
    operationBy: 'other',
    taskDifficulty: 'basic',
    tool: 'pinta',
    supportKinds: ['accessibility', 'device'],
  })
  expect(accessible.state).toBe('Com autonomia nesta situação')
  expect(accessible.decisionBy).toBe('learner')
  expect(accessible.operationBy).toBe('other')
  expect(
    PedagogicalObservationSchema.safeParse({ ...old, supportKinds: ['none', 'accessibility'] })
      .success,
  ).toBe(false)
  expect(
    PedagogicalObservationSchema.safeParse({
      ...old,
      supportKinds: ['accessibility', 'accessibility'],
    }).success,
  ).toBe(false)
  expect(PedagogicalObservationSchema.parse({ ...old, supportKinds: [] }).supportKinds).toEqual([])
})
