'use client'

import { clsx } from 'clsx'
import { ChevronUp } from 'lucide-react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { Botao } from './botao'
import { PainelDaPlataforma } from './lugar-do-painel'
import { PainelDoEditor } from './painel'

/**
 * O painel que acompanha o trabalho: a missão do plano, "Minha ideia". Aberto, fica no lugar da
 * ajuda, e um tira o outro; fechado, vira uma linha no pé com o resumo e o botão que o traz de volta.
 * Quem usa põe no fim da coluna da ferramenta.
 */
export function PainelComResumo({
  titulo,
  abrir,
  aberto,
  onMudar,
  resumo,
  avisos,
  ouvir,
  pe,
  className,
  children,
}: {
  titulo: string
  /** O botão da linha do pé: "Ver a missão". */
  abrir: string
  aberto: boolean
  onMudar: (aberto: boolean) => void
  /** O que fica à vista com o painel fechado. */
  resumo: ReactNode
  /** O que não pode sumir: a falha e o que falta resolver. Aparece aberto e fechado. */
  avisos?: ReactNode
  ouvir?: ReactNode
  pe?: ReactNode
  className?: string
  children: ReactNode
}) {
  // A ajuda abriu no lugar dele. Não muda a escolha guardada de quem usa.
  const [cedeu, setCedeu] = useState(false)
  // Só puxa o foco quando a criança abriu ou fechou, nunca quando a tela já nasce com ele.
  const tocou = useRef(false)
  const botao = useRef<HTMLSpanElement>(null)
  const aVista = aberto && !cedeu

  useEffect(() => {
    if (aVista || !tocou.current) return
    tocou.current = false
    botao.current?.querySelector('button')?.focus({ preventScroll: true })
  }, [aVista])

  if (aVista)
    return (
      <PainelDaPlataforma aoCeder={() => setCedeu(true)}>
        <PainelDoEditor
          titulo={titulo}
          ouvir={ouvir}
          pe={pe}
          quieto={!tocou.current}
          className={className}
          onFechar={() => {
            tocou.current = true
            onMudar(false)
          }}
        >
          {avisos}
          {children}
        </PainelDoEditor>
      </PainelDaPlataforma>
    )
  return (
    <section aria-label={titulo} className={clsx('kz-resumo-do-painel', className)}>
      {avisos}
      <div>
        <span className="kz-resumo-do-painel__texto">{resumo}</span>
        <span ref={botao}>
          <Botao
            papel="outro"
            icone={ChevronUp}
            onClick={() => {
              tocou.current = true
              setCedeu(false)
              onMudar(true)
            }}
          >
            {abrir}
          </Botao>
        </span>
      </div>
    </section>
  )
}
