/**
 * As partes da tela do Molda do Construtor (17/12/2026, prancha 3 do canvas do Construtor) que só
 * desenham: os botões da barra (Plano, Versões, Apoios e Conferir), o Mexer e Olhar com as vistas,
 * os apoios do palco (2 vistas, Boneco e Medir), a carta do Prever, o desenho 2D das "2 vistas", a
 * coluna (Peça escolhida e Partes) e as cartas de Apoios, Plano, Versões e Conferir. Quem decide é
 * o `useConstrutorScene`; a casca é a `FaiscaSceneWorkshop` com `band="construtor"`.
 */

import { CREATION_VERSION_LIMITS } from '@sistemazero/core/creations/named-versions'
import { ApoiosDaFerramenta } from '@sistemazero/ui/creator-presentation-controls'
import {
  Ajuste,
  Ajustes,
  Botao,
  Campo,
  CoresDaFerramenta,
  LadoDaFerramenta,
  type PaineisDaBarra,
  PainelDaFerramenta,
  Selo,
} from '@sistemazero/ui/kids'
import { ArrowRight, Layers, RotateCcw, RotateCw } from 'lucide-react'
import type { JSX, ReactNode } from 'react'
import { CONSTRUTOR_SCENE_COPY, deNome, meioEmMeio, oNome } from '../../../../core/faiscaSceneCopy'
import { letraDaLinha } from '../../../../scene/casasDaMesa'
import type { MoldaSceneDocument } from '../../../../scene/document'
import { LinhaDaParte, Passo, PecaEscolhida } from '../PecaDoModelo'
import { SeloDoEstado } from '../SeloDoEstado'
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

/** Os botões da barra que abrem um painel. */
export const paineisDoConstrutor = (kit: ConstrutorScene): PaineisDaBarra => ({
  ids: ['plano', 'versoes', 'conferir', 'apoios'],
  aberto: kit.dialog,
  trocar: kit.openDialog,
})

/** O alto do palco: Mexer | Olhar, as quatro vistas e os apoios (2 vistas, Boneco e Medir). */
export function ConstrutorLookBar({
  kit,
  looking,
  view,
}: {
  kit: ConstrutorScene
  looking: boolean
  view: (typeof CONSTRUTOR_VIEWS)[number]
}): JSX.Element {
  const apoios: Array<[string, string, boolean, () => void]> = [
    [copy.stage.two, ICON.two, kit.dois, kit.toggleDois],
    [copy.stage.boneco, ICON.boneco, kit.boneco, kit.toggleBoneco],
    [copy.stage.measure, ICON.measure, kit.medir, kit.toggleMedir],
  ]
  return (
    <div className="mld-alto">
      <Ajustes nome={copy.look.group} juntos>
        <Ajuste escolhido={!looking} onClick={() => kit.changeMode(false)}>
          <FaiscaIcon.hand />
          {copy.look.move}
        </Ajuste>
        <Ajuste escolhido={looking} onClick={() => kit.changeMode(true)}>
          <FaiscaIcon.eye />
          {copy.look.look}
        </Ajuste>
      </Ajustes>
      <Ajustes nome={copy.look.views} colunas="linha">
        {CONSTRUTOR_VIEWS.map((entry) => (
          <Ajuste key={entry} escolhido={view === entry} onClick={() => kit.pickView(entry)}>
            {copy.look.view[entry]}
          </Ajuste>
        ))}
      </Ajustes>
      {looking && view === 'mesa' ? (
        <Ajuste onClick={kit.turnTable}>
          <Line d={ICON.girar} />
          {copy.look.turn}
        </Ajuste>
      ) : null}
      <span className="mld-cresce" />
      <Ajustes nome={copy.stage.supports} colunas="linha">
        {apoios.map(([name, d, on, toggle]) => (
          <Ajuste key={name} escolhido={on} onClick={toggle}>
            <Line d={d} size={22} />
            {name}
          </Ajuste>
        ))}
      </Ajustes>
    </div>
  )
}

/** Por cima do palco: o aviso do Olhar e a carta do Prever. */
export function ConstrutorStageLayer({
  kit,
  looking,
}: {
  kit: ConstrutorScene
  looking: boolean
}): JSX.Element {
  return (
    <>
      {looking ? (
        <Selo tipo="agora" className="mld-fx-olhando">
          {copy.look.looking}
        </Selo>
      ) : null}
      {kit.pendente ? (
        <fieldset aria-label={copy.predict.region} className="mld-fx-prever">
          <span className="mld-fx-prever__alto">
            <Selo tipo="novo">{copy.predict.tag}</Selo>
            <b>{kit.pendente.pergunta}</b>
          </span>
          {kit.pendente.opcoes.map((opcao) => (
            <Ajuste key={opcao.id} onClick={() => kit.answer(opcao.id)}>
              {opcao.nome}
            </Ajuste>
          ))}
          <Ajuste onClick={() => kit.answer(null)}>{copy.predict.skip}</Ajuste>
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
    <Passo
      nome={nome}
      desenho={<Line d={MEDIDA_ICON[medida.id]} size={22} />}
      valor={meioEmMeio(medida.size / 2)}
      menos={copy.side.less(nome)}
      mais={copy.side.more(nome)}
      onMudar={(aumenta) => kit.resize(medida.id, aumenta)}
    />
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
    <div className="kz-pedaco">
      <span className="kz-apoio">{copy.side.mapHint(quem)}</span>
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
  children,
}: {
  kit: ConstrutorScene
  looking: boolean
  document: MoldaSceneDocument
  /** O Zappy, no fim da coluna. */
  children: ReactNode
}): JSX.Element {
  const parts = document.nodes.filter((node) => node.kind === 'mesh')
  return (
    <LadoDaFerramenta rotulo={copy.side.piece}>
      <Ajustes nome={copy.side.tabs} juntos>
        <Ajuste escolhido={kit.aba === 'peca'} onClick={() => kit.setAba('peca')}>
          {copy.side.piece}
        </Ajuste>
        <Ajuste escolhido={kit.aba === 'partes'} onClick={() => kit.setAba('partes')}>
          {copy.side.parts(parts.length)}
        </Ajuste>
      </Ajustes>
      {kit.aba === 'peca' ? (
        <PiecePanel kit={kit} looking={looking} />
      ) : (
        <PartsPanel kit={kit} document={document} />
      )}
      {children}
    </LadoDaFerramenta>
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
    <div className="kz-pedaco" inert={looking || undefined} data-locked={looking || undefined}>
      <PecaEscolhida
        cor={boneco ? '#46536E' : (kit.swatch ?? null)}
        nome={title}
        onde={onde}
        mudarNome={
          chosen && !boneco
            ? {
                rotulo: copy.side.rename,
                campo: copy.side.nameLabel,
                guardar: copy.side.ok,
                aberto: kit.editingName,
                valor: kit.draft,
                limite: 18,
                abrir: kit.startRename,
                escrever: kit.setDraft,
                confirmar: kit.confirmRename,
                desistir: kit.cancelRename,
              }
            : undefined
        }
      />
      {!boneco && kit.piece && kit.parentGroup ? (
        <Ajustes nome={copy.side.target} colunas="linha">
          <Ajuste escolhido={kit.alvo === 'peca'} onClick={() => kit.pickTarget('peca')}>
            {copy.side.only(kit.piece.name)}
          </Ajuste>
          <Ajuste escolhido={kit.alvo === 'grupo'} onClick={() => kit.pickTarget('grupo')}>
            {copy.side.group(nomeDoGrupo(kit.parentGroup.name))}
          </Ajuste>
        </Ajustes>
      ) : null}
      {chosen ? (
        <>
          {jeitos.length ? (
            <Ajustes nome={copy.side.ways} colunas={4}>
              {jeitos.map((entry) => (
                <Ajuste
                  key={entry}
                  escolhido={jeito === entry}
                  onClick={() => kit.pickJeito(entry)}
                >
                  <Line d={ICON[entry]} />
                  {copy.side.way[entry]}
                </Ajuste>
              ))}
            </Ajustes>
          ) : null}
          {jeito ? (
            <div className="kz-pedaco">
              {jeito === 'mover' ? (
                <MapaDasCasas kit={kit} />
              ) : jeito === 'tamanho' ? (
                <div className="kz-pedaco">
                  {kit.medidas.map((medida) => (
                    <Medida key={medida.id} kit={kit} medida={medida} />
                  ))}
                  {kit.medidas.length ? (
                    <span className="kz-apoio">{copy.side.sizeNote}</span>
                  ) : null}
                  <Ajustes colunas={2}>
                    <Ajuste onClick={() => kit.scaleAll(0.5)}>{copy.side.halve}</Ajuste>
                    <Ajuste onClick={() => kit.scaleAll(2)}>{copy.side.double}</Ajuste>
                  </Ajustes>
                  <span className="kz-apoio">{copy.side.allNote}</span>
                </div>
              ) : jeito === 'girar' ? (
                <div className="kz-pedaco">
                  <span className="kz-apoio">{copy.side.spinNote}</span>
                  <Ajustes colunas={2}>
                    {(
                      [
                        [RotateCcw, '¼', copy.side.spins.quarterLeft, 2],
                        [RotateCw, '¼', copy.side.spins.quarterRight, -2],
                        [RotateCcw, '⅛', copy.side.spins.eighthLeft, 1],
                        [RotateCw, '⅛', copy.side.spins.eighthRight, -1],
                      ] as const
                    ).map(([Seta, fracao, label, eighths]) => (
                      <Ajuste key={label} aria-label={label} onClick={() => kit.spin(eighths)}>
                        <Seta aria-hidden />
                        <span aria-hidden="true">{fracao}</span>
                      </Ajuste>
                    ))}
                  </Ajustes>
                  {kit.groupChosen ? null : (
                    <>
                      <span className="kz-apoio">{copy.side.tip}</span>
                      <Ajustes colunas={2}>
                        <Ajuste onClick={() => kit.tip(true)}>{copy.side.lay}</Ajuste>
                        <Ajuste onClick={() => kit.tip(false)}>{copy.side.stand}</Ajuste>
                      </Ajustes>
                    </>
                  )}
                  <span className="kz-apoio mld-frente">
                    <ArrowRight aria-hidden />
                    {copy.side.front}
                  </span>
                </div>
              ) : (
                <CoresDaFerramenta
                  nome={copy.side.colors}
                  colunas={4}
                  cores={kit.colors.map((entry) => ({
                    id: entry.hex,
                    nome: entry.name,
                    hex: entry.hex,
                  }))}
                  escolhida={
                    kit.colors.find((entry) => kit.swatch === swatchOf(entry.hex))?.hex ?? null
                  }
                  onCor={(hex) => {
                    const cor = kit.colors.find((entry) => entry.hex === hex)
                    if (cor) kit.paint(cor.hex, cor.name)
                  }}
                />
              )}
            </div>
          ) : null}
          {boneco || !aula.pecas ? null : (
            <Ajustes colunas={2}>
              <Ajuste onClick={kit.copy}>
                <FaiscaIcon.copy />
                {copy.side.copy}
              </Ajuste>
              {kit.groupChosen ? null : (
                <Ajuste desenho={<Layers aria-hidden />} onClick={kit.toggleGroup}>
                  {kit.parentGroup
                    ? copy.side.groupOut
                    : kit.firstGroup
                      ? copy.side.groupIn(nomeDoGrupo(kit.firstGroup.name))
                      : copy.side.groupNew}
                </Ajuste>
              )}
              <Ajuste onClick={kit.remove} tirar>
                <FaiscaIcon.remove />
                {copy.side.remove}
              </Ajuste>
            </Ajustes>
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
  const row = (node: MoldaSceneDocument['nodes'][number], inner: boolean) => (
    <li key={node.id}>
      <LinhaDaParte
        nome={node.name}
        cor={faiscaSwatchOf(document, node.id) ?? '#C4D5EA'}
        escolhida={kit.pieceId === node.id && kit.alvo === 'peca'}
        dentro={inner}
        escondida={node.hidden}
        travada={node.locked}
        esconder={{
          rotulo: node.hidden ? copy.side.show(node.name) : copy.side.hide(node.name),
          onClick: () => kit.flag(node.id, 'hidden'),
        }}
        travar={{
          rotulo: node.locked ? copy.side.unlock(node.name) : copy.side.lock(node.name),
          onClick: () => kit.flag(node.id, 'locked'),
        }}
        onEscolher={() => kit.pickPart(node.id)}
      />
    </li>
  )
  return (
    <div className="kz-pedaco">
      <span className="kz-apoio">{copy.side.partsNote}</span>
      <ul className="mld-lista">
        {groups.map((group) => (
          <li key={group.id}>
            <LinhaDaParte
              nome={copy.side.groupRow(group.name)}
              escolhida={kit.groupChosen?.id === group.id}
              onEscolher={() => kit.pickPart(group.id)}
            />
            <ul className="mld-lista">
              {document.nodes
                .filter((node) => node.parentId === group.id && node.kind === 'mesh')
                .map((node) => row(node, true))}
            </ul>
          </li>
        ))}
        {loose.map((node) => row(node, false))}
        {kit.boneco ? (
          <li>
            <LinhaDaParte
              nome={copy.side.bonecoRow}
              cor="#46536E"
              escolhida={kit.bonecoSel}
              onEscolher={kit.pickBoneco}
            />
          </li>
        ) : null}
      </ul>
    </div>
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
}: {
  kit: ConstrutorScene
  name: string
}): JSX.Element | null {
  // Na aula, baixar o arquivo e a imagem só com `files.export` liberado.
  const { arquivos } = useMoldaFaixaPode()
  if (kit.dialog === 'apoios')
    return (
      <PainelDaFerramenta titulo={copy.supports.title} onFechar={kit.closeDialog}>
        <ApoiosDaFerramenta
          apoios={[
            {
              id: 'prever',
              nome: copy.supports.predict,
              frase: copy.supports.predictText,
              ligado: kit.prever,
              trocar: () => kit.setPrever(!kit.prever),
            },
            {
              id: 'dois',
              nome: copy.supports.two,
              frase: copy.supports.twoText,
              ligado: kit.dois,
              trocar: () => kit.setDois(!kit.dois),
            },
          ]}
        />
      </PainelDaFerramenta>
    )
  if (kit.dialog === 'plano')
    return (
      <PainelDaFerramenta
        titulo={copy.plan.title(name)}
        largo
        onFechar={kit.closeDialog}
        selo={kit.planFromHost ? <Selo>{copy.plan.fromPensa}</Selo> : null}
      >
        <div className="mld-plano">
          {copy.plan.columns.map((coluna, index) => {
            const itens = kit.plano.filter((item) => item.coluna === index)
            const proxima = copy.plan.columns[(index + 1) % 3]!.toLowerCase()
            return (
              <section key={coluna} aria-label={coluna} className="kz-pedaco" data-coluna={index}>
                <b className="kz-nome">
                  <span className="mld-plano__ponto" aria-hidden="true" />
                  {coluna} · {itens.length}
                </b>
                {itens.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="kz-ajuste mld-plano__item"
                    aria-label={copy.plan.item(item.nome, coluna, proxima)}
                    onClick={() => kit.advancePart(item.id)}
                  >
                    <b>{item.nome}</b>
                    <span className="kz-apoio">{copy.plan.next(proxima)}</span>
                  </button>
                ))}
              </section>
            )
          })}
        </div>
        {kit.planFromHost ? null : (
          <form
            className="kz-linha"
            onSubmit={(event) => {
              event.preventDefault()
              kit.addPart()
            }}
          >
            <Campo
              rotulo={copy.plan.newLabel}
              name="planItem"
              value={kit.parteNova}
              maxLength={60}
              placeholder={copy.plan.empty}
              onChange={(event) => kit.setParteNova(event.target.value)}
            />
            <Botao type="submit" papel="projeto">
              {copy.plan.add}
            </Botao>
          </form>
        )}
      </PainelDaFerramenta>
    )
  if (kit.dialog === 'versoes')
    return (
      <PainelDaFerramenta
        titulo={copy.versions.title}
        onFechar={kit.closeDialog}
        selo={
          <span className="kz-apoio">
            {copy.versions.count(kit.versions.length, CREATION_VERSION_LIMITS.max)}
          </span>
        }
      >
        <ul className="mld-lista">
          {kit.versions.map((version) => (
            <li key={version.id} className="mld-item">
              <span className="mld-cresce">
                <b>{version.name}</b>
                <span className="kz-apoio">{horaDe(version.createdAt)}</span>
              </span>
              <Ajuste
                aria-label={copy.versions.backLabel(version.name)}
                onClick={() => kit.restoreVersion(version.id)}
              >
                {copy.versions.back}
              </Ajuste>
            </li>
          ))}
        </ul>
        <form
          className="kz-linha"
          onSubmit={(event) => {
            event.preventDefault()
            kit.saveVersion()
          }}
        >
          <Campo
            rotulo={copy.versions.nameLabel}
            name="versionName"
            value={kit.versionName}
            maxLength={CREATION_VERSION_LIMITS.nameMax}
            onChange={(event) => kit.setVersionName(event.target.value)}
          />
          <Botao type="submit" papel="projeto">
            {copy.versions.save}
          </Botao>
        </form>
        <span className="kz-apoio">{copy.versions.note}</span>
        {arquivos ? (
          <Ajustes colunas={2}>
            <Ajuste onClick={kit.makeImage}>
              <Line d={ICON.image} />
              {copy.versions.image}
            </Ajuste>
            <Ajuste onClick={kit.downloadFile}>
              <Line d={ICON.download} />
              {copy.versions.file}
            </Ajuste>
          </Ajustes>
        ) : null}
      </PainelDaFerramenta>
    )
  if (kit.dialog === 'conferir') {
    const feitos = kit.checks.filter((check) => check.ok).length
    const all = feitos === kit.checks.length
    return (
      <PainelDaFerramenta titulo={copy.check.title(name)} onFechar={kit.closeDialog}>
        <ul className="mld-lista">
          {kit.checks.map((check) => (
            <li
              key={check.id}
              className="mld-item"
              data-ok={check.ok || undefined}
              data-check={check.id}
            >
              <span className="mld-cresce">
                <b>{check.texto}</b>
                <span className="kz-apoio">{check.nota}</span>
              </span>
              <SeloDoEstado estado={check.ok ? 'passou' : 'hipotese'}>
                {check.ok ? copy.check.done : copy.check.missing}
              </SeloDoEstado>
            </li>
          ))}
        </ul>
        <span className="kz-nome">
          {all ? copy.check.all : copy.check.left(kit.checks.length - feitos, kit.checks.length)}
        </span>
      </PainelDaFerramenta>
    )
  }
  return null
}
