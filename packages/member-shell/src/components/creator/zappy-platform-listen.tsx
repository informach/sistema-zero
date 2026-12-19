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
  compacto = false,
  className,
}: {
  textos: readonly string[]
  rotulo?: string
  textoLivre?: boolean
  /** Só o ícone, num círculo (o "Ouvir" ao lado de um nome). */
  compacto?: boolean
  /** A pele da faixa (`fx-ouvir` na galeria do Estúdio da Faísca). */
  className?: string
}): ReactNode {
  return (
    <ZappyOuvirButton
      textos={textos}
      textoLivre={textoLivre}
      compacto={compacto}
      {...(rotulo ? { rotulo } : {})}
      {...(className ? { className } : {})}
    />
  )
}
