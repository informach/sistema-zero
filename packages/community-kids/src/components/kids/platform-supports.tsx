'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  type ApoiosDeUso,
  apoiosDeUso,
  type KidsPlatformPreferences,
} from '@sistemazero/core/kids-platform'
import { avisarApoios, ouvirApoios } from '@sistemazero/member-shell/lib/apoios-evento'
import { Apoios, ApoiosDaGaleriaContexto } from '@sistemazero/ui/kids'
import { createContext, type ReactNode, useContext, useEffect, useState } from 'react'
import { savePlatformPreference } from '@/lib/save-platform-preference'

interface Supports {
  band: AgeBand | null
  preferences: KidsPlatformPreferences | undefined
  /** Os quatro apoios de uso já resolvidos (o guardado ou o padrão da faixa). */
  apoios: ApoiosDeUso
  readOnly: boolean
  save: (patch: Omit<KidsPlatformPreferences, 'version'>) => Promise<void>
}
const Context = createContext<Supports | null>(null)

export function PlatformSupports({
  band,
  initial,
  viewerId,
  readOnly,
  children,
}: {
  band: AgeBand | null
  initial?: KidsPlatformPreferences
  viewerId: string
  readOnly: boolean
  children: ReactNode
}) {
  const [preferences, setPreferences] = useState(initial)
  const apoios = apoiosDeUso(preferences, band)
  const large = apoios.largeControls
  const reduced = apoios.reducedMotion
  // Palavras e Ouvir só mexem na página quando a pessoa ESCOLHEU (o padrão de cada tela continua):
  // desligar o Ouvir esconde o botão; sem escolha, nenhum Ouvir que já existe some.
  const words = preferences?.words
  const listen = preferences?.listen
  // O menu das ferramentas gravou os apoios no mesmo perfil: a página segue, sem recarregar.
  useEffect(
    () =>
      ouvirApoios(viewerId, (platform) =>
        setPreferences((previous) => ({ ...previous, ...platform, version: 1 })),
      ),
    [viewerId],
  )
  // A faixa na raiz do documento: as celebrações e as janelas abertas por cima da página ficam fora
  // do envoltório abaixo e também precisam do estilo da faixa (`[data-band="arquiteto"]`).
  useEffect(() => {
    if (!band) return
    const root = document.documentElement
    root.dataset.band = band
    return () => {
      delete root.dataset.band
    }
  }, [band])
  useEffect(() => {
    const root = document.documentElement
    root.dataset.szLargeControls = String(large)
    root.dataset.szReducedMotion = String(reduced)
    // "Palavras junto aos ícones" e "Botão para ouvir" (12/12/2026): o CSS da plataforma os lê.
    if (words === undefined) delete root.dataset.szPalavras
    else root.dataset.szPalavras = String(words)
    if (listen === undefined) delete root.dataset.szOuvir
    else root.dataset.szOuvir = String(listen)
    window.dispatchEvent(new Event('sz-platform-supports'))
    return () => {
      delete root.dataset.szLargeControls
      delete root.dataset.szReducedMotion
      delete root.dataset.szPalavras
      delete root.dataset.szOuvir
      window.dispatchEvent(new Event('sz-platform-supports'))
    }
  }, [large, reduced, words, listen])
  async function save(patch: Omit<KidsPlatformPreferences, 'version'>) {
    if (readOnly) throw new Error('Esta sessão permite apenas consulta.')
    await savePlatformPreference(viewerId, patch)
    const next: KidsPlatformPreferences = { ...preferences, ...patch, version: 1 }
    setPreferences(next)
    // As ferramentas abertas nesta página seguem a mesma escolha.
    avisarApoios(viewerId, next)
  }
  return (
    <Context.Provider value={{ band, preferences, apoios, readOnly, save }}>
      <div
        className="contents"
        data-band={band ?? undefined}
        data-sz-large-controls={String(large)}
        data-sz-reduced-motion={String(reduced)}
        data-sz-palavras={words === undefined ? undefined : String(words)}
        data-sz-ouvir={listen === undefined ? undefined : String(listen)}
      >
        <ApoiosDaGaleriaContexto.Provider
          value={
            band ? (
              <Apoios faixa={band} apoios={apoios} somenteLeitura={readOnly} onMudar={save} />
            ) : null
          }
        >
          {children}
        </ApoiosDaGaleriaContexto.Provider>
      </div>
    </Context.Provider>
  )
}

export function usePlatformSupports() {
  const value = useContext(Context)
  if (!value) throw new Error('Preferências precisam do contexto de apresentação.')
  return value
}

/** A faixa da apresentação, ou `null` fora do contexto (testes e telas sem o envoltório). */
export function usePlatformBand(): AgeBand | null {
  return useContext(Context)?.band ?? null
}
