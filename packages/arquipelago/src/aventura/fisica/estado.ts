import type R from '@dimforge/rapier3d-compat'
import type { Pose } from '../simulacao'
import type { apoioMovel } from './apoio'
import * as A from './corpo'

type Ponto = Pick<Pose, 'x' | 'z'>
type Consulta<T> = (x: number, z: number) => T
interface Destino {
  path: Ponto[]
  best: number
  stall: number
  x?: number
  z?: number
}
interface Salto {
  vx: number
  vz: number
  tempo: number
  aceleracao?: number
  impulso?: number
}
export interface Ambiente {
  corrigirQueda?: (u: Pose, piso: number) => void
  io: Readonly<Record<string, number>>
  joy: [number, number]
  controle: { x: number; z: number; giro: number }
  user: Pose & { vy: number }
  toast: (s: string) => void
  correr: () => boolean
  naTorre: boolean
  controller: R.KinematicCharacterController
  body: R.Collider
  parque: { piso: number }
  apoio: ReturnType<typeof apoioMovel>
  aberta: boolean
  bz: number
  ez: number
  permitido: Consulta<boolean>
  time: number
  visitandoObra: boolean
  lotX: number
  lotZ: (i: number) => number
  editI: number
  terrain: Consulta<number>
  opts: { reduce: boolean }
  onDeck: Consulta<boolean>
}
export function criarMovimento() {
  return {
    yaw: -0.22,
    naEscada: false,
    goal: null as Destino | null,
    tapJump: false,
    velocity: { x: 0, z: 0 },
    jump: A.criarPulo(),
    onGround: true,
    salto: null as Salto | null,
    margemSegura: null as (Ponto & { yaw: number }) | null,
    entradaGuiada: null as number | null,
    ultimoLimite: -10,
    molhado: false,
    nadando: false,
    mudouAgua: false,
    trocaAgua: -1,
  }
}
export type Movimento = ReturnType<typeof criarMovimento>
