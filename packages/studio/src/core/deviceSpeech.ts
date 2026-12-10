/**
 * A voz do aparelho (`speechSynthesis`) para quem ainda não lê: o "segurar para ouvir" do editor
 * da Faísca e o "Ouvir" da nova criação da Cena Viva. Módulo puro (sem Blockly), para a lista de
 * projetos não carregar o editor.
 */
export function speechAvailable(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance === 'function'
  )
}

function localPortugueseVoice(): SpeechSynthesisVoice | null {
  try {
    const voices = window.speechSynthesis.getVoices()
    return (
      voices.find((v) => v.localService && v.lang.toLowerCase() === 'pt-br') ??
      voices.find((v) => v.localService && v.lang.toLowerCase().startsWith('pt')) ??
      null
    )
  } catch {
    return null
  }
}

export function speak(text: string): void {
  if (!speechAvailable() || !text) return
  try {
    window.speechSynthesis.cancel()
    const utterance = new window.SpeechSynthesisUtterance(text)
    utterance.lang = 'pt-BR'
    utterance.rate = 0.95
    // A voz do próprio aparelho, quando houver: a fala leva o nome dos desenhos da criança, e a voz
    // padrão do navegador pode ser um serviço remoto.
    const voice = localPortugueseVoice()
    if (voice) utterance.voice = voice
    window.speechSynthesis.speak(utterance)
  } catch {
    // Sem voz no aparelho: nada é dito, e o resto do Estúdio segue.
  }
}
