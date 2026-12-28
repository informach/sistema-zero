import type { RoomOrigin } from '@sistemazero/core/multiplayer/room-origin'
import type { SchoolRoomScope } from '@sistemazero/core/multiplayer/school-rooms'
import type { rooms } from './schema'

type Room = typeof rooms.$inferSelect

/**
 * A origem gravada na sala, de volta ao contrato. A forma de cada tipo é garantida pelo banco
 * (`rooms_origin_shape`); uma linha fora dela é falha de integridade, nunca uma origem inventada.
 */
export function roomOriginOf(room: Room): RoomOrigin {
  if (room.originKind === 'saved-project') {
    if (!room.projectId || !room.sourceHash)
      throw new Error('Sala de projeto salvo sem o projeto ou a cópia.')
    return {
      kind: 'saved-project',
      projectId: room.projectId,
      revision: Number(room.revision),
      sourceHash: room.sourceHash,
      accountId: room.authorAccountId,
      profileId: room.authorProfileId,
      audience: room.audience,
    }
  }
  if (room.originKind === 'school-lesson-draft') {
    if (
      !room.schoolLessonId ||
      !room.schoolBlockId ||
      !room.schoolInstitutionId ||
      !room.schoolClassId ||
      !room.sourceHash
    )
      throw new Error('Sala do rascunho da aula sem a escola, a turma, a aula, o bloco ou a cópia.')
    return {
      kind: 'school-lesson-draft',
      institutionId: room.schoolInstitutionId,
      classId: room.schoolClassId,
      lessonId: room.schoolLessonId,
      blockId: room.schoolBlockId,
      revision: Number(room.revision),
      sourceHash: room.sourceHash,
      profileId: room.authorProfileId,
    }
  }
  if (!room.publicationId || room.ownershipVersion === null || !room.spaceKind)
    throw new Error('Sala de publicação sem o vínculo da publicação.')
  const spaceId = room.spaceId
  if (room.spaceKind !== 'public' && !spaceId) throw new Error('Espaço da publicação sem o id.')
  return {
    kind: 'publication',
    binding: {
      publicationId: room.publicationId,
      revision: room.revision,
      accountId: room.authorAccountId,
      profileId: room.authorProfileId,
      audience: room.audience,
      ownershipVersion: room.ownershipVersion,
      space:
        room.spaceKind === 'public' || !spaceId
          ? { kind: 'public', id: null }
          : { kind: room.spaceKind, id: spaceId },
    },
  }
}

/**
 * As colunas da origem para gravar a sala (as dos outros tipos ficam nulas). A escola do rascunho da
 * aula e a turma são as da sala (`school_institution_id` e `school_class_id`, gravadas com a decisão
 * da regra, que confere que são as mesmas da origem).
 */
export function roomOriginColumns(origin: RoomOrigin, ownershipReceiptHash: string | null) {
  if (origin.kind === 'saved-project')
    return {
      originKind: 'saved-project' as const,
      publicationId: null,
      projectId: origin.projectId,
      sourceHash: origin.sourceHash,
      revision: String(origin.revision),
      ownershipVersion: null,
      ownershipReceiptHash: null,
      spaceKind: null,
      spaceId: null,
      schoolLessonId: null,
      schoolBlockId: null,
    }
  if (origin.kind === 'school-lesson-draft')
    return {
      originKind: 'school-lesson-draft' as const,
      publicationId: null,
      projectId: null,
      sourceHash: origin.sourceHash,
      revision: String(origin.revision),
      ownershipVersion: null,
      ownershipReceiptHash: null,
      spaceKind: null,
      spaceId: null,
      schoolLessonId: origin.lessonId,
      schoolBlockId: origin.blockId,
    }
  const { binding } = origin
  return {
    originKind: 'publication' as const,
    publicationId: binding.publicationId,
    projectId: null,
    sourceHash: null,
    revision: binding.revision,
    ownershipVersion: binding.ownershipVersion,
    ownershipReceiptHash,
    spaceKind: binding.space.kind,
    spaceId: binding.space.id,
    schoolLessonId: null,
    schoolBlockId: null,
  }
}

/** A chave estável de uma origem (a mesma cópia, o mesmo rascunho ou a mesma revisão publicada). */
export function roomOriginKey(origin: RoomOrigin): string {
  if (origin.kind === 'saved-project')
    return JSON.stringify([
      'saved-project',
      origin.profileId,
      origin.projectId,
      origin.revision,
      origin.sourceHash,
    ])
  if (origin.kind === 'school-lesson-draft')
    return JSON.stringify([
      'school-lesson-draft',
      origin.institutionId,
      origin.classId,
      origin.profileId,
      origin.lessonId,
      origin.blockId,
      origin.revision,
      origin.sourceHash,
    ])
  return JSON.stringify(['publication', origin.binding.publicationId, origin.binding.revision])
}

/** Multiplayer na escola: a turma da sala (`null` na sala da família). */
export function roomSchoolOf(row: {
  schoolInstitutionId: string | null
  schoolClassId: string | null
}): SchoolRoomScope | null {
  return row.schoolInstitutionId && row.schoolClassId
    ? { institutionId: row.schoolInstitutionId, classId: row.schoolClassId }
    : null
}

/**
 * MP-45: quem abriu a sala do jogo de outro autor (`null`: o próprio autor abriu). O público é o
 * da sala (o da publicação, que é o de quem abriu: a fonte confere).
 */
export function roomOpenerOf(row: {
  openerAccountId: string | null
  openerProfileId: string | null
  audience: 'kids' | 'adult'
}): { accountId: string; profileId: string; audience: 'kids' | 'adult' } | null {
  return row.openerAccountId && row.openerProfileId
    ? { accountId: row.openerAccountId, profileId: row.openerProfileId, audience: row.audience }
    : null
}

/** A conta da família da sala: a de quem abriu o jogo de outro autor, ou a do autor. */
export function roomFamilyAccountOf(row: {
  openerAccountId: string | null
  authorAccountId: string
}): string {
  return (row.openerAccountId ?? row.authorAccountId).toLowerCase()
}
