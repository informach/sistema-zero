'use client'

import { withoutProjectSession } from '@sistemazero/core/studio/project-session'
import { useCallback, useEffect, useRef, useState } from 'react'
import { creationsCloudFor } from '../../lib/canonical-creations-cloud'
import type { CloudCreationSummary, PagedCreationsCloud } from '../../lib/creations-cloud'
import { sessionFetch } from '../../lib/session-fetch'
import { createStudioCloudTransport } from '../../lib/studio-cloud-transport'
import { useLearningDocumentScope } from '../learning-document-provider'

export type OwnCreationLibraryTool = 'pinta' | 'molda' | 'studio'

/** Read/export surface: no editor, local drafts or reconciliation writes. */
export function OwnCreationLibrary({
  tool,
  accountId,
  sessionId,
}: {
  tool: OwnCreationLibraryTool
  accountId: string
  sessionId: string
}) {
  const scope = useLearningDocumentScope()
  if (!scope || scope.accountId !== accountId || scope.sessionId !== sessionId)
    return <p role="alert">A sessão mudou. Abra esta página novamente.</p>
  return (
    <Library
      key={`${scope.key}:${tool}`}
      tool={tool}
      accountId={accountId}
      sessionId={sessionId}
      profileId={scope.profileId}
    />
  )
}

function Library({
  tool,
  accountId,
  sessionId,
  profileId,
}: {
  tool: OwnCreationLibraryTool
  accountId: string
  sessionId: string
  profileId: string | null
}) {
  const [items, setItems] = useState<CloudCreationSummary[]>([])
  const [cursor, setCursor] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [closed, setClosed] = useState(false)
  const [downloadId, setDownloadId] = useState<string | null>(null)
  const [failure, setFailure] = useState<{ kind: 'read' | 'download'; message: string } | null>(
    null,
  )
  const instance = useRef<{
    cloud: PagedCreationsCloud
    abort: AbortController
    seen: Set<string>
    loading: boolean
    downloading: boolean
  } | null>(null)

  const load = useCallback(async (next: string | null) => {
    const current = instance.current
    if (!current || current.loading || current.abort.signal.aborted) return
    current.loading = true
    setLoading(true)
    setFailure(null)
    try {
      const page = await current.cloud.readPage({
        cursor: next,
        limit: 24,
        signal: current.abort.signal,
        pageTimeoutMs: 15_000,
      })
      if (current.abort.signal.aborted || instance.current !== current) return
      if (page.restarted) current.seen.clear()
      if (page.nextCursor && current.seen.has(page.nextCursor))
        throw Error('Cursor repetido no acervo.')
      if (page.nextCursor) current.seen.add(page.nextCursor)
      setItems((previous) => {
        const unique = new Map(
          (next === null || page.restarted ? [] : previous).map((item) => [item.itemId, item]),
        )
        for (const item of page.items) {
          if (item.deletedAt) unique.delete(item.itemId)
          else unique.set(item.itemId, item)
        }
        return [...unique.values()]
      })
      setCursor(page.nextCursor)
    } catch {
      if (!current.abort.signal.aborted && instance.current === current)
        setFailure({
          kind: 'read',
          message: 'Não foi possível ler o acervo agora. Tente novamente.',
        })
    } finally {
      current.loading = false
      if (!current.abort.signal.aborted && instance.current === current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    const abort = new AbortController()
    const options = {
      audience: 'adult' as const,
      viewerId: accountId,
      ...(profileId ? { selectedProfileId: profileId } : {}),
      // Bind the regular SID even if a newer document is mounted before a callback finishes.
      fetch: (input: RequestInfo | URL, init?: RequestInit) => {
        const headers = new Headers(init?.headers)
        // R2 signed URLs receive no account/session headers.
        if (typeof input === 'string' && input.startsWith('/api/'))
          headers.set('x-sz-session', sessionId)
        return sessionFetch(input, { ...init, headers })
      },
    }
    const cloud =
      tool === 'studio'
        ? createStudioCloudTransport({ ...options, source: 'canonical' })
        : creationsCloudFor('canonical', { ...options, tool })
    const current = { cloud, abort, seen: new Set<string>(), loading: false, downloading: false }
    instance.current = current
    const close = () => {
      abort.abort()
      cloud.dispose({ abort: true })
      setClosed(true)
      setItems([])
    }
    const onStorage = (event: StorageEvent) => {
      if (event.key === 'sz:familia:session-change') close()
    }
    window.addEventListener('sz:session-changed', close)
    window.addEventListener('storage', onStorage)
    void load(null)
    return () => {
      window.removeEventListener('sz:session-changed', close)
      window.removeEventListener('storage', onStorage)
      abort.abort()
      cloud.dispose({ abort: true })
      if (instance.current === current) instance.current = null
    }
  }, [tool, accountId, sessionId, profileId, load])

  async function download(item: CloudCreationSummary) {
    const current = instance.current
    if (!current || current.downloading || current.abort.signal.aborted) return
    current.downloading = true
    setDownloadId(item.itemId)
    setFailure(null)
    try {
      const file = await current.cloud.download(item.itemId, { signal: current.abort.signal })
      if (current.abort.signal.aborted || instance.current !== current) return
      if (!file || file.summary.itemId !== item.itemId)
        throw Error('Arquivo indisponível ou incompleto.')
      let json = file.json
      if (tool === 'studio') {
        const { resolveStudioCloudDocument } = await import('../../lib/studio-cloud')
        const project = await resolveStudioCloudDocument(file, [])
        if (
          !project ||
          typeof project !== 'object' ||
          !('id' in project) ||
          project.id !== item.itemId
        )
          throw Error('O projeto não corresponde ao arquivo solicitado.')
        json = JSON.stringify(withoutProjectSession(project), null, 2)
      } else if (file.parts.length) throw Error('Arquivo incompleto.')
      if (current.abort.signal.aborted || instance.current !== current) return
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
      const anchor = document.createElement('a')
      anchor.href = url
      const extension = tool === 'studio' ? 'szproject.json' : `${tool}.json`
      anchor.download = `${file.summary.name.replace(/[^\p{L}\p{N}._-]+/gu, '-').slice(0, 80) || 'criacao'}.${extension}`
      document.body.append(anchor)
      anchor.click()
      anchor.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      if (!current.abort.signal.aborted && instance.current === current)
        setFailure({
          kind: 'download',
          message: 'Não foi possível baixar este arquivo agora. Tente novamente.',
        })
    } finally {
      current.downloading = false
      if (!current.abort.signal.aborted && instance.current === current) setDownloadId(null)
    }
  }

  if (closed)
    return (
      <div role="alert" className="space-y-3">
        <p>A sessão mudou. Abra o acervo novamente para continuar.</p>
        <button type="button" className="sz-btn-outline" onClick={() => window.location.reload()}>
          Abrir novamente
        </button>
      </div>
    )

  return (
    <section aria-label="Criações guardadas" className="space-y-5" aria-busy={loading}>
      <p>Consulte e baixe seus arquivos guardados, mesmo sem uma assinatura de edição.</p>
      {failure ? (
        <div role="alert" className="space-y-3">
          <p>{failure.message}</p>
          {failure.kind === 'read' ? (
            <button
              type="button"
              className="sz-btn-outline"
              disabled={loading}
              onClick={() => void load(cursor)}
            >
              Tentar novamente
            </button>
          ) : null}
        </div>
      ) : null}
      <ul className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <li key={item.itemId} className="sz-soft space-y-3 p-5">
            {item.thumb &&
            /^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(item.thumb) ? (
              <img
                src={item.thumb}
                alt=""
                loading="lazy"
                className="aspect-video w-full object-contain"
              />
            ) : null}
            <p className="break-words font-bold">{item.name}</p>
            <button
              type="button"
              className="sz-btn-outline"
              disabled={downloadId !== null}
              onClick={() => void download(item)}
            >
              {downloadId === item.itemId ? 'Preparando arquivo…' : 'Baixar arquivo'}
            </button>
          </li>
        ))}
      </ul>
      {loading ? <p role="status">Carregando criações…</p> : null}
      {!loading && !failure && items.length === 0 ? (
        <p>
          {cursor
            ? 'Continue nas próximas páginas para consultar o restante do acervo.'
            : 'Nenhuma criação guardada nesta ferramenta.'}
        </p>
      ) : null}
      {cursor ? (
        <button
          type="button"
          className="sz-btn-outline"
          disabled={loading}
          onClick={() => void load(cursor)}
        >
          Ver mais criações
        </button>
      ) : null}
    </section>
  )
}
