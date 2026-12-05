import {
  type ConfirmedSnapshot,
  parseConfirmedSnapshotShape,
  type RulesArtifact,
} from '@sistemazero/core/multiplayer'
import { PredictionError } from './error'

export { effectSerial } from './effects'

export function confirmedProjection(input: unknown, rules: RulesArtifact): ConfirmedSnapshot {
  const parsed = parseConfirmedSnapshotShape(input)
  if (!parsed.ok) throw new PredictionError('PROTOCOL_MISMATCH')
  const value = parsed.value,
    pub = value.publicState,
    own = value.privateState
  if (
    own.tick !== pub.tick ||
    own.revision !== pub.revision ||
    new Set(pub.players).size !== pub.players.length ||
    !pub.players.includes(own.playerSlot) ||
    new Set(pub.seatEpochs.map((seat) => seat.playerSlot)).size !== pub.seatEpochs.length ||
    pub.players.some((slot) => !pub.seatEpochs.some((seat) => seat.playerSlot === slot)) ||
    (pub.currentPlayer !== null && !pub.players.includes(pub.currentPlayer)) ||
    (pub.hostSlot !== null && !pub.players.includes(pub.hostSlot)) ||
    !pub.seatEpochs.some((s) => s.playerSlot === own.playerSlot && s.epoch === own.seatEpoch)
  )
    throw new PredictionError('PROTOCOL_MISMATCH')
  if (
    pub.teams.length !== rules.teams.length ||
    new Set(pub.teams.map((team) => team.teamId)).size !== pub.teams.length ||
    pub.teams.some(
      (team) =>
        !rules.teams.some((definition) => definition.id === team.teamId) ||
        new Set(team.players).size !== team.players.length ||
        team.players.some((slot) => !pub.players.includes(slot)),
    ) ||
    pub.objectives.length !== rules.objectives.length ||
    new Set(pub.objectives.map((goal) => goal.objectiveId)).size !== pub.objectives.length ||
    pub.objectives.some((goal) => {
      const definition = rules.objectives.find((item) => item.id === goal.objectiveId)
      return (
        !definition ||
        goal.target !== definition.target ||
        goal.progress > goal.target ||
        goal.completed !== goal.progress >= goal.target
      )
    })
  )
    throw new PredictionError('PROTOCOL_MISMATCH')
  const validateFields = (
    fields: typeof pub.globals,
    definitions: RulesArtifact['globals'],
    scope: 'public' | 'owner',
  ) => {
    const allowed = definitions.filter((f) => f.scope === scope)
    if (
      fields.length !== allowed.length ||
      new Set(fields.map((f) => f.fieldId)).size !== fields.length ||
      fields.some((f) => !allowed.some((d) => d.id === f.fieldId))
    )
      throw new PredictionError('PROTOCOL_MISMATCH')
    for (const field of fields) {
      const definition = allowed.find((d) => d.id === field.fieldId)!
      const type = definition.valueType,
        v = field.value
      const valid =
        type.kind === 'number'
          ? typeof v === 'number' && v >= type.minimum && v <= type.maximum
          : type.kind === 'boolean'
            ? typeof v === 'boolean'
            : type.kind === 'choice'
              ? typeof v === 'object' &&
                v.kind === 'choice' &&
                type.options.some((o) => o.id === v.id)
              : type.kind === 'player-ref'
                ? typeof v === 'object' && v.kind === 'player-ref'
                : typeof v === 'object' &&
                  v.kind === 'entity-ref' &&
                  pub.entities.every(
                    (e) =>
                      e.entityId !== v.entityId ||
                      e.generation !== v.generation ||
                      e.definitionId === type.definitionId,
                  )
      if (!valid) throw new PredictionError('PROTOCOL_MISMATCH')
    }
  }
  validateFields(pub.globals, rules.globals, 'public')
  if (new Set(pub.entities.map((e) => e.entityId)).size !== pub.entities.length)
    throw new PredictionError('PROTOCOL_MISMATCH')
  for (const e of pub.entities) {
    const definition = rules.entities.find((d) => d.id === e.definitionId)
    if (!definition) throw new PredictionError('PROTOCOL_MISMATCH')
    validateFields(e.fields, definition.fields, 'public')
  }
  const expected = pub.entities.filter((e) => e.ownerSlot === own.playerSlot)
  if (
    own.entities.length !== expected.length ||
    new Set(own.entities.map((e) => e.entityId)).size !== own.entities.length
  )
    throw new PredictionError('PROTOCOL_MISMATCH')
  for (const e of own.entities) {
    const publicEntity = expected.find((p) => p.entityId === e.entityId)
    const definition = rules.entities.find((d) => d.id === e.definitionId)
    if (
      !definition ||
      !publicEntity ||
      e.ownerSlot !== own.playerSlot ||
      e.generation !== publicEntity.generation ||
      e.definitionId !== publicEntity.definitionId ||
      e.transformEpoch !== publicEntity.transformEpoch ||
      e.playerBinding !== publicEntity.playerBinding ||
      JSON.stringify([e.position, e.rotation, e.velocity, e.angularVelocity]) !==
        JSON.stringify([
          publicEntity.position,
          publicEntity.rotation,
          publicEntity.velocity,
          publicEntity.angularVelocity,
        ])
    )
      throw new PredictionError('PROTOCOL_MISMATCH')
    validateFields(e.fields, definition.fields, 'owner')
  }
  if (
    value.effects.some(
      (e) =>
        e.tick > pub.tick ||
        (e.recipient === null
          ? e.seatEpoch !== null
          : e.recipient !== own.playerSlot || e.seatEpoch !== own.seatEpoch),
    ) ||
    value.outcomes.some((o) => o.playerSlot !== own.playerSlot || o.seatEpoch !== own.seatEpoch)
  )
    throw new PredictionError('PROTOCOL_MISMATCH')
  return value
}
