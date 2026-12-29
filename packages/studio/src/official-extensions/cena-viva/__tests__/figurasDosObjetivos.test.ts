import { expect, it } from 'bun:test'
import { CENA_DRAWER_COLOURS, cenaIconColour } from '@sistemazero/core/cena-art/drawers'
import { CENA_ICONS, type CenaIcon } from '@sistemazero/core/cena-art/icons'
import { CENA_BLOCKS, CENA_DRAWERS } from '../catalog'

/**
 * O objetivo da aula mostra a figura do bloco na cor da gaveta dele. Figura que mora em duas gavetas
 * (a estrela, a luz acesa) fica com a cor de uma delas.
 */
it('a figura do objetivo tem a cor de uma gaveta onde o bloco está', () => {
  const nomes = new Map(Object.entries(CENA_ICONS).map(([nome, src]) => [src, nome as CenaIcon]))
  const gavetas = new Map<CenaIcon, Set<string>>()
  for (const { parts, drawer } of CENA_BLOCKS)
    for (const { icon, options = [] } of parts)
      for (const figura of [icon, ...options.map(({ src }) => nomes.get(src))])
        if (figura)
          gavetas.set(figura, (gavetas.get(figura) ?? new Set()).add(CENA_DRAWER_COLOURS[drawer]))
  const fora = [...gavetas].filter(([icon, cores]) => !cores.has(cenaIconColour(icon)))
  expect(fora.map(([icon]) => icon)).toEqual([])
})

it('as gavetas do Estúdio e as do objetivo são as mesmas', () => {
  expect(CENA_DRAWERS.map(({ id }) => id).sort()).toEqual(
    (Object.keys(CENA_DRAWER_COLOURS) as (keyof typeof CENA_DRAWER_COLOURS)[]).sort(),
  )
})
