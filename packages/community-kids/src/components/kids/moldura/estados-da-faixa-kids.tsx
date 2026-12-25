'use client'

import {
  type EstadosDaFaixa,
  EstadosDaFaixaProvider,
  type SeloDeSalvarDaFaixaProps,
} from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import type { ReactNode } from 'react'
import { FaiscaSelo } from '../faisca/faisca-selo'
import { EsperaKids, RetomarKids } from './esperas'
import { useFaixa } from './faixa'
import { NaoAbriuKids } from './nao-abriu'

/** O selo de salvar do bloco da aula: a nuvem grande da Faísca ou a pílula de sempre. */
function SeloKids(props: SeloDeSalvarDaFaixaProps) {
  return useFaixa() === 'faisca' ? <FaiscaSelo {...props} /> : props.padrao
}

const ESTADOS: EstadosDaFaixa = {
  Espera: EsperaKids,
  NaoAbriu: NaoAbriuKids,
  Retomar: RetomarKids,
  Selo: SeloKids,
}

/** Liga os estados da faixa para o member-shell (editores, blocos da aula). Mora no layout `(app)`. */
export function EstadosDaFaixaKids({ children }: { children: ReactNode }) {
  return <EstadosDaFaixaProvider estados={ESTADOS}>{children}</EstadosDaFaixaProvider>
}
