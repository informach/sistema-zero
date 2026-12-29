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
import { createPortal } from 'react-dom'
import { useReportActivityExpanded } from '../../lib/lesson-activity-expansion'
import { FACA_VOCE } from '../../lib/passos-da-parte'
import { AcoesDaAtividade } from '../atividade/acoes'
import { Balao, RotuloDaAtividade, usePecasDoKids } from '../kids'

// Fora do bloco a prática é independente. Na aula a mesa tem dois tamanhos.
export const DentroDoBloco = createContext<boolean | null>(null)

export function MolduraDaMissao({
  rotulo,
  programa,
  faixa,
  concluiu,
  children,
}: {
  faixa: AgeBand
  programa?: 'Digitação' | 'Oficina de Ideias' | null
  rotulo?: ReactNode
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
      const treino =
        barra.current?.parentElement?.querySelector<HTMLElement>('[data-treino-da-aula]')
      const botao = barra.current?.querySelector<HTMLElement>('button:last-child')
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
 * A missão do computador dentro da aula: o balão, o computador e, no pé da própria aula, a Dica, o
 * Recomeçar e o Conferir. No ensaio do Admin e no app da família o pé fica embaixo do computador.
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
  programa?: 'Digitação' | 'Oficina de Ideias' | null
  fala: ComponentProps<typeof Balao>
  /** Dica e Recomeçar; depois de acertar a última, Fazer de novo. */
  comandos: ReactNode
  /** Conferir; depois de acertar, a próxima missão. Sem ela, o verde é o da aula. */
  acao: ReactNode
  children: ReactNode
}>) {
  const kids = usePecasDoKids()
  const cheia = useContext(DentroDoBloco)
  const tela = useRef<HTMLDivElement>(null)
  const [peDaAula, acharPe] = useState<Element | null>(null)
  useLayoutEffect(() => {
    if (!kids) return
    // Duas missões na mesma parte não dividem o pé: a segunda guarda os botões com ela.
    const pe = tela.current?.closest('.sz-lesson-sections')?.querySelector('.sz-lesson-nav-inner')
    acharPe(pe && !pe.querySelector('.kz-pe-da-missao') ? pe : null)
  }, [kids])
  const destino = cheia ? null : peDaAula
  const pe =
    acao || comandos ? (
      <div className="kz-pe-da-missao" data-solto={destino ? undefined : ''}>
        {comandos ? <div>{comandos}</div> : null}
        {acao}
      </div>
    ) : null
  const missao = (
    <div ref={tela} className="kz-missao-corpo">
      <Balao largo {...fala} />
      {children}
      {destino && pe ? createPortal(pe, destino) : pe}
    </div>
  )
  // O ensaio avulso também usa o bloco, sem a linha de momentos do curso.
  return cheia === null ? (
    <MolduraDaMissao faixa={faixa} programa={programa}>
      {missao}
    </MolduraDaMissao>
  ) : (
    missao
  )
}
