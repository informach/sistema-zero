'use client'

import { examVoiceFormatOf } from '@sistemazero/core/activity-interactions'
import { type CSSProperties, type ReactNode, useEffect, useState } from 'react'
import { FONTE_BALOO } from '../games/explorador/m1-pecas'
import { useTocarFala } from './explicacao-inventor'
import type { MidiaDaExplicacao } from './midia-da-explicacao'
import {
  type Correcao,
  type Explicacao,
  explicacaoFeita,
  type LetraDoItem,
  NOTAS_DO_ITEM,
  type NotaDoItem,
  type Questao,
} from './modelo'
import { PONTOS_DO_ITEM, rubricaEmNiveis } from './modelo-inventor-telas'
import type { AcaoDaProva } from './outra-prova'
import { BotaoC, C, CARTA, FiguraDaQuestao, SOMBRA_BRANCA } from './pecas-construtor'
import { BotaoDoTempo, type EstadoDaUnidade, Selo, ZappyGrande } from './pecas-inventor'
import { AlternativasCorrigidas, ARespostaCerta, Enunciado } from './telas-construtor'

/**
 * As telas da casca do Inventor (canvas do simulado do Inventor, 18/12/2026): abertura, a questão
 * em itens (a 2ª fase), a pausa com o tempo e o ritmo, o plano da prova em tela cheia (com a
 * entrega), o resultado com "O que você conferiu e o que supôs" e as correções (com "Em
 * símbolos", a resposta-modelo e a rubrica para a pessoa comparar com a sua). A questão de escolha e de número é a do
 * Construtor; os botões de baixo ficam no player.
 */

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
export const rotuloDaTela = (retrato: boolean): CSSProperties => ({
  fontSize: retrato ? 12 : 13,
  fontWeight: 900,
  color: C.acaoEscura,
  textTransform: 'uppercase',
  letterSpacing: retrato ? '.05em' : '.06em',
})
const caixaDeAviso: CSSProperties = {
  background: C.avisoFundo,
  borderRadius: 18,
  padding: '12px 14px',
  boxShadow: `0 0 0 2px ${C.avisoLinha}`,
}
const ROXO = '#4a2a9c'

export type TempoDaTela = Readonly<{ aVista: boolean; texto: string; onAlternar: () => void }>

// ── 1 · Abertura ──────────────────────────────────────────────────────────────────────────

export function TelaInicioDoInventor({
  retrato,
  titulo: texto,
  subtitulo,
  cartoes,
  guardado,
  tempo,
  acao,
  outraProva,
  mensagem,
}: Readonly<{
  retrato: boolean
  titulo: string
  subtitulo: string
  cartoes: readonly (readonly [string, string])[]
  guardado: string
  /** O "Mostrar o tempo" (só dentro da tentativa). */
  tempo: TempoDaTela | null
  acao: AcaoDaProva | null
  /** A prova já entregue: refazer, ou a outra forma, ao lado de "Ver o resultado". */
  outraProva?: AcaoDaProva | null
  mensagem?: string | null
}>) {
  const lista = (
    <div
      className="grid"
      style={{
        gridTemplateColumns: retrato ? '1fr' : 'repeat(2, minmax(0, 1fr))',
        gap: retrato ? 10 : 14,
      }}
    >
      {cartoes.map(([a, b]) => (
        <div
          key={a}
          className="flex flex-col"
          style={{ ...CARTA, gap: retrato ? 2 : 4, padding: retrato ? '9px 12px' : '16px 18px' }}
        >
          <b style={{ fontSize: retrato ? 16 : 19 }}>{a}</b>
          <span style={cinza(retrato, 16, 14)}>{b}</span>
        </div>
      ))}
    </div>
  )
  const botaoDoTempo = tempo ? (
    <BotaoDoTempo
      aVista={tempo.aVista}
      texto={tempo.texto}
      onAlternar={tempo.onAlternar}
      altura={retrato ? 48 : 50}
      fonte={retrato ? 16 : 17}
    />
  ) : null
  return (
    <div className="flex flex-1" style={{ gap: 24 }}>
      <div className="flex flex-1 flex-col" style={{ gap: retrato ? 10 : 14 }}>
        <h1 style={titulo(retrato, 40, 28)}>{texto}</h1>
        {retrato ? null : (
          <span style={{ ...cinza(retrato, 18, 15), maxWidth: 640 }}>{subtitulo}</span>
        )}
        {lista}
        <div className="flex flex-wrap items-center" style={{ gap: 12 }}>
          {botaoDoTempo}
          {retrato ? null : <span style={cinza(false, 15, 14)}>{guardado}</span>}
        </div>
        <div className="flex-1" />
        {mensagem ? (
          <p role="alert" style={{ ...cinza(retrato, 16, 14), color: C.vermelhoEscuro, margin: 0 }}>
            {mensagem}
          </p>
        ) : null}
        {acao ? (
          <div className="flex flex-wrap items-center" style={{ gap: 14 }}>
            <BotaoC
              onClick={acao.onClick}
              disabled={acao.disabled}
              altura={64}
              fonte={22}
              largura={retrato ? '100%' : undefined}
            >
              {acao.rotulo}
            </BotaoC>
            {outraProva ? (
              <BotaoC
                tipo="branco"
                onClick={outraProva.onClick}
                disabled={outraProva.disabled}
                altura={64}
                fonte={22}
                largura={retrato ? '100%' : undefined}
              >
                {outraProva.rotulo}
              </BotaoC>
            ) : null}
          </div>
        ) : null}
      </div>
      {retrato ? null : (
        <div className="flex shrink-0 items-end justify-center" style={{ width: 200 }}>
          <ZappyGrande tamanho={190} />
        </div>
      )}
    </div>
  )
}

// ── 2 · A questão em itens (2ª fase) ──────────────────────────────────────────────────────

export type AbaDoItem = Readonly<{
  letra: LetraDoItem
  /** "falta", "✓ conferi", "verificar" ou "feito". */
  estado: string
  cor: string
  selecionada: boolean
  onClick: () => void
}>

/**
 * A questão em itens: o contexto com a figura (e os pontos de cada item) e as abas a, b e c com
 * o estado de cada uma; o conteúdo do item aberto vem do player. No celular, tudo em pé, com as
 * abas uma embaixo da outra. No Inventor, a `pergunta` do item vem à parte: fica logo embaixo da
 * história, com a figura ao lado (no celular, embaixo dela).
 */
export function TelaItensDoInventor({
  retrato,
  rotulo,
  questao,
  abas,
  pergunta,
  children,
}: Readonly<{
  retrato: boolean
  /** "Trecho 1 de 3 · Questão 1 de 6 · itens a, b e c" */
  rotulo: string
  /** O item aberto (o contexto e a figura são os mesmos nos três). */
  questao: Questao
  abas: readonly AbaDoItem[]
  /** Inventor: "a) Quantas…", logo embaixo da história; sem ela, a pergunta vem no `children`. */
  pergunta?: ReactNode
  children: ReactNode
}>) {
  const contexto = questao.item?.contexto ?? questao.enunciado
  const pontos = (
    <div className="flex flex-wrap" style={{ gap: 8, fontSize: 14, fontWeight: 900 }}>
      {(['a', 'b', 'c'] as const).map((l) => (
        <span
          key={l}
          style={{
            borderRadius: 999,
            padding: '5px 12px',
            background: C.trechoFundo,
            color: C.cinza,
          }}
        >
          {`${l} vale ${PONTOS_DO_ITEM[l]}`}
        </span>
      ))}
      <span
        style={{ borderRadius: 999, padding: '5px 12px', background: C.sobre, color: C.acaoEscura }}
      >
        até 20 pontos
      </span>
    </div>
  )
  const figura = (
    <FiguraDaQuestao
      key={`item-${questao.item?.primeiro ?? questao.stepId}`}
      questao={questao}
      retrato={retrato}
      comRabisco
      largura={retrato ? 520 : 440}
    />
  )
  const listaDeAbas = (
    <div
      role="tablist"
      aria-label="Itens"
      aria-orientation={retrato ? 'vertical' : 'horizontal'}
      className={retrato ? 'flex flex-col' : 'flex flex-wrap'}
      style={{ gap: 8 }}
    >
      {abas.map((aba) => (
        <button
          key={aba.letra}
          type="button"
          role="tab"
          aria-selected={aba.selecionada}
          aria-label={`Item ${aba.letra}: ${aba.estado}`}
          onClick={aba.onClick}
          className="inline-flex cursor-pointer items-center active:translate-y-[3px]"
          style={{
            minHeight: 48,
            border: 0,
            borderRadius: 14,
            padding: '0 16px',
            gap: 8,
            justifyContent: retrato ? 'space-between' : undefined,
            fontWeight: 900,
            fontSize: 17,
            whiteSpace: 'nowrap',
            background: aba.selecionada ? C.acao : '#fff',
            color: aba.selecionada ? '#fff' : C.tinta,
            boxShadow: aba.selecionada ? `0 4px 0 ${C.acaoEscura}` : SOMBRA_BRANCA,
          }}
        >
          {`Item ${aba.letra}`}
          <span
            aria-hidden="true"
            style={{ fontSize: 13, fontWeight: 900, color: aba.selecionada ? '#fff' : aba.cor }}
          >
            {aba.estado}
          </span>
        </button>
      ))}
    </div>
  )
  if (retrato)
    return (
      <div className="flex flex-col" style={{ gap: 8 }}>
        <span style={rotuloDaTela(true)}>{rotulo}</span>
        <Enunciado texto={contexto} tamanho={18} />
        {pergunta ? null : figura}
        {listaDeAbas}
        <div role="tabpanel" className="flex flex-col" style={{ gap: 10 }}>
          {pergunta}
          {pergunta ? figura : null}
          {children}
        </div>
      </div>
    )
  if (pergunta)
    return (
      <div
        className="grid"
        style={{
          ...CARTA,
          padding: '20px 22px',
          gap: 22,
          gridTemplateColumns: 'minmax(0, 1.2fr) minmax(0, 1fr)',
        }}
      >
        <div className="flex min-w-0 flex-col" style={{ gap: 12 }}>
          <span style={rotuloDaTela(false)}>{rotulo}</span>
          <Enunciado texto={contexto} tamanho={contexto.length > 140 ? 20 : 22} />
          {listaDeAbas}
          <div role="tabpanel" className="flex flex-col" style={{ gap: 12 }}>
            {pergunta}
            {children}
          </div>
        </div>
        <div className="flex min-w-0 flex-col" style={{ gap: 12 }}>
          {figura}
          {pontos}
        </div>
      </div>
    )
  return (
    <div className="flex flex-wrap" style={{ gap: 16 }}>
      <div
        className="flex flex-col"
        style={{ ...CARTA, flex: '1 1 380px', maxWidth: 480, padding: '20px 22px', gap: 12 }}
      >
        <span style={rotuloDaTela(false)}>{rotulo}</span>
        <Enunciado texto={contexto} tamanho={contexto.length > 140 ? 20 : 22} />
        {figura}
        <div className="flex-1" />
        {pontos}
      </div>
      <div
        className="flex min-w-0 flex-col"
        style={{ ...CARTA, flex: '1 1 420px', padding: '18px 22px', gap: 14 }}
      >
        {listaDeAbas}
        <div role="tabpanel" className="flex flex-col" style={{ gap: 12 }}>
          {children}
        </div>
      </div>
    </div>
  )
}

// ── 3 · A pausa ───────────────────────────────────────────────────────────────────────────

export function TelaPausaDoInventor({
  retrato,
  titulo: texto,
  feitas,
  verificar,
  ritmo,
  respire,
  tempo,
  onContinuar,
  onPlano,
}: Readonly<{
  retrato: boolean
  titulo: string
  feitas: string
  verificar: string
  ritmo: string
  respire: string
  tempo: TempoDaTela
  onContinuar: () => void
  onPlano: () => void
}>) {
  const textos = (
    <>
      <h1 style={titulo(retrato, 40, 28)}>{texto}</h1>
      <span style={{ fontWeight: 800, fontSize: retrato ? 17 : 21, color: C.acaoEscura }}>
        {feitas}
      </span>
      <span style={{ fontSize: retrato ? 15 : 17, fontWeight: 800, color: C.tinta }}>
        {verificar}
      </span>
      <span data-ritmo-da-pausa="" style={cinza(retrato, 17, 15)}>
        {ritmo}
      </span>
      <span style={cinza(retrato, 17, 15)}>{respire}</span>
    </>
  )
  const botaoDoTempo = (
    <BotaoDoTempo
      aVista={tempo.aVista}
      texto={tempo.texto}
      onAlternar={tempo.onAlternar}
      altura={retrato ? 52 : 60}
      fonte={retrato ? 16 : 17}
    />
  )
  if (retrato)
    return (
      <div className="flex flex-1 flex-col items-center text-center" style={{ gap: 12 }}>
        <ZappyGrande tamanho={110} />
        {textos}
        <div className="flex-1" />
        <div className="flex w-full flex-col" style={{ gap: 10 }}>
          <BotaoC onClick={onContinuar} altura={60} fonte={21} largura="100%">
            Continuar
          </BotaoC>
          <div className="flex" style={{ gap: 8 }}>
            <BotaoC tipo="branco" onClick={onPlano} altura={52} fonte={17}>
              Ver o plano
            </BotaoC>
            <div className="flex flex-1 justify-end">{botaoDoTempo}</div>
          </div>
        </div>
      </div>
    )
  return (
    <div className="grid flex-1 place-items-center">
      <div
        className="flex items-center"
        style={{ ...CARTA, width: '100%', maxWidth: 800, padding: 30, gap: 28 }}
      >
        <ZappyGrande tamanho={170} />
        <div className="flex flex-col" style={{ gap: 12 }}>
          {textos}
          <div className="flex flex-wrap items-center" style={{ gap: 12, marginTop: 6 }}>
            <BotaoC onClick={onContinuar} altura={60} fonte={21}>
              Continuar
            </BotaoC>
            <BotaoC tipo="branco" onClick={onPlano} altura={60} fonte={19}>
              Ver o plano da prova
            </BotaoC>
            {botaoDoTempo}
          </div>
        </div>
      </div>
    </div>
  )
}

// ── 4 · O plano da prova em tela cheia (e a entrega) ──────────────────────────────────────

const CURTO: Record<EstadoDaUnidade['estado'], string> = {
  respondida: 'ok',
  'em parte': 'em parte',
  pulada: 'pulou',
  'sem resposta': 'falta',
  certa: 'ok',
  errada: 'ok',
  adulto: 'ok',
}

export function TelaPlanoDoInventor({
  retrato,
  estados,
  explicacao,
  confirmar,
  aviso,
  entrega,
  onAbrir,
  onEntregar,
  onEntregarAssim,
  onVoltar,
  onSegundaVolta,
}: Readonly<{
  retrato: boolean
  estados: readonly EstadoDaUnidade[]
  explicacao: string
  confirmar: boolean
  aviso: string
  entrega: Readonly<{ enviando: boolean; erro: string | null }>
  onAbrir: (unidade: number) => void
  onEntregar: () => void
  onEntregarAssim: () => void
  onVoltar: () => void
  /** Arquiteto: "Começar a segunda volta" ao lado de entregar (só com pendentes). */
  onSegundaVolta?: () => void
}>) {
  return (
    <div className="flex flex-1 flex-col" style={{ gap: retrato ? 10 : 14 }}>
      <h1 style={titulo(retrato, 34, 26)}>O plano da prova</h1>
      <span style={cinza(retrato, 17, 15)}>{explicacao}</span>
      <div
        className="grid"
        style={{ gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: retrato ? 8 : 12 }}
      >
        {estados.map((e, u) => (
          <button
            key={e.numero}
            type="button"
            aria-label={e.aria}
            onClick={() => onAbrir(u)}
            disabled={entrega.enviando}
            className="relative flex cursor-pointer flex-col items-center justify-center active:translate-y-[3px]"
            style={{
              minHeight: retrato ? 54 : 66,
              border: 0,
              borderRadius: 16,
              padding: 4,
              gap: 2,
              background: e.estado === 'respondida' || e.estado === 'em parte' ? C.sobre : '#fff',
              boxShadow: e.verificar
                ? `0 0 0 3px ${C.sol}, 0 5px 0 3px ${C.solEscuro}`
                : SOMBRA_BRANCA,
            }}
          >
            <span
              style={{
                fontFamily: FONTE_BALOO,
                fontWeight: 800,
                fontSize: retrato ? 21 : 28,
                lineHeight: 1,
                color: C.tinta,
              }}
            >
              {e.numero}
            </span>
            <span
              aria-hidden="true"
              style={{
                fontSize: retrato ? 11 : 14,
                fontWeight: 900,
                color:
                  e.estado === 'respondida' || e.estado === 'em parte'
                    ? C.acaoEscura
                    : e.estado === 'pulada'
                      ? C.laranja
                      : C.cinza,
              }}
            >
              {retrato ? CURTO[e.estado] : e.estado}
            </span>
            <Selo conferi={e.conferi} verificar={e.verificar} lugar={{ right: 6, top: 6 }} />
          </button>
        ))}
      </div>
      <div className="flex-1" />
      {entrega.erro ? (
        <div role="alert" className="flex flex-col" style={{ ...caixaDeAviso, gap: 10 }}>
          <b style={{ fontSize: retrato ? 15 : 18 }}>{entrega.erro}</b>
          <div className="flex">
            <BotaoC onClick={onEntregarAssim} altura={52} fonte={16}>
              Tentar de novo
            </BotaoC>
          </div>
        </div>
      ) : confirmar ? (
        <div className="flex flex-col" style={{ ...caixaDeAviso, gap: 10 }}>
          <b role="status" style={{ fontSize: retrato ? 15 : 18 }}>
            {aviso}
          </b>
          <div className="flex flex-wrap" style={{ gap: 10 }}>
            <BotaoC tipo="branco" onClick={onVoltar} altura={52} fonte={16}>
              Voltar às questões
            </BotaoC>
            <BotaoC onClick={onEntregarAssim} altura={52} fonte={16}>
              Entregar assim
            </BotaoC>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap" style={{ gap: 10 }}>
          {onSegundaVolta ? (
            <BotaoC
              onClick={onSegundaVolta}
              disabled={entrega.enviando}
              altura={60}
              fonte={retrato ? 18 : 20}
              largura={retrato ? '100%' : undefined}
            >
              Começar a segunda volta
            </BotaoC>
          ) : null}
          <BotaoC
            tipo="verde"
            onClick={onEntregar}
            disabled={entrega.enviando}
            altura={60}
            fonte={20}
            largura={retrato ? '100%' : undefined}
          >
            {entrega.enviando ? 'Entregando…' : 'Entregar o simulado'}
          </BotaoC>
        </div>
      )}
    </div>
  )
}

// ── 5 · O resultado ───────────────────────────────────────────────────────────────────────

export type QuadradoDoResultado = Readonly<{
  rotulo: string
  estado: 'certa' | 'errada' | 'adulto'
  aria: string
  onClick: () => void
}>

export function TelaResultadoDoInventor({
  retrato,
  acertos,
  itensC,
  tempoFinal,
  quadrados,
  conferiu,
  treinos,
  onVer,
  outraProva,
}: Readonly<{
  retrato: boolean
  /** "Acertou 14 de 20" */
  acertos: string
  /** "Itens c: 46 de 60 pontos, pela sua revisão." (só com itens explicados) */
  itensC: string | null
  /** "em 96 min, de 150" (só se o relógio esteve à vista) */
  tempoFinal: string | null
  quadrados: readonly QuadradoDoResultado[]
  conferiu: readonly [string, string]
  treinos: readonly string[]
  onVer: () => void
  outraProva?: AcaoDaProva | null
}>) {
  const lado = retrato ? 46 : 56
  const colunas = quadrados.length > 10 && !retrato ? 10 : 5
  return (
    <div className="flex flex-1 flex-col" style={{ gap: retrato ? 9 : 14 }}>
      <h1 style={titulo(retrato, 36, 26)}>Você entregou o simulado</h1>
      <div className="flex flex-wrap items-baseline" style={{ gap: 14 }}>
        <span style={{ fontWeight: 900, fontSize: retrato ? 22 : 28, color: C.acaoEscura }}>
          {acertos}
        </span>
        {tempoFinal ? (
          <span
            data-tempo-final=""
            style={{ fontWeight: 800, fontSize: retrato ? 14 : 17, color: C.cinza }}
          >
            {tempoFinal}
          </span>
        ) : null}
      </div>
      <span style={cinza(retrato, 16, 14)}>
        {itensC
          ? `Verde é a que você acertou. ${itensC} Toque numa questão para ver a correção.`
          : 'Verde é a que você acertou. Toque numa questão para ver a correção.'}
      </span>
      <div
        role="group"
        aria-label={`As ${quadrados.length} questões`}
        className="grid"
        style={{
          gridTemplateColumns: `repeat(${Math.min(colunas, quadrados.length)}, ${lado}px)`,
          gap: retrato ? 8 : 10,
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
              borderRadius: 14,
              padding: 0,
              fontWeight: 900,
              fontSize: retrato ? 18 : 21,
              background: s.estado === 'certa' ? C.verde : s.estado === 'adulto' ? C.sobre : '#fff',
              color: s.estado === 'certa' ? '#fff' : s.estado === 'adulto' ? C.acaoEscura : C.tinta,
              boxShadow: s.estado === 'certa' ? `0 5px 0 ${C.verdeEscuro}` : SOMBRA_BRANCA,
            }}
          >
            {s.rotulo}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap" style={{ gap: retrato ? 8 : 14 }}>
        <div
          className="flex flex-col"
          style={{
            ...CARTA,
            flex: `1 1 ${retrato ? 300 : 340}px`,
            gap: 5,
            padding: retrato ? '10px 12px' : '14px 18px',
          }}
        >
          <b style={{ fontSize: retrato ? 16 : 19, color: C.verdeEscuro }}>
            O que você conferiu e o que supôs
          </b>
          {conferiu.map((linha) => (
            <span
              key={linha}
              style={{ fontSize: retrato ? 14 : 16, fontWeight: 800, lineHeight: 1.35 }}
            >
              {linha}
            </span>
          ))}
        </div>
        <div
          className="flex flex-col"
          style={{
            ...CARTA,
            flex: `1 1 ${retrato ? 300 : 340}px`,
            gap: 5,
            padding: retrato ? '10px 12px' : '14px 18px',
          }}
        >
          <b style={{ fontSize: retrato ? 16 : 19, color: C.laranja }}>Vale treinar</b>
          {treinos.map((linha) => (
            <span
              key={linha}
              style={{ fontSize: retrato ? 14 : 16, fontWeight: 800, lineHeight: 1.3 }}
            >
              {linha}
            </span>
          ))}
        </div>
      </div>
      <div className="flex-1" />
      <div className="flex flex-wrap items-center" style={{ gap: 14 }}>
        <BotaoC onClick={onVer} altura={58} fonte={20} largura={retrato ? '100%' : undefined}>
          Ver a correção
        </BotaoC>
        {outraProva ? (
          <BotaoC
            tipo="branco"
            onClick={outraProva.onClick}
            disabled={outraProva.disabled}
            altura={58}
            fonte={20}
            largura={retrato ? '100%' : undefined}
          >
            {outraProva.rotulo}
          </BotaoC>
        ) : null}
      </div>
    </div>
  )
}

// ── 6 · A correção (escolha e número) ─────────────────────────────────────────────────────

export type TreinoDaCorrecao = Readonly<{ rotulo: string; href: string }>

export function BotaoDoTreino({
  treino,
  retrato,
  onTreinar,
}: Readonly<{ treino: TreinoDaCorrecao; retrato: boolean; onTreinar: (href: string) => void }>) {
  return (
    <button
      type="button"
      onClick={() => onTreinar(treino.href)}
      className="cursor-pointer text-left active:translate-y-[3px]"
      style={{
        alignSelf: 'flex-start',
        minHeight: 46,
        border: 0,
        borderRadius: 14,
        padding: '0 14px',
        fontWeight: 900,
        fontSize: retrato ? 14 : 16,
        background: C.sobre,
        color: C.acaoEscura,
      }}
    >
      {treino.rotulo}
    </button>
  )
}

export function Linha({
  rotulo,
  cor,
  fonte,
  children,
  apagada,
}: Readonly<{
  rotulo: string
  cor: string
  fonte: number
  children: ReactNode
  apagada?: boolean
}>) {
  return (
    <span
      style={{
        fontSize: fonte,
        fontWeight: 700,
        lineHeight: 1.35,
        color: apagada ? C.cinza : undefined,
        whiteSpace: 'pre-line',
      }}
    >
      <b style={{ color: cor, marginRight: 5 }}>{rotulo}</b>
      {children}
    </span>
  )
}

export function TelaCorrecaoDoInventor({
  retrato,
  questao,
  rotulo,
  correcao,
  suaResposta,
  comoPensar,
  simbolos,
  treino,
  onTreinar,
}: Readonly<{
  retrato: boolean
  questao: Questao
  /** "Correção · Questão 3 de 20" */
  rotulo: string
  correcao: Correcao
  suaResposta: string
  comoPensar: string
  simbolos: string | null
  treino: TreinoDaCorrecao | null
  onTreinar: (href: string) => void
}>) {
  const branco = !correcao.escolha
  const corDaSua = branco ? C.cinza : correcao.acertou ? C.verdeEscuro : C.vermelhoEscuro
  const fonte = retrato ? 14 : 16
  const caixa = (
    <div
      className="flex flex-col"
      style={{ ...CARTA, gap: 6, padding: retrato ? '10px 12px' : '12px 16px' }}
    >
      <Linha rotulo="Sua resposta:" cor={corDaSua} fonte={fonte}>
        {suaResposta}
      </Linha>
      {comoPensar ? (
        <Linha rotulo="Como pensar:" cor={C.acaoEscura} fonte={fonte}>
          {comoPensar}
        </Linha>
      ) : null}
      {simbolos ? (
        <Linha rotulo="Em símbolos:" cor={ROXO} fonte={fonte} apagada>
          {simbolos}
        </Linha>
      ) : null}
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
      <Enunciado texto={questao.enunciado} tamanho={retrato ? 15 : 20} />
    </>
  )
  const figura = (
    <FiguraDaQuestao
      questao={questao}
      retrato={retrato}
      comRabisco={false}
      largura={retrato ? 360 : 430}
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
        padding: '18px 20px',
        gap: 20,
        gridTemplateColumns: 'minmax(0, 430px) minmax(260px, 1fr)',
      }}
    >
      <div className="flex min-w-0 flex-col" style={{ gap: 10 }}>
        {topo}
        {figura}
      </div>
      <div className="flex min-w-0 flex-col" style={{ gap: 7 }}>
        {resposta}
        {caixa}
      </div>
    </div>
  )
}

// ── 7 · A correção da questão em itens ────────────────────────────────────────────────────

export type ItemCorrigido = Readonly<{
  questao: Questao
  correcao: Correcao
  /** a e b: "10, a certa!"; c: nada (a explicação aparece inteira). */
  suaResposta: string
  comoPensar: string
  simbolos: string | null
  /** c: o que a criança explicou (texto, desenho, fala). */
  explicacao: Explicacao | null
}>

/** O que a criança explicou no item c: o texto, o desenho guardado e a fala (pelos links). */
export function SuaExplicacao({
  stepId,
  explicacao,
  midia,
  fonte,
}: Readonly<{
  stepId: string
  explicacao: Explicacao | null
  midia?: MidiaDaExplicacao
  fonte: number
}>) {
  const [desenho, setDesenho] = useState<string | null>(null)
  const tocar = useTocarFala()
  const temDesenho = !!explicacao?.desenho
  useEffect(() => {
    if (!temDesenho || !midia) return
    let vivo = true
    midia
      .linkDoDesenho(stepId)
      .then((url) => {
        if (vivo) setDesenho(url)
      })
      .catch(() => undefined)
    return () => {
      vivo = false
    }
  }, [temDesenho, midia, stepId])
  const fala = explicacao?.fala
  const formato = fala ? examVoiceFormatOf(fala.key) : null
  const vazia = !explicacao?.texto.trim() && !explicacao?.desenho && !fala
  return (
    <div className="flex flex-col" style={{ gap: 6 }}>
      <Linha rotulo="Sua explicação:" cor={vazia ? C.cinza : C.tinta} fonte={fonte}>
        {vazia ? 'ficou em branco. Tudo bem.' : explicacao?.texto.trim() || ''}
      </Linha>
      {desenho ? (
        <img
          src={desenho}
          alt="O desenho da sua explicação"
          style={{
            width: '100%',
            maxWidth: 320,
            borderRadius: 12,
            boxShadow: `0 0 0 2px ${C.linha}`,
          }}
        />
      ) : null}
      {fala && formato && midia ? (
        <button
          type="button"
          onClick={() =>
            void midia
              .linkDaFala(stepId, formato)
              .then(tocar)
              .catch(() => undefined)
          }
          className="cursor-pointer active:translate-y-[3px]"
          style={{
            alignSelf: 'flex-start',
            minHeight: 44,
            border: 0,
            borderRadius: 14,
            padding: '0 14px',
            fontWeight: 900,
            fontSize: fonte,
            background: '#fff',
            color: C.acao,
            boxShadow: SOMBRA_BRANCA,
          }}
        >
          Ouvir a sua explicação
        </button>
      ) : null}
    </div>
  )
}

/** O que a tela (e o Ouvir) diz em cima da rubrica: comparar, ou o item c em branco. */
export const compararComASua = (emBranco: boolean) =>
  emBranco
    ? 'Em branco, o item c vale 0. Leia “Um jeito de resolver” e tente dizer o porquê com as suas palavras.'
    : 'Leia “Um jeito de resolver”. Qual linha combina com a sua explicação? Toque nela para se dar a nota.'

/**
 * A questão em itens corrigida: "Um jeito de resolver" e, ao lado, "Compare com a sua", em que a
 * pessoa toca na linha da rubrica que combina com o que ela explicou (10, 6, 2 ou 0).
 */
export function TelaCorrecaoDosItens({
  retrato,
  rotulo,
  itens,
  nota,
  onNota,
  treino,
  midia,
  onTreinar,
}: Readonly<{
  retrato: boolean
  /** "Correção · Questão 2 de 6" */
  rotulo: string
  itens: readonly ItemCorrigido[]
  /** A nota que a pessoa se deu no item c; null: falta dar. */
  nota: NotaDoItem | null
  onNota: (n: NotaDoItem) => void
  treino: TreinoDaCorrecao | null
  midia?: MidiaDaExplicacao
  onTreinar: (href: string) => void
}>) {
  const primeiro = itens[0]?.questao
  if (!primeiro) return null
  const contexto = primeiro.item?.contexto ?? primeiro.enunciado
  const fonte = retrato ? 14 : 16
  const c = itens.find((i) => i.questao.tipo === 'explicacao')
  const niveis = rubricaEmNiveis(c?.correcao.rubrica ?? [])
  const emBranco = !explicacaoFeita(c?.explicacao)
  const cores = [C.verdeEscuro, C.acaoEscura, C.laranja, C.cinza]
  const resolver = (
    <div
      className="flex min-w-0 flex-col"
      style={{ ...CARTA, flex: '1 1 380px', gap: 12, padding: retrato ? '12px 14px' : '18px 22px' }}
    >
      <span style={rotuloDaTela(retrato)}>{rotulo}</span>
      <Enunciado texto={contexto} tamanho={retrato ? 15 : 19} />
      <h2 style={titulo(retrato, 26, 22)}>Um jeito de resolver</h2>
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
              <b style={{ fontFamily: FONTE_BALOO, fontSize: retrato ? 17 : 19, lineHeight: 1.2 }}>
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
            {item.simbolos ? (
              <Linha rotulo="Em símbolos:" cor={ROXO} fonte={fonte} apagada>
                {item.simbolos}
              </Linha>
            ) : null}
          </section>
        )
      })}
    </div>
  )
  const comparar = (
    <div
      className="flex min-w-0 flex-col"
      style={{ ...CARTA, flex: '1 1 300px', gap: 10, padding: retrato ? '12px 14px' : '18px 20px' }}
    >
      <FiguraDaQuestao
        questao={primeiro}
        retrato={retrato}
        comRabisco={false}
        largura={retrato ? 360 : 360}
      />
      <h2 style={titulo(retrato, 24, 20)}>Compare com a sua</h2>
      <span style={cinza(retrato, 15, 14)}>{compararComASua(emBranco)}</span>
      <div
        role="group"
        aria-label="A sua nota para o item c"
        className="flex flex-col"
        style={{ gap: 10 }}
      >
        {niveis.map((nivel, k) => {
          const valor = NOTAS_DO_ITEM[k]
          const linha = (
            <>
              <b
                style={{
                  flex: 'none',
                  width: 54,
                  fontFamily: FONTE_BALOO,
                  fontSize: 20,
                  color: cores[k] ?? C.cinza,
                }}
              >
                {nivel.pontos}
              </b>
              <span style={{ fontSize: 15, fontWeight: 700, lineHeight: 1.35 }}>{nivel.texto}</span>
            </>
          )
          if (emBranco || valor === undefined)
            return (
              <div key={nivel.texto} className="flex items-start" style={{ gap: 10 }}>
                {linha}
              </div>
            )
          const ligada = nota === valor
          return (
            <button
              key={nivel.texto}
              type="button"
              aria-label={`Me dou ${valor}: ${nivel.texto}`}
              aria-pressed={ligada}
              onClick={() => onNota(valor)}
              className="flex cursor-pointer items-start text-left active:translate-y-[3px]"
              style={{
                minHeight: 48,
                border: 0,
                borderRadius: 14,
                padding: '10px 12px',
                gap: 10,
                background: ligada ? C.sobre : '#fff',
                color: C.tinta,
                boxShadow: ligada
                  ? `0 0 0 3px ${C.acao}, 0 5px 0 3px ${C.acaoEscura}`
                  : SOMBRA_BRANCA,
              }}
            >
              {linha}
            </button>
          )
        })}
      </div>
      <span data-sua-nota="" style={{ fontSize: retrato ? 15 : 16, fontWeight: 900 }}>
        {emBranco
          ? 'Item c: 0 de 10.'
          : nota === null
            ? 'Falta a sua nota.'
            : `Você se deu ${nota} de 10. Dá para mudar quando quiser.`}
      </span>
      <span style={cinza(retrato, 14, 13)}>
        Escrever, desenhar ou falar vale igual, e qualquer caminho certo serve. Dizer a regra em
        palavras vale tanto quanto usar letras.
      </span>
      {treino ? <BotaoDoTreino treino={treino} retrato={retrato} onTreinar={onTreinar} /> : null}
    </div>
  )
  return (
    <div className={retrato ? 'flex flex-col' : 'flex flex-wrap'} style={{ gap: retrato ? 8 : 16 }}>
      {resolver}
      {comparar}
    </div>
  )
}
