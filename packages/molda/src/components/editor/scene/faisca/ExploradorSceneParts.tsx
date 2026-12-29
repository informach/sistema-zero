/**
 * As partes da tela do Molda do Explorador (17/12/2026, prancha 3 do canvas do Explorador) que só
 * desenham: o Mexer e Olhar no alto do palco (com as vistas e o Girar a mesa), a carta do "Ver de
 * 3 jeitos" e a coluna da peça escolhida (Mover | Tamanho | Girar, Copiar, Tirar e as oito cores).
 * Quem decide e muda o documento é a `FaiscaSceneWorkshop` com `band="explorador"`.
 */

import { Ajuste, Ajustes, CoresDaFerramenta, LadoDaFerramenta } from '@sistemazero/ui/kids'
import type { JSX, ReactNode } from 'react'
import { EXPLORADOR_SCENE_COPY, FAISCA_SCENE_COPY } from '../../../../core/faiscaSceneCopy'
import { PecaEscolhida } from '../PecaDoModelo'
import {
  EXPLORADOR_JEITOS,
  EXPLORADOR_VIEWS,
  type ExploradorJeito,
  type ExploradorThumb,
  type ExploradorView,
} from './exploradorScene'
import { FaiscaIcon } from './FaiscaIcons'
import type { FaiscaArrow, FaiscaColor } from './faiscaScene'
import { useMoldaFaixaPode } from './faixaNaAula'

const copy = EXPLORADOR_SCENE_COPY

/** O alto do palco: Mexer | Olhar; no Olhar, Mesa/Frente/Lado/Cima e o Girar a mesa; o 3 jeitos. */
export function ExploradorLookBar({
  looking,
  view,
  three,
  onMode,
  onView,
  onTurn,
  onThree,
}: {
  looking: boolean
  view: ExploradorView
  three: boolean
  onMode(looking: boolean): void
  onView(view: ExploradorView): void
  onTurn(): void
  onThree(): void
}): JSX.Element {
  return (
    <div className="mld-alto">
      <Ajustes nome={copy.look.group} juntos>
        <Ajuste escolhido={!looking} onClick={() => onMode(false)}>
          <FaiscaIcon.hand />
          {copy.look.move}
        </Ajuste>
        <Ajuste escolhido={looking} onClick={() => onMode(true)}>
          <FaiscaIcon.eye />
          {copy.look.look}
        </Ajuste>
      </Ajustes>
      {looking ? (
        <Ajustes nome={copy.look.views} colunas="linha">
          {EXPLORADOR_VIEWS.map((entry) => (
            <Ajuste key={entry} escolhido={view === entry} onClick={() => onView(entry)}>
              {copy.look.view[entry]}
            </Ajuste>
          ))}
          {view === 'mesa' ? (
            <Ajuste
              jeito="so-desenho"
              aria-label={copy.look.turn}
              title={copy.look.turn}
              onClick={onTurn}
            >
              <FaiscaIcon.turnRight />
            </Ajuste>
          ) : null}
        </Ajustes>
      ) : null}
      <span className="mld-cresce" />
      <Ajuste escolhido={three} onClick={onThree}>
        <FaiscaIcon.three />
        {copy.three.button}
      </Ajuste>
    </div>
  )
}

/** A carta do "Ver de 3 jeitos": as três miniaturas 2D (frente, lado e cima). */
export function ExploradorTresJeitos({ thumbs }: { thumbs: ExploradorThumb[] }): JSX.Element {
  return (
    <section aria-label={copy.three.region} className="mld-fx-tres">
      {thumbs.map((thumb) => (
        <figure key={thumb.view} className="mld-fx-tres__item" data-vista={thumb.view}>
          <svg
            width={thumb.width}
            height={thumb.height}
            viewBox={`0 0 ${thumb.width} ${thumb.height}`}
            className="mld-fx-tres__img"
            aria-hidden="true"
          >
            {thumb.table ? (
              <rect
                x={thumb.table.x}
                y={thumb.table.y}
                width={thumb.table.w}
                height={thumb.table.h}
                rx={3}
                fill="#C4D5EA"
              />
            ) : null}
            {thumb.ground ? (
              <line
                x1={thumb.ground.x1}
                x2={thumb.ground.x2}
                y1={thumb.ground.y}
                y2={thumb.ground.y}
                stroke="#96ADCB"
                strokeWidth={3}
                strokeLinecap="round"
              />
            ) : null}
            {thumb.shapes.map((shape) =>
              shape.kind === 'ellipse' ? (
                <ellipse
                  key={shape.id}
                  data-peca={shape.id}
                  cx={shape.x + shape.w / 2}
                  cy={shape.y + shape.h / 2}
                  rx={shape.w / 2}
                  ry={shape.h / 2}
                  fill={shape.color}
                  stroke="#0F1A33"
                  strokeOpacity={0.25}
                />
              ) : (
                <rect
                  key={shape.id}
                  data-peca={shape.id}
                  x={shape.x}
                  y={shape.y}
                  width={shape.w}
                  height={shape.h}
                  rx={1}
                  fill={shape.color}
                  stroke="#0F1A33"
                  strokeOpacity={0.25}
                />
              ),
            )}
          </svg>
          <figcaption className="mld-fx-tres__nome">{copy.three.names[thumb.view]}</figcaption>
        </figure>
      ))}
    </section>
  )
}

const JEITO_ICON: Record<ExploradorJeito, () => JSX.Element> = {
  mover: FaiscaIcon.moveWay,
  tamanho: FaiscaIcon.sizeWay,
  girar: FaiscaIcon.turnWay,
}
const JEITO_NAME: Record<ExploradorJeito, string> = {
  mover: copy.ways.move,
  tamanho: copy.ways.size,
  girar: copy.ways.turn,
}

export interface ExploradorPieceActions {
  jeito(next: ExploradorJeito): void
  move(arrow: FaiscaArrow): void
  bigger(): void
  smaller(): void
  longer(): void
  shorter(): void
  thicker(): void
  thinner(): void
  turn(direction: 1 | -1): void
  lay(): void
  stand(): void
  copy(): void
  remove(): void
  paint(hex: string): void
}

/** A coluna da peça escolhida (300 px): cabeçalho, os três jeitos, Copiar, Tirar e as cores. */
export function ExploradorPieceColumn({
  region,
  title,
  swatch,
  onde,
  casa,
  chosen,
  locked,
  jeito,
  colors,
  color,
  colorsLabel,
  actions,
  children,
}: {
  region: string
  title: string
  swatch: string | null
  /** "Na casa B3, no chão" (o cabeçalho); `null` sem peça escolhida. */
  onde: string | null
  /** A casa no meio das setas ("B3"). */
  casa: string | null
  chosen: boolean
  /** O Olhar: a coluna fica apagada e nada muda. */
  locked: boolean
  jeito: ExploradorJeito
  colors: readonly FaiscaColor[]
  color: string | null
  colorsLabel: string
  actions: ExploradorPieceActions
  /** O Zappy, no fim da coluna. */
  children: ReactNode
}): JSX.Element {
  const off = !chosen || locked
  // Na aula (`FAIXA_NA_AULA`), o que a professora não liberou SOME, como o trilho: Mover, Tamanho,
  // Girar, Copiar e Tirar sem `model.pieces`; as cores sem cor liberada.
  const aula = useMoldaFaixaPode()
  return (
    <LadoDaFerramenta rotulo={region} data-locked={locked || undefined}>
      <PecaEscolhida cor={swatch} nome={title} onde={onde} />
      {aula.pecas ? (
        <>
          <Ajustes nome={copy.ways.group} colunas={3}>
            {EXPLORADOR_JEITOS.map((entry) => {
              const Icon = JEITO_ICON[entry]
              return (
                <Ajuste
                  key={entry}
                  jeito="embaixo"
                  nome={JEITO_NAME[entry]}
                  desenho={<Icon />}
                  escolhido={jeito === entry}
                  disabled={locked}
                  onClick={() => actions.jeito(entry)}
                />
              )
            })}
          </Ajustes>
          <div className="kz-pedaco">
            {jeito === 'mover' ? (
              <fieldset aria-label={copy.move.group} className="mld-fx-pad">
                <span />
                <Ajuste
                  jeito="so-desenho"
                  aria-label={copy.move.back}
                  disabled={off}
                  onClick={() => actions.move('back')}
                >
                  <FaiscaIcon.up />
                </Ajuste>
                <span />
                <Ajuste
                  jeito="so-desenho"
                  aria-label={copy.move.left}
                  disabled={off}
                  onClick={() => actions.move('left')}
                >
                  <FaiscaIcon.left />
                </Ajuste>
                <output className="mld-fx-pad__casa">{casa ?? ''}</output>
                <Ajuste
                  jeito="so-desenho"
                  aria-label={copy.move.right}
                  disabled={off}
                  onClick={() => actions.move('right')}
                >
                  <FaiscaIcon.right />
                </Ajuste>
                <span />
                <Ajuste
                  jeito="so-desenho"
                  aria-label={copy.move.front}
                  disabled={off}
                  onClick={() => actions.move('front')}
                >
                  <FaiscaIcon.down />
                </Ajuste>
                <span />
              </fieldset>
            ) : jeito === 'tamanho' ? (
              <Ajustes colunas={2}>
                <Ajuste disabled={off} onClick={actions.bigger}>
                  {copy.size.bigger}
                </Ajuste>
                <Ajuste disabled={off} onClick={actions.smaller}>
                  {copy.size.smaller}
                </Ajuste>
                <Ajuste disabled={off} onClick={actions.longer}>
                  {copy.size.longer}
                </Ajuste>
                <Ajuste disabled={off} onClick={actions.shorter}>
                  {copy.size.shorter}
                </Ajuste>
                <Ajuste disabled={off} onClick={actions.thicker}>
                  {copy.size.thicker}
                </Ajuste>
                <Ajuste disabled={off} onClick={actions.thinner}>
                  {copy.size.thinner}
                </Ajuste>
              </Ajustes>
            ) : (
              <Ajustes colunas={2}>
                <Ajuste disabled={off} onClick={() => actions.turn(1)}>
                  <FaiscaIcon.turnLeft />
                  {copy.turn.here}
                </Ajuste>
                <Ajuste disabled={off} onClick={() => actions.turn(-1)}>
                  <FaiscaIcon.turnRight />
                  {copy.turn.there}
                </Ajuste>
                <Ajuste disabled={off} onClick={actions.lay}>
                  {copy.turn.lay}
                </Ajuste>
                <Ajuste disabled={off} onClick={actions.stand}>
                  {copy.turn.stand}
                </Ajuste>
              </Ajustes>
            )}
          </div>
          <Ajustes colunas={2}>
            <Ajuste disabled={off} onClick={actions.copy}>
              <FaiscaIcon.copy />
              {FAISCA_SCENE_COPY.piece.copy}
            </Ajuste>
            <Ajuste disabled={off} onClick={actions.remove} tirar>
              <FaiscaIcon.remove />
              {FAISCA_SCENE_COPY.piece.remove}
            </Ajuste>
          </Ajustes>
        </>
      ) : null}
      {aula.cor ? (
        <CoresDaFerramenta
          nome={colorsLabel}
          escrito={colorsLabel}
          colunas={4}
          cores={colors.map((entry) => ({ id: entry.hex, nome: entry.name, hex: entry.hex }))}
          escolhida={color}
          parada={off}
          onCor={actions.paint}
        />
      ) : null}
      {children}
    </LadoDaFerramenta>
  )
}
