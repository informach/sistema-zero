import 'server-only'
import { attentionItems } from '@/app/(app)/minha-familia/_components/attention-list'
import {
  parentDirectoryEnrichmentTargets,
  parentDirectoryGroups,
} from '@/app/(app)/minha-familia/parent-directory-presentation'
import {
  consentDecisions,
  guardianDecisions,
  muralDecisions,
  type PendingChild,
  type PendingDecision,
  type PendingDecisions,
} from '@/lib/pending-decisions'
import { listFamilyGrantsReadonly } from '@/server/family-access'
import { readFrameChildren } from '@/server/family-children'
import {
  familyConsentChanges,
  guardianManagement,
  parentMuralPedidos,
} from '@/server/guardian-management'
import { readParentLearnerDirectory } from '@/server/parent-learner-directory'
import { getSession } from '@/server/session'

/** Os aparelhos de cada filho que pedem uma decisão, na frase da área da família. */
export async function aparelhosPendentes(
  children: readonly PendingChild[],
): Promise<Extract<PendingDecision, { kind: 'aparelho' }>[]> {
  const directory = await readParentLearnerDirectory()
  if (directory.kind !== 'ok') return []
  const { legacy, guarded } = parentDirectoryGroups(directory.value)
  const { grantIds } = parentDirectoryEnrichmentTargets(legacy, guarded)
  if (!grantIds.length) return []
  const access = await listFamilyGrantsReadonly(grantIds)
  const comAcesso = children.filter((child) => grantIds.includes(child.id))
  return attentionItems(comAcesso, access).map((item) => ({
    kind: 'aparelho' as const,
    profileId: item.profile.id,
    name: item.profile.name,
    title: item.title,
    action: item.action,
  }))
}

/** Uma rota BFF da criança (`/api/familia/children/:id/...`), chamada aqui mesmo. */
export type RotaDaCrianca = (
  request: Request,
  context: { params: Promise<{ id: string }> },
) => Response | Promise<Response>

/**
 * Chama a rota da criança aqui mesmo, com a mesma sessão do documento: a guarda e a recusa são as
 * da rota (o Auth e o members decidem). O que falha (recusa, rede, corpo que não é JSON) vira
 * `null`: quem chama decide se some ou se diz que não carregou. Usado também pelo Início
 * (`server/home.ts`).
 */
export async function lerRota(
  request: Request,
  handler: RotaDaCrianca,
  child: Pick<PendingChild, 'id'>,
  caminho: string,
): Promise<unknown> {
  const url = new URL(
    `/api/familia/children/${encodeURIComponent(child.id)}/${caminho}`,
    request.url,
  )
  const response = await Promise.resolve()
    .then(() =>
      handler(new Request(url, { headers: request.headers, signal: request.signal }), {
        params: Promise.resolve({ id: child.id }),
      }),
    )
    .catch(() => null)
  if (!response?.ok) return null
  return response.json().catch(() => null)
}

/**
 * As decisões que esperam pela pessoa, de todas as crianças: aparelhos, pedidos do Mural,
 * autorizações que mudaram e quem aceitou acompanhar. Lido pelo menu (o número em "Minha família")
 * e pelo Início.
 */
export async function readPendingDecisions(request: Request): Promise<PendingDecisions | null> {
  const session = await getSession()
  const frame = await readFrameChildren(session, { includeBands: false }).catch(() => null)
  // O menu continua disponível quando o diretório falha. Nesse caso o cliente conserva
  // a última contagem em vez de trocar pendências reais por um zero inventado.
  if (!frame || (frame.temCrianca && !frame.criancas.length)) return null
  const { criancas } = frame
  if (criancas.length === 0) return { count: 0, items: [] }
  const children = criancas.map((child) => ({ id: child.id, name: child.name }))
  const now = Date.now()
  const [aparelhos, ...porFilho] = await Promise.all([
    aparelhosPendentes(children).catch(() => []),
    ...children.map(async (child) => {
      const [mural, consents, guardians] = await Promise.all([
        lerRota(request, parentMuralPedidos.lista.GET, child, 'mural-pedidos'),
        lerRota(request, familyConsentChanges.GET, child, 'consents/changes'),
        lerRota(request, guardianManagement.management.GET, child, 'guardians?limit=50'),
      ])
      return [
        ...muralDecisions(child, mural),
        ...consentDecisions(child, consents),
        ...guardianDecisions(child, guardians, now),
      ]
    }),
  ])
  const items = [...aparelhos, ...porFilho.flat()]
  return { count: items.length, items }
}
