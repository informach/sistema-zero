'use client'

import { type AgeBand, isAgeBand } from '@sistemazero/core/age-bands'
import { desde } from '@sistemazero/member-shell/components/kids'
import { createContext, type ReactNode, useContext, useSyncExternalStore } from 'react'
import { type BandVisual, bandVisual } from '@/lib/band-visual'
import { usePlatformBand } from '../platform-supports'

const FaixaDaAulaContexto = createContext<AgeBand | null | undefined>(undefined)

/** Na aula vale a faixa da aula (a das ferramentas), que pode ser outra. */
export function FaixaDaAula({ band, children }: { band: AgeBand | null; children: ReactNode }) {
  return <FaixaDaAulaContexto.Provider value={band}>{children}</FaixaDaAulaContexto.Provider>
}

function assinarRaiz(avisar: () => void): () => void {
  const observador = new MutationObserver(avisar)
  observador.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-band', 'data-sz-faixa-plataforma'],
  })
  return () => observador.disconnect()
}

function faixaDaRaiz(): string | null {
  const { band, szFaixaPlataforma } = document.documentElement.dataset
  return band ?? szFaixaPlataforma ?? null
}

/**
 * A faixa da tela de agora: a da aula; nas páginas, a do `PlatformSupports`, que o servidor já
 * conhece (a tela certa aparece no primeiro quadro); no menu e nas janelas que moram fora dele, a
 * da raiz do documento. `null`: sem faixa (a entrada).
 */
export function useFaixa(): AgeBand | null {
  const daAula = useContext(FaixaDaAulaContexto)
  const daPlataforma = usePlatformBand()
  const daRaiz = useSyncExternalStore(assinarRaiz, faixaDaRaiz, () => null)
  if (daAula !== undefined) return daAula
  return daPlataforma ?? (isAgeBand(daRaiz) ? daRaiz : null)
}

/** Do Arquiteto em diante: janelas menores, festa em cartão, sem o Zappy ao lado de cada frase. */
export function useJovem(): boolean {
  const faixa = useFaixa()
  return faixa !== null && desde(faixa, 'arquiteto')
}

/** Faísca e Explorador: quando algo não dá certo, o caminho é chamar um adulto. */
export function useCrianca(): boolean {
  const faixa = useFaixa()
  return faixa === 'faisca' || faixa === 'explorador'
}

/** As faixas que ainda têm telas `fx-*` próprias; sai com a última delas. */
export function useFaixaVisual(): BandVisual | null {
  return bandVisual(useFaixa())
}
