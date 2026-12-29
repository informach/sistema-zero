import { Ouvir } from '@sistemazero/ui/kids'
import type { JSX } from 'react'
import { speak, speechAvailable } from '../core/deviceSpeech'

/**
 * O Ouvir redondo de uma frase FIXA do Estúdio: a voz do Zappy quando o host a liga; senão, a do
 * aparelho. Nome que a criança escreveu nunca entra em `texto` (ver `core/deviceSpeech.ts`).
 */
export function OuvirFrase({
  texto,
  rotulo,
  redondo = true,
}: {
  texto: string
  rotulo?: string
  redondo?: boolean
}): JSX.Element | null {
  if (!speechAvailable()) return null
  return <Ouvir redondo={redondo} rotulo={rotulo} onClick={() => speak(texto, { fixa: true })} />
}
