import { ValidationError } from '@sistemazero/core/errors'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import {
  ConversationMessageBodySchema,
  type LearningConversationCursor,
  LearningConversationCursorSchema,
} from '../../domain/conversations/learning-conversation'
import { ContentNotFoundError } from '../../domain/course/course.errors'
import type { LiveActor } from '../../domain/ports/live-repository.port'
import type {
  SchoolWorkshopHelpConversationRecord,
  SchoolWorkshopHelpConversations,
} from '../../domain/ports/school-workshop-help.port'
import type { LiveSchoolHelpCohort } from '../live/live.service'

/** A parte do serviço das oficinas que decide o que a educadora da escola vê (E-7). */
export interface SchoolWorkshopHelpScope {
  schoolHelpCohorts(actor: LiveActor): Promise<LiveSchoolHelpCohort[]>
  schoolHelpCohortOf(actor: LiveActor, occurrenceId: string): Promise<LiveSchoolHelpCohort | null>
}

/** O corpo da resposta: o id do recado (repetir é seguro) e o texto. Campo estranho = 400. */
export const SchoolWorkshopHelpReplySchema = z.strictObject({
  id: IdentityUuidSchema,
  body: ConversationMessageBodySchema,
})

export interface SchoolWorkshopHelpItem {
  id: string
  title: string
  workshopTitle: string
  learnerName: string
  workflowStatus: string
  lastMessageAt: string
  unread: boolean
}

const notFound = () => new ContentNotFoundError('Conversa não encontrada.')

/**
 * E-7, oficinas da escola: o "Preciso de ajuda" que a criança pede no encontro chega também à
 * educadora da escola, no app Escola. A conversa continua sendo da criança (o responsável a lê nos
 * Recados do Família, e a equipe do Sistema Zero, na Caixa da equipe). Só vê e responde quem pode
 * conduzir ou ajudar naquela turma AGORA (escopo vigente e a delegação confirmada no serviço das
 * escolas), conferido a cada pedido, e só as conversas das crianças da turma.
 */
export class SchoolWorkshopHelpService {
  constructor(
    private readonly deps: {
      live: SchoolWorkshopHelpScope
      conversations: SchoolWorkshopHelpConversations
    },
  ) {}

  async list(actor: LiveActor): Promise<{ conversations: SchoolWorkshopHelpItem[] }> {
    const cohorts = await this.deps.live.schoolHelpCohorts(actor)
    const byOccurrence = new Map<string, LiveSchoolHelpCohort>()
    for (const cohort of cohorts)
      for (const occurrenceId of cohort.occurrenceIds) byOccurrence.set(occurrenceId, cohort)
    if (!byOccurrence.size) return { conversations: [] }
    const rows = await this.deps.conversations.list([...byOccurrence.keys()], actor.id)
    return {
      conversations: rows.flatMap((row) => {
        const cohort = byOccurrence.get(row.occurrenceId)
        const learnerName = cohort?.learners[row.profileId]
        return cohort && learnerName ? [item(row, cohort, learnerName)] : []
      }),
    }
  }

  async conversation(actor: LiveActor, conversationId: string, before?: string) {
    const { cohort, learnerName } = await this.authorize(actor, conversationId)
    const cursor = parseCursor(before)
    const found = await this.deps.conversations.read(conversationId, actor.id, cursor)
    return {
      conversation: item(found.conversation, cohort, learnerName),
      messages: found.messages.map((message) => ({
        id: message.id,
        authorRole: message.authorRole,
        authorName: message.authorName,
        mine: message.authorId === actor.id,
        body: message.body,
        spoken: message.spoken,
        createdAt: message.createdAt.toISOString(),
      })),
      nextCursor: found.nextCursor,
    }
  }

  async reply(actor: LiveActor, conversationId: string, input: unknown) {
    const parsed = SchoolWorkshopHelpReplySchema.safeParse(input)
    if (!parsed.success) throw new ValidationError('Escreva a resposta, de 1 a 8.000 caracteres.')
    await this.authorize(actor, conversationId)
    return this.deps.conversations.reply(actor.id, {
      id: parsed.data.id,
      conversationId,
      body: parsed.data.body,
      authorName: actor.name.trim().slice(0, 200) || null,
    })
  }

  async markRead(actor: LiveActor, conversationId: string) {
    await this.authorize(actor, conversationId)
    await this.deps.conversations.markRead(conversationId, actor.id)
    return { read: true }
  }

  /** A conversa é de oficina, o encontro é de uma turma que a educadora pode ver agora e a criança é dessa turma. */
  private async authorize(actor: LiveActor, conversationId: string) {
    if (!IdentityUuidSchema.safeParse(conversationId).success) throw notFound()
    const origin = await this.deps.conversations.origin(conversationId)
    if (!origin) throw notFound()
    const cohort = await this.deps.live.schoolHelpCohortOf(actor, origin.occurrenceId)
    const learnerName = cohort?.learners[origin.profileId]
    if (!cohort || !learnerName) throw notFound()
    return { cohort, learnerName }
  }
}

function item(
  row: SchoolWorkshopHelpConversationRecord,
  cohort: LiveSchoolHelpCohort,
  learnerName: string,
): SchoolWorkshopHelpItem {
  return {
    id: row.id,
    title: row.title,
    workshopTitle: cohort.title,
    learnerName,
    workflowStatus: row.workflowStatus,
    lastMessageAt: row.lastMessageAt.toISOString(),
    unread: row.unread,
  }
}

function parseCursor(before: string | undefined): LearningConversationCursor | undefined {
  if (before === undefined) return undefined
  const parsed = /^\d{1,10}$/.test(before)
    ? LearningConversationCursorSchema.safeParse({ sequence: Number(before) })
    : null
  if (!parsed?.success) throw new ValidationError('Página inválida.')
  return parsed.data
}
