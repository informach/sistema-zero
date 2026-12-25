import architectAdvanced from './arquiteto-avancado.json'
import architect from './arquiteto-basico.json'
import architectIntermediate from './arquiteto-intermediario.json'
import advanced from './avancado.json'
import {
  isConstructorBasicLibrary,
  isConstructorBasicTitle,
  TOTAL_TITULOS_BASICOS,
} from './catalogo-basico'
import intermediate from './intermediario.json'
import inventor from './inventor.json'
import inventorAdvanced from './inventor-avancado.json'
import inventorIntermediate from './inventor-intermediario.json'
import realizadorAdvanced from './realizador-avancado.json'
import realizador from './realizador-basico.json'
import realizadorIntermediate from './realizador-intermediario.json'
import visionaryAdvanced from './visionario-avancado.json'
import visionary from './visionario-basico.json'
import visionaryIntermediate from './visionario-intermediario.json'

/**
 * Qual mapa de Matemática (do Construtor ao Realizador) uma biblioteca abre. Só dados: a página da
 * trilha pergunta no servidor, sem carregar o que joga.
 */
type Item = { activityId: string; title: string; ageBand?: string | null }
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
  index: new Map(catalogues[level].map((c) => [c.id, c.atividade] as const)),
}))
export function constructorLevel(items: readonly Item[]) {
  for (const { level, index } of levels) {
    if (
      items.length === index.size &&
      new Set(items.map((item) => item.activityId)).size === index.size &&
      items.every((item) => index.get(item.activityId) === item.title)
    )
      return level
  }
  return 'basico'
}
export function isConstructorLibrary(items: readonly Item[]) {
  return constructorLevel(items) !== 'basico' || isConstructorBasicLibrary(items)
}
export function possibleConstructorLibrary(items: readonly Item[]) {
  return (
    (!!items.length &&
      levels.some(
        ({ index }) =>
          items.length < index.size &&
          items.every((item) => index.get(item.activityId) === item.title),
      )) ||
    (!!items.length &&
      items.length < TOTAL_TITULOS_BASICOS &&
      items.every((i) => isConstructorBasicTitle(i.title)) &&
      items.some(
        (i) => i.ageBand === 'construtor' || i.title === 'Contar sem esquecer e sem repetir',
      ))
  )
}
