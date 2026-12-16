'use client'

import {
  type EsperaDaFaixaProps,
  type EstadosDaFaixa,
  EstadosDaFaixaProvider,
  type NaoAbriuDaFaixaProps,
  type SeloDeSalvarDaFaixaProps,
} from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import { createContext, type ReactNode, useContext, useSyncExternalStore } from 'react'
import { type BandVisual, bandVisual } from '@/lib/band-visual'
import { FaiscaEspera, FaiscaNaoAbriu, FERRAMENTA_DO_ESTADO } from '../faisca/faisca-estados'
import { FaiscaSelo } from '../faisca/faisca-selo'

/**
 * A faixa dos estados de espera e de falha (canvas "Estados da Faísca", 16/12/2026).
 *
 * Nas páginas, a faixa da raiz (`data-sz-faixa-plataforma`, que o `FaixaNaRaiz` do menu marca):
 * lida pelo `useSyncExternalStore`, então o servidor e a primeira pintura do cliente ficam sem
 * faixa (a espera de sempre) e a troca acontece quando o menu marca a raiz, sem diferença na
 * hidratação. Na aula, a faixa da aula (`FaixaDaAula`, a das ferramentas), que pode ser outra.
 */
const FaixaDaAulaContexto = createContext<BandVisual | null | undefined>(undefined)

export function FaixaDaAula({
  visual,
  children,
}: {
  visual: BandVisual | null
  children: ReactNode
}) {
  return <FaixaDaAulaContexto.Provider value={visual}>{children}</FaixaDaAulaContexto.Provider>
}

function assinarRaiz(avisar: () => void): () => void {
  const observador = new MutationObserver(avisar)
  observador.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-sz-faixa-plataforma'],
  })
  return () => observador.disconnect()
}

function faixaDaRaiz(): string | null {
  return document.documentElement.dataset.szFaixaPlataforma ?? null
}

/** A faixa visual da tela de agora: a da aula, senão a da raiz. */
export function useFaixaDosEstados(): BandVisual | null {
  const daAula = useContext(FaixaDaAulaContexto)
  const daRaiz = useSyncExternalStore(assinarRaiz, faixaDaRaiz, () => null)
  if (daAula !== undefined) return daAula
  return bandVisual(daRaiz as Parameters<typeof bandVisual>[0])
}

function EsperaKids({ ferramenta, padrao, zappy }: EsperaDaFaixaProps) {
  const visual = useFaixaDosEstados()
  return visual === 'faisca' ? <FaiscaEspera ferramenta={ferramenta} zappy={zappy} /> : padrao
}

function NaoAbriuKids({ ferramenta, titulo, detalhe, tentarDeNovo, padrao }: NaoAbriuDaFaixaProps) {
  const visual = useFaixaDosEstados()
  if (visual !== 'faisca') return padrao
  const dados = FERRAMENTA_DO_ESTADO[ferramenta ?? 'jogo']
  return (
    <FaiscaNaoAbriu
      titulo={titulo ?? dados.naoAbriu}
      detalhe={detalhe ?? dados.guardado}
      tentarDeNovo={tentarDeNovo}
    />
  )
}

/** O selo de salvar do bloco da aula: a nuvem grande da Faísca ou a pílula de sempre. */
function SeloKids(props: SeloDeSalvarDaFaixaProps) {
  const visual = useFaixaDosEstados()
  return visual === 'faisca' ? <FaiscaSelo {...props} /> : props.padrao
}

const ESTADOS: EstadosDaFaixa = { Espera: EsperaKids, NaoAbriu: NaoAbriuKids, Selo: SeloKids }

/** Liga os estados da faixa para o member-shell (editores, blocos da aula). Mora no layout `(app)`. */
export function EstadosDaFaixaKids({ children }: { children: ReactNode }) {
  return <EstadosDaFaixaProvider estados={ESTADOS}>{children}</EstadosDaFaixaProvider>
}
