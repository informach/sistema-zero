'use client'

import { Button } from '@sistemazero/ui'
import type { ReactNode } from 'react'
import { EsperaDaFaixa } from '../../estados/estados-da-faixa'
import type { PropsDasGravacoes, PropsDoErro, TelasDaSala } from '../telas-da-sala'
import { Alto, BackLink } from './alto'
import { Encerrado, Marcado, Porta, Recepcao } from './antes'
import { Controles } from './controles'
import { Fim } from './fim'
import { Painel } from './painel'
import { Palco } from './palco'

function Moldura({ alto, children }: { alto: ReactNode; children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[1600px] space-y-5">
      {alto}
      {children}
    </div>
  )
}

function Abrindo() {
  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4 md:p-8">
      <BackLink />
      <EsperaDaFaixa ferramenta="oficina" />
    </div>
  )
}

function NaoAbriu({ erro, acao, onAcao }: { erro: string; acao: string; onAcao(): void }) {
  return (
    <div className="mx-auto max-w-3xl space-y-4 p-4 md:p-8">
      <BackLink />
      <div role="alert" className="sz-card-sm space-y-3 p-6">
        <p className="font-semibold">{erro}</p>
        <Button className="min-h-11" onClick={onAcao}>
          {acao}
        </Button>
      </div>
    </div>
  )
}

function Erro({ erro, conexao, onEntendi }: PropsDoErro) {
  const texto = erro ?? conexao
  if (!texto) return null
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-4"
    >
      <p className="font-semibold">{texto}</p>
      {erro ? (
        <Button variant="outline" className="min-h-11" onClick={onEntendi}>
          Entendi
        </Button>
      ) : null}
    </div>
  )
}

function Gravacoes({ escolhida, opcoes, onEscolher }: PropsDasGravacoes) {
  return (
    <label className="flex flex-wrap items-center gap-2 font-bold text-sm">
      Assistir
      <select
        className="min-h-11 max-w-full rounded-xl border bg-card px-3 font-semibold"
        value={escolhida}
        onChange={(event) => onEscolher(event.target.value)}
      >
        {opcoes.map(({ id, nome }) => (
          <option key={id} value={id}>
            {nome}
          </option>
        ))}
      </select>
    </label>
  )
}

/** A sala na comunidade adulta. */
export const TELAS_DO_ADULTO: TelasDaSala = {
  Moldura,
  Abrindo,
  NaoAbriu,
  Alto,
  Erro,
  Marcado,
  Porta,
  Recepcao,
  Encerrado,
  Fim,
  gravacaoPrimeiro: false,
  Gravacoes,
  Palco,
  Controles,
  Painel,
}
