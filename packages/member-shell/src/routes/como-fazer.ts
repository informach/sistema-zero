import 'server-only'
import { isHelpSlug } from '@sistemazero/core/help'
import { NextResponse } from 'next/server'
import type { MembersAudience } from '../server/clients'
import type { GatewayResponse } from '../server/gateway'

const responder = (corpo: unknown, status: number) =>
  NextResponse.json(corpo, { status, headers: { 'cache-control': 'private, no-store' } })

/**
 * O "Como fazer" lido pelo navegador (25/12/2026): a ajuda que abre ao lado do trabalho nas quatro
 * ferramentas. São as mesmas leituras das páginas, só do que está publicado; quem decide o acesso é
 * o gateway (`members-help-read`, qualquer conta ativa).
 */
export function createComoFazerRoutes({
  gateway,
  audience,
}: {
  gateway: { gatewayFetch: (path: string) => Promise<GatewayResponse> }
  audience: MembersAudience
}) {
  const base = `/members/${audience === 'adult' ? 'adult/' : ''}help/tutorials`
  const ler = async (caminho: string) => {
    try {
      const { status, body } = await gateway.gatewayFetch(caminho)
      return responder(body, status)
    } catch {
      return responder({ error: { code: 'HELP_UNAVAILABLE' } }, 503)
    }
  }
  return {
    comoFazerAssuntos: { GET: () => ler(base) },
    comoFazerAssunto: {
      GET: async (_req: Request, { params }: { params: Promise<{ slug: string }> }) => {
        const { slug } = await params
        return isHelpSlug(slug)
          ? ler(`${base}/${encodeURIComponent(slug)}`)
          : responder({ error: { code: 'NOT_FOUND' } }, 404)
      },
    },
  }
}
