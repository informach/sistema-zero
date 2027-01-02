import type { Arranjo } from '@sistemazero/core/activity-games/sonora'
import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'

/** Contrato do motor local, inclusive para os consumidores que só compilam TypeScript. */
export type Projeto = Arranjo & { band: AgeBand }
type Toque = readonly [canal: number, nota: number]

export const SR: number
export const notas: readonly string[]
export const timbres: readonly string[]
export const tambores: readonly string[]
export const efeitos: readonly string[]
export const canais: readonly string[]
export const tipos: readonly ('mel' | 'bat' | 'fx' | 'bass')[]
export const paleta: readonly string[]
export const tempos: readonly number[]

export function novoCompasso(): Arranjo['partes'][number]
export function criar(
  band: AgeBand,
  nome: string,
  exemplo?: boolean,
): Projeto & { id: string; nome: string }
export function sample(p: Projeto, canal: number, n: number, segundos?: number): Float32Array
export function eventos(p: Projeto, step: number, part?: number): Toque[]
export function tamanho(p: Projeto): number
export function stepSec(p: Projeto): number
export function hora(p: Projeto, s: number): number
export function audivel(p: Projeto, c: number): boolean
export function tocarNota(
  p: Projeto,
  c: number,
  n: number,
): { data: Float32Array; vol: number; pan: number }
export function onda(p: Projeto, unico?: Toque | null): [Float32Array, Float32Array]
export function gains(volume: number, pan: number): [number, number]
export function conectarSaida(ctx: BaseAudioContext, master: GainNode): void
export function codificarWav(
  tracks: [Float32Array, Float32Array],
  mix?: [Float32Array, Float32Array],
  paraJogo?: boolean,
  normalizar?: boolean,
): ArrayBuffer
export function wav(
  p: Projeto,
  solo?: Toque | null,
  paraJogo?: boolean,
  pista?: number,
): ArrayBuffer

export class AudioSonora {
  ctx?: AudioContext
  volume: number
  iniciar(): AudioContext
  sessao(): void
  nivel(x: number): void
  mix(p: Projeto): void
  nota(p: Projeto, c: number, n: number, at?: number, segundos?: number): void
}
type Parte = Arranjo['partes'][number]
export function emPistas(p: Projeto): Parte
export function preparar(p: Projeto): Parte
export function duracao(b: Parte, c: number, x: number): number | undefined
export function duracaoMaxima(b: Parte, c: number, x: number): number
export function mudarDuracao(b: Parte, c: number, x: number, d?: number): void
export function segundos(p: Projeto, b: Parte, c: number, x: number): number | undefined
export function copiarPista(origem: Parte, destino: Parte, c: number): void
