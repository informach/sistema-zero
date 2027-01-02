import type { AventuraDasIlhas } from '@sistemazero/arquipelago-contracts'
import type * as T from 'three'
import type { Faixa } from './faixas'
import type { MundoDasIlhas } from './fisica/mundo'

export type { Pagina } from './expedicoes'
export type { AventuraDasIlhas as Estado, Faixa }
export type Terreno = (x: number, z: number) => number
export interface Ponto {
  x: number
  z: number
}
export interface Posicao extends Ponto {
  y: number
}
export interface Jogador extends Posicao {
  angle: number
  vy: number
}
export type Botao = (
  id: string,
  titulo: string,
  icone?: string,
  estilo?: string,
  atributos?: string,
) => string
export type Consulta = (seletor: string) => HTMLElement
export type Objeto = T.Object3D
export type Adicionar = (
  id: string,
  x: number,
  z: number,
  h: number,
  angulo?: number,
  bloco?: number,
  y?: number,
  distancia?: number,
  implantacao?: ImplantacaoEstatica,
) => Instancia
export interface ImplantacaoEstatica {
  cercaDoLote?: true
  largura?: number
  profundidade?: number
  inclinacao?: number
  ordem?: 'XYZ' | 'YXZ'
  copa?: boolean
}
export interface Distrito {
  main: Adicionar
  putL: Adicionar
  safe: [number, number, number][]
  grove: (x: number, z: number, altura: number, tipo?: number) => void
  between: (min: number, max: number) => number
  rnd: () => number
  pick: <V>(a: readonly V[]) => V
  land: Terreno
  portoes: Partial<Record<string, Instancia>>
}
export type Passagem = [number, (distrito: Distrito) => void]
export type Mesh = (
  geometria: T.BufferGeometry,
  material: T.Material,
  x: number,
  y: number,
  z: number,
  pai?: T.Object3D,
) => T.Mesh<T.BufferGeometry, T.Material>
export type Shape = (
  id: string,
  x: number,
  y: number,
  z: number,
  h: number,
  angulo?: number,
  pai?: T.Object3D,
) => T.Mesh<T.BufferGeometry, T.Material>
export type Cubo = (
  pai: T.Object3D,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  cor: number,
  angulo?: number,
) => T.Mesh
export type Colisor = ReturnType<MundoDasIlhas['criarObstaculo']> & {
  funcao?: string
  moverPara?: (pos: Posicao) => void
}
export type Solido = (
  x: number,
  z: number,
  w: number,
  d: number,
  ang?: number,
  casa?: boolean,
  base?: number,
  altura?: number,
  circular?: boolean,
) => Colisor
export interface Volume extends Ponto {
  w: number
  d: number
  ang: number
  c: number
  s: number
  hit: Colisor
  base: number
  height: number
  circular: boolean
}
export interface Instancia extends Posicao {
  id: string
  h: number
  w: number
  d: number
  copa: boolean
  m: T.Matrix4
  dist: number
  visible: boolean
  collider?: Colisor
  funcao?: string
}
export interface Barca {
  type: 'sail'
  i: number
  fase: number
  rumo: number
  vel: number
  guiado: boolean
  bloqueado: boolean
  volta: (Ponto & { chave: number })[]
  camera: number
  altura: number
  curva?: number
}
export interface Uso extends Posicao {
  a: number
  jeito: 'plantar' | 'sentar' | 'deitar' | 'brincar' | 'comer'
  livre?: boolean
  id?: string
  vaso?: number
}
export type Corrida = {
  t: number
  pts: number[][]
  error: ReturnType<typeof import('./faixas').avaliarRota>
}
export type Avatar = Awaited<ReturnType<typeof import('./avatar').vestirAvatar>>
export type PasseioParque = Passeio & {
  titulo: string
  type: import('./passeios').Brinquedo | 'mirante' | 'trono' | 'escada'
  tipoParque: true
}
export type Viagem =
  | PasseioParque
  | ((
      | Barca
      | { type: 'voo'; parada: number; t: number }
      | { type: 'bridge' | 'cross' | 'night' | 'look'; t: number }
    ) & { tipoParque?: false; atracao?: undefined })
export interface Passeio {
  type: string
  tipoParque: boolean
  t: number
  fracao: number
  inicioEscada?: Ponto
  fracaoAnterior?: number
  giroDaVista?: number
  alturaDaVista?: number
  atracao?: typeof import('./passeios').atracoes[number]
  indice: number
  lento: boolean
  cansado: boolean
}
export interface NoDeRota extends Ponto {
  i: number
  j: number
  d: number
  f: number
  prev: NoDeRota | null
}
