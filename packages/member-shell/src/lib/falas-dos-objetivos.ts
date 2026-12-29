import type { LessonCopy } from './lesson-copy'

interface Objetivo {
  id: string
  label: string
  hint?: string | null
  optional?: boolean
}

/**
 * O que o Ouvir da faixa de objetivos diz (Faísca e Explorador): o mesmo que a tela mostra, uma
 * fala por frase, porque a voz guardada do Zappy é procurada frase por frase. `vencido`: a criança
 * mexeu no projeto depois de verificar, e o resultado guardado já não vale.
 */
export function falasDosObjetivos({
  verificacao,
  objetivos,
  estadoDe,
  vencido,
  retorno,
}: {
  verificacao: LessonCopy['verificacao']
  objetivos: readonly Objetivo[]
  estadoDe: (id: string) => 'passed' | 'failed' | 'unchecked'
  vencido: boolean
  retorno: string
}): string[] {
  const falaDe = (o: Objetivo) => {
    const estado = vencido ? 'unchecked' : estadoDe(o.id)
    const situacao =
      estado === 'passed'
        ? `${verificacao.estadoCumprido}.`
        : estado === 'failed'
          ? `${verificacao.estadoFalta}.`
          : ''
    const dica = estado === 'failed' && o.hint ? `${verificacao.dica}: ${o.hint}` : ''
    return [o.label, situacao, dica].filter(Boolean).join(' ')
  }
  const extras = objetivos.filter((o) => o.optional)
  return [
    verificacao.objetivos,
    vencido ? verificacao.mudou : '',
    ...objetivos.filter((o) => !o.optional).map(falaDe),
    ...(extras.length > 0
      ? [`${verificacao.extras}.`, verificacao.extrasNota, ...extras.map(falaDe)]
      : []),
    vencido ? '' : retorno,
  ].filter(Boolean)
}
