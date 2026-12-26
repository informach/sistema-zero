/**
 * O que a tela do Molda do Inventor (17/12/2026, prancha 3 do canvas "Pinta e Molda para o
 * Inventor") decide e muda. A casca é a da Faísca, do Explorador e do Construtor
 * (`FaiscaSceneWorkshop`, `band="inventor"`); este hook guarda o estado da faixa (a tarefa, a
 * vista, o jeito, os apoios, os painéis) e cada ação no modelo vira UM `run` da oficina (um
 * desfazer). O trabalho do Inventor (plano, registro, créditos e conferências) mora DENTRO do
 * documento (formato 4, `scene/inventorFormat.ts`), também por `run`. As contas puras moram em
 * `inventorScene.ts`.
 *
 * As frases com texto da criança (nomes de peças, hipóteses, créditos) levam `own: true`: nunca
 * vão para a voz da plataforma (a oficina usa a voz do aparelho para essas).
 */
import {
  type InventorCheckId,
  type InventorCreditKind,
  type InventorPlanPart,
  inventorCheckState,
  inventorPartWaitsFor,
  newInventorId,
  nextInventorPartState,
  staleInventorChecks,
} from '@sistemazero/core/creations/inventor-work'
import { moldaContentFingerprint } from '@sistemazero/core/creations/molda-content-fingerprint'
import { CREATION_VERSION_LIMITS } from '@sistemazero/core/creations/named-versions'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useStore } from 'zustand'
import {
  INVENTOR_SCENE_COPY,
  type InventorApoioId,
  type InventorCameraId,
  type InventorCheckCopyId,
  type InventorJeitoId,
  type InventorMovimentoId,
  type InventorPainelId,
  type InventorTarefaId,
  type InventorVistaId,
  meioEmMeio,
  oNome,
} from '../../../../core/faiscaSceneCopy'
import { triggerDownload } from '../../../../export/download'
import {
  type ExportForStudioResult,
  exportLoadedSceneForStudio,
} from '../../../../export/studioLibrary'
import {
  deleteSceneNodes,
  groupSceneNodes,
  renameSceneNode,
  reparentSceneNodes,
  setSceneNodeFlag,
  transformSceneNodes,
} from '../../../../scene/commands'
import type { MoldaSceneDocument } from '../../../../scene/document'
import { sceneToJson } from '../../../../scene/documentJson'
import { patchSceneInventorWork, setSceneNodesNoContact } from '../../../../scene/inventorFormat'
import { identityMatrix } from '../../../../scene/matrix'
import { patchScenePieceAppearance, SCENE_FINISH_PRESETS } from '../../../../scene/pieceAppearance'
import {
  addScenePrimitiveStacked,
  scaleSceneNodesOnBase,
  stretchSceneNodes,
} from '../../../../scene/placement'
import { restoreSceneVersion, saveSceneVersion } from '../../../../scene/sceneVersions'
import type { EditorStore } from '../../../../state/editorStore'
import type { SceneReferenceGuideState } from '../../../../viewport/SceneReferenceGuide'
import type { SceneViewportPort } from '../../../../viewport/sceneViewportTypes'
import { adjustScene } from '../sceneAdjustment'
import { sceneCommand } from '../sceneCommandRegistry'
import type { useSceneWorkshop } from '../useSceneWorkshop'
import {
  construtorAlinhada,
  construtorTravada,
  coveredMeshes,
  nomeDaPecaNova,
} from './construtorScene'
import { exploradorMesaHalf } from './exploradorScene'
import { faiscaRgba } from './faiscaScene'
import {
  INVENTOR_APOIOS_INICIAIS,
  INVENTOR_BLOCK,
  INVENTOR_CAMERAS,
  INVENTOR_PIECES,
  INVENTOR_STEP,
  INVENTOR_VELOCIDADES,
  INVENTOR_VISTAS,
  type InventorApoios,
  type InventorRetrato,
  inventorAlinharPar,
  inventorAltura,
  inventorArquivo,
  inventorBounds,
  inventorCameraMostra,
  inventorCasas,
  inventorCerca,
  inventorComMovimento,
  inventorComparacao,
  inventorEixos,
  inventorFaltam,
  inventorGiro,
  inventorGiroTexto,
  inventorMedidas,
  inventorMedidasTexto,
  inventorModelo,
  inventorMovimento,
  inventorNomeDaVersao,
  inventorOrigemDosEixos,
  inventorPalco,
  inventorPar,
  inventorParceiro,
  inventorPartesDaVersao,
  inventorPlanoDoHost,
  inventorRelacao,
  inventorRobo,
  inventorSombras,
  inventorVezesORobo,
  paintSceneTop,
} from './inventorScene'

const copy = INVENTOR_SCENE_COPY
const say = copy.say

type Workshop = ReturnType<typeof useSceneWorkshop>

export interface InventorPhrase {
  text: string
  /** A frase leva texto da criança: nunca vai para a voz da plataforma. */
  own: boolean
}

type Mover = keyof typeof copy.mover
const MOVER: Record<Mover, [number, number, number]> = {
  esquerda: [-INVENTOR_STEP, 0, 0],
  direita: [INVENTOR_STEP, 0, 0],
  tras: [0, 0, -INVENTOR_STEP],
  frente: [0, 0, INVENTOR_STEP],
  subir: [0, INVENTOR_STEP, 0],
  descer: [0, -INVENTOR_STEP, 0],
}
export const INVENTOR_MOVER: readonly Mover[] = [
  'esquerda',
  'direita',
  'tras',
  'frente',
  'subir',
  'descer',
]
type Medida = keyof typeof copy.side.medidas
export const INVENTOR_MEDIDAS: readonly Medida[] = ['largura', 'altura', 'fundo']
const AXIS: Record<Medida, 0 | 1 | 2> = { largura: 0, altura: 1, fundo: 2 }

export interface InventorSketch {
  id: string
  name: string
  url: string
}

export interface InventorPeso {
  status: 'idle' | 'medindo' | 'ok' | 'falhou'
  kb: number
  cabe: boolean
}

const translate = (doc: MoldaSceneDocument, ids: readonly string[], d: readonly number[]) => {
  const delta = identityMatrix()
  delta[12] = d[0]!
  delta[13] = d[1]!
  delta[14] = d[2]!
  return transformSceneNodes(doc, ids, delta)
}

const dataUrlBlob = (url: string, type: string): Blob | null => {
  const at = url.indexOf(',')
  if (at < 0) return null
  try {
    const binary = atob(url.slice(at + 1))
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
    return new Blob([bytes], { type })
  } catch {
    return null
  }
}

/** O atalho de teclado de um comando da oficina comum (as letras REAIS: G, R, S). */
export const inventorTecla = (id: 'tool.move' | 'tool.rotate' | 'tool.scale') =>
  sceneCommand(id).shortcut?.keys[0] ?? ''

export function useInventorScene({
  active,
  editor,
  workshop,
  viewport,
  backup,
  planParts,
  pintaSketches,
  sendToGame,
  exportGlb = exportLoadedSceneForStudio,
  guideOwner = false,
}: {
  active: boolean
  /**
   * O Arquiteto (17/12/2026) usa este hook e desenha o guia do palco ele mesmo (`guia` + os eixos
   * do referencial e o fantasma da previsão): com `true`, este hook não chama `setReferenceGuide`.
   */
  guideOwner?: boolean
  editor: EditorStore<MoldaSceneDocument>
  workshop: Workshop
  viewport: SceneViewportPort | null
  backup(): boolean
  planParts?: ReadonlyArray<{ id: string; name: string }>
  pintaSketches?: {
    list(): Promise<Array<{ id: string; name: string }>>
    png(id: string): Promise<string | null>
  }
  /** "Usar no jogo": guarda e manda pelo caminho de sempre do Estúdio. */
  sendToGame?: () => Promise<'sent' | 'saved' | 'failed'>
  /** O .glb do Estúdio (o peso e o "Modelo para o jogo"); os testes passam um falso. */
  exportGlb?: (document: MoldaSceneDocument) => Promise<ExportForStudioResult>
}) {
  const { document, selected, run } = workshop
  const [phrase, setPhraseState] = useState<InventorPhrase>({ text: say.hint, own: false })
  const setPhrase = useCallback((text: string, own = false) => setPhraseState({ text, own }), [])
  const [tarefa, setTarefa] = useState<InventorTarefaId>('montar')
  const [vista, setVista] = useState<InventorVistaId>('perspectiva')
  const [camera, setCamera] = useState<InventorCameraId>('lado')
  const [jeito, setJeito] = useState<InventorJeitoId>('tamanho')
  const [painel, setPainel] = useState<InventorPainelId | null>(null)
  const [robo, setRobo] = useState(true)
  const [esboco, setEsboco] = useState<InventorSketch | null>(null)
  const [esbocoOn, setEsbocoOn] = useState(false)
  const [esbocoLista, setEsbocoLista] = useState<Array<{ id: string; name: string }> | null>(null)
  const [proporcao, setProporcao] = useState(false)
  const [espelho, setEspelho] = useState(true)
  const [apoios, setApoios] = useState<InventorApoios>(INVENTOR_APOIOS_INICIAIS)
  const [snap, setSnap] = useState<{ key: string; retrato: InventorRetrato } | null>(null)
  const [pintarAlvo, setPintarAlvo] = useState<'peca' | 'topo'>('peca')
  const [tocando, setTocando] = useState(false)
  const [fp, setFp] = useState<{ doc: MoldaSceneDocument; value: string | null } | null>(null)
  const [peso, setPeso] = useState<InventorPeso>({ status: 'idle', kb: 0, cabe: true })
  const [editingName, setEditingName] = useState(false)
  const [draft, setDraft] = useState('')
  const [novaParte, setNovaParte] = useState('')
  const [novaComo, setNovaComo] = useState('')
  const [novaDepende, setNovaDepende] = useState<string>('')
  const [versionName, setVersionName] = useState('')
  const [porqueVersao, setPorqueVersao] = useState('')
  const [comparar, setComparar] = useState<string[]>([])
  const [compararVista, setCompararVista] = useState<'frente' | 'cima'>('frente')
  const [criterios, setCriterios] = useState<Record<string, { jogo: boolean; ideia: boolean }>>({})
  const [hipotese, setHipotese] = useState('')
  const [hipLiga, setHipLiga] = useState<InventorCheckId | null>(null)
  const [credTipo, setCredTipo] = useState<InventorCreditKind>('reuso')
  const [credTexto, setCredTexto] = useState('')
  const [trazendo, setTrazendo] = useState(false)
  const [usando, setUsando] = useState(false)
  /** O modelo foi para o jogo, ou ficou guardado para o Estúdio trazer: a janela que conta. */
  const [usou, setUsou] = useState<'sent' | 'saved' | null>(null)

  const nodes = useMemo(() => new Map(document.nodes.map((node) => [node.id, node])), [document])
  const half = useMemo(() => exploradorMesaHalf(document), [document])
  const primary = workshop.primary
  const groupChosen = primary?.kind === 'group' ? primary : undefined
  const pieceId = useMemo(() => {
    if (primary?.kind === 'mesh') return primary.id
    if (!groupChosen) return null
    return coveredMeshes(document, [groupChosen.id])[0] ?? null
  }, [primary, groupChosen, document])
  const piece = pieceId ? nodes.get(pieceId) : undefined
  const parentGroup = useMemo(() => {
    const parent = piece?.parentId ? nodes.get(piece.parentId) : undefined
    return parent?.kind === 'group' ? parent : undefined
  }, [piece, nodes])
  const target = selected
  const selectionKey = selected.join('|')
  const quemNome = groupChosen?.name ?? piece?.name ?? ''
  const bounds = useMemo(() => inventorBounds(document, target), [document, target])
  const giro = pieceId && !groupChosen ? inventorGiro(document, pieceId) : 0
  const par = useMemo(
    () =>
      pieceId && !groupChosen && selected.length === 1 ? inventorPar(document, pieceId) : null,
    [pieceId, groupChosen, selected.length, document],
  )
  const relacao = useMemo(() => {
    if (!pieceId || groupChosen || !bounds) return ''
    const outra = inventorParceiro(document, pieceId)
    const b = outra ? inventorBounds(document, [outra]) : null
    const nome = outra ? nodes.get(outra)?.name : undefined
    return b && nome ? copy.side.relacao(nome, inventorRelacao(bounds, b)) : ''
  }, [pieceId, groupChosen, bounds, document, nodes])
  const modelo = useMemo(() => inventorModelo(document), [document])
  const palco = inventorPalco(tarefa, vista, camera)

  // A impressão do conteúdo de agora (as conferências comparam com ela). Enquanto a nova não sai,
  // vale a anterior; marcar uma conferência sempre recalcula na hora.
  useEffect(() => {
    if (!active) return
    let live = true
    const timer = setTimeout(() => {
      let json: unknown
      try {
        json = sceneToJson(document)
      } catch {
        if (live) setFp({ doc: document, value: null })
        return
      }
      void moldaContentFingerprint(json).then((value) => {
        if (live) setFp({ doc: document, value })
      })
    }, 120)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [active, document])
  const currentFp = fp?.value ?? null
  const checkState = (id: InventorCheckId) => inventorCheckState(document.checks, id, currentFp)
  const velhas = staleInventorChecks(document.checks, currentFp).length

  // O peso do .glb do modelo GUARDADO, só com o Conferir aberto (nada de exportar a cada toque).
  const savedAsset = useStore(editor, (state) => state.savedAsset)
  useEffect(() => {
    if (!active || tarefa !== 'conferir') return
    let live = true
    setPeso((before) => ({ ...before, status: 'medindo' }))
    const timer = setTimeout(() => {
      void exportGlb(savedAsset).then(
        (result) => {
          if (!live) return
          if (result.ok)
            setPeso({
              status: 'ok',
              kb: Math.max(1, Math.round(result.asset.bytes / 1024)),
              cabe: true,
            })
          else if (result.reason === 'asset-too-big') setPeso({ status: 'ok', kb: 0, cabe: false })
          else setPeso({ status: 'falhou', kb: 0, cabe: true })
        },
        () => {
          if (live) setPeso({ status: 'falhou', kb: 0, cabe: true })
        },
      )
    }, 600)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [active, tarefa, savedAsset, exportGlb])

  // As referências do palco: o robô, a caixa de contato (só no Conferir), os eixos e as sombras.
  // Só na tela: fora do toque, da foto e do GLB.
  const sombras = useMemo(
    () => (apoios.sombra ? inventorSombras(document) : []),
    [apoios.sombra, document],
  )
  const guia = useMemo<SceneReferenceGuideState>(
    () => ({
      boneco: null,
      medida: null,
      frente: null,
      robo: robo ? inventorRobo(modelo.bounds, half) : null,
      contato: tarefa === 'conferir' ? modelo.corpo : null,
      eixos: apoios.eixos
        ? { origin: inventorOrigemDosEixos(half), size: 3 * INVENTOR_BLOCK }
        : null,
      sombras,
    }),
    [robo, modelo, half, tarefa, apoios.eixos, sombras],
  )
  useEffect(() => {
    if (!active || guideOwner) return
    viewport?.setReferenceGuide?.(guia)
  }, [active, guideOwner, viewport, guia])

  // Ver mexer para quando a peça, a tarefa ou o documento mudam.
  // biome-ignore lint/correctness/useExhaustiveDependencies: a troca de escolha e de tarefa para o movimento
  useEffect(() => {
    if (!tocando) return
    workshop.animation.pause()
    workshop.animation.setClip(null, null)
    setTocando(false)
  }, [selectionKey, tarefa])

  const travada = (ids: readonly string[]) => {
    const name = construtorTravada(editor.getState().content, ids)
    if (!name) return false
    const node = editor.getState().content.nodes.find((entry) => entry.name === name)
    setPhrase(node?.kind === 'group' ? say.lockedGroup(name) : say.locked(name), true)
    return true
  }
  const precisaDePeca = () => {
    if (target.length) return false
    setPhrase(say.noPiece)
    return true
  }
  /** Guarda o "antes" da escolha na primeira mudança dela (o Comparar a mudança). */
  const lembrarAntes = () => {
    if (!pieceId || groupChosen || snap?.key === selectionKey) return
    const b = inventorBounds(editor.getState().content, [pieceId])
    if (b) setSnap({ key: selectionKey, retrato: { bounds: b, giro } })
  }

  // ----- trilho e escolha -----
  const add = (index: number) => {
    const entry = INVENTOR_PIECES[index]
    if (!entry) return
    const before = editor.getState().content
    const name = nomeDaPecaNova(before, entry.label)
    const next = run((source) => {
      const created = addScenePrimitiveStacked(source, entry.kind, name, [])
      return patchScenePieceAppearance(created, created.nodes.at(-1)!.id, {
        baseColor: { kind: 'rgba', value: faiscaRgba(entry.color) },
      })
    }, 'created')
    if (!next) return
    setTarefa('montar')
    const where = inventorBounds(next, [next.nodes.at(-1)!.id])
    setPhrase(say.added(name, where ? inventorCasas(where, exploradorMesaHalf(next)) : ''), true)
  }
  const pick = (id: string | null, additive = false) => {
    setEditingName(false)
    workshop.select(id, additive)
    if (!id || additive) return
    const node = nodes.get(id)
    if (!node) return
    if (node.kind === 'group')
      setPhrase(
        say.chosenGroup(
          node.name,
          coveredMeshes(document, [id]).map((entry) => nodes.get(entry)?.name ?? ''),
        ),
        true,
      )
    else setPhrase(say.chosen(node.name), true)
  }

  // ----- tarefas, vistas, palco -----
  const pickTarefa = (next: InventorTarefaId) => {
    workshop.cancelGesture()
    setTarefa(next)
    setPainel(null)
    setPhrase(say.tarefa[next])
  }
  const pickVista = (next: InventorVistaId) => {
    workshop.cancelGesture()
    setVista(next)
    setPhrase(say.vista[next])
  }
  const pickCamera = (next: InventorCameraId) => {
    setCamera(next)
    setPhrase(say.camera(copy.cameras[next]))
  }
  const toggleRobo = () => {
    setPhrase(robo ? say.roboOff : say.roboOn)
    setRobo(!robo)
  }
  const toggleEsboco = () => {
    if (esbocoOn) {
      setEsbocoOn(false)
      setEsbocoLista(null)
      setPhrase(say.esbocoOff)
      return
    }
    if (esboco) {
      setEsbocoOn(true)
      setPhrase(vista === 'frente' || vista === 'quatro' ? say.esbocoOn : say.esbocoOutra)
      return
    }
    if (!pintaSketches) return
    setPhrase(say.esbocoEscolha)
    void pintaSketches.list().then(
      (list) => setEsbocoLista(list),
      () => setEsbocoLista([]),
    )
  }
  const chooseEsboco = (id: string) => {
    const item = esbocoLista?.find((entry) => entry.id === id)
    if (!item || !pintaSketches) return
    void pintaSketches.png(id).then(
      (url) => {
        if (!url?.startsWith('data:image/png')) {
          setPhrase(say.esbocoFalhou)
          return
        }
        setEsboco({ id, name: item.name, url })
        setEsbocoOn(true)
        setEsbocoLista(null)
        setPhrase(vista === 'frente' || vista === 'quatro' ? say.esbocoOn : say.esbocoOutra)
      },
      () => setPhrase(say.esbocoFalhou),
    )
  }

  // ----- Montar -----
  const pickJeito = (next: InventorJeitoId) => {
    setJeito(next)
    setPhrase(next === 'tamanho' && proporcao ? say.jeito.tamanhoProporcao : say.jeito[next])
  }
  /** Aplica o comando na escolha e, com o espelho de montagem, no par (um desfazer só). */
  const mudar = (
    command: (source: MoldaSceneDocument, ids: readonly string[]) => MoldaSceneDocument,
    mirror: ((source: MoldaSceneDocument, par: string) => MoldaSceneDocument) | null,
    text: string,
  ) => {
    if (precisaDePeca() || travada(target)) return
    lembrarAntes()
    const ids = [...target]
    const comPar =
      espelho && par && pieceId && !construtorTravada(editor.getState().content, [par]) ? par : null
    let refused: string | null = null
    const next = run((source) => {
      try {
        let doc = command(source, ids)
        if (comPar && pieceId) {
          if (mirror) doc = mirror(doc, comPar)
          doc = inventorAlinharPar(doc, pieceId, comPar)
        }
        return doc
      } catch (error) {
        if (error instanceof RefusedError) {
          refused = error.message
          return source
        }
        throw error
      }
    })
    if (refused) {
      setPhrase(refused)
      return
    }
    if (next) setPhrase(`${text}${comPar ? say.mirrored : ''}`, true)
  }
  const mover = (direcao: Mover) => {
    const d = MOVER[direcao]
    mudar(
      (source, ids) => {
        const b = inventorBounds(source, ids)
        if (!b) return source
        if (b.min[1] + d[1] < -1e-6) throw new RefusedError(say.floor)
        const out = [0, 2].some(
          (axis) => b.min[axis]! + d[axis]! < -half - 1e-6 || b.max[axis]! + d[axis]! > half + 1e-6,
        )
        if (out) throw new RefusedError(say.edge)
        return translate(source, ids, d)
      },
      null,
      say.moved(quemNome, copy.mover[direcao]),
    )
  }
  const girar = (sentido: 'menos' | 'mais', oitavos: 1 | 2) => {
    const angle = (sentido === 'menos' ? -1 : 1) * oitavos * 45
    const fracao = apoios.graus ? `${oitavos * 45}°` : oitavos === 1 ? '⅛' : '¼'
    mudar(
      (source, ids) => adjustScene(source, ids, 'rotate', [0, angle, 0]),
      (source, other) => adjustScene(source, [other], 'rotate', [0, -angle, 0]),
      say.moved(quemNome, copy.girou(fracao, sentido)),
    )
  }
  const medir = (medida: Medida, maior: boolean) => {
    const axis = AXIS[medida]
    const delta = maior ? INVENTOR_STEP : -INVENTOR_STEP
    if (proporcao) {
      let factor = 1
      mudar(
        (source, ids) => {
          const b = inventorBounds(source, ids)
          if (!b) return source
          const size = b.max[axis] - b.min[axis]
          factor = (size + delta) / size
          const sizes = [0, 1, 2].map((i) => (b.max[i]! - b.min[i]!) * factor)
          if (sizes.some((value) => value < INVENTOR_STEP - 1e-6))
            throw new RefusedError(say.sizeMin)
          if (sizes[0]! > 2 * half + 1e-6 || sizes[2]! > 2 * half + 1e-6)
            throw new RefusedError(say.sizeMax)
          return scaleSceneNodesOnBase(source, ids, factor)
        },
        (source, other) => scaleSceneNodesOnBase(source, [other], factor),
        say.proportion,
      )
      return
    }
    let length = 0
    mudar(
      (source, ids) => {
        if (!construtorAlinhada(source, ids)) throw new RefusedError(say.sizeTurned)
        const b = inventorBounds(source, ids)
        if (!b) return source
        length = b.max[axis] - b.min[axis] + delta
        if (length < INVENTOR_STEP - 1e-6) throw new RefusedError(say.sizeMin)
        if (axis !== 1 && length > 2 * half + 1e-6) throw new RefusedError(say.sizeMax)
        return stretchSceneNodes(source, ids, axis, length)
      },
      (source, other) => stretchSceneNodes(source, [other], axis, length),
      say.sized(copy.medidaAdj[medida][maior ? 0 : 1]),
    )
  }
  const toggleProporcao = () => {
    setPhrase(proporcao ? say.proportionOff : say.proportionOn)
    setProporcao(!proporcao)
  }
  const toggleEspelho = () => {
    setPhrase(espelho ? say.mirrorOff : say.mirrorOn)
    setEspelho(!espelho)
  }

  // ----- nome e Partes -----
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
    if (name === node.name) return
    if (run((source) => renameSceneNode(source, node.id, name))) setPhrase(say.renamed(name), true)
  }
  const flag = (id: string, which: 'hidden' | 'locked') => {
    const node = nodes.get(id)
    if (!node) return
    const value = !node[which]
    if (!run((source) => setSceneNodeFlag(source, [id], which, value))) return
    const group = node.kind === 'group'
    setPhrase(
      which === 'hidden'
        ? value
          ? say.hidden(node.name)
          : say.shown(node.name)
        : group
          ? value
            ? say.groupLockedNow(node.name)
            : say.groupUnlocked(node.name)
          : value
            ? say.lockedNow(node.name)
            : say.unlocked(node.name),
      true,
    )
  }
  const novoGrupo = () => {
    if (!piece || parentGroup) return
    const id = piece.id
    const name = nomeDaPecaNova(document, 'Grupo')
    if (run((source) => groupSceneNodes(source, [id], { name }))) {
      workshop.select(id, false)
      setPhrase(say.grouped(piece.name, name), true)
    }
  }
  const porNoGrupo = (groupId: string) => {
    if (!piece || parentGroup) return
    const group = nodes.get(groupId)
    const id = piece.id
    if (group && run((source) => reparentSceneNodes(source, [id], groupId))) {
      workshop.select(id, false)
      setPhrase(say.grouped(piece.name, group.name), true)
    }
  }
  const tirarDoGrupo = () => {
    if (!piece || !parentGroup) return
    const id = piece.id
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
  }
  const remove = () => {
    if (precisaDePeca() || travada(target)) return
    const name = quemNome
    const ids = [...target]
    if (run((source) => deleteSceneNodes(source, ids), 'clear')) setPhrase(say.removed(name), true)
  }

  // ----- Pintar -----
  const cobertas = () => coveredMeshes(editor.getState().content, target)
  const pintar = (hex: string, nome: string) => {
    if (precisaDePeca() || travada(target)) return
    const ids = cobertas()
    const rgba = faiscaRgba(hex)
    let semTopo = false
    const next = run((source) =>
      ids.reduce((doc, id) => {
        if (pintarAlvo === 'topo') {
          const topo = paintSceneTop(doc, id, rgba)
          if (topo) return topo
          semTopo = true
        }
        return patchScenePieceAppearance(doc, id, { baseColor: { kind: 'rgba', value: rgba } })
      }, source),
    )
    if (!next) return
    if (semTopo) {
      setPhrase(say.noTop)
      return
    }
    const alvo = pintarAlvo === 'topo' ? `o topo d${oNome(quemNome)}` : oNome(quemNome)
    setPhrase(say.painted(alvo, nome), true)
  }
  const acabamento = (brilho: boolean) => {
    if (precisaDePeca() || travada(target)) return
    const ids = cobertas()
    const preset = brilho ? SCENE_FINISH_PRESETS.shiny : SCENE_FINISH_PRESETS.matte
    const next = run((source) =>
      ids.reduce((doc, id) => patchScenePieceAppearance(doc, id, preset), source),
    )
    if (next) setPhrase(say.finish(quemNome, brilho ? copy.side.brilho : copy.side.fosco), true)
  }

  // ----- Animar -----
  const movimento = pieceId ? inventorMovimento(document, pieceId) : null
  const pararDeMexer = () => {
    workshop.animation.pause()
    workshop.animation.setClip(null, null)
    setTocando(false)
  }
  const setMovimento = (kind: InventorMovimentoId) => {
    if (precisaDePeca() || !pieceId || !piece) return
    if (construtorTravada(editor.getState().content, [pieceId])) {
      setPhrase(say.motionLocked)
      return
    }
    pararDeMexer()
    const id = pieceId
    const nome = piece.name
    const vel = movimento?.vel ?? (kind === 'girar' ? 2 : 1)
    if (run((source) => inventorComMovimento(source, id, kind, vel, nome)))
      setPhrase(
        kind === 'nenhum' ? say.motionNone(nome) : say.motion(nome, copy.side.movimentos[kind]),
        true,
      )
  }
  const mudarVelocidade = (passo: -1 | 1) => {
    if (!pieceId || !piece || !movimento) return
    const at = INVENTOR_VELOCIDADES.indexOf(movimento.vel as (typeof INVENTOR_VELOCIDADES)[number])
    const vel =
      INVENTOR_VELOCIDADES[Math.max(0, Math.min(INVENTOR_VELOCIDADES.length - 1, at + passo))]!
    if (vel === movimento.vel) return
    pararDeMexer()
    const id = pieceId
    const nome = piece.name
    const kind = movimento.kind
    run((source) => inventorComMovimento(source, id, kind, vel, nome))
  }
  const tocar = () => {
    const clipId = movimento?.clipId
    if (!clipId) {
      setPhrase(say.noMotion)
      return
    }
    const player = workshop.animation
    const current = editor.getState().content
    if (apoios.menosMov) {
      player.setClip(current, clipId)
      const snapshot = player.getSnapshot()
      const duration = snapshot.source?.clip.duration ?? 1
      player.seek((snapshot.time + duration / 8) % duration)
      return
    }
    if (tocando) {
      pararDeMexer()
      return
    }
    player.setClip(current, clipId)
    player.play()
    setTocando(true)
  }

  // ----- Conferir -----
  const marcar = async (id: InventorCheckId) => {
    const state = checkState(id)
    if (state === 'conferido') {
      const checks = { ...(editor.getState().content.checks ?? {}) }
      delete checks[id]
      if (run((source) => patchSceneInventorWork(source, { checks }))) setPhrase(say.unchecked)
      return
    }
    let value: string | null = null
    try {
      value = await moldaContentFingerprint(sceneToJson(editor.getState().content))
    } catch {
      value = null
    }
    if (!value) {
      setPhrase(say.checkWait)
      return
    }
    const now = value
    const next = run((source) =>
      patchSceneInventorWork(source, { checks: { ...(source.checks ?? {}), [id]: now } }),
    )
    if (next) {
      setFp({ doc: next, value: now })
      setPhrase(say.checked(copy.conferir.titulos[id]))
    }
  }
  const semContato = useMemo(() => {
    if (!target.length) return false
    const ids = coveredMeshes(document, target)
    return ids.length > 0 && ids.every((id) => nodes.get(id)?.noContact === true)
  }, [target, document, nodes])
  const toggleContato = () => {
    if (precisaDePeca() || travada(target)) return
    const ids = [...target]
    const value = !semContato
    if (run((source) => setSceneNodesNoContact(source, ids, value)))
      setPhrase(value ? say.contactOff(quemNome) : say.contactOn(quemNome), true)
  }
  const todasConferidas = (['tamanho', 'visivel', 'contato'] as const).every(
    (id) => checkState(id) === 'conferido',
  )
  const usarNoJogo = async () => {
    if (!todasConferidas) {
      setPhrase(
        say.usarBloqueado(
          inventorFaltam(
            (['tamanho', 'visivel', 'contato'] as const).filter(
              (id) => checkState(id) !== 'conferido',
            ),
          ),
        ),
      )
      return
    }
    if (usando) return
    setUsando(true)
    try {
      const result = sendToGame ? await sendToGame() : 'saved'
      if (result !== 'failed') setUsou(result)
      setPhrase(
        result === 'sent'
          ? say.usarFeito(copy.cameras.palco[camera])
          : result === 'saved'
            ? say.usarGuardado
            : say.usarFalhou,
      )
    } finally {
      setUsando(false)
    }
  }

  // ----- painéis -----
  const openPainel = (next: InventorPainelId) => {
    setPainel((before) => (before === next ? null : next))
    setEsbocoLista(null)
  }
  const closePainel = () => setPainel(null)

  // Plano: o do documento, ou o que veio do host até a criança mexer.
  const planoDoc = document.plan
  const plano: InventorPlanPart[] = useMemo(
    () => planoDoc ?? inventorPlanoDoHost(planParts),
    [planoDoc, planParts],
  )
  const savePlano = (next: InventorPlanPart[]) =>
    run((source) => patchSceneInventorWork(source, { plan: next }))
  const avancarParte = (id: string) => {
    const part = plano.find((entry) => entry.id === id)
    if (!part) return
    const state = nextInventorPartState(part.state)
    const espera = inventorPartWaitsFor(plano, part)
    const next = plano.map((entry) =>
      entry.id === id
        ? { ...entry, state, took: state === 'feito' ? (entry.took ?? entry.estimate) : null }
        : entry,
    )
    if (!savePlano(next)) return
    setPhrase(
      state === 'fazendo' && espera
        ? say.plan.waits(espera.name)
        : say.plan.state(part.name, copy.panels.plano.estados[state]),
      true,
    )
  }
  const estimar = (id: string, passo: -1 | 1) => {
    const next = plano.map((entry) =>
      entry.id === id
        ? { ...entry, estimate: Math.max(1, Math.min(6, entry.estimate + passo)) }
        : entry,
    )
    savePlano(next)
  }
  const porNoPlano = () => {
    const name = novaParte.trim()
    if (!name) {
      setPhrase(say.plan.empty)
      return
    }
    const dependsOn = novaDepende || plano.at(-1)?.id || null
    const part: InventorPlanPart = {
      id: newInventorId('p'),
      name: name.slice(0, 48),
      state: 'fazer',
      dependsOn: dependsOn && plano.some((entry) => entry.id === dependsOn) ? dependsOn : null,
      check: novaComo.trim().slice(0, 80),
      estimate: 1,
      took: null,
    }
    if (!savePlano([...plano, part])) return
    setNovaParte('')
    setNovaComo('')
    setNovaDepende('')
    setPhrase(say.plan.added)
  }

  // Versões.
  const versions = document.versions ?? []
  const guardarVersao = () => {
    const nome = versionName.trim()
    if (!nome) {
      setPhrase(say.version.noName)
      return
    }
    const name = inventorNomeDaVersao(nome, porqueVersao, CREATION_VERSION_LIMITS.nameMax)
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
    setPorqueVersao('')
    setPhrase(say.version.saved(inventorPartesDaVersao(name).nome), true)
  }
  const voltarVersao = (id: string) => {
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
    setPhrase(say.version.back(inventorPartesDaVersao(chosen.name).nome), true)
  }
  const alternarComparar = (id: string, nome: string) => {
    if (comparar.includes(id)) {
      setComparar(comparar.filter((entry) => entry !== id))
      return
    }
    setComparar([...comparar, id].slice(-2))
    setPhrase(say.version.compare(nome, copy.panels.versoes.ladoFrase[compararVista]), true)
  }
  const marcarCriterio = (id: string, criterio: 'jogo' | 'ideia') =>
    setCriterios((before) => {
      const current = before[id] ?? { jogo: false, ideia: false }
      return { ...before, [id]: { ...current, [criterio]: !current[criterio] } }
    })

  // Registro.
  const testLog = document.testLog ?? []
  const comecar = (texto: string, liga: InventorCheckCopyId | null) => {
    setHipotese(texto)
    setHipLiga(liga)
    setPhrase(say.test.starter)
  }
  const ouvido = (texto: string) => {
    setHipotese(texto.slice(0, 120))
    setPhrase(say.test.heard)
  }
  const guardarHipotese = () => {
    const text = hipotese.trim()
    if (!text) {
      setPhrase(say.test.empty)
      return
    }
    const next = run((source) =>
      patchSceneInventorWork(source, {
        testLog: [
          ...(source.testLog ?? []),
          {
            id: newInventorId('t'),
            text: text.slice(0, 120),
            status: 'aberta',
            seen: '',
            checkId: hipLiga,
            at: Date.now(),
          },
        ],
      }),
    )
    if (!next) return
    setHipotese('')
    setHipLiga(null)
    setPhrase(say.test.saved)
  }
  const fecharHipotese = (id: string, confirmou: boolean) => {
    const next = run((source) =>
      patchSceneInventorWork(source, {
        testLog: (source.testLog ?? []).map((entry) =>
          entry.id === id
            ? {
                ...entry,
                status: confirmou ? ('confirmou' as const) : ('naoConfirmou' as const),
                seen: confirmou ? copy.panels.registro.viuConfirmou : copy.panels.registro.viuNao,
              }
            : entry,
        ),
      }),
    )
    if (next) setPhrase(say.test.closed)
  }
  /** A hipótese ligada a uma conferência: a mais nova ainda aberta (ou a mais nova). */
  const hipoteseDe = (id: InventorCheckId) => {
    const ligadas = testLog.filter((entry) => entry.checkId === id)
    return ligadas.filter((entry) => entry.status === 'aberta').at(-1) ?? ligadas.at(-1) ?? null
  }

  // Arquivo e créditos.
  const credits = document.credits ?? []
  const guardarCredito = () => {
    const text = credTexto.trim()
    if (!text) {
      setPhrase(say.credit.empty(copy.panels.arquivo.dicas[credTipo]))
      return
    }
    const next = run((source) =>
      patchSceneInventorWork(source, {
        credits: [
          ...(source.credits ?? []),
          { id: newInventorId('c'), kind: credTipo, text: text.slice(0, 80) },
        ],
      }),
    )
    if (!next) return
    setCredTexto('')
    setPhrase(say.credit.saved)
  }
  const arquivo = inventorArquivo(document.name)
  const tamanhoArquivo = useMemo(() => {
    if (painel !== 'arquivo') return 0
    try {
      return Math.max(1, Math.round(JSON.stringify(sceneToJson(document)).length / 1024))
    } catch {
      return 0
    }
  }, [painel, document])
  const baixarEditavel = () => {
    if (backup()) setPhrase(say.file.json)
  }
  const baixarGlb = async () => {
    try {
      const result = await exportGlb(editor.getState().savedAsset)
      const blob = result.ok ? dataUrlBlob(result.asset.dataUrl, 'model/gltf-binary') : null
      if (blob && triggerDownload(blob, `${arquivo}.glb`, 'model/gltf-binary')) {
        setPhrase(say.file.glb)
        return
      }
    } catch {
      // cai no aviso abaixo
    }
    setPhrase(say.file.glbFailed)
  }

  // Apoios.
  const toggleApoio = (id: InventorApoioId) => {
    if (id === 'menosMov' && tocando) pararDeMexer()
    setApoios((before) => ({ ...before, [id]: !before[id] }))
  }

  const undo = () => {
    if (!editor.getState().canUndo) return
    workshop.undo()
    setPhrase(say.undone)
  }
  const redo = () => {
    if (!editor.getState().canRedo) return
    workshop.redo()
    setPhrase(say.redone)
  }

  /** Teclado: Esc fecha o painel; G, R e S trocam o jeito; 1 a 5 trocam a vista. */
  const onKey = (event: { key: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean }) => {
    if (event.key === 'Escape') {
      if (painel || esbocoLista) {
        setPainel(null)
        setEsbocoLista(null)
        return true
      }
      return false
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return false
    const key = event.key.toLowerCase()
    if (tarefa === 'montar') {
      if (key === inventorTecla('tool.move')) {
        pickJeito('mover')
        return true
      }
      if (key === inventorTecla('tool.rotate')) {
        pickJeito('girar')
        return true
      }
      if (key === inventorTecla('tool.scale')) {
        pickJeito('tamanho')
        return true
      }
    }
    if (tarefa !== 'conferir' && /^[1-5]$/.test(key)) {
      pickVista(INVENTOR_VISTAS[Number(key) - 1]!)
      return true
    }
    return false
  }

  // O que a coluna mostra sobre a escolhida.
  const medidas = bounds ? inventorMedidas(bounds) : null
  const onde = bounds
    ? `${copy.side.onde(inventorCasas(bounds, half), inventorAltura(bounds))}${
        apoios.eixos
          ? (
              () => {
                const e = inventorEixos(bounds, half)
                return copy.side.eixos(meioEmMeio(e.x), meioEmMeio(e.y), meioEmMeio(e.z))
              }
            )()
          : ''
      }`
    : ''
  const comparacao = (() => {
    if (!pieceId || groupChosen || !bounds || !medidas) return ''
    const agoraTexto = inventorMedidasTexto(medidas)
    const casasAgora = inventorCasas(bounds, half)
    const antes = snap?.key === selectionKey ? snap.retrato : null
    if (!antes)
      return `${copy.side.agora(agoraTexto, casasAgora, inventorGiroTexto(giro, apoios.graus))}${
        robo ? copy.side.roboMede : ''
      }`
    const { mudou, igual } = inventorComparacao(antes, { bounds, giro })
    return copy.side.antesAgora(
      inventorMedidasTexto(inventorMedidas(antes.bounds)),
      inventorCasas(antes.bounds, half),
      agoraTexto,
      casasAgora,
      mudou,
      igual,
    )
  })()
  const mudouAlgo = snap?.key === selectionKey

  // Os textos das conferências.
  const conferencias = (['tamanho', 'visivel', 'contato'] as const).map((id) => {
    const b = modelo.bounds
    let texto: string
    if (id === 'tamanho')
      texto = b
        ? copy.conferir.tamanho(
            inventorCerca(b.max[0] - b.min[0]),
            inventorCerca(b.max[1] - b.min[1]),
            inventorCerca(b.max[2] - b.min[2]),
            inventorVezesORobo(b),
          )
        : copy.conferir.tamanhoVazio
    else if (id === 'visivel') {
      const mostra = inventorCameraMostra(document, camera)
      texto = mostra.total
        ? copy.conferir.mostra(
            copy.cameras.palco[camera],
            mostra.vistas,
            mostra.total,
            mostra.escondidas,
          )
        : copy.conferir.tamanhoVazio
    } else {
      const corpo = modelo.corpo
      texto = !b
        ? copy.conferir.tamanhoVazio
        : modelo.fora.length && corpo
          ? copy.conferir.contatoCorpo(inventorCerca(corpo.max[0] - corpo.min[0]), modelo.fora)
          : copy.conferir.contatoInteiro(inventorCerca(b.max[0] - b.min[0]))
    }
    const hip = hipoteseDe(id)
    return { id, estado: checkState(id), texto, hipotese: hip?.text ?? null }
  })

  return {
    phrase,
    setPhrase,
    guia,
    // estado
    tarefa,
    vista,
    camera,
    jeito,
    painel,
    robo,
    esboco,
    esbocoOn,
    esbocoLista,
    temEsbocos: !!pintaSketches,
    proporcao,
    espelho,
    apoios,
    pintarAlvo,
    setPintarAlvo,
    tocando,
    peso,
    editingName,
    draft,
    setDraft,
    novaParte,
    setNovaParte,
    novaComo,
    setNovaComo,
    novaDepende,
    setNovaDepende,
    versionName,
    setVersionName,
    porqueVersao,
    setPorqueVersao,
    comparar,
    compararVista,
    setCompararVista,
    criterios,
    hipotese,
    setHipotese,
    hipLiga,
    credTipo,
    setCredTipo,
    credTexto,
    setCredTexto,
    trazendo,
    setTrazendo,
    usando,
    usou,
    fecharUsou: () => setUsou(null),
    half,
    palco,
    // escolha
    piece,
    pieceId,
    groupChosen,
    parentGroup,
    quemNome,
    medidas,
    onde,
    relacao,
    comparacao,
    mudouAlgo,
    velhas,
    /** A impressão do conteúdo de agora (o Arquiteto confere os critérios com ela). */
    impressao: currentFp,
    par: par ? (nodes.get(par)?.name ?? null) : null,
    movimento,
    semContato,
    modelo,
    conferencias,
    todasConferidas,
    plano,
    planFromHost: !planoDoc && !!planParts?.length,
    versions,
    testLog,
    credits,
    arquivo,
    tamanhoArquivo,
    // ações
    add,
    pick,
    pickTarefa,
    pickVista,
    pickCamera,
    toggleRobo,
    toggleEsboco,
    chooseEsboco,
    closeEsbocoLista: () => setEsbocoLista(null),
    pickJeito,
    mover,
    girar,
    medir,
    toggleProporcao,
    toggleEspelho,
    startRename,
    confirmRename,
    cancelRename: () => setEditingName(false),
    flag,
    novoGrupo,
    porNoGrupo,
    tirarDoGrupo,
    remove,
    pintar,
    acabamento,
    setMovimento,
    mudarVelocidade,
    tocar,
    marcar: (id: InventorCheckId) => void marcar(id),
    toggleContato,
    usarNoJogo: () => void usarNoJogo(),
    openPainel,
    closePainel,
    avancarParte,
    estimar,
    porNoPlano,
    guardarVersao,
    voltarVersao,
    alternarComparar,
    marcarCriterio,
    comecar,
    ouvido,
    guardarHipotese,
    fecharHipotese,
    guardarCredito,
    baixarEditavel,
    baixarGlb: () => void baixarGlb(),
    toggleApoio,
    irConferir: () => pickTarefa('conferir'),
    undo,
    redo,
    onKey,
    nodeName: (id: string) => nodes.get(id)?.name ?? '',
    camerasDoJogo: INVENTOR_CAMERAS,
  }
}

export type InventorScene = ReturnType<typeof useInventorScene>

/** Uma recusa com frase (o comando volta sem mudar nada, sem passo de desfazer). */
class RefusedError extends Error {}

const newVersionId = () =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `v${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`
