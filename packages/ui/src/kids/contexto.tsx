'use client'

import { createContext, type ReactNode, useContext, useMemo } from 'react'

/** O botão "Chamar um adulto" da plataforma, com a tela que a criança mostra. */
export type ChamarAdulto = (opcoes: { cheio?: boolean }) => ReactNode

/** O jeito do Zappy: falando, contente, pensando, dormindo ou festejando. */
export type JeitoDoZappy = 'speaking' | 'happy' | 'thinking' | 'sleeping' | 'celebrating'

/**
 * As cenas da família que os componentes divididos mostram: o prêmio, o adulto que ajuda, a turma
 * (Dedé, Debinha e o Zappy, na abertura e nas pausas da prova) e a comemoração com a taça.
 */
export type CenaDaFamilia = 'familia' | 'premio' | 'adulto' | 'turma' | 'vitoria' | 'rosto-helena'

/** Apoios do perfil para as galerias que abrem o editor original, sem controles pedagógicos. */
export const ApoiosDaGaleriaContexto = createContext<ReactNode>(null)

const PecasDoKidsContexto = createContext<{
  chamarAdulto?: ChamarAdulto
  zappy?: (jeito: JeitoDoZappy) => ReactNode
  familia?: (cena: CenaDaFamilia) => ReactNode
} | null>(null)

/**
 * O community-kids liga as peças do design system para os componentes que ele divide com o Família e
 * a Escola (os blocos da aula, o Ouvir). Fora dele, esses componentes seguem o desenho da casa.
 */
export function PecasDoKids({
  children,
  chamarAdulto,
  zappy,
  familia,
}: {
  children: ReactNode
  /** Para as ferramentas, que não importam nada do community-kids. Funções estáveis. */
  chamarAdulto?: ChamarAdulto
  /** O Zappy animado. */
  zappy?: (jeito: JeitoDoZappy) => ReactNode
  /** Dedé, Debinha e os adultos, na idade da faixa. */
  familia?: (cena: CenaDaFamilia) => ReactNode
}) {
  const valor = useMemo(() => ({ chamarAdulto, zappy, familia }), [chamarAdulto, zappy, familia])
  return <PecasDoKidsContexto.Provider value={valor}>{children}</PecasDoKidsContexto.Provider>
}

export function usePecasDoKids(): boolean {
  return useContext(PecasDoKidsContexto) !== null
}

/** `undefined` fora do Kids: quem chama mostra outra saída. */
export function useChamarAdulto(): ChamarAdulto | undefined {
  return useContext(PecasDoKidsContexto)?.chamarAdulto
}

/** O Zappy nas ferramentas: animado no Kids, parado onde a plataforma não o oferece. */
export function ZappyDaCasa({ jeito = 'speaking' }: { jeito?: JeitoDoZappy }) {
  const zappy = useContext(PecasDoKidsContexto)?.zappy
  return zappy ? zappy(jeito) : <img src={`/zappy/${jeito}.webp`} alt="" />
}

/** A cena da família. Some onde a plataforma não a oferece. */
export function FamiliaDaCasa({ cena }: { cena: CenaDaFamilia }) {
  return useContext(PecasDoKidsContexto)?.familia?.(cena) ?? null
}
