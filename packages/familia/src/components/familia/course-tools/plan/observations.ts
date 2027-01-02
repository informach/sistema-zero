import type { Use } from '@sistemazero/core/course-tools/plan'

const responses: Record<Use, readonly string[]> = {
  Assistir: [
    'Voltou o vídeo pra conferir',
    'Me explicou do jeito dele',
    'Fez uma pergunta nova',
    'Me chamou pra ver',
  ],
  Jogar: [
    'Me mostrou uma jogada',
    'Tentou de outro jeito',
    'Me ensinou um truque',
    'Me contou onde travou',
  ],
  Comunicar: [
    'Escutou até o fim',
    'Fez uma pergunta de volta',
    'Explicou de outro jeito',
    'Me contou o que a pessoa respondeu',
  ],
  Pesquisar: [
    'Fez uma pergunta nova',
    'Mudou as palavras da busca',
    'Comparou duas respostas',
    'Me mostrou onde achou',
  ],
  Criar: [
    'Fez do jeito dele',
    'Testou o que fez',
    'Mudou uma parte e me mostrou',
    'Me contou como teve a ideia',
  ],
}
export function observations(use: Use, girl: boolean) {
  return responses[use].map((text) => text.replace(' dele', girl ? ' dela' : ' dele'))
}
