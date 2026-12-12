import 'server-only'
import { ActivityInteractionStateSchema } from '@sistemazero/core/activity-interactions'
import { evaluateActivityInteraction } from '@sistemazero/core/activity-interactions/evaluate'
import {
  ActivityDraftViewSchema,
  ActivityPublicationContentSchema,
  toLearnerActivityContent,
} from '@sistemazero/core/activity-library'
import { readJsonBodyWithLimit } from '@sistemazero/core/http'
import { z } from 'zod'
import type { ActivityTryView } from '@/lib/activity-try'

type ReadDraft = (id: string) => Promise<{ status: number; body: unknown }>
const command = z.strictObject({
  expectedVersion: z.number().int().positive(),
  variantId: z.uuid(),
  stepId: z.uuid(),
  state: ActivityInteractionStateSchema,
})
const response = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { 'cache-control': 'private, no-store' } })
const refused = (status: number, message: string) =>
  response({ error: { code: 'ACTIVITY_TEST_REFUSED', message } }, status)

/** Somente teste da equipe: nenhuma dependência de escrita ou de tentativa é recebida. */
export function createActivityTryHandlers(readDraft: ReadDraft) {
  async function load(id: string) {
    if (!z.uuid().safeParse(id).success) return refused(404, 'Atividade não encontrada.')
    const result = await readDraft(id)
    if (result.status >= 400) return response(result.body, result.status)
    const parsed = ActivityDraftViewSchema.safeParse(result.body)
    if (!parsed.success || parsed.data.id !== id)
      return refused(502, 'O rascunho veio fora do contrato.')
    if (parsed.data.state !== 'active') return refused(409, 'Este rascunho está arquivado.')
    const content = ActivityPublicationContentSchema.safeParse(parsed.data.content)
    if (!content.success) return refused(422, 'Complete o rascunho antes de testar.')
    return { draft: parsed.data, content: content.data }
  }
  return {
    async GET(id: string) {
      const loaded = await load(id)
      if (loaded instanceof Response) return loaded
      const variants = loaded.content.variants
        .filter((v) => v.modality === 'interactive')
        .map((v) => toLearnerActivityContent(loaded.content, v.id))
        .filter((v) => v !== null)
      if (!variants.length)
        return refused(
          422,
          'Esta atividade usa um projeto de criação; abra o editor correspondente.',
        )
      const body: ActivityTryView = {
        draftId: id,
        version: loaded.draft.version,
        title: loaded.content.title,
        libraryId: loaded.draft.libraryId,
        variants,
      }
      return response(body)
    },
    async POST(id: string, request: Request) {
      const loaded = await load(id)
      if (loaded instanceof Response) return loaded
      let input: z.infer<typeof command>
      try {
        input = command.parse(await readJsonBodyWithLimit(request, 128 * 1024, request.signal))
      } catch {
        return refused(400, 'Confira a resposta e tente novamente.')
      }
      if (loaded.draft.version !== input.expectedVersion)
        return refused(409, 'O rascunho mudou. Reabra o teste para usar a versão atual.')
      const variant = loaded.content.variants.find(
        (v) => v.id === input.variantId && v.modality === 'interactive',
      )
      const step = variant?.steps.find((s) => s.id === input.stepId)
      if (!step || step.workspace.kind !== 'interactive')
        return refused(404, 'Etapa interativa não encontrada nesta variante.')
      try {
        return response(evaluateActivityInteraction(step.workspace.interaction, input.state))
      } catch {
        return refused(400, 'A resposta não pertence a esta etapa. Confira os campos.')
      }
    },
  }
}
