import { canonicalJson } from '@sistemazero/core/creations'
import { pensaCanonicalJson } from '@sistemazero/core/pensa'
import {
  type PensaHashedCommand,
  PensaHashedCommandSchema,
  type PensaLegacyRevisionRecord,
  PensaLegacyRevisionRecordSchema,
} from '@sistemazero/core/pensa-execution'
import { sha256Hex } from '@sistemazero/core/security'
import { PensaExecutionConflictError } from './pensa-execution-errors'

/** V1 formula is deliberately literal; neither B/C nor the new version enters its hash. */
export function pensaCommandSha256(command: PensaHashedCommand): string {
  return command.hashVersion === 'legacy_actor_v1'
    ? sha256Hex(
        pensaCanonicalJson({ actor: command.actor, kind: command.kind, input: command.input }),
      )
    : sha256Hex(
        canonicalJson({
          version: 'pensa_subject_command_v1',
          author: command.author,
          kind: command.kind,
          input: command.input,
        }),
      )
}
function freeze(value: unknown) {
  if (value !== null && typeof value === 'object') {
    for (const child of Object.values(value)) freeze(child)
    Object.freeze(value)
  }
}
export function verifyPensaHashedCommand(input: unknown): PensaHashedCommand {
  const command = PensaHashedCommandSchema.parse(structuredClone(input))
  if (command.sha256 !== pensaCommandSha256(command)) throw new PensaExecutionConflictError()
  freeze(command)
  return command
}
/** Verifies payload only. Capture/decision authority and R2 bytes still require their own verifier. */
export function verifyPensaLegacyRevision(input: unknown): PensaLegacyRevisionRecord {
  const record = PensaLegacyRevisionRecordSchema.parse(structuredClone(input))
  if (record.payloadSha256 !== sha256Hex(pensaCanonicalJson(record.payload)))
    throw new PensaExecutionConflictError()
  freeze(record)
  return record
}
