'use client'

import { useNarracaoZappy } from '@sistemazero/member-shell/components/use-narracao-zappy'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { KidsAccessUnavailable } from '@/components/kids/kids-access-unavailable'
import { type Item, mapaDeComputacao } from './catalogo'
import { carregarTela } from './tela'
import { conectar } from './tentativas'

export function MapaComputacao({
  items,
  library,
  subject,
  voltar,
}: {
  items: Item[]
  library: string
  subject: string
  voltar: string
}) {
  const nivel = mapaDeComputacao(items)
  const active = useRef<{ id: number; port: MessagePort } | null>(null)
  const onPart = useCallback((index: number) => {
    const request = active.current
    request?.port.postMessage({ type: 'voice', id: request.id, index })
  }, [])
  const voice = useNarracaoZappy(false, onPart)
  const narracao = voice.hospedada && voice.temVoz
  const latest = useRef(voice)
  latest.current = voice
  const [request, setRequest] = useState<number | null>(null)
  useEffect(() => {
    const current = active.current
    if (!current || current.id !== request || voice.carregando || voice.falando) return
    current.port.postMessage({ type: 'voice', id: current.id, done: true })
    active.current = null
  }, [request, voice.carregando, voice.falando])
  const frame = useRef<HTMLIFrameElement>(null)
  const router = useRouter()
  const [failure, fail] = useState(false)

  useEffect(() => {
    const node = frame.current
    if (!node || failure || !nivel) return
    const controller = new AbortController()
    const { signal } = controller
    const channel = new MessageChannel()
    const key = [
      nivel === 'explorador-basico' ? 'sz.computacao.explorador.v1' : 'sz.computacao.faisca.v1',
      subject,
      library,
      ...items.map((i) => i.revisionId),
    ].join(':')
    const open = async (host: HTMLIFrameElement) => {
      const [{ html, falas }, session] = await Promise.all([
        carregarTela(signal, nivel),
        conectar(library, items, signal),
      ])
      if (signal.aborted) return
      let auto = true,
        storage = true,
        last = 0,
        drafts = {}
      try {
        const progress = JSON.parse(localStorage.getItem(key) ?? 'null')
        auto = progress?.auto !== false
        if (Number.isInteger(progress?.last) && items[progress.last]) last = progress.last
        if (
          progress?.drafts &&
          typeof progress.drafts === 'object' &&
          !Array.isArray(progress.drafts)
        )
          drafts = progress.drafts
      } catch {
        storage = false
      }
      let busy = false
      channel.port1.onmessage = async ({ data }) => {
        if (!data || signal.aborted) return
        if (data.type === 'stopNarration') {
          active.current = null
          latest.current.parar()
          return
        }
        if (data.type === 'narrate') {
          const { texts, id } = data
          if (
            !narracao ||
            !Number.isSafeInteger(id) ||
            !Array.isArray(texts) ||
            !texts.length ||
            texts.length > 8 ||
            !texts.every((t) => falas.has(t))
          ) {
            channel.port1.postMessage({ type: 'voice', id, done: true })
            return
          }
          active.current = { id, port: channel.port1 }
          setRequest(id)
          latest.current.falar(texts)
          return
        }
        if (data.type === 'exit') {
          router.push(voltar)
          return
        }
        if (data.type === 'draft') {
          try {
            localStorage.setItem(
              key,
              JSON.stringify({ last: data.last, drafts: data.drafts, auto: data.auto }),
            )
          } catch {
            channel.port1.postMessage({ type: 'storage' })
          }
          return
        }
        if (data.type !== 'submit' || busy) return
        busy = true
        const { game, round } = data
        try {
          const saved = await session.submit(data)
          channel.port1.postMessage({
            round,
            game,
            saved,
            invalid: !saved,
            signs: session.signs,
            vila: session.vila,
          })
        } catch {
          if (!signal.aborted) channel.port1.postMessage({ round, game, saved: false })
        } finally {
          busy = false
        }
      }
      host.onload = () => {
        if (signal.aborted) return
        host.onload = null
        host.contentWindow?.postMessage(
          {
            stars: session.stars,
            auto,
            vila: session.vila,
            invite: session.invite,
            signs: session.signs,
            last,
            drafts,
            storage,
            narracao,
          },
          '*',
          [channel.port2],
        )
      }
      host.srcdoc = html
    }
    void open(node).catch(() => {
      if (!signal.aborted) fail(true)
    })
    return () => {
      active.current = null
      latest.current.parar()
      controller.abort()
      node.onload = null
      channel.port1.close()
      channel.port2.close()
    }
  }, [items, library, subject, failure, router, voltar, narracao, nivel])
  if (failure)
    return (
      <KidsAccessUnavailable
        title={
          nivel === 'explorador-basico'
            ? 'Não deu para abrir a vila agora.'
            : 'Não deu para abrir as ilhas agora.'
        }
        onRetry={() => {
          fail(false)
        }}
      />
    )
  return (
    <iframe
      ref={frame}
      sandbox="allow-scripts"
      title={
        nivel === 'explorador-basico'
          ? 'Computação · Explorador · Básico'
          : nivel === 'avancado'
            ? 'Computação · Faísca · Avançado'
            : nivel === 'intermediario'
              ? 'Computação · Faísca · Intermediário'
              : 'Computação · Faísca · Básico'
      }
      className="block w-full border-0 h-[calc(100dvh-9.5rem)] md:h-dvh"
    />
  )
}
