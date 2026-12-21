/**
 * O CONFERIR NO JOGO do Pinta do Inventor (17/12/2026): a prévia de uma fase (Dia ou Noite) com um
 * herói de referência e o desenho no tamanho do jogo, e os três cartões Tamanho, Aparece no fundo
 * e Contato com o estado Hipótese, Conferido ou Mudou depois.
 *
 * ⭐ Cada conferência marcada guarda a impressão do conteúdo de quando foi marcada
 * (`impressaoParaConferir`: o desenho sem o trabalho do Inventor, sem versões, nomes de camadas e
 * cadeados). Mexer no desenho depois muda a impressão e o cartão passa a "Mudou depois"
 * (`inventorCheckState` do núcleo). "Usar no jogo" só com as três conferidas.
 */
import {
  INVENTOR_CHECK_IDS,
  type InventorCheckId,
  type InventorCheckState,
  inventorCheckState,
} from '@sistemazero/core/creations/inventor-work'
import type { JSX } from 'react'
import { COPY } from '../../../core/copy'
import { resolveMaskScene } from '../../../vector/mask'
import type { VectorShape } from '../../../vector/model'
import { SceneDefs, ShapeElement } from '../../../vector/VectorFrameSvg'
import type { DesenhoComCamadas } from './camadas'
import {
  ALTURA_DO_HEROI,
  CEU,
  CONTRASTE_MINIMO,
  caixaDoDesenho,
  contraste,
  contrasteEmTexto,
  corPrincipal,
  FASE,
  type FundoDaFase,
  numeroEmTexto,
  quadroSegueDesenho,
  tamanhoDoQuadro,
  temContornoClaro,
} from './inventor'

const ESTRELAS = [
  [40, 40],
  [120, 80],
  [260, 30],
  [420, 60],
  [560, 34],
  [600, 110],
] as const

function Formas({ shapes, prefixo }: { shapes: readonly VectorShape[]; prefixo: string }) {
  const visiveis = shapes.filter((shape) => shape.hidden !== true)
  return (
    <>
      <SceneDefs shapes={visiveis} idPrefix={prefixo} />
      {resolveMaskScene(visiveis).painted.map((shape) => (
        <ShapeElement key={`${prefixo}${shape.id}`} shape={shape} idPrefix={prefixo} />
      ))}
    </>
  )
}

/** A prévia da fase: o céu, o chão, um caixote, o herói de 48 px e o desenho do tamanho do jogo. */
export function PreviaDaFase({
  asset,
  shapes,
  fundo,
  caixa,
}: {
  asset: DesenhoComCamadas
  /** O quadro que aparece (o de agora no personagem; o cenário inteiro). */
  shapes: readonly VectorShape[]
  fundo: FundoDaFase
  caixa: boolean
}): JSX.Element {
  const noite = fundo === 'noite'
  const { width, height } = tamanhoDoQuadro(asset)
  const personagem = asset.kind === 'vector-sprite'
  const desenho = caixaDoDesenho(asset)
  // O personagem fica no chão (o pé do que aparece encosta nele), à direita do herói.
  const x = Math.round(FASE.width * 0.56 - width / 2)
  const y = Math.round(FASE.chao - (desenho ? desenho.y + desenho.height : height))
  return (
    <svg
      className="pin-inventor-previa"
      viewBox={`0 0 ${FASE.width} ${FASE.height}`}
      role="img"
      aria-label={COPY.inventor.previaAria(noite)}
    >
      <rect width={FASE.width} height={FASE.height} fill={CEU[fundo]} />
      {noite
        ? ESTRELAS.map(([cx, cy]) => (
            <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={1.6} fill="#FFFFFF" opacity={0.8} />
          ))
        : null}
      {personagem ? null : (
        <svg
          x={0}
          y={0}
          width={FASE.width}
          height={FASE.height}
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="xMidYMid slice"
          aria-hidden="true"
        >
          <Formas shapes={shapes} prefixo="fase-" />
          {caixa ? (
            <rect
              x={0}
              y={0}
              width={width}
              height={height}
              fill="none"
              stroke="#FFC02E"
              strokeWidth={Math.max(2, width / 120)}
              strokeDasharray="8 6"
            />
          ) : null}
        </svg>
      )}
      <rect
        y={FASE.chao}
        width={FASE.width}
        height={FASE.height - FASE.chao}
        fill={noite ? '#1E3A2E' : '#2E8B57'}
      />
      <rect x={470} y={268} width={110} height={32} rx={4} fill={noite ? '#5B3A29' : '#B98100'} />
      <g transform={`translate(176 ${FASE.chao - ALTURA_DO_HEROI})`}>
        <rect x={4} y={16} width={24} height={32} rx={6} fill="#CF3F36" />
        <circle cx={16} cy={10} r={10} fill="#F2C29B" />
        <rect x={6} y={0} width={20} height={6} rx={3} fill="#5B3A29" />
      </g>
      <text
        x={192}
        y={FASE.chao - ALTURA_DO_HEROI - 8}
        textAnchor="middle"
        fontSize={12}
        fontWeight={800}
        fontFamily="Nunito, sans-serif"
        fill={noite ? '#FFFFFF' : '#0F1A33'}
      >
        {COPY.inventor.heroi}
      </text>
      {personagem ? (
        <svg
          x={x}
          y={y}
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          overflow="visible"
          aria-hidden="true"
        >
          <Formas shapes={shapes} prefixo="fase-" />
          {caixa ? (
            <rect
              data-pin-caixa-de-contato=""
              x={0}
              y={0}
              width={width}
              height={height}
              fill="none"
              stroke="#FFC02E"
              strokeWidth={1.5}
              strokeDasharray="4 3"
            />
          ) : null}
        </svg>
      ) : null}
    </svg>
  )
}

export interface CartaoDaConferencia {
  id: InventorCheckId
  estado: InventorCheckState
}

/** O estado das três conferências pela impressão de agora. */
export function estadosDasConferencias(
  asset: DesenhoComCamadas,
  impressao: string | null,
): CartaoDaConferencia[] {
  return INVENTOR_CHECK_IDS.map((id) => ({
    id,
    estado: inventorCheckState(asset.checks, id, impressao),
  }))
}

export function PainelConferir({
  asset,
  shapes,
  fundo,
  impressao,
  usando,
  onMarcar,
  onContornoClaro,
  onAjustar,
  onUsar,
}: {
  asset: DesenhoComCamadas
  shapes: readonly VectorShape[]
  fundo: FundoDaFase
  impressao: string | null
  usando: boolean
  onMarcar: (id: InventorCheckId, marcar: boolean) => void
  onContornoClaro: () => void
  /** "Ajustar o quadro ao desenho". Sem ele (a aula sem redimensionar) o botão some. */
  onAjustar?: () => void
  /** "Usar no jogo". Sem ele (a aula: o envio é o do bloco) o botão some. */
  onUsar?: () => void
}): JSX.Element {
  const C = COPY.inventor
  const noite = fundo === 'noite'
  const estados = estadosDasConferencias(asset, impressao)
  const todas = estados.every((item) => item.estado === 'conferido')
  const desenho = caixaDoDesenho(asset)
  const quadro = tamanhoDoQuadro(asset)
  const contorno = temContornoClaro(asset)
  const ajustado = quadroSegueDesenho(asset)

  function texto(id: InventorCheckId): string {
    if (id === 'tamanho') {
      if (!desenho) return C.tamanhoVazio
      if (asset.kind !== 'vector-sprite') return C.tamanhoCenario(quadro.width, quadro.height)
      const altura = Math.round(desenho.height)
      return C.tamanhoTexto(altura, ALTURA_DO_HEROI, numeroEmTexto(altura / ALTURA_DO_HEROI, 1))
    }
    if (id === 'visivel') {
      if (contorno) return C.visivelContorno(noite)
      const cor = corPrincipal(shapes)
      const valor = cor ? contraste(cor, CEU[fundo]) : null
      if (valor === null) return C.visivelSemCor
      return C.visivelTexto(contrasteEmTexto(valor), noite, valor >= CONTRASTE_MINIMO)
    }
    if (ajustado) return C.contatoAjustado(quadro.width, quadro.height)
    return C.contatoTexto(
      quadro.width,
      quadro.height,
      Math.round(desenho?.width ?? 0),
      Math.round(desenho?.height ?? 0),
    )
  }

  function hipoteseLigada(id: InventorCheckId): string | null {
    const ligadas = (asset.testLog ?? []).filter((teste) => teste.checkId === id)
    const aberta = ligadas.filter((teste) => teste.status === 'aberta').at(-1)
    return (aberta ?? ligadas.at(-1))?.text ?? null
  }

  return (
    <>
      <div className="pin-inventor-bloco">
        <p className="pin-faisca-rotulo">{C.conferirTitulo}</p>
        <p className="pin-construtor-dica">{C.conferirIntro}</p>
      </div>
      {estados.map(({ id, estado }) => {
        const hipotese = hipoteseLigada(id)
        const conferido = estado === 'conferido'
        return (
          <section
            key={id}
            className="pin-inventor-cartao"
            data-estado={estado}
            data-conferencia={id}
            aria-label={C.cartao[id]}
          >
            <div className="pin-construtor-linha">
              <b className="pin-inventor-cartao__titulo">{C.cartao[id]}</b>
              <span className="pin-inventor-chip" data-estado={estado}>
                {C.estado[estado]}
              </span>
            </div>
            {hipotese ? (
              <p className="pin-inventor-cartao__hipotese">{C.suaHipotese(hipotese)}</p>
            ) : null}
            <p className="pin-inventor-cartao__texto">{texto(id)}</p>
            <div className="pin-construtor-linha pin-inventor-quebra">
              {id === 'visivel' ? (
                <button
                  type="button"
                  className="pin-construtor-mini"
                  aria-pressed={contorno}
                  onClick={onContornoClaro}
                >
                  {C.contornoClaro}
                </button>
              ) : null}
              {id === 'contato' && onAjustar ? (
                <button
                  type="button"
                  className="pin-construtor-mini"
                  aria-pressed={ajustado}
                  onClick={onAjustar}
                >
                  {C.ajustarQuadro}
                </button>
              ) : null}
              <button
                type="button"
                className="pin-construtor-mini pin-inventor-conferi"
                aria-pressed={conferido}
                onClick={() => onMarcar(id, !conferido)}
              >
                {conferido ? C.conferidoMarca : estado === 'mudou' ? C.conferirDeNovo : C.conferi}
              </button>
            </div>
          </section>
        )
      })}
      {onUsar ? (
        <button
          type="button"
          className="pin-construtor-botao pin-construtor-botao--verde pin-inventor-usar"
          aria-disabled={!todas || usando}
          aria-busy={usando}
          onClick={onUsar}
        >
          {C.usarNoJogo}
        </button>
      ) : null}
    </>
  )
}
