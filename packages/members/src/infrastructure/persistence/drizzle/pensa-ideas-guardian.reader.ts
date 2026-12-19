import { and, desc, eq, inArray, isNull, sql } from 'drizzle-orm'
import type {
  GuardianCreationFile,
  GuardianCreationRow,
  GuardianPensaIdeaDocument,
  GuardianPensaIdeasReader,
  GuardianReadableTool,
} from '../../../domain/ports/guardian-creations.port'
import { creationSubjectGenerations } from './creation-subject-generation.schema'
import type { Database } from './db'
import { openLearnerProfile } from './guardian-creations.repository'
import { withPrivateLearningStorage } from './private-learning-storage'
import { pensaBoards } from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]

const ideaColumns = {
  itemId: pensaBoards.id,
  name: pensaBoards.title,
  itemUpdatedAt: pensaBoards.updatedAt,
  thumb: pensaBoards.thumb,
}

/**
 * A ideia como as criações: o Pensa não tem tipo, formato nem tamanho guardados (o tamanho do
 * documento custaria ler o JSON inteiro de cada quadro; a baixa traz o documento).
 */
function row(idea: {
  itemId: string
  name: string
  itemUpdatedAt: Date
  thumb: string | null
}): GuardianCreationRow {
  return { ...idea, kind: 'pensa', bytes: 0, formatVersion: 1 }
}

/**
 * As ideias do Pensa da criança para o responsável (galeria do Pensa da Faísca, 19/12/2026). Os
 * quadros moram em `pensa_boards`, fora das criações: este leitor lê os vivos (sem `deleted_at`) do
 * perfil na GERAÇÃO ATUAL do sujeito, a mesma seleção que o Pensa faz na sessão da criança
 * (`subject_generation` = o nascimento do perfil no Auth, ancorado em
 * `creation_subject_generations` na admissão). Sem a âncora, nenhuma ideia (fecha). Numa
 * transação só de leitura, REPEATABLE READ, com o perfil cercado, excluído ou com as criações
 * fechadas recusado como "não encontrado" (`openLearnerProfile`, o mesmo das criações). Nunca grava.
 */
export class DrizzlePensaIdeasGuardianReader implements GuardianPensaIdeasReader {
  constructor(private readonly db: Database) {}

  private read<T>(
    profileId: string,
    empty: T,
    work: (tx: Tx, where: ReturnType<typeof and>) => Promise<T>,
  ) {
    return withPrivateLearningStorage(() =>
      this.db.transaction(
        async (tx) => {
          await openLearnerProfile(tx, profileId)
          const [anchor] = await tx
            .select({
              generation: sql<string>`to_char(${creationSubjectGenerations.authCreatedAt} at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
            })
            .from(creationSubjectGenerations)
            .where(
              and(
                eq(creationSubjectGenerations.subjectKind, 'learner_profile'),
                eq(creationSubjectGenerations.subjectId, profileId),
              ),
            )
            .limit(1)
          if (!anchor?.generation) return empty
          return work(
            tx,
            and(
              eq(pensaBoards.subjectKind, 'learner_profile'),
              eq(pensaBoards.subjectId, profileId),
              eq(pensaBoards.subjectGeneration, anchor.generation),
              isNull(pensaBoards.deletedAt),
            ),
          )
        },
        { isolationLevel: 'repeatable read', accessMode: 'read only' },
      ),
    )
  }

  list(profileId: string, tool: GuardianReadableTool, limit: number) {
    if (tool !== 'pensa') return Promise.resolve([] as GuardianCreationRow[])
    return this.read(profileId, [] as GuardianCreationRow[], async (tx, where) =>
      (
        await tx
          .select(ideaColumns)
          .from(pensaBoards)
          .where(where)
          .orderBy(desc(pensaBoards.updatedAt), desc(pensaBoards.id))
          .limit(limit)
      ).map(row),
    )
  }

  items(profileId: string, tool: GuardianReadableTool, itemIds: readonly string[]) {
    const ids = itemIds.filter(isBoardId).map((id) => id.toLowerCase())
    if (tool !== 'pensa' || ids.length === 0) return Promise.resolve([] as GuardianCreationRow[])
    return this.read(profileId, [] as GuardianCreationRow[], async (tx, where) =>
      (
        await tx
          .select(ideaColumns)
          .from(pensaBoards)
          .where(and(where, inArray(pensaBoards.id, ids)))
          .orderBy(desc(pensaBoards.updatedAt), desc(pensaBoards.id))
      ).map(row),
    )
  }

  item(profileId: string, tool: GuardianReadableTool, itemId: string) {
    if (tool !== 'pensa' || !isBoardId(itemId))
      return Promise.resolve(null as GuardianCreationFile | null)
    return this.read(profileId, null as GuardianCreationFile | null, async (tx, where) => {
      const [idea] = await tx
        .select(ideaColumns)
        .from(pensaBoards)
        .where(and(where, eq(pensaBoards.id, itemId.toLowerCase())))
        .limit(1)
      // A baixa do Pensa é a do documento (`document`), não a de um arquivo guardado.
      return idea ? { ...row(idea), storageRef: '', partCount: 0 } : null
    })
  }

  document(profileId: string, boardId: string) {
    if (!isBoardId(boardId)) return Promise.resolve(null as GuardianPensaIdeaDocument | null)
    return this.read(profileId, null as GuardianPensaIdeaDocument | null, async (tx, where) => {
      const [idea] = await tx
        .select({
          id: pensaBoards.id,
          title: pensaBoards.title,
          updatedAt: pensaBoards.updatedAt,
          document: pensaBoards.document,
        })
        .from(pensaBoards)
        .where(and(where, eq(pensaBoards.id, boardId.toLowerCase())))
        .limit(1)
      return idea ?? null
    })
  }
}

/** O id de um quadro é um UUID (a coluna recusaria outro texto com erro). */
function isBoardId(id: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)
}
