'use client'

import type { RetomarAulaProps } from '@sistemazero/member-shell/components/estados/cartao-de-espera'
import {
  type EsperaDaFaixaProps,
  type EstadosDaFaixa,
  EstadosDaFaixaProvider,
  type NaoAbriuDaFaixaProps,
  type SeloDeSalvarDaFaixaProps,
} from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import type { ReactNode } from 'react'
import { FERRAMENTA_DO_ESTADO } from '../faisca/faisca-estados'
import { FaiscaSelo } from '../faisca/faisca-selo'
import { useFaixa } from '../moldura/faixa'
import { EsperaDaPlataforma, NaoAbriuNaPlataforma, RetomarNaPlataforma } from './esperas'

function EsperaKids({ ferramenta, frase, lugar, capa }: EsperaDaFaixaProps) {
  const faixa = useFaixa()
  return (
    <EsperaDaPlataforma
      faixa={faixa}
      momento={ferramenta}
      frase={frase}
      lugar={lugar}
      capa={capa}
    />
  )
}

function NaoAbriuKids({ ferramenta, titulo, detalhe, tentarDeNovo }: NaoAbriuDaFaixaProps) {
  const faixa = useFaixa()
  const dados = FERRAMENTA_DO_ESTADO[ferramenta ?? 'jogo']
  return (
    <NaoAbriuNaPlataforma
      faixa={faixa}
      titulo={titulo ?? dados.naoAbriu}
      detalhe={detalhe ?? dados.guardado}
      tentarDeNovo={tentarDeNovo}
    />
  )
}

function RetomarKids(props: RetomarAulaProps) {
  return <RetomarNaPlataforma {...props} faixa={useFaixa()} />
}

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
