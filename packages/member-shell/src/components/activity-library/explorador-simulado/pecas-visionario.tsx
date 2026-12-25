'use client'

import {
  type ActivityEstimateBand,
  type ActivityInvestigate,
  type ActivitySkipReason,
  investigateActivity,
} from '@sistemazero/core/activity-interactions'
import type { AssessmentShareLevel } from '@sistemazero/core/activity-learning'
import type { CSSProperties } from 'react'
import {
  MOTIVOS_DE_PULAR,
  NIVEIS_DO_ADULTO,
  nivelQueVale,
  type TrechosDeHoje,
  textoDoNivel,
  tituloDoInvestigue,
} from './modelo-visionario'
import { BotaoC, C, CARTA } from './pecas-construtor'
import { Escolha } from './telas-arquiteto'

/**
 * As peças da casca do Visionário (canvas do simulado do Visionário, 18/12/2026, `gen-vis/sim.py`
 * e `discursiva.py`), por cima da casca do Arquiteto: a estimativa acima das alternativas, a barra
 * "Por que vai pular?", a faixa da segunda volta com a dica do motivo, "Hoje eu faço" (o plano do
 * dia), "O que o adulto vê" (os três níveis) e o Investigue da correção (o controle, as linhas e as
 * barras; a conta é do core, `investigateActivity`).
 */

const rotuloMaiusculo = (retrato: boolean): CSSProperties => ({
  fontSize: retrato ? 12 : 13,
  fontWeight: 900,
  color: C.cinza,
  textTransform: 'uppercase',
  letterSpacing: '.05em',
})

/** "Antes da conta: quanto deve dar? (opcional)": as três faixas, acima das alternativas. */
export function Estimativa({
  retrato,
  faixas,
  valor,
  disabled,
  onEstimar,
  titulo = 'Antes da conta: quanto deve dar?',
}: Readonly<{
  retrato: boolean
  faixas: readonly [string, string, string]
  valor: ActivityEstimateBand | null
  disabled?: boolean
  onEstimar: (faixa: ActivityEstimateBand) => void
  /** Realizador: "Antes da calculadora: quanto deve dar?". */
  titulo?: string
}>) {
  return (
    <div className="flex flex-col" data-estimativa="" style={{ gap: 6 }}>
      <span style={rotuloMaiusculo(retrato)}>
        {titulo}{' '}
        <span style={{ textTransform: 'none', letterSpacing: 0, fontWeight: 700 }}>(opcional)</span>
      </span>
      <div role="group" aria-label="Estimativa" className="flex flex-wrap" style={{ gap: 6 }}>
        {([0, 1, 2] as const).map((k) => (
          <Escolha
            key={k}
            rotulo={faixas[k]}
            ligado={valor === k}
            onClick={() => onEstimar(k)}
            disabled={disabled}
            fonte={13}
            altura={44}
          />
        ))}
      </div>
    </div>
  )
}

/** "Por que vai pular?": os três motivos, "Só pular" e "Voltar" (no lugar do rodapé). */
export function BarraDeMotivo({
  retrato,
  disabled,
  onMotivo,
  onVoltar,
  motivos = MOTIVOS_DE_PULAR,
}: Readonly<{
  retrato: boolean
  disabled?: boolean
  onMotivo: (motivo: ActivitySkipReason) => void
  onVoltar: () => void
  /** Os motivos da prova (`motivosDaProva`). */
  motivos?: typeof MOTIVOS_DE_PULAR
}>) {
  return (
    <div
      role="group"
      aria-label="Por que vai pular?"
      data-motivo=""
      className="flex flex-wrap items-center"
      style={{
        gap: 8,
        width: '100%',
        boxSizing: 'border-box',
        borderRadius: 16,
        padding: '8px 10px',
        background: '#fff8e1',
        boxShadow: `inset 0 0 0 2px ${C.avisoLinha}`,
      }}
    >
      <b style={{ fontSize: retrato ? 14 : 16 }}>Por que vai pular?</b>
      {motivos.map(([id, nome]) => (
        <button
          key={id}
          type="button"
          disabled={disabled}
          onClick={() => onMotivo(id)}
          className="cursor-pointer text-left active:translate-y-[3px] disabled:opacity-60"
          style={{
            minHeight: 44,
            border: 0,
            borderRadius: 12,
            padding: '0 11px',
            fontWeight: 900,
            fontSize: retrato ? 13 : 14,
            background: '#fff',
            color: C.tinta,
            boxShadow: `0 0 0 2px ${C.linha}, 0 4px 0 2px ${C.degrau}`,
          }}
        >
          {nome}
        </button>
      ))}
      <BotaoC tipo="branco" onClick={onVoltar} altura={44} fonte={14}>
        Voltar
      </BotaoC>
    </div>
  )
}

/** A faixa da segunda volta: "Segunda volta · você pulou: …" e a dica do motivo. */
export function LembreteDaVolta({ titulo, dica }: Readonly<{ titulo: string; dica: string }>) {
  return (
    <div
      data-segunda-volta=""
      className="flex flex-col"
      style={{
        gap: 2,
        borderRadius: 12,
        padding: '7px 10px',
        background: '#fff1dc',
        boxShadow: 'inset 0 0 0 2px #f3c27a',
      }}
    >
      <b style={{ fontSize: 13, color: '#8a4b00' }}>{titulo}</b>
      <span style={{ fontSize: 13, fontWeight: 700, lineHeight: 1.3 }}>{dica}</span>
    </div>
  )
}

/** "Hoje eu faço": a prova toda, 2 trechos ou 1 trecho (só nas provas objetivas). */
export function HojeEuFaco({
  retrato,
  escopos,
  hoje,
  onHoje,
}: Readonly<{
  retrato: boolean
  escopos: readonly (readonly [TrechosDeHoje, string])[]
  hoje: TrechosDeHoje
  onHoje: (hoje: TrechosDeHoje) => void
}>) {
  return (
    <>
      <b style={{ fontSize: retrato ? 15 : 17, marginTop: 4 }}>Hoje eu faço</b>
      <div
        role="group"
        aria-label="Quanto da prova hoje"
        className="flex flex-wrap"
        style={{ gap: 8 }}
      >
        {escopos.map(([n, nome]) => (
          <Escolha
            key={nome}
            rotulo={nome}
            ligado={hoje === n}
            onClick={() => onHoje(n)}
            fonte={retrato ? 14 : 15}
          />
        ))}
      </div>
    </>
  )
}

/**
 * "O que o adulto vê": os três níveis (o escolhido em azul) e a frase da privacidade, que segue o
 * nível. Sem `onNivel` (sem o plano no servidor), só a frase do nível que vale.
 */
export function SeletorDeNivel({
  retrato,
  nivel,
  aviso,
  onNivel,
  computacao = false,
}: Readonly<{
  retrato: boolean
  nivel: AssessmentShareLevel | null
  aviso: string | null
  onNivel: ((nivel: AssessmentShareLevel) => void) | null
  /** A prova de Computação: a frase sem as estimativas. */
  computacao?: boolean
}>) {
  const vale = nivelQueVale(nivel)
  return (
    <section
      aria-label="O que o adulto vê"
      data-nivel={vale}
      className="flex flex-1 flex-col"
      style={{
        ...CARTA,
        alignSelf: 'stretch',
        gap: 6,
        padding: retrato ? '8px 12px' : '9px 14px',
      }}
    >
      <div className="flex flex-wrap items-center" style={{ gap: 6 }}>
        <b style={{ fontSize: retrato ? 14 : 15, marginRight: 4 }}>O que o adulto vê</b>
        {onNivel
          ? NIVEIS_DO_ADULTO.map(([id, nome]) => (
              <Escolha
                key={id}
                rotulo={nome}
                ligado={vale === id}
                onClick={() => onNivel(id)}
                fonte={13}
                altura={44}
              />
            ))
          : null}
      </div>
      <span
        aria-live="polite"
        data-privacidade=""
        style={{ fontSize: retrato ? 12 : 13, fontWeight: 700, color: C.cinza, lineHeight: 1.35 }}
      >
        {textoDoNivel(vale, computacao)}
      </span>
      {aviso ? (
        <span role="alert" style={{ fontSize: 14, fontWeight: 800, color: C.vermelhoEscuro }}>
          {aviso}
        </span>
      ) : null}
    </section>
  )
}

const CORES_DA_SERIE = [C.acao, C.verde, C.solEscuro] as const

/**
 * O Investigue da correção: o controle deslizante (o valor da questão, entre o mínimo e o máximo do
 * conteúdo), as linhas e as barras que o core calcula. O player não faz conta.
 */
export function Investigue({
  retrato,
  spec,
  valor,
  onMexer,
}: Readonly<{
  retrato: boolean
  spec: ActivityInvestigate
  /** O valor de agora (null = o da questão). */
  valor: number | null
  onMexer: (valor: number) => void
}>) {
  const fonte = retrato ? 13 : 15
  const visto = investigateActivity(spec, valor ?? spec.value)
  return (
    <section
      aria-label="Investigue"
      data-investigue={spec.kind}
      className="flex flex-col"
      style={{
        gap: 6,
        borderRadius: 12,
        padding: '8px 10px',
        background: '#eaf4ff',
        boxShadow: 'inset 0 0 0 2px #bfe3ff',
      }}
    >
      <b style={{ fontSize: fonte, color: C.acaoEscura }}>{tituloDoInvestigue(spec.kind)}</b>
      <label className="flex items-center" style={{ gap: 10, fontSize: fonte, fontWeight: 800 }}>
        {`${spec.label}:`}
        <span data-investigue-valor="" style={{ minWidth: 28 }}>
          {visto.value}
        </span>
        <input
          type="range"
          aria-label={spec.label}
          min={spec.min}
          max={spec.max}
          step={1}
          value={visto.value}
          onChange={(e) => {
            const v = Number(e.currentTarget.value)
            if (Number.isFinite(v)) onMexer(v)
          }}
          style={{ flex: 1, minWidth: 0, minHeight: 44, accentColor: C.acao }}
        />
      </label>
      {visto.bars.map((barra) => (
        <div
          key={barra.label}
          data-barra=""
          className="flex items-center"
          style={{ gap: 8, fontSize: fonte - 2, fontWeight: 800 }}
        >
          <span style={{ width: retrato ? 96 : 120, flex: 'none' }}>{barra.label}</span>
          <span
            aria-hidden="true"
            style={{
              height: 12,
              flex: 'none',
              borderRadius: 999,
              background: CORES_DA_SERIE[barra.series],
              width: `${Math.max(barra.share > 0 ? 3 : 0, Math.round(barra.share * (retrato ? 120 : 220)))}px`,
            }}
          />
          <span
            style={{ whiteSpace: 'nowrap' }}
          >{`${barra.value}${barra.beyond ? ' →' : ''}`}</span>
        </div>
      ))}
      {visto.lines.map((linha) => (
        <span key={linha} style={{ fontSize: fonte, fontWeight: 700, lineHeight: 1.3 }}>
          {linha}
        </span>
      ))}
    </section>
  )
}

/** A linha da estimativa na correção (cinza, como "Você disse que conferiu…"). */
export function LinhaDaEstimativa({
  texto,
  retrato,
}: Readonly<{ texto: string; retrato: boolean }>) {
  return (
    <span
      data-estimativa-na-correcao=""
      style={{ fontSize: retrato ? 13 : 15, fontWeight: 700, lineHeight: 1.3, color: C.cinza }}
    >
      {texto}
    </span>
  )
}
