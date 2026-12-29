import type { AgeBand } from '../age-bands'

/**
 * As frases prontas do Mural nas duas primeiras faixas: a criança diz o que achou tocando numa
 * figura, no lugar da caixa livre de comentário. Cada frase é uma reação (o `emoji` que o Hub
 * guarda), então a tela e o Hub leem a mesma lista: um texto que não está aqui é recusado, venha de
 * onde vier. Do Construtor em diante a criança escreve e a equipe olha antes.
 */
export interface FraseDoMural {
  id: string
  texto: string
  emoji: string
}

export const FRASES_DO_MURAL = {
  /** A primeira é o "Gostei!" do lado do Jogar; as outras três são os recadinhos (25/12/2026). */
  faisca: [
    { id: 'gostei', texto: 'Gostei!', emoji: '❤️' },
    { id: 'amei', texto: 'Amei!', emoji: '🤩' },
    { id: 'lindo', texto: 'Ficou lindo!', emoji: '⭐' },
    { id: 'diverti', texto: 'Me diverti!', emoji: '😂' },
  ],
  explorador: [
    { id: 'gostei', texto: 'Gostei', emoji: '❤️' },
    { id: 'ideia', texto: 'Ideia legal', emoji: '⭐' },
    { id: 'rir', texto: 'Me fez rir', emoji: '😂' },
  ],
} as const satisfies Partial<Record<AgeBand, readonly FraseDoMural[]>>

/** As frases prontas da faixa; `null` quando a faixa escreve com as próprias palavras. */
export function frasesDoMural(faixa: AgeBand | null): readonly FraseDoMural[] | null {
  return faixa === 'faisca' || faixa === 'explorador' ? FRASES_DO_MURAL[faixa] : null
}

const semPonto = (texto: string) => texto.trim().replace(/[!.]+$/, '')

/** O corpo é exatamente uma das frases prontas da faixa (sem olhar a pontuação do fim). */
export function ehFraseDoMural(body: string, faixa: AgeBand | null): boolean {
  return frasesDoMural(faixa)?.some((frase) => semPonto(frase.texto) === semPonto(body)) ?? false
}

/** Os atalhos da conversa do Clube. */
export const FRASES_DO_CLUBE = ['Que legal!', 'Como você fez?', 'Eu também!'] as const

/** As respostas prontas dos Recados da equipe. */
export const RESPOSTAS_DO_RECADO = ['Vou testar!', 'Consegui!', 'Não entendi'] as const
