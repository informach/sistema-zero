'use client'

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { createPortal } from 'react-dom'

type Marca = (lugar: HTMLElement | null) => void
type AoCeder = () => void

const Lugar = createContext<{
  lugar: HTMLElement | null
  marcar: Marca
  aberto: boolean
  ocupar: (aoCeder: AoCeder) => () => void
  embaixo: HTMLElement | null
  marcarEmbaixo: Marca
} | null>(null)

/**
 * Quem hospeda uma ferramenta põe em volta dela, para os painéis da plataforma (a ajuda, a missão do
 * plano) abrirem no lugar que a ferramenta marcou por dentro, embaixo da barra. Se ela não marcou
 * nenhum, o painel abre ao lado da ferramenta inteira, que encolhe. Só cabe um de cada vez.
 */
export function LugaresDoPainel({ children }: { children: ReactNode }) {
  const [deDentro, marcar] = useState<HTMLElement | null>(null)
  const [aoLado, marcarAoLado] = useState<HTMLElement | null>(null)
  const [embaixo, marcarEmbaixo] = useState<HTMLElement | null>(null)
  const [aberto, setAberto] = useState(false)
  const quemEsta = useRef<AoCeder | null>(null)
  const ocupar = useCallback((aoCeder: AoCeder) => {
    const antes = quemEsta.current
    quemEsta.current = aoCeder
    setAberto(true)
    antes?.()
    return () => {
      if (quemEsta.current !== aoCeder) return
      quemEsta.current = null
      setAberto(false)
    }
  }, [])
  const lugar = deDentro ?? aoLado
  const valor = useMemo(
    () => ({ lugar, marcar, aberto, ocupar, embaixo, marcarEmbaixo }),
    [lugar, aberto, ocupar, embaixo],
  )
  return (
    <Lugar.Provider value={valor}>
      <div className="kz-com-painel">
        <div>{children}</div>
        <div ref={marcarAoLado} className="kz-lugar-do-painel" />
      </div>
    </Lugar.Provider>
  )
}

/** A ferramenta põe em volta de si: sem quem hospede (a aula, a Família), ela mesma dá o lugar. */
export function LugarDaFerramenta({ children }: { children: ReactNode }) {
  return useContext(Lugar) ? children : <LugaresDoPainel>{children}</LugaresDoPainel>
}

/** A ferramenta põe no fim da linha do trabalho. Sem painel aberto, não ocupa nada. */
export function LugarDoPainel() {
  return <div ref={useContext(Lugar)?.marcar} className="kz-lugar-do-painel" />
}

/**
 * Onde ficam, no celular, o que é da criação ("Carinhas") e o último botão ("Pronto!"): perto do
 * trabalho, largos, no lugar da barra cheia. Em tela maior não ocupa nada.
 */
export function LugarDoFim() {
  return <div ref={useContext(Lugar)?.marcarEmbaixo} className="kz-lugar-do-fim" />
}

/** O lugar que a ferramenta marcou com o `LugarDoFim`, para a barra. */
export function useLugarDoFim(): HTMLElement | null {
  return useContext(Lugar)?.embaixo ?? null
}

/** Há um painel da plataforma aberto agora: o que ele cobrir fica parado. */
export function usePainelAberto(): boolean {
  return useContext(Lugar)?.aberto ?? false
}

/**
 * Leva o painel de quem hospeda até o lugar dele. Abrir um tira o outro: quem estava é avisado por
 * `aoCeder`. Sem `LugaresDoPainel` em volta, o painel fica preso no lado direito da tela.
 */
export function PainelDaPlataforma({
  aoCeder,
  children,
}: {
  aoCeder: () => void
  children: ReactNode
}) {
  const casa = useContext(Lugar)
  const ocupar = casa?.ocupar
  const ceder = useRef(aoCeder)
  useEffect(() => {
    ceder.current = aoCeder
  }, [aoCeder])
  useEffect(() => ocupar?.(() => ceder.current()), [ocupar])
  return casa?.lugar ? (
    createPortal(children, casa.lugar)
  ) : (
    <div className="kz-lugar-do-painel kz-lugar-do-painel--preso">{children}</div>
  )
}
