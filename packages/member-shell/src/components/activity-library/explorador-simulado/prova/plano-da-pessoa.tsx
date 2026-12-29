'use client'

import { Pilulas } from '@sistemazero/ui/kids/jogo'
import type { Estrategia, Meta } from '../modelo-arquiteto-telas'
import {
  ESCOLHAS_DA_CALCULADORA,
  type EscolhaDaCalculadora,
  rotuloDaMeta,
} from '../modelo-realizador'
import type { TrechosDeHoje } from '../modelo-visionario'

/** "O seu plano", do Arquiteto em diante: o que a pessoa escolhe antes de começar a prova. */

type EscolhaDaMeta = Readonly<{
  /** Sem opções, a prova não tem meta de tempo (a de Computação). */
  metas: readonly Meta[]
  meta: Meta
  onMeta: (meta: Meta) => void
}>

export type EscolhasDoPlano = EscolhaDaMeta &
  Readonly<{
    /** Vazia na prova de uma questão só. */
    estrategias: readonly (readonly [Estrategia, string, string])[]
    estrategia: Estrategia
    onEstrategia: (estrategia: Estrategia) => void
    /** Realizador: dá para fazer sem meta. */
    metaOpcional?: boolean
    /** "Com 38 minutos por trecho, você termina em 2h32." */
    fraseDaMeta?: string
    /** Só na prova olímpica do Realizador. */
    calculadora?: Readonly<{
      valor: EscolhaDaCalculadora
      onEscolher: (valor: EscolhaDaCalculadora) => void
    }> | null
    /** Do Visionário em diante: quanto da prova hoje. */
    hoje?: Readonly<{
      escopos: readonly (readonly [TrechosDeHoje, string])[]
      valor: TrechosDeHoje
      onHoje: (hoje: TrechosDeHoje) => void
    }> | null
  }>

const pilulasDaMeta = (metas: readonly Meta[]) =>
  metas.map((meta) => ({ id: meta, nome: rotuloDaMeta(meta) }))

export function PlanoDaPessoa({
  estrategias,
  estrategia,
  onEstrategia,
  calculadora,
  metas,
  meta,
  onMeta,
  metaOpcional = false,
  fraseDaMeta,
  hoje,
}: EscolhasDoPlano) {
  return (
    <>
      {estrategias.length ? (
        <Pilulas
          titulo="Como você vai fazer a prova"
          rotulo="Estratégia"
          itens={estrategias.map(([id, nome]) => ({ id, nome }))}
          valor={estrategia}
          onEscolher={onEstrategia}
        >
          <p className="kz-apoio">{estrategias.find(([id]) => id === estrategia)?.[2]}</p>
        </Pilulas>
      ) : null}
      {calculadora ? (
        <Pilulas
          titulo="Calculadora"
          rotulo="A calculadora na prova"
          data-escolha-da-calculadora={calculadora.valor}
          itens={ESCOLHAS_DA_CALCULADORA.map(([id, nome]) => ({ id, nome }))}
          valor={calculadora.valor}
          onEscolher={calculadora.onEscolher}
        />
      ) : null}
      {metas.length ? (
        <Pilulas
          titulo="Meta de tempo por trecho"
          apoio={metaOpcional ? '(opcional)' : undefined}
          rotulo="Meta por trecho"
          itens={pilulasDaMeta(metas)}
          valor={meta}
          onEscolher={onMeta}
        >
          {fraseDaMeta ? <p className="kz-apoio">{fraseDaMeta}</p> : null}
        </Pilulas>
      ) : null}
      {hoje ? (
        <Pilulas
          titulo="Hoje eu faço"
          rotulo="Quanto da prova hoje"
          itens={hoje.escopos.map(([id, nome]) => ({ id, nome }))}
          valor={hoje.valor}
          onEscolher={hoje.onHoje}
        />
      ) : null}
    </>
  )
}

/** Na pausa, a meta dos próximos trechos. */
export function AjusteDaMeta({ metas, meta, onMeta }: EscolhaDaMeta) {
  return metas.length ? (
    <Pilulas
      titulo="Meta por trecho"
      rotulo="Ajustar a meta"
      itens={pilulasDaMeta(metas)}
      valor={meta}
      onEscolher={onMeta}
    />
  ) : null
}
