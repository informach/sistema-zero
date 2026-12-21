'use client'

import {
  EXAM_DRAWING_HEIGHT,
  EXAM_DRAWING_WIDTH,
  EXAM_VOICE_MAX_SECONDS,
} from '@sistemazero/core/activity-interactions'
import { type PointerEvent as ReactPointerEvent, useEffect, useRef, useState } from 'react'
import { useVoiceRecorder, type VoiceProblem } from '../../../lib/voice/use-voice-recorder'
import { FONTE_BALOO, FONTE_NUNITO } from '../games/explorador/m1-pecas'
import { ESPESSURA_DO_QUADRO, TINTA_DO_QUADRO, type TracoDoQuadro } from './midia-da-explicacao'
import type { Explicacao } from './modelo'
import { C, SOMBRA_BRANCA } from './pecas-construtor'

/**
 * O item c da 2ª fase do Inventor (canvas `discursiva.py`, 18/12/2026): explicar escrevendo
 * (até o limite do passo), desenhando (um quadro de 640 × 400 com mouse ou dedo; ao sair do
 * desenho ou do item, o player faz o PNG e envia) ou falando (gravar, parar, ouvir, gravar de
 * novo; só com a permissão dos pais). O texto, o desenho e a fala valem igual.
 */

export type ModoDaExplicacao = 'escrever' | 'desenhar' | 'falar'
/** O quadro do item no aparelho: os traços e a versão (o que já foi enviado não volta). */
export type QuadroDoItem = Readonly<{ tracos: readonly TracoDoQuadro[]; versao: number }>
export type EnvioDoItem = 'enviando' | 'erro' | null

const caminho = (pts: TracoDoQuadro) =>
  pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]} ${p[1]}`).join(' ') +
  (pts.length === 1 ? ' l0.1 0' : '')

const botaoBranco = {
  minHeight: 44,
  border: 0,
  borderRadius: 14,
  padding: '0 14px',
  fontWeight: 900,
  fontSize: 15,
  whiteSpace: 'nowrap',
  background: '#fff',
  color: C.cinza,
  boxShadow: `0 0 0 2px ${C.linha}, 0 4px 0 2px ${C.degrau}`,
} as const

/** O quadro de desenhar (640 × 400), com o desenho já guardado por baixo quando não há traço. */
export function QuadroDeDesenho({
  quadro,
  imagem,
  envio,
  disabled,
  onTracos,
  onApagar,
  onTentarDeNovo,
}: Readonly<{
  quadro: QuadroDoItem
  /** O link do desenho guardado (reaberto em outro dia), mostrado enquanto não há traço. */
  imagem: string | null
  envio: EnvioDoItem
  disabled?: boolean
  onTracos: (tracos: readonly TracoDoQuadro[]) => void
  onApagar: () => void
  onTentarDeNovo: () => void
}>) {
  const [atual, setAtual] = useState<TracoDoQuadro | null>(null)
  const atualRef = useRef<TracoDoQuadro | null>(null)
  const mudarAtual = (valor: TracoDoQuadro | null) => {
    atualRef.current = valor
    setAtual(valor)
  }
  const guardado = !!imagem && !quadro.tracos.length
  const ponto = (e: ReactPointerEvent<SVGSVGElement>): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect()
    const x =
      r.width > 0 ? ((e.clientX - r.left) / r.width) * EXAM_DRAWING_WIDTH : e.clientX - r.left
    const y =
      r.height > 0 ? ((e.clientY - r.top) / r.height) * EXAM_DRAWING_HEIGHT : e.clientY - r.top
    return [Math.round(x), Math.round(y)]
  }
  const soltar = () => {
    const feito = atualRef.current
    if (!feito) return
    mudarAtual(null)
    onTracos([...quadro.tracos, feito])
  }
  const visiveis = atual ? [...quadro.tracos, atual] : quadro.tracos
  return (
    <div className="flex flex-col" style={{ gap: 8 }}>
      <div
        className="relative w-full"
        style={{
          aspectRatio: `${EXAM_DRAWING_WIDTH} / ${EXAM_DRAWING_HEIGHT}`,
          maxHeight: 400,
          borderRadius: 16,
          background: '#fff',
          boxShadow: `inset 0 0 0 3px ${TINTA_DO_QUADRO}`,
          overflow: 'hidden',
        }}
      >
        {guardado ? (
          <img
            src={imagem ?? undefined}
            alt="O desenho que você guardou"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
          />
        ) : null}
        <svg
          viewBox={`0 0 ${EXAM_DRAWING_WIDTH} ${EXAM_DRAWING_HEIGHT}`}
          role="img"
          aria-label="Área para desenhar a explicação"
          data-quadro=""
          onPointerDown={(e) => {
            if (disabled || guardado) return
            try {
              e.currentTarget.setPointerCapture?.(e.pointerId)
            } catch {
              // Sem captura: o traço termina ao sair do quadro.
            }
            mudarAtual([ponto(e)])
          }}
          onPointerMove={(e) => {
            const a = atualRef.current
            if (!a) return
            const p = ponto(e)
            const u = a[a.length - 1] as readonly [number, number]
            if (Math.abs(p[0] - u[0]) + Math.abs(p[1] - u[1]) < 4) return
            mudarAtual([...a, p])
          }}
          onPointerUp={soltar}
          onPointerCancel={soltar}
          onPointerLeave={soltar}
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            cursor: guardado ? 'default' : 'crosshair',
            touchAction: 'none',
          }}
        >
          {visiveis.map((pts, i) => (
            <path
              // biome-ignore lint/suspicious/noArrayIndexKey: os traços só crescem
              key={i}
              d={caminho(pts)}
              fill="none"
              stroke={TINTA_DO_QUADRO}
              strokeWidth={ESPESSURA_DO_QUADRO}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </svg>
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 12,
            bottom: 8,
            fontSize: 13,
            fontWeight: 800,
            color: C.cinza,
            pointerEvents: 'none',
          }}
        >
          {guardado
            ? 'Este é o desenho guardado. Para mudar, apague e desenhe de novo.'
            : quadro.tracos.length
              ? 'Seu desenho fica junto da resposta.'
              : 'Desenhe com o mouse ou o dedo: filas, setas, a tabela…'}
        </span>
      </div>
      <div className="flex flex-wrap items-center" style={{ gap: 10 }}>
        {quadro.tracos.length || guardado ? (
          <button
            type="button"
            onClick={onApagar}
            disabled={disabled}
            className="cursor-pointer active:translate-y-[3px] disabled:opacity-60"
            style={botaoBranco}
          >
            {guardado ? 'Apagar e desenhar de novo' : 'Apagar o desenho'}
          </button>
        ) : null}
        {envio === 'enviando' ? (
          <span role="status" style={{ fontSize: 14, fontWeight: 800, color: C.cinza }}>
            Guardando o desenho…
          </span>
        ) : envio === 'erro' ? (
          <span role="alert" className="inline-flex items-center" style={{ gap: 8 }}>
            <b style={{ fontSize: 14, color: C.vermelhoEscuro }}>Não deu para guardar o desenho.</b>
            <button
              type="button"
              onClick={onTentarDeNovo}
              className="cursor-pointer active:translate-y-[3px]"
              style={botaoBranco}
            >
              Tentar de novo
            </button>
          </span>
        ) : null}
      </div>
    </div>
  )
}

const PROBLEMAS: Partial<Record<VoiceProblem, string>> = {
  blocked: 'O microfone está bloqueado. Peça a um adulto para liberar.',
  'no-mic': 'Não achei um microfone neste aparelho.',
  busy: 'O microfone está ocupado. Tente de novo.',
  short: 'Ficou curtinho. Grave de novo, com calma.',
  silence: 'Não ouvi sua voz. Grave de novo, mais perto do aparelho.',
  interrupted: 'A gravação parou. Grave de novo quando quiser.',
}
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

/** Falar: gravar a explicação (até 60 s), parar, ouvir e gravar de novo. */
export function GravadorDaFala({
  segundosGuardados,
  envio,
  disabled,
  onGravado,
  onOuvir,
  adulto = true,
}: Readonly<{
  /** A duração da fala já guardada (null sem fala). */
  segundosGuardados: number | null
  envio: EnvioDoItem
  disabled?: boolean
  onGravado: (audio: Blob, segundos: number) => void
  onOuvir: () => void
  /** Realizador (`false`): a gravação fica só com a pessoa; nada de "adulto". */
  adulto?: boolean
}>) {
  const gravador = useVoiceRecorder({ viewerId: null, onText: () => undefined, onAudio: onGravado })
  const gravando = gravador.state === 'recording' || gravador.state === 'starting'
  const texto = gravando
    ? `Gravando… ${mmss(gravador.seconds)}`
    : envio === 'enviando'
      ? 'Guardando a gravação…'
      : segundosGuardados !== null
        ? `Explicação gravada · ${mmss(segundosGuardados)}`
        : 'Ainda nada gravado.'
  return (
    <div
      className="flex flex-col items-start"
      style={{
        gap: 10,
        padding: 14,
        borderRadius: 16,
        background: C.figuraFundo,
        boxShadow: `inset 0 0 0 2px ${C.linha}`,
      }}
    >
      {gravador.supported ? (
        <div className="flex flex-wrap items-center" style={{ gap: 10 }}>
          <button
            type="button"
            aria-pressed={gravando}
            disabled={disabled || envio === 'enviando'}
            onClick={gravando ? gravador.stop : gravador.start}
            className="inline-flex cursor-pointer items-center active:translate-y-[3px] disabled:opacity-60"
            style={{
              minHeight: 60,
              border: 0,
              borderRadius: 999,
              padding: '0 22px',
              gap: 10,
              fontWeight: 900,
              fontSize: 18,
              color: '#fff',
              background: gravando ? C.vermelho : C.acao,
              boxShadow: gravando ? `0 5px 0 ${C.vermelhoEscuro}` : `0 5px 0 ${C.acaoEscura}`,
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: 16,
                height: 16,
                borderRadius: gravando ? 3 : '50%',
                background: '#fff',
              }}
            />
            {gravando
              ? 'Parar de gravar'
              : segundosGuardados !== null
                ? 'Gravar de novo'
                : 'Gravar minha explicação'}
          </button>
          {segundosGuardados !== null && !gravando ? (
            <button
              type="button"
              onClick={onOuvir}
              className="cursor-pointer active:translate-y-[3px]"
              style={{ ...botaoBranco, color: C.acao }}
            >
              Ouvir a gravação
            </button>
          ) : null}
        </div>
      ) : (
        <span style={{ fontSize: 16, fontWeight: 800 }}>
          Este aparelho não grava. Escreva ou desenhe a explicação.
        </span>
      )}
      <span aria-live="polite" style={{ fontSize: 16, fontWeight: 800 }}>
        {texto}
      </span>
      {gravador.problem && PROBLEMAS[gravador.problem] ? (
        <span role="alert" style={{ fontSize: 14, fontWeight: 800, color: C.vermelhoEscuro }}>
          {!adulto && gravador.problem === 'blocked'
            ? 'O microfone está bloqueado. Libere o microfone nas configurações do navegador.'
            : PROBLEMAS[gravador.problem]}
        </span>
      ) : gravador.problem ? (
        <span role="alert" style={{ fontSize: 14, fontWeight: 800, color: C.vermelhoEscuro }}>
          Não deu para gravar agora.
        </span>
      ) : null}
      {envio === 'erro' ? (
        <span role="alert" style={{ fontSize: 14, fontWeight: 800, color: C.vermelhoEscuro }}>
          Não deu para guardar a gravação. Grave de novo.
        </span>
      ) : null}
      <span style={{ fontSize: 13, fontWeight: 700, color: C.cinza }}>
        {adulto
          ? `Até ${EXAM_VOICE_MAX_SECONDS} segundos. Só você e o adulto ouvem.`
          : `Até ${EXAM_VOICE_MAX_SECONDS} segundos. A gravação fica só com você, até você decidir compartilhar.`}
      </span>
    </div>
  )
}

/** Os modos do item c (Escrever, Desenhar e, com a permissão, Falar), com o ✓ do que já tem. */
export function ModosDaExplicacao({
  modos,
  modo,
  explicacao,
  retrato,
  onModo,
}: Readonly<{
  modos: readonly ModoDaExplicacao[]
  modo: ModoDaExplicacao
  explicacao: Explicacao
  retrato: boolean
  onModo: (modo: ModoDaExplicacao) => void
}>) {
  const nomes = { escrever: 'Escrever', desenhar: 'Desenhar', falar: 'Falar' } as const
  const feito = {
    escrever: explicacao.texto.trim() !== '',
    desenhar: !!explicacao.desenho,
    falar: !!explicacao.fala,
  }
  return (
    <div
      role="group"
      aria-label="Como você quer responder"
      className="flex flex-wrap"
      style={{ gap: 8 }}
    >
      {modos.map((m) => {
        const sel = m === modo
        return (
          <button
            key={m}
            type="button"
            aria-pressed={sel}
            onClick={() => onModo(m)}
            className="cursor-pointer active:translate-y-[3px]"
            style={{
              minHeight: 46,
              flex: retrato ? 1 : undefined,
              border: 0,
              borderRadius: 14,
              padding: '0 14px',
              fontFamily: FONTE_NUNITO,
              fontWeight: 900,
              fontSize: 16,
              whiteSpace: 'nowrap',
              background: sel ? C.sobre : '#fff',
              color: sel ? C.acaoEscura : C.cinza,
              boxShadow: sel ? `inset 0 0 0 2px ${C.acao}` : SOMBRA_BRANCA,
            }}
          >
            {nomes[m]}
            {feito[m] ? ' ✓' : ''}
          </button>
        )
      })}
    </div>
  )
}

/** Escrever: o texto da explicação, até o limite do passo. */
export function TextoDaExplicacao({
  texto,
  limite,
  disabled,
  onTexto,
}: Readonly<{
  texto: string
  limite: number
  disabled?: boolean
  onTexto: (texto: string) => void
}>) {
  return (
    <textarea
      aria-label="Sua explicação do item c"
      rows={5}
      maxLength={limite}
      value={texto}
      disabled={disabled}
      onChange={(e) => onTexto(e.currentTarget.value.slice(0, limite))}
      placeholder="Escreva com suas palavras. Pode usar números e exemplos."
      style={{
        width: '100%',
        boxSizing: 'border-box',
        minHeight: 150,
        border: 0,
        borderRadius: 16,
        boxShadow: `inset 0 0 0 2px ${C.linha}`,
        padding: '12px 14px',
        fontFamily: FONTE_NUNITO,
        fontWeight: 700,
        fontSize: 18,
        lineHeight: 1.4,
        color: C.tinta,
        resize: 'none',
      }}
    />
  )
}

/** Toca um link de áudio (a fala guardada). */
export function useTocarFala() {
  const audio = useRef<HTMLAudioElement | null>(null)
  useEffect(
    () => () => {
      audio.current?.pause()
    },
    [],
  )
  return (url: string) => {
    audio.current?.pause()
    try {
      audio.current = new Audio(url)
      void audio.current.play().catch(() => undefined)
    } catch {
      // Sem áudio no aparelho: nada a fazer.
    }
  }
}

export const ESTILO_DO_ITEM = {
  fontFamily: FONTE_BALOO,
  fontWeight: 700,
  lineHeight: 1.2,
  margin: 0,
} as const
