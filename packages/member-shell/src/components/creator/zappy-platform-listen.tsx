'use client'

import type { ReactNode } from 'react'
import { ZappyOuvirButton } from '../zappy-ouvir-button'

/**
 * O "Ouvir" da plataforma para as telas de faixa do Pinta e do Molda (`renderPlatformListen` dos
 * dois pacotes): a voz do Zappy (ElevenLabs) pelo `ZappyOuvirButton`, o mesmo que o `pinta-client`
 * e o `molda-client` usam fora da aula. Os blocos de aula só o passam no Kids
 * (`LessonPlayerContextValue.creatorZappyVoice`).
 *
 * ⚠️ Só frases fixas da plataforma chegam aqui: as telas nunca mandam texto da criança.
 */
export function renderZappyPlatformListen({
  textos,
  rotulo,
}: {
  textos: readonly string[]
  rotulo?: string
}): ReactNode {
  return <ZappyOuvirButton textos={textos} {...(rotulo ? { rotulo } : {})} />
}
