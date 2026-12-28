import {
  isConstructorBasicItem,
  isConstructorBasicLibrary,
  TOTAL_ATIVIDADES_BASICAS,
} from './catalogo-basico'
import idsPorNivel from './ids-matematica.generated.json'
import { ehJogoDoAno, quantosDoAno, semOsJogosDoAno } from './jogos-do-ano'

/**
 * Qual mapa de Matemática (do Construtor ao Realizador) uma biblioteca abre. Só dados: a página da
 * trilha pergunta no servidor, sem carregar o que joga. O reconhecimento é pela identidade da
 * atividade, nunca pelo título: o título é o nome que a criança lê.
 */
type Item = { activityId: string }

export type NivelDeMatematica = keyof typeof idsPorNivel | 'basico'
const levels = (Object.keys(idsPorNivel) as (keyof typeof idsPorNivel)[]).map((level) => ({
  level,
  ids: new Set(idsPorNivel[level]),
}))
export function nivelDoCaso(id: string): NivelDeMatematica {
  return levels.find(({ ids }) => ids.has(id))?.level ?? 'basico'
}
export function constructorLevel(items: readonly Item[]) {
  for (const { level, ids } of levels) {
    // Os jogos do conteúdo do ano entram todos juntos; até eles chegarem, valem só os do quadro.
    const quadro = semOsJogosDoAno(level, items)
    if (
      quadro?.length === ids.size &&
      new Set(quadro.map((item) => item.activityId)).size === ids.size &&
      quadro.every((item) => ids.has(item.activityId))
    )
      return level
  }
  return 'basico'
}
export function isConstructorLibrary(items: readonly Item[]) {
  return constructorLevel(items) !== 'basico' || isConstructorBasicLibrary(items)
}
/** Pode ser um destes mapas, com a lista ainda chegando: tudo o que veio até aqui é dele. */
export function possibleConstructorLibrary(items: readonly Item[]) {
  if (!items.length) return false
  return (
    levels.some(
      ({ level, ids }) =>
        items.length < ids.size + quantosDoAno(level) &&
        items.every((item) => ids.has(item.activityId) || ehJogoDoAno(level, item)),
    ) ||
    (items.length < TOTAL_ATIVIDADES_BASICAS + quantosDoAno('basico') &&
      items.every(isConstructorBasicItem))
  )
}
