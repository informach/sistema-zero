import {
  AdultLearnerOwnershipReplySchema,
  type AdultLearnerPreferences,
  AdultLearnerPreferencesSchema,
  FamilyContinuityDirectoryPageSchema,
} from '@sistemazero/core/family-continuity'

type Reply = Readonly<{ status: number; body: unknown }>
/** Só apresentação: nenhuma resposta de página concede licença ou autoridade para escrever. */
export async function readFamilyContinuityPage(
  userId: string,
  read: (path: string) => Promise<Reply>,
  clock = Date.now,
) {
  const safeRead = (path: string): Promise<Reply> =>
    read(path).catch(() => ({ status: 503, body: null }))
  const [ownReply, directoryReply] = await Promise.all([
    safeRead('/auth/family-continuity/own'),
    safeRead('/auth/family-continuity/directory?limit=20'),
  ])
  const own = AdultLearnerOwnershipReplySchema.safeParse(ownReply.body)
  const ownAvailable =
    ownReply.status === 200 &&
    own.success &&
    (!own.data.ownership ||
      (own.data.ownership.userId === userId &&
        Date.parse(own.data.ownership.confirmedAt) <= clock()))
  const ownership = ownAvailable && own.success ? own.data.ownership : null
  const directory = FamilyContinuityDirectoryPageSchema.safeParse(directoryReply.body)
  let preferences: AdultLearnerPreferences | null = null
  if (ownership) {
    const reply = await safeRead(
      `/auth/family-continuity/profiles/${ownership.profileId}/preferences?limit=20`,
    )
    const parsed = AdultLearnerPreferencesSchema.safeParse(reply.body)
    if (
      reply.status === 200 &&
      parsed.success &&
      parsed.data.ownership.userId === userId &&
      parsed.data.ownership.profileId === ownership.profileId &&
      parsed.data.ownership.version >= ownership.version &&
      parsed.data.guardians.length <= 20 &&
      Date.parse(parsed.data.checkedAt) <= clock() &&
      Date.parse(parsed.data.validUntil) > clock()
    )
      preferences = parsed.data
  }
  // A leitura das preferências também consome a janela original do diretório.
  const directoryView =
    directoryReply.status === 200 &&
    directory.success &&
    directory.data.items.length <= 20 &&
    Date.parse(directory.data.checkedAt) <= clock() &&
    Date.parse(directory.data.validUntil) > clock()
      ? directory.data
      : null
  return { ownership, ownershipUnavailable: !ownAvailable, directory: directoryView, preferences }
}
