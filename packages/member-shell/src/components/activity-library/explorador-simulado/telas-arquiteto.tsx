'use client'

import type { ActivityCheckMethod } from '@sistemazero/core/activity-interactions'
import type { CSSProperties, ReactNode, Ref } from 'react'
import { FONTE_BALOO, FONTE_NUNITO } from '../games/explorador/m1-pecas'
import type { MidiaDaExplicacao } from './midia-da-explicacao'
import {
  alternativasCompridas,
  type Correcao,
  NOTAS_DO_ITEM,
  type NotaDoItem,
  type PartesDoArgumento,
  type PromptDaParte,
  type Questao,
} from './modelo'
import {
  CRITERIOS_DO_ITEM_C,
  type Estrategia,
  METAS,
  METODOS_DE_CONFERIR,
  type Meta,
  PARTES_DO_ARGUMENTO,
  PRIVACIDADE_DO_PROCESSO,
  PRIVACIDADE_SEM_RISCO,
  textoDaNotaSugerida,
} from './modelo-arquiteto-telas'
import { rubricaEmNiveis } from './modelo-inventor-telas'
import type { AcaoDaProva } from './outra-prova'
import { BotaoC, C, CARTA, FiguraDaQuestao, IconeBandeira, SOMBRA_BRANCA } from './pecas-construtor'
import { BotaoDoTempo, ZappyGrande } from './pecas-inventor'
import { AlternativasCorrigidas, ARespostaCerta, Enunciado } from './telas-construtor'
import {
  BotaoDoTreino,
  type ItemCorrigido,
  Linha,
  type QuadradoDoResultado,
  rotuloDaTela,
  SuaExplicacao,
  type TempoDaTela,
  type TreinoDaCorrecao,
} from './telas-inventor'

/**
 * As telas da casca do Arquiteto (canvas do simulado do Arquiteto, 18/12/2026: `gen-arq/sim.py` e
 * `discursiva.py`): a abertura "Meu plano" (estratégia e meta por trecho), a questão com o traço
 * de riscar e os chips "Conferi por", a pausa com o plano e a meta, "Primeira volta feita", o
 * resultado com os quatro cartões e "Mostrar o processo ao adulto", a correção com os dois
 * caminhos, "Por que as outras não" e o "E se…?", e o item c em três partes com a revisão pelos
 * critérios. A barra, o plano ao lado, o plano em tela cheia, a questão de número e a questão em
 * itens são os do Inventor e do Construtor.
 */

const ROXO = '#4a2a9c'
const ROXO_FUNDO = '#f3eeff'
const ROXO_LINHA = '#d9ccfb'
const AMARELO_FUNDO = '#fff8e1'
const AMARELO_TEXTO = '#7a4a00'
const CINZA_FUNDO = '#f4f7fb'

const titulo = (retrato: boolean, grande: number, pequeno: number): CSSProperties => ({
  fontFamily: FONTE_BALOO,
  fontWeight: 800,
  fontSize: retrato ? pequeno : grande,
  lineHeight: 1.05,
  margin: 0,
})
const cinza = (retrato: boolean, grande: number, pequeno: number): CSSProperties => ({
  fontSize: retrato ? pequeno : grande,
  fontWeight: 700,
  color: C.cinza,
  lineHeight: 1.35,
})
const cartaoMenor = (retrato: boolean): CSSProperties => ({
  ...CARTA,
  padding: retrato ? '10px 12px' : '12px 16px',
})

/** Um botão de escolha (estratégia, meta, método, nota): azul claro quando escolhido. */
export function Escolha({
  rotulo,
  ligado,
  onClick,
  disabled,
  fonte,
  altura = 44,
  cor = 'azul',
  aria,
}: Readonly<{
  rotulo: ReactNode
  ligado: boolean
  onClick: () => void
  disabled?: boolean
  fonte: number
  altura?: number
  /** azul (plano), verde (como conferi) ou tinta (nota, comparação). */
  cor?: 'azul' | 'verde' | 'tinta'
  aria?: string
}>) {
  const ligadoCores: CSSProperties =
    cor === 'verde'
      ? { background: C.verde, color: '#fff', boxShadow: `0 4px 0 ${C.verdeEscuro}` }
      : cor === 'tinta'
        ? { background: C.tinta, color: '#fff', boxShadow: 'none' }
        : { background: C.sobre, color: C.acaoEscura, boxShadow: `inset 0 0 0 2px ${C.acao}` }
  return (
    <button
      type="button"
      aria-pressed={ligado}
      aria-label={aria}
      onClick={onClick}
      disabled={disabled}
      className="inline-flex shrink-0 cursor-pointer items-center text-left active:translate-y-[3px] disabled:cursor-default disabled:opacity-60"
      style={{
        minHeight: altura,
        border: 0,
        borderRadius: 12,
        padding: '0 12px',
        fontFamily: FONTE_NUNITO,
        fontWeight: 900,
        fontSize: fonte,
        whiteSpace: 'nowrap',
        ...(ligado
          ? ligadoCores
          : {
              background: '#fff',
              color: cor === 'verde' ? C.verde : cor === 'tinta' ? C.tinta : C.cinza,
              boxShadow: SOMBRA_BRANCA,
            }),
      }}
    >
      {rotulo}
    </button>
  )
}

// ── 1 · A abertura: o seu plano ───────────────────────────────────────────────────────────

export type EscolhasDoPlano = Readonly<{
  estrategias: readonly (readonly [Estrategia, string, string])[]
  estrategia: Estrategia
  meta: Meta
  onEstrategia: (e: Estrategia) => void
  onMeta: (m: Meta) => void
  /** Visionário: "Hoje eu faço" (o plano do dia), embaixo da meta. */
  extra?: ReactNode
  /** Realizador: as metas (com "Sem meta", o 0) e o título "(opcional)"; vazio, sem meta. */
  metas?: readonly Meta[]
  tituloDaMeta?: string
  /** Arquiteto: "Com 33 minutos por trecho, você termina em 1h39.", embaixo das metas. */
  fraseDaMeta?: string
}>

const rotuloDaMeta = (m: Meta) => (m ? `${m} min` : 'Sem meta')

/** "Como você vai fazer a prova" (as duas estratégias) e "Meta de tempo por trecho" (30, 38, 45). */
function EscolhasDoPlanoDaProva({
  retrato,
  plano,
  tempo,
}: Readonly<{ retrato: boolean; plano: EscolhasDoPlano; tempo: TempoDaTela | null }>) {
  const fonte = retrato ? 14 : 15
  const metas = plano.metas ?? METAS
  const explicacao = plano.estrategias.find(([id]) => id === plano.estrategia)?.[2] ?? ''
  return (
    <div className="flex flex-col" style={{ gap: 8 }}>
      {plano.estrategias.length > 0 ? (
        <>
          <b style={{ fontSize: retrato ? 15 : 17 }}>Como você vai fazer a prova</b>
          <div role="group" aria-label="Estratégia" className="flex flex-wrap" style={{ gap: 8 }}>
            {plano.estrategias.map(([id, nome]) => (
              <Escolha
                key={id}
                rotulo={nome}
                ligado={plano.estrategia === id}
                onClick={() => plano.onEstrategia(id)}
                fonte={fonte}
              />
            ))}
          </div>
          <span style={cinza(retrato, 14, 13)}>{explicacao}</span>
        </>
      ) : null}
      {metas.length ? (
        <>
          <b
            style={{ fontSize: retrato ? 15 : 17, marginTop: plano.estrategias.length > 0 ? 4 : 0 }}
          >
            {plano.tituloDaMeta ?? 'Meta de tempo por trecho'}
          </b>
          <div
            role="group"
            aria-label="Meta por trecho"
            className="flex flex-wrap items-center"
            style={{ gap: 8 }}
          >
            {metas.map((m) => (
              <Escolha
                key={m}
                rotulo={rotuloDaMeta(m)}
                ligado={plano.meta === m}
                onClick={() => plano.onMeta(m)}
                fonte={fonte}
              />
            ))}
            {tempo ? (
              <BotaoDoTempo
                aVista={tempo.aVista}
                texto={tempo.texto}
                onAlternar={tempo.onAlternar}
                altura={44}
                fonte={fonte}
              />
            ) : null}
          </div>
          {plano.fraseDaMeta ? (
            <span style={cinza(retrato, 14, 13)}>{plano.fraseDaMeta}</span>
          ) : null}
        </>
      ) : null}
      {plano.extra}
    </div>
  )
}

export function TelaInicioDoArquiteto({
  retrato,
  titulo: texto,
  subtitulo,
  cartoes,
  guardado,
  plano,
  tempo,
  acao,
  outraProva,
  mensagem,
  adulto,
  semPlano,
  rodape,
}: Readonly<{
  retrato: boolean
  titulo: string
  subtitulo: string
  cartoes: readonly (readonly [string, string])[]
  guardado: string
  /** Visionário: "O que o adulto vê, você escolhe no fim…" (perto do Começar). */
  adulto?: string
  /** O lembrete da ficha no lugar das escolhas (sem ele, o do Arquiteto). */
  semPlano?: string
  /** As escolhas do plano (só dentro da tentativa; na ficha, um lembrete). */
  plano: EscolhasDoPlano | null
  tempo: TempoDaTela | null
  acao: AcaoDaProva | null
  /** A prova já entregue: refazer, ou a outra forma, ao lado de "Ver o resultado". */
  outraProva?: AcaoDaProva | null
  mensagem?: string | null
  /** Realizador, na ficha: "Não sabe por onde começar? Faça a sondagem". */
  rodape?: ReactNode
}>) {
  const escolhas = plano ? (
    <EscolhasDoPlanoDaProva retrato={retrato} plano={plano} tempo={tempo} />
  ) : (
    <span style={{ fontSize: retrato ? 15 : 16, fontWeight: 800 }}>
      {semPlano ??
        'Ao começar, você escolhe o seu plano: na ordem ou em duas voltas, e a meta de cada trecho.'}
    </span>
  )
  const lista = (
    <div
      className="grid"
      style={{
        gridTemplateColumns: retrato ? '1fr' : 'repeat(2, minmax(0, 1fr))',
        gap: retrato ? 8 : 10,
      }}
    >
      {cartoes.map(([a, b]) => (
        <div
          key={a}
          className="flex flex-col"
          style={{ ...CARTA, gap: 2, padding: retrato ? '9px 12px' : '11px 14px' }}
        >
          <b style={{ fontSize: retrato ? 15 : 16 }}>{a}</b>
          <span style={cinza(retrato, 14, 13)}>{b}</span>
        </div>
      ))}
    </div>
  )
  return (
    <div className="flex flex-1" style={{ gap: 22 }}>
      <div className="flex flex-1 flex-col" style={{ gap: retrato ? 10 : 12 }}>
        <h1 style={titulo(retrato, 34, 26)}>{texto}</h1>
        <span style={{ ...cinza(retrato, 16, 14), maxWidth: 700 }}>{subtitulo}</span>
        {retrato ? escolhas : <div style={{ ...CARTA, padding: '14px 16px' }}>{escolhas}</div>}
        {lista}
        <div className="flex-1" />
        {mensagem ? (
          <p role="alert" style={{ ...cinza(retrato, 16, 14), color: C.vermelhoEscuro, margin: 0 }}>
            {mensagem}
          </p>
        ) : null}
        {retrato && adulto ? <span style={cinza(true, 14, 13)}>{adulto}</span> : null}
        {acao ? (
          <div className="flex flex-wrap items-center" style={{ gap: 12 }}>
            <BotaoC
              onClick={acao.onClick}
              disabled={acao.disabled}
              altura={retrato ? 58 : 56}
              fonte={retrato ? 20 : 19}
              largura={retrato ? '100%' : undefined}
            >
              {acao.rotulo}
            </BotaoC>
            {outraProva ? (
              <BotaoC
                tipo="branco"
                onClick={outraProva.onClick}
                disabled={outraProva.disabled}
                altura={retrato ? 58 : 56}
                fonte={retrato ? 20 : 19}
                largura={retrato ? '100%' : undefined}
              >
                {outraProva.rotulo}
              </BotaoC>
            ) : null}
            {retrato ? null : (
              <span style={cinza(false, 14, 13)}>
                {guardado}
                {adulto ? (
                  <>
                    <br />
                    {adulto}
                  </>
                ) : null}
              </span>
            )}
          </div>
        ) : null}
        {rodape}
      </div>
      {retrato ? null : (
        <div className="flex shrink-0 items-end justify-center" style={{ width: 150 }}>
          <ZappyGrande tamanho={110} />
        </div>
      )}
    </div>
  )
}

// ── 2 · A questão: riscar, "Conferi por" e "Vou verificar" ────────────────────────────────

function IconeRisco() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M4 12h16" />
    </svg>
  )
}

/** Os chips "Conferi por" (só depois de responder; o escolhido fica verde). */
export function ChipsDeMetodo({
  retrato,
  metodo,
  disabled,
  onMetodo,
  metodos = METODOS_DE_CONFERIR,
}: Readonly<{
  retrato: boolean
  metodo: ActivityCheckMethod | null
  disabled?: boolean
  onMetodo: (m: ActivityCheckMethod) => void
  /** Os jeitos da prova (`metodosDaProva`). */
  metodos?: typeof METODOS_DE_CONFERIR
}>) {
  return (
    <div className="flex flex-col" style={{ gap: 6 }}>
      <span
        style={{
          fontSize: retrato ? 12 : 13,
          fontWeight: 900,
          color: C.cinza,
          textTransform: 'uppercase',
          letterSpacing: '.05em',
        }}
      >
        Conferi por
      </span>
      <div role="group" aria-label="Conferi por" className="flex flex-wrap" style={{ gap: 6 }}>
        {metodos.map(([id, nome]) => (
          <Escolha
            key={id}
            rotulo={nome}
            ligado={metodo === id}
            onClick={() => onMetodo(id)}
            disabled={disabled}
            fonte={retrato ? 13 : 14}
            altura={44}
            cor="verde"
          />
        ))}
      </div>
    </div>
  )
}

/** "Vou verificar": a hipótese que fica amarela no plano (exclusiva com o método). */
export function BotaoVerificar({
  ligado,
  disabled,
  onClick,
  retrato,
}: Readonly<{ ligado: boolean; disabled?: boolean; onClick: () => void; retrato: boolean }>) {
  return (
    <button
      type="button"
      aria-label="Vou verificar depois"
      aria-pressed={ligado}
      onClick={onClick}
      disabled={disabled}
      className="inline-flex shrink-0 cursor-pointer items-center justify-center active:translate-y-[3px] disabled:opacity-60"
      style={{
        minHeight: retrato ? 52 : 56,
        border: 0,
        borderRadius: 14,
        padding: '0 14px',
        gap: 6,
        fontWeight: 900,
        fontSize: retrato ? 14 : 16,
        whiteSpace: 'nowrap',
        background: ligado ? C.sol : '#fff',
        color: C.tinta,
        boxShadow: ligado ? `0 5px 0 ${C.solEscuro}` : SOMBRA_BRANCA,
      }}
    >
      <IconeBandeira />
      Vou verificar
    </button>
  )
}

/**
 * A questão de escolha do Arquiteto: o enunciado, a figura com o rabisco e as alternativas, cada
 * uma com o traço de riscar ao lado (a riscada fica com o texto riscado e opaca, nunca some). Os
 * chips "Conferi por" vêm do player (`extra`).
 */
export function TelaQuestaoDoArquiteto({
  retrato,
  questao,
  rotuloDaQuestao,
  valor,
  riscadas,
  disabled,
  onResponder,
  onRiscar,
  extra,
  lembrete,
  antes,
  partes,
  estreita = false,
}: Readonly<{
  retrato: boolean
  questao: Questao
  rotuloDaQuestao: string
  valor: string | null
  riscadas: readonly string[]
  disabled: boolean
  onResponder: (valor: string | null) => void
  onRiscar: (choiceId: string) => void
  extra: ReactNode
  /** Visionário: a faixa da segunda volta (o motivo e a dica), em cima do enunciado. */
  lembrete?: ReactNode
  /** Visionário: a estimativa, acima das alternativas. */
  antes?: ReactNode
  /**
   * Realizador: "Ler em partes". O botão fica ao lado do rabisco (no celular, acima da figura) e o
   * painel cobre a figura; sem figura, os dois ficam acima das alternativas.
   */
  partes?: Readonly<{ botao: ReactNode; painel: ReactNode }>
  /** Computador estreito: as alternativas começam no alto, para a última caber acima dos botões. */
  estreita?: boolean
}>) {
  const n = questao.enunciado.length
  const compridas = alternativasCompridas(questao)
  const topo = (
    <>
      <span style={rotuloDaTela(retrato)}>{rotuloDaQuestao}</span>
      {lembrete}
      <Enunciado
        texto={questao.enunciado}
        tamanho={retrato ? 17 : n > 150 ? 18 : n > 110 ? 19 : 21}
      />
    </>
  )
  const semFigura = !questao.figura
  const figura = (
    <>
      {partes && retrato && !semFigura ? partes.botao : null}
      <FiguraDaQuestao
        key={questao.stepId}
        questao={questao}
        retrato={retrato}
        comRabisco
        largura={retrato ? 520 : 500}
        sobre={partes?.painel}
        acoes={partes && !retrato ? partes.botao : undefined}
      />
      {partes && semFigura ? (
        <>
          {partes.botao}
          {partes.painel}
        </>
      ) : null}
    </>
  )
  const alternativas = (
    <div
      role="group"
      aria-label="Alternativas"
      className="flex flex-col"
      style={{ gap: retrato ? 6 : 8 }}
    >
      {questao.alternativas.map((a) => {
        const sel = valor === a.id
        const riscada = riscadas.includes(a.id)
        return (
          <div key={a.id} className="flex items-stretch" style={{ gap: 6 }}>
            <button
              type="button"
              aria-label={`${a.letra}: ${a.label}${riscada ? ', riscada' : ''}`}
              aria-pressed={sel}
              disabled={disabled}
              onClick={() => onResponder(a.id)}
              data-riscada={riscada ? '' : undefined}
              className="flex flex-1 cursor-pointer items-center text-left active:translate-y-[3px] disabled:cursor-default"
              style={{
                minHeight: retrato ? 46 : 58,
                border: 0,
                borderRadius: 14,
                gap: 10,
                padding: '3px 12px 3px 8px',
                background: sel ? C.sobre : '#fff',
                boxShadow: sel ? `0 0 0 3px ${C.acao}, 0 4px 0 3px ${C.acaoEscura}` : SOMBRA_BRANCA,
                opacity: riscada && !sel ? 0.55 : 1,
              }}
            >
              <span
                aria-hidden="true"
                className="grid shrink-0 place-items-center"
                style={{
                  width: retrato ? 30 : 34,
                  height: retrato ? 30 : 34,
                  borderRadius: '50%',
                  background: sel ? C.acao : riscada ? C.apagado : C.tinta,
                  color: '#fff',
                  fontWeight: 900,
                  fontSize: retrato ? 15 : 16,
                }}
              >
                {a.letra}
              </span>
              <span
                aria-hidden="true"
                style={{
                  fontFamily: FONTE_BALOO,
                  fontWeight: 800,
                  fontSize: retrato ? 19 : compridas ? 18 : 22,
                  lineHeight: 1.1,
                  color: C.tinta,
                  textDecoration: riscada ? 'line-through' : 'none',
                  overflowWrap: 'anywhere',
                }}
              >
                {a.label}
              </span>
            </button>
            <button
              type="button"
              aria-label={riscada ? `Desfazer o risco da ${a.letra}` : `Riscar a ${a.letra}`}
              aria-pressed={riscada}
              disabled={disabled}
              onClick={() => onRiscar(a.id)}
              className="grid shrink-0 cursor-pointer place-items-center active:translate-y-[3px] disabled:cursor-default"
              style={{
                width: retrato ? 44 : 44,
                minHeight: 44,
                border: 0,
                borderRadius: 12,
                padding: 0,
                background: riscada ? C.tinta : '#fff',
                color: riscada ? '#fff' : C.cinza,
                boxShadow: `0 0 0 2px ${C.linha}`,
              }}
            >
              <IconeRisco />
            </button>
          </div>
        )
      })}
    </div>
  )
  if (retrato)
    return (
      <div className="flex flex-col" style={{ gap: 8 }}>
        {topo}
        {figura}
        {antes}
        {alternativas}
        {extra}
      </div>
    )
  return (
    <div
      className="grid"
      style={{
        ...CARTA,
        padding: '18px 20px',
        gap: 20,
        gridTemplateColumns: questao.figura
          ? 'minmax(0, 500px) minmax(260px, 1fr)'
          : 'minmax(0, 1fr) minmax(260px, 1fr)',
      }}
    >
      <div className="flex min-w-0 flex-col" style={{ gap: 10 }}>
        {topo}
        {figura}
      </div>
      <div
        className={estreita ? 'flex min-w-0 flex-col' : 'flex min-w-0 flex-col justify-center'}
        style={{ gap: 10 }}
      >
        {antes}
        {alternativas}
        <span style={{ fontSize: 12, fontWeight: 800, color: C.cinza }}>
          O traço ao lado risca a alternativa que você descartou.
        </span>
        {extra}
      </div>
    </div>
  )
}

// ── 3 · A pausa ───────────────────────────────────────────────────────────────────────────

export function TelaPausaDoArquiteto({
  retrato,
  titulo: texto,
  feitas,
  plano,
  ficaram,
  dica,
  respire,
  meta,
  onMeta,
  tempo,
  onContinuar,
  onPlano,
  onPararPorHoje,
  metas = METAS,
}: Readonly<{
  retrato: boolean
  titulo: string
  feitas: string
  plano: string
  ficaram: string
  dica: string
  respire: string
  meta: Meta
  onMeta: (m: Meta) => void
  tempo: TempoDaTela
  onContinuar: () => void
  onPlano: () => void
  /** Visionário, com o plano do dia cumprido: "Parar por hoje" (sai; tudo guardado). */
  onPararPorHoje?: () => void
  /** Realizador: as metas com "Sem meta"; vazio, a prova sem meta (Computação). */
  metas?: readonly Meta[]
}>) {
  const fonte = retrato ? 14 : 15
  const textos = (
    <>
      <h1 style={titulo(retrato, 34, 26)}>{texto}</h1>
      <span style={{ fontWeight: 800, fontSize: retrato ? 16 : 19, color: C.acaoEscura }}>
        {feitas}
      </span>
      <div
        className="flex flex-col text-left"
        style={{
          gap: 4,
          borderRadius: 14,
          padding: '10px 12px',
          background: CINZA_FUNDO,
          boxShadow: `inset 0 0 0 2px ${C.linha}`,
        }}
      >
        <b style={{ fontSize: fonte }}>O seu plano</b>
        <span data-plano-da-pausa="" style={{ fontSize: fonte, fontWeight: 700 }}>
          {plano}
        </span>
        <span style={{ fontSize: fonte, fontWeight: 700, color: C.cinza }}>{ficaram}</span>
        <span
          data-dica-da-pausa=""
          style={{ fontSize: fonte, fontWeight: 800, color: C.acaoEscura }}
        >
          {dica}
        </span>
      </div>
      <span style={{ fontSize: fonte, fontWeight: 700, color: C.cinza }}>{respire}</span>
      {metas.length ? (
        <div
          role="group"
          aria-label="Ajustar a meta"
          className="flex flex-wrap items-center"
          style={{ gap: 6 }}
        >
          <span style={{ fontSize: 13, fontWeight: 900, color: C.cinza }}>Meta por trecho:</span>
          {metas.map((m) => (
            <Escolha
              key={m}
              rotulo={rotuloDaMeta(m)}
              ligado={meta === m}
              onClick={() => onMeta(m)}
              fonte={13}
            />
          ))}
        </div>
      ) : null}
    </>
  )
  const botaoDoTempo = (
    <BotaoDoTempo
      aVista={tempo.aVista}
      texto={tempo.texto}
      onAlternar={tempo.onAlternar}
      altura={retrato ? 50 : 54}
      fonte={retrato ? 15 : 16}
    />
  )
  if (retrato)
    return (
      <div className="flex flex-1 flex-col" style={{ gap: 10 }}>
        <div className="flex justify-center">
          <ZappyGrande tamanho={110} />
        </div>
        {textos}
        <div className="flex-1" />
        <div className="flex w-full flex-col" style={{ gap: 10 }}>
          {onPararPorHoje ? (
            <BotaoC tipo="verde" onClick={onPararPorHoje} altura={52} fonte={17} largura="100%">
              Parar por hoje
            </BotaoC>
          ) : null}
          <BotaoC onClick={onContinuar} altura={56} fonte={19} largura="100%">
            Continuar
          </BotaoC>
          <div className="flex flex-wrap justify-between" style={{ gap: 8 }}>
            <BotaoC tipo="branco" onClick={onPlano} altura={50} fonte={16}>
              Ver o plano
            </BotaoC>
            {botaoDoTempo}
          </div>
        </div>
      </div>
    )
  return (
    <div className="grid flex-1 place-items-center">
      <div
        className="flex items-center"
        style={{ ...CARTA, width: '100%', maxWidth: 820, padding: 26, gap: 24 }}
      >
        <ZappyGrande tamanho={110} />
        <div className="flex flex-col" style={{ gap: 10 }}>
          {textos}
          <div className="flex flex-wrap items-center" style={{ gap: 10, marginTop: 4 }}>
            {onPararPorHoje ? (
              <BotaoC tipo="verde" onClick={onPararPorHoje} altura={54} fonte={18}>
                Parar por hoje
              </BotaoC>
            ) : null}
            <BotaoC onClick={onContinuar} altura={54} fonte={19}>
              Continuar
            </BotaoC>
            <BotaoC tipo="branco" onClick={onPlano} altura={54} fonte={17}>
              Ver o plano da prova
            </BotaoC>
            {botaoDoTempo}
          </div>
        </div>
      </div>
    </div>
  )
}

// ── 4 · Primeira volta feita ──────────────────────────────────────────────────────────────

export function TelaVoltaDoArquiteto({
  retrato,
  texto,
  onSegundaVolta,
  onPlano,
}: Readonly<{
  retrato: boolean
  /** "3 questões ficaram para a segunda volta: 2, 5, 9." */
  texto: string
  onSegundaVolta: () => void
  onPlano: () => void
}>) {
  return (
    <div className="grid flex-1 place-items-center">
      <div
        className="flex flex-col"
        style={{ ...CARTA, maxWidth: 720, padding: retrato ? 18 : 26, gap: 12 }}
      >
        <h1 style={titulo(retrato, 32, 26)}>Primeira volta feita</h1>
        <span style={{ fontSize: retrato ? 15 : 17, fontWeight: 800 }}>{texto}</span>
        <span style={cinza(retrato, 15, 14)}>
          Na segunda volta, você vai direto às que pulou e às que deixou para verificar, na ordem da
          prova.
        </span>
        <div className="flex flex-wrap" style={{ gap: 10 }}>
          <BotaoC onClick={onSegundaVolta} altura={54} fonte={18}>
            Começar a segunda volta
          </BotaoC>
          <BotaoC tipo="branco" onClick={onPlano} altura={54} fonte={17}>
            Ver o plano
          </BotaoC>
        </div>
      </div>
    </div>
  )
}

// ── 5 · O resultado ───────────────────────────────────────────────────────────────────────

function Cartao({
  retrato,
  titulo: texto,
  cor,
  linhas,
  apagada,
}: Readonly<{
  retrato: boolean
  titulo: string
  cor: string
  linhas: readonly string[]
  /** A última linha em cinza (a do "riscou a certa"). */
  apagada?: string
}>) {
  const linha: CSSProperties = { fontSize: retrato ? 13 : 14, fontWeight: 800, lineHeight: 1.35 }
  return (
    <section
      aria-label={texto}
      className="flex flex-col"
      style={{ ...CARTA, gap: 4, padding: '10px 14px' }}
    >
      <b style={{ fontSize: retrato ? 15 : 17, color: cor }}>{texto}</b>
      {linhas.map((l) => (
        <span key={l} style={linha}>
          {l}
        </span>
      ))}
      {apagada ? <span style={{ ...linha, color: C.cinza }}>{apagada}</span> : null}
    </section>
  )
}

export function TelaResultadoDoArquiteto({
  retrato,
  acertos,
  adulto,
  tempoFinal,
  quadrados,
  conferiu,
  plano,
  enganos,
  treinos,
  mostrar,
  onVer,
  outraProva,
  combinado,
  depois,
}: Readonly<{
  retrato: boolean
  acertos: string
  adulto: string | null
  tempoFinal: string | null
  quadrados: readonly QuadradoDoResultado[]
  conferiu: Readonly<{ linhas: readonly string[]; riscou: string }>
  plano: readonly string[]
  enganos: readonly string[]
  treinos: readonly string[]
  /** "Mostrar o processo ao adulto" (null sem o plano gravado no servidor). */
  mostrar: Readonly<{ ligado: boolean; aviso: string | null; onAlternar: () => void }> | null
  onVer: () => void
  outraProva?: AcaoDaProva | null
  /**
   * Visionário: "O que o adulto vê" (os três níveis), ao lado de "Ver a correção" no computador e
   * em cima dele no celular, no lugar da chave "Mostrar o processo ao adulto".
   */
  combinado?: ReactNode
  /** Realizador: "Depois:" (a questão aberta e o resumo), embaixo de "Ver a correção". */
  depois?: ReactNode
}>) {
  const lado = retrato ? 44 : 50
  const colunas = retrato ? 5 : 10
  // Ao lado de "O que o adulto vê", um embaixo do outro: a caixa precisa da largura.
  const botoes = (
    <div
      className={combinado && !retrato ? 'flex shrink-0 flex-col' : 'flex flex-wrap items-center'}
      style={{ gap: 12 }}
    >
      <BotaoC onClick={onVer} altura={54} fonte={18} largura={retrato ? '100%' : undefined}>
        Ver a correção
      </BotaoC>
      {outraProva ? (
        <BotaoC
          tipo="branco"
          onClick={outraProva.onClick}
          disabled={outraProva.disabled}
          altura={54}
          fonte={18}
          largura={retrato ? '100%' : undefined}
        >
          {outraProva.rotulo}
        </BotaoC>
      ) : null}
    </div>
  )
  return (
    <div className="flex flex-1 flex-col" style={{ gap: retrato ? 8 : 12 }}>
      <div className="flex flex-wrap items-baseline" style={{ gap: 14 }}>
        <h1 style={titulo(retrato, 32, 24)}>Você entregou</h1>
        <span style={{ fontWeight: 900, fontSize: retrato ? 20 : 26, color: C.acaoEscura }}>
          {acertos}
        </span>
        {tempoFinal ? (
          <span
            data-tempo-final=""
            style={{ fontWeight: 800, fontSize: retrato ? 13 : 15, color: C.cinza }}
          >
            {tempoFinal}
          </span>
        ) : null}
      </div>
      {adulto ? <span style={cinza(retrato, 15, 13)}>{adulto}</span> : null}
      <div
        role="group"
        aria-label={`As ${quadrados.length} questões`}
        className="grid"
        style={{
          gridTemplateColumns: `repeat(${Math.min(colunas, quadrados.length)}, ${lado}px)`,
          gap: retrato ? 7 : 9,
        }}
      >
        {quadrados.map((s) => (
          <button
            key={s.rotulo}
            type="button"
            aria-label={s.aria}
            onClick={s.onClick}
            className="cursor-pointer active:translate-y-[3px]"
            style={{
              width: lado,
              height: lado,
              border: 0,
              borderRadius: 12,
              padding: 0,
              fontWeight: 900,
              fontSize: retrato ? 17 : 19,
              background: s.estado === 'certa' ? C.verde : s.estado === 'adulto' ? C.sobre : '#fff',
              color: s.estado === 'certa' ? '#fff' : s.estado === 'adulto' ? C.acaoEscura : C.tinta,
              boxShadow: s.estado === 'certa' ? `0 5px 0 ${C.verdeEscuro}` : SOMBRA_BRANCA,
            }}
          >
            {s.rotulo}
          </button>
        ))}
      </div>
      <div
        className="grid"
        style={{
          gridTemplateColumns: retrato ? '1fr' : 'repeat(2, minmax(0, 1fr))',
          gap: retrato ? 8 : 12,
        }}
      >
        <Cartao
          retrato={retrato}
          titulo="Como você conferiu"
          cor={C.verdeEscuro}
          linhas={conferiu.linhas}
          apagada={conferiu.riscou}
        />
        <Cartao
          retrato={retrato}
          titulo="O plano e o que aconteceu"
          cor={C.acaoEscura}
          linhas={plano}
        />
        <Cartao retrato={retrato} titulo="O que os enganos indicam" cor={ROXO} linhas={enganos} />
        <Cartao retrato={retrato} titulo="Vale treinar" cor={C.laranja} linhas={treinos} />
      </div>
      {combinado ? (
        <div
          className={retrato ? 'flex flex-col' : 'flex items-center'}
          style={{ gap: 12, marginTop: 'auto' }}
        >
          {combinado}
          {botoes}
        </div>
      ) : null}
      {combinado ? depois : null}
      {combinado ? null : (
        <>
          <div
            className="flex flex-col"
            style={{
              ...cartaoMenor(retrato),
              gap: 8,
              background: CINZA_FUNDO,
              boxShadow: `inset 0 0 0 2px ${C.linha}`,
            }}
          >
            <span style={cinza(retrato, 14, 13)}>
              {conferiu.riscou ? PRIVACIDADE_DO_PROCESSO : PRIVACIDADE_SEM_RISCO}
            </span>
            {mostrar ? (
              <div className="flex flex-wrap items-center" style={{ gap: 10 }}>
                <button
                  type="button"
                  role="switch"
                  aria-checked={mostrar.ligado}
                  onClick={mostrar.onAlternar}
                  className="inline-flex cursor-pointer items-center active:translate-y-[3px]"
                  style={{
                    minHeight: 44,
                    border: 0,
                    borderRadius: 14,
                    padding: '0 14px',
                    gap: 10,
                    fontWeight: 900,
                    fontSize: retrato ? 14 : 15,
                    background: mostrar.ligado ? C.sobre : '#fff',
                    color: mostrar.ligado ? C.acaoEscura : C.tinta,
                    boxShadow: mostrar.ligado ? `inset 0 0 0 2px ${C.acao}` : SOMBRA_BRANCA,
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: 36,
                      height: 20,
                      borderRadius: 999,
                      background: mostrar.ligado ? C.acao : C.linha,
                      position: 'relative',
                    }}
                  >
                    <span
                      style={{
                        position: 'absolute',
                        top: 2,
                        left: mostrar.ligado ? 18 : 2,
                        width: 16,
                        height: 16,
                        borderRadius: '50%',
                        background: '#fff',
                      }}
                    />
                  </span>
                  Mostrar o processo ao adulto
                </button>
                {mostrar.aviso ? (
                  <span
                    role="alert"
                    style={{ fontSize: 14, fontWeight: 800, color: C.vermelhoEscuro }}
                  >
                    {mostrar.aviso}
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>
          <div className="flex-1" />
          {botoes}
        </>
      )}
    </div>
  )
}

// ── 6 · A correção (escolha e número) ─────────────────────────────────────────────────────

/** Os dois caminhos lado a lado (`empilha`: um embaixo do outro): "Um caminho: pelo caso" e "Outro caminho: …". */
function DoisCaminhos({
  empilha,
  um,
  outro,
  fonte,
  rotuloDoUm = 'Um caminho: pelo caso',
}: Readonly<{
  empilha: boolean
  um: string
  outro: Readonly<{ label: string; text: string }> | null
  fonte: number
  rotuloDoUm?: string
}>) {
  if (!um && !outro) return null
  return (
    <div
      className="grid"
      style={{ gridTemplateColumns: empilha || !outro || !um ? '1fr' : '1fr 1fr', gap: 8 }}
    >
      {um ? (
        <div
          style={{
            borderRadius: 12,
            padding: '8px 10px',
            background: CINZA_FUNDO,
            boxShadow: `inset 0 0 0 2px ${C.linha}`,
          }}
        >
          <b style={{ display: 'block', fontSize: fonte, color: C.acaoEscura }}>{rotuloDoUm}</b>
          <span
            style={{ fontSize: fonte, fontWeight: 700, lineHeight: 1.3, whiteSpace: 'pre-line' }}
          >
            {um}
          </span>
        </div>
      ) : null}
      {outro ? (
        <div
          style={{
            borderRadius: 12,
            padding: '8px 10px',
            background: ROXO_FUNDO,
            boxShadow: `inset 0 0 0 2px ${ROXO_LINHA}`,
          }}
        >
          <b style={{ display: 'block', fontSize: fonte, color: ROXO }}>
            {`Outro caminho: ${outro.label}`}
          </b>
          <span
            style={{ fontSize: fonte, fontWeight: 700, lineHeight: 1.3, whiteSpace: 'pre-line' }}
          >
            {outro.text}
          </span>
        </div>
      ) : null}
    </div>
  )
}

/** O "E se…?": a pergunta e, depois de "Pensei. Ver a resposta", a resposta curta. */
export type ESeDaCorrecao = Readonly<{
  prompt: string
  answer: string
  aberto: boolean
  onAbrir: () => void
}>
function ESe({ eSe, fonte }: Readonly<{ eSe: ESeDaCorrecao; fonte: number }>) {
  return (
    <div
      className="flex flex-col"
      style={{
        gap: 6,
        borderRadius: 12,
        padding: '8px 10px',
        background: AMARELO_FUNDO,
        boxShadow: `inset 0 0 0 2px ${C.avisoLinha}`,
      }}
    >
      <span style={{ fontSize: fonte, fontWeight: 800, lineHeight: 1.3 }}>
        <b style={{ color: AMARELO_TEXTO, marginRight: 5 }}>E se…?</b>
        {eSe.prompt}
      </span>
      {eSe.aberto ? (
        <span aria-live="polite" style={{ fontSize: fonte, fontWeight: 700, lineHeight: 1.3 }}>
          {eSe.answer}
        </span>
      ) : (
        <button
          type="button"
          onClick={eSe.onAbrir}
          className="cursor-pointer active:translate-y-[3px]"
          style={{
            alignSelf: 'flex-start',
            minHeight: 44,
            border: 0,
            borderRadius: 12,
            padding: '0 12px',
            fontWeight: 900,
            fontSize: fonte,
            background: '#fff',
            color: AMARELO_TEXTO,
            boxShadow: `0 0 0 2px ${C.avisoLinha}`,
          }}
        >
          Pensei. Ver a resposta
        </button>
      )}
    </div>
  )
}

export type OutraAlternativa = Readonly<{
  letra: string
  label: string
  porque: string
  tipo: string | null
}>

export function TelaCorrecaoDoArquiteto({
  retrato,
  questao,
  rotulo,
  correcao,
  suaResposta,
  conferiu,
  um,
  outro,
  outras,
  eSe,
  treino,
  onTreinar,
  extra,
  depoisDoESe,
  estreita = false,
}: Readonly<{
  retrato: boolean
  questao: Questao
  rotulo: string
  correcao: Correcao
  suaResposta: string
  /** "Você disse que conferiu assim: estimei." */
  conferiu: string
  um: string
  outro: Readonly<{ label: string; text: string }> | null
  outras: Readonly<{ titulo: string; outras: readonly OutraAlternativa[] }>
  eSe: ESeDaCorrecao | null
  treino: TreinoDaCorrecao | null
  onTreinar: (href: string) => void
  /** Visionário: a estimativa e o Investigue, depois de "Por que as outras não". */
  extra?: ReactNode
  /** Realizador: "Onde isso aparece", depois do "E se…?" e antes do Treinar. */
  depoisDoESe?: ReactNode
  /** Computador estreito: os dois caminhos ficam um embaixo do outro. */
  estreita?: boolean
}>) {
  const branco = !correcao.escolha
  const corDaSua = branco ? C.cinza : correcao.acertou ? C.verdeEscuro : C.vermelhoEscuro
  const fonte = retrato ? 13 : 15
  const caixa = (
    <div className="flex flex-col" style={{ ...cartaoMenor(retrato), gap: 6 }}>
      <Linha rotulo="Sua resposta:" cor={corDaSua} fonte={fonte}>
        {suaResposta}
      </Linha>
      <span style={{ fontSize: fonte, fontWeight: 700, lineHeight: 1.3, color: C.cinza }}>
        {conferiu}
      </span>
      <DoisCaminhos
        empilha={retrato || estreita}
        um={um}
        outro={outro}
        fonte={fonte}
        rotuloDoUm={questao.emFrases ? 'Como pensar' : undefined}
      />
      {outras.outras.length ? (
        <section aria-label={outras.titulo} className="flex flex-col" style={{ gap: 4 }}>
          <b style={{ fontSize: fonte, color: C.tinta }}>{outras.titulo}</b>
          {outras.outras.map((o) => (
            <span key={o.letra} style={{ fontSize: fonte - 1, fontWeight: 700, lineHeight: 1.3 }}>
              <b>{`${o.letra} · ${o.label.replace(/\.$/, '')}:`}</b> {o.porque}{' '}
              {o.tipo ? <span style={{ color: ROXO, fontWeight: 900 }}>{o.tipo}</span> : null}
            </span>
          ))}
        </section>
      ) : null}
      {extra}
      {eSe ? <ESe eSe={eSe} fonte={fonte} /> : null}
      {depoisDoESe}
      {treino ? <BotaoDoTreino treino={treino} retrato={retrato} onTreinar={onTreinar} /> : null}
    </div>
  )
  const resposta: ReactNode =
    questao.tipo === 'numero' ? (
      correcao.certaTexto ? (
        <ARespostaCerta texto={correcao.certaTexto} retrato={retrato} />
      ) : null
    ) : (
      <AlternativasCorrigidas questao={questao} correcao={correcao} retrato={retrato} />
    )
  const topo = (
    <>
      <span style={rotuloDaTela(retrato)}>{rotulo}</span>
      <Enunciado texto={questao.enunciado} tamanho={retrato ? 15 : 18} />
    </>
  )
  const figura = (
    <FiguraDaQuestao
      questao={questao}
      retrato={retrato}
      comRabisco={false}
      largura={retrato ? 360 : 400}
    />
  )
  if (retrato)
    return (
      <div className="flex flex-col" style={{ gap: 7 }}>
        {topo}
        {figura}
        {resposta}
        {caixa}
      </div>
    )
  return (
    <div
      className="grid"
      style={{
        ...CARTA,
        padding: '16px 18px',
        gap: 18,
        gridTemplateColumns: 'minmax(0, 400px) minmax(280px, 1fr)',
      }}
    >
      <div className="flex min-w-0 flex-col" style={{ gap: 8 }}>
        {topo}
        {figura}
        {resposta}
      </div>
      <div className="flex min-w-0 flex-col" style={{ gap: 7 }}>
        {caixa}
      </div>
    </div>
  )
}

// ── 7 · O item c em três partes, com a revisão pelos critérios ────────────────────────────

/** Escrever em três partes: o que vou mostrar, por quê, como conferi (cada uma até o limite). */
export function ArgumentoEmPartes({
  partes,
  limite,
  disabled,
  onParte,
  rotulos,
}: Readonly<{
  partes: PartesDoArgumento
  limite: number
  disabled?: boolean
  onParte: (parte: keyof PartesDoArgumento, texto: string) => void
  /** Visionário: os rótulos e os exemplos da questão (`partPrompts`); sem eles, os do Arquiteto. */
  rotulos?: readonly PromptDaParte[]
}>) {
  const lista = PARTES_DO_ARGUMENTO.map(
    ([chave, nome, dica], k) =>
      [chave, rotulos?.[k]?.label ?? nome, rotulos?.[k]?.placeholder ?? dica] as const,
  )
  return (
    <div className="flex flex-col" style={{ gap: 8 }}>
      {lista.map(([chave, nome, dica]) => (
        <label key={chave} className="flex flex-col" style={{ gap: 4 }}>
          <span
            style={{
              fontSize: 13,
              fontWeight: 900,
              color: C.acaoEscura,
              textTransform: 'uppercase',
              letterSpacing: '.04em',
            }}
          >
            {nome}
          </span>
          <textarea
            rows={2}
            maxLength={limite}
            value={partes[chave]}
            disabled={disabled}
            placeholder={dica}
            data-parte={chave}
            onChange={(e) => onParte(chave, e.currentTarget.value.slice(0, limite))}
            style={{
              width: '100%',
              boxSizing: 'border-box',
              minHeight: 58,
              border: 0,
              borderRadius: 12,
              boxShadow: `inset 0 0 0 2px ${C.linha}`,
              padding: '8px 10px',
              fontFamily: FONTE_NUNITO,
              fontWeight: 700,
              fontSize: 16,
              lineHeight: 1.35,
              color: C.tinta,
              resize: 'none',
            }}
          />
        </label>
      ))}
    </div>
  )
}

/** "Revise com os critérios antes de guardar": os três critérios, a nota sugerida e a sua nota. */
export function RevisaoComCriterios({
  marcados,
  onCriterio,
  nota,
  onNota,
  disabled,
  criterios = CRITERIOS_DO_ITEM_C,
  vazias,
  ref,
}: Readonly<{
  marcados: readonly boolean[]
  onCriterio: (i: number) => void
  nota: NotaDoItem | null
  onNota: (n: NotaDoItem) => void
  disabled?: boolean
  /** Os três critérios (Visionário: os seus); sem eles, os do Arquiteto. */
  criterios?: readonly string[]
  /** Visionário: "Ainda em branco: …" (as partes vazias). */
  vazias?: string | null
  ref?: Ref<HTMLElement>
}>) {
  const k = marcados.filter(Boolean).length
  return (
    <section
      ref={ref}
      aria-label="Revise com os critérios"
      className="flex flex-col"
      style={{
        gap: 6,
        borderRadius: 14,
        padding: '10px 12px',
        background: AMARELO_FUNDO,
        boxShadow: `inset 0 0 0 2px ${C.avisoLinha}`,
      }}
    >
      <b style={{ fontSize: 15 }}>Revise com os critérios antes de guardar</b>
      {criterios.map((texto, i) => {
        const ligado = marcados[i] === true
        return (
          <button
            key={texto}
            type="button"
            role="checkbox"
            aria-checked={ligado}
            onClick={() => onCriterio(i)}
            className="flex cursor-pointer items-center text-left active:translate-y-[3px]"
            style={{
              minHeight: 44,
              border: 0,
              borderRadius: 10,
              padding: '0 10px',
              gap: 8,
              fontWeight: 800,
              fontSize: 14,
              background: '#fff',
              color: C.tinta,
              boxShadow: `0 0 0 2px ${C.linha}`,
            }}
          >
            <span
              aria-hidden="true"
              className="grid shrink-0 place-items-center"
              style={{
                width: 20,
                height: 20,
                borderRadius: 6,
                background: ligado ? C.verde : C.linha,
                color: '#fff',
                fontSize: 13,
              }}
            >
              {ligado ? '✓' : ''}
            </span>
            {texto}
          </button>
        )
      })}
      {vazias ? (
        <span data-vazias="" style={{ fontSize: 13, fontWeight: 800, color: '#8a4b00' }}>
          {vazias}
        </span>
      ) : null}
      <span data-nota-sugerida="" style={{ fontSize: 13, fontWeight: 800, color: C.acaoEscura }}>
        {textoDaNotaSugerida(k)}
      </span>
      <div
        role="group"
        aria-label="Quanto você acha que vale"
        className="flex flex-wrap items-center"
        style={{ gap: 6 }}
      >
        <span style={{ fontSize: 13, fontWeight: 900, color: C.cinza }}>
          Quanto você acha que vale:
        </span>
        {NOTAS_DO_ITEM.map((n) => (
          <Escolha
            key={n}
            rotulo={String(n)}
            aria={`Me dou ${n}`}
            ligado={nota === n}
            onClick={() => onNota(n)}
            disabled={disabled}
            fonte={14}
            cor="tinta"
          />
        ))}
      </div>
    </section>
  )
}

// ── 8 · A correção da questão em itens ────────────────────────────────────────────────────

export type ComparacaoDaCorrecao = Readonly<{
  respostas: readonly [string, string]
  melhor: 0 | 1
  porque: string
  escolhida: 0 | 1 | null
  onEscolher: (k: 0 | 1) => void
}>

/** Arquiteto e Visionário: a nota do item c é da própria pessoa, e dá para mudar vendo o modelo. */
export type RevisaoDoItemC = Readonly<{
  /** O item c ficou em branco: vale 0, sem nota para escolher. */
  emBranco: boolean
  onNota: (n: NotaDoItem) => void
}>

export function TelaCorrecaoDosItensDoArquiteto({
  retrato,
  rotulo,
  itens,
  outroCaminho,
  comparacao,
  eSe,
  nota,
  treino,
  midia,
  onTreinar,
  investigue,
  depoisDoESe,
  realizador = false,
  revisao = null,
}: Readonly<{
  retrato: boolean
  rotulo: string
  itens: readonly ItemCorrigido[]
  /** O segundo caminho do item c (ou, sem ele, o "em símbolos" da explicação). */
  outroCaminho: Readonly<{ label: string; text: string }> | null
  comparacao: ComparacaoDaCorrecao | null
  eSe: ESeDaCorrecao | null
  /** A nota que a criança se deu no item c. */
  nota: NotaDoItem | null
  treino: TreinoDaCorrecao | null
  midia?: MidiaDaExplicacao
  onTreinar: (href: string) => void
  /** Visionário: o Investigue (na 2ª fase, o modelo e os dados), depois dos itens. */
  investigue?: ReactNode
  /** Realizador: "Onde isso aparece", depois do "E se…?". */
  depoisDoESe?: ReactNode
  /**
   * Realizador: a pessoa confere o item c ("você confere"), "Quem acompanha deu: só se você
   * compartilhar" ao lado da sua nota e a rubrica é dela (sem "adulto").
   */
  realizador?: boolean
  /** Arquiteto e Visionário: a pessoa confere o item c e dá (ou muda) a nota aqui, com o modelo à vista. */
  revisao?: RevisaoDoItemC | null
}>) {
  const primeiro = itens[0]?.questao
  if (!primeiro) return null
  const contexto = primeiro.item?.contexto ?? primeiro.enunciado
  const fonte = retrato ? 14 : 15
  const c = itens.find((i) => i.questao.tipo === 'explicacao')
  const niveis = rubricaEmNiveis(c?.correcao.rubrica ?? [])
  const cores = [C.verdeEscuro, C.acaoEscura, C.laranja, C.cinza]
  const resolver = (
    <div
      className="flex min-w-0 flex-col"
      style={{ ...CARTA, flex: '1 1 420px', gap: 10, padding: retrato ? '12px 14px' : '18px 20px' }}
    >
      <span style={rotuloDaTela(retrato)}>{rotulo}</span>
      <Enunciado texto={contexto} tamanho={retrato ? 15 : 18} />
      <h2 style={titulo(retrato, 26, 22)}>Dois jeitos de resolver</h2>
      {itens.map((item) => {
        const letra = item.questao.item?.letra ?? ''
        const explicada = item.questao.tipo === 'explicacao'
        const tag = explicada
          ? 'você confere'
          : item.correcao.acertou
            ? 'certa'
            : item.correcao.escolha
              ? 'vale treinar'
              : 'em branco'
        return (
          <section
            key={item.questao.stepId}
            aria-label={`Item ${letra}, ${tag}`}
            className="flex flex-col"
            style={{
              gap: 6,
              padding: '10px 12px',
              borderRadius: 16,
              background: C.figuraFundo,
              boxShadow: `inset 0 0 0 2px ${C.linha}`,
            }}
          >
            <div className="flex items-baseline" style={{ gap: 8 }}>
              <b style={{ fontFamily: FONTE_BALOO, fontSize: retrato ? 17 : 18, lineHeight: 1.2 }}>
                {`${letra}) ${item.questao.item?.pergunta ?? ''}`}
              </b>
              <span className="flex-1" />
              <span
                style={{
                  fontSize: 13,
                  fontWeight: 900,
                  whiteSpace: 'nowrap',
                  color: explicada
                    ? C.acaoEscura
                    : item.correcao.acertou
                      ? C.verdeEscuro
                      : C.vermelhoEscuro,
                }}
              >
                {tag}
              </span>
            </div>
            {explicada ? (
              <>
                <SuaExplicacao
                  stepId={item.questao.stepId}
                  explicacao={item.explicacao}
                  midia={midia}
                  fonte={fonte}
                />
                <Linha rotulo="Um jeito de resolver:" cor={C.verdeEscuro} fonte={fonte}>
                  {item.correcao.respostaModelo ?? item.comoPensar}
                </Linha>
                {outroCaminho ? (
                  <div
                    style={{
                      borderRadius: 12,
                      padding: '8px 10px',
                      background: ROXO_FUNDO,
                      boxShadow: `inset 0 0 0 2px ${ROXO_LINHA}`,
                      fontSize: fonte,
                      fontWeight: 700,
                      lineHeight: 1.35,
                    }}
                  >
                    <b
                      style={{ color: ROXO, marginRight: 5 }}
                    >{`Outro caminho, ${outroCaminho.label}:`}</b>
                    {outroCaminho.text}
                  </div>
                ) : null}
              </>
            ) : (
              <>
                {item.correcao.certaTexto ? (
                  <Linha rotulo="A resposta:" cor={C.verdeEscuro} fonte={fonte}>
                    {item.correcao.certaTexto}
                  </Linha>
                ) : null}
                <Linha
                  rotulo="Sua resposta:"
                  cor={
                    !item.correcao.escolha
                      ? C.cinza
                      : item.correcao.acertou
                        ? C.verdeEscuro
                        : C.vermelhoEscuro
                  }
                  fonte={fonte}
                >
                  {item.suaResposta}
                </Linha>
                {item.comoPensar ? (
                  <Linha rotulo="Como pensar:" cor={C.acaoEscura} fonte={fonte}>
                    {item.comoPensar}
                  </Linha>
                ) : null}
              </>
            )}
          </section>
        )
      })}
      {investigue}
      {comparacao ? (
        <section
          aria-label="Compare duas respostas"
          className="flex flex-col"
          style={{
            gap: 6,
            borderRadius: 14,
            padding: '10px 12px',
            background: AMARELO_FUNDO,
            boxShadow: `inset 0 0 0 2px ${C.avisoLinha}`,
          }}
        >
          <b style={{ fontSize: retrato ? 15 : 16 }}>
            Compare duas respostas: qual cumpre mais critérios?
          </b>
          <div
            className="grid"
            style={{ gridTemplateColumns: retrato ? '1fr' : '1fr 1fr', gap: 8 }}
          >
            {comparacao.respostas.map((texto, k) => (
              <span
                key={texto}
                style={{
                  borderRadius: 10,
                  padding: '7px 9px',
                  background: '#fff',
                  boxShadow: `inset 0 0 0 2px ${C.linha}`,
                  fontSize: 14,
                  fontWeight: 700,
                  lineHeight: 1.35,
                }}
              >
                <b>{`Resposta ${k + 1}.`}</b> {`“${texto}”`}
              </span>
            ))}
          </div>
          <div
            role="group"
            aria-label="Qual resposta cumpre mais critérios"
            className="flex flex-wrap items-center"
            style={{ gap: 8 }}
          >
            {([0, 1] as const).map((k) => (
              <Escolha
                key={k}
                rotulo={`A resposta ${k + 1}`}
                ligado={comparacao.escolhida === k}
                onClick={() => comparacao.onEscolher(k)}
                fonte={14}
                cor="tinta"
              />
            ))}
          </div>
          {comparacao.escolhida !== null ? (
            <span
              aria-live="polite"
              data-comparacao=""
              style={{ fontSize: 14, fontWeight: 700, lineHeight: 1.4 }}
            >
              {comparacao.escolhida === comparacao.melhor
                ? `Isso. ${comparacao.porque}`
                : `Olhe de novo os critérios. ${comparacao.porque}`}
            </span>
          ) : null}
        </section>
      ) : null}
      {eSe ? <ESe eSe={eSe} fonte={fonte} /> : null}
      {depoisDoESe}
    </div>
  )
  const criterios = (
    <div
      className="flex min-w-0 flex-col"
      style={{ ...CARTA, flex: '1 1 300px', gap: 9, padding: retrato ? '12px 14px' : '18px 20px' }}
    >
      <FiguraDaQuestao questao={primeiro} retrato={retrato} comRabisco={false} largura={360} />
      <h2 style={titulo(retrato, 22, 20)}>Os critérios e as notas</h2>
      {niveis.map((nivel, k) => (
        <div key={nivel.texto} className="flex items-start" style={{ gap: 10 }}>
          <b
            style={{
              flex: 'none',
              width: 64,
              whiteSpace: 'nowrap',
              fontFamily: FONTE_BALOO,
              fontSize: 18,
              color: cores[k] ?? C.cinza,
            }}
          >
            {nivel.pontos}
          </b>
          <span style={{ fontSize: 14, fontWeight: 700, lineHeight: 1.35 }}>{nivel.texto}</span>
        </div>
      ))}
      {(() => {
        const caixa: CSSProperties = {
          ...(realizador ? { flex: 1 } : {}),
          borderRadius: 12,
          padding: '8px 10px',
          background: CINZA_FUNDO,
          boxShadow: `inset 0 0 0 2px ${C.linha}`,
        }
        const sua = (
          <div style={caixa}>
            <span style={{ display: 'block', fontSize: 12, fontWeight: 900, color: C.cinza }}>
              {nota === null || revisao?.emBranco ? 'SUA NOTA' : 'VOCÊ SE DEU'}
            </span>
            <b data-sua-nota="" style={{ fontFamily: FONTE_BALOO, fontSize: 24 }}>
              {nota === null ? 'Pendente' : String(nota)}
            </b>
          </div>
        )
        if (revisao)
          return (
            <>
              {sua}
              {revisao.emBranco ? null : (
                <div
                  role="group"
                  aria-label="A sua nota para o item c"
                  className="flex flex-wrap items-center"
                  style={{ gap: 6 }}
                >
                  <span style={{ fontSize: 13, fontWeight: 900, color: C.cinza }}>
                    Compare com “Um jeito de resolver” e dê a sua nota:
                  </span>
                  {NOTAS_DO_ITEM.map((n) => (
                    <Escolha
                      key={n}
                      rotulo={String(n)}
                      aria={`Me dou ${n}`}
                      ligado={nota === n}
                      onClick={() => revisao.onNota(n)}
                      fonte={14}
                      cor="tinta"
                    />
                  ))}
                </div>
              )}
            </>
          )
        if (!realizador) return sua
        return (
          <div className="flex" style={{ gap: 8 }}>
            {sua}
            <div style={caixa} data-quem-acompanha="">
              <span style={{ display: 'block', fontSize: 12, fontWeight: 900, color: C.cinza }}>
                QUEM ACOMPANHA DEU
              </span>
              <b style={{ fontFamily: FONTE_BALOO, fontSize: 18 }}>só se você compartilhar</b>
            </div>
          </div>
        )
      })()}
      <span style={cinza(retrato, 13, 13)}>
        {realizador
          ? 'A rubrica é sua: compare a sua resposta com a resposta-modelo. Se você compartilhar o resumo, quem acompanha pode dar a nota também.'
          : revisao?.emBranco
            ? 'Em branco, o item c vale 0. Leia “Um jeito de resolver” e tente dizer o porquê com as suas palavras.'
            : 'Você confere pela rubrica. A nota entra no seu resultado, e dá para mudar quando quiser.'}
      </span>
      {treino ? <BotaoDoTreino treino={treino} retrato={retrato} onTreinar={onTreinar} /> : null}
    </div>
  )
  return (
    <div className={retrato ? 'flex flex-col' : 'flex flex-wrap'} style={{ gap: retrato ? 8 : 14 }}>
      {resolver}
      {criterios}
    </div>
  )
}
