import { InvalidStateTransitionError, ValidationError } from '@sistemazero/core/errors'
import { pensaHasContent } from '@sistemazero/core/pedagogical-events'
import {
  PensaBoardDocumentSchema,
  type PensaBoardSave,
  PensaBoardSaveSchema,
  type PensaBoardView,
  type PensaOpenQuestion,
  pensaBoardPlanSummary,
  pensaBoardThumb,
  pensaFaiscaSummary,
  pensaOpenQuestions,
} from '@sistemazero/core/pensa'
import { sha256Hex } from '@sistemazero/core/security'
import { and, desc, eq, isNull, sql } from 'drizzle-orm'
import type { LearningCreationContext } from '../../../domain/creations/learning-creation-context'
import { PensaProjectError } from '../../../domain/pensa/project.errors'
import type { PensaBoardRepository } from '../../../domain/ports/pensa-board-repository.port'
import { canonicalJson } from '../../../domain/shared/stable-json'
import type { Database } from './db'
import { withLearningStorageRead, withLearningStorageWrite } from './learning-storage-context'
import { recordPedagogicalCreationEvent } from './pedagogical-creation-events'
import { pensaBoards, pensaBoardVersions } from './schema'

function scope(context: LearningCreationContext) {
  const who = context.identity
  return and(
    eq(pensaBoards.subjectKind, who.kind),
    eq(pensaBoards.subjectId, who.kind === 'adult_account' ? who.accountId : who.profileId),
    eq(pensaBoards.subjectGeneration, context.authCreatedAtUTC6),
  )
}
function view(row: {
  id: string
  revision: number
  updatedAt: Date
  document: unknown
}): PensaBoardView {
  return {
    id: row.id,
    revision: row.revision,
    updatedAt: row.updatedAt.toISOString(),
    document: PensaBoardDocumentSchema.parse(row.document),
  }
}
/**
 * A miniatura e o resumo da Faísca guardados ao salvar. A capa que o aparelho desenhou
 * (`cover`, galeria do Pensa da Faísca, 19/12/2026) vale só no quadro da Faísca (o resumo não
 * nulo); senão, e sem capa, a miniatura desenhada do documento (`pensaBoardThumb`).
 */
export function pensaBoardSavedLook(input: PensaBoardSave) {
  const faisca = pensaFaiscaSummary(input.document)
  return {
    thumb: input.cover && faisca !== null ? input.cover : pensaBoardThumb(input.document),
    faisca,
  }
}
export class DrizzlePensaBoardRepository implements PensaBoardRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}
  list(context: LearningCreationContext) {
    return withLearningStorageRead(
      this.db,
      context.storage,
      this.clock,
      async (tx, _who, budget) => {
        context.assertCurrent()
        await budget()
        const rows = await tx
          .select({
            id: pensaBoards.id,
            title: pensaBoards.title,
            revision: pensaBoards.revision,
            updatedAt: pensaBoards.updatedAt,
            thumb: pensaBoards.thumb,
            faisca: pensaBoards.faisca,
            // O plano do Família e a contagem dos cartões (17/12/2026): lidos do documento, sem
            // coluna nova. O resumo sai da régua do core.
            plan: sql<unknown>`${pensaBoards.document}->'plan'`,
            cards: sql<number>`coalesce(jsonb_array_length(${pensaBoards.document}->'nodes'), 0)::int`,
          })
          .from(pensaBoards)
          .where(and(scope(context), isNull(pensaBoards.deletedAt)))
          .orderBy(desc(pensaBoards.updatedAt))
          .limit(100)
        context.assertCurrent()
        return rows.map(({ plan, ...row }) => ({
          ...row,
          updatedAt: row.updatedAt.toISOString(),
          plan: pensaBoardPlanSummary(plan),
        }))
      },
    )
  }
  /**
   * As dúvidas em aberto: só os registros do tipo Dúvida saem do banco (jsonpath), dos 100
   * quadros mais recentes; o filtro de `resolved` e o teto ficam na regra do core.
   */
  openQuestions(context: LearningCreationContext): Promise<PensaOpenQuestion[]> {
    return withLearningStorageRead(
      this.db,
      context.storage,
      this.clock,
      async (tx, _who, budget) => {
        context.assertCurrent()
        await budget()
        const rows = await tx
          .select({
            id: pensaBoards.id,
            title: pensaBoards.title,
            updatedAt: pensaBoards.updatedAt,
            nodes: sql<unknown>`jsonb_path_query_array(${pensaBoards.document}, '$.nodes[*] ? (@.role == "question")')`,
          })
          .from(pensaBoards)
          .where(and(scope(context), isNull(pensaBoards.deletedAt)))
          .orderBy(desc(pensaBoards.updatedAt))
          .limit(100)
        context.assertCurrent()
        return pensaOpenQuestions(
          rows.map((row) => ({
            id: row.id,
            title: row.title,
            updatedAt: row.updatedAt.toISOString(),
            nodes: Array.isArray(row.nodes) ? row.nodes : [],
          })),
        )
      },
    )
  }
  get(context: LearningCreationContext, id: string) {
    return withLearningStorageRead(
      this.db,
      context.storage,
      this.clock,
      async (tx, _who, budget) => {
        context.assertCurrent()
        await budget()
        const [row] = await tx
          .select()
          .from(pensaBoards)
          .where(and(scope(context), eq(pensaBoards.id, id), isNull(pensaBoards.deletedAt)))
        if (!row) throw new PensaProjectError('PROJECT_GONE', 'Este quadro não está disponível.')
        context.assertCurrent()
        return view(row)
      },
    )
  }
  history(context: LearningCreationContext, id: string) {
    return withLearningStorageRead(
      this.db,
      context.storage,
      this.clock,
      async (tx, _who, budget) => {
        context.assertCurrent()
        await budget()
        const rows = await tx
          .select({
            id: pensaBoards.id,
            revision: pensaBoardVersions.revision,
            updatedAt: pensaBoardVersions.createdAt,
            title: sql<string>`${pensaBoardVersions.document}->>'title'`,
            nodeCount: sql<number>`jsonb_array_length(${pensaBoardVersions.document}->'nodes')`,
            linkCount: sql<number>`jsonb_array_length(${pensaBoardVersions.document}->'links')`,
          })
          .from(pensaBoardVersions)
          .innerJoin(pensaBoards, eq(pensaBoards.id, pensaBoardVersions.boardId))
          .where(and(scope(context), eq(pensaBoards.id, id), isNull(pensaBoards.deletedAt)))
          .orderBy(desc(pensaBoardVersions.revision))
          .limit(20)
        if (!rows.length)
          throw new PensaProjectError('PROJECT_GONE', 'Este quadro não está disponível.')
        context.assertCurrent()
        return rows.map((row) => ({ ...row, updatedAt: row.updatedAt.toISOString() }))
      },
    )
  }
  version(context: LearningCreationContext, id: string, revision: number) {
    return withLearningStorageRead(
      this.db,
      context.storage,
      this.clock,
      async (tx, _who, budget) => {
        context.assertCurrent()
        await budget()
        const [row] = await tx
          .select({
            id: pensaBoards.id,
            revision: pensaBoardVersions.revision,
            document: pensaBoardVersions.document,
            updatedAt: pensaBoardVersions.createdAt,
          })
          .from(pensaBoardVersions)
          .innerJoin(pensaBoards, eq(pensaBoards.id, pensaBoardVersions.boardId))
          .where(
            and(
              scope(context),
              eq(pensaBoards.id, id),
              isNull(pensaBoards.deletedAt),
              eq(pensaBoardVersions.revision, revision),
            ),
          )
        if (!row) throw new PensaProjectError('PROJECT_GONE', 'Esta versão não está disponível.')
        context.assertCurrent()
        return view(row)
      },
    )
  }
  save(context: LearningCreationContext, id: string, raw: PensaBoardSave) {
    const input = PensaBoardSaveSchema.parse(raw)
    return withLearningStorageWrite(
      this.db,
      context.storage,
      this.clock,
      async (tx, who, at, budget) => {
        context.assertCurrent()
        await budget()
        if (input.baseRevision === 0) {
          const [existing] = await tx
            .select({ id: pensaBoards.id })
            .from(pensaBoards)
            .where(and(scope(context), eq(pensaBoards.id, id)))
          await budget()
          const [usage] = await tx
            .select({ count: sql<number>`count(*)::int` })
            .from(pensaBoards)
            .where(and(scope(context), isNull(pensaBoards.deletedAt)))
          if (!existing && (usage?.count ?? 0) >= 100)
            throw new ValidationError('Você já tem 100 quadros. Apague um para criar outro.')
          await budget()
          await tx
            .insert(pensaBoards)
            .values({
              id,
              subjectKind: who.kind,
              subjectId: who.kind === 'adult_account' ? who.accountId : who.profileId,
              subjectGeneration: context.authCreatedAtUTC6,
              title: input.document.title,
              revision: 1,
              requestId: input.requestId,
              document: input.document,
              ...pensaBoardSavedLook(input),
              updatedAt: at,
            })
            .onConflictDoNothing()
        }
        await budget()
        const [head] = await tx
          .select()
          .from(pensaBoards)
          .where(and(scope(context), eq(pensaBoards.id, id)))
          .for('update')
        if (!head || head.deletedAt)
          throw new PensaProjectError('PROJECT_GONE', 'Este quadro não está disponível.')
        await budget()
        const [replay] = await tx
          .select()
          .from(pensaBoardVersions)
          .where(
            and(
              eq(pensaBoardVersions.boardId, id),
              eq(pensaBoardVersions.requestId, input.requestId),
            ),
          )
        if (replay) {
          if (
            replay.baseRevision !== input.baseRevision ||
            JSON.stringify(PensaBoardDocumentSchema.parse(replay.document)) !==
              JSON.stringify(input.document)
          )
            throw new InvalidStateTransitionError('Este pedido já foi usado para outra alteração.')
          return { board: view(head), conflict: head.revision !== replay.revision }
        }
        const first = input.baseRevision === 0 && head.requestId === input.requestId
        if (!first && head.revision !== input.baseRevision)
          return { board: view(head), conflict: true }
        const revision = first ? 1 : head.revision + 1
        await budget()
        const [saved] = await tx
          .update(pensaBoards)
          .set({
            title: input.document.title,
            document: input.document,
            // Marco C (C3b): a miniatura desenhada, gerada aqui do documento já conferido (ou a
            // capa da Faísca), e os lugares preenchidos do quadro da Faísca, para os selos.
            ...pensaBoardSavedLook(input),
            revision,
            requestId: input.requestId,
            updatedAt: at,
          })
          .where(eq(pensaBoards.id, id))
          .returning()
        if (!saved) throw new PensaProjectError('PROJECT_GONE', 'Este quadro não está disponível.')
        await budget()
        await tx.insert(pensaBoardVersions).values({
          boardId: id,
          revision,
          baseRevision: input.baseRevision,
          requestId: input.requestId,
          document: input.document,
          createdAt: at,
        })
        await budget()
        await tx.execute(
          sql`delete from ${pensaBoardVersions} where board_id=${id}::uuid and revision <= ${revision - 20}`,
        )
        context.assertCurrent()
        const hash = sha256Hex(canonicalJson(input.document))
        await recordPedagogicalCreationEvent(
          tx,
          context,
          {
            tool: 'pensa',
            itemId: id,
            revision,
            at,
            documentVersion: input.document.version,
            source: 'pensa_board',
            firstProjectSave: first,
            content: {
              version: 1,
              jsonSha256: hash,
              semanticSha256: hash,
              hasContent: pensaHasContent(input.document),
            },
          },
          budget,
        )
        return { board: view(saved), conflict: false }
      },
    )
  }
  delete(context: LearningCreationContext, id: string) {
    return withLearningStorageWrite(
      this.db,
      context.storage,
      this.clock,
      async (tx, _who, at, budget) => {
        context.assertCurrent()
        await budget()
        const [deleted] = await tx
          .update(pensaBoards)
          .set({
            deletedAt: at,
            document: { version: 1, title: 'Quadro apagado', nodes: [], links: [] },
            title: 'Quadro apagado',
            thumb: null,
          })
          .where(and(scope(context), eq(pensaBoards.id, id)))
          .returning({ id: pensaBoards.id })
        if (!deleted)
          throw new PensaProjectError('PROJECT_GONE', 'Este quadro não está disponível.')
        await budget()
        await tx.delete(pensaBoardVersions).where(eq(pensaBoardVersions.boardId, id))
        context.assertCurrent()
      },
    )
  }
}
