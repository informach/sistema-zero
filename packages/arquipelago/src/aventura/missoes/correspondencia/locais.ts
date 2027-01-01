import type { OficinaDoNico } from '@sistemazero/arquipelago-contracts/correspondencia'

export const oficinas = {
  vento: {
    titulo: 'Correio do Vento',
    ponto: 4,
    icone: 'wind',
    convite:
      'Íris quer mandar uma cópia do desenho ao Nico. Use as guias de vento para entregar o envelope.',
    entrada: { x: -132, z: 75 },
    placas: [
      { x: -130, z: 72 },
      { x: -126, z: 69 },
      { x: -122, z: 66 },
    ],
  },
  cais: {
    titulo: 'Sinais do Cais',
    ponto: 5,
    icone: 'sailboat',
    convite: 'Os dois píeres parecem iguais de longe. Mostre ao Nico onde atracar.',
    entrada: { x: 30, z: 211 },
    placas: [
      { x: 32, z: 214 },
      { x: 35, z: 216 },
      { x: 38, z: 218 },
    ],
  },
} as const satisfies Record<OficinaDoNico, unknown>

// A marina de demonstração fica atrás da frota, fora da área navegável da canoa.
export const piers = [
  { x: 34, z: 272 },
  { x: 47, z: 272 },
] as const
export const espera = { x: 44, z: 287 }
export const testeDeAtracacao = [
  espera,
  { x: piers[0].x, z: 281 },
  { x: piers[0].x, z: piers[0].z + 2.8 },
] as const
export const entrega = { x: -119, z: 64 }

export function oficinaPerto(pessoa: { x: number; z: number }) {
  for (const id of ['vento', 'cais'] as const) {
    const p = oficinas[id].entrada
    if (Math.hypot(p.x - pessoa.x, p.z - pessoa.z) <= 18) return id
  }
}
