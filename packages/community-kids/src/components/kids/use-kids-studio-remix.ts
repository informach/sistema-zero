'use client'

import {
  REMIX_ART_NOTICE,
  REMIX_ART_UNAVAILABLE,
  remixArtChanged,
  remixSnapshotUrl,
} from '@sistemazero/member-shell/lib/remix-snapshot'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { remixRequirementFromSnapshot } from '@sistemazero/member-shell/lib/studio-tier'
import { useRouter } from 'next/navigation'
import { useCallback, useLayoutEffect, useMemo, useRef } from 'react'
import { toast } from 'sonner'
import { apiGet, apiSend } from '@/lib/api'
import { type RemixTier, remixLockMessage, remixLockOf } from '@/lib/remix-lock'
import type { HubThreadView } from '@/lib/types'

/** Owns remix admission, retirement and persistence for the current Kids viewer. */
export function useKidsStudioRemix({
  viewerId,
  slug,
  remixTier,
  canRemix,
}: {
  viewerId: string
  slug: string
  remixTier: RemixTier | null
  canRemix: boolean
}) {
  const router = useRouter()
  const remixAccessKey = JSON.stringify([remixTier, canRemix])
  const remixOwner = useMemo(
    () => ({ viewerId, slug, access: remixAccessKey }),
    [viewerId, slug, remixAccessKey],
  )
  const currentRemixOwner = useRef<{
    owner: typeof remixOwner
    controller: AbortController
  } | null>(null)
  const remixBusyRef = useRef<object | null>(null)
  useLayoutEffect(() => {
    const authority = { owner: remixOwner, controller: new AbortController() }
    currentRemixOwner.current = authority
    const cancel = () => authority.controller.abort()
    const storage = (event: StorageEvent) => {
      if (event.key === 'sz:kids:session-change') cancel()
    }
    window.addEventListener('sz:session-changed', cancel)
    window.addEventListener('storage', storage)
    return () => {
      cancel()
      if (currentRemixOwner.current === authority) currentRemixOwner.current = null
      remixBusyRef.current = null
      window.removeEventListener('sz:session-changed', cancel)
      window.removeEventListener('storage', storage)
    }
  }, [remixOwner])
  const handleRemix = useCallback(
    async (t: HubThreadView) => {
      const authority = currentRemixOwner.current
      if (
        !canRemix ||
        !viewerId ||
        !t.playId ||
        remixBusyRef.current ||
        !authority ||
        authority.owner !== remixOwner ||
        authority.controller.signal.aborted
      )
        return
      const operation = {}
      remixBusyRef.current = operation
      const signal = AbortSignal.any([authority.controller.signal, AbortSignal.timeout(60_000)])
      const isCurrent = () => currentRemixOwner.current === authority && !signal.aborted
      try {
        // Selo do post já diz que falta ferramenta → recado gentil sem nem baixar o jogo.
        const lock = remixTier && t.studioMeta ? remixLockOf(remixTier, t.studioMeta) : null
        if (lock) {
          toast.info(remixLockMessage(lock))
          return
        }
        const res = await fetch(remixSnapshotUrl(t.playId), { signal, cache: 'no-store' })
        if (res.status === 422) {
          toast.info(REMIX_ART_UNAVAILABLE)
          return
        }
        if (!res.ok) throw new Error('play indisponível')
        const substituted = remixArtChanged(res)
        let snapshot: unknown = await res.json()
        if (!isCurrent()) return
        // Checagem AUTORITATIVA (post antigo sem metadado / metadado divergente): as
        // ferramentas REAIS do snapshot precisam caber no degrau — senão o projeto
        // importado nem abriria no Estúdio (trava de conquista) e viraria beco sem saída.
        const requirement = remixRequirementFromSnapshot(snapshot)
        const realLock = remixTier ? remixLockOf(remixTier, requirement) : null
        if (realLock) {
          toast.info(remixLockMessage(realLock))
          return
        }
        if (requirement.programmingLanguage === 'python') {
          const { authorizePythonRemix } = await import(
            '@sistemazero/member-shell/lib/studio-python-remix'
          )
          if (!isCurrent()) return
          const options = await apiGet('/api/studio/free-options', undefined, { signal })
          snapshot = await authorizePythonRemix({
            snapshot,
            viewerId,
            audience: 'kids',
            options,
            signal,
            request: (input) =>
              apiSend('/api/studio/free-runtime', 'POST', input, undefined, { signal }),
          })
        } else {
          const { authorizeJavaScriptCreation } = await import(
            '@sistemazero/member-shell/lib/studio-javascript-creation'
          )
          if (!isCurrent()) return
          await authorizeJavaScriptCreation(requirement.pro ? 'pro' : 'classic', signal)
        }
        if (!isCurrent()) return
        const studio = await import('@sistemazero/studio/project-import')
        if (!isCurrent()) return
        await studio.importProjectSnapshot(snapshot, {
          name: `Remix de ${t.title}`.slice(0, 200),
          namespace: viewerId,
          isCurrent,
        })
        if (!isCurrent()) return
        // Gamificação (retenção pós-cursos): registra o marco da missão de remix.
        // BEST-EFFORT fire-and-forget — o toast/navegação não esperam; os guards
        // anti-farm (posse + playId real no hub + não-self) são do members.
        void fetch('/api/studio/remix', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ playId: t.playId }),
        }).catch(() => {})
        toast.success(
          substituted ? REMIX_ART_NOTICE : 'Sua versão foi criada! Abrindo o Estúdio... 🎮',
        )
        router.push('/estudio')
      } catch {
        if (isCurrent()) toast.error('Não consegui criar a sua versão agora. Tente de novo!')
      } finally {
        if (remixBusyRef.current === operation) remixBusyRef.current = null
      }
    },
    [viewerId, router, remixTier, canRemix, remixOwner],
  )
  return handleRemix
}
