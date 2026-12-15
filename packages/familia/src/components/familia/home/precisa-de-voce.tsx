'use client'

import { ParentConsentChangesSchema } from '@sistemazero/core/consents'
import { GuardianManagementViewSchema } from '@sistemazero/core/family-identity/guardian-management'
import { maskFamilyInvitationEmail } from '@sistemazero/core/family-membership/nickname'
import { PedidosMuralDoResponsavelSchema } from '@sistemazero/core/mural/pedidos'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { Image as ImageIcon, ShieldCheck, Tablet, UserRoundCheck } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { PURPOSE_LABELS } from '@/app/(app)/minha-familia/_components/consent-card'
import { childHref } from '@/app/(app)/minha-familia/parent-routes'

export interface AparelhoPendente {
  profileId: string
  /** A frase já pronta (`attentionItems` da área da família). */
  title: string
  action: string
}

interface PedidoPendente {
  profileId: string
  name: string
  titulo: string
}

interface AceitePendente {
  profileId: string
  name: string
  email: string
}

const SETE_DIAS = 7 * 24 * 60 * 60 * 1000

interface MudancaPendente {
  profileId: string
  name: string
  finalidade: string
}

/** Lê uma rota da área da família por filho; o que falha (ou 403/404) não entra na lista. */
async function lerPorFilho<T>(
  filhos: readonly { id: string; name: string }[],
  caminho: (id: string) => string,
  extrair: (filho: { id: string; name: string }, body: unknown) => T[],
  signal: AbortSignal,
): Promise<T[]> {
  const listas = await Promise.all(
    filhos.map(async (filho) => {
      const response = await fetch(caminho(encodeURIComponent(filho.id)), {
        cache: 'no-store',
        signal,
      }).catch(() => null)
      if (!response?.ok) return []
      return extrair(filho, await response.json().catch(() => null))
    }),
  )
  return listas.flat()
}

/**
 * "Precisa de você" no Início com filhos (redesenho pelo perfil Realizador, 12/12/2026): só o que
 * depende de uma decisão da pessoa. Os aparelhos (sem autorização, vencendo ou vencidos) vêm lidos
 * do servidor; os pedidos do Mural de cada filho, das rotas que a página do filho já usa. Cada
 * leitura falha sozinha: o que não deu para ler não vira "nada pendente" escondido, só não entra.
 */
export function PrecisaDeVoce({
  aparelhos,
  filhos,
  titulo = 'Precisa de você',
  esconderVazio = false,
  aluno,
}: {
  aparelhos: readonly AparelhoPendente[]
  filhos: readonly {
    id: string
    name: string
    attention?: { canManageConsents: boolean; principal: boolean }
  }[]
  /** Na Minha família o cartão se chama "Precisa da sua atenção". */
  titulo?: string
  /** Na Minha família, sem nada pendente, o cartão não aparece. */
  esconderVazio?: boolean
  /** A aula do link que trouxe o responsável segue até a página do filho. */
  aluno?: string
}) {
  const [pedidos, setPedidos] = useState<readonly PedidoPendente[]>([])
  const [mudancas, setMudancas] = useState<readonly MudancaPendente[]>([])
  const [aceites, setAceites] = useState<readonly AceitePendente[]>([])
  const chave = JSON.stringify(filhos)

  // biome-ignore lint/correctness/useExhaustiveDependencies: a chave resume a lista de filhos.
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    // O dono do perfil legado também decide pedidos do Mural.
    lerPorFilho(
      filhos.filter(({ attention }) => !attention || attention.canManageConsents),
      (id) => `/api/familia/children/${id}/mural-pedidos`,
      (filho, body) => {
        const parsed = PedidosMuralDoResponsavelSchema.safeParse(body)
        if (!parsed.success || parsed.data.profileId !== filho.id) return []
        return parsed.data.pedidos.map((pedido) => ({
          profileId: filho.id,
          name: filho.name,
          titulo: pedido.titulo,
        }))
      },
      signal,
    ).then((lista) => {
      if (!signal.aborted) setPedidos(lista)
    })
    // Realizador (12/12/2026): a autorização mudou depois que a pessoa permitiu.
    lerPorFilho(
      filhos.filter(({ attention }) => attention?.canManageConsents),
      (id) => `/api/familia/children/${id}/consents/changes`,
      (filho, body) => {
        const parsed = ParentConsentChangesSchema.safeParse(body)
        if (!parsed.success || parsed.data.profileId !== filho.id) return []
        return parsed.data.changes.map((change) => ({
          profileId: filho.id,
          name: filho.name,
          finalidade: PURPOSE_LABELS[change.purpose],
        }))
      },
      signal,
    ).then((lista) => {
      if (!signal.aborted) setMudancas(lista)
    })
    // Quem aceitou acompanhar nos últimos 7 dias (só o responsável principal lê; 403 cai calado).
    lerPorFilho(
      filhos.filter(({ attention }) => attention?.canManageConsents && attention.principal),
      (id) => `/api/familia/children/${id}/guardians?limit=50`,
      (filho, body) => {
        const parsed = GuardianManagementViewSchema.safeParse(body)
        if (!parsed.success || parsed.data.profileId !== filho.id) return []
        const desde = Date.now() - SETE_DIAS
        return parsed.data.invitations
          .filter(
            (invitation) =>
              invitation.state === 'accepted' &&
              invitation.acceptedAt &&
              Date.parse(invitation.acceptedAt) >= desde,
          )
          .map((invitation) => ({
            profileId: filho.id,
            name: filho.name,
            email: maskFamilyInvitationEmail(invitation.recipientEmail),
          }))
      },
      signal,
    ).then((lista) => {
      if (!signal.aborted) setAceites(lista)
    })
    return () => controller.abort()
  }, [chave])

  const total = aparelhos.length + pedidos.length + mudancas.length + aceites.length
  if (esconderVazio && total === 0) return null
  return (
    <section aria-labelledby="precisa-de-voce" className="sz-card flex flex-col gap-1 p-5">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="precisa-de-voce" className="sz-h3">
          {titulo}
        </h2>
        {total > 0 ? (
          <span className="rounded-full bg-(--aviso-tint) px-2.5 py-0.5 font-bold text-(--aviso-texto) text-sm">
            {total}
          </span>
        ) : null}
        <span className="ml-auto text-muted-foreground text-sm">
          Só aparece o que depende de uma decisão sua.
        </span>
      </div>
      {total === 0 ? (
        <p className="py-3 text-muted-foreground">Nada esperando por você agora.</p>
      ) : (
        <ul className="flex flex-col">
          {aparelhos.map((item) => (
            <li
              key={`aparelho-${item.profileId}`}
              className="flex flex-wrap items-center gap-3 border-border border-b py-3 last:border-b-0"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-[0.6rem] bg-muted">
                <Tablet className="size-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1 basis-56">{item.title}</span>
              <Link
                href={childHref(item.profileId, 'aparelhos', aluno)}
                prefetch={false}
                className="sz-btn-outline sz-btn-sm"
              >
                {item.action}
              </Link>
            </li>
          ))}
          {mudancas.map((mudanca) => (
            <li
              key={`autorizacao-${mudanca.profileId}-${mudanca.finalidade}`}
              className="flex flex-wrap items-center gap-3 border-border border-b py-3 last:border-b-0"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-[0.6rem] bg-muted">
                <ShieldCheck className="size-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1 basis-56">
                A autorização <strong>{mudanca.finalidade}</strong> de {mudanca.name} mudou. Leia a
                versão nova e decida.
              </span>
              <Link
                href={childHref(mudanca.profileId, 'autorizacoes', aluno)}
                prefetch={false}
                className="sz-btn-outline sz-btn-sm"
              >
                Ler e decidir
              </Link>
            </li>
          ))}
          {aceites.map((aceite) => (
            <li
              key={`aceite-${aceite.profileId}-${aceite.email}`}
              className="flex flex-wrap items-center gap-3 border-border border-b py-3 last:border-b-0"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-[0.6rem] bg-muted">
                <UserRoundCheck className="size-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1 basis-56">
                <strong>{aceite.email}</strong> aceitou acompanhar {aceite.name}. Confira o que a
                pessoa pode fazer.
              </span>
              <Link
                href={`/minha-familia/responsaveis?perfil=${encodeURIComponent(aceite.profileId)}`}
                prefetch={false}
                className="sz-btn-outline sz-btn-sm"
              >
                Ver permissões
              </Link>
            </li>
          ))}
          {pedidos.map((pedido) => (
            <li
              key={`mural-${pedido.profileId}-${pedido.titulo}`}
              className="flex flex-wrap items-center gap-3 border-border border-b py-3 last:border-b-0"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-[0.6rem] bg-muted">
                <ImageIcon className="size-5" aria-hidden />
              </span>
              <span className="min-w-0 flex-1 basis-56">
                {pedido.name} pediu para mostrar <strong>{pedido.titulo}</strong> no Mural dos
                Criadores.
              </span>
              <Link
                href={childHref(pedido.profileId, 'progresso')}
                prefetch={false}
                className="sz-btn-outline sz-btn-sm"
              >
                Ver o pedido
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
