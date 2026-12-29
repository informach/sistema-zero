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
import { ApoiosDaFerramenta } from '@sistemazero/ui/creator-presentation-controls'
import {
  Ajuste,
  Ajustes,
  Botao,
  Campo,
  CampoDeLista,
  CoresDaFerramenta,
  Interruptor,
  LadoDaFerramenta,
  Lista,
  NomeDoPedaco,
  type PaineisDaBarra,
  PainelDaFerramenta,
  Pedaco,
  Selo,
} from '@sistemazero/ui/kids'
import { RodapeDaFerramenta } from '@sistemazero/ui/kids/galeria'
import { Bot, Check, Gamepad2, Image as ImageIcon, Link2 } from 'lucide-react'
import type { JSX } from 'react'
import {
  INVENTOR_SCENE_COPY,
  type InventorTarefaId,
  meioEmMeio,
} from '../../../../core/faiscaSceneCopy'
import type { MoldaSceneDocument } from '../../../../scene/document'
import type { SceneViewportFactory } from '../../../../viewport/sceneViewportTypes'
import type { MoldaVoiceInput } from '../../../appContext'
import { LinhaDaParte, Passo, PecaEscolhida } from '../PecaDoModelo'
import { type RestoreSceneProject, SceneProjectRestore } from '../SceneProjectRestore'
import { SeloDoEstado } from '../SeloDoEstado'
import { construtorDesenho } from './construtorScene'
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

/** Os botões da barra que abrem um painel. */
export const paineisDoInventor = (kit: InventorScene): PaineisDaBarra => ({
  ids: ['plano', 'versoes', 'registro', 'arquivo', 'apoios'],
  aberto: kit.painel,
  trocar: kit.openPainel,
})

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
    <div className="mld-alto">
      <Ajustes nome={copy.tarefas.group} juntos>
        {inventorTarefasDaAula(aula).map((id) => (
          <Ajuste key={id} escolhido={kit.tarefa === id} onClick={() => kit.pickTarefa(id)}>
            <Line d={ICON[id]} size={18} />
            {copy.tarefas[id]}
          </Ajuste>
        ))}
      </Ajustes>
      <span className="mld-cresce" />
      {kit.temEsbocos ? (
        <span className="mld-abre">
          <Ajuste
            escolhido={kit.esbocoOn}
            desenho={<ImageIcon aria-hidden />}
            title={copy.stage.esbocoTitle}
            onClick={kit.toggleEsboco}
          >
            {copy.stage.esboco}
          </Ajuste>
          {kit.esbocoLista ? (
            <section aria-label={copy.stage.esbocoLista} className="mld-abre__lista">
              {kit.esbocoLista.length ? (
                kit.esbocoLista.map((item) => (
                  <Ajuste key={item.id} onClick={() => kit.chooseEsboco(item.id)}>
                    {item.name}
                  </Ajuste>
                ))
              ) : (
                <span className="kz-apoio">{copy.stage.esbocoVazio}</span>
              )}
              <Ajuste onClick={kit.closeEsbocoLista}>{copy.panels.close}</Ajuste>
            </section>
          ) : null}
        </span>
      ) : null}
      <Ajuste
        escolhido={kit.robo}
        desenho={<Bot aria-hidden />}
        title={copy.stage.roboTitle}
        onClick={kit.toggleRobo}
      >
        {copy.stage.robo}
      </Ajuste>
    </div>
  )
}

/** A barra de vistas embaixo do palco; no Conferir, a Câmera do jogo. */
export function InventorViewBar({ kit }: { kit: InventorScene }): JSX.Element {
  const conferir = kit.tarefa === 'conferir'
  const rotulo = conferir ? copy.cameras.rotulo : copy.vistas.rotulo
  return (
    <div className="mld-vistas">
      <span className="kz-apoio" aria-hidden="true">
        {rotulo}
      </span>
      <Ajustes nome={rotulo} colunas="linha">
        {conferir
          ? INVENTOR_CAMERAS.map((id) => (
              <Ajuste key={id} escolhido={kit.camera === id} onClick={() => kit.pickCamera(id)}>
                {copy.cameras[id]}
              </Ajuste>
            ))
          : INVENTOR_VISTAS.map((id) => (
              <Ajuste key={id} escolhido={kit.vista === id} onClick={() => kit.pickVista(id)}>
                {copy.vistas[id]}
              </Ajuste>
            ))}
      </Ajustes>
      <span className="kz-apoio">{conferir ? copy.cameras.nota : copy.vistas.nota}</span>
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

/** A coluna da direita: a escolhida e o painel da tarefa. */
export function InventorSide({
  kit,
  document,
}: {
  kit: InventorScene
  document: MoldaSceneDocument
}): JSX.Element {
  return (
    <LadoDaFerramenta rotulo={copy.side.painel[kit.tarefa]}>
      <Escolhida kit={kit} document={document} />
      {kit.tarefa === 'montar' ? <Montar kit={kit} document={document} /> : null}
      {kit.tarefa === 'pintar' ? <Pintar kit={kit} document={document} /> : null}
      {kit.tarefa === 'animar' ? <Animar kit={kit} document={document} /> : null}
      {kit.tarefa === 'conferir' ? <Conferir kit={kit} /> : null}
    </LadoDaFerramenta>
  )
}

function Escolhida({
  kit,
  document,
}: {
  kit: InventorScene
  document: MoldaSceneDocument
}): JSX.Element {
  const node = kit.groupChosen ?? kit.piece
  if (!node) return <PecaEscolhida cor={null} nome={copy.side.nenhuma} />
  const grupo = kit.groupChosen ? null : kit.parentGroup
  return (
    <PecaEscolhida
      cor={kit.groupChosen ? null : (faiscaSwatchOf(document, node.id) ?? null)}
      nome={kit.groupChosen ? copy.side.grupo(node.name) : node.name}
      onde={[grupo ? copy.side.grupo(grupo.name) : null, kit.onde].filter(Boolean).join(' · ')}
      mudarNome={{
        rotulo: copy.side.rename,
        campo: copy.side.renameLabel,
        guardar: copy.side.renameOk,
        aberto: kit.editingName,
        valor: kit.draft,
        limite: 48,
        abrir: kit.startRename,
        escrever: kit.setDraft,
        confirmar: kit.confirmRename,
        desistir: kit.cancelRename,
      }}
    >
      {kit.relacao ? <p className="mld-peca__onde kz-apoio">{kit.relacao}</p> : null}
    </PecaEscolhida>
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
  const mexer = (
    <>
      {aula.pecas ? (
        <MontarJeitos kit={kit} teclas={teclas} nota={nota} espelho={aula.pode('model.mirror')} />
      ) : null}
      <div className="mld-caixa">
        <NomeDoPedaco>{copy.side.comparar}</NomeDoPedaco>
        <p role="status" className="kz-apoio">
          {kit.comparacao}
        </p>
        {kit.mudouAlgo ? (
          <>
            <p className="kz-apoio">{copy.side.afeta(kit.velhas)}</p>
            <Ajuste onClick={kit.irConferir}>{copy.side.irConferir}</Ajuste>
          </>
        ) : null}
      </div>
    </>
  )
  // Do Arquiteto em diante a coluna tem mais pedaços do que cabe na tela: eles abrem e fecham.
  return teclas ? (
    <>
      <Pedaco nome={copy.side.mexer} abre chamado={kit.jeito}>
        {mexer}
      </Pedaco>
      <Pedaco nome={copy.side.partes} abre>
        <Partes kit={kit} document={document} />
      </Pedaco>
    </>
  ) : (
    <>
      {mexer}
      <Pedaco nome={copy.side.partes}>
        <Partes kit={kit} document={document} />
      </Pedaco>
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
      <Ajustes nome={copy.side.jeitos} colunas={4}>
        {INVENTOR_JEITOS.filter((id) => id !== 'espelho' || espelho).map((id) => (
          <Ajuste key={id} escolhido={kit.jeito === id} onClick={() => kit.pickJeito(id)}>
            {teclas && id !== 'espelho'
              ? MOLDA_TOOL_NAMES[JEITO_TOOL[id]].nome
              : copy.side.jeito[id]}
            {teclas && id !== 'espelho' ? (
              <span className="mld-tecla" aria-hidden="true">
                {MOLDA_TOOL_NAMES[JEITO_TOOL[id]].tecla}
              </span>
            ) : null}
          </Ajuste>
        ))}
      </Ajustes>
      {kit.jeito === 'mover' ? (
        <Ajustes colunas={2}>
          {INVENTOR_MOVER.map((id) => (
            <Ajuste key={id} onClick={() => kit.mover(id)}>
              {copy.side.mover[id]}
            </Ajuste>
          ))}
        </Ajustes>
      ) : null}
      {kit.jeito === 'girar' ? (
        <Ajustes colunas={2}>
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
              <Ajuste
                key={`${sentido}${oitavos}`}
                aria-label={copy.side.girar.rotulo(sentido, fracao)}
                onClick={() => kit.girar(sentido, oitavos)}
              >
                {copy.side.girar[sentido](fracao)}
              </Ajuste>
            )
          })}
        </Ajustes>
      ) : null}
      {kit.jeito === 'tamanho' ? (
        <div className="kz-pedaco">
          {INVENTOR_MEDIDAS.map((id) => {
            const nome = copy.side.medidas[id]
            const valor = kit.medidas ? meioEmMeio(kit.medidas[id]) : '0'
            return (
              <Passo
                key={id}
                nome={nome}
                valor={valor}
                menos={copy.side.menor(nome)}
                mais={copy.side.maior(nome)}
                onMudar={(aumenta) => kit.medir(id, aumenta)}
              />
            )
          })}
          <Ajuste
            escolhido={kit.proporcao}
            desenho={<Link2 aria-hidden />}
            onClick={kit.toggleProporcao}
          >
            {copy.side.proporcao}
          </Ajuste>
        </div>
      ) : null}
      {kit.jeito === 'espelho' ? (
        <>
          <Lista>
            <Interruptor
              nome={copy.side.espelho}
              ligado={kit.espelho}
              onMudar={kit.toggleEspelho}
            />
          </Lista>
          <span className="kz-apoio">{kit.par ? copy.side.par(kit.par) : copy.side.semPar}</span>
        </>
      ) : null}
      <p className="kz-apoio">{nota}</p>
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
    <li key={node.id}>
      <LinhaDaParte
        nome={node.name}
        cor={faiscaSwatchOf(document, node.id) ?? '#C4D5EA'}
        escolhida={chosen.has(node.id)}
        dentro={dentro}
        escondida={node.hidden}
        travada={node.locked}
        esconder={{
          rotulo: copy.side.olho(node.hidden, node.name),
          onClick: () => kit.flag(node.id, 'hidden'),
        }}
        travar={{
          rotulo: copy.side.cadeado(node.locked, node.name),
          onClick: () => kit.flag(node.id, 'locked'),
        }}
        onEscolher={() => kit.pick(node.id)}
      />
    </li>
  )
  const solta = kit.piece && !kit.parentGroup && !kit.groupChosen
  return (
    <>
      <ul className="mld-lista">
        {groups.map((group) => {
          const itens = document.nodes.filter(
            (node) => node.parentId === group.id && node.kind === 'mesh',
          )
          return (
            <li key={group.id}>
              <LinhaDaParte
                nome={copy.side.grupoLinha(group.name, itens.length)}
                escolhida={chosen.has(group.id)}
                escondida={group.hidden}
                travada={group.locked}
                esconder={{
                  rotulo: copy.side.olhoGrupo(group.hidden, group.name),
                  onClick: () => kit.flag(group.id, 'hidden'),
                }}
                travar={{
                  rotulo: copy.side.cadeadoGrupo(group.locked, group.name),
                  onClick: () => kit.flag(group.id, 'locked'),
                }}
                onEscolher={() => kit.pick(group.id)}
              />
              {solta ? (
                <Ajuste onClick={() => kit.porNoGrupo(group.id)}>
                  {copy.side.porNoGrupo(group.name)}
                </Ajuste>
              ) : null}
              <ul className="mld-lista">{itens.map((node) => row(node, true))}</ul>
            </li>
          )
        })}
        {loose.map((node) => row(node, false))}
      </ul>
      <Ajustes colunas={2}>
        {solta ? <Ajuste onClick={kit.novoGrupo}>{copy.side.novoGrupo}</Ajuste> : null}
        {kit.piece && kit.parentGroup && !kit.groupChosen ? (
          <Ajuste onClick={kit.tirarDoGrupo}>{copy.side.tirarDoGrupo}</Ajuste>
        ) : null}
        {kit.piece || kit.groupChosen ? (
          <Ajuste tirar onClick={kit.remove}>
            {copy.side.tirar}
          </Ajuste>
        ) : null}
      </Ajustes>
    </>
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
  const amostras = (lista: readonly { name: string; hex: string }[], nome: string) => (
    <CoresDaFerramenta
      nome={nome}
      colunas={6}
      cores={lista.map((cor) => ({ id: `${cor.hex}${cor.name}`, nome: cor.name, hex: cor.hex }))}
      escolhida={
        lista.filter((cor) => cor.hex === atual).map((cor) => `${cor.hex}${cor.name}`)[0] ?? null
      }
      onCor={(id) => {
        const cor = lista.find((item) => `${item.hex}${item.name}` === id)
        if (cor) kit.pintar(cor.hex, cor.name)
      }}
    />
  )
  return (
    <>
      <Ajustes nome={copy.side.pintarAlvo} colunas={2}>
        {(['peca', 'topo'] as const).map((id) => (
          <Ajuste key={id} escolhido={kit.pintarAlvo === id} onClick={() => kit.setPintarAlvo(id)}>
            {id === 'peca' ? copy.side.pintarPeca : copy.side.pintarTopo}
          </Ajuste>
        ))}
      </Ajustes>
      <NomeDoPedaco>{copy.side.cores}</NomeDoPedaco>
      {amostras(INVENTOR_COLORS, copy.side.cores)}
      <NomeDoPedaco>
        {copy.side.coresProjeto} <span className="kz-apoio">{copy.side.coresProjetoNota}</span>
      </NomeDoPedaco>
      {amostras(INVENTOR_PROJECT_COLORS, copy.side.coresProjeto)}
      <NomeDoPedaco>{copy.side.acabamento}</NomeDoPedaco>
      <Ajustes nome={copy.side.acabamento} colunas={2}>
        {([false, true] as const).map((on) => (
          <Ajuste key={String(on)} escolhido={brilho === on} onClick={() => kit.acabamento(on)}>
            {on ? copy.side.brilho : copy.side.fosco}
          </Ajuste>
        ))}
      </Ajustes>
      <p className="kz-apoio">{copy.side.pintarNota}</p>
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
      <NomeDoPedaco>{copy.side.movimentoPara(kit.piece?.name ?? 'a peça')}</NomeDoPedaco>
      <Ajustes nome={copy.side.movimentoPara(kit.piece?.name ?? 'a peça')} colunas={2}>
        {INVENTOR_MOVIMENTOS.map((id) => (
          <Ajuste key={id} escolhido={atual === id} onClick={() => kit.setMovimento(id)}>
            {copy.side.movimentos[id]}
          </Ajuste>
        ))}
      </Ajustes>
      {kit.movimento ? (
        <>
          <NomeDoPedaco>{copy.side.velocidade}</NomeDoPedaco>
          <Passo
            valor={velTexto}
            menos={copy.side.devagar}
            mais={copy.side.rapido}
            onMudar={(aumenta) => kit.mudarVelocidade(aumenta ? 1 : -1)}
          />
        </>
      ) : null}
      <Botao papel="projeto" aria-pressed={kit.tocando} onClick={kit.tocar}>
        {kit.tocando
          ? copy.side.parar
          : kit.apoios.menosMov
            ? copy.side.umPasso
            : copy.side.verMexer}
      </Botao>
      <div className="kz-pedaco">
        <NomeDoPedaco>{copy.side.oQueMexe}</NomeDoPedaco>
        <ul className="mld-lista">
          {(resumo.length ? resumo : [copy.side.nadaMexe]).map((linha) => (
            <li key={linha}>{linha}</li>
          ))}
        </ul>
      </div>
      <p className="kz-apoio">{copy.side.animarNota}</p>
    </>
  )
}

function Conferir({
  kit,
  abre = false,
}: {
  kit: InventorScene
  /** Do Arquiteto em diante, cada conferência abre e fecha. */
  abre?: boolean
}): JSX.Element {
  const c = copy.conferir
  return (
    <>
      {abre ? null : (
        <Pedaco nome={c.titulo}>
          <p className="kz-apoio">{c.nota}</p>
        </Pedaco>
      )}
      {kit.conferencias.map((item) => {
        const selo = (
          <SeloDoEstado key={item.id} estado={item.estado}>
            {c.estados[item.estado]}
          </SeloDoEstado>
        )
        const conferencia = (
          <>
            {item.hipotese ? <p className="kz-apoio">{c.hipotese(item.hipotese)}</p> : null}
            <p className="kz-apoio">{item.texto}</p>
            <Ajustes colunas="linha">
              {item.id === 'contato' ? (
                <Ajuste
                  escolhido={kit.semContato}
                  disabled={!kit.quemNome}
                  title={c.contatoTitulo}
                  onClick={kit.toggleContato}
                >
                  {kit.quemNome ? c.contatoAcao(kit.quemNome) : c.contatoEscolha}
                </Ajuste>
              ) : null}
              <Ajuste
                escolhido={item.estado === 'conferido'}
                desenho={<Check aria-hidden />}
                onClick={() => kit.marcar(item.id)}
              >
                {c.botao[item.estado]}
              </Ajuste>
            </Ajustes>
          </>
        )
        return abre ? (
          <Pedaco key={item.id} nome={c.titulos[item.id]} abre selo={selo}>
            {conferencia}
          </Pedaco>
        ) : (
          <section key={item.id} aria-label={c.titulos[item.id]} className="mld-caixa">
            <div className="kz-linha">
              <b className="mld-cresce">{c.titulos[item.id]}</b>
              {selo}
            </div>
            {conferencia}
          </section>
        )
      })}
      <Pedaco nome={c.usar} escrito={false} abre={abre} aberto>
        <p className="kz-apoio">
          {kit.peso.status === 'ok'
            ? c.peso(kit.peso.kb, kit.peso.cabe)
            : kit.peso.status === 'falhou'
              ? c.pesoFalhou
              : c.pesoMedindo}
        </p>
        <UsarNoJogo kit={kit} nome={c.usar} />
      </Pedaco>
    </>
  )
}

/** Só com tudo conferido o modelo vai; antes disso o botão diz o que falta. */
function UsarNoJogo({ kit, nome }: { kit: InventorScene; nome: string }): JSX.Element {
  return (
    <Botao
      papel="projeto"
      cheio
      icone={Gamepad2}
      aria-disabled={!kit.todasConferidas || undefined}
      aria-busy={kit.usando}
      onClick={kit.usarNoJogo}
    >
      {nome}
    </Botao>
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
  voice,
  authorNickname,
  onRestore,
  viewportFactory,
}: {
  kit: InventorScene
  document: MoldaSceneDocument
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
      <PainelDaFerramenta
        titulo={p.plano.titulo}
        largo
        onFechar={kit.closePainel}
        selo={<Selo>{p.plano.resumo(feitas, kit.plano.length)}</Selo>}
      >
        <p className="kz-apoio">{kit.planFromHost ? p.plano.nota : p.plano.notaPropria}</p>
        <ol className="mld-lista">
          {kit.plano.map((part) => {
            const dep = part.dependsOn
              ? kit.plano.find((entry) => entry.id === part.dependsOn)
              : undefined
            const espera = dep && dep.state !== 'feito' && part.state !== 'feito'
            const estado = p.plano.estados[part.state]
            return (
              <li key={part.id} className="mld-caixa">
                <div className="kz-linha">
                  <b className="mld-cresce">{part.name}</b>
                  <Ajuste
                    data-estado={part.state}
                    desenho={part.state === 'feito' ? <Check aria-hidden /> : undefined}
                    aria-label={p.plano.avancar(part.name, estado)}
                    onClick={() => kit.avancarParte(part.id)}
                  >
                    {estado}
                  </Ajuste>
                </div>
                {dep ? (
                  <span className="kz-apoio" data-espera={espera || undefined}>
                    {espera ? p.plano.espera(dep.name) : p.plano.depende(dep.name)}
                  </span>
                ) : null}
                <span className="kz-apoio">{p.plano.comoConfiro(part.check)}</span>
                {part.state !== 'feito' ? (
                  <Passo
                    nome={p.plano.estimei(part.estimate)}
                    menos={p.plano.menos}
                    mais={p.plano.mais}
                    onMudar={(aumenta) => kit.estimar(part.id, aumenta ? 1 : -1)}
                  />
                ) : (
                  <span className="kz-apoio">
                    {part.took
                      ? p.plano.levou(part.estimate, part.took)
                      : p.plano.estimei(part.estimate)}
                  </span>
                )}
              </li>
            )
          })}
        </ol>
        <form
          className="mld-caixa"
          onSubmit={(event) => {
            event.preventDefault()
            kit.porNoPlano()
          }}
        >
          <Campo
            rotulo={p.plano.nova}
            name="parte"
            value={kit.novaParte}
            maxLength={48}
            placeholder={p.plano.nova}
            onChange={(event) => kit.setNovaParte(event.target.value)}
          />
          <Campo
            rotulo={p.plano.como}
            name="como"
            value={kit.novaComo}
            maxLength={80}
            placeholder={p.plano.como}
            onChange={(event) => kit.setNovaComo(event.target.value)}
          />
          <CampoDeLista
            rotulo={p.plano.dependeDe}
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
          </CampoDeLista>
          <Botao type="submit" papel="projeto">
            {p.plano.por}
          </Botao>
        </form>
      </PainelDaFerramenta>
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
      <PainelDaFerramenta
        titulo={p.versoes.titulo}
        largo
        onFechar={kit.closePainel}
        selo={<Selo>{p.versoes.conta(kit.versions.length, CREATION_VERSION_LIMITS.max)}</Selo>}
      >
        <ul className="mld-lista">
          {todas.map((entry) => {
            const partes =
              entry.id === 'agora'
                ? { nome: entry.name, porque: '' }
                : inventorPartesDaVersao(entry.name)
            const na = kit.comparar.includes(entry.id)
            return (
              <li key={entry.id} className="mld-item">
                <span className="mld-cresce">
                  <b>{partes.nome}</b>
                  <span className="kz-apoio">
                    {entry.id === 'agora' ? p.versoes.semGuardar : horaDe(entry.createdAt)}
                  </span>
                  {partes.porque ? <span className="kz-apoio">{partes.porque}</span> : null}
                </span>
                <Ajuste
                  escolhido={na}
                  aria-label={p.versoes.compararLabel(partes.nome)}
                  onClick={() => kit.alternarComparar(entry.id, partes.nome)}
                >
                  {p.versoes.comparar}
                </Ajuste>
                {entry.id !== 'agora' ? (
                  <Ajuste
                    aria-label={p.versoes.voltarLabel(partes.nome)}
                    onClick={() => kit.voltarVersao(entry.id)}
                  >
                    {p.versoes.voltar}
                  </Ajuste>
                ) : null}
              </li>
            )
          })}
        </ul>
        <div className="kz-linha">
          <NomeDoPedaco>{p.versoes.comparar}</NomeDoPedaco>
          <Ajustes nome={p.versoes.deQualLado} colunas={2}>
            {(['frente', 'cima'] as const).map((id) => (
              <Ajuste
                key={id}
                escolhido={kit.compararVista === id}
                onClick={() => kit.setCompararVista(id)}
              >
                {p.versoes.lados[id]}
              </Ajuste>
            ))}
          </Ajustes>
        </div>
        {kit.comparar.length ? (
          <div className="mld-dupla">
            {kit.comparar.map((id) => {
              const entry = todas.find((item) => item.id === id)
              if (!entry) return null
              const nome = id === 'agora' ? entry.name : inventorPartesDaVersao(entry.name).nome
              const marcados = kit.criterios[id] ?? { jogo: false, ideia: false }
              return (
                <div key={id} className="mld-figura">
                  <Desenho
                    document={docDe(id)}
                    vista={kit.compararVista}
                    label={p.versoes.desenho(nome, p.versoes.ladoFrase[kit.compararVista])}
                  />
                  <b>{nome}</b>
                  {(['jogo', 'ideia'] as const).map((criterio) => (
                    <Ajuste
                      key={criterio}
                      desenho={<Check aria-hidden />}
                      escolhido={marcados[criterio]}
                      onClick={() => kit.marcarCriterio(id, criterio)}
                    >
                      {p.versoes.criterios[criterio]}
                    </Ajuste>
                  ))}
                </div>
              )
            })}
          </div>
        ) : null}
        <span className="kz-apoio">{p.versoes.criteriosNota}</span>
        <form
          className="mld-caixa"
          onSubmit={(event) => {
            event.preventDefault()
            kit.guardarVersao()
          }}
        >
          <Campo
            rotulo={p.versoes.nome}
            name="versao"
            value={kit.versionName}
            maxLength={28}
            placeholder={p.versoes.nome}
            onChange={(event) => kit.setVersionName(event.target.value)}
          />
          <Campo
            rotulo={p.versoes.porque}
            name="porque"
            value={kit.porqueVersao}
            maxLength={30}
            placeholder={p.versoes.porque}
            onChange={(event) => kit.setPorqueVersao(event.target.value)}
          />
          <Botao type="submit" papel="projeto">
            {p.versoes.guardar}
          </Botao>
        </form>
      </PainelDaFerramenta>
    )
  }
  if (kit.painel === 'registro') {
    const r = p.registro
    return (
      <PainelDaFerramenta titulo={r.titulo} onFechar={kit.closePainel}>
        <p className="kz-apoio">{r.nota}</p>
        <ul className="kz-pedaco">
          {kit.testLog.map((test) => (
            <li key={test.id} className="mld-caixa" data-estado={test.status}>
              <div className="kz-linha">
                <SeloDoEstado estado={test.status}>{r.estados[test.status]}</SeloDoEstado>
                <span className="kz-apoio">{quando(test.at)}</span>
              </div>
              <p className="kz-nome">{test.text}</p>
              {test.checkId ? (
                <span className="kz-apoio">{r.ligada(copy.conferir.titulos[test.checkId])}</span>
              ) : null}
              {test.seen ? <p className="kz-apoio">{r.viu(test.seen)}</p> : null}
              {test.status === 'aberta' ? (
                <div className="kz-linha">
                  <Ajuste onClick={() => kit.fecharHipotese(test.id, true)}>{r.confirmou}</Ajuste>
                  <Ajuste onClick={() => kit.fecharHipotese(test.id, false)}>
                    {r.naoConfirmou}
                  </Ajuste>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
        <NomeDoPedaco>{r.comecos}</NomeDoPedaco>
        <div className="kz-pedaco">
          {r.inicios[kit.tarefa].map(([texto, liga]) => (
            <Ajuste key={texto} onClick={() => kit.comecar(texto, liga)}>
              {texto}
            </Ajuste>
          ))}
        </div>
        <form
          className="kz-linha"
          onSubmit={(event) => {
            event.preventDefault()
            kit.guardarHipotese()
          }}
        >
          <Campo
            rotulo={r.nova}
            name="hipotese"
            value={kit.hipotese}
            maxLength={120}
            placeholder={r.placeholder}
            onChange={(event) => kit.setHipotese(event.target.value)}
          />
          {voice ? <span>{voice({ rotulo: r.falar, onTexto: kit.ouvido })}</span> : null}
          <Botao type="submit" papel="projeto">
            {r.guardar}
          </Botao>
        </form>
      </PainelDaFerramenta>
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
      <PainelDaFerramenta titulo={a.titulo} onFechar={kit.closePainel}>
        <dl className="mld-ficha">
          {ficha.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <div className="kz-pedaco">
          {arquivos ? (
            <>
              <Ajuste onClick={kit.baixarEditavel}>
                {a.baixar} <span className="kz-apoio">.molda.json · {kit.tamanhoArquivo} KB</span>
              </Ajuste>
              <Ajuste onClick={kit.baixarGlb}>
                {a.glb}{' '}
                <span className="kz-apoio">
                  .glb{kit.peso.status === 'ok' && kit.peso.kb ? ` · ${kit.peso.kb} KB` : ''}
                </span>
              </Ajuste>
              <span className="kz-apoio">{a.glbNota}</span>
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
                <Ajuste onClick={() => kit.setTrazendo(true)}>{a.trazer}</Ajuste>
                <span className="kz-apoio">{a.trazerNota}</span>
              </>
            )
          ) : null}
        </div>
        <NomeDoPedaco>{a.creditos}</NomeDoPedaco>
        <ul className="kz-pedaco">
          {kit.credits.length ? (
            kit.credits.map((credit) => (
              <li key={credit.id} className="mld-item">
                <SeloDoEstado estado={credit.kind}>{a.tipos[credit.kind]}</SeloDoEstado>
                <span>{credit.text}</span>
              </li>
            ))
          ) : (
            <li className="kz-apoio">{a.semCreditos}</li>
          )}
        </ul>
        <Ajustes nome={a.tipoGrupo} colunas={2}>
          {(['mim', 'reuso', 'ajuda'] as const).map((id) => (
            <Ajuste key={id} escolhido={kit.credTipo === id} onClick={() => kit.setCredTipo(id)}>
              {a.tipos[id]}
            </Ajuste>
          ))}
        </Ajustes>
        <form
          className="kz-linha"
          onSubmit={(event) => {
            event.preventDefault()
            kit.guardarCredito()
          }}
        >
          <Campo
            rotulo={a.creditoLabel}
            name="credito"
            value={kit.credTexto}
            maxLength={80}
            placeholder={a.dicas[kit.credTipo]}
            onChange={(event) => kit.setCredTexto(event.target.value)}
          />
          <Botao type="submit" papel="projeto">
            {a.guardar}
          </Botao>
        </form>
      </PainelDaFerramenta>
    )
  }
  if (kit.painel === 'apoios') {
    const ap = p.apoios
    return (
      <PainelDaFerramenta titulo={ap.titulo} onFechar={kit.closePainel}>
        <ApoiosDaFerramenta
          apoios={INVENTOR_APOIOS.map((id) => ({
            id,
            nome: ap.itens[id][0],
            frase: ap.itens[id][1],
            ligado: kit.apoios[id],
            trocar: () => kit.toggleApoio(id),
          }))}
        />
      </PainelDaFerramenta>
    )
  }
  return null
}

/** As teclas do que mais se faz, para o rodapé. */
export const teclasDoInventor = () =>
  [
    [inventorTecla('tool.move').toUpperCase(), copy.footer.atalhos.mover],
    [inventorTecla('tool.rotate').toUpperCase(), copy.footer.atalhos.girar],
    [inventorTecla('tool.scale').toUpperCase(), copy.footer.atalhos.tamanho],
    ['1 a 5', copy.footer.atalhos.vistas],
  ] as const

export function InventorFooter({ kit }: { kit: InventorScene }): JSX.Element {
  return (
    <RodapeDaFerramenta
      dica={kit.phrase.text}
      // Os nomes escolhidos pela criança ficam só na tela.
      ouvir={kit.phrase.own ? copy.say.tarefa[kit.tarefa] : kit.phrase.text}
      teclas={kit.apoios.atalhos ? teclasDoInventor() : []}
    />
  )
}

// As partes que o Arquiteto (17/12/2026) reusa na coluna dele (a mesma oficina, nunca uma cópia).
export {
  Animar as InventorAnimar,
  Conferir as InventorConferir,
  Desenho as InventorDesenho,
  Escolhida as InventorEscolhida,
  Montar as InventorMontar,
  Partes as InventorPartes,
  Pintar as InventorPintar,
  UsarNoJogo as InventorUsarNoJogo,
}
