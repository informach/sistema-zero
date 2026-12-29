import {
  canonicalParentReportCommand,
  canonicalParentReportScope,
  type ParentReportAcceptanceCommand,
  ParentReportAcceptanceCommandSchema,
} from '@sistemazero/core/parent-report-delivery/acceptance'
import { sha256Hex } from '@sistemazero/core/security'
import type { SendMessageInput } from '../send-message/send-message.service'
/** Canonicalização compartilhada com o produtor; clocks/operationId nunca entram no fingerprint. */
export function parentReportFingerprints(input: ParentReportAcceptanceCommand) {
  const command = ParentReportAcceptanceCommandSchema.parse(input)
  return {
    fingerprint: sha256Hex(canonicalParentReportCommand(command)),
    scopeFingerprint: sha256Hex(canonicalParentReportScope(command)),
  }
}
export function parentReportMessageInput(
  command: ParentReportAcceptanceCommand,
  intentKey: string,
): SendMessageInput {
  return {
    channel: 'email',
    templateKey: 'weekly-report',
    recipient: command.recipient,
    variables: command.variables,
    consumerId: 'members',
    idempotencyKey: intentKey,
  }
}
