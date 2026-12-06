import {
  LearnerRemovalPurposeRequestSchema,
  LearnerRemovalPurposeSchema,
} from '@sistemazero/core/account-removal/learner'
import {
  type FonteDoProposito,
  PropositoIndisponivelError,
} from '../../application/exclusao-da-crianca'

/** Lê o propósito confirmado no Auth ANTES de qualquer transação (sem HTTP sob trava). */
export function criarFonteDoPropositoHttp(opcoes: {
  baseUrl: string
  tokenInterno: string
  prazoMs?: number
  fetchImpl?: (url: URL, init?: RequestInit) => Promise<Response>
}): FonteDoProposito {
  const url = new URL('/auth/internal/learner-removal-purpose', opcoes.baseUrl),
    enviar = opcoes.fetchImpl ?? fetch
  if (!['http:', 'https:'].includes(url.protocol))
    throw new Error('URL do propósito da exclusão inválida.')
  return {
    async ler(entrada) {
      const pedido = LearnerRemovalPurposeRequestSchema.parse(entrada)
      if (!opcoes.tokenInterno.trim()) throw new PropositoIndisponivelError()
      try {
        const resposta = await enviar(url, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-internal-token': opcoes.tokenInterno },
          body: JSON.stringify(pedido),
          signal: AbortSignal.timeout(opcoes.prazoMs ?? 2000),
        })
        if (resposta.status !== 200) throw new PropositoIndisponivelError()
        return LearnerRemovalPurposeSchema.parse(await resposta.json())
      } catch {
        throw new PropositoIndisponivelError()
      }
    },
  }
}
