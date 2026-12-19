'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { KidsAccessUnavailable } from '@/components/kids/kids-access-unavailable'
import type { Item } from './catalogo'
import { carregarTela } from './tela'
import { conectar } from './tentativas'

export function ComputacaoFaisca({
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
  const frame = useRef<HTMLIFrameElement>(null)
  const router = useRouter()
  const [failure, fail] = useState(false)

  useEffect(() => {
    const node = frame.current
    if (!node || failure) return
    const controller = new AbortController()
    const { signal } = controller
    const channel = new MessageChannel()
    const key = [
      'sz.computacao.faisca.v1',
      subject,
      library,
      ...items.map((i) => i.revisionId),
    ].join(':')
    async function open(host: HTMLIFrameElement) {
      const [{ html, audio }, session] = await Promise.all([
        carregarTela(signal),
        conectar(library, items, signal),
      ])
      if (signal.aborted) return
      let storage = true,
        last = 0,
        drafts = {}
      try {
        const progress = JSON.parse(localStorage.getItem(key) ?? 'null')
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
        if (data.type === 'exit') {
          router.push(voltar)
          return
        }
        if (data.type === 'draft') {
          try {
            localStorage.setItem(key, JSON.stringify({ last: data.last, drafts: data.drafts }))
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
          channel.port1.postMessage({ round, game, saved, invalid: !saved })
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
          { stars: session.stars, last, drafts, storage, audio },
          '*',
          [channel.port2, audio],
        )
      }
      host.srcdoc = html
    }
    void open(node).catch(() => {
      if (!signal.aborted) fail(true)
    })
    return () => {
      controller.abort()
      node.onload = null
      channel.port1.close()
      channel.port2.close()
    }
  }, [items, library, subject, failure, router, voltar])
  if (failure)
    return (
      <KidsAccessUnavailable
        title="Não deu para abrir as ilhas agora."
        onRetry={() => {
          fail(false)
        }}
      />
    )
  return (
    <iframe
      ref={frame}
      sandbox="allow-scripts"
      title="Computação · Faísca · Básico"
      className="block w-full border-0 h-[calc(100dvh-9.5rem)] md:h-dvh"
    />
  )
}
