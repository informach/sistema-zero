/**
 * As partes da tela do Molda do Inventor (17/12/2026, prancha 3 do canvas "Pinta e Molda para o
 * Inventor") que só desenham: os botões da barra (Plano, Versões, Registro, Arquivo e Apoios), a
 * barra do palco (Montar | Pintar | Animar | Conferir no jogo, Esboço e Robô ao lado), a barra de
 * vistas embaixo do palco (ou a Câmera do jogo), o que fica por cima do 3D (os nomes das 4 vistas
 * e o esboço do Pinta), a coluna de cada tarefa, os painéis e o rodapé com o Zappy e os atalhos.
 * Quem decide é o `useInventorScene`; a casca é a `FaiscaSceneWorkshop` com `band="inventor"`.
 */
import { CREATION_VERSION_LIMITS } from '@sistemazero/core/creations/named-versions'
import { MOLDA_TOOL_NAMES } from '@sistemazero/core/creator-tools/tool-names'
import { type JSX, type ReactNode, useState } from 'react'
import {
  INVENTOR_SCENE_COPY,
  type InventorTarefaId,
  meioEmMeio,
} from '../../../../core/faiscaSceneCopy'
import type { MoldaSceneDocument } from '../../../../scene/document'
import type { SceneViewportFactory } from '../../../../viewport/sceneViewportTypes'
import type { MoldaPlatformListen, MoldaVoiceInput } from '../../../appContext'
import { type RestoreSceneProject, SceneProjectRestore } from '../SceneProjectRestore'
import { construtorDesenho } from './construtorScene'
import { FAISCA_ZAPPY_SRC, FaiscaListen } from './FaiscaZappy'
import { faiscaSwatchOf } from './faiscaScene'
import { type MoldaFaixaPode, useMoldaFaixaPode } from './faixaNaAula'
import {
  INVENTOR_APOIOS,
  INVENTOR_CAMERAS,
  INVENTOR_COLORS,
  INVENTOR_JEITOS,
  INVENTOR_MOVIMENTOS,
  INVENTOR_PROJECT_COLORS,
  INVENTOR_TAREFAS,
  INVENTOR_VISTAS,
  inventorBrilho,
  inventorCoresDa,
  inventorPartesDaVersao,
} from './inventorScene'
import {
  INVENTOR_MEDIDAS,
  INVENTOR_MOVER,
  type InventorScene,
  inventorTecla,
} from './useInventorScene'

const copy = INVENTOR_SCENE_COPY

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
  plano: 'M3 4h5v16H3z M10 4h5v11h-5z M17 4h4v7h-4z',
  versoes: 'M12 8v4l3 2 M3.05 11a9 9 0 1 1 .5 4 M3 4v5h5',
  registro: 'M9 3h6v4H9z M5 5h2v16h10V5h2 M9 12h6 M9 16h4',
  arquivo: 'M14 3H6v18h12V7z M14 3v4h4 M9 13h6 M9 17h4',
  apoios: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12 M16 4v4M10 10v4M18 16v4',
  montar: 'M12 3 3 7.5l9 4.5 9-4.5z M3 7.5v9L12 21l9-4.5v-9',
  pintar: 'M19 11 11 3 4 10l8 8z M4 10h14 M20 15s2 2.5 2 3.6a2 2 0 0 1-4 0c0-1.1 2-3.6 2-3.6z',
  animar: 'M21 12a9 9 0 1 1-3-6.7L21 8 M21 3v5h-5',
  conferir:
    'M6 12h4M8 10v4 M15 11h.01M18 13h.01 M17.3 5H6.7a4 4 0 0 0-4 3.6L2 15a3 3 0 0 0 5.5 1.7L9 15h6l1.5 1.7A3 3 0 0 0 22 15l-.7-6.4A4 4 0 0 0 17.3 5z',
  eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z M12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6z',
  eyeOff:
    'M3 3l18 18 M10.6 5.1A10 10 0 0 1 12 5c6.4 0 10 7 10 7a18 18 0 0 1-3 3.9 M6.6 6.6A18 18 0 0 0 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6',
  lock: 'M5 11h14v10H5z M8 11V7a4 4 0 0 1 8 0v4',
  unlock: 'M5 11h14v10H5z M8 11V7a4 4 0 0 1 7.5-2',
  minus: 'M5 12h14',
  plus: 'M12 5v14M5 12h14',
  pencil: 'M4 20l1-5L16 4a2.1 2.1 0 0 1 3 3L8 18z',
} as const

const BAR = {
  plano: 'plan',
  versoes: 'versions',
  registro: 'log',
  arquivo: 'file',
  apoios: 'supports',
} as const

/** Os botões da barra antes do "Como fazer": Plano, Versões, Registro, Arquivo e Apoios. */
export function InventorBarTools({ kit }: { kit: InventorScene }): JSX.Element {
  return (
    <>
      {(['plano', 'versoes', 'registro', 'arquivo', 'apoios'] as const).map((id) => (
        <button
          key={id}
          type="button"
          className="mld-fx-pill mld-fx-pill--barra"
          aria-expanded={kit.painel === id}
          onClick={() => kit.openPainel(id)}
        >
          <Line d={ICON[id]} size={19} />
          {copy.bar[BAR[id]]}
        </button>
      ))}
    </>
  )
}

/**
 * As tarefas que a aula deixa ver (fora da aula, todas): Pintar só com cor liberada e Animar só com
 * `animate.create`. Trancada SOME (nunca aparece com cadeado).
 */
export function inventorTarefasDaAula(aula: MoldaFaixaPode): readonly InventorTarefaId[] {
  return INVENTOR_TAREFAS.filter(
    (id) => (id !== 'pintar' || aula.cor) && (id !== 'animar' || aula.pode('animate.create')),
  )
}

/** O alto do palco: as quatro tarefas, o Esboço do Pinta e o Robô ao lado. */
export function InventorStageTop({ kit }: { kit: InventorScene }): JSX.Element {
  const aula = useMoldaFaixaPode()
  return (
    <div className="mld-inv-topo">
      <fieldset aria-label={copy.tarefas.group} className="mld-fx-seg mld-inv-tarefas">
        {inventorTarefasDaAula(aula).map((id) => (
          <button
            key={id}
            type="button"
            className="mld-fx-pill"
            aria-pressed={kit.tarefa === id}
            onClick={() => kit.pickTarefa(id)}
          >
            <Line d={ICON[id]} size={18} />
            {copy.tarefas[id]}
          </button>
        ))}
      </fieldset>
      <span className="mld-fx-olhar__space" />
      {kit.temEsbocos ? (
        <span className="mld-inv-esboco">
          <button
            type="button"
            className="mld-fx-mini"
            aria-pressed={kit.esbocoOn}
            title={copy.stage.esbocoTitle}
            onClick={kit.toggleEsboco}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#6D3BF5"
              strokeWidth={2.2}
              strokeDasharray="3 2"
              aria-hidden="true"
            >
              <rect x="3" y="7" width="18" height="10" rx="2" />
            </svg>
            {copy.stage.esboco}
          </button>
          {kit.esbocoLista ? (
            <section aria-label={copy.stage.esbocoLista} className="mld-inv-esboco__lista">
              {kit.esbocoLista.length ? (
                kit.esbocoLista.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className="mld-fx-mini mld-fx-mini--opcao"
                    onClick={() => kit.chooseEsboco(item.id)}
                  >
                    {item.name}
                  </button>
                ))
              ) : (
                <span className="mld-fx-nota">{copy.stage.esbocoVazio}</span>
              )}
              <button type="button" className="mld-fx-mini" onClick={kit.closeEsbocoLista}>
                {copy.panels.close}
              </button>
            </section>
          ) : null}
        </span>
      ) : null}
      <button
        type="button"
        className="mld-fx-mini"
        aria-pressed={kit.robo}
        title={copy.stage.roboTitle}
        onClick={kit.toggleRobo}
      >
        <span className="mld-inv-robo" aria-hidden="true" />
        {copy.stage.robo}
      </button>
    </div>
  )
}

/** A barra de vistas embaixo do palco; no Conferir, a Câmera do jogo. */
export function InventorViewBar({ kit }: { kit: InventorScene }): JSX.Element {
  const conferir = kit.tarefa === 'conferir'
  const rotulo = conferir ? copy.cameras.rotulo : copy.vistas.rotulo
  return (
    <div className="mld-inv-vistas">
      <span className="mld-inv-rotulo">{rotulo}</span>
      <fieldset aria-label={rotulo} className="mld-inv-vistas__grupo">
        {conferir
          ? INVENTOR_CAMERAS.map((id) => (
              <button
                key={id}
                type="button"
                className="mld-inv-seg"
                aria-pressed={kit.camera === id}
                onClick={() => kit.pickCamera(id)}
              >
                {copy.cameras[id]}
              </button>
            ))
          : INVENTOR_VISTAS.map((id) => (
              <button
                key={id}
                type="button"
                className="mld-inv-seg"
                aria-pressed={kit.vista === id}
                onClick={() => kit.pickVista(id)}
              >
                {copy.vistas[id]}
              </button>
            ))}
      </fieldset>
      <span className="mld-inv-vistas__nota">
        {conferir ? copy.cameras.nota : copy.vistas.nota}
      </span>
    </div>
  )
}

/** Por cima do 3D: o nome da vista (ou das 4 vistas) e o esboço do Pinta atrás da frente. */
export function InventorStageLayer({
  kit,
  name,
}: {
  kit: InventorScene
  name: string
}): JSX.Element {
  const quad = kit.palco.quad
  const frente = kit.tarefa !== 'conferir' && (kit.vista === 'frente' || quad)
  const esboco = kit.esbocoOn && kit.esboco && frente ? kit.esboco : null
  const atual =
    kit.tarefa === 'conferir'
      ? `${copy.cameras.rotulo}: ${copy.cameras.palco[kit.camera]}`
      : kit.vista === 'quatro'
        ? null
        : `${copy.vistas[kit.vista]}${esboco ? copy.stage.comEsboco : ''}`
  return (
    <div className="mld-inv-camada" data-quad={quad || undefined}>
      {esboco ? (
        <img
          aria-hidden="true"
          alt=""
          draggable={false}
          src={esboco.url}
          className="mld-inv-esboco__img"
          data-quad={quad || undefined}
        />
      ) : null}
      {quad ? (
        <div className="mld-inv-quatro" aria-hidden="true">
          {(['perspectiva', 'frente', 'lado', 'cima'] as const).map((id) => (
            <span key={id} className="mld-inv-quatro__nome">
              {copy.stage.quadro[id]}
              {id === 'frente' && esboco ? copy.stage.comEsboco : ''}
            </span>
          ))}
        </div>
      ) : atual ? (
        <span className="mld-inv-quatro__nome mld-inv-nome-unico">{atual}</span>
      ) : null}
      <span className="sr-only">{copy.stage.label(atual ?? copy.vistas.quatro, name)}</span>
    </div>
  )
}

function Switch({
  name,
  text,
  on,
  onToggle,
}: {
  name: string
  text?: string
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
        {text ? <span className="mld-fx-sub">{text}</span> : null}
      </span>
      <span className="mld-fx-switch__trilho" aria-hidden="true" />
    </button>
  )
}

function Rotulo({ children }: { children: ReactNode }): JSX.Element {
  return <p className="mld-inv-rotulo">{children}</p>
}

/** A coluna da direita: a escolhida e o painel da tarefa. */
export function InventorSide({
  kit,
  document,
}: {
  kit: InventorScene
  document: MoldaSceneDocument
}): JSX.Element {
  return (
    <aside aria-label={copy.side.painel[kit.tarefa]} className="mld-fx-side mld-inv-side">
      <Escolhida kit={kit} />
      {kit.tarefa === 'montar' ? <Montar kit={kit} document={document} /> : null}
      {kit.tarefa === 'pintar' ? <Pintar kit={kit} document={document} /> : null}
      {kit.tarefa === 'animar' ? <Animar kit={kit} document={document} /> : null}
      {kit.tarefa === 'conferir' ? <Conferir kit={kit} /> : null}
    </aside>
  )
}

function Escolhida({ kit }: { kit: InventorScene }): JSX.Element {
  const node = kit.groupChosen ?? kit.piece
  if (!node)
    return (
      <div className="mld-inv-escolhida">
        <Rotulo>{copy.side.escolhida}</Rotulo>
        <p className="mld-inv-escolhida__nome">{copy.side.nenhuma}</p>
      </div>
    )
  return (
    <div className="mld-inv-escolhida">
      <Rotulo>{copy.side.escolhida}</Rotulo>
      {kit.editingName ? (
        <form
          className="mld-fx-linha"
          onSubmit={(event) => {
            event.preventDefault()
            kit.confirmRename()
          }}
        >
          <label className="mld-fx-campo">
            <span className="sr-only">{copy.side.renameLabel}</span>
            <input
              type="text"
              name="pieceName"
              value={kit.draft}
              maxLength={48}
              // biome-ignore lint/a11y/noAutofocus: o campo abre pelo lápis, para escrever já
              autoFocus
              onChange={(event) => kit.setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  event.stopPropagation()
                  kit.cancelRename()
                }
              }}
            />
          </label>
          <button type="submit" className="mld-fx-mini">
            {copy.side.renameOk}
          </button>
        </form>
      ) : (
        <p className="mld-inv-escolhida__nome">
          <span>
            {node.name}
            {!kit.groupChosen && kit.parentGroup
              ? ` · ${copy.side.grupo(kit.parentGroup.name)}`
              : ''}
            {kit.groupChosen ? ` · ${copy.side.grupo(kit.groupChosen.name)}` : ''}
          </span>
          <button
            type="button"
            className="mld-fx-lapis"
            aria-label={copy.side.rename}
            onClick={kit.startRename}
          >
            <Line d={ICON.pencil} size={16} />
          </button>
        </p>
      )}
      {kit.onde ? <p className="mld-inv-onde">{kit.onde}</p> : null}
      {kit.relacao ? <p className="mld-inv-relacao">{kit.relacao}</p> : null}
    </div>
  )
}

/** O jeito do Inventor e a ferramenta comum do dicionário de nomes e letras. */
const JEITO_TOOL = { mover: 'move', girar: 'rotate', tamanho: 'scale' } as const

function Montar({
  kit,
  document,
  teclas = false,
}: {
  kit: InventorScene
  document: MoldaSceneDocument
  /**
   * O Arquiteto (17/12/2026) mostra a letra comum de cada jeito ao lado do nome
   * (`MOLDA_TOOL_NAMES`, o mesmo dicionário de todas as faixas).
   */
  teclas?: boolean
}): JSX.Element {
  const nota =
    kit.jeito === 'tamanho' && kit.proporcao
      ? copy.say.jeito.tamanhoProporcao
      : copy.say.jeito[kit.jeito]
  // Na aula, o espelho de montagem só com `model.mirror` liberado e mover, girar e tamanho só com
  // `model.pieces` (peças trancadas: os jeitos SOMEM, como o trilho).
  const aula = useMoldaFaixaPode()
  return (
    <>
      {aula.pecas ? (
        <MontarJeitos kit={kit} teclas={teclas} nota={nota} espelho={aula.pode('model.mirror')} />
      ) : null}
      <div className="mld-inv-comparar">
        <Rotulo>{copy.side.comparar}</Rotulo>
        <p role="status" className="mld-inv-comparar__texto">
          {kit.comparacao}
        </p>
        {kit.mudouAlgo ? (
          <div className="mld-inv-afeta">
            <p className="mld-inv-afeta__texto">{copy.side.afeta(kit.velhas)}</p>
            <button type="button" className="mld-fx-mini" onClick={kit.irConferir}>
              {copy.side.irConferir}
            </button>
          </div>
        ) : null}
      </div>
      <Partes kit={kit} document={document} />
    </>
  )
}

/** Os jeitos do Montar (mover, girar, tamanho, espelho) e a área de cada um. */
function MontarJeitos({
  kit,
  teclas,
  nota,
  espelho,
}: {
  kit: InventorScene
  teclas: boolean
  nota: string
  /** O espelho de montagem liberado (`model.mirror`). */
  espelho: boolean
}): JSX.Element {
  return (
    <>
      <fieldset aria-label={copy.side.jeitos} className="mld-fx-jeitos mld-fx-jeitos--4">
        {INVENTOR_JEITOS.filter((id) => id !== 'espelho' || espelho).map((id) => (
          <button
            key={id}
            type="button"
            className="mld-fx-jeito"
            aria-pressed={kit.jeito === id}
            onClick={() => kit.pickJeito(id)}
          >
            {teclas && id !== 'espelho'
              ? MOLDA_TOOL_NAMES[JEITO_TOOL[id]].nome
              : copy.side.jeito[id]}
            {teclas && id !== 'espelho' ? (
              <span className="mld-arq-tecla" aria-hidden="true">
                {MOLDA_TOOL_NAMES[JEITO_TOOL[id]].tecla}
              </span>
            ) : null}
          </button>
        ))}
      </fieldset>
      {kit.jeito === 'mover' ? (
        <div className="mld-fx-grade2">
          {INVENTOR_MOVER.map((id) => (
            <button key={id} type="button" className="mld-fx-mini" onClick={() => kit.mover(id)}>
              {copy.side.mover[id]}
            </button>
          ))}
        </div>
      ) : null}
      {kit.jeito === 'girar' ? (
        <div className="mld-fx-grade2">
          {(
            [
              ['menos', 2],
              ['mais', 2],
              ['menos', 1],
              ['mais', 1],
            ] as const
          ).map(([sentido, oitavos]) => {
            const fracao = kit.apoios.graus ? `${oitavos * 45}°` : oitavos === 1 ? '⅛' : '¼'
            return (
              <button
                key={`${sentido}${oitavos}`}
                type="button"
                className="mld-fx-mini"
                aria-label={copy.side.girar.rotulo(sentido, fracao)}
                onClick={() => kit.girar(sentido, oitavos)}
              >
                {copy.side.girar[sentido](fracao)}
              </button>
            )
          })}
        </div>
      ) : null}
      {kit.jeito === 'tamanho' ? (
        <div className="mld-inv-medidas">
          {INVENTOR_MEDIDAS.map((id) => {
            const nome = copy.side.medidas[id]
            const valor = kit.medidas ? meioEmMeio(kit.medidas[id]) : '0'
            return (
              <div key={id} className="mld-inv-medida">
                <span className="mld-inv-medida__nome">{nome}</span>
                <button
                  type="button"
                  className="mld-fx-mini mld-inv-quadrado"
                  aria-label={copy.side.menor(nome)}
                  onClick={() => kit.medir(id, false)}
                >
                  <Line d={ICON.minus} size={16} />
                </button>
                <b className="mld-inv-medida__valor">{valor}</b>
                <button
                  type="button"
                  className="mld-fx-mini mld-inv-quadrado"
                  aria-label={copy.side.maior(nome)}
                  onClick={() => kit.medir(id, true)}
                >
                  <Line d={ICON.plus} size={16} />
                </button>
              </div>
            )
          })}
          <button
            type="button"
            className="mld-fx-mini mld-inv-marca"
            aria-pressed={kit.proporcao}
            onClick={kit.toggleProporcao}
          >
            <span className="mld-inv-marca__caixa" aria-hidden="true">
              ✓
            </span>
            {copy.side.proporcao}
          </button>
        </div>
      ) : null}
      {kit.jeito === 'espelho' ? (
        <>
          <Switch name={copy.side.espelho} on={kit.espelho} onToggle={kit.toggleEspelho} />
          <span className="mld-fx-nota">{kit.par ? copy.side.par(kit.par) : copy.side.semPar}</span>
        </>
      ) : null}
      <p className="mld-fx-nota">{nota}</p>
    </>
  )
}

function Partes({
  kit,
  document,
}: {
  kit: InventorScene
  document: MoldaSceneDocument
}): JSX.Element {
  const groups = document.nodes.filter((node) => node.kind === 'group' && node.parentId === null)
  const loose = document.nodes.filter((node) => node.kind === 'mesh' && node.parentId === null)
  const chosen = new Set(kit.groupChosen ? [kit.groupChosen.id] : kit.pieceId ? [kit.pieceId] : [])
  const row = (node: (typeof document.nodes)[number], dentro: boolean) => (
    <li
      key={node.id}
      className="mld-fx-parte"
      data-dentro={dentro || undefined}
      data-on={chosen.has(node.id) || undefined}
    >
      <button
        type="button"
        className="mld-fx-parte__nome"
        aria-pressed={chosen.has(node.id)}
        data-escondida={node.hidden || undefined}
        onClick={() => kit.pick(node.id)}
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
        aria-pressed={node.hidden}
        aria-label={copy.side.olho(node.hidden, node.name)}
        onClick={() => kit.flag(node.id, 'hidden')}
      >
        <Line d={node.hidden ? ICON.eyeOff : ICON.eye} size={18} />
      </button>
      <button
        type="button"
        className="mld-fx-parte__botao"
        aria-pressed={node.locked}
        data-travada={node.locked || undefined}
        aria-label={copy.side.cadeado(node.locked, node.name)}
        onClick={() => kit.flag(node.id, 'locked')}
      >
        <Line d={node.locked ? ICON.lock : ICON.unlock} size={18} />
      </button>
    </li>
  )
  const solta = kit.piece && !kit.parentGroup && !kit.groupChosen
  return (
    <div className="mld-fx-partes">
      <Rotulo>{copy.side.partes}</Rotulo>
      <ul className="mld-fx-partes__lista">
        {groups.map((group) => {
          const itens = document.nodes.filter(
            (node) => node.parentId === group.id && node.kind === 'mesh',
          )
          return (
            <li key={group.id} className="mld-fx-partes__grupo">
              <div className="mld-fx-parte" data-on={chosen.has(group.id) || undefined}>
                <button
                  type="button"
                  className="mld-fx-parte__nome"
                  aria-pressed={chosen.has(group.id)}
                  data-escondida={group.hidden || undefined}
                  onClick={() => kit.pick(group.id)}
                >
                  <b>{copy.side.grupoLinha(group.name, itens.length)}</b>
                </button>
                {solta ? (
                  <button
                    type="button"
                    className="mld-fx-mini"
                    onClick={() => kit.porNoGrupo(group.id)}
                  >
                    {copy.side.porNoGrupo(group.name)}
                  </button>
                ) : null}
                <button
                  type="button"
                  className="mld-fx-parte__botao"
                  aria-pressed={group.hidden}
                  aria-label={copy.side.olhoGrupo(group.hidden, group.name)}
                  onClick={() => kit.flag(group.id, 'hidden')}
                >
                  <Line d={group.hidden ? ICON.eyeOff : ICON.eye} size={18} />
                </button>
                <button
                  type="button"
                  className="mld-fx-parte__botao"
                  aria-pressed={group.locked}
                  data-travada={group.locked || undefined}
                  aria-label={copy.side.cadeadoGrupo(group.locked, group.name)}
                  onClick={() => kit.flag(group.id, 'locked')}
                >
                  <Line d={group.locked ? ICON.lock : ICON.unlock} size={18} />
                </button>
              </div>
              <ul className="mld-fx-partes__lista">{itens.map((node) => row(node, true))}</ul>
            </li>
          )
        })}
        {loose.map((node) => row(node, false))}
      </ul>
      <div className="mld-fx-grade2">
        {solta ? (
          <button type="button" className="mld-fx-mini" onClick={kit.novoGrupo}>
            {copy.side.novoGrupo}
          </button>
        ) : null}
        {kit.piece && kit.parentGroup && !kit.groupChosen ? (
          <button type="button" className="mld-fx-mini" onClick={kit.tirarDoGrupo}>
            {copy.side.tirarDoGrupo}
          </button>
        ) : null}
        {kit.piece || kit.groupChosen ? (
          <button type="button" className="mld-fx-mini mld-inv-tirar" onClick={kit.remove}>
            {copy.side.tirar}
          </button>
        ) : null}
      </div>
    </div>
  )
}

function Pintar({
  kit,
  document,
}: {
  kit: InventorScene
  document: MoldaSceneDocument
}): JSX.Element {
  const cores = kit.pieceId ? inventorCoresDa(document, kit.pieceId) : null
  const atual = kit.pintarAlvo === 'topo' ? cores?.topo : cores?.peca
  const brilho = kit.pieceId ? inventorBrilho(document, kit.pieceId) : null
  const amostra = (cor: { name: string; hex: string }) => (
    <button
      key={`${cor.hex}${cor.name}`}
      type="button"
      className="mld-inv-cor"
      aria-label={cor.name}
      aria-pressed={atual === cor.hex}
      style={{ background: cor.hex }}
      onClick={() => kit.pintar(cor.hex, cor.name)}
    />
  )
  return (
    <>
      <fieldset aria-label={copy.side.pintarAlvo} className="mld-inv-duplo">
        {(['peca', 'topo'] as const).map((id) => (
          <button
            key={id}
            type="button"
            className="mld-inv-seg"
            aria-pressed={kit.pintarAlvo === id}
            onClick={() => kit.setPintarAlvo(id)}
          >
            {id === 'peca' ? copy.side.pintarPeca : copy.side.pintarTopo}
          </button>
        ))}
      </fieldset>
      <Rotulo>{copy.side.cores}</Rotulo>
      <fieldset aria-label={copy.side.cores} className="mld-inv-cores">
        {INVENTOR_COLORS.map(amostra)}
      </fieldset>
      <Rotulo>
        {copy.side.coresProjeto}{' '}
        <span className="mld-inv-rotulo__nota">{copy.side.coresProjetoNota}</span>
      </Rotulo>
      <fieldset aria-label={copy.side.coresProjeto} className="mld-inv-cores">
        {INVENTOR_PROJECT_COLORS.map(amostra)}
      </fieldset>
      <Rotulo>{copy.side.acabamento}</Rotulo>
      <fieldset aria-label={copy.side.acabamento} className="mld-inv-duplo">
        {([false, true] as const).map((on) => (
          <button
            key={String(on)}
            type="button"
            className="mld-inv-seg"
            aria-pressed={brilho === on}
            onClick={() => kit.acabamento(on)}
          >
            {on ? copy.side.brilho : copy.side.fosco}
          </button>
        ))}
      </fieldset>
      <p className="mld-fx-nota">{copy.side.pintarNota}</p>
    </>
  )
}

function Animar({
  kit,
  document,
}: {
  kit: InventorScene
  document: MoldaSceneDocument
}): JSX.Element {
  const atual = kit.movimento?.kind ?? 'nenhum'
  const vel = kit.movimento?.vel ?? 1
  const velTexto =
    atual === 'girar'
      ? copy.side.voltas(meioEmMeio(vel), vel === 1)
      : copy.side.vezes(meioEmMeio(vel), vel === 1)
  const resumo = document.nodes.flatMap((node) => {
    if (node.kind !== 'mesh') return []
    const clip = (document.animations ?? []).find(
      (entry) => entry.tracks.length === 1 && entry.tracks[0]!.nodeId === node.id,
    )
    if (!clip) return []
    const track = clip.tracks[0]!
    const kind =
      track.channel === 'translation'
        ? 'pular'
        : track.keys[0]?.interpolation === 'linear'
          ? 'girar'
          : 'balancar'
    return [
      copy.side.mexeLinha(
        node.name,
        copy.side.movimentos[kind],
        meioEmMeio(clip.duration > 0 ? 1 / clip.duration : 1),
      ),
    ]
  })
  return (
    <>
      <Rotulo>{copy.side.movimentoPara(kit.piece?.name ?? 'a peça')}</Rotulo>
      <fieldset
        aria-label={copy.side.movimentoPara(kit.piece?.name ?? 'a peça')}
        className="mld-fx-grade2"
      >
        {INVENTOR_MOVIMENTOS.map((id) => (
          <button
            key={id}
            type="button"
            className="mld-fx-mini"
            aria-pressed={atual === id}
            onClick={() => kit.setMovimento(id)}
          >
            {copy.side.movimentos[id]}
          </button>
        ))}
      </fieldset>
      {kit.movimento ? (
        <>
          <Rotulo>{copy.side.velocidade}</Rotulo>
          <div className="mld-inv-medida">
            <button
              type="button"
              className="mld-fx-mini mld-inv-quadrado"
              aria-label={copy.side.devagar}
              onClick={() => kit.mudarVelocidade(-1)}
            >
              <Line d={ICON.minus} size={16} />
            </button>
            <b className="mld-inv-medida__valor mld-inv-vel">{velTexto}</b>
            <button
              type="button"
              className="mld-fx-mini mld-inv-quadrado"
              aria-label={copy.side.rapido}
              onClick={() => kit.mudarVelocidade(1)}
            >
              <Line d={ICON.plus} size={16} />
            </button>
          </div>
        </>
      ) : null}
      <button
        type="button"
        className="mld-fx-azul mld-inv-tocar"
        aria-pressed={kit.tocando}
        onClick={kit.tocar}
      >
        {kit.tocando
          ? copy.side.parar
          : kit.apoios.menosMov
            ? copy.side.umPasso
            : copy.side.verMexer}
      </button>
      <div className="mld-inv-comparar">
        <Rotulo>{copy.side.oQueMexe}</Rotulo>
        <ul className="mld-inv-lista">
          {(resumo.length ? resumo : [copy.side.nadaMexe]).map((linha) => (
            <li key={linha}>{linha}</li>
          ))}
        </ul>
      </div>
      <p className="mld-fx-nota">{copy.side.animarNota}</p>
    </>
  )
}

function Conferir({ kit }: { kit: InventorScene }): JSX.Element {
  const c = copy.conferir
  return (
    <>
      <div className="mld-inv-escolhida">
        <Rotulo>{c.titulo}</Rotulo>
        <p className="mld-fx-nota">{c.nota}</p>
      </div>
      {kit.conferencias.map((item) => (
        <section
          key={item.id}
          aria-label={c.titulos[item.id]}
          className="mld-inv-cartao"
          data-estado={item.estado}
        >
          <div className="mld-fx-linha">
            <b className="mld-inv-cartao__titulo">{c.titulos[item.id]}</b>
            <span className="mld-inv-chip" data-estado={item.estado}>
              {c.estados[item.estado]}
            </span>
          </div>
          {item.hipotese ? (
            <p className="mld-inv-cartao__hip">{c.hipotese(item.hipotese)}</p>
          ) : null}
          <p className="mld-inv-cartao__texto">{item.texto}</p>
          <div className="mld-fx-linha mld-inv-quebra">
            {item.id === 'contato' ? (
              <button
                type="button"
                className="mld-fx-mini"
                aria-pressed={kit.semContato}
                disabled={!kit.quemNome}
                title={c.contatoTitulo}
                onClick={kit.toggleContato}
              >
                {kit.quemNome ? c.contatoAcao(kit.quemNome) : c.contatoEscolha}
              </button>
            ) : null}
            <button
              type="button"
              className="mld-fx-mini mld-inv-conferi"
              aria-pressed={item.estado === 'conferido'}
              onClick={() => kit.marcar(item.id)}
            >
              {c.botao[item.estado]}
            </button>
          </div>
        </section>
      ))}
      <p className="mld-fx-nota">
        {kit.peso.status === 'ok'
          ? c.peso(kit.peso.kb, kit.peso.cabe)
          : kit.peso.status === 'falhou'
            ? c.pesoFalhou
            : c.pesoMedindo}
      </p>
      <button
        type="button"
        className="mld-inv-usar"
        aria-disabled={!kit.todasConferidas}
        aria-busy={kit.usando}
        onClick={kit.usarNoJogo}
      >
        {c.usar}
      </button>
    </>
  )
}

const quando = (at: number) => {
  if (!at) return ''
  const date = new Date(at)
  const today = new Date()
  const yesterday = new Date(today)
  yesterday.setDate(today.getDate() - 1)
  if (date.toDateString() === today.toDateString()) return copy.panels.registro.hoje
  if (date.toDateString() === yesterday.toDateString()) return copy.panels.registro.ontem
  return `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}`
}
const horaDe = (time: number) => {
  const date = new Date(time)
  const hora = `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
  return date.toDateString() === new Date().toDateString()
    ? copy.panels.versoes.hoje(hora)
    : `${String(date.getDate()).padStart(2, '0')}/${String(date.getMonth() + 1).padStart(2, '0')}, ${hora}`
}

function Painel({
  label,
  title,
  extra,
  children,
  onClose,
  className,
}: {
  label: string
  title: string
  extra?: ReactNode
  children: ReactNode
  onClose(): void
  className?: string
}): JSX.Element {
  return (
    <section
      role="dialog"
      aria-label={label}
      className={`mld-fx-carta2 mld-inv-painel ${className ?? ''}`}
    >
      <div className="mld-fx-carta2__alto">
        <h2 className="mld-fx-carta2__titulo">{title}</h2>
        {extra}
        <button type="button" className="mld-fx-mini" onClick={onClose}>
          {copy.panels.close}
        </button>
      </div>
      {children}
    </section>
  )
}

/** O desenho pequeno de frente ou de cima de um documento (as versões lado a lado). */
function Desenho({
  document,
  vista,
  label,
}: {
  document: MoldaSceneDocument
  vista: 'frente' | 'cima'
  label: string
}): JSX.Element {
  let shapes: ReturnType<typeof construtorDesenho> = []
  try {
    shapes = construtorDesenho(
      document,
      vista === 'cima' ? 'top' : 'front',
      (id) => faiscaSwatchOf(document, id) ?? '#C4D5EA',
    )
  } catch {
    shapes = []
  }
  const top = vista === 'cima'
  const xs = shapes.flatMap((s) => [s.x0, s.x1])
  const ys = shapes.flatMap((s) => [s.y0, s.y1])
  const minX = Math.min(-2, ...xs) - 1
  const maxX = Math.max(2, ...xs) + 1
  const minY = Math.min(top ? -2 : 0, ...ys) - 1
  const maxY = Math.max(2, ...ys) + 1
  const Y = (value: number) => (top ? value : -value)
  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={
        top
          ? `${minX} ${minY} ${maxX - minX} ${maxY - minY}`
          : `${minX} ${-maxY} ${maxX - minX} ${maxY - minY}`
      }
      className="mld-inv-desenho"
    >
      {shapes.map((s) => {
        const y0 = Math.min(Y(s.y0), Y(s.y1))
        const h = Math.abs(s.y1 - s.y0)
        return s.forma === 'ellipse' ? (
          <ellipse
            key={s.id}
            cx={(s.x0 + s.x1) / 2}
            cy={y0 + h / 2}
            rx={(s.x1 - s.x0) / 2}
            ry={h / 2}
            fill={s.cor}
            stroke="rgba(15,26,51,.35)"
            strokeWidth={0.06}
          />
        ) : s.forma === 'triangle' ? (
          <polygon
            key={s.id}
            points={`${s.x0},${y0 + h} ${s.x1},${y0 + h} ${(s.x0 + s.x1) / 2},${y0}`}
            fill={s.cor}
            stroke="rgba(15,26,51,.35)"
            strokeWidth={0.06}
          />
        ) : (
          <rect
            key={s.id}
            x={s.x0}
            y={y0}
            width={s.x1 - s.x0}
            height={h}
            fill={s.cor}
            stroke="rgba(15,26,51,.35)"
            strokeWidth={0.06}
          />
        )
      })}
    </svg>
  )
}

/** Os painéis da barra (um por vez; Fechar e Esc). */
export function InventorDialogs({
  kit,
  document,
  platformSupports,
  voice,
  authorNickname,
  onRestore,
  viewportFactory,
}: {
  kit: InventorScene
  document: MoldaSceneDocument
  platformSupports?: ReactNode
  voice?: MoldaVoiceInput
  authorNickname?: string | null
  onRestore?: RestoreSceneProject
  viewportFactory?: SceneViewportFactory
}): JSX.Element | null {
  const p = copy.panels
  // Na aula, baixar o .molda.json e o .glb só com `files.export` liberado.
  const { arquivos } = useMoldaFaixaPode()
  if (kit.painel === 'plano') {
    const feitas = kit.plano.filter((part) => part.state === 'feito').length
    return (
      <Painel
        label={p.plano.titulo}
        title={p.plano.titulo}
        className="mld-inv-painel--plano"
        onClose={kit.closePainel}
        extra={<span className="mld-inv-chip">{p.plano.resumo(feitas, kit.plano.length)}</span>}
      >
        <p className="mld-fx-nota">{kit.planFromHost ? p.plano.nota : p.plano.notaPropria}</p>
        <ol className="mld-inv-plano">
          {kit.plano.map((part) => {
            const dep = part.dependsOn
              ? kit.plano.find((entry) => entry.id === part.dependsOn)
              : undefined
            const espera = dep && dep.state !== 'feito' && part.state !== 'feito'
            const estado = p.plano.estados[part.state]
            return (
              <li key={part.id} className="mld-inv-parte">
                <div className="mld-fx-linha">
                  <b className="mld-inv-parte__nome">{part.name}</b>
                  <button
                    type="button"
                    className="mld-inv-estado"
                    data-estado={part.state}
                    aria-label={p.plano.avancar(part.name, estado)}
                    onClick={() => kit.avancarParte(part.id)}
                  >
                    {estado}
                  </button>
                </div>
                {dep ? (
                  <span className="mld-inv-parte__dep" data-espera={espera || undefined}>
                    {espera ? p.plano.espera(dep.name) : p.plano.depende(dep.name)}
                  </span>
                ) : null}
                <span className="mld-fx-sub">{p.plano.comoConfiro(part.check)}</span>
                <div className="mld-fx-linha">
                  <span className="mld-fx-sub mld-inv-cresce">
                    {part.state === 'feito' && part.took
                      ? p.plano.levou(part.estimate, part.took)
                      : p.plano.estimei(part.estimate)}
                  </span>
                  {part.state !== 'feito' ? (
                    <>
                      <button
                        type="button"
                        className="mld-fx-mini mld-inv-quadrado"
                        aria-label={p.plano.menos}
                        onClick={() => kit.estimar(part.id, -1)}
                      >
                        −
                      </button>
                      <button
                        type="button"
                        className="mld-fx-mini mld-inv-quadrado"
                        aria-label={p.plano.mais}
                        onClick={() => kit.estimar(part.id, 1)}
                      >
                        +
                      </button>
                    </>
                  ) : null}
                </div>
              </li>
            )
          })}
        </ol>
        <form
          className="mld-inv-form"
          onSubmit={(event) => {
            event.preventDefault()
            kit.porNoPlano()
          }}
        >
          <label className="mld-fx-campo">
            <span className="sr-only">{p.plano.nova}</span>
            <input
              type="text"
              name="parte"
              value={kit.novaParte}
              maxLength={48}
              placeholder={p.plano.nova}
              onChange={(event) => kit.setNovaParte(event.target.value)}
            />
          </label>
          <label className="mld-fx-campo">
            <span className="sr-only">{p.plano.como}</span>
            <input
              type="text"
              name="como"
              value={kit.novaComo}
              maxLength={80}
              placeholder={p.plano.como}
              onChange={(event) => kit.setNovaComo(event.target.value)}
            />
          </label>
          <label className="mld-inv-select">
            <span className="mld-fx-sub">{p.plano.dependeDe}</span>
            <select
              name="dependeDe"
              value={kit.novaDepende}
              onChange={(event) => kit.setNovaDepende(event.target.value)}
            >
              <option value="">{kit.plano.at(-1)?.name ?? p.plano.nenhuma}</option>
              {kit.plano.slice(0, -1).map((part) => (
                <option key={part.id} value={part.id}>
                  {part.name}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="mld-fx-azul">
            {p.plano.por}
          </button>
        </form>
      </Painel>
    )
  }
  if (kit.painel === 'versoes') {
    const agora = { id: 'agora', name: p.versoes.agora, createdAt: 0 }
    const todas = [
      ...kit.versions.map((v) => ({ id: v.id, name: v.name, createdAt: v.createdAt })),
      agora,
    ]
    const docDe = (id: string): MoldaSceneDocument => {
      const version = kit.versions.find((entry) => entry.id === id)
      return version ? { ...document, ...version.snapshot } : document
    }
    return (
      <Painel
        label={p.versoes.titulo}
        title={p.versoes.titulo}
        className="mld-inv-painel--versoes"
        onClose={kit.closePainel}
        extra={
          <span className="mld-inv-chip">
            {p.versoes.conta(kit.versions.length, CREATION_VERSION_LIMITS.max)}
          </span>
        }
      >
        <ul className="mld-fx-versoes">
          {todas.map((entry) => {
            const partes =
              entry.id === 'agora'
                ? { nome: entry.name, porque: '' }
                : inventorPartesDaVersao(entry.name)
            const na = kit.comparar.includes(entry.id)
            return (
              <li key={entry.id} className="mld-fx-versao">
                <span className="mld-fx-versao__texto">
                  <b>{partes.nome}</b>
                  <span className="mld-fx-sub">
                    {entry.id === 'agora' ? p.versoes.semGuardar : horaDe(entry.createdAt)}
                  </span>
                  {partes.porque ? <span className="mld-inv-porque">{partes.porque}</span> : null}
                </span>
                <button
                  type="button"
                  className="mld-fx-mini"
                  aria-pressed={na}
                  aria-label={p.versoes.compararLabel(partes.nome)}
                  onClick={() => kit.alternarComparar(entry.id, partes.nome)}
                >
                  {p.versoes.comparar}
                </button>
                {entry.id !== 'agora' ? (
                  <button
                    type="button"
                    className="mld-fx-mini"
                    aria-label={p.versoes.voltarLabel(partes.nome)}
                    onClick={() => kit.voltarVersao(entry.id)}
                  >
                    {p.versoes.voltar}
                  </button>
                ) : null}
              </li>
            )
          })}
        </ul>
        <div className="mld-fx-linha">
          <span className="mld-inv-rotulo mld-inv-cresce">{p.versoes.comparar}</span>
          <fieldset aria-label={p.versoes.deQualLado} className="mld-inv-duplo">
            {(['frente', 'cima'] as const).map((id) => (
              <button
                key={id}
                type="button"
                className="mld-inv-seg"
                aria-pressed={kit.compararVista === id}
                onClick={() => kit.setCompararVista(id)}
              >
                {p.versoes.lados[id]}
              </button>
            ))}
          </fieldset>
        </div>
        {kit.comparar.length ? (
          <div className="mld-inv-lado-a-lado">
            {kit.comparar.map((id) => {
              const entry = todas.find((item) => item.id === id)
              if (!entry) return null
              const nome = id === 'agora' ? entry.name : inventorPartesDaVersao(entry.name).nome
              const marcados = kit.criterios[id] ?? { jogo: false, ideia: false }
              return (
                <div key={id} className="mld-inv-comparacao">
                  <Desenho
                    document={docDe(id)}
                    vista={kit.compararVista}
                    label={p.versoes.desenho(nome, p.versoes.ladoFrase[kit.compararVista])}
                  />
                  <b>{nome}</b>
                  {(['jogo', 'ideia'] as const).map((criterio) => (
                    <button
                      key={criterio}
                      type="button"
                      className="mld-fx-mini mld-inv-marca"
                      aria-pressed={marcados[criterio]}
                      onClick={() => kit.marcarCriterio(id, criterio)}
                    >
                      <span className="mld-inv-marca__caixa" aria-hidden="true">
                        ✓
                      </span>
                      {p.versoes.criterios[criterio]}
                    </button>
                  ))}
                </div>
              )
            })}
          </div>
        ) : null}
        <span className="mld-fx-nota">{p.versoes.criteriosNota}</span>
        <form
          className="mld-inv-form"
          onSubmit={(event) => {
            event.preventDefault()
            kit.guardarVersao()
          }}
        >
          <label className="mld-fx-campo">
            <span className="sr-only">{p.versoes.nome}</span>
            <input
              type="text"
              name="versao"
              value={kit.versionName}
              maxLength={28}
              placeholder={p.versoes.nome}
              onChange={(event) => kit.setVersionName(event.target.value)}
            />
          </label>
          <label className="mld-fx-campo">
            <span className="sr-only">{p.versoes.porque}</span>
            <input
              type="text"
              name="porque"
              value={kit.porqueVersao}
              maxLength={30}
              placeholder={p.versoes.porque}
              onChange={(event) => kit.setPorqueVersao(event.target.value)}
            />
          </label>
          <button type="submit" className="mld-fx-azul">
            {p.versoes.guardar}
          </button>
        </form>
      </Painel>
    )
  }
  if (kit.painel === 'registro') {
    const r = p.registro
    return (
      <Painel
        label={r.titulo}
        title={r.titulo}
        className="mld-inv-painel--registro"
        onClose={kit.closePainel}
      >
        <p className="mld-fx-nota">{r.nota}</p>
        <ul className="mld-inv-registro">
          {kit.testLog.map((test) => (
            <li key={test.id} className="mld-inv-teste" data-estado={test.status}>
              <div className="mld-fx-linha">
                <span className="mld-inv-chip" data-estado={test.status}>
                  {r.estados[test.status]}
                </span>
                <span className="mld-fx-sub">{quando(test.at)}</span>
              </div>
              <p className="mld-inv-teste__texto">{test.text}</p>
              {test.checkId ? (
                <span className="mld-fx-sub">{r.ligada(copy.conferir.titulos[test.checkId])}</span>
              ) : null}
              {test.seen ? <p className="mld-fx-nota">{r.viu(test.seen)}</p> : null}
              {test.status === 'aberta' ? (
                <div className="mld-fx-linha">
                  <button
                    type="button"
                    className="mld-fx-mini"
                    onClick={() => kit.fecharHipotese(test.id, true)}
                  >
                    {r.confirmou}
                  </button>
                  <button
                    type="button"
                    className="mld-fx-mini"
                    onClick={() => kit.fecharHipotese(test.id, false)}
                  >
                    {r.naoConfirmou}
                  </button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
        <span className="mld-inv-rotulo">{r.comecos}</span>
        <div className="mld-inv-coluna">
          {r.inicios[kit.tarefa].map(([texto, liga]) => (
            <button
              key={texto}
              type="button"
              className="mld-fx-mini mld-fx-mini--opcao"
              onClick={() => kit.comecar(texto, liga)}
            >
              {texto}
            </button>
          ))}
        </div>
        <form
          className="mld-fx-linha"
          onSubmit={(event) => {
            event.preventDefault()
            kit.guardarHipotese()
          }}
        >
          <label className="mld-fx-campo">
            <span className="sr-only">{r.nova}</span>
            <input
              type="text"
              name="hipotese"
              value={kit.hipotese}
              maxLength={120}
              placeholder={r.placeholder}
              onChange={(event) => kit.setHipotese(event.target.value)}
            />
          </label>
          {voice ? (
            <span className="mld-inv-falar">{voice({ rotulo: r.falar, onTexto: kit.ouvido })}</span>
          ) : null}
          <button type="submit" className="mld-fx-azul">
            {r.guardar}
          </button>
        </form>
      </Painel>
    )
  }
  if (kit.painel === 'arquivo') {
    const a = p.arquivo
    const ficha: Array<[string, string]> = [
      [a.ficha.arquivo, `${kit.arquivo}.molda.json`],
      [a.ficha.formato, a.formato],
      [a.ficha.tamanho, `${kit.tamanhoArquivo} KB`],
      [a.ficha.mudou, horaDe(document.updatedAt)],
      [a.ficha.autoria, authorNickname ? a.autoria(authorNickname) : a.autoriaSem],
    ]
    return (
      <Painel
        label={a.titulo}
        title={a.titulo}
        className="mld-inv-painel--arquivo"
        onClose={kit.closePainel}
      >
        <dl className="mld-inv-ficha">
          {ficha.map(([k, v]) => (
            <div key={k} className="mld-inv-ficha__linha">
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <div className="mld-inv-coluna">
          {arquivos ? (
            <>
              <button
                type="button"
                className="mld-fx-mini mld-fx-mini--opcao"
                onClick={kit.baixarEditavel}
              >
                {a.baixar} <span className="mld-fx-sub">.molda.json · {kit.tamanhoArquivo} KB</span>
              </button>
              <button
                type="button"
                className="mld-fx-mini mld-fx-mini--opcao"
                onClick={kit.baixarGlb}
              >
                {a.glb}{' '}
                <span className="mld-fx-sub">
                  .glb{kit.peso.status === 'ok' && kit.peso.kb ? ` · ${kit.peso.kb} KB` : ''}
                </span>
              </button>
              <span className="mld-fx-sub">{a.glbNota}</span>
            </>
          ) : null}
          {onRestore ? (
            kit.trazendo ? (
              <SceneProjectRestore
                onRestore={onRestore}
                onClose={() => kit.setTrazendo(false)}
                viewportFactory={viewportFactory}
              />
            ) : (
              <>
                <button
                  type="button"
                  className="mld-fx-mini mld-fx-mini--opcao"
                  onClick={() => kit.setTrazendo(true)}
                >
                  {a.trazer}
                </button>
                <span className="mld-fx-sub">{a.trazerNota}</span>
              </>
            )
          ) : null}
        </div>
        <span className="mld-inv-rotulo">{a.creditos}</span>
        <ul className="mld-inv-registro">
          {kit.credits.length ? (
            kit.credits.map((credit) => (
              <li key={credit.id} className="mld-inv-credito">
                <span className="mld-inv-chip" data-tipo={credit.kind}>
                  {a.tipos[credit.kind]}
                </span>
                <span>{credit.text}</span>
              </li>
            ))
          ) : (
            <li className="mld-fx-nota">{a.semCreditos}</li>
          )}
        </ul>
        <fieldset aria-label={a.tipoGrupo} className="mld-inv-duplo">
          {(['mim', 'reuso', 'ajuda'] as const).map((id) => (
            <button
              key={id}
              type="button"
              className="mld-inv-seg"
              aria-pressed={kit.credTipo === id}
              onClick={() => kit.setCredTipo(id)}
            >
              {a.tipos[id]}
            </button>
          ))}
        </fieldset>
        <form
          className="mld-fx-linha"
          onSubmit={(event) => {
            event.preventDefault()
            kit.guardarCredito()
          }}
        >
          <label className="mld-fx-campo">
            <span className="sr-only">{a.creditoLabel}</span>
            <input
              type="text"
              name="credito"
              value={kit.credTexto}
              maxLength={80}
              placeholder={a.dicas[kit.credTipo]}
              onChange={(event) => kit.setCredTexto(event.target.value)}
            />
          </label>
          <button type="submit" className="mld-fx-azul">
            {a.guardar}
          </button>
        </form>
      </Painel>
    )
  }
  if (kit.painel === 'apoios') {
    const ap = p.apoios
    return (
      <Painel
        label={ap.titulo}
        title={ap.titulo}
        className="mld-inv-painel--apoios"
        onClose={kit.closePainel}
      >
        {INVENTOR_APOIOS.map((id) => (
          <Switch
            key={id}
            name={ap.itens[id][0]}
            text={ap.itens[id][1]}
            on={kit.apoios[id]}
            onToggle={() => kit.toggleApoio(id)}
          />
        ))}
        {platformSupports ? (
          <div className="mld-fx-carta2__plataforma">
            <span className="mld-fx-nota">{ap.plataforma}</span>
            {platformSupports}
          </div>
        ) : null}
      </Painel>
    )
  }
  return null
}

/** O rodapé: o Zappy com a dica (Ouvir só nas frases fixas) e os atalhos de verdade. */
export function InventorFooter({
  kit,
  listen,
}: {
  kit: InventorScene
  listen?: MoldaPlatformListen
}): JSX.Element {
  const [missing, setMissing] = useState(false)
  return (
    <footer className="mld-inv-rodape">
      {missing ? null : (
        <img
          src={FAISCA_ZAPPY_SRC}
          alt=""
          width={32}
          height={32}
          className="mld-inv-rodape__zappy"
          onError={() => setMissing(true)}
        />
      )}
      <p role="status" aria-live="polite" className="mld-inv-rodape__dica">
        {kit.phrase.text}
      </p>
      {/* Os nomes escolhidos pela criança ficam só na tela. */}
      <FaiscaListen
        text={kit.phrase.own ? copy.say.tarefa[kit.tarefa] : kit.phrase.text}
        listen={listen}
      />
      {kit.apoios.atalhos ? (
        <span className="mld-inv-atalhos">
          <span className="mld-inv-tecla">{inventorTecla('tool.move').toUpperCase()}</span>
          {copy.footer.atalhos.mover}
          <span className="mld-inv-tecla">{inventorTecla('tool.rotate').toUpperCase()}</span>
          {copy.footer.atalhos.girar}
          <span className="mld-inv-tecla">{inventorTecla('tool.scale').toUpperCase()}</span>
          {copy.footer.atalhos.tamanho}
          <span className="mld-inv-tecla">1–5</span>
          {copy.footer.atalhos.vistas}
        </span>
      ) : null}
    </footer>
  )
}

// As partes que o Arquiteto (17/12/2026) reusa na coluna dele (a mesma oficina, nunca uma cópia).
export {
  Animar as InventorAnimar,
  Conferir as InventorConferir,
  Desenho as InventorDesenho,
  Escolhida as InventorEscolhida,
  Montar as InventorMontar,
  Painel as InventorPainel,
  Partes as InventorPartes,
  Pintar as InventorPintar,
}
