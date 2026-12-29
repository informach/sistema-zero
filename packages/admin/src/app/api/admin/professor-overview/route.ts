import { NextResponse } from 'next/server'
import { hydrateConversationIdentities } from '@/server/conversation-identities'
import { listPending } from '@/server/hub'
import { listAllStudioSubmissions, resolveSubmissionIdentities } from '@/server/studio-submissions'
import { getTeacherThreadsUnreadCount, listTeacherThreads } from '@/server/teacher-threads'

/**
 * Visão consolidada da Sala do Professor (Home + badges da sidebar): contagens de
 * pendências + os últimos itens recebidos, numa IDA só (fan-out em paralelo pelo
 * gateway). Cada fonte é BEST-EFFORT — upstream fora → `null` naquele count (a UI
 * mostra "—"), nunca 502 no todo. Sem cache no servidor: o count de recados é POR
 * STAFF (cache por processo vazaria entre operadores); o TTL vive no client
 * (`professor-counts-store`, 60s).
 */
export async function GET(req: Request) {
  // `?platform=` = seletor global do painel: todas as filas respeitam a
  // plataforma ativa, inclusive a moderação.
  const platformParam = new URL(req.url).searchParams.get('platform')
  const audience = platformParam === 'kids' || platformParam === 'adult' ? platformParam : undefined

  const [submissions, threads, threadsUnread, moderation] = await Promise.all([
    // `total` da fila com status=pending = entregas pendentes; os 5 itens = recentes.
    listAllStudioSubmissions({ status: 'pending', limit: 5, audience }),
    listTeacherThreads({ unread: true, limit: 5, audience }),
    getTeacherThreadsUnreadCount(audience),
    listPending({ audience, limit: 1 }),
  ])

  const counts = {
    pendingSubmissions:
      submissions.status === 200 && submissions.body ? submissions.body.total : null,
    unreadThreads:
      threadsUnread.status === 200 && threadsUnread.body ? threadsUnread.body.count : null,
    moderationPending: moderation.status === 200 && moderation.body ? moderation.body.total : null,
    // O histórico está sob proteção no Hub. Não sondar a cada navegação do painel
    // nem apresentar a ausência de contagem como zero denúncias.
    openReports: null,
  }

  // Últimos recebidos (5 entregas pendentes + 5 recados não-lidos), com identidade
  // hidratada do auth — o mesmo helper das filas (lote único, sem N+1).
  const rawSubmissions =
    submissions.status === 200 && Array.isArray(submissions.body?.items)
      ? submissions.body.items
      : []
  const rawThreads =
    threads.status === 200 && Array.isArray(threads.body?.threads) ? threads.body.threads : []
  const [identityOf, hydratedThreads] = await Promise.all([
    resolveSubmissionIdentities(rawSubmissions),
    hydrateConversationIdentities(rawThreads),
  ])

  return NextResponse.json(
    {
      counts,
      recent: {
        submissions: rawSubmissions.map((s) => ({ ...s, ...identityOf(s) })),
        threads: hydratedThreads,
      },
    },
    { status: 200 },
  )
}
