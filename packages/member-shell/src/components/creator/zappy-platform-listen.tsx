'use client'

import type { ReactNode } from 'react'
import { ZappyOuvirButton } from '../zappy-ouvir-button'

/**
 * O "Ouvir" da plataforma para as telas de faixa do Pensa, do Pinta e do Molda: a voz do Zappy (ElevenLabs) pelo `ZappyOuvirButton`, o mesmo que o `pinta-client`
 * e o `molda-client` usam fora da aula. Os blocos de aula só o passam no Kids
 * (`LessonPlayerContextValue.creatorZappyVoice`).
 *
 * ⚠️ O Pensa marca a fala da criança com textoLivre para usar só a voz local.
 */
export function renderZappyPlatformListen({
  textos,
  rotulo,
  textoLivre = false,
}: {
  textos: readonly string[]
  rotulo?: string
  textoLivre?: boolean
}): ReactNode {
  return (
    <ZappyOuvirButton textos={textos} textoLivre={textoLivre} {...(rotulo ? { rotulo } : {})} />
  )
}
