/**
 * O que a tela do Molda do Construtor (17/12/2026, prancha 3 do canvas do Construtor) decide e
 * muda no documento. A casca é a da Faísca e do Explorador (`FaiscaSceneWorkshop`,
 * `band="construtor"`); este hook guarda o estado da faixa (a peça e o grupo escolhidos, o jeito,
 * o boneco, o Medir, o Prever, o Plano, as Versões e as conferências) e cada ação vira UM `run` da
 * oficina (um desfazer). As contas puras moram em `construtorScene.ts`.
 *
 * As frases dizem o nome que a criança deu às peças: `phrase.own` marca as frases com texto dela,
 * que nunca vão para a voz da plataforma (a oficina usa a voz do aparelho para essas).
 */
import { CREATION_VERSION_LIMITS } from '@sistemazero/core/creations/named-versions'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  CONSTRUTOR_SCENE_COPY,
  type ConstrutorApoio,
  type ConstrutorMedidaId,
  oNome,
} from '../../../../core/faiscaSceneCopy'
import { base64ToBytes } from '../../../../core/skinCodec'
import { triggerDownload } from '../../../../export/download'
import {
  deleteSceneNodes,
  groupSceneNodes,
  renameSceneNode,
  reparentSceneNodes,
  setSceneNodeFlag,
  transformSceneNodes,
} from '../../../../scene/commands'
import type { MoldaSceneDocument } from '../../../../scene/document'
import { identityMatrix } from '../../../../scene/matrix'
import { patchScenePieceAppearance } from '../../../../scene/pieceAppearance'
import {
  addScenePrimitiveStacked,
  duplicateSceneNodesSettled,
  scaleSceneNodesOnBase,
  scenePieceBounds,
  sceneRestingPlace,
  settleSceneNodes,
  stretchSceneNodes,
} from '../../../../scene/placement'
import { restoreSceneVersion, saveSceneVersion } from '../../../../scene/sceneVersions'
import type { EditorStore } from '../../../../state/editorStore'
import type { SceneViewportPort } from '../../../../viewport/sceneViewportTypes'
import { type SceneTurntableStop, turntableDirection } from '../../../../viewport/viewportCamera'
import { adjustScene } from '../sceneAdjustment'
import type { useSceneWorkshop } from '../useSceneWorkshop'
import {
  CONSTRUTOR_COLORS,
  CONSTRUTOR_PIECES,
  type ConstrutorConferencia,
  type ConstrutorJeito,
  type ConstrutorParte,
  type ConstrutorPrevisao,
  type ConstrutorView,
  casasDaMesa,
  construtorAlinhada,
  construtorBoneco,
  construtorConferir,
  construtorEncaixe,
  construtorEscala,
  construtorFaixa,
  construtorFrente,
  construtorMedida,
  construtorMedidas,
  construtorMoverDelta,
  construtorPassoDeTamanho,
  construtorPrevisaoDobro,
  construtorPrevisaoGiro,
  construtorRespostaDaPrevisao,
  construtorTravada,
  coveredMeshes,
  guardarPlano,
  lerPlano,
  nomeDaCopia,
  nomeDaPecaNova,
  nomeDeFabrica,
  nomeDoGrupo,
} from './construtorScene'
import { exploradorMesaHalf } from './exploradorScene'
import { faiscaPieceOf, faiscaRgba, faiscaSwatchOf } from './faiscaScene'

const say = CONSTRUTOR_SCENE_COPY.say

type Workshop = ReturnType<typeof useSceneWorkshop>

export interface ConstrutorPhrase {
  text: string
  /** A frase leva texto da criança (o nome de uma peça, de uma versão, de uma parte do plano). */
  own: boolean
}

export type ConstrutorDialog = 'apoios' | 'plano' | 'versoes' | 'conferir' | null

/** Uma pergunta do Prever esperando a resposta, com o que fazer depois. */
interface Pendente {
  previsao: ConstrutorPrevisao
  aplicar(): string | null
}

const newVersionId = () =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `v${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`

function translate(document: MoldaSceneDocument, ids: readonly string[], dx: number, dz: number) {
  if (!dx && !dz) return document
  const delta = identityMatrix()
  delta[12] = dx
  delta[14] = dz
  return transformSceneNodes(document, ids, delta)
}

/** Os limites de verdade da escolha (o telhado pela base real); `null` sem nada visível. */
function boundsOf(document: MoldaSceneDocument, ids: readonly string[]) {
  if (!ids.length) return null
  try {
    return sceneRestingPlace(document, ids)
  } catch {
    return null
  }
}

/** Depois de girar ou dobrar: as casas (com encaixe quando a escolha ficou reta) e o assentar. */
function fitAndSettle(
  document: MoldaSceneDocument,
  ids: readonly string[],
  half: number,
  snap: boolean,
): MoldaSceneDocument {
  const place = boundsOf(document, ids)
  if (!place) return document
  const [dx, dz] = construtorEncaixe(place.bounds, half, snap && construtorAlinhada(document, ids))
  return settleSceneNodes(translate(document, ids, dx, dz), ids)
}

export function useConstrutorScene({
  active,
  editor,
  workshop,
  viewport,
  stop,
  setStop,
  looking,
  setLooking,
  setView,
  backup,
  planParts,
}: {
  active: boolean
  editor: EditorStore<MoldaSceneDocument>
  workshop: Workshop
  viewport: SceneViewportPort | null
  stop: SceneTurntableStop
  setStop(stop: SceneTurntableStop): void
  looking: boolean
  setLooking(looking: boolean): void
  setView(view: ConstrutorView): void
  backup(): boolean
  planParts?: ReadonlyArray<{ id: string; name: string }>
}) {
  const { document, selected, run } = workshop
  const [phrase, setPhraseState] = useState<ConstrutorPhrase>({ text: say.hint, own: false })
  const setPhrase = useCallback((text: string, own = false) => setPhraseState({ text, own }), [])
  const [aba, setAba] = useState<'peca' | 'partes'>('peca')
  const [jeito, setJeito] = useState<ConstrutorJeito>('mover')
  const [dois, setDois] = useState(false)
  const [prever, setPrever] = useState(true)
  const [pendente, setPendente] = useState<Pendente | null>(null)
  const [dialog, setDialog] = useState<ConstrutorDialog>(null)
  const [editingName, setEditingName] = useState(false)
  const [draft, setDraft] = useState('')
  const [versionName, setVersionName] = useState('')
  const [vistas, setVistas] = useState<ReadonlySet<ConstrutorView>>(() => new Set(['mesa']))
  // O boneco de comparar: ligado, a casa onde está, se está escolhido e se já foi usado.
  const [boneco, setBoneco] = useState(false)
  const [bonecoCasa, setBonecoCasa] = useState<{ coluna: number; fileira: number } | null>(null)
  const [bonecoSel, setBonecoSel] = useState(false)
  const [bonecoUsado, setBonecoUsado] = useState(false)
  const [medir, setMedir] = useState(false)
  const [medirAlvo, setMedirAlvo] = useState<string | null>(null)
  // A peça escolhida quando o alvo é o grupo dela (a oficina escolhe o grupo inteiro).
  const remembered = useRef<string | null>(null)
  const [plano, setPlano] = useState<ConstrutorParte[]>(() =>
    active ? lerPlano(document.id, planParts) : [],
  )
  const [parteNova, setParteNova] = useState('')

  const nodes = useMemo(() => new Map(document.nodes.map((node) => [node.id, node])), [document])
  const half = useMemo(() => exploradorMesaHalf(document), [document])
  const casas = casasDaMesa(half)
  const primary = workshop.primary
  const groupChosen = primary?.kind === 'group' ? primary : undefined
  // A peça: a escolhida, ou a lembrada dentro do grupo escolhido (ou a primeira dele).
  const pieceId = useMemo(() => {
    if (bonecoSel) return null
    if (primary?.kind === 'mesh') return primary.id
    if (!groupChosen) return null
    const inside = coveredMeshes(document, [groupChosen.id])
    return remembered.current && inside.includes(remembered.current)
      ? remembered.current
      : (inside[0] ?? null)
  }, [bonecoSel, primary, groupChosen, document])
  const piece = pieceId ? nodes.get(pieceId) : undefined
  const parentGroup = useMemo(() => {
    const parent = piece?.parentId ? nodes.get(piece.parentId) : undefined
    return parent?.kind === 'group' ? parent : undefined
  }, [piece, nodes])
  const alvo: 'peca' | 'grupo' = groupChosen ? 'grupo' : 'peca'
  const target = useMemo(() => (bonecoSel ? [] : selected), [bonecoSel, selected])
  /** Quem a frase cita: "a tábua" ou "o grupo Ponte". */
  const quemNome = groupChosen ? nomeDoGrupo(groupChosen.name) : (piece?.name ?? '')
  const firstGroup = useMemo(
    () => document.nodes.find((node) => node.kind === 'group' && node.parentId === null),
    [document],
  )

  const pieceBounds = useMemo(() => scenePieceBounds(document), [document])
  const place = useMemo(() => boundsOf(document, target), [document, target])
  const faixa = place ? construtorFaixa(place.bounds, half) : null
  const bonecoState = useMemo(() => {
    if (!boneco) return null
    const casa = bonecoCasa ?? { coluna: 0, fileira: casas - 1 }
    return construtorBoneco(pieceBounds, casa, half)
  }, [boneco, bonecoCasa, casas, pieceBounds, half])
  const medida = useMemo(() => {
    if (!medir || !pieceId || !medirAlvo || medirAlvo === pieceId || !nodes.has(medirAlvo))
      return null
    const a = boundsOf(document, [pieceId])
    const b = boundsOf(document, [medirAlvo])
    return a && b ? construtorMedida(a.bounds, b.bounds) : null
  }, [medir, pieceId, medirAlvo, nodes, document])

  // A setinha da frente: só no Girar, com uma peça (não o grupo) e no Mexer.
  const frente = useMemo(
    () =>
      jeito === 'girar' && !looking && pieceId && !groupChosen
        ? construtorFrente(document, pieceId)
        : null,
    [jeito, looking, pieceId, groupChosen, document],
  )

  // As referências do palco (o boneco, a linha do Medir e a setinha da frente): só na tela,
  // nunca no documento.
  useEffect(() => {
    if (!active) return
    viewport?.setReferenceGuide?.({
      boneco: bonecoState ? bonecoState.bounds : null,
      medida: medida ? { from: medida.from, to: medida.to } : null,
      frente,
    })
  }, [active, viewport, bonecoState, medida, frente])

  // O Prever responde ao que está escolhido agora: mudou a escolha ou o modo, a pergunta sai.
  // (Pela lista de ids: a miniatura refeita troca o documento sem mudar a escolha.)
  const selectedKey = selected.join('|')
  // biome-ignore lint/correctness/useExhaustiveDependencies: a escolha e o modo encerram a pergunta
  useEffect(() => {
    setPendente(null)
  }, [selectedKey, looking, jeito])

  const locked = (ids: readonly string[]) => {
    const name = construtorTravada(editor.getState().content, ids)
    if (name) setPhrase(say.locked(name), true)
    return name !== null
  }

  // ----- trilho -----
  const add = (index: number) => {
    if (looking) {
      setPhrase(say.lookRail)
      return
    }
    const entry = CONSTRUTOR_PIECES[index]
    if (!entry) return
    const before = editor.getState().content
    const name = nomeDaPecaNova(before, entry.label)
    const next = run((source) => {
      const created = addScenePrimitiveStacked(source, entry.kind, name, target)
      return patchScenePieceAppearance(created, created.nodes.at(-1)!.id, {
        baseColor: { kind: 'rgba', value: faiscaRgba(entry.color) },
      })
    }, 'created')
    if (!next) return
    const id = next.nodes.at(-1)!.id
    setBonecoSel(false)
    setAba('peca')
    setEditingName(true)
    setDraft('')
    const where = boundsOf(next, [id])
    setPhrase(
      say.added(
        entry.label,
        where ? construtorFaixa(where.bounds, exploradorMesaHalf(next)).texto : '',
      ),
    )
  }

  // ----- escolher -----
  const pick = (id: string | null, additive = false) => {
    if (looking) {
      setPhrase(say.lookTap)
      return
    }
    if (medir && pieceId && id && id !== pieceId && nodes.get(id)?.kind === 'mesh') {
      setMedirAlvo(id)
      const a = boundsOf(document, [pieceId])
      const b = boundsOf(document, [id])
      if (a && b) {
        const m = construtorMedida(a.bounds, b.bounds)
        setPhrase(say.measured(piece?.name ?? '', nodes.get(id)!.name, m.dx, m.dz, boneco), true)
      }
      return
    }
    setBonecoSel(false)
    setEditingName(false)
    workshop.select(id, additive)
    if (!id || additive) return
    const node = nodes.get(id)
    if (node) setPhrase(say.chosen(node.name), true)
  }
  const pickBoneco = () => {
    if (!boneco) return
    workshop.select(null, false)
    setBonecoSel(true)
    setJeito('mover')
    setAba('peca')
    setPhrase(say.bonecoOnly)
  }
  const pickTarget = (next: 'peca' | 'grupo') => {
    if (!piece || !parentGroup) return
    remembered.current = piece.id
    workshop.select(next === 'grupo' ? parentGroup.id : piece.id, false)
    setPhrase(
      next === 'grupo'
        ? say.targetGroup(nomeDoGrupo(parentGroup.name))
        : say.targetPiece(piece.name),
      true,
    )
  }
  const pickJeito = (next: ConstrutorJeito) => {
    setJeito(next)
    setPhrase(next === 'cor' ? say.way.cor(quemNome) : say.way[next], next === 'cor')
  }

  // ----- Mexer e Olhar, vistas -----
  const changeMode = (next: boolean) => {
    if (next === looking) return
    workshop.cancelGesture()
    setLooking(next)
    setEditingName(false)
    if (!next) setStop(0)
    setPhrase(next ? say.toLook : say.toMove)
  }
  const pickView = (next: ConstrutorView) => {
    workshop.cancelGesture()
    setView(next)
    setVistas((before) => (before.has(next) ? before : new Set([...before, next])))
    setPhrase(say.view[next])
  }
  const turnTable = () => {
    workshop.cancelGesture()
    setStop(((stop + 1) % 4) as SceneTurntableStop)
    setPhrase(say.turned)
  }

  // ----- apoios do palco -----
  const toggleDois = () => {
    if (!dois) setPhrase(say.two)
    setDois(!dois)
  }
  const toggleBoneco = () => {
    if (boneco) {
      setBoneco(false)
      setBonecoSel(false)
      return
    }
    setBoneco(true)
    setBonecoUsado(true)
    setBonecoSel(true)
    workshop.select(null, false)
    setJeito('mover')
    setAba('peca')
    setPhrase(say.boneco)
  }
  const toggleMedir = () => {
    setMedirAlvo(null)
    if (medir) {
      setMedir(false)
      return
    }
    setMedir(true)
    setPhrase(piece ? say.measure(piece.name) : say.measureFirst, !!piece)
  }

  // ----- Prever -----
  const ask = (previsao: ConstrutorPrevisao | null, aplicar: () => string | null) => {
    if (prever && previsao) {
      setPendente({ previsao, aplicar })
      setPhrase(say.predictAsk)
      return
    }
    const text = aplicar()
    if (text) setPhrase(text, true)
  }
  const answer = (escolha: string | null) => {
    if (!pendente) return
    setPendente(null)
    const done = pendente.aplicar()
    if (done === null) return
    setPhrase(construtorRespostaDaPrevisao(pendente.previsao, escolha), true)
  }

  // ----- Mover pelo mapa -----
  const moveTo = (coluna: number, fileira: number) => {
    if (bonecoSel) {
      setBonecoCasa({ coluna, fileira })
      const next = construtorBoneco(pieceBounds, { coluna, fileira }, half)
      const texto = construtorFaixa(next.bounds, half).texto
      const over = next.acima ? nodes.get(next.acima.id) : undefined
      setPhrase(
        over && next.acima
          ? say.bonecoUnder(over.name, next.acima.altura, next.acima.folga < 1e-3)
          : next.subiu
            ? say.bonecoUp(texto)
            : say.bonecoMoved(texto),
        !!over,
      )
      return
    }
    if (!target.length || !place || locked(target)) return
    const [dx, dz] = construtorMoverDelta(place.bounds, { coluna, fileira }, half)
    const ids = [...target]
    const next = run((source) => settleSceneNodes(translate(source, ids, dx, dz), ids))
    if (!next) return
    const after = boundsOf(next, ids)
    if (!after) return
    const apoio: ConstrutorApoio | null = groupChosen
      ? null
      : after.supports.length
        ? { kind: 'em-cima', of: after.supports.map((id) => nodes.get(id)?.name ?? '') }
        : after.ground
          ? { kind: 'chao' }
          : null
    setPhrase(
      say.moved(quemNome, construtorFaixa(after.bounds, exploradorMesaHalf(next)).texto, apoio),
      true,
    )
  }

  // ----- Tamanho -----
  const medidas = useMemo(
    () =>
      piece && !groupChosen && place
        ? construtorMedidas(faiscaPieceOf(document, piece.id, CONSTRUTOR_PIECES), place.bounds)
        : [],
    [piece, groupChosen, place, document],
  )
  const resize = (id: ConstrutorMedidaId, maior: boolean) => {
    const medida = medidas.find((entry) => entry.id === id)
    if (!medida || !piece || locked(target)) return
    if (!construtorAlinhada(editor.getState().content, target)) {
      setPhrase(say.sizeTurned)
      return
    }
    const step = construtorPassoDeTamanho(medida.size, maior, half)
    if (!step.ok) {
      setPhrase(step.reason === 'min' ? say.sizeMin : say.sizeMax(casas))
      return
    }
    const ids = [...target]
    const next = run((source) =>
      settleSceneNodes(
        medida.axes.reduce((doc, axis) => stretchSceneNodes(doc, ids, axis, step.size), source),
        ids,
      ),
    )
    if (next) setPhrase(say.sized(piece.name, id, maior, step.size / 2), true)
  }
  const scaleAll = (factor: 2 | 0.5) => {
    if (!target.length || !place || locked(target)) return
    const ids = [...target]
    const covered = new Set(coveredMeshes(document, ids))
    const check = construtorEscala(
      pieceBounds.filter((entry) => covered.has(entry.id)).map((entry) => entry.bounds),
      place.bounds,
      factor,
      half,
    )
    if (!check.ok && check.reason === 'pequena') {
      setPhrase(say.tooSmall)
      return
    }
    const aplicar = () => {
      if (!check.ok) return say.noRoom
      const next = run((source) =>
        fitAndSettle(scaleSceneNodesOnBase(source, ids, factor), ids, half, false),
      )
      return next ? (factor > 1 ? say.doubled : say.halved) : null
    }
    ask(
      factor > 1
        ? construtorPrevisaoDobro(
            oNome(quemNome),
            check.ok,
            check.ok ? 0 : check.comprimento,
            casas,
          )
        : null,
      aplicar,
    )
  }

  // ----- Girar -----
  const spin = (eighths: -2 | -1 | 1 | 2) => {
    if (!target.length || !place || locked(target)) return
    const ids = [...target]
    const command = (source: MoldaSceneDocument) =>
      fitAndSettle(adjustScene(source, ids, 'rotate', [0, eighths * 45, 0]), ids, half, true)
    const fracao = Math.abs(eighths) === 2 ? '¼' : '⅛'
    const antes = construtorFaixa(place.bounds, half).texto
    let depois: string | null = null
    try {
      const after = boundsOf(command(editor.getState().content), ids)
      if (after) depois = construtorFaixa(after.bounds, half).texto
    } catch {
      depois = null
    }
    const aplicar = () => {
      const next = run(command)
      if (!next) return null
      const after = boundsOf(next, ids)
      return say.turned1(
        fracao,
        after ? construtorFaixa(after.bounds, exploradorMesaHalf(next)).texto : '',
      )
    }
    ask(
      depois === null
        ? null
        : construtorPrevisaoGiro(oNome(quemNome), fracao, antes, depois, eighths > 0 ? 1 : -1),
      aplicar,
    )
  }
  const tip = (lay: boolean) => {
    if (!piece || groupChosen || !place || locked(target)) return
    const b = place.bounds
    const height = b.max[1] - b.min[1]
    const length = Math.max(b.max[0] - b.min[0], b.max[2] - b.min[2])
    if (lay && height <= length + 1e-6) {
      setPhrase(say.alreadyLaid(piece.name), true)
      return
    }
    if (!lay && length <= height + 1e-6) {
      setPhrase(say.alreadyStood)
      return
    }
    const ids = [...target]
    const next = run((source) =>
      fitAndSettle(adjustScene(source, ids, 'rotate', [lay ? 90 : -90, 0, 0]), ids, half, true),
    )
    if (next) setPhrase(lay ? say.laid : say.stood)
  }

  // ----- Cor, Copiar, grupo, Tirar -----
  const paint = (hex: string, name: string) => {
    if (!target.length || locked(target)) return
    const ids = coveredMeshes(editor.getState().content, target)
    const next = run((source) =>
      ids.reduce(
        (doc, id) =>
          patchScenePieceAppearance(doc, id, {
            baseColor: { kind: 'rgba', value: faiscaRgba(hex) },
          }),
        source,
      ),
    )
    if (next) setPhrase(say.painted(name))
  }
  const copy = () => {
    if (!target.length) return
    const ids = [...target]
    const before = new Set(editor.getState().content.nodes.map((node) => node.id))
    const next = run((source) => {
      let doc = duplicateSceneNodesSettled(source, ids)
      const roots = doc.nodes.filter(
        (node) => !before.has(node.id) && (node.parentId === null || before.has(node.parentId)),
      )
      for (const [i, root] of roots.entries()) {
        const original = source.nodes.find((node) => node.id === ids[i])
        doc = renameSceneNode(doc, root.id, nomeDaCopia(doc, original?.name ?? root.name))
      }
      return doc
    }, 'created')
    if (!next) return
    const created = next.nodes
      .filter(
        (node) => !before.has(node.id) && (node.parentId === null || before.has(node.parentId)),
      )
      .map((node) => node.id)
    const where = boundsOf(next, created)
    if (where) setPhrase(say.copied(construtorFaixa(where.bounds, exploradorMesaHalf(next)).texto))
  }
  const remove = () => {
    if (!target.length || locked(target)) return
    const name = quemNome
    const ids = [...target]
    if (run((source) => deleteSceneNodes(source, ids), 'clear')) {
      setMedirAlvo(null)
      setPhrase(say.removed(name), true)
    }
  }
  const toggleGroup = () => {
    if (!piece) return
    const id = piece.id
    if (parentGroup) {
      const group = parentGroup
      const next = run((source) => {
        let doc = reparentSceneNodes(source, [id], group.parentId)
        if (!doc.nodes.some((node) => node.parentId === group.id))
          doc = deleteSceneNodes(doc, [group.id])
        return doc
      })
      if (next) {
        workshop.select(id, false)
        setPhrase(say.ungrouped(piece.name), true)
      }
      return
    }
    if (firstGroup) {
      const group = firstGroup
      if (run((source) => reparentSceneNodes(source, [id], group.id))) {
        workshop.select(id, false)
        setPhrase(say.grouped(piece.name, nomeDoGrupo(group.name)), true)
      }
      return
    }
    const name = nomeDaPecaNova(document, 'Grupo')
    if (run((source) => groupSceneNodes(source, [id], { name }))) {
      workshop.select(id, false)
      setPhrase(say.grouped(piece.name, nomeDoGrupo(name)), true)
    }
  }

  // ----- nome -----
  const startRename = () => {
    const node = groupChosen ?? piece
    if (!node) return
    setDraft(node.name)
    setEditingName(true)
  }
  const confirmRename = () => {
    const node = groupChosen ?? piece
    setEditingName(false)
    if (!node) return
    const name = draft.trim().slice(0, 48) || node.name
    const next = run((source) => renameSceneNode(source, node.id, name))
    if (next) setPhrase(nomeDeFabrica(name) ? say.factoryName(name) : say.renamed(name), true)
  }

  // ----- Partes -----
  const flag = (id: string, which: 'hidden' | 'locked') => {
    const node = nodes.get(id)
    if (!node) return
    const value = !node[which]
    if (run((source) => setSceneNodeFlag(source, [id], which, value)))
      setPhrase(
        which === 'hidden'
          ? value
            ? say.hidden(node.name)
            : say.shown(node.name)
          : value
            ? say.lockedNow(node.name)
            : say.unlocked(node.name),
        true,
      )
  }
  const pickPart = (id: string) => {
    setAba('peca')
    if (nodes.get(id)?.kind === 'group') {
      setBonecoSel(false)
      remembered.current = coveredMeshes(document, [id])[0] ?? null
      workshop.select(id, false)
      setPhrase(say.targetGroup(nomeDoGrupo(nodes.get(id)!.name)), true)
      return
    }
    pick(id)
  }

  // ----- Plano -----
  const savePlano = (next: ConstrutorParte[]) => {
    setPlano(next)
    guardarPlano(document.id, next)
  }
  const advancePart = (id: string) => {
    const item = plano.find((entry) => entry.id === id)
    if (!item) return
    const coluna = ((item.coluna + 1) % 3) as 0 | 1 | 2
    savePlano(plano.map((entry) => (entry.id === id ? { ...entry, coluna } : entry)))
    setPhrase(
      item.coluna === 0
        ? say.plan.doing(item.nome)
        : item.coluna === 1
          ? say.plan.done(item.nome)
          : say.plan.again(item.nome),
      true,
    )
  }
  const addPart = () => {
    const nome = parteNova.trim().slice(0, 60)
    if (!nome) return
    savePlano([...plano, { id: newVersionId(), nome, coluna: 0 }])
    setParteNova('')
    setPhrase(say.plan.added(nome), true)
  }

  // ----- Versões, imagem e arquivo -----
  const versions = document.versions ?? []
  const saveVersion = () => {
    const name = versionName.trim().slice(0, CREATION_VERSION_LIMITS.nameMax)
    if (!name) {
      setPhrase(say.version.noName)
      return
    }
    const count = versions.length
    let refused = false
    const next = run((source) => {
      const saved = saveSceneVersion(source, { name, now: Date.now(), id: newVersionId() })
      if (!saved) refused = true
      return saved ?? source
    })
    if (refused) {
      setPhrase(say.version.tooBig)
      return
    }
    if (!next) return
    setVersionName('')
    setPhrase(
      count >= CREATION_VERSION_LIMITS.max
        ? say.version.savedDropped(name)
        : say.version.saved(name),
      true,
    )
  }
  const restoreVersion = (id: string) => {
    const chosen = versions.find((version) => version.id === id)
    if (!chosen) return
    let refused = false
    const next = run((source) => {
      const restored = restoreSceneVersion(source, id, { now: Date.now(), newId: newVersionId() })
      if (!restored) refused = true
      return restored ?? source
    }, 'clear')
    if (refused || !next) {
      setPhrase(say.version.failed)
      return
    }
    setDialog(null)
    setPhrase(say.version.back(chosen.name), true)
  }
  const makeImage = () => {
    const [x, , z] = turntableDirection(stop)
    const image = viewport?.captureImage?.(1024, Math.atan2(x, z)) ?? null
    const prefix = 'data:image/png;base64,'
    let ok = false
    if (image?.startsWith(prefix)) {
      try {
        const bytes = base64ToBytes(image.slice(prefix.length))
        if (bytes?.length)
          ok = triggerDownload(
            new Blob([Uint8Array.from(bytes)], { type: 'image/png' }),
            `${document.name}.png`,
          )
      } catch {
        ok = false
      }
    }
    setPhrase(ok ? say.image.ready : say.image.failed)
  }
  const downloadFile = () => {
    if (backup()) setPhrase(say.file.ready)
  }

  // ----- Conferir -----
  const checks: ConstrutorConferencia[] = useMemo(
    () =>
      dialog === 'conferir'
        ? construtorConferir({ document, vistas, bonecoUsado, now: Date.now() })
        : [],
    [dialog, document, vistas, bonecoUsado],
  )
  const openDialog = (next: Exclude<ConstrutorDialog, null>) => {
    const opening = dialog !== next
    setDialog(opening ? next : null)
    if (!opening) return
    if (next === 'conferir') setPhrase(say.check)
    if (next === 'plano') setPlano(lerPlano(document.id, planParts))
    if (next === 'versoes') setVersionName('')
  }

  const undo = () => {
    if (!editor.getState().canUndo) return
    workshop.undo()
    setPendente(null)
    setPhrase(say.undone)
  }
  const redo = () => {
    if (!editor.getState().canRedo) return
    workshop.redo()
    setPendente(null)
    setPhrase(say.redone)
  }

  return {
    phrase,
    setPhrase,
    // estado
    aba,
    setAba,
    jeito,
    dois,
    prever,
    setPrever: (next: boolean) => {
      setPrever(next)
      setPendente(null)
    },
    setDois,
    pendente: pendente && !looking ? pendente.previsao : null,
    dialog,
    editingName,
    draft,
    setDraft,
    versionName,
    setVersionName,
    boneco,
    bonecoSel,
    bonecoState,
    medir,
    medirAlvo,
    plano,
    planFromHost: !!planParts?.length,
    parteNova,
    setParteNova,
    half,
    casas,
    // escolha
    piece,
    pieceId,
    alvo,
    groupChosen,
    parentGroup,
    firstGroup,
    quemNome,
    faixa,
    place,
    medidas,
    swatch: pieceId ? faiscaSwatchOf(document, pieceId) : null,
    nodeName: (id: string) => nodes.get(id)?.name ?? '',
    colors: CONSTRUTOR_COLORS,
    versions,
    checks,
    // ações
    add,
    pick,
    pickBoneco,
    pickTarget,
    pickJeito,
    changeMode,
    pickView,
    turnTable,
    toggleDois,
    toggleBoneco,
    toggleMedir,
    answer,
    moveTo,
    resize,
    scaleAll,
    spin,
    tip,
    paint,
    copy,
    remove,
    toggleGroup,
    startRename,
    confirmRename,
    cancelRename: () => setEditingName(false),
    flag,
    pickPart,
    advancePart,
    addPart,
    saveVersion,
    restoreVersion,
    makeImage,
    downloadFile,
    openDialog,
    closeDialog: () => setDialog(null),
    undo,
    redo,
  }
}

export type ConstrutorScene = ReturnType<typeof useConstrutorScene>
