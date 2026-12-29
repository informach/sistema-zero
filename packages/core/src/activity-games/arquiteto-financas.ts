import advanced from './arquiteto-avancado-cenas.json'
import data from './arquiteto-cenas.json'
import intermediate from './arquiteto-intermediario-cenas.json'
import type { FinanceConfig } from './arquiteto-regras'
import adultAdv from './realizador-avancado-cenas.json'
import adult from './realizador-cenas.json'
import adultMid from './realizador-intermediario-cenas.json'
import visionAdv from './visionario-avancado-cenas.json'
import vision from './visionario-cenas.json'
import visionMid from './visionario-intermediario-cenas.json'

export * from './arquiteto-regras'
export { arquitetoTitle, realizadorTitle, visionarioTitle } from './titulos-financas'

// Evita propagar a união de todos os cenários JSON pelos consumidores do jogo.
type ArquitetoActivity = {
  original?: string
  title: string
  skill: string
  img: string
  words: string[]
  sources?: string[]
  rounds: {
    testLimit?: number
    kind: string
    q: string
    goal: string
    h: string
    init: number[]
    bounds: number[][]
    visual: Record<string, unknown> & {
      controls?: { label: string; values: number[]; labels: string[] }[]
      // Saldo inicial da conta, nas rodadas que definem o próprio valor.
      opening?: number
      // A conta própria do laboratório (laboratorios-proprios.ts), os números dela e o controle que o
      // enunciado já informa. Cada conta usa só os números dela: os outros não existem na cena.
      conta?: string
      dados?: Readonly<Record<string, number | undefined>>
      dado?: number
    }
    speech: string[]
    example?: (string | number)[][]
    lines?: string[]
    rows?: (string | number[])[][]
    facts?: string[]
    ask?: string
    proof?: string[]
    evidence?: string
    training?: { q: string; items?: string[]; img?: string; init?: number[]; rows?: string[] }
    cue?: string
    forecast?: string[]
  }[]
}
// O Visionário usa as mesmas regras de montagem, com cenas e correção próprias.
export const realizadorIntermediateGames: ArquitetoActivity[] = adultMid
export const realizadorAdvancedGames: ArquitetoActivity[] = adultAdv
export const realizadorGames: ArquitetoActivity[] = adult
export const visionarioAdvancedGames: ArquitetoActivity[] = visionAdv
export const visionarioIntermediateGames: ArquitetoActivity[] = visionMid
export const visionarioGames: ArquitetoActivity[] = vision
export const arquitetoGames: ArquitetoActivity[] = data
export const arquitetoIntermediateGames: ArquitetoActivity[] = intermediate
export const arquitetoAdvancedGames: ArquitetoActivity[] = advanced
export const arquitetoCollection = (c: FinanceConfig) =>
  c.mechanic === 'fin_realizador'
    ? c.tier === 'avancado'
      ? realizadorAdvancedGames
      : c.tier
        ? realizadorIntermediateGames
        : realizadorGames
    : c.mechanic === 'fin_visionario'
      ? c.tier === 'avancado'
        ? visionarioAdvancedGames
        : c.tier
          ? visionarioIntermediateGames
          : visionarioGames
      : c.tier === 'avancado'
        ? arquitetoAdvancedGames
        : c.tier
          ? arquitetoIntermediateGames
          : arquitetoGames
export function arquitetoScene(c: FinanceConfig) {
  const scene = arquitetoCollection(c)[c.game - 1]?.rounds[c.round - 1]
  if (!scene) throw Error('Rodada desconhecida.')
  return scene
}
