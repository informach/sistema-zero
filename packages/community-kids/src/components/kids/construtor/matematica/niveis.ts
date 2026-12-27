import architectAdvanced from './arquiteto-avancado.json'
import architect from './arquiteto-basico.json'
import architectIntermediate from './arquiteto-intermediario.json'
import advanced from './avancado.json'
import {
  isConstructorBasicItem,
  isConstructorBasicLibrary,
  TOTAL_ATIVIDADES_BASICAS,
} from './catalogo-basico'
import intermediate from './intermediario.json'
import inventor from './inventor.json'
import inventorAdvanced from './inventor-avancado.json'
import inventorIntermediate from './inventor-intermediario.json'
import { ehJogoDoAno, quantosDoAno, semOsJogosDoAno } from './jogos-do-ano'
import realizadorAdvanced from './realizador-avancado.json'
import realizador from './realizador-basico.json'
import realizadorIntermediate from './realizador-intermediario.json'
import visionaryAdvanced from './visionario-avancado.json'
import visionary from './visionario-basico.json'
import visionaryIntermediate from './visionario-intermediario.json'

/**
 * Qual mapa de Matemática (do Construtor ao Realizador) uma biblioteca abre. Só dados: a página da
 * trilha pergunta no servidor, sem carregar o que joga. O reconhecimento é pela identidade da
 * atividade, nunca pelo título: o título é o nome que a criança lê.
 */
type Item = { activityId: string }
export const catalogues = {
  'realizador-basico': realizador,
  'realizador-intermediario': realizadorIntermediate,
  'realizador-avancado': realizadorAdvanced,
  'visionario-basico': visionary,
  'visionario-intermediario': visionaryIntermediate,
  'visionario-avancado': visionaryAdvanced,
  'arquiteto-avancado': architectAdvanced,
  'arquiteto-basico': architect,
  'arquiteto-intermediario': architectIntermediate,
  'inventor-avancado': inventorAdvanced,
  'inventor-intermediario': inventorIntermediate,
  inventor,
  intermediario: intermediate,
  avancado: advanced,
}
// A ordem de registro também define a ordem de reconhecimento. Indexe cada acervo uma vez.
const levels = (Object.keys(catalogues) as (keyof typeof catalogues)[]).map((level) => ({
  level,
  ids: new Set(catalogues[level].map((c) => c.id)),
}))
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
