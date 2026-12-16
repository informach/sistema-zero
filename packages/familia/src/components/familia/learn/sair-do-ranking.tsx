'use client'

import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { useEffect, useState } from 'react'
import { lerPreferenciasDeUso } from '@/components/familia/account/como-prefiro-usar'

/**
 * Sair do ranking e da liga (redesenho do Família pelo perfil Realizador, 12/12/2026; guia: não
 * exigir competição). Desligado, a pessoa continua vendo a própria posição; para os outros ela
 * aparece sem nome nem foto. Volta atrás com um toque.
 */
export function SairDoRanking({ viewerId }: { viewerId: string }) {
  const [aparece, setAparece] = useState<boolean | null>(null)
  const [erro, setErro] = useState(false)
  useEffect(() => {
    let vivo = true
    lerPreferenciasDeUso(viewerId).then((prefs) => {
      const lido = prefs as { leagueSelfOnly?: boolean } | null
      // Sem escolha, o adulto não aparece (16/12/2026): o members manda o valor efetivo, e sem
      // leitura o interruptor fica desligado.
      if (vivo) setAparece(lido ? lido.leagueSelfOnly !== true : false)
    })
    return () => {
      vivo = false
    }
  }, [viewerId])

  async function trocar() {
    if (aparece === null) return
    const proximo = !aparece
    setAparece(proximo)
    setErro(false)
    const response = await fetch('/api/members/preferences', {
      method: 'PUT',
      headers: { 'content-type': 'application/json', 'x-sz-viewer': viewerId },
      body: JSON.stringify({ platform: { version: 1, leagueSelfOnly: !proximo } }),
    }).catch(() => null)
    if (!response?.ok) {
      setAparece(!proximo)
      setErro(true)
    }
  }

  return (
    <div className="sz-card flex flex-wrap items-center gap-3 px-5 py-4">
      <div className="flex min-w-0 flex-1 flex-col">
        <strong>Aparecer no ranking e na liga para os outros</strong>
        <span className="text-muted-foreground text-sm">
          Participar não é obrigatório. Desligado, você ainda vê a sua posição; os outros não veem o
          seu nome nem a sua foto.
        </span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={aparece ?? false}
        aria-label="Aparecer no ranking e na liga para os outros"
        disabled={aparece === null}
        onClick={trocar}
        className="relative h-7 w-12 shrink-0 rounded-full bg-muted transition-colors aria-checked:bg-primary disabled:opacity-50"
      >
        <span
          aria-hidden
          className={`absolute top-1 left-1 size-5 rounded-full bg-white shadow transition-transform ${aparece === true ? 'translate-x-5' : ''}`}
        />
      </button>
      {erro ? (
        <p role="alert" className="w-full text-destructive text-sm">
          Não deu para guardar agora. Tente de novo.
        </p>
      ) : null}
    </div>
  )
}
