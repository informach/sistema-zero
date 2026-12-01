import { sha256Hex } from '@sistemazero/core/security'
import {
  canonicalStaffRecipientDirectorySnapshot,
  type StaffRecipientDirectory,
  type StaffRecipientDirectoryRequest,
  StaffRecipientDirectoryRequestSchema,
  StaffRecipientDirectorySchema,
} from '@sistemazero/core/staff'
import {
  captureStaffConversationWindow,
  StaffConversationAuthorityUnavailableError,
} from './staff-conversation-authorization'

/** Current facts for explicit recipient selection; not a study/attendance grant or historical classification. */
export function captureStaffRecipientDirectory(
  input: StaffRecipientDirectory,
  expectedInput: StaffRecipientDirectoryRequest,
  clock: () => Date,
) {
  try {
    const expected = StaffRecipientDirectoryRequestSchema.parse(expectedInput),
      directory = StaffRecipientDirectorySchema.parse(input)
    if (
      JSON.stringify(directory.request) !== JSON.stringify(expected) ||
      directory.snapshotHash !== sha256Hex(canonicalStaffRecipientDirectorySnapshot(directory))
    )
      throw new StaffConversationAuthorityUnavailableError()
    const current = captureStaffConversationWindow(directory.operator, 'read', clock)
    for (const record of directory.records) {
      if (record.profile) {
        if (record.profile.custody) Object.freeze(record.profile.custody)
        Object.freeze(record.profile)
      }
      Object.freeze(record)
    }
    Object.freeze(directory.records)
    Object.freeze(directory.page)
    if (directory.request.query.kind === 'select') Object.freeze(directory.request.query.profileIds)
    Object.freeze(directory.request.query)
    current.assertCurrent()
    return { directory, assertCurrent: current.assertCurrent }
  } catch {
    throw new StaffConversationAuthorityUnavailableError()
  }
}
