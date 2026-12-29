import { AvisoDaBarra, Botao } from '@sistemazero/ui/kids'
import { useEffect, useSyncExternalStore } from 'react'
import { COPY } from '../../../core/copy'
import type { SceneStorageObserver } from '../../../state/sceneStorageObserver'

export function SceneStorageNotice({ observer }: { observer: SceneStorageObserver }) {
  const snapshot = useSyncExternalStore(
    observer.subscribe,
    observer.getSnapshot,
    observer.getServerSnapshot,
  )
  useEffect(() => {
    const refresh = () => {
      void observer.refresh()
    }
    const onVisibility = () => {
      if (document.visibilityState === 'visible') refresh()
    }
    window.addEventListener('focus', refresh)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      window.removeEventListener('focus', refresh)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [observer])
  const copy = COPY.scene.storage
  const message =
    snapshot.issue === 'changed'
      ? COPY.scene.conflict
      : snapshot.issue === 'deleted'
        ? copy.deleted
        : snapshot.issue === 'unreadable'
          ? copy.unreadable
          : snapshot.notifications === 'unavailable'
            ? copy.unavailable
            : null
  if (!message) return null
  return (
    <AvisoDaBarra
      estado={snapshot.issue ? 'falhou' : 'aqui'}
      titulo={message}
      acao={
        <Botao papel="denovo" onClick={() => void observer.refresh()}>
          {copy.check}
        </Botao>
      }
    />
  )
}
