/**
 * As partes da tela do Molda do Explorador (17/12/2026, prancha 3 do canvas do Explorador) que só
 * desenham: o Mexer e Olhar no alto do palco (com as vistas e o Girar a mesa), a carta do "Ver de
 * 3 jeitos" e a coluna da peça escolhida (Mover | Tamanho | Girar, Copiar, Tirar e as oito cores).
 * Quem decide e muda o documento é a `FaiscaSceneWorkshop` com `band="explorador"`.
 */
import type { JSX, ReactNode } from 'react'
import { EXPLORADOR_SCENE_COPY, FAISCA_SCENE_COPY } from '../../../../core/faiscaSceneCopy'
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
    <div className="mld-fx-olhar">
      <fieldset aria-label={copy.look.group} className="mld-fx-seg">
        <button
          type="button"
          className="mld-fx-pill"
          aria-pressed={!looking}
          onClick={() => onMode(false)}
        >
          <FaiscaIcon.hand />
          {copy.look.move}
        </button>
        <button
          type="button"
          className="mld-fx-pill"
          aria-pressed={looking}
          onClick={() => onMode(true)}
        >
          <FaiscaIcon.eye />
          {copy.look.look}
        </button>
      </fieldset>
      {looking ? (
        <fieldset aria-label={copy.look.views} className="mld-fx-vistas">
          {EXPLORADOR_VIEWS.map((entry) => (
            <button
              key={entry}
              type="button"
              className="mld-fx-pill mld-fx-pill--vista"
              aria-pressed={view === entry}
              onClick={() => onView(entry)}
            >
              {copy.look.view[entry]}
            </button>
          ))}
          {view === 'mesa' ? (
            <button
              type="button"
              className="mld-fx-ib mld-fx-ib--mesa mld-fx-ib--vista"
              aria-label={copy.look.turn}
              title={copy.look.turn}
              onClick={onTurn}
            >
              <FaiscaIcon.turnRight />
            </button>
          ) : null}
        </fieldset>
      ) : null}
      <span className="mld-fx-olhar__space" />
      <button
        type="button"
        className="mld-fx-pill mld-fx-pill--vista mld-fx-pill--tres"
        aria-pressed={three}
        onClick={onThree}
      >
        <FaiscaIcon.three />
        {copy.three.button}
      </button>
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

function Acao({
  children,
  disabled,
  onClick,
  className,
}: {
  children: ReactNode
  disabled: boolean
  onClick(): void
  className?: string
}): JSX.Element {
  return (
    <button
      type="button"
      className={className ? `mld-fx-acao ${className}` : 'mld-fx-acao'}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </button>
  )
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
}): JSX.Element {
  const off = !chosen || locked
  // Na aula (`FAIXA_NA_AULA`), o que a professora não liberou SOME, como o trilho: Mover, Tamanho,
  // Girar, Copiar e Tirar sem `model.pieces`; as cores sem cor liberada.
  const aula = useMoldaFaixaPode()
  return (
    <aside aria-label={region} className="mld-fx-side" data-locked={locked || undefined}>
      <div className="mld-fx-piece">
        <span className="mld-fx-piece__tile" aria-hidden="true">
          <span
            className="mld-fx-piece__swatch mld-fx-piece__swatch--barra"
            style={{ background: swatch ?? 'transparent' }}
          />
        </span>
        <div className="mld-fx-piece__text">
          <h2 className="mld-fx-piece__name">{title}</h2>
          {onde ? <p className="mld-fx-piece__onde">{onde}</p> : null}
        </div>
      </div>
      {aula.pecas ? (
        <>
          <fieldset aria-label={copy.ways.group} className="mld-fx-jeitos">
            {EXPLORADOR_JEITOS.map((entry) => {
              const Icon = JEITO_ICON[entry]
              return (
                <button
                  key={entry}
                  type="button"
                  className="mld-fx-jeito"
                  aria-pressed={jeito === entry}
                  disabled={locked}
                  onClick={() => actions.jeito(entry)}
                >
                  <Icon />
                  {JEITO_NAME[entry]}
                </button>
              )
            })}
          </fieldset>
          <div className="mld-fx-jeito-area">
            {jeito === 'mover' ? (
              <fieldset aria-label={copy.move.group} className="mld-fx-pad">
                <span />
                <button
                  type="button"
                  className="mld-fx-ib"
                  aria-label={copy.move.back}
                  disabled={off}
                  onClick={() => actions.move('back')}
                >
                  <FaiscaIcon.up />
                </button>
                <span />
                <button
                  type="button"
                  className="mld-fx-ib"
                  aria-label={copy.move.left}
                  disabled={off}
                  onClick={() => actions.move('left')}
                >
                  <FaiscaIcon.left />
                </button>
                <output className="mld-fx-pad__casa">{casa ?? ''}</output>
                <button
                  type="button"
                  className="mld-fx-ib"
                  aria-label={copy.move.right}
                  disabled={off}
                  onClick={() => actions.move('right')}
                >
                  <FaiscaIcon.right />
                </button>
                <span />
                <button
                  type="button"
                  className="mld-fx-ib"
                  aria-label={copy.move.front}
                  disabled={off}
                  onClick={() => actions.move('front')}
                >
                  <FaiscaIcon.down />
                </button>
                <span />
              </fieldset>
            ) : jeito === 'tamanho' ? (
              <div className="mld-fx-grade2">
                <Acao disabled={off} onClick={actions.bigger}>
                  {copy.size.bigger}
                </Acao>
                <Acao disabled={off} onClick={actions.smaller}>
                  {copy.size.smaller}
                </Acao>
                <Acao disabled={off} onClick={actions.longer}>
                  {copy.size.longer}
                </Acao>
                <Acao disabled={off} onClick={actions.shorter}>
                  {copy.size.shorter}
                </Acao>
                <Acao disabled={off} onClick={actions.thicker}>
                  {copy.size.thicker}
                </Acao>
                <Acao disabled={off} onClick={actions.thinner}>
                  {copy.size.thinner}
                </Acao>
              </div>
            ) : (
              <div className="mld-fx-grade2">
                <Acao disabled={off} onClick={() => actions.turn(1)}>
                  <FaiscaIcon.turnLeft />
                  {copy.turn.here}
                </Acao>
                <Acao disabled={off} onClick={() => actions.turn(-1)}>
                  <FaiscaIcon.turnRight />
                  {copy.turn.there}
                </Acao>
                <Acao disabled={off} onClick={actions.lay}>
                  {copy.turn.lay}
                </Acao>
                <Acao disabled={off} onClick={actions.stand}>
                  {copy.turn.stand}
                </Acao>
              </div>
            )}
          </div>
          <div className="mld-fx-grade2">
            <Acao disabled={off} onClick={actions.copy}>
              <FaiscaIcon.copy />
              {FAISCA_SCENE_COPY.piece.copy}
            </Acao>
            <Acao disabled={off} onClick={actions.remove} className="mld-fx-acao--tirar">
              <FaiscaIcon.remove />
              {FAISCA_SCENE_COPY.piece.remove}
            </Acao>
          </div>
        </>
      ) : null}
      {aula.cor ? (
        <fieldset aria-label={colorsLabel} className="mld-fx-cores">
          {colors.map((entry) => (
            <button
              key={entry.hex}
              type="button"
              aria-label={entry.name}
              aria-pressed={color === entry.hex}
              disabled={off}
              className="mld-fx-cor"
              style={{ background: entry.hex }}
              onClick={() => actions.paint(entry.hex)}
            />
          ))}
        </fieldset>
      ) : null}
    </aside>
  )
}
