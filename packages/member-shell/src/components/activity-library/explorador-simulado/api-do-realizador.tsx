// `.tsx` por causa do export `./components/*` do pacote (como o `modelo.tsx`).
import {
  type AssessmentShareLink,
  type AssessmentShareLinkCreated,
  AssessmentShareLinkCreatedSchema,
  type AssessmentShareLinkLevel,
  AssessmentShareLinksSchema,
  type RealizadorOwnSummary,
  RealizadorOwnSummarySchema,
  type RealizadorPlacement,
  type RealizadorPlacementInput,
  RealizadorPlacementSchema,
} from '@sistemazero/core/activity-learning'
import { sessionFetch } from '../../../lib/session-fetch'

/**
 * O que o Realizador guarda à parte da resposta, pela rota da pessoa (`/api/bibliotecas` no Kids):
 * o resumo da prova encerrada e os links dele para quem acompanha, e a sondagem. As telas recebem
 * isto pronto (os testes passam um falso).
 */

type Buscar = (url: string, init?: RequestInit) => Promise<Response>

/** Por que o link não saiu: o limite de 5 vivos ou a rede. */
export class ErroDoLink extends Error {
  constructor(readonly motivo: 'limite' | 'rede') {
    super(motivo === 'limite' ? 'Links demais.' : 'Sem conexão.')
  }
}

export type ResumoDoSimulado = Readonly<{
  ler: () => Promise<RealizadorOwnSummary>
  /** Os links vivos (sem o token). */
  links: () => Promise<readonly AssessmentShareLink[]>
  /** Gera um link com o nível; o token só vem aqui. */
  criarLink: (level: AssessmentShareLinkLevel) => Promise<AssessmentShareLinkCreated>
  desfazerLink: (linkId: string) => Promise<void>
}>

async function corpo(resposta: Response): Promise<unknown> {
  return (await resposta.json().catch(() => null)) as unknown
}

export function resumoDoSimulado({
  base,
  attemptId,
  buscar = sessionFetch,
}: Readonly<{ base: string; attemptId: string; buscar?: Buscar }>): ResumoDoSimulado {
  const raiz = `${base}/tentativas/${encodeURIComponent(attemptId)}`
  return {
    ler: async () => {
      const resposta = await buscar(`${raiz}/resumo`, { cache: 'no-store' })
      if (!resposta.ok) throw new Error('Resumo indisponível.')
      return RealizadorOwnSummarySchema.parse(await corpo(resposta))
    },
    links: async () => {
      const resposta = await buscar(`${raiz}/links`, { cache: 'no-store' })
      if (!resposta.ok) throw new Error('Links indisponíveis.')
      return AssessmentShareLinksSchema.parse(await corpo(resposta)).links
    },
    criarLink: async (level) => {
      const resposta = await buscar(`${raiz}/links`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ level }),
      }).catch(() => null)
      if (resposta?.status === 409) throw new ErroDoLink('limite')
      if (!resposta?.ok) throw new ErroDoLink('rede')
      const lido = AssessmentShareLinkCreatedSchema.safeParse(await corpo(resposta))
      if (!lido.success) throw new ErroDoLink('rede')
      return lido.data
    },
    desfazerLink: async (linkId) => {
      const resposta = await buscar(`${raiz}/links/${encodeURIComponent(linkId)}`, {
        method: 'DELETE',
      })
      // Já desfeito ou vencido (404): para a tela, desfeito.
      if (!resposta.ok && resposta.status !== 404) throw new Error('Não deu para desfazer.')
    },
  }
}

export type SondagemDoRealizador = Readonly<{
  /** A sondagem guardada; null = nunca fez. */
  ler: () => Promise<RealizadorPlacement | null>
  gravar: (input: RealizadorPlacementInput) => Promise<RealizadorPlacement>
}>

export function sondagemDoRealizador({
  base,
  buscar = sessionFetch,
}: Readonly<{ base: string; buscar?: Buscar }>): SondagemDoRealizador {
  const url = `${base}/realizador/sondagem`
  return {
    ler: async () => {
      const resposta = await buscar(url, { cache: 'no-store' })
      if (resposta.status === 404) return null
      if (!resposta.ok) throw new Error('Sondagem indisponível.')
      return RealizadorPlacementSchema.parse(await corpo(resposta))
    },
    gravar: async (input) => {
      const resposta = await buscar(url, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(input),
      })
      if (!resposta.ok) throw new Error('Não deu para guardar a sondagem.')
      return RealizadorPlacementSchema.parse(await corpo(resposta))
    },
  }
}
