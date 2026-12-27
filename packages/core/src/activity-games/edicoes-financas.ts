import type { AgeBand } from '../age-bands/vocabulary'
/** As importações literais permitem separar as edições no build do navegador.
 * O mapa e o jogo usam a mesma promessa, sem guardar dados de perfil. */
export interface JogoDeFinancas {
  title: string
  original?: string
  skill?: string
  objective?: string
  words: readonly string[]
  rounds: readonly {
    h: string
    kind: string
    init: number[]
    bounds: number[][]
    visual?: Record<string, unknown>
    proof?: unknown
    testLimit?: number
    ask?: string
    forecast?: readonly string[]
  }[]
}

const edicoes: Record<EdicaoDeFinancas, () => Promise<{ default: readonly JogoDeFinancas[] }>> = {
  basico: () => import('./construtor-cenas.json'),
  intermediario: () => import('./construtor-intermediario-cenas.json'),
  avancado: () => import('./construtor-avancado-cenas.json'),
  inventor: () => import('./inventor-cenas.json'),
  'inventor-intermediario': () => import('./inventor-intermediario-cenas.json'),
  'inventor-avancado': () => import('./inventor-avancado-cenas.json'),
  arquiteto: () => import('./arquiteto-cenas.json'),
  'arquiteto-intermediario': () => import('./arquiteto-intermediario-cenas.json'),
  'arquiteto-avancado': () => import('./arquiteto-avancado-cenas.json'),
  visionario: () => import('./visionario-cenas.json'),
  'visionario-intermediario': () => import('./visionario-intermediario-cenas.json'),
  'visionario-avancado': () => import('./visionario-avancado-cenas.json'),
  realizador: () => import('./realizador-cenas.json'),
  'realizador-intermediario': () => import('./realizador-intermediario-cenas.json'),
  'realizador-avancado': () => import('./realizador-avancado-cenas.json'),
}
export type EdicaoDeFinancas = keyof typeof LOCAL_DA_EDICAO
export const EDICOES = Object.keys(edicoes) as EdicaoDeFinancas[]
const carregadas = new Map<EdicaoDeFinancas, Promise<readonly JogoDeFinancas[]>>()
export function carregarEdicao(tier: EdicaoDeFinancas) {
  const lendo = carregadas.get(tier)
  if (lendo) return lendo
  const pedido: Promise<readonly JogoDeFinancas[]> = edicoes[tier]().then(
    (modulo) => modulo.default,
    (erro) => {
      carregadas.delete(tier)
      throw erro
    },
  )
  carregadas.set(tier, pedido)
  return pedido
}

type Faixa = Exclude<AgeBand, 'faisca' | 'explorador'>
type Nivel = 'basico' | 'intermediario' | 'avancado'

/** A faixa e o nível de cada mapa, do jeito que o nome da biblioteca escreve. */
export const LOCAL_DA_EDICAO = {
  basico: 'construtor-basico',
  intermediario: 'construtor-intermediario',
  avancado: 'construtor-avancado',
  inventor: 'inventor-basico',
  'inventor-intermediario': 'inventor-intermediario',
  'inventor-avancado': 'inventor-avancado',
  arquiteto: 'arquiteto-basico',
  'arquiteto-intermediario': 'arquiteto-intermediario',
  'arquiteto-avancado': 'arquiteto-avancado',
  visionario: 'visionario-basico',
  'visionario-intermediario': 'visionario-intermediario',
  'visionario-avancado': 'visionario-avancado',
  realizador: 'realizador-basico',
  'realizador-intermediario': 'realizador-intermediario',
  'realizador-avancado': 'realizador-avancado',
} as const satisfies Record<string, `${Faixa}-${Nivel}`>

export function ondeFica(tier: EdicaoDeFinancas = 'basico'): { faixa: Faixa; nivel: Nivel } {
  const [faixa, nivel] = LOCAL_DA_EDICAO[tier].split('-') as [Faixa, Nivel]
  return { faixa, nivel }
}

async function demonstracoes(tier: EdicaoDeFinancas) {
  if (tier === 'basico') return (await import('./construtor-demonstracoes.json')).default
  if (tier === 'intermediario')
    return (await import('./construtor-intermediario-demonstracoes.json')).default
  if (tier === 'avancado') return (await import('./construtor-avancado-demonstracoes.json')).default
  if (ondeFica(tier).faixa === 'inventor')
    return (await import('./inventor-demonstracoes.json')).default
  return {}
}

export async function prepararCenas(tier: EdicaoDeFinancas = 'basico') {
  const [jogos, exemplos] = await Promise.all([carregarEdicao(tier), demonstracoes(tier)])
  return { tier, jogos, exemplos }
}
