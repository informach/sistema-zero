'use client'

import { Zappy } from '@sistemazero/member-shell/components/kids'
import type { CenaDaFamilia } from '@sistemazero/ui/kids'
import { Turma } from '@sistemazero/ui/kids/jogo'
import { useFaixa } from './faixa'
import { arteDaFamilia, Familia } from './familia'
import { VitoriaDaFaixa } from './vitoria-da-faixa'

/** A cena da família na idade da faixa, para os componentes divididos com o Família e a Escola. */
export function FamiliaNaFaixa({ cena }: { cena: CenaDaFamilia }) {
  const faixa = useFaixa()
  if (cena === 'rosto-helena')
    return (
      <img
        src={arteDaFamilia(cena, faixa)}
        alt=""
        width={256}
        height={256}
        className="kz-janela__rosto"
      />
    )
  if (cena === 'vitoria') return <VitoriaDaFaixa faixa={faixa} />
  if (cena === 'turma')
    return (
      <Turma
        dede={arteDaFamilia('corpo-dede', faixa)}
        debinha={arteDaFamilia('corpo-debinha', faixa)}
        zappy={<Zappy pose="happy" />}
      />
    )
  return <Familia arte={cena} faixa={faixa} />
}
