'use client'
import type { ActivityCataloguePage } from '@sistemazero/core/activity-attempts'
import { useRouter } from 'next/navigation'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { KidsAccessUnavailable } from '@/components/kids/kids-access-unavailable'
import { activityAttemptHref } from '@/lib/activity-return'
import { gameDocument } from './tela'
import { connect, isIntermediate } from './tentativas'

export function ConstructorMap({
  library,
  subject,
  items,
  extra,
}: {
  library: string
  subject: string
  items: ActivityCataloguePage['items']
  extra?: ReactNode
}) {
  const middle = isIntermediate(items)
  const router = useRouter()
  const frame = useRef<HTMLIFrameElement>(null)
  const [failure, fail] = useState(false)
  const [retry, reload] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    const channel = new MessageChannel()
    const host = frame.current
    const key = 'sz.matematica.construtor.v2:' + subject + ':' + library
    if (!host) return
    async function run(node: HTMLIFrameElement) {
      const [markup, session] = await Promise.all([
        gameDocument(signal, middle),
        connect(library, items, signal),
      ])
      if (signal.aborted) return
      let progress = null,
        stored = true
      try {
        progress = JSON.parse(localStorage.getItem(key) ?? 'null')
      } catch {
        stored = false
      }
      let busy = false
      const labs = session.labs
      channel.port1.onmessage = async ({ data }) => {
        if (signal.aborted || !data) return
        if (data.type === 'save') {
          try {
            localStorage.setItem(key, JSON.stringify(data.book))
          } catch {
            stored = false
          }
          return
        }
        if (data.type === 'lab') {
          const id = labs.get(data.id)
          if (id) router.push(activityAttemptHref(id, undefined))
          return
        }
        if (
          busy ||
          data.type !== 'submit' ||
          !Number.isInteger(data.id) ||
          typeof data.answer !== 'string'
        )
          return
        busy = true
        try {
          const result = await session.submit(data)
          if (result.lab) labs.set(data.id, result.lab)
          channel.port1.postMessage({
            passed: result.passed,
            feedback: result.feedback,
            lab: !!result.lab,
          })
        } catch {
          channel.port1.postMessage({ error: true })
        } finally {
          busy = false
        }
      }
      node.onload = () => {
        if (signal.aborted) return
        node.onload = null
        node.contentWindow?.postMessage(
          { progress, stored, completed: session.completed, labs: [...labs.keys()] },
          '*',
          [channel.port2],
        )
      }
      node.srcdoc = markup
    }
    void run(host).catch(() => {
      if (!signal.aborted) fail(true)
    })
    return () => {
      controller.abort()
      host.onload = null
      channel.port1.close()
      channel.port2.close()
    }
  }, [items, library, subject, retry, router, middle])
  if (failure)
    return (
      <KidsAccessUnavailable
        title="Não deu para abrir o mapa agora."
        onRetry={() => {
          fail(false)
          reload((n) => n + 1)
        }}
      />
    )
  return (
    <>
      <iframe
        ref={frame}
        sandbox="allow-scripts"
        title={
          middle ? 'Matemática · Construtor · Intermediário' : 'Matemática · Construtor · Básico'
        }
        className="block w-full border-0 h-[calc(100dvh-9.5rem)] md:h-dvh"
      />
      {extra}
    </>
  )
}
