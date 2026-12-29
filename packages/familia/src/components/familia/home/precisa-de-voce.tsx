'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import { ParentConsentChangesSchema } from '@sistemazero/core/consents'
import { GuardianManagementViewSchema } from '@sistemazero/core/family-identity/guardian-management'
import { maskFamilyInvitationEmail } from '@sistemazero/core/family-membership/nickname'
import { PedidosMuralDoResponsavelSchema } from '@sistemazero/core/mural/pedidos'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { ChevronRight, Image as ImageIcon, ShieldCheck, Tablet, UserRoundCheck } from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, useEffect, useState } from 'react'
import { PURPOSE_LABELS } from '@/app/(app)/minha-familia/_components/consent-card'
import { childHref } from '@/app/(app)/minha-familia/parent-routes'
import { ChildAvatar } from '@/components/familia/child-tone'
import { responsaveisHref } from '@/lib/familia-routes'
import { ateQuando, quemChamou } from '@/lib/multiplayer-responsavel'
import type { PendingDecision } from '@/lib/pending-decisions'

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
function PrecisaDeVoceAntigo({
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
                href={childHref(pedido.profileId, 'semana')}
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

type Antigo = Parameters<typeof PrecisaDeVoceAntigo>[0]

/** As decisões já lidas no servidor (Início, Mesa da família, lote 2). */
interface Lido {
  items: readonly PendingDecision[]
  /** A faixa e a foto de cada criança, para a bolinha na cor dela. */
  criancas: readonly { id: string; band: AgeBand | null; photoUrl: string | null }[]
}

/**
 * "Precisa de você". Com `items` (o Início da Mesa da família), as decisões já vêm lidas do
 * servidor e nada é buscado aqui; sem `items` (Minha família, até o lote 3), o comportamento de
 * antes, que lê no navegador.
 */
export function PrecisaDeVoce(props: Antigo | Lido) {
  return 'items' in props ? <PrecisaDeVoceLido {...props} /> : <PrecisaDeVoceAntigo {...props} />
}

/** A frase de apoio do aparelho, pela ação que a área da família já escolheu. */
const APARELHO_APOIO: Record<string, string> = {
  'Preparar acesso': 'Gere um código e digite no aparelho da criança. Leva um minuto.',
  'Renovar prazo': 'Renove para não interromper.',
  'Renovar acesso': 'Renove ou autorize outro aparelho para a criança voltar a entrar.',
}

/** O nome da criança em negrito dentro da frase pronta ("Theo ainda não tem aparelho…"). */
function comNome(frase: string, name: string): ReactNode {
  const at = name ? frase.indexOf(name) : -1
  if (at < 0) return frase
  return (
    <>
      {frase.slice(0, at)}
      <b>{name}</b>
      {frase.slice(at + name.length)}
    </>
  )
}

function linhaDe(item: PendingDecision): {
  key: string
  frase: ReactNode
  apoio: string
  acao: string
  href: string
} {
  switch (item.kind) {
    case 'aparelho':
      return {
        key: `aparelho-${item.profileId}`,
        frase: comNome(item.title, item.name),
        apoio: APARELHO_APOIO[item.action] ?? 'Abra os aparelhos da criança para decidir.',
        acao: item.action,
        href: childHref(item.profileId, 'limites'),
      }
    case 'mural':
      return {
        key: `mural-${item.profileId}-${item.pedidoId}`,
        frase: (
          <>
            <b>{item.name}</b> pediu para mostrar “{item.titulo}” no Mural dos Criadores.
          </>
        ),
        apoio: 'Você vê a capa antes de decidir.',
        acao: 'Ver o pedido',
        // A Semana da criança abre o diálogo do pedido (prancha PedidoMural).
        href: childHref(item.profileId, 'semana', undefined, { pedido: item.pedidoId }),
      }
    case 'jogo':
      return {
        key: `jogo-${item.profileId}-${item.pedidoId}`,
        frase: (
          <>
            {item.hostLabel} chamou <b>{item.name}</b> para jogar.
          </>
        ),
        apoio: `${quemChamou(item.audience)} O pedido vale ${ateQuando(item.expiresAt)}.`,
        acao: 'Responder',
        href: childHref(item.profileId, 'autorizacoes'),
      }
    case 'autorizacao':
      return {
        key: `autorizacao-${item.profileId}-${item.purpose}`,
        frase: (
          <>
            A autorização{' '}
            <b>{PURPOSE_LABELS[item.purpose as keyof typeof PURPOSE_LABELS] ?? item.purpose}</b> de{' '}
            {item.name} mudou.
          </>
        ),
        apoio: 'Leia o que mudou e decida. Até lá, vale a sua escolha anterior.',
        acao: 'Ler e decidir',
        href: childHref(item.profileId, 'autorizacoes'),
      }
    case 'responsavel':
      return {
        key: `responsavel-${item.profileId}-${item.email}`,
        frase: (
          <>
            <b>{item.email}</b> aceitou acompanhar {item.name}.
          </>
        ),
        apoio: 'Confira o que a pessoa pode fazer.',
        acao: 'Ver permissões',
        href: responsaveisHref(item.profileId),
      }
  }
}

/**
 * O bloco de quem tem decisão esperando. No computador, cada linha tem a frase, a frase de apoio e
 * o botão; no celular (prancha InicioCelular), a linha inteira é o toque: a bolinha, a frase curta
 * e a seta.
 */
function PrecisaDeVoceLido({ items, criancas }: Lido) {
  const byId = new Map(criancas.map((child) => [child.id, child]))
  if (!items.length) return null
  return (
    <section
      aria-labelledby="precisa-de-voce"
      className="sz-card sz-parte-familia flex flex-col overflow-hidden"
    >
      <div className="flex items-center justify-between gap-3 bg-(--parte-suave) px-5 py-4 max-md:px-4 max-md:py-3.5">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 id="precisa-de-voce" className="sz-h2 text-(--parte) max-md:text-[1.11rem]">
            Precisa de você
          </h2>
          <span className="sz-tinta-parte-escura text-[0.85rem] max-md:hidden">
            Confira os pedidos e escolha o que autorizar.
          </span>
        </div>
        <span className="sz-tag bg-(--parte) text-(--pen-cartao)">
          {items.length}
          <span className="sr-only"> {items.length === 1 ? 'decisão' : 'decisões'}</span>
        </span>
      </div>
      <ul className="flex flex-col px-5 pt-1 pb-2.5 max-md:px-4 max-md:pt-0 max-md:pb-1">
        {items.map((item) => {
          const linha = linhaDe(item)
          const child = byId.get(item.profileId)
          const avatar = (size: 'md' | 'sm') => (
            <ChildAvatar
              name={item.name}
              band={child?.band ?? null}
              photoUrl={child?.photoUrl ?? null}
              size={size}
              className={size === 'sm' ? 'size-9' : undefined}
            />
          )
          return (
            <li key={linha.key} className="border-border border-t first:border-t-0">
              <div className="flex flex-wrap items-center gap-3.5 py-3.5 max-md:hidden">
                {avatar('md')}
                <div className="flex min-w-0 flex-1 basis-52 flex-col gap-0.5">
                  <p className="[overflow-wrap:anywhere]">{linha.frase}</p>
                  <span className="text-[0.85rem] text-muted-foreground">{linha.apoio}</span>
                </div>
                <Link href={linha.href} prefetch={false} className="sz-btn-outline">
                  {linha.acao}
                </Link>
              </div>
              <Link
                href={linha.href}
                prefetch={false}
                className="grid min-h-11 grid-cols-[2.25rem_minmax(0,1fr)_1.1rem] items-center gap-3 py-3 font-semibold text-[0.9rem] text-foreground md:hidden"
              >
                {avatar('sm')}
                <span className="[overflow-wrap:anywhere]">{linha.frase}</span>
                <ChevronRight className="size-[1.1rem] text-muted-foreground" aria-hidden />
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
