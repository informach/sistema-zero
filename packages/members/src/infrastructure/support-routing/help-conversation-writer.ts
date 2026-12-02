import { eq } from 'drizzle-orm'
import type { TeacherThreadsService } from '../../application/teacher-threads/teacher-threads.service'
import type { HelpConversationWriter } from '../../domain/ports/support-routing.port'
import { helpErrors } from '../../domain/support-routing/support-route'
import type { Database } from '../persistence/drizzle/db'
import { teacherMessages } from '../persistence/drizzle/schema'

/**
 * Grava o recado pelo núcleo de recados existente (consumido, não editado). A mensagem tem id
 * determinístico: se uma tentativa anterior já a gravou e caiu antes de marcar o pedido, a nova
 * tentativa reaproveita a mesma conversa em vez de abrir outra (o recado geral sempre abriria).
 * Quando a migração das conversas trocar o núcleo, só este adaptador muda.
 */
export function createHelpConversationWriter(deps: {
  db: Database
  threads: Pick<TeacherThreadsService, 'studentPostByContext'>
}): HelpConversationWriter {
  return {
    async post(request) {
      const [existing] = await deps.db
        .select({ threadId: teacherMessages.threadId })
        .from(teacherMessages)
        .where(eq(teacherMessages.id, request.messageId))
        .limit(1)
      if (existing) return existing.threadId
      if (request.body === null) throw helpErrors.state()
      const { delivery } = request
      return deps.threads.studentPostByContext({
        userId: request.profileId,
        accountId: request.accountId,
        audience: delivery.audience,
        contextType: delivery.contextType,
        contextRef: delivery.contextRef,
        courseId: delivery.courseId,
        lessonId: delivery.lessonId,
        title: delivery.title,
        authorName: null,
        body: request.body,
        spoken: request.spoken,
        dedupeId: request.messageId,
        ...(delivery.helpContext ? { helpContext: delivery.helpContext } : {}),
      })
    },
  }
}
