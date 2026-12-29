'use client'

import { type StudioZappyVoice, setStudioZappyVoice } from '@sistemazero/studio/zappy-voice'
import { useEffect } from 'react'
import { trechosDaFala } from '../use-scene-voice'
import {
  dividirRoteiros,
  resolverVozesDaPlataforma,
  useFallbackNavegador,
  useVozDoZappyNaPlataforma,
  vozesJaResolvidas,
} from '../voz-zappy-plataforma'

/** Os roteiros de uma fala do Estúdio (os mesmos que o `ZappyOuvirButton` pede à rota). */
function roteirosDe(texto: string): readonly string[] {
  return dividirRoteiros(trechosDaFala([texto]).roteiros)
}

/**
 * A voz do Zappy no Estúdio (16/12/2026): liga o encaixe do pacote do Estúdio
 * (`@sistemazero/studio/zappy-voice`) na rota da voz da plataforma
 * (`POST /api/voz-zappy/falas`, no Kids e no Família). Assim o "segurar para ouvir", os menus e o painel
 * de arrumação da Cena Viva falam no Zappy (ElevenLabs), com o mesmo cache de página, a mesma
 * cota e a mesma pausa depois de uma falha do "Ouvir" da plataforma.
 *
 * ⚠️ O Estúdio só manda aqui a fala TODA do código (`speak(texto, { fixa: true })`); o nome de um
 * desenho do projeto fica na voz do aparelho. A rota ainda tira o nome da criança e passa a régua
 * do tutor (segunda barreira).
 *
 * Sem o provedor ligado, o Estúdio mantém as instruções em texto.
 */
export const vozDoZappyParaOEstudio: StudioZappyVoice = {
  ready(texto) {
    const roteiros = roteirosDe(texto)
    if (!roteiros.length) return null
    return vozesJaResolvidas(roteiros)
  },
  resolve(texto, signal) {
    const roteiros = roteirosDe(texto)
    if (!roteiros.length) return Promise.resolve(null)
    return resolverVozesDaPlataforma(roteiros, signal)
  },
}

export function VozDoZappyNoEstudio(): null {
  const ativa = useVozDoZappyNaPlataforma()
  const fallbackToBrowser = useFallbackNavegador()
  useEffect(() => {
    if (!ativa) return
    return setStudioZappyVoice({ ...vozDoZappyParaOEstudio, fallbackToBrowser })
  }, [ativa, fallbackToBrowser])
  return null
}
