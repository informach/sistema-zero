'use client'

import {
  type EstadosDaFaixa,
  EstadosDaFaixaProvider,
} from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import type { ReactNode } from 'react'
import { EsperaKids, RetomarKids } from './esperas'
import { NaoAbriuKids } from './nao-abriu'
import { SeloDeGuardar } from './selo-de-guardar'

const ESTADOS: EstadosDaFaixa = {
  Espera: EsperaKids,
  NaoAbriu: NaoAbriuKids,
  Retomar: RetomarKids,
  Selo: SeloDeGuardar,
}

/** Liga os estados da faixa para o member-shell (editores, blocos da aula). Mora no layout `(app)`. */
export function EstadosDaFaixaKids({ children }: { children: ReactNode }) {
  return <EstadosDaFaixaProvider estados={ESTADOS}>{children}</EstadosDaFaixaProvider>
}
