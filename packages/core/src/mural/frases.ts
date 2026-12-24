/**
 * As frases prontas da convivência do Explorador (7 e 8 anos, proposta visual de 24/12/2026): no
 * Mural a criança elogia tocando numa frase, no lugar da caixa livre de comentário. A tela mostra
 * as três, e o Hub confere a mesma lista: um comentário livre do Explorador num jogo do Mural é
 * recusado, venha de onde vier. No Clube as frases são só um atalho (a conversa continua livre e
 * passa pela aprovação da equipe).
 */
export const FRASES_DO_MURAL = [
  { id: 'gostei', texto: 'Gostei', emoji: '❤️' },
  { id: 'ideia', texto: 'Ideia legal', emoji: '⭐' },
  { id: 'rir', texto: 'Me fez rir', emoji: '😂' },
] as const
export type FraseDoMural = (typeof FRASES_DO_MURAL)[number]

/** O corpo é exatamente uma das frases prontas do Mural (sem olhar a pontuação do fim). */
export function ehFraseDoMural(body: string): boolean {
  const limpo = body.trim().replace(/[!.]+$/, '')
  return FRASES_DO_MURAL.some((frase) => frase.texto === limpo)
}

/** Os atalhos da conversa do Clube. */
export const FRASES_DO_CLUBE = ['Que legal!', 'Como você fez?', 'Eu também!'] as const

/** As respostas prontas dos Recados da equipe. */
export const RESPOSTAS_DO_RECADO = ['Vou testar!', 'Consegui!', 'Não entendi'] as const
