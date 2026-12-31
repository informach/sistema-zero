import 'server-only'
import { activeIdeaSchema } from '@sistemazero/core/creation-ideas'
import { gatewayFetchReadonly } from './gateway'

export async function readIdeas() {
  try {
    const response = await gatewayFetchReadonly<unknown>('/members/parents/creation-ideas', {
      method: 'GET',
      signal: AbortSignal.timeout(5000),
    })
    if (response.status !== 200) return null
    const list = activeIdeaSchema.array().safeParse(response.body)
    return list.success ? list.data : null
  } catch {
    // Não recuperar aqui um catálogo antigo. A equipe pode ter retirado sugestões.
    return null
  }
}
