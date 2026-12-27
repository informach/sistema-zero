'use client'

import type { QuadroDoCon } from '@sistemazero/core/activity-games'
import type { ReactNode } from 'react'
import type { PropsDoQuadro } from './ano-quadros'
import { QUADROS_DO_ANO } from './aula-exp-ano'
import { QuadroCalendario, QuadroContraexemplo, QuadroGrafico } from './con-dados'
import {
  QuadroCanteiros,
  QuadroDesenhar,
  QuadroDividir,
  QuadroEsquadro,
  QuadroFotos,
  QuadroMetades,
  QuadroMovimentos,
  QuadroVolta,
} from './con-malha'
import { QuadroMapa } from './con-mapa'
import {
  QuadroAros,
  QuadroCasas,
  QuadroFichas,
  QuadroFila,
  QuadroJuntar,
  QuadroLigar,
  QuadroMaquina,
  QuadroMarcar,
  QuadroPalitos,
  QuadroPratos,
} from './con-numeros'
import {
  QuadroCortar,
  QuadroDinheiro,
  QuadroInventar,
  QuadroPizzas,
  QuadroPosicoes,
  QuadroProporcao,
  QuadroRazao,
  QuadroVezes,
} from './con-partes'
import type { PropsDoCon } from './con-pecas'
import { QuadroMoldes, QuadroPilha, QuadroSolido } from './con-solidos'

type Tipo = QuadroDoCon['tipo']
const QUADROS: Readonly<{ [T in Tipo]: (props: PropsDoCon<T>) => ReactNode }> = {
  casas: QuadroCasas,
  fichas: QuadroFichas,
  dinheiro: QuadroDinheiro,
  posicoes: QuadroPosicoes,
  cortar: QuadroCortar,
  fila: QuadroFila,
  razao: QuadroRazao,
  proporcao: QuadroProporcao,
  mapa: QuadroMapa,
  desenhar: QuadroDesenhar,
  esquadro: QuadroEsquadro,
  dividir: QuadroDividir,
  metades: QuadroMetades,
  volta: QuadroVolta,
  canteiros: QuadroCanteiros,
  solido: QuadroSolido,
  moldes: QuadroMoldes,
  grafico: QuadroGrafico,
  maquina: QuadroMaquina,
  pratos: QuadroPratos,
  aros: QuadroAros,
  marcar: QuadroMarcar,
  palitos: QuadroPalitos,
  ligar: QuadroLigar,
  juntar: QuadroJuntar,
  inventar: QuadroInventar,
  calendario: QuadroCalendario,
  pizzas: QuadroPizzas,
  fotos: QuadroFotos,
  pilha: QuadroPilha,
  vezes: QuadroVezes,
  contraexemplo: QuadroContraexemplo,
  movimentos: QuadroMovimentos,
  ano: QuadroDoExplorador,
}

/** O quadro do Explorador dentro da aula do Construtor, com as mesmas peças e regras. */
function QuadroDoExplorador({ q, ...props }: PropsDoCon<'ano'>) {
  const Quadro = QUADROS_DO_ANO[q.quadro.tipo] as (
    props: PropsDoQuadro<(typeof q)['quadro']['tipo']> & Readonly<{ compacto?: boolean }>,
  ) => ReactNode
  return (
    <div className="flex flex-col items-center gap-5" data-ano={q.quadro.tipo}>
      <Quadro q={q.quadro} {...props} compacto />
    </div>
  )
}

export function DesenhoDoCon({ q, ...props }: PropsDoCon<Tipo>) {
  const Quadro = QUADROS[q.tipo] as (props: PropsDoCon<Tipo>) => ReactNode
  return <Quadro q={q} {...props} />
}
