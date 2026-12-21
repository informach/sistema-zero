'use client'

import { INVENTOR_WORK_LIMITS } from '@sistemazero/core/creations/inventor-work'
import type { ReactNode } from 'react'
import { VoiceInputButton } from '../voice-input/voice-input-button'

/**
 * O que o host do Kids dá à tela do Inventor no Pinta e no Molda (plano "Pinta e Molda do
 * Inventor", 17/12/2026), fora o "Como fazer" e a tela cheia (`useFaiscaToolHost`). Desde o plano
 * "Arquiteto no Pinta e no Molda" (17/12/2026) vale igual para a tela do Arquiteto: quem decide a
 * faixa é a página (`community-kids/src/server/inventor-host.ts`, Inventor e Arquiteto pelo nome).
 *
 * ⚠️ Registro, créditos e plano são texto da criança: ficam no arquivo e nunca vão à voz da
 * plataforma (`renderPlatformListen`). O "Falar" daqui só transcreve a fala dela para a caixa; o
 * "Ouvir o que eu falei" do botão é a voz do aparelho (`textoLivre`).
 */

export interface InventorVoiceInputProps {
  rotulo: string
  onTexto: (texto: string) => void
}

/**
 * O "Falar" do Registro: o `VoiceInputButton` de sempre, com a mesma régua dos outros usos (só no
 * Kids, com a fala ligada pelos pais no próprio perfil, nunca na sessão de suporte; quem decide é a
 * página). Cada fala chega sozinha em `onTexto` (a caixa é da tela do pacote, que junta e corta no
 * teto do campo); o teto daqui é o maior texto do Registro.
 */
export function inventorVoiceInput(
  viewerId: string | null,
  enabled: boolean,
  context: string,
): ((props: InventorVoiceInputProps) => ReactNode) | undefined {
  if (!enabled || !viewerId) return undefined
  return ({ rotulo, onTexto }) => (
    <VoiceInputButton
      viewerId={viewerId}
      context={context}
      value=""
      maxLength={INVENTOR_WORK_LIMITS.seenText}
      label={rotulo}
      onChange={onTexto}
      onSpoken={() => {}}
    />
  )
}
