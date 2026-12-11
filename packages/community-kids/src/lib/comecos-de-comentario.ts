import type { BandVisual } from '@/lib/band-visual'

/** Os começos de um bom comentário: do que gostou, uma ideia e uma pergunta. */
export const COMECOS_DE_COMENTARIO = [
  { rotulo: 'Gostei de…', texto: 'Gostei de ' },
  { rotulo: 'Uma ideia:', texto: 'Uma ideia: ' },
  { rotulo: 'Como você fez…?', texto: 'Como você fez ' },
] as const

/**
 * Os começos do Inventor (proposta visual de 11/12/2026, prancha P10): o que testou, uma sugestão
 * para uma parte e uma dúvida. O guia: devolutiva específica sobre a produção, sem atacar a pessoa.
 */
export const COMECOS_DO_INVENTOR = [
  { rotulo: 'Testei e…', texto: 'Testei e ' },
  { rotulo: 'Uma sugestão para a parte…', texto: 'Uma sugestão para a parte ' },
  { rotulo: 'Fiquei com uma dúvida: como…?', texto: 'Fiquei com uma dúvida: como ' },
] as const

/** Os começos de comentário da faixa (o Inventor tem os dele; as outras, os do Construtor). */
export function comecosDoComentario(faixa: BandVisual | null) {
  return faixa === 'inventor' ? COMECOS_DO_INVENTOR : COMECOS_DE_COMENTARIO
}
