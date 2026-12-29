'use client'

import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import { useBodyScrollLock } from '@sistemazero/ui/scroll-lock'
import {
  type ComponentProps,
  createContext,
  type ReactNode,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { useReportActivityExpanded } from '../../lib/lesson-activity-expansion'
import { FACA_VOCE } from '../../lib/passos-da-parte'
import { AcoesDaAtividade } from '../atividade/acoes'
import { Balao, RotuloDaAtividade, usePecasDoKids } from '../kids'

// Fora do bloco a prática é independente. Na aula a mesa tem dois tamanhos.
export const DentroDoBloco = createContext<boolean | null>(null)

export function MolduraDaMissao({
  rotulo,
  programa,
  momentos,
  faixa,
  concluiu,
  children,
}: {
  faixa: AgeBand
  programa?: 'Digitação' | 'Oficina de Ideias' | 'Sonora' | null
  rotulo?: ReactNode
  /** As rodadas e o Rever: na tela larga, na mesma linha do selo e do Expandir. */
  momentos?: ReactNode
  concluiu?: boolean
  children: ReactNode
}) {
  const kids = usePecasDoKids()
  const nome = programa ?? 'Meu Computador'
  const { icone: Icone, cor } = FACA_VOCE
  const [cheia, ampliar] = useState(false)
  useEffect(() => {
    if (concluiu) ampliar(false)
  }, [concluiu])
  const barra = useRef<HTMLElement>(null)
  useBodyScrollLock(cheia)
  useReportActivityExpanded(cheia)
  useEffect(() => {
    if (!cheia) return
    function sair(e: KeyboardEvent) {
      if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('dialog[open]')) {
        ampliar(false)
      }
    }
    document.addEventListener('keydown', sair)
    return () => document.removeEventListener('keydown', sair)
  }, [cheia])
  const mudou = useRef(cheia)
  useLayoutEffect(() => {
    if (mudou.current !== cheia) {
      const treino = barra.current?.parentElement?.querySelector<HTMLElement>('.kz-dig')
      const botao = barra.current?.querySelector<HTMLElement>(':scope > button:last-child')
      const alvo = treino ?? botao
      alvo?.focus({ preventScroll: true })
    }
    mudou.current = cheia
  }, [cheia])
  return (
    <section
      data-band={faixa}
      data-ouvir="sempre"
      className="kz-missao-na-aula"
      aria-label={nome}
      data-cheia={cheia || undefined}
    >
      <header ref={barra}>
        <div>
          {rotulo ??
            (kids ? (
              <RotuloDaAtividade icone={Icone} cor={cor}>
                {FACA_VOCE.nome}
              </RotuloDaAtividade>
            ) : (
              <Icone aria-hidden />
            ))}
          <h3>{nome}</h3>
        </div>
        {momentos}
        <AcoesDaAtividade
          cheia={cheia}
          outras={[]}
          ampliar={{ onClick: () => ampliar(!cheia) }}
          enviar={null}
        />
      </header>
      <DentroDoBloco.Provider value={cheia}>{children}</DentroDoBloco.Provider>
    </section>
  )
}

/**
 * A missão do computador dentro da aula: o balão, o computador e, embaixo dele, no próprio cartão, a
 * Dica, o Recomeçar, o Desfazer e o Conferir. O pé da aula é só da aula: uma parte pode ter mais de uma
 * atividade, e cada uma recomeça e confere a sua (pedido dela, 29/12/2026).
 */
export function MissaoNaAula({
  faixa,
  programa,
  fala,
  comandos,
  acao,
  children,
}: Readonly<{
  faixa: AgeBand
  programa?: 'Digitação' | 'Oficina de Ideias' | 'Sonora' | null
  fala: ComponentProps<typeof Balao>
  /** Dica e Recomeçar; depois de acertar a última, Fazer de novo. */
  comandos: ReactNode
  /** Conferir; depois de acertar, a próxima missão. Na última, quem acende é a Próxima parte. */
  acao: ReactNode
  children: ReactNode
}>) {
  const missao = (
    <div className="kz-missao-corpo">
      <Balao largo {...fala} />
      {children}
      {acao || comandos ? (
        <div className="kz-pe-da-missao">
          {comandos}
          {acao}
        </div>
      ) : null}
    </div>
  )
  // O ensaio avulso também usa o bloco, sem a linha de momentos do curso.
  return useContext(DentroDoBloco) === null ? (
    <MolduraDaMissao faixa={faixa} programa={programa}>
      {missao}
    </MolduraDaMissao>
  ) : (
    missao
  )
}
