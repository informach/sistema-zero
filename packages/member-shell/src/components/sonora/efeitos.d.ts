import type { Arranjo } from '@sistemazero/core/activity-games/sonora'

type Som = NonNullable<NonNullable<Arranjo['laboratorio']>[number]>
export const iniciais: number
export const nomes: readonly string[]
export function modelo(i: number, antigo?: Arranjo['fx'][number]): Som
export function emBranco(): Som['camadas'][number]
export function renderizar(som: Som): Float32Array
export function efeito(p: Arranjo, i: number): Float32Array
