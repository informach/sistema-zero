import { createContext, useContext } from 'react'

/**
 * FALAS GRAVADAS (Cena Viva, C5): a criança grava a própria voz para o bloco "falar". A gravação
 * fica no projeto, como som, e só toca no palco. Quem decide é a FAMÍLIA (a chave dos pais é da
 * plataforma): o host passa `recordedSpeechAllowed`, que vem DESLIGADO. Desligado, o gravador não
 * aparece. Ao contrário do laboratório do Multiplayer, NÃO é latchado: os pais podem mudar a
 * escolha com o editor aberto.
 */
const StudioRecordedSpeechContext = createContext<boolean>(false)

export const StudioRecordedSpeechProvider = StudioRecordedSpeechContext.Provider

/** `true` só quando o host liberou as falas gravadas (a escolha dos pais). */
export function useStudioRecordedSpeech(): boolean {
  return useContext(StudioRecordedSpeechContext)
}
