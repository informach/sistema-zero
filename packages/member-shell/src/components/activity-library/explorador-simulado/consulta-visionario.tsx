'use client'

import type { ReactNode } from 'react'
import { FONTE_BALOO } from '../games/explorador/m1-pecas'
import {
  AVISO_DA_CONSULTA,
  type CartaoDaConsulta,
  CONSULTA_DO_VISIONARIO,
} from './modelo-visionario'
import { BotaoC, C } from './pecas-construtor'

/**
 * A folha de consulta do Visionário (canvas do simulado do Visionário, 18/12/2026): os 12 cartões
 * de fórmulas e convenções, os mesmos nas quatro provas, com o cabeçalho e o "Fechar" fixos (só os
 * cartões rolam). Três lugares:
 * - `lado`: no computador, abre no lugar do plano da prova (290 px), e a questão, as alternativas e
 *   o rodapé continuam à vista;
 * - `sobre`: na questão em itens da 2ª fase, por cima do enunciado (480 px, em duas colunas);
 * - `tela`: no celular, cobre a tela embaixo da barra e lembra a questão no topo.
 * A consulta não tem voz: o Ouvir da barra continua lendo a questão.
 *
 * O Realizador usa a mesma folha com outro nome ("Calculadora e consulta"), os cartões dele e a
 * calculadora no topo (`calculadora`), fixa com o cabeçalho.
 */

export function IconeLivro() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z" />
      <path d="M4 21V5M8 7h7M8 11h7" />
    </svg>
  )
}

/** O botão da barra: "Consulta" no computador; só o livro no celular. */
export function BotaoDaConsulta({
  retrato,
  aberta,
  onClick,
  rotulo,
}: Readonly<{
  retrato: boolean
  aberta: boolean
  onClick: () => void
  /** Realizador: "Calculadora e consulta" (ou "Consulta", sem a calculadora). */
  rotulo?: string
}>) {
  return (
    <button
      type="button"
      aria-pressed={aberta}
      aria-label={retrato ? (rotulo ?? 'Folha de consulta') : undefined}
      onClick={onClick}
      className="inline-flex shrink-0 cursor-pointer items-center justify-center active:translate-y-[3px]"
      style={{
        minHeight: retrato ? 44 : 50,
        minWidth: retrato ? 44 : 50,
        border: 0,
        borderRadius: 16,
        padding: retrato ? '0 8px' : '0 14px',
        gap: 8,
        fontWeight: 900,
        fontSize: retrato ? 15 : 17,
        whiteSpace: 'nowrap',
        background: aberta ? C.sobre : '#fff',
        color: aberta ? C.acaoEscura : C.cinza,
        boxShadow: aberta
          ? `inset 0 0 0 2px ${C.acao}`
          : `0 0 0 2px ${C.linha}, 0 4px 0 2px ${C.degrau}`,
      }}
    >
      <IconeLivro />
      {retrato ? null : (rotulo ?? 'Consulta')}
    </button>
  )
}

export type LugarDaConsulta = 'lado' | 'sobre' | 'tela'

export function FolhaDeConsulta({
  lugar,
  lembrete,
  onFechar,
  titulo = 'Folha de consulta',
  aviso = AVISO_DA_CONSULTA,
  avisoSobre = 'A mesma da 1ª fase. Consultar não tira ponto.',
  cartoes = CONSULTA_DO_VISIONARIO,
  calculadora,
}: Readonly<{
  lugar: LugarDaConsulta
  /** No celular, a questão aberta ("Questão 4: …"), para não perder o fio. */
  lembrete?: string | null
  onFechar: () => void
  /** Realizador: o nome, os avisos, os cartões e a calculadora (fixa, com o cabeçalho). */
  titulo?: string
  aviso?: string
  avisoSobre?: string
  cartoes?: readonly CartaoDaConsulta[]
  calculadora?: ReactNode
}>) {
  const tela = lugar === 'tela'
  const sobre = lugar === 'sobre'
  const posicao =
    lugar === 'lado'
      ? { width: 290, flexShrink: 0, alignSelf: 'stretch', boxShadow: `2px 0 0 ${C.linha}` }
      : sobre
        ? {
            position: 'absolute' as const,
            left: 0,
            top: 0,
            bottom: 0,
            width: 'min(480px, 100%)',
            zIndex: 6,
            borderRadius: 24,
            overflow: 'hidden',
            boxShadow: `0 0 0 2px ${C.linha}, 0 12px 28px rgba(15,26,51,.14)`,
          }
        : {
            position: 'fixed' as const,
            left: 0,
            right: 0,
            top: 60,
            bottom: 0,
            zIndex: 20,
            boxShadow: `0 -2px 0 ${C.linha}`,
          }
  return (
    <aside
      aria-label={titulo}
      data-consulta={lugar}
      className="flex flex-col"
      style={{ background: '#fff', boxSizing: 'border-box', ...posicao }}
    >
      <div
        className="flex flex-col"
        style={{ flex: 'none', padding: '12px 14px 8px', gap: 6, boxShadow: `0 2px 0 ${C.linha}` }}
      >
        <div className="flex items-center" style={{ gap: 8 }}>
          <b style={{ fontFamily: FONTE_BALOO, fontSize: tela ? 22 : 20, flex: 1 }}>{titulo}</b>
          <BotaoC tipo="branco" onClick={onFechar} altura={44} fonte={15}>
            Fechar
          </BotaoC>
        </div>
        {tela && lembrete ? (
          <span
            data-lembrete-da-questao=""
            style={{
              fontSize: 13,
              fontWeight: 800,
              lineHeight: 1.3,
              color: C.tinta,
              background: C.sobre,
              borderRadius: 10,
              padding: '6px 8px',
            }}
          >
            {lembrete}
          </span>
        ) : null}
        <span style={{ fontSize: 12.5, fontWeight: 700, color: C.cinza, lineHeight: 1.35 }}>
          {sobre ? avisoSobre : aviso}
        </span>
        {calculadora}
      </div>
      <div
        className={sobre ? 'grid' : 'flex flex-col'}
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          padding: '10px 14px 14px',
          gap: 7,
          ...(sobre ? { gridTemplateColumns: '1fr 1fr', alignContent: 'start' } : {}),
        }}
      >
        {cartoes.map((c) => (
          <div
            key={c.id}
            style={{
              background: '#f4f7fb',
              borderRadius: 12,
              padding: '7px 9px',
              boxShadow: `inset 0 0 0 2px ${C.linha}`,
            }}
          >
            <b style={{ display: 'block', fontSize: 13.5, color: C.acaoEscura }}>{c.titulo}</b>
            <span style={{ fontSize: tela ? 14 : 13.5, fontWeight: 700, lineHeight: 1.35 }}>
              {c.texto}
            </span>
          </div>
        ))}
      </div>
    </aside>
  )
}
