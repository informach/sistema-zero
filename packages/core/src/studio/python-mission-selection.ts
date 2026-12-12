import { z } from 'zod'
import { canonicalJson } from '../creations/content-fingerprint'
import { EXECUTION_LIMITS } from '../learning/project-execution'
import type { PythonProjectExecutionReport } from '../learning/python-project-execution'
import { copyStudioProjectJson } from './project-json'
import type { PythonProjectExecutionProbe } from './python-mission-execution'
import {
  StudioPythonMissionFrameObservationSchema,
  type StudioPythonMissionProbe,
  verifyStudioPythonMissionObservation,
} from './python-mission-observation'
import type { StudioPythonPlaytestReport } from './python-playtest'

export const PythonMissionSelectionSchema = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('behavior'),
    initial: StudioPythonMissionFrameObservationSchema,
    final: StudioPythonMissionFrameObservationSchema,
    baselineInitial: StudioPythonMissionFrameObservationSchema.optional(),
    baselineFinal: StudioPythonMissionFrameObservationSchema.optional(),
  }),
  z.strictObject({
    kind: z.literal('function'),
    frames: z
      .array(StudioPythonMissionFrameObservationSchema)
      .min(1)
      .max(EXECUTION_LIMITS.maxCases),
  }),
])
type Observation = PythonProjectExecutionReport['observations'][number]

export function pythonMissionUsesSelection(probe: PythonProjectExecutionProbe) {
  return (
    probe.type === 'projectFunctionReturns' ||
    (probe.type === 'behavior' &&
      (probe.target.kind === 'projectValue' || probe.target.kind === 'projectSpritePosition'))
  )
}

/** Reconstruct canonical data from the authenticated observer, never from a verdict or expected answer. */
export function normalizePythonMissionSelection(
  probe: PythonProjectExecutionProbe,
  raw: unknown,
): Observation {
  if (!pythonMissionUsesSelection(probe))
    throw new Error('Esta sonda não usa seleção de módulo Python.')
  const selection = PythonMissionSelectionSchema.parse(copyStudioProjectJson(raw))
  let instances: string | undefined
  const frame = (
    value: z.infer<typeof StudioPythonMissionFrameObservationSchema>,
    expected: StudioPythonMissionProbe,
  ) => {
    const observation = verifyStudioPythonMissionObservation(value.observation, expected)
    if (!('instances' in observation))
      throw new Error('A seleção não confirmou as instâncias Python.')
    const current = canonicalJson(observation.instances)
    if (instances !== undefined && instances !== current)
      throw new Error('A seleção trocou a instância do módulo Python.')
    instances = current
    return observation
  }
  if (probe.type === 'projectFunctionReturns') {
    if (selection.kind !== 'function' || selection.frames.length > probe.args.length)
      throw new Error('A seleção omitiu ou trocou os casos da função Python.')
    const cases: NonNullable<Extract<Observation, { type: 'functionReturns' }>['cases']> = []
    for (const [index, value] of selection.frames.entries()) {
      const args = probe.args[index]
      if (!args) throw new Error('Caso Python não solicitado.')
      const observation = frame(value, {
        type: probe.type,
        id: probe.id,
        address: probe.address,
        args: [args],
      })
      if (observation.type !== 'projectFunctionReturns')
        throw new Error('Tipo de retorno Python incoerente.')
      if (observation.missing) {
        if (index !== selection.frames.length - 1 || observation.cases !== undefined)
          throw new Error('A seleção continuou depois de uma função Python ausente.')
        return { id: probe.id, type: 'functionReturns', missing: true }
      }
      const result = observation.cases?.[0]
      if (!result) throw new Error('A função Python omitiu o retorno solicitado.')
      cases.push(result)
    }
    if (cases.length !== probe.args.length) throw new Error('Faltam retornos da função Python.')
    return { id: probe.id, type: 'functionReturns', cases }
  }
  if (
    probe.type !== 'behavior' ||
    selection.kind !== 'behavior' ||
    (probe.target.kind !== 'projectValue' && probe.target.kind !== 'projectSpritePosition')
  )
    throw new Error('Tipo de seleção de comportamento Python incoerente.')
  const target = probe.target
  // Verify every retained sample, including the idle control, against the exact same module instances.
  const read = (value: z.infer<typeof StudioPythonMissionFrameObservationSchema>) => {
    const observation = frame(value, {
      type: target.kind === 'projectValue' ? 'projectValue' : 'projectSprite',
      address: target.address,
    })
    if (target.kind === 'projectValue' && observation.type === 'projectValue')
      return observation.observed
    if (target.kind === 'projectSpritePosition' && observation.type === 'projectSprite')
      return value.pose ? { found: true, value: value.pose[target.axis] } : { found: false }
    throw new Error('A seleção trocou o alvo do comportamento Python.')
  }
  if (
    Boolean(probe.observation) !== Boolean(selection.baselineInitial && selection.baselineFinal) ||
    (!probe.observation &&
      (selection.baselineInitial !== undefined || selection.baselineFinal !== undefined))
  )
    throw new Error('O controle de movimento Python está incompleto ou não foi solicitado.')
  if (selection.baselineInitial) read(selection.baselineInitial)
  if (selection.baselineFinal) read(selection.baselineFinal)
  const initial = read(selection.initial),
    final = read(selection.final)
  return {
    id: probe.id,
    type: 'behavior',
    initial,
    final,
    ...(probe.observation &&
    selection.baselineInitial?.pose &&
    selection.baselineFinal?.pose &&
    selection.initial.pose &&
    selection.final.pose
      ? {
          motion: {
            baselineInitial: selection.baselineInitial.pose,
            baselineFinal: selection.baselineFinal.pose,
            actionInitial: selection.initial.pose,
            actionFinal: selection.final.pose,
          },
        }
      : {}),
  }
}

export function verifyPythonMissionSelection(
  probe: PythonProjectExecutionProbe,
  raw: unknown,
  observation: Observation,
  report: Pick<StudioPythonPlaytestReport, 'status' | 'errors'>,
) {
  if (!pythonMissionUsesSelection(probe)) {
    if (raw !== undefined) throw new Error('Prova de seleção em uma sonda Python literal.')
    return
  }
  const { errors: _errors, ...actual } = observation
  if (raw === undefined) {
    if (
      report.status === 'failed' &&
      report.errors.length &&
      canonicalJson(actual) ===
        canonicalJson({
          id: probe.id,
          type: probe.type === 'projectFunctionReturns' ? 'functionReturns' : 'behavior',
        })
    )
      return
    throw new Error('Falta a prova da seleção verificada Python.')
  }
  const expected = normalizePythonMissionSelection(probe, raw)
  if (canonicalJson(actual) !== canonicalJson(expected))
    throw new Error('A observação canônica alterou a seleção Python.')
}
