/**
 * As partes da tela do Molda do Construtor (17/12/2026, prancha 3 do canvas do Construtor) que só
 * desenham: os botões da barra (Plano, Versões, Apoios e Conferir), o Mexer e Olhar com as vistas,
 * os apoios do palco (2 vistas, Boneco e Medir), a carta do Prever, o desenho 2D das "2 vistas", a
 * coluna (Peça escolhida e Partes) e as cartas de Apoios, Plano, Versões e Conferir. Quem decide é
 * o `useConstrutorScene`; a casca é a `FaiscaSceneWorkshop` com `band="construtor"`.
 */
import { CREATION_VERSION_LIMITS } from '@sistemazero/core/creations/named-versions'
import type { JSX, ReactNode } from 'react'
import { CONSTRUTOR_SCENE_COPY, deNome, meioEmMeio, oNome } from '../../../../core/faiscaSceneCopy'
import { letraDaLinha } from '../../../../scene/casasDaMesa'
import type { MoldaSceneDocument } from '../../../../scene/document'
import {
  CONSTRUTOR_JEITOS,
  CONSTRUTOR_VIEWS,
  type ConstrutorJeito,
  construtorDesenho,
  construtorFaixa,
  coveredMeshes,
  inicioDaCasa,
  nomeDaCasaDoMapa,
  nomeDoGrupo,
} from './construtorScene'
import { FaiscaIcon } from './FaiscaIcons'
import { faiscaSwatchOf } from './faiscaScene'
import { useMoldaFaixaPode } from './faixaNaAula'
import type { ConstrutorScene } from './useConstrutorScene'

const copy = CONSTRUTOR_SCENE_COPY

/** Os ícones de linha do canvas do Construtor (sempre `aria-hidden`: quem dá nome é o botão). */
function Line({ d, size = 20 }: { d: string; size?: number }): JSX.Element {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  )
}

const ICON = {
  plan: 'M3 4h5v16H3z M10 4h5v11h-5z M17 4h4v7h-4z',
  versions: 'M3 12a9 9 0 1 0 3-6.7L3 8 M3 3v5h5 M12 7v5l3 2',
  supports:
    'M4 7h9M17 7h3M4 17h3M11 17h9 M15 4.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 1 0 0-4.4z M9 14.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 1 0 0-4.4z',
  check: 'M9 11l3 3 8-8 M20 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11',
  two: 'M3 4h8v16H3z M13 4h8v16h-8z',
  boneco: 'M12 3a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5z M8 21v-7l-2-4h12l-2 4v7',
  measure: 'M3 17 17 3l4 4L7 21z M7 13l2 2 M10 10l2 2 M13 7l2 2',
  mover: 'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3',
  tamanho: 'M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7',
  girar: 'M20 12a8 8 0 1 1-2.3-5.6 M20 4v5h-5',
  cor: 'M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5S14 15 15 15h2a4 4 0 0 0 4-4c0-4.4-4-8-9-8z M7.5 11h.01 M10.5 7h.01 M15.5 8h.01',
  pencil: 'M4 20l1-5L16 4a2.1 2.1 0 0 1 3 3L8 18z',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6z',
  eyeOff:
    'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6z M3 3l18 18',
  lock: 'M5 11h14v10H5z M8 11V7a4 4 0 0 1 8 0v4',
  unlock: 'M5 11h14v10H5z M8 11V7a4 4 0 0 1 7.5-2',
  comprimento: 'M3 12h18M7 8l-4 4 4 4M17 8l4 4-4 4',
  largura: 'M8 20 16 4M5 16l3 4 4-2M19 8l-3-4-4 2',
  altura: 'M12 3v18M8 7l4-4 4 4M8 17l4 4 4-4',
  tamanhoBola: 'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18z',
  minus: 'M5 12h14',
  plus: 'M12 5v14M5 12h14',
  image: 'M3 5h18v14H3z M8 10a1.5 1.5 0 1 0 0-.01 M21 16l-5-5-9 8',
  download: 'M12 3v12M7 10l5 5 5-5M5 21h14',
} as const

const MEDIDA_ICON = {
  comprimento: ICON.comprimento,
  largura: ICON.largura,
  altura: ICON.altura,
  tamanho: ICON.tamanhoBola,
  grossura: ICON.altura,
} as const

/** Os botões da barra antes do "Como fazer": Plano, Versões e Apoios. */
export function ConstrutorBarTools({ kit }: { kit: ConstrutorScene }): JSX.Element {
  return (
    <>
      <button
        type="button"
        className="mld-fx-pill mld-fx-pill--barra"
        aria-expanded={kit.dialog === 'plano'}
        onClick={() => kit.openDialog('plano')}
      >
        <Line d={ICON.plan} />
        {copy.bar.plan}
      </button>
      <button
        type="button"
        className="mld-fx-pill mld-fx-pill--barra"
        aria-expanded={kit.dialog === 'versoes'}
        onClick={() => kit.openDialog('versoes')}
      >
        <Line d={ICON.versions} />
        {copy.bar.versions}
      </button>
      <button
        type="button"
        className="mld-fx-ib"
        aria-label={copy.bar.supports}
        title={copy.bar.supports}
        aria-expanded={kit.dialog === 'apoios'}
        onClick={() => kit.openDialog('apoios')}
      >
        <Line d={ICON.supports} size={24} />
      </button>
    </>
  )
}

/** O "Conferir" no lugar do "Pronto!". */
export function ConstrutorBarCheck({ kit }: { kit: ConstrutorScene }): JSX.Element {
  return (
    <button
      type="button"
      className="mld-fx-done"
      aria-expanded={kit.dialog === 'conferir'}
      onClick={() => kit.openDialog('conferir')}
    >
      <Line d={ICON.check} size={22} />
      {copy.bar.check}
    </button>
  )
}

/** O alto do palco: Mexer | Olhar, as quatro vistas e, no Olhar da Mesa, o Girar a mesa. */
export function ConstrutorLookBar({
  kit,
  looking,
  view,
}: {
  kit: ConstrutorScene
  looking: boolean
  view: (typeof CONSTRUTOR_VIEWS)[number]
}): JSX.Element {
  return (
    <div className="mld-fx-olhar">
      <fieldset aria-label={copy.look.group} className="mld-fx-seg">
        <button
          type="button"
          className="mld-fx-pill"
          aria-pressed={!looking}
          onClick={() => kit.changeMode(false)}
        >
          <FaiscaIcon.hand />
          {copy.look.move}
        </button>
        <button
          type="button"
          className="mld-fx-pill"
          aria-pressed={looking}
          onClick={() => kit.changeMode(true)}
        >
          <FaiscaIcon.eye />
          {copy.look.look}
        </button>
      </fieldset>
      <fieldset aria-label={copy.look.views} className="mld-fx-vistas">
        {CONSTRUTOR_VIEWS.map((entry) => (
          <button
            key={entry}
            type="button"
            className="mld-fx-pill mld-fx-pill--vista"
            aria-pressed={view === entry}
            onClick={() => kit.pickView(entry)}
          >
            {copy.look.view[entry]}
          </button>
        ))}
      </fieldset>
      {looking && view === 'mesa' ? (
        <button type="button" className="mld-fx-pill mld-fx-pill--girar" onClick={kit.turnTable}>
          <Line d={ICON.girar} />
          {copy.look.turn}
        </button>
      ) : null}
    </div>
  )
}

/** Por cima do palco: os apoios (2 vistas, Boneco, Medir), o aviso do Olhar e a carta do Prever. */
export function ConstrutorStageLayer({
  kit,
  looking,
}: {
  kit: ConstrutorScene
  looking: boolean
}): JSX.Element {
  const apoios: Array<[string, string, boolean, () => void]> = [
    [copy.stage.two, ICON.two, kit.dois, kit.toggleDois],
    [copy.stage.boneco, ICON.boneco, kit.boneco, kit.toggleBoneco],
    [copy.stage.measure, ICON.measure, kit.medir, kit.toggleMedir],
  ]
  return (
    <>
      <fieldset aria-label={copy.stage.supports} className="mld-fx-palco-apoios">
        {apoios.map(([name, d, on, toggle]) => (
          <button
            key={name}
            type="button"
            className="mld-fx-apoio"
            aria-pressed={on}
            onClick={toggle}
          >
            <Line d={d} size={22} />
            {name}
          </button>
        ))}
      </fieldset>
      {looking ? <span className="mld-fx-olhando">{copy.look.looking}</span> : null}
      {kit.pendente ? (
        <fieldset aria-label={copy.predict.region} className="mld-fx-prever">
          <span className="mld-fx-prever__alto">
            <span className="mld-fx-prever__tag">{copy.predict.tag}</span>
            <b>{kit.pendente.pergunta}</b>
          </span>
          {kit.pendente.opcoes.map((opcao) => (
            <button
              key={opcao.id}
              type="button"
              className="mld-fx-mini mld-fx-mini--opcao"
              onClick={() => kit.answer(opcao.id)}
            >
              {opcao.nome}
            </button>
          ))}
          <button
            type="button"
            className="mld-fx-mini mld-fx-mini--pular"
            onClick={() => kit.answer(null)}
          >
            {copy.predict.skip}
          </button>
        </fieldset>
      ) : null}
    </>
  )
}

/**
 * O desenho 2D das "2 vistas", ao vivo: a mesa de cima com as casas (letras e números) ou, quando
 * o 3D já está de cima, de frente com a altura em blocos. Tocar numa peça escolhe (no Mexer).
 */
export function ConstrutorMapa2D({
  kit,
  document,
  vista,
  looking,
}: {
  kit: ConstrutorScene
  document: MoldaSceneDocument
  vista: 'top' | 'front'
  looking: boolean
}): JSX.Element {
  const half = kit.half
  const n = kit.casas
  const step = 2
  const shapes = construtorDesenho(
    document,
    vista,
    (id) => faiscaSwatchOf(document, id) ?? '#C4D5EA',
  )
  const chosen = new Set<string>(
    kit.groupChosen
      ? coveredMeshes(document, [kit.groupChosen.id])
      : kit.pieceId
        ? [kit.pieceId]
        : [],
  )
  const top = vista === 'top'
  const maxY = Math.max(8, ...shapes.map((shape) => shape.y1))
  const box = top
    ? { x: -half - 1.6, y: -half - 1.6, w: 2 * half + 2.2, h: 2 * half + 2.2 }
    : { x: -half - 1.8, y: -maxY - 1.2, w: 2 * half + 2.4, h: maxY + 2.8 }
  const Y = (value: number) => (top ? value : -value)
  return (
    <figure className="mld-fx-mapa2d">
      <svg
        viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={copy.stage.map[vista]}
        className="mld-fx-mapa2d__svg"
      >
        {top ? (
          <rect x={-half} y={-half} width={2 * half} height={2 * half} fill="#C4D5EA" />
        ) : (
          <line
            x1={-half - 0.2}
            x2={half + 0.2}
            y1={0}
            y2={0}
            stroke="#96ADCB"
            strokeWidth={0.18}
          />
        )}
        {Array.from({ length: n - 1 }, (_, i) => {
          const at = inicioDaCasa(i + 1, half)
          return top ? (
            <g key={at}>
              <line x1={at} x2={at} y1={-half} y2={half} stroke="#fff" strokeWidth={0.08} />
              <line x1={-half} x2={half} y1={at} y2={at} stroke="#fff" strokeWidth={0.08} />
            </g>
          ) : null
        })}
        {!top
          ? Array.from({ length: Math.floor(maxY / step) }, (_, j) => (j + 1) * step).map(
              (at, j) => (
                <g key={at}>
                  <line
                    x1={-half}
                    x2={half}
                    y1={Y((j + 1) * step)}
                    y2={Y((j + 1) * step)}
                    stroke="#C4D5EA"
                    strokeWidth={0.06}
                    strokeDasharray="0.3 0.3"
                  />
                  <text
                    x={-half - 0.8}
                    y={Y((j + 1) * step) + 0.35}
                    className="mld-fx-mapa2d__rotulo"
                  >
                    {j + 1}
                  </text>
                </g>
              ),
            )
          : null}
        {Array.from({ length: n }, (_, i) => {
          const middle = inicioDaCasa(i, half) + 1
          return (
            <g key={`r${middle}`}>
              <text
                x={middle}
                y={top ? -half - 0.5 : 1.2}
                textAnchor="middle"
                className="mld-fx-mapa2d__rotulo"
              >
                {nomeDaCasaDoMapa(i, 0).replace(/\d+$/, '')}
              </text>
              {top ? (
                <text
                  x={-half - 0.7}
                  y={middle + 0.35}
                  textAnchor="middle"
                  className="mld-fx-mapa2d__rotulo"
                >
                  {i + 1}
                </text>
              ) : null}
            </g>
          )
        })}
        {shapes.map((shape) => {
          const on = chosen.has(shape.id)
          const measured = kit.medir && kit.medirAlvo === shape.id
          const stroke = on ? '#FFC02E' : measured ? '#C8246F' : '#0F1A33'
          const props = {
            fill: shape.cor,
            stroke,
            strokeWidth: on || measured ? 0.22 : 0.06,
            strokeDasharray: measured ? '0.4 0.3' : undefined,
            'data-peca': shape.id,
            onClick: looking ? undefined : () => kit.pick(shape.id),
            style: { cursor: looking ? 'default' : 'pointer' },
          }
          const y0 = Math.min(Y(shape.y0), Y(shape.y1))
          const h = Math.abs(shape.y1 - shape.y0)
          if (shape.forma === 'ellipse')
            return (
              <ellipse
                key={shape.id}
                cx={(shape.x0 + shape.x1) / 2}
                cy={y0 + h / 2}
                rx={(shape.x1 - shape.x0) / 2}
                ry={h / 2}
                {...props}
              />
            )
          if (shape.forma === 'triangle')
            return (
              <path
                key={shape.id}
                d={`M${shape.x0} ${y0 + h}L${(shape.x0 + shape.x1) / 2} ${y0}L${shape.x1} ${y0 + h}Z`}
                {...props}
              />
            )
          return (
            <rect
              key={shape.id}
              x={shape.x0}
              y={y0}
              width={shape.x1 - shape.x0}
              height={h}
              {...props}
            />
          )
        })}
        {kit.bonecoState ? (
          top ? (
            <circle
              cx={(kit.bonecoState.bounds.min[0] + kit.bonecoState.bounds.max[0]) / 2}
              cy={(kit.bonecoState.bounds.min[2] + kit.bonecoState.bounds.max[2]) / 2}
              r={0.7}
              fill="#46536E"
              data-boneco=""
            />
          ) : (
            <rect
              x={kit.bonecoState.bounds.min[0] + 0.5}
              y={Y(kit.bonecoState.bounds.max[1])}
              width={1}
              height={kit.bonecoState.bounds.max[1] - kit.bonecoState.bounds.min[1]}
              rx={0.4}
              fill="#46536E"
              data-boneco=""
            />
          )
        ) : null}
      </svg>
      <figcaption className="mld-fx-mapa2d__nome">{copy.stage.map[vista]}</figcaption>
    </figure>
  )
}

function Medida({
  kit,
  medida,
}: {
  kit: ConstrutorScene
  medida: ConstrutorScene['medidas'][number]
}): JSX.Element {
  const nome = copy.side.measure[medida.id]
  return (
    <div className="mld-fx-passo">
      <Line d={MEDIDA_ICON[medida.id]} size={22} />
      <span className="mld-fx-passo__nome">{nome}</span>
      <button
        type="button"
        className="mld-fx-ib"
        aria-label={copy.side.less(nome)}
        onClick={() => kit.resize(medida.id, false)}
      >
        <Line d={ICON.minus} />
      </button>
      <b>{meioEmMeio(medida.size / 2)}</b>
      <button
        type="button"
        className="mld-fx-ib"
        aria-label={copy.side.more(nome)}
        onClick={() => kit.resize(medida.id, true)}
      >
        <Line d={ICON.plus} />
      </button>
    </div>
  )
}

function Acao({
  children,
  onClick,
  className,
  label,
}: {
  children: ReactNode
  onClick(): void
  className?: string
  label?: string
}): JSX.Element {
  return (
    <button
      type="button"
      aria-label={label}
      className={className ? `mld-fx-acao ${className}` : 'mld-fx-acao'}
      onClick={onClick}
    >
      {children}
    </button>
  )
}

/** O mapa das casas do Mover: um botão de 44 px por casa, com as letras e os números. */
function MapaDasCasas({ kit }: { kit: ConstrutorScene }): JSX.Element {
  const n = kit.casas
  const faixa = kit.bonecoSel
    ? kit.bonecoState
      ? construtorFaixa(kit.bonecoState.bounds, kit.half)
      : null
    : kit.faixa
  const quem = kit.bonecoSel ? 'o boneco' : oNome(kit.quemNome)
  const letras = Array.from({ length: n }, (_, coluna) => letraDaLinha(coluna))
  const numeros = Array.from({ length: n }, (_, fileira) => String(fileira + 1))
  return (
    <div className="mld-fx-mapa">
      <span className="mld-fx-nota">{copy.side.mapHint(quem)}</span>
      <fieldset
        aria-label={copy.side.mapLabel}
        className="mld-fx-mapa__casas"
        style={{ gridTemplateColumns: `1rem repeat(${n}, 2.75rem)` }}
      >
        <span />
        {letras.map((letra) => (
          <span key={letra} className="mld-fx-mapa__rotulo">
            {letra}
          </span>
        ))}
        {numeros.map((numero, fileira) => [
          <span key={numero} className="mld-fx-mapa__rotulo">
            {numero}
          </span>,
          ...letras.map((letra, coluna) => {
            const dentro =
              !!faixa &&
              coluna >= faixa.c0 &&
              coluna <= faixa.c1 &&
              fileira >= faixa.l0 &&
              fileira <= faixa.l1
            return (
              <button
                key={`${letra}${numero}`}
                type="button"
                className="mld-fx-casa"
                aria-label={copy.side.casa(nomeDaCasaDoMapa(coluna, fileira), dentro)}
                aria-pressed={dentro}
                onClick={() => kit.moveTo(coluna, fileira)}
              />
            )
          }),
        ])}
      </fieldset>
    </div>
  )
}

/** A coluna da direita (332 px): a peça escolhida (nome, jeitos, ações) ou as Partes. */
export function ConstrutorSide({
  kit,
  looking,
  document,
}: {
  kit: ConstrutorScene
  looking: boolean
  document: MoldaSceneDocument
}): JSX.Element {
  const parts = document.nodes.filter((node) => node.kind === 'mesh')
  return (
    <aside aria-label={copy.side.piece} className="mld-fx-side">
      <fieldset aria-label={copy.side.tabs} className="mld-fx-abas">
        <button
          type="button"
          className="mld-fx-aba"
          aria-pressed={kit.aba === 'peca'}
          onClick={() => kit.setAba('peca')}
        >
          {copy.side.piece}
        </button>
        <button
          type="button"
          className="mld-fx-aba"
          aria-pressed={kit.aba === 'partes'}
          onClick={() => kit.setAba('partes')}
        >
          {copy.side.parts(parts.length)}
        </button>
      </fieldset>
      {kit.aba === 'peca' ? (
        <PiecePanel kit={kit} looking={looking} />
      ) : (
        <PartsPanel kit={kit} document={document} />
      )}
    </aside>
  )
}

function PiecePanel({ kit, looking }: { kit: ConstrutorScene; looking: boolean }): JSX.Element {
  const boneco = kit.bonecoSel
  const chosen = boneco || !!kit.piece
  const title = boneco
    ? copy.stage.boneco
    : kit.groupChosen
      ? nomeDoGrupo(kit.groupChosen.name)
      : (kit.piece?.name ?? copy.side.none)
  const onde = boneco
    ? kit.bonecoState
      ? construtorFaixa(kit.bonecoState.bounds, kit.half).texto
      : null
    : kit.faixa && kit.place
      ? copy.side.where(
          kit.faixa.texto,
          kit.place.bounds.min[1] / 2,
          kit.groupChosen
            ? null
            : kit.place.supports.length === 1
              ? deNome(kit.nodeName(kit.place.supports[0]!))
              : kit.place.supports.length > 1
                ? `de ${kit.place.supports.length} peças`
                : null,
        )
      : null
  // Na aula, a Cor some quando a professora não liberou cor, e Mover, Tamanho e Girar quando não
  // liberou as peças (`model.pieces`), como o trilho (nunca aparecem com cadeado). O boneco não é
  // peça do modelo: anda sempre.
  const aula = useMoldaFaixaPode()
  const jeitos: readonly ConstrutorJeito[] = boneco
    ? ['mover']
    : CONSTRUTOR_JEITOS.filter((id) => (id === 'cor' ? aula.cor : aula.pecas))
  const jeito: ConstrutorJeito | null = jeitos.includes(kit.jeito) ? kit.jeito : (jeitos[0] ?? null)
  return (
    // No Olhar a coluna fica apagada e fora do toque (as peças estão paradas).
    <div className="mld-fx-peca" inert={looking || undefined} data-locked={looking || undefined}>
      <div className="mld-fx-piece">
        <span className="mld-fx-piece__tile" aria-hidden="true">
          <span
            className="mld-fx-piece__swatch mld-fx-piece__swatch--barra"
            style={{ background: boneco ? '#46536E' : (kit.swatch ?? 'transparent') }}
          />
        </span>
        <div className="mld-fx-piece__text">
          {kit.editingName ? (
            <form
              className="mld-fx-nome"
              onSubmit={(event) => {
                event.preventDefault()
                kit.confirmRename()
              }}
            >
              <label className="mld-fx-nome__campo">
                <span className="sr-only">{copy.side.nameLabel}</span>
                <input
                  type="text"
                  name="pieceName"
                  value={kit.draft}
                  maxLength={18}
                  // biome-ignore lint/a11y/noAutofocus: o nome da peça nova pede o teclado na hora
                  autoFocus
                  onChange={(event) => kit.setDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape') {
                      event.preventDefault()
                      kit.cancelRename()
                    }
                  }}
                />
              </label>
              <button type="submit" className="mld-fx-mini">
                {copy.side.ok}
              </button>
            </form>
          ) : (
            <span className="mld-fx-nome">
              <h2 className="mld-fx-piece__name">{title}</h2>
              {chosen && !boneco ? (
                <button
                  type="button"
                  className="mld-fx-lapis"
                  aria-label={copy.side.rename}
                  onClick={kit.startRename}
                >
                  <Line d={ICON.pencil} size={18} />
                </button>
              ) : null}
            </span>
          )}
          {onde ? <p className="mld-fx-piece__onde">{onde}</p> : null}
        </div>
      </div>
      {!boneco && kit.piece && kit.parentGroup ? (
        <fieldset aria-label={copy.side.target} className="mld-fx-alvos">
          <button
            type="button"
            className="mld-fx-alvo"
            aria-pressed={kit.alvo === 'peca'}
            onClick={() => kit.pickTarget('peca')}
          >
            {copy.side.only(kit.piece.name)}
          </button>
          <button
            type="button"
            className="mld-fx-alvo"
            aria-pressed={kit.alvo === 'grupo'}
            onClick={() => kit.pickTarget('grupo')}
          >
            {copy.side.group(nomeDoGrupo(kit.parentGroup.name))}
          </button>
        </fieldset>
      ) : null}
      {chosen ? (
        <>
          {jeitos.length ? (
            <fieldset aria-label={copy.side.ways} className="mld-fx-jeitos mld-fx-jeitos--4">
              {jeitos.map((entry) => (
                <button
                  key={entry}
                  type="button"
                  className="mld-fx-jeito"
                  aria-pressed={jeito === entry}
                  onClick={() => kit.pickJeito(entry)}
                >
                  <Line d={ICON[entry]} />
                  {copy.side.way[entry]}
                </button>
              ))}
            </fieldset>
          ) : null}
          {jeito ? (
            <div className="mld-fx-jeito-area">
              {jeito === 'mover' ? (
                <MapaDasCasas kit={kit} />
              ) : jeito === 'tamanho' ? (
                <div className="mld-fx-tamanho">
                  {kit.medidas.map((medida) => (
                    <Medida key={medida.id} kit={kit} medida={medida} />
                  ))}
                  {kit.medidas.length ? (
                    <span className="mld-fx-nota">{copy.side.sizeNote}</span>
                  ) : null}
                  <div className="mld-fx-grade2">
                    <Acao onClick={() => kit.scaleAll(0.5)}>{copy.side.halve}</Acao>
                    <Acao onClick={() => kit.scaleAll(2)}>{copy.side.double}</Acao>
                  </div>
                  <span className="mld-fx-nota">{copy.side.allNote}</span>
                </div>
              ) : jeito === 'girar' ? (
                <div className="mld-fx-tamanho">
                  <span className="mld-fx-nota">{copy.side.spinNote}</span>
                  <div className="mld-fx-giros">
                    {(
                      [
                        ['↺', '¼', copy.side.spins.quarterLeft, 2],
                        ['↻', '¼', copy.side.spins.quarterRight, -2],
                        ['↺', '⅛', copy.side.spins.eighthLeft, 1],
                        ['↻', '⅛', copy.side.spins.eighthRight, -1],
                      ] as const
                    ).map(([seta, fracao, label, eighths]) => (
                      <Acao key={label} label={label} onClick={() => kit.spin(eighths)}>
                        <span aria-hidden="true">{seta}</span>
                        <span aria-hidden="true">{fracao}</span>
                      </Acao>
                    ))}
                  </div>
                  {kit.groupChosen ? null : (
                    <>
                      <span className="mld-fx-nota">{copy.side.tip}</span>
                      <div className="mld-fx-grade2">
                        <Acao onClick={() => kit.tip(true)}>{copy.side.lay}</Acao>
                        <Acao onClick={() => kit.tip(false)}>{copy.side.stand}</Acao>
                      </div>
                    </>
                  )}
                  <span className="mld-fx-nota mld-fx-nota--frente">
                    <span className="mld-fx-setinha" aria-hidden="true" />
                    {copy.side.front}
                  </span>
                </div>
              ) : (
                <fieldset aria-label={copy.side.colors} className="mld-fx-cores">
                  {kit.colors.map((entry) => (
                    <button
                      key={entry.hex}
                      type="button"
                      aria-label={entry.name}
                      aria-pressed={kit.swatch === swatchOf(entry.hex)}
                      className="mld-fx-cor"
                      style={{ background: entry.hex }}
                      onClick={() => kit.paint(entry.hex, entry.name)}
                    />
                  ))}
                </fieldset>
              )}
            </div>
          ) : null}
          {boneco || !aula.pecas ? null : (
            <div className="mld-fx-acoes3">
              <Acao onClick={kit.copy}>
                <FaiscaIcon.copy />
                {copy.side.copy}
              </Acao>
              {kit.groupChosen ? (
                <span />
              ) : (
                <Acao onClick={kit.toggleGroup}>
                  {kit.parentGroup
                    ? copy.side.groupOut
                    : kit.firstGroup
                      ? copy.side.groupIn(nomeDoGrupo(kit.firstGroup.name))
                      : copy.side.groupNew}
                </Acao>
              )}
              <Acao onClick={kit.remove} className="mld-fx-acao--tirar">
                <FaiscaIcon.remove />
                {copy.side.remove}
              </Acao>
            </div>
          )}
        </>
      ) : null}
    </div>
  )
}

/** O `rgb(r g b)` que o `faiscaSwatchOf` devolve para uma cor `#rrggbb`. */
function swatchOf(hex: string): string {
  const value = Number.parseInt(hex.slice(1), 16)
  return `rgb(${(value >> 16) & 0xff} ${(value >> 8) & 0xff} ${value & 0xff})`
}

function PartsPanel({
  kit,
  document,
}: {
  kit: ConstrutorScene
  document: MoldaSceneDocument
}): JSX.Element {
  const groups = document.nodes.filter((node) => node.kind === 'group')
  const loose = document.nodes.filter(
    (node) => node.kind === 'mesh' && !groups.some((group) => group.id === node.parentId),
  )
  const row = (node: MoldaSceneDocument['nodes'][number], inner: boolean) => {
    const active = kit.pieceId === node.id && kit.alvo === 'peca'
    return (
      <li
        key={node.id}
        className="mld-fx-parte"
        data-dentro={inner || undefined}
        data-on={active || undefined}
      >
        <button
          type="button"
          className="mld-fx-parte__nome"
          aria-pressed={active}
          data-escondida={node.hidden || undefined}
          onClick={() => kit.pickPart(node.id)}
        >
          <span
            className="mld-fx-parte__cor"
            style={{ background: faiscaSwatchOf(document, node.id) ?? '#C4D5EA' }}
          />
          <b>{node.name}</b>
        </button>
        <button
          type="button"
          className="mld-fx-parte__botao"
          aria-label={node.hidden ? copy.side.show(node.name) : copy.side.hide(node.name)}
          aria-pressed={node.hidden}
          onClick={() => kit.flag(node.id, 'hidden')}
        >
          <Line d={node.hidden ? ICON.eyeOff : ICON.eye} size={18} />
        </button>
        <button
          type="button"
          className="mld-fx-parte__botao"
          aria-label={node.locked ? copy.side.unlock(node.name) : copy.side.lock(node.name)}
          aria-pressed={node.locked}
          data-travada={node.locked || undefined}
          onClick={() => kit.flag(node.id, 'locked')}
        >
          <Line d={node.locked ? ICON.lock : ICON.unlock} size={18} />
        </button>
      </li>
    )
  }
  return (
    <div className="mld-fx-partes">
      <span className="mld-fx-nota">{copy.side.partsNote}</span>
      <ul className="mld-fx-partes__lista">
        {groups.map((group) => (
          <li key={group.id} className="mld-fx-partes__grupo">
            <button
              type="button"
              className="mld-fx-parte mld-fx-parte__nome"
              aria-pressed={kit.groupChosen?.id === group.id}
              onClick={() => kit.pickPart(group.id)}
            >
              <b>{copy.side.groupRow(group.name)}</b>
            </button>
            <ul className="mld-fx-partes__lista">
              {document.nodes
                .filter((node) => node.parentId === group.id && node.kind === 'mesh')
                .map((node) => row(node, true))}
            </ul>
          </li>
        ))}
        {loose.map((node) => row(node, false))}
        {kit.boneco ? (
          <li className="mld-fx-parte">
            <button
              type="button"
              className="mld-fx-parte__nome"
              aria-pressed={kit.bonecoSel}
              onClick={kit.pickBoneco}
            >
              <span className="mld-fx-parte__cor" style={{ background: '#46536E' }} />
              <b>{copy.side.bonecoRow}</b>
            </button>
          </li>
        ) : null}
      </ul>
    </div>
  )
}

function Carta({
  label,
  title,
  className,
  children,
  onClose,
  extra,
}: {
  label: string
  title: string
  className: string
  children: ReactNode
  onClose(): void
  extra?: ReactNode
}): JSX.Element {
  return (
    <section role="dialog" aria-label={label} className={`mld-fx-carta2 ${className}`}>
      <div className="mld-fx-carta2__alto">
        <b className="mld-fx-carta2__titulo">{title}</b>
        {extra}
        <button type="button" className="mld-fx-mini" onClick={onClose}>
          {copy.supports.close}
        </button>
      </div>
      {children}
    </section>
  )
}

function Switch({
  name,
  text,
  on,
  onToggle,
}: {
  name: string
  text: string
  on: boolean
  onToggle(): void
}): JSX.Element {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      className="mld-fx-switch"
      onClick={onToggle}
    >
      <span className="mld-fx-switch__texto">
        <b>{name}</b>
        <span className="mld-fx-sub">{text}</span>
      </span>
      <span className="mld-fx-switch__trilho" aria-hidden="true" />
    </button>
  )
}

const horaDe = (time: number) => {
  const date = new Date(time)
  const hora = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
  const today = new Date()
  return date.toDateString() === today.toDateString()
    ? copy.versions.today(hora)
    : `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}, ${hora}`
}

/** As cartas da barra: Apoios, Plano, Versões e Conferir (uma por vez). */
export function ConstrutorDialogs({
  kit,
  name,
  platformSupports,
}: {
  kit: ConstrutorScene
  name: string
  /** Os apoios de uso da plataforma (letras grandes, menos movimento, Ouvir). */
  platformSupports?: ReactNode
}): JSX.Element | null {
  // Na aula, baixar o arquivo e a imagem só com `files.export` liberado.
  const { arquivos } = useMoldaFaixaPode()
  if (kit.dialog === 'apoios')
    return (
      <Carta
        label={copy.supports.title}
        title={copy.supports.title}
        className="mld-fx-carta2--apoios"
        onClose={kit.closeDialog}
      >
        <Switch
          name={copy.supports.predict}
          text={copy.supports.predictText}
          on={kit.prever}
          onToggle={() => kit.setPrever(!kit.prever)}
        />
        <Switch
          name={copy.supports.two}
          text={copy.supports.twoText}
          on={kit.dois}
          onToggle={() => kit.setDois(!kit.dois)}
        />
        {platformSupports ? (
          <div className="mld-fx-carta2__plataforma">
            <span className="mld-fx-nota">{copy.supports.platform}</span>
            {platformSupports}
          </div>
        ) : null}
      </Carta>
    )
  if (kit.dialog === 'plano')
    return (
      <Carta
        label={copy.plan.region}
        title={copy.plan.title(name)}
        className="mld-fx-carta2--plano"
        onClose={kit.closeDialog}
        extra={kit.planFromHost ? <span className="mld-fx-selo">{copy.plan.fromPensa}</span> : null}
      >
        <div className="mld-fx-plano">
          {copy.plan.columns.map((coluna, index) => {
            const itens = kit.plano.filter((item) => item.coluna === index)
            const proxima = copy.plan.columns[(index + 1) % 3]!.toLowerCase()
            return (
              <section
                key={coluna}
                aria-label={coluna}
                className="mld-fx-plano__coluna"
                data-coluna={index}
              >
                <b className="mld-fx-plano__titulo">
                  <span className="mld-fx-plano__ponto" aria-hidden="true" />
                  {coluna} · {itens.length}
                </b>
                {itens.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="mld-fx-plano__item"
                    aria-label={copy.plan.item(item.nome, coluna, proxima)}
                    onClick={() => kit.advancePart(item.id)}
                  >
                    <b>{item.nome}</b>
                    <span className="mld-fx-sub">{copy.plan.next(proxima)}</span>
                  </button>
                ))}
              </section>
            )
          })}
        </div>
        {kit.planFromHost ? null : (
          <form
            className="mld-fx-linha"
            onSubmit={(event) => {
              event.preventDefault()
              kit.addPart()
            }}
          >
            <label className="mld-fx-campo">
              <span className="sr-only">{copy.plan.newLabel}</span>
              <input
                type="text"
                name="planItem"
                value={kit.parteNova}
                maxLength={60}
                placeholder={copy.plan.empty}
                onChange={(event) => kit.setParteNova(event.target.value)}
              />
            </label>
            <button type="submit" className="mld-fx-azul">
              {copy.plan.add}
            </button>
          </form>
        )}
      </Carta>
    )
  if (kit.dialog === 'versoes')
    return (
      <Carta
        label={copy.versions.title}
        title={copy.versions.title}
        className="mld-fx-carta2--versoes"
        onClose={kit.closeDialog}
        extra={
          <span className="mld-fx-nota">
            {copy.versions.count(kit.versions.length, CREATION_VERSION_LIMITS.max)}
          </span>
        }
      >
        <ul className="mld-fx-versoes">
          {kit.versions.map((version) => (
            <li key={version.id} className="mld-fx-versao">
              <span className="mld-fx-versao__texto">
                <b>{version.name}</b>
                <span className="mld-fx-sub">{horaDe(version.createdAt)}</span>
              </span>
              <button
                type="button"
                className="mld-fx-mini"
                aria-label={copy.versions.backLabel(version.name)}
                onClick={() => kit.restoreVersion(version.id)}
              >
                {copy.versions.back}
              </button>
            </li>
          ))}
        </ul>
        <form
          className="mld-fx-linha"
          onSubmit={(event) => {
            event.preventDefault()
            kit.saveVersion()
          }}
        >
          <label className="mld-fx-campo">
            <span className="sr-only">{copy.versions.nameLabel}</span>
            <input
              type="text"
              name="versionName"
              value={kit.versionName}
              maxLength={CREATION_VERSION_LIMITS.nameMax}
              onChange={(event) => kit.setVersionName(event.target.value)}
            />
          </label>
          <button type="submit" className="mld-fx-azul">
            {copy.versions.save}
          </button>
        </form>
        <span className="mld-fx-nota">{copy.versions.note}</span>
        {arquivos ? (
          <div className="mld-fx-grade2">
            <Acao onClick={kit.makeImage}>
              <Line d={ICON.image} />
              {copy.versions.image}
            </Acao>
            <Acao onClick={kit.downloadFile}>
              <Line d={ICON.download} />
              {copy.versions.file}
            </Acao>
          </div>
        ) : null}
      </Carta>
    )
  if (kit.dialog === 'conferir') {
    const feitos = kit.checks.filter((check) => check.ok).length
    const all = feitos === kit.checks.length
    return (
      <Carta
        label={copy.bar.check}
        title={copy.check.title(name)}
        className="mld-fx-carta2--conferir"
        onClose={kit.closeDialog}
      >
        <ul className="mld-fx-checks">
          {kit.checks.map((check) => (
            <li
              key={check.id}
              className="mld-fx-check"
              data-ok={check.ok || undefined}
              data-check={check.id}
            >
              <span
                role="img"
                aria-label={check.ok ? copy.check.done : copy.check.missing}
                className="mld-fx-check__caixa"
              >
                {check.ok ? <FaiscaIcon.check /> : null}
              </span>
              <span className="mld-fx-check__texto">
                <b>{check.texto}</b>
                <span className="mld-fx-sub">{check.nota}</span>
              </span>
            </li>
          ))}
        </ul>
        <span className="mld-fx-pronto" data-ok={all || undefined}>
          {all ? copy.check.all : copy.check.left(kit.checks.length - feitos, kit.checks.length)}
        </span>
      </Carta>
    )
  }
  return null
}
