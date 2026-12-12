'use client'

import { PedidosMuralDoResponsavelSchema } from '@sistemazero/core/mural/pedidos'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { Image as ImageIcon, Tablet } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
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

/**
 * "Precisa de você" no Início com filhos (redesenho pelo perfil Realizador, 12/12/2026): só o que
 * depende de uma decisão da pessoa. Os aparelhos (sem autorização, vencendo ou vencidos) vêm lidos
 * do servidor; os pedidos do Mural de cada filho, das rotas que a página do filho já usa. Cada
 * leitura falha sozinha: o que não deu para ler não vira "nada pendente" escondido, só não entra.
 */
export function PrecisaDeVoce({
  aparelhos,
  filhos,
}: {
  aparelhos: readonly AparelhoPendente[]
  filhos: readonly { id: string; name: string }[]
}) {
  const [pedidos, setPedidos] = useState<readonly PedidoPendente[]>([])
  const chave = filhos.map((filho) => filho.id).join(',')

  // biome-ignore lint/correctness/useExhaustiveDependencies: a chave resume a lista de filhos.
  useEffect(() => {
    const controller = new AbortController()
    Promise.all(
      filhos.map(async (filho) => {
        const response = await fetch(
          `/api/familia/children/${encodeURIComponent(filho.id)}/mural-pedidos`,
          { cache: 'no-store', signal: controller.signal },
        ).catch(() => null)
        if (!response?.ok) return []
        const parsed = PedidosMuralDoResponsavelSchema.safeParse(
          await response.json().catch(() => null),
        )
        if (!parsed.success || parsed.data.profileId !== filho.id) return []
        return parsed.data.pedidos.map((pedido) => ({
          profileId: filho.id,
          name: filho.name,
          titulo: pedido.titulo,
        }))
      }),
    ).then((lists) => {
      if (!controller.signal.aborted) setPedidos(lists.flat())
    })
    return () => controller.abort()
  }, [chave])

  const total = aparelhos.length + pedidos.length
  return (
    <section aria-labelledby="precisa-de-voce" className="sz-card flex flex-col gap-1 p-5">
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="precisa-de-voce" className="sz-h3">
          Precisa de você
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
                href={childHref(item.profileId, 'aparelhos')}
                prefetch={false}
                className="sz-btn-outline sz-btn-sm"
              >
                {item.action}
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
