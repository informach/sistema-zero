import basic from './casos.json'
import { ehJogoDoAno, semOsJogosDoAno } from './jogos-do-ano'

// A correção do simulado usa só as identidades do Básico. Não depende do player nem dos demais mapas.
// A partida é reconhecida pela identidade: o nome dela é da criança e pode mudar.
const ids = new Set(basic.map((item) => item.id))
export const TOTAL_ATIVIDADES_BASICAS = ids.size
const doQuadro = ({ activityId }: { activityId: string }) => ids.has(activityId)

/** Uma atividade do Básico: dos 25 jogos do quadro ou dos 14 do conteúdo do ano. */
export function isConstructorBasicItem(item: { activityId: string }) {
  return doQuadro(item) || ehJogoDoAno('basico', item)
}

export function isConstructorBasicLibrary(items: readonly { activityId: string }[]) {
  const quadro = semOsJogosDoAno('basico', items)
  return (
    quadro?.length === ids.size &&
    quadro.every(doQuadro) &&
    new Set(quadro.map((item) => item.activityId)).size === ids.size
  )
}
