import type { Arranjo } from '@sistemazero/core/activity-games/sonora'
import type { AudioSonora, Projeto } from './motor'

export { codificarWav as wav } from './motor'

type Parte = NonNullable<Arranjo['partes'][number]['piano']>
type Nota = Parte['notes'][number]
type Piano = Omit<Projeto, 'partes'> & { version: 2; partes: Parte[] }

export const beat: number
export const bar: number
export const step: number
export const scale: readonly number[]
export function id(): string
export function note(track: number, pitch: number, start: number, duration: number): Nota

// A edição troca apenas a representação das partes. A galeria guarda
// o formato do contrato e conserva os campos adicionais de cada projeto.
export function abrirPiano<P extends Projeto>(p: P): Omit<P, 'partes' | 'version'> & Piano
export function guardarPiano<P extends Piano>(p: P): Omit<P, 'partes' | 'version'> & Projeto
export function silence(audio: AudioSonora): void
export function sound(
  engine: AudioSonora,
  p: Piano,
  n: Nota,
  at: number | null | undefined,
  duration: number,
  offset?: number,
): () => void
export function timeline(p: Piano): {
  events: (Nota & { part: number; from: number; to: number })[]
  starts: number[]
  total: number
  seconds: number
}
export function transport(
  audio: AudioSonora,
  p: Piano,
  start: number,
  loop: boolean,
  draw: (parte: number, local: number, posicao: number) => void,
  finish: () => void,
): () => void
export function wavDaPrevia(p: Piano, track: number, volume: number): Promise<ArrayBuffer>
export function renderWav(p: Piano, track?: number, paraJogo?: boolean): ArrayBuffer
/** A galeria do Estúdio usa o arranjo completo ou o efeito indicado, sempre em WAV. */
export function somDoPiano(p: Projeto, fx?: number): ArrayBuffer
