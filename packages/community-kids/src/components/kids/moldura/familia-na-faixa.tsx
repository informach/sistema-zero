'use client'

import type { CenaDaFamilia } from '@sistemazero/ui/kids'
import { useFaixa } from './faixa'
import { Familia } from './familia'

/** A cena da família na idade da faixa, para os componentes divididos com o Família e a Escola. */
export function FamiliaNaFaixa({ cena }: { cena: CenaDaFamilia }) {
  return <Familia arte={cena} faixa={useFaixa()} />
}
