'use client'

import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { type ReactNode, useEffect, useState } from 'react'
import { type MotivoDaSessao, pageSessionId } from '../lib/session-fetch'

export interface DocumentSessionBoundaryCopy {
  title: string
  text: string
  action: string
  /** Para onde o botão leva (navegação completa: a página nova relê a sessão). */
  href: string
}

/**
 * Cobre a tela quando a sessão que ABRIU este documento (`meta[name="sz-session"]`) não é mais a do
 * navegador: outra aba trocou o perfil, saiu ou entrou com outra conta. Usada pelo Kids (criança e
 * responsável) e pela área da família do Família. `checkUrl` responde `{sessionId}` da sessão de
 * agora; `storageKey` é o sinal entre abas do mesmo app (`notifySessionChange`).
 */
export function DocumentSessionBoundary({
  copy,
  checkUrl,
  storageKey = 'sz:kids:session-change',
  janela,
}: {
  checkUrl: string
  storageKey?: string
} & (
  | { copy: DocumentSessionBoundaryCopy; janela?: undefined }
  /** A janela do Kids no lugar da de sempre. Ela conta o motivo e leva de volta à entrada. */
  | { copy?: undefined; janela: (motivo: MotivoDaSessao) => ReactNode }
)) {
  const [motivo, setMotivo] = useState<MotivoDaSessao | null>(null)
  useEffect(() => {
    // Captura a identidade antes de qualquer troca de perfil neste navegador.
    const original = pageSessionId()
    let disposed = false
    let checking = false
    // Outra pessoa entrou vale mais que "passou do tempo": é o que impede guardar no nome errado.
    const cobrir = (novo: MotivoDaSessao) =>
      setMotivo((antes) => (antes === 'mudou' ? antes : novo))
    const changed = (event: Event) =>
      cobrir((event as CustomEvent<{ motivo?: MotivoDaSessao } | null>).detail?.motivo ?? 'mudou')
    const onStorage = (event: StorageEvent) => {
      if (event.key === storageKey) cobrir('mudou')
    }
    const check = async () => {
      if (document.visibilityState === 'hidden' || checking) return
      checking = true
      try {
        const response = await fetch(checkUrl, {
          cache: 'no-store',
          signal: AbortSignal.timeout(10_000),
        })
        if (!response.ok) return
        const current: { sessionId?: string | null } = await response.json()
        if (disposed || current.sessionId === original) return
        cobrir(current.sessionId ? 'mudou' : 'entrar')
      } catch {
        /* Rede fora não significa troca de perfil. */
      } finally {
        checking = false
      }
    }
    window.addEventListener('sz:session-changed', changed)
    window.addEventListener('storage', onStorage)
    window.addEventListener('focus', check)
    window.addEventListener('pageshow', check)
    document.addEventListener('visibilitychange', check)
    void check()
    const timer = window.setInterval(check, 60_000)
    return () => {
      disposed = true
      window.removeEventListener('sz:session-changed', changed)
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('focus', check)
      window.removeEventListener('pageshow', check)
      document.removeEventListener('visibilitychange', check)
      window.clearInterval(timer)
    }
  }, [checkUrl, storageKey])
  if (janela) return motivo ? janela(motivo) : null
  // Fechar (o X, o Esc ou o fundo) também revalida: continuar nesta página salvaria em nome
  // de quem não está mais aqui. Não há "fechar e seguir" — só o caminho de volta.
  const reopen = () => window.location.assign(copy.href)
  return (
    <Dialog
      open={motivo !== null}
      onClose={reopen}
      closeLabel="Fechar e abrir de novo"
      title={copy.title}
      footer={
        <Button onClick={reopen} className="min-h-11 rounded-full px-4">
          {copy.action}
        </Button>
      }
    >
      <p>{copy.text}</p>
    </Dialog>
  )
}
