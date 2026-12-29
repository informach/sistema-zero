import { useEffect, useRef, useState } from 'react'
import type { PintaWorkshopAsset } from '../../core/assetMemory'
import { dependentTilemaps } from '../../core/dependentTilemaps'
import type { PintaHostAdapter, PintaStudioResyncResult } from '../../core/types'
import { buildStudioMapBundle } from '../../export/studioMapBundle'
import type { PintaGalleryStore } from '../../state/galleryStore'
import { createLatestTaskQueue, type LatestTaskQueue } from '../../state/latestTaskQueue'

const RESYNC_IDLE_MS = 1500

type ResyncToStudio = NonNullable<PintaHostAdapter['resyncToStudio']>

interface ResyncJob {
  asset: PintaWorkshopAsset
  animationId: string | null
  frameIndex: number
  gallery: PintaGalleryStore
  send: ResyncToStudio
}

async function sendResync(job: ResyncJob): Promise<PintaStudioResyncResult> {
  // Capture one immutable gallery view before yielding; the current editor may not yet
  // have reached its autosave. A dependency edit must also refresh maps already linked
  // by the host, including consumers through set definitions and typed properties.
  return resyncStudioCopies({ ...job, catalog: job.gallery.getState().assets })
}

/**
 * Atualiza no Estúdio o desenho e os mapas que dependem dele, a partir de um catálogo já
 * capturado. A janela focal de um cenário grande usa a mesma ponte ao fechar: o catálogo dela é o
 * inventário completo lido do armazenamento, porque a galeria focal não carrega os mapas grandes.
 */
export async function resyncStudioCopies(job: {
  asset: PintaWorkshopAsset
  catalog: readonly PintaWorkshopAsset[]
  animationId: string | null
  frameIndex: number
  send: ResyncToStudio
}): Promise<PintaStudioResyncResult> {
  const assets = new Map(job.catalog.map((a) => [a.id, a]))
  assets.set(job.asset.id, job.asset)
  const targets = [job.asset, ...dependentTilemaps(job.asset.id, [...assets.values()])]
  let result: PintaStudioResyncResult = { updated: false }
  let failure: PintaStudioResyncResult | null = null
  let updated = false
  const errors: unknown[] = []
  for (const asset of targets) {
    try {
      const payload = await buildStudioMapBundle(asset, [...assets.values()], {
        animationId: asset.id === job.asset.id ? job.animationId : null,
        frameIndex: asset.id === job.asset.id ? job.frameIndex : 0,
      })
      if (!payload) continue
      result = await job.send(payload)
      if (result.updated) updated = true
      else if (result.reason === 'failed' && !failure) failure = result
    } catch (error) {
      errors.push(error)
    }
  }
  if (errors.length) throw errors[0]
  return failure ?? (updated ? { updated: true } : result)
}

export function useStudioResync(options: {
  asset: PintaWorkshopAsset
  animationId: string | null
  frameIndex: number
  gallery: PintaGalleryStore
  send?: ResyncToStudio
  /** Aguarda a gravação na mesma fila antes de fechar a aba da pose. */
  sendNow?: { current: (() => Promise<boolean>) | null }
  /**
   * Falha REAL da ponte: o host respondeu `reason: 'failed'` (com a mensagem dele,
   * se houver) ou a promise rejeitou. `not-linked`, `{updated:false}` seco e o que
   * não coube nos tetos ficam em silêncio.
   */
  onFailure?: (message?: string) => void
}): boolean {
  const [resynced, setResynced] = useState(false)
  const confirmed = useRef(false)
  const mountedRef = useRef(false)
  // Por ref: o host recria o callback a cada render e a fila é criada uma vez.
  const onFailureRef = useRef(options.onFailure)
  onFailureRef.current = options.onFailure
  const queueRef = useRef<LatestTaskQueue<ResyncJob> | null>(null)
  if (!queueRef.current) {
    queueRef.current = createLatestTaskQueue<ResyncJob, PintaStudioResyncResult>({
      run: sendResync,
      // Só a versão MAIS ATUAL fala com a tela (a fila descarta as do meio): um
      // reenvio velho que falhou enquanto o novo já ia sair não assusta ninguém.
      onLatestSuccess: (result) => {
        confirmed.current = result.updated
        if (result.updated) {
          if (mountedRef.current) setResynced(true)
          return
        }
        if (result.reason === 'failed') onFailureRef.current?.(result.error)
      },
      onLatestError: () => {
        confirmed.current = false
        onFailureRef.current?.()
      },
    })
  }
  const queue = queueRef.current
  const enqueueCurrentRef = useRef<() => void>(() => {})
  const lastSeenAssetRef = useRef(options.asset)
  const pendingRef = useRef(false)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  // Atualiza o job somente depois do commit. Um render descartado pelo React
  // concorrente não pode virar payload enviado ao host.
  useEffect(() => {
    const send = options.send
    enqueueCurrentRef.current = send
      ? () =>
          queue.enqueue({
            asset: options.asset,
            animationId: options.animationId,
            frameIndex: options.frameIndex,
            gallery: options.gallery,
            send,
          })
      : () => {}
  }, [options.asset, options.animationId, options.frameIndex, options.gallery, options.send, queue])

  useEffect(() => {
    if (!options.send) return
    if (options.asset === lastSeenAssetRef.current) return
    lastSeenAssetRef.current = options.asset
    pendingRef.current = true
    setResynced(false)
    const run = (): void => {
      if (!pendingRef.current) return
      pendingRef.current = false
      enqueueCurrentRef.current()
    }
    const timer = setTimeout(run, RESYNC_IDLE_MS)
    const onHidden = (): void => {
      if (!document.hidden) return
      clearTimeout(timer)
      run()
    }
    document.addEventListener('visibilitychange', onHidden)
    window.addEventListener('pagehide', run)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', onHidden)
      window.removeEventListener('pagehide', run)
    }
  }, [options.asset, options.send])

  useEffect(() => {
    return () => {
      if (pendingRef.current) {
        pendingRef.current = false
        enqueueCurrentRef.current()
      }
      void queue.flush()
    }
  }, [queue])

  useEffect(() => {
    const action = options.sendNow
    if (!action || !options.send) return
    action.current = async () => {
      pendingRef.current = false
      confirmed.current = false
      enqueueCurrentRef.current()
      await queue.flush()
      return confirmed.current
    }
    return () => {
      action.current = null
    }
  }, [options.sendNow, options.send, queue])

  return resynced
}
