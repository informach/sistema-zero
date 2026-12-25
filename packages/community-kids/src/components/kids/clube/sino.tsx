'use client'

import { Botao, Janela, Linha, Lista } from '@sistemazero/member-shell/components/kids'
import { ArrowLeft, Bell, MessageCircle } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { apiGet } from '@/lib/api'
import type { HubMyThreadView } from '@/lib/types'

/** O que já foi visto, por perfil: a conversa e quantas respostas ela tinha. */
const storageKey = (viewerId: string) => `sz:kids:clube:seen:${viewerId}`

function readBaseline(viewerId: string): Record<string, number> {
  try {
    const raw = localStorage.getItem(storageKey(viewerId))
    return raw ? (JSON.parse(raw) as Record<string, number>) : {}
  } catch {
    return {}
  }
}

function writeBaseline(viewerId: string, map: Record<string, number>): void {
  try {
    localStorage.setItem(storageKey(viewerId), JSON.stringify(map))
  } catch {
    // Sem armazenamento, o sino só não guarda o que já foi visto.
  }
}

const novasRespostas = (total: number) => (total === 1 ? '1 resposta' : `${total} respostas`)

/**
 * As novas respostas nas conversas de quem lê: o número no botão e a lista numa janela. Abrir marca
 * tudo como visto. Sem conversa nenhuma, o sino não aparece.
 */
export function SinoDoClube({
  viewerId,
  channelIds,
  onOpenThread,
}: {
  viewerId: string
  /** Os canais do Clube: `/my-threads` traz também os jogos do Mural. */
  channelIds: string[]
  onOpenThread: (id: string) => void
}) {
  const [allThreads, setAllThreads] = useState<HubMyThreadView[]>([])
  const [fresh, setFresh] = useState<HubMyThreadView[]>([])
  /** A lista da janela é a da hora de abrir: marcar como visto zera as novas no mesmo toque. */
  const [aberto, setAberto] = useState<{ novas: boolean; conversas: HubMyThreadView[] } | null>(
    null,
  )

  useEffect(() => {
    if (!viewerId) return
    let alive = true
    apiGet<{ items: HubMyThreadView[] }>('/api/hub/my-threads')
      .then((res) => alive && setAllThreads(res.items))
      // Sem a lista, o sino só não aparece.
      .catch(() => undefined)
    return () => {
      alive = false
    }
  }, [viewerId])

  const channelSet = useMemo(() => new Set(channelIds), [channelIds])
  const threads = useMemo(
    () => allThreads.filter((t) => channelSet.has(t.channelId)),
    [allThreads, channelSet],
  )
  useEffect(() => {
    const baseline = readBaseline(viewerId)
    setFresh(threads.filter((t) => t.commentCount > (baseline[t.id] ?? 0)))
  }, [threads, viewerId])

  const markSeen = useCallback(() => {
    // Junta ao que já estava guardado, sem apagar o resto.
    const baseline = readBaseline(viewerId)
    for (const t of threads) baseline[t.id] = t.commentCount
    writeBaseline(viewerId, baseline)
    setFresh([])
  }, [threads, viewerId])

  if (threads.length === 0) return null
  const novas = fresh.length > 0
  const titulo = aberto?.novas ? 'Novas respostas' : 'Suas conversas'
  return (
    <>
      <Botao
        papel="outro"
        icone={Bell}
        onClick={() => {
          setAberto({ novas, conversas: (novas ? fresh : threads).slice(0, 6) })
          if (novas) markSeen()
        }}
      >
        {novas ? novasRespostas(fresh.length) : 'Suas conversas'}
      </Botao>
      {aberto ? (
        <Janela
          titulo={titulo}
          ouvir={[`${titulo}.`]}
          onFechar={() => setAberto(null)}
          acoes={(fechar) => (
            <Botao papel="outro" icone={ArrowLeft} onClick={fechar}>
              Voltar para o Clube
            </Botao>
          )}
        >
          <Lista className="w-full text-start">
            {aberto.conversas.map(({ id, title }) => (
              <Linha
                key={id}
                como="button"
                icone={MessageCircle}
                nome={title}
                onClick={() => {
                  setAberto(null)
                  onOpenThread(id)
                }}
              />
            ))}
          </Lista>
        </Janela>
      ) : null}
    </>
  )
}
