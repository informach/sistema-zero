'use client'

import { MoreHorizontal } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'

/**
 * O menu "…" de um post ou de uma resposta (prancha Conversa): Denunciar para o post dos outros,
 * Editar e Apagar para a própria resposta. Fecha no Esc, no clique fora e depois da escolha,
 * devolvendo o foco ao botão.
 */
export function MaisAcoes({
  rotulo,
  acoes,
}: {
  /** O nome do botão para o leitor de tela ("Mais ações: denunciar"). */
  rotulo: string
  acoes: readonly { rotulo: string; onClick: () => void; perigo?: boolean }[]
}) {
  const [aberto, setAberto] = useState(false)
  const raiz = useRef<HTMLDivElement>(null)
  const botao = useRef<HTMLButtonElement>(null)
  const menu = useId()
  useEffect(() => {
    if (!aberto) return
    const fora = (event: PointerEvent) => {
      if (!raiz.current?.contains(event.target as Node)) setAberto(false)
    }
    const esc = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setAberto(false)
      botao.current?.focus()
    }
    document.addEventListener('pointerdown', fora)
    document.addEventListener('keydown', esc)
    raiz.current?.querySelector<HTMLButtonElement>('[data-acao]')?.focus()
    return () => {
      document.removeEventListener('pointerdown', fora)
      document.removeEventListener('keydown', esc)
    }
  }, [aberto])
  return (
    <div ref={raiz} className="relative flex-none">
      <button
        ref={botao}
        type="button"
        aria-label={rotulo}
        aria-expanded={aberto}
        aria-controls={aberto ? menu : undefined}
        onClick={() => setAberto((v) => !v)}
        className="inline-grid size-11 place-items-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        <MoreHorizontal aria-hidden className="size-5" />
      </button>
      {aberto ? (
        <ul
          id={menu}
          className="sz-card absolute top-full right-0 z-20 m-0 mt-1 flex min-w-[11rem] list-none flex-col p-1.5"
        >
          {acoes.map((acao) => (
            <li key={acao.rotulo}>
              <button
                type="button"
                data-acao
                onClick={() => {
                  setAberto(false)
                  botao.current?.focus()
                  acao.onClick()
                }}
                className={
                  acao.perigo
                    ? 'flex min-h-11 w-full items-center rounded-lg px-3 text-left font-bold text-(--erro) hover:bg-(--erro-suave)'
                    : 'flex min-h-11 w-full items-center rounded-lg px-3 text-left font-bold hover:bg-muted'
                }
              >
                {acao.rotulo}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}
