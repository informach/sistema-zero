import 'server-only'
import { type PensaOpenQuestion, PensaOpenQuestionSchema } from '@sistemazero/core/pensa'
import { cache } from 'react'
import { shell } from './shell-context'

/**
 * As dúvidas em aberto dos quadros do Pensa (registros do tipo Dúvida sem "resolvida"): o "Para
 * retomar" do Início e as etiquetas do Criar no Arquiteto. Best-effort: sem resposta, lista vazia.
 */
export const getPensaOpenQuestions = cache(async (): Promise<PensaOpenQuestion[]> => {
  const result = await shell.gateway
    .gatewayFetchReadonly('/members/pensa/boards/open-questions', { timeoutMs: 1500 })
    .catch(() => null)
  const parsed = PensaOpenQuestionSchema.array().safeParse(
    result?.status === 200 ? result.body : null,
  )
  return parsed.success ? parsed.data : []
})
