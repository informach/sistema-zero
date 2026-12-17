/**
 * O Pinta do Inventor (17/12/2026, prancha 2 do canvas "Pinta e Molda para o Inventor"): a tela
 * do personagem e do cenário VETORIAIS da faixa de 11 e 12 anos. O `FaiscaVectorEditor` a monta
 * com `band="inventor"`; o `EditorScreen` só escolhe a faixa com `INVENTOR_FORMATO.grava` e só em
 * `vector-sprite`/`vector-background`; no bloco de aula, só com `FAIXA_NA_AULA.liga` (o modo aula
 * desta tela: `useFaixaNaAula`, com o "Pronto!" que envia o bloco).
 *
 * De cima para baixo, como o protótipo:
 * - a barra: Voltar (o mesmo flush), miniatura, nome e "Guardado", Desfazer, Refazer, Plano,
 *   Versões, Registro, Arquivo, Apoios e "Como fazer" (`hostChrome.askHelp`);
 * - o trilho com as LETRAS reais do vetor (Escolher V, Lápis B, Linha L, Formas U, Balde G, Apagar
 *   E, Pegar cor I, Mão H), a letra no canto com o apoio "Atalhos na tela";
 * - no meio, as tarefas Desenhar | Animar | Conferir no jogo e a barra do palco (Referência,
 *   Linha do meio e o tamanho do quadro; no Conferir, Dia/Noite e a Caixa de contato), a folha
 *   (ou a prévia da fase) e, no Animar, a faixa dos quadros;
 * - a coluna da tarefa (`InventorDesenhar`, `InventorAnimar`, `InventorConferir`);
 * - o rodapé com a dica do Zappy, o Ouvir e "? todos os atalhos".
 *
 * Por baixo é o MESMO editor vetorial (`VectorEditorScope` + `VectorStage`): mesmo documento,
 * mesmo desfazer, mesmo salvamento. Tudo que muda o documento é UM commit. O plano, o registro, os
 * créditos e as conferências moram no documento (o formato do Inventor).
 */

import type { InventorCheckId } from '@sistemazero/core/creations/inventor-work'
import { type JSX, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { activeShapesOf } from '../../../core/assetEdit'
import { COPY } from '../../../core/copy'
import { newId } from '../../../core/id'
import { restoreVectorVersion, saveVectorVersion } from '../../../core/vectorVersions'
import { assetToJson, isTilemapBundle } from '../../../export/assetJson'
import { readPintaBackupFile } from '../../../export/backupFile'
import { triggerDownload } from '../../../export/download'
import { dataUrlToBlob } from '../../../export/png'
import { importPintaJson } from '../../../export/projectJson'
import { buildStudioMapBundle } from '../../../export/studioMapBundle'
import { VectorFrameSvg } from '../../../vector/VectorFrameSvg'
import { usePintaApp, usePintaGallery } from '../../appContext'
import { AssetThumb } from '../../gallery/AssetCard'
import { isPlainClick, usePintaHostChrome } from '../../hostChrome'
import { useToast } from '../../ui/Toast'
import { useEditor, useEditorStores, useSession } from '../editorContext'
import { useStudioResync } from '../useStudioResync'
import { useVectorEditor } from '../vector/VectorEditorScope'
import { VectorStage } from '../vector/VectorStage'
import { Traco } from './ConstrutorEscolher'
import { ConstrutorQuadros } from './ConstrutorQuadros'
import { camadasDoDesenho, type DesenhoComCamadas, temCamadas } from './camadas'
import { ExploradorTocador } from './ExploradorQuadros'
import { FAISCA_ZAPPY_SRC, FaiscaOuvir } from './FaiscaZappy'
import {
  CONSTRUTOR_THICKNESS,
  FAISCA_COLORS,
  FAISCA_START_COLOR,
  instrumentoLiberado,
  paintShape,
} from './faiscaEditor'
import { useFaixaNaAula } from './faixaNaAula'
import { PainelAnimar } from './InventorAnimar'
import type { AlvoDoInventor } from './InventorCamadas'
import { estadosDasConferencias, PainelConferir, PreviaDaFase } from './InventorConferir'
import { type ApoiosDoInventor, PainelDesenhar, useDesenharDoInventor } from './InventorDesenhar'
import {
  creditoDaReferencia,
  EscolherReferencia,
  PainelApoios,
  PainelArquivo,
  PainelAtalhos,
  PainelPlano,
  PainelRegistro,
  PainelVersoes,
} from './InventorPaineis'
import {
  IconeAjuda,
  IconeDesfazer,
  IconeEstrelaCheia,
  IconeInstrumento,
  IconeRefazer,
  IconeVisto,
  IconeVoltar,
} from './icones'
import {
  ajustarQuadroAoDesenho,
  alternarContornoClaro,
  type FundoDaFase,
  INVENTOR_QUADROS_MAX,
  INVENTOR_TOOLS,
  type InventorTool,
  impressaoParaConferir,
  inventorToolFor,
  marcarConferencia,
  planoDoInventor,
  quadroSegueDesenho,
  tamanhoDoQuadro,
  tamanhoEmTexto,
  temContornoClaro,
} from './inventor'
import { Festa, useProntoDaFaixa } from './ProntoDaFaixa'

type Tarefa = 'desenhar' | 'animar' | 'conferir'
type PainelDoInventor =
  | 'plano'
  | 'versoes'
  | 'registro'
  | 'arquivo'
  | 'apoios'
  | 'atalhos'
  | 'referencia'

/** A frase do rodapé. `fixa` = frase da plataforma, sem texto da criança (pode ir para a voz). */
interface Dica {
  texto: string
  fixa: boolean
}

const FORMAS = [
  { id: 'retangulo', tool: 'rect', d: 'M3 6h18v12H3z' },
  { id: 'circulo', tool: 'ellipse', d: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0-18 0z' },
  { id: 'triangulo', tool: 'polygon', d: 'M12 3 21 20H3z' },
  {
    id: 'estrela',
    tool: 'star',
    d: 'm12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z',
  },
] as const
type Forma = (typeof FORMAS)[number]['id']
type Preenchimento = 'cheia' | 'contorno' | 'osDois'

const TAREFAS: ReadonlyArray<{ id: Tarefa; d: string }> = [
  { id: 'desenhar', d: 'M4 20l1-5L16 4a2.1 2.1 0 0 1 3 3L8 18z' },
  { id: 'animar', d: 'M4 5h16v14H4z M9 5v14 M15 5v14' },
  {
    id: 'conferir',
    d: 'M6 12h4M8 10v4 M15 11h.01M18 13h.01 M17.3 5H6.7a4 4 0 0 0-4 3.6L2 15a3 3 0 0 0 5.5 1.7L9 15h6l1.5 1.7A3 3 0 0 0 22 15l-.7-6.4A4 4 0 0 0 17.3 5z',
  },
]

const BOTOES_DA_BARRA: ReadonlyArray<{
  id: 'plano' | 'versoes' | 'registro' | 'arquivo' | 'apoios'
  d: string
}> = [
  { id: 'plano', d: 'M3 4h5v16H3z M10 4h5v11h-5z M17 4h4v7h-4z' },
  { id: 'versoes', d: 'M12 8v4l3 2 M3.05 11a9 9 0 1 1 .5 4 M3 4v5h5' },
  { id: 'registro', d: 'M9 3h6v4H9z M5 5h2v16h10V5h2 M9 12h6 M9 16h4' },
  { id: 'arquivo', d: 'M14 3H6v18h12V7z M14 3v4h4 M9 13h6 M9 17h4' },
  {
    id: 'apoios',
    d: 'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0 M16 4v4M10 10v4M18 16v4',
  },
]

const MAO =
  'M8 13V5.5a1.5 1.5 0 0 1 3 0V12 M11 11V4.5a1.5 1.5 0 0 1 3 0V12 M14 11.5V6a1.5 1.5 0 0 1 3 0v8a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-2.7L3.6 14a1.6 1.6 0 0 1 2.6-1.8L8 14'

function Miniatura(): JSX.Element {
  const { doc } = useVectorEditor()
  return (
    <span className="pin-faisca-miniatura" aria-hidden="true">
      <span style={{ width: '100%', height: '100%' }}>
        <VectorFrameSvg
          width={doc.width}
          height={doc.height}
          shapes={doc.shapes}
          className="block size-full"
        />
      </span>
    </span>
  )
}

function SeloGuardado(): JSX.Element {
  const saveState = useEditor((state) => state.saveState)
  const saveError = useEditor((state) => state.saveError)
  const tone = saveState === 'saved' ? 'ok' : saveState === 'error' ? 'erro' : 'calmo'
  const label =
    saveState === 'saved'
      ? COPY.faisca.saved
      : saveState === 'error'
        ? (saveError ?? COPY.editor.saveError)
        : COPY.editor.saving
  return (
    <span
      role="status"
      aria-live="polite"
      aria-atomic="true"
      className={`pin-faisca-selo pin-faisca-selo--${tone}`}
    >
      {tone === 'ok' ? <IconeVisto /> : null}
      {label}
    </span>
  )
}

export function InventorEditor({
  onBack,
  closing,
}: {
  onBack: (() => void) | null
  closing: boolean
}): JSX.Element | null {
  const asset = useEditor((state) => state.asset)
  if (!temCamadas(asset)) return null
  return <InventorTela onBack={onBack} closing={closing} />
}

function InventorTela({
  onBack,
  closing,
}: {
  onBack: (() => void) | null
  closing: boolean
}): JSX.Element {
  const { editor, session } = useEditorStores()
  const { adapter, gallery, persistence } = usePintaApp()
  const { showToast } = useToast()
  const askHelp = usePintaHostChrome()?.askHelp ?? null
  const {
    doc,
    tool: vectorTool,
    setTool,
    style,
    selected,
    selectedIds,
    setSelectedIds,
    adoptStyle,
    updateSelected,
    setNewShapesGroupId,
    setPolygonSides,
  } = useVectorEditor()
  const asset = useEditor((state) => state.asset) as DesenhoComCamadas
  const savedAsset = useEditor((state) => state.savedAsset)
  const canUndo = useEditor((state) => state.canUndo)
  const canRedo = useEditor((state) => state.canRedo)
  const animationId = useSession((state) => state.animationId)
  const frameIndex = useSession((state) => state.frameIndex)
  const catalogo = usePintaGallery((state) => state.assets)
  // A tela no bloco de aula (`FAIXA_NA_AULA`, 17/12/2026): o trilho e as formas só com o que a
  // professora liberou, sem arquivos sem `podeExportar`, sem "Ajustar o quadro" sem
  // `podeRedimensionar`, sem "Trazer de volta", "Usar no jogo" nem reenvio, e com o "Pronto!" que
  // envia o bloco. Fora da aula nada muda.
  const aula = useFaixaNaAula()
  const { liberada } = aula
  const ferramentas = useMemo(
    () => INVENTOR_TOOLS.filter((info) => instrumentoLiberado('inventor', info, liberada)),
    [liberada],
  )
  const { pronto, finishing, festa, fecharFesta } = useProntoDaFaixa()

  const [tarefa, setTarefa] = useState<Tarefa>('desenhar')
  const [tool, setInventorTool] = useState<InventorTool>(() =>
    ferramentas.some((info) => info.id === 'escolher')
      ? 'escolher'
      : (ferramentas[0]?.id ?? 'escolher'),
  )
  const [painel, setPainel] = useState<PainelDoInventor | null>(null)
  const [dica, setDica] = useState<Dica>({ texto: COPY.inventor.dicaInicial, fixa: true })
  const [apoios, setApoios] = useState<ApoiosDoInventor>({
    numeros: true,
    graus: false,
    original: true,
    atalhos: true,
    menosMovimento: false,
  })
  const [referenciaId, setReferenciaId] = useState<string | null>(null)
  const [referenciaLigada, setReferenciaLigada] = useState(false)
  const [simetria, setSimetria] = useState(false)
  const [fundo, setFundo] = useState<FundoDaFase>('noite')
  const [caixa, setCaixa] = useState(true)
  const [tocando, setTocando] = useState(false)
  const [cor, setCor] = useState(FAISCA_START_COLOR)
  const [grossura, setGrossura] = useState(6)
  const [forma, setForma] = useState<Forma>('retangulo')
  // Começa no Contorno (17/12/2026): a forma nasce vazia e quem enche é o Balde.
  const [preenchimento, setPreenchimento] = useState<Preenchimento>('contorno')
  const [balde, setBalde] = useState<'fundo' | 'contorno'>('fundo')
  const [ocupado, setOcupado] = useState(false)
  const [usando, setUsando] = useState(false)
  const [impressao, setImpressao] = useState<string | null>(null)
  const camadas = camadasDoDesenho(asset)
  const [camadaAtiva, setCamadaAtiva] = useState<string | null>(() => camadas.at(-1)?.id ?? null)
  const [alvo, setAlvo] = useState<AlvoDoInventor>('camada')

  function fala(texto: string, fixa: boolean): void {
    setDica({ texto, fixa })
  }

  const desenhar = useDesenharDoInventor({
    asset,
    ativa: camadaAtiva,
    alvo,
    apoios,
    simetria,
    ligado: tarefa === 'desenhar',
    onFala: fala,
  })

  // O reenvio ao Estúdio depois de salvar (como nas outras faixas).
  useStudioResync({
    asset: savedAsset,
    animationId,
    frameIndex,
    gallery,
    // Na aula não há jogo para reenviar (o bloco é a entrega).
    send: aula.naAula ? undefined : adapter.resyncToStudio,
    onFailure: (message) => showToast(message ?? COPY.editor.studioSyncFailed),
  })

  // A tinta do primeiro traço (o escopo nasce com o verde e o fio de 1 das outras faixas).
  const armado = useRef(false)
  useLayoutEffect(() => {
    if (armado.current) return
    armado.current = true
    adoptStyle({
      fill: FAISCA_START_COLOR,
      stroke: { color: FAISCA_START_COLOR, width: 6 },
      opacity: 1,
    })
  }, [adoptStyle])

  // O trilho segue uma ferramenta trocada por fora (o atalho de teclado); na primeira vez o escopo
  // segue o trilho (abre no Escolher, e o escopo nasce com o pincel).
  const sincronizado = useRef(false)
  useEffect(() => {
    const info = INVENTOR_TOOLS.find((item) => item.id === tool)
    const daForma = tool === 'formas' && ['rect', 'ellipse', 'polygon', 'star'].includes(vectorTool)
    if (!info || info.vectorTool === vectorTool || daForma) {
      sincronizado.current = true
      return
    }
    if (!sincronizado.current) {
      sincronizado.current = true
      setTool(info.vectorTool)
      return
    }
    const next = inventorToolFor(vectorTool)
    // Na aula, um atalho para uma ferramenta não liberada volta para a do instrumento.
    if (next && ferramentas.some((item) => item.id === next) && liberada(vectorTool))
      setInventorTool(next)
    else setTool(info.vectorTool)
  }, [vectorTool, tool, setTool, ferramentas, liberada])

  // Abre com a camada de cima escolhida e o papel de seda ligado no personagem.
  const abriu = useRef(false)
  useEffect(() => {
    if (abriu.current || vectorTool !== 'select') return
    abriu.current = true
    if (camadaAtiva && selectedIds.length === 0)
      setSelectedIds(
        doc.shapes
          .filter((shape) => shape.groupId === camadaAtiva && shape.hidden !== true)
          .map((shape) => shape.id),
      )
    if (asset.kind === 'vector-sprite' && !session.getState().onion)
      session.getState().toggleOnion()
  }, [vectorTool, camadaAtiva, selectedIds.length, setSelectedIds, doc.shapes, asset.kind, session])

  // As formas novas nascem na camada escolhida.
  useEffect(() => {
    setNewShapesGroupId(camadaAtiva)
    return () => setNewShapesGroupId(null)
  }, [camadaAtiva, setNewShapesGroupId])

  // A camada escolhida sumiu (desfazer, voltar a uma versão): escolhe a de cima.
  const idsDasCamadas = camadas.map((camada) => camada.id).join(',')
  useEffect(() => {
    const ids = idsDasCamadas ? idsDasCamadas.split(',') : []
    if (camadaAtiva !== null && ids.includes(camadaAtiva)) return
    setCamadaAtiva(ids.at(-1) ?? null)
  }, [idsDasCamadas, camadaAtiva])

  // Um toque numa parte da folha (o Escolher do palco) escolhe a camada dela.
  const selecaoChave = selectedIds.join(',')
  useEffect(() => {
    if (tool !== 'escolher' || !selecaoChave) return
    const ids = new Set(selecaoChave.split(','))
    const grupos = new Set(
      doc.shapes.filter((shape) => ids.has(shape.id)).map((shape) => shape.groupId ?? ''),
    )
    if (grupos.size !== 1) return
    const [grupo] = [...grupos]
    if (!grupo || grupo === camadaAtiva) return
    const camada = camadasDoDesenho(asset).find((item) => item.id === grupo)
    if (!camada) return
    setCamadaAtiva(grupo)
    setAlvo('camada')
    setDica({ texto: COPY.inventor.camadaEscolhida(camada.name, null), fixa: false })
  }, [selecaoChave, tool, doc.shapes, camadaAtiva, asset])

  // Pegar cor: a cor que o conta-gotas pegou vira a cor da tela.
  const corPega =
    typeof style.fill === 'string' && style.fill !== 'none'
      ? style.fill
      : (style.stroke?.color ?? null)
  useEffect(() => {
    if (tool !== 'pegar' || !corPega) return
    setCor(corPega)
  }, [tool, corPega])

  // A impressão do conteúdo de agora (o que as conferências comparam).
  useEffect(() => {
    let vivo = true
    void impressaoParaConferir(asset).then((valor) => {
      if (vivo) setImpressao(valor)
    })
    return () => {
      vivo = false
    }
  }, [asset])

  // "?" abre os atalhos; Esc fecha o painel aberto.
  useEffect(() => {
    function tecla(event: KeyboardEvent): void {
      const alvoDoEvento = event.target as HTMLElement | null
      const digitando =
        alvoDoEvento?.tagName === 'INPUT' ||
        alvoDoEvento?.tagName === 'TEXTAREA' ||
        alvoDoEvento?.isContentEditable === true
      if (event.key === 'Escape') {
        setPainel(null)
        return
      }
      if (event.key === '?' && !digitando) {
        event.preventDefault()
        setPainel('atalhos')
      }
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [])

  function commit(next: DesenhoComCamadas): boolean {
    if (next === editor.getState().asset) return false
    return editor.getState().commit(next)
  }

  function armarTraco(color: string, width: number): void {
    adoptStyle({ fill: color, stroke: { color, width }, opacity: 1 })
  }

  function armarFormas(color: string, modo: Preenchimento, width: number): void {
    adoptStyle({
      fill: modo === 'contorno' ? 'none' : color,
      stroke:
        modo === 'cheia'
          ? null
          : modo === 'contorno'
            ? { color, width }
            : { color: '#0F1A33', width: Math.max(2, width / 3) },
      opacity: 1,
    })
  }

  function escolherFerramenta(next: InventorTool): void {
    const info = INVENTOR_TOOLS.find((item) => item.id === next)
    if (!info) return
    setInventorTool(next)
    setTocando(false)
    if (next === 'formas') {
      // Na aula, a forma de antes pode não estar liberada: vai para a primeira que está.
      const atual = FORMAS.find((item) => item.id === forma)
      const livre =
        atual && liberada(atual.tool) ? atual : FORMAS.find((item) => liberada(item.tool))
      if (livre && livre.id !== forma) setForma(livre.id)
      const tipo = livre?.tool ?? atual?.tool ?? 'rect'
      if (tipo === 'polygon') setPolygonSides(3)
      setTool(tipo)
      setSelectedIds([])
      armarFormas(cor, preenchimento, grossura)
    } else {
      setTool(info.vectorTool)
      if (next === 'lapis' || next === 'linha' || next === 'balde' || next === 'apagar') {
        setSelectedIds([])
        armarTraco(cor, grossura)
      }
      if (next === 'pegar') setSelectedIds([])
    }
    const F = COPY.inventor.fala
    const camada = camadasDoDesenho(asset).find((item) => item.id === camadaAtiva)
    if (next === 'lapis' && camada) fala(COPY.inventor.lapisNaCamada(camada.name), false)
    else if (next === 'apagar' && camada) fala(COPY.inventor.apagarNaCamada(camada.name), false)
    else
      fala(
        {
          escolher: F.escolher,
          lapis: F.lapisSemCamada,
          linha: F.linha,
          formas: F.formas,
          balde: F.balde,
          apagar: F.apagarSemCamada,
          pegar: F.pegar,
          mao: F.mao,
        }[next],
        true,
      )
  }

  function escolherCor(hex: string): void {
    setCor(hex)
    if (tool === 'escolher' && selected.length > 0) {
      updateSelected((shape) => paintShape(shape, hex))
      return
    }
    if (tool === 'formas') {
      armarFormas(hex, preenchimento, grossura)
      return
    }
    armarTraco(hex, grossura)
  }

  function escolherCamada(id: string | null, novoAlvo: AlvoDoInventor): void {
    setCamadaAtiva(id)
    setAlvo(novoAlvo)
    if (!id) return
    const camada = camadasDoDesenho(editor.getState().asset as DesenhoComCamadas).find(
      (item) => item.id === id,
    )
    const ids =
      novoAlvo === 'grupo' && camada?.groupId
        ? camadasDoDesenho(editor.getState().asset as DesenhoComCamadas)
            .filter((item) => item.groupId === camada.groupId)
            .map((item) => item.id)
        : [id]
    if (tool === 'escolher')
      setSelectedIds(
        doc.shapes
          .filter(
            (shape) =>
              shape.groupId !== undefined && ids.includes(shape.groupId) && shape.hidden !== true,
          )
          .map((shape) => shape.id),
      )
  }

  function trocarTarefa(next: Tarefa): void {
    setTarefa(next)
    setTocando(false)
    setPainel(null)
    fala(COPY.inventor.tarefaFala[next], true)
  }

  function trocarPainel(next: PainelDoInventor): void {
    setPainel((atual) => (atual === next ? null : next))
  }

  // ── Conferir no jogo ──────────────────────────────────────────────────────
  async function marcar(id: InventorCheckId, ligar: boolean): Promise<void> {
    const atual = editor.getState().asset
    if (!temCamadas(atual)) return
    const valor = ligar ? await impressaoParaConferir(atual) : null
    if (ligar && !valor) {
      fala(COPY.inventor.desmarcado, true)
      return
    }
    const depois = editor.getState().asset
    if (!temCamadas(depois)) return
    if (!commit(marcarConferencia(depois, id, valor))) return
    fala(
      ligar ? COPY.inventor.conferidoFala(COPY.inventor.cartao[id]) : COPY.inventor.desmarcado,
      true,
    )
  }

  function contornoClaro(): void {
    const ligado = temContornoClaro(asset)
    if (commit(alternarContornoClaro(asset)))
      fala(ligado ? COPY.inventor.contornoSaiu : COPY.inventor.contornoLigou, true)
  }

  function ajustar(): void {
    if (quadroSegueDesenho(asset)) {
      fala(COPY.inventor.jaAjustado, true)
      return
    }
    if (commit(ajustarQuadroAoDesenho(asset))) fala(COPY.inventor.ajustou, true)
  }

  async function usarNoJogo(): Promise<void> {
    if (usando) return
    const atual = editor.getState().asset
    if (!temCamadas(atual)) return
    const agora = await impressaoParaConferir(atual)
    const faltam = estadosDasConferencias(atual, agora).filter(
      (item) => item.estado !== 'conferido',
    )
    if (faltam.length > 0) {
      const nomes = faltam.map((item) => COPY.inventor.faltaNomes[item.id])
      fala(
        COPY.inventor.falta(
          nomes.length < 2 ? nomes.join('') : `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}`,
        ),
        true,
      )
      return
    }
    if (!adapter.sendToStudio || !atual.projectRef) {
      fala(COPY.inventor.semJogo, true)
      return
    }
    setUsando(true)
    try {
      const flushed = await editor.getState().flush()
      if (!flushed.ok) {
        showToast(flushed.error)
        return
      }
      const payload = await buildStudioMapBundle(
        editor.getState().asset,
        gallery.getState().assets,
        { animationId, frameIndex },
      )
      if (!payload) {
        showToast(COPY.sendToStudio.error)
        return
      }
      const result = await adapter.sendToStudio(payload)
      if (!result.ok) {
        showToast(result.error ?? COPY.sendToStudio.error)
        return
      }
      fala(COPY.inventor.foiParaOJogo, true)
    } catch {
      showToast(COPY.sendToStudio.error)
    } finally {
      setUsando(false)
    }
  }

  // ── Versões ───────────────────────────────────────────────────────────────
  function guardarVersao(nome: string, porque: string): boolean {
    const limpo = nome.trim()
    if (!limpo) {
      fala(COPY.inventor.versaoSemNome, true)
      return false
    }
    const atual = editor.getState().asset
    if (!temCamadas(atual)) return false
    const next = saveVectorVersion(atual, {
      name: limpo,
      now: Date.now(),
      id: newId(),
      why: porque,
    })
    if (!next) {
      fala(COPY.inventor.versaoGrande, true)
      return false
    }
    if (!editor.getState().commit(next)) return false
    fala(COPY.inventor.versaoGuardada(limpo), false)
    return true
  }

  function voltarAVersao(id: string): void {
    const atual = editor.getState().asset
    if (!temCamadas(atual)) return
    const nome = atual.versions?.find((versao) => versao.id === id)?.name ?? ''
    const next = restoreVectorVersion(atual, id, { now: Date.now(), newId: newId() })
    if (!next || !editor.getState().commit(next)) {
      fala(COPY.inventor.naoVoltou, true)
      return
    }
    setSelectedIds([])
    session.getState().selectFrame(0)
    setPainel(null)
    fala(COPY.inventor.voltou(nome), false)
  }

  // ── Arquivo ───────────────────────────────────────────────────────────────
  const tamanhoDoArquivo = useMemo(() => {
    if (painel !== 'arquivo') return ''
    try {
      return tamanhoEmTexto(new TextEncoder().encode(assetToJson(asset)).byteLength)
    } catch {
      return ''
    }
  }, [painel, asset])
  const quadro = tamanhoDoQuadro(asset)

  async function baixarEditavel(): Promise<void> {
    if (ocupado) return
    setOcupado(true)
    try {
      const atual = editor.getState().asset
      const { workshopAssetBundleToJson } = await import('../../../export/workshopDocument')
      const result = await workshopAssetBundleToJson(atual, gallery.getState().assets)
      if (!result.ok) {
        showToast(COPY.exportDialog.editableFailed)
        return
      }
      triggerDownload(
        new Blob([result.json], { type: 'application/json' }),
        `${atual.name}.pinta.json`,
      )
      fala(COPY.inventor.baixado(atual.name), false)
    } catch {
      showToast(COPY.exportDialog.editableFailed)
    } finally {
      setOcupado(false)
    }
  }

  async function exportarImagem(): Promise<void> {
    if (ocupado) return
    setOcupado(true)
    try {
      const atual = editor.getState().asset
      const ativo = activeShapesOf(atual, { animationId, frameIndex })
      const { vectorPngDataUrl } = await import('../../../vector/rasterize')
      const dataUrl = ativo ? await vectorPngDataUrl(ativo) : null
      const blob = dataUrl ? dataUrlToBlob(dataUrl) : null
      if (!blob) {
        showToast(COPY.toast.downloadError)
        return
      }
      triggerDownload(blob, `${atual.name}.png`)
      try {
        adapter.onImageExported?.({ id: atual.id, name: atual.name }, 'png')
      } catch {
        // O registro na conta é um extra: a imagem já foi baixada.
      }
      fala(
        COPY.inventor.imagemFeita(atual.name, COPY.inventor.dimensao(quadro.width, quadro.height)),
        false,
      )
    } catch {
      showToast(COPY.toast.downloadError)
    } finally {
      setOcupado(false)
    }
  }

  /** "Trazer de volta um arquivo seu": o MESMO caminho do "Trazer de volta" da galeria. */
  async function trazerDeVolta(file: File): Promise<void> {
    try {
      const read = await readPintaBackupFile(file)
      if (!read.ok) {
        showToast(COPY.gallery.restoreError)
        return
      }
      const { assets: restored, warnings } = persistence.workshopReader
        ? await (await import('../../../export/workshopDocument')).readPintaWorkshopBackup(
            read.text,
          )
        : importPintaJson(read.text)
      if (restored.length === 0) {
        showToast(warnings[0] ?? COPY.gallery.restoreError)
        return
      }
      const { added } = await gallery
        .getState()
        .importAssets(restored, { atomic: isTilemapBundle(restored) })
      showToast(
        added === 0
          ? (gallery.getState().mutateError ?? COPY.gallery.restoreError)
          : added === 1
            ? COPY.gallery.restoredOne
            : COPY.gallery.restoredMany(added),
      )
    } catch {
      showToast(COPY.gallery.restoreError)
    }
  }

  // ── Referência ────────────────────────────────────────────────────────────
  const opcoesDeReferencia = catalogo.filter((item) => item.id !== asset.id)
  const referencia = referenciaLigada
    ? (opcoesDeReferencia.find((item) => item.id === referenciaId) ?? null)
    : null

  function alternarReferencia(): void {
    if (referencia) {
      setReferenciaLigada(false)
      fala(COPY.inventor.referenciaSaiu, true)
      return
    }
    if (referenciaId && opcoesDeReferencia.some((item) => item.id === referenciaId)) {
      setReferenciaLigada(true)
      fala(COPY.inventor.referenciaEntrou, true)
      return
    }
    setPainel('referencia')
  }

  // ── O que a tela mostra ───────────────────────────────────────────────────
  const personagem = asset.kind === 'vector-sprite'
  const quadros =
    asset.kind === 'vector-sprite'
      ? (() => {
          const animation =
            asset.animations.find((item) => item.id === animationId) ?? asset.animations[0]
          return animation ? { atual: frameIndex, total: animation.frames.length } : null
        })()
      : null
  const estados = estadosDasConferencias(asset, impressao)
  const deNovo = estados.filter((item) => item.estado === 'mudou').length
  const plano = planoDoInventor(asset.plan, adapter.planParts)
  const C = COPY.inventor

  const cartaDaFerramenta =
    tarefa !== 'desenhar' || tool === 'mao' ? null : (
      <div className="pin-inventor-carta">
        {tool === 'lapis' || tool === 'linha' || tool === 'apagar' ? (
          <fieldset className="pin-inventor-segmentos" aria-label={COPY.construtor.grossura}>
            {CONSTRUTOR_THICKNESS.map((item) => (
              <button
                key={item.label}
                type="button"
                className="pin-inventor-segmento"
                aria-label={item.label}
                aria-pressed={grossura === item.width}
                onClick={() => {
                  setGrossura(item.width)
                  armarTraco(cor, item.width)
                }}
              >
                <span
                  className="pin-faisca-ponto"
                  style={{ width: item.dot / 1.5, height: item.dot / 1.5, background: cor }}
                />
              </button>
            ))}
          </fieldset>
        ) : null}
        {tool === 'formas' ? (
          <>
            <fieldset className="pin-inventor-segmentos" aria-label={COPY.construtor.formas}>
              {FORMAS.filter((item) => liberada(item.tool)).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="pin-inventor-segmento"
                  aria-label={COPY.construtor.forma[item.id]}
                  aria-pressed={forma === item.id}
                  onClick={() => {
                    setForma(item.id)
                    if (item.tool === 'polygon') setPolygonSides(3)
                    setTool(item.tool)
                  }}
                >
                  <Traco d={item.d} size={18} />
                </button>
              ))}
            </fieldset>
            <fieldset className="pin-inventor-segmentos" aria-label={COPY.construtor.comoFica}>
              {(['cheia', 'contorno', 'osDois'] as const).map((id) => (
                <button
                  key={id}
                  type="button"
                  className="pin-inventor-segmento"
                  aria-pressed={preenchimento === id}
                  onClick={() => {
                    setPreenchimento(id)
                    armarFormas(cor, id, grossura)
                  }}
                >
                  {COPY.construtor.preenchimento[id]}
                </button>
              ))}
            </fieldset>
          </>
        ) : null}
        {tool === 'balde' ? (
          <fieldset className="pin-inventor-segmentos" aria-label={COPY.construtor.baldePinta}>
            {(['fundo', 'contorno'] as const).map((id) => (
              <button
                key={id}
                type="button"
                className="pin-inventor-segmento"
                aria-pressed={balde === id}
                onClick={() => setBalde(id)}
              >
                {COPY.construtor.baldeModo[id]}
              </button>
            ))}
          </fieldset>
        ) : null}
        {tool === 'apagar' ? null : (
          <fieldset className="pin-inventor-cores" aria-label={COPY.faisca.colors}>
            {FAISCA_COLORS.map((item) => (
              <button
                key={item.hex}
                type="button"
                className="pin-inventor-cor"
                aria-label={item.name}
                aria-pressed={cor.toLowerCase() === item.hex.toLowerCase()}
                style={{ background: item.hex }}
                onClick={() => escolherCor(item.hex)}
              />
            ))}
          </fieldset>
        )}
      </div>
    )

  const naFolha = tarefa !== 'conferir'
  return (
    <div
      className="pin-faisca pin-faisca--explorador pin-faisca--construtor pin-faisca--inventor flex min-h-0 flex-1 flex-col"
      data-pin-faisca=""
      data-pin-faixa="inventor"
    >
      <header className="pin-faisca-barra">
        {onBack ? (
          <button
            type="button"
            className="pin-faisca-ib"
            aria-label={C.voltar}
            disabled={closing}
            aria-busy={closing}
            onClick={onBack}
          >
            <IconeVoltar />
          </button>
        ) : null}
        <Miniatura />
        <span className="pin-faisca-nome">
          <span className="pin-faisca-nome__texto" title={asset.name}>
            {asset.name}
          </span>
          <SeloGuardado />
        </span>
        <span className="pin-faisca-divisoria" aria-hidden="true" />
        <button
          type="button"
          className="pin-faisca-ib"
          aria-label={COPY.faisca.undo}
          disabled={!canUndo}
          onClick={() => editor.getState().undo()}
        >
          <IconeDesfazer />
        </button>
        <button
          type="button"
          className="pin-faisca-ib"
          aria-label={COPY.explorador.redo}
          disabled={!canRedo}
          onClick={() => editor.getState().redo()}
        >
          <IconeRefazer />
        </button>
        <span className="pin-faisca-espaco" />
        {BOTOES_DA_BARRA.map((botao) => (
          <button
            key={botao.id}
            type="button"
            className="pin-construtor-pilula"
            aria-expanded={painel === botao.id}
            onClick={() => trocarPainel(botao.id)}
          >
            <Traco d={botao.d} size={19} />
            {C[botao.id]}
          </button>
        ))}
        {askHelp ? (
          <a
            className="pin-faisca-ajuda"
            href={askHelp.href}
            onClick={(event) => {
              if (!askHelp.onNavigate || !isPlainClick(event)) return
              event.preventDefault()
              askHelp.onNavigate()
            }}
          >
            <IconeAjuda />
            {askHelp.label}
          </a>
        ) : null}
        {aula.naAula ? (
          // A prancha Aula: na aula, o fim da barra envia o bloco (o Conferir fica na tarefa).
          <button
            type="button"
            className="pin-faisca-pronto"
            disabled={finishing}
            aria-busy={finishing}
            onClick={pronto}
          >
            <IconeEstrelaCheia />
            {COPY.faisca.done}
          </button>
        ) : null}
      </header>
      <div className="pin-faisca-linha">
        <nav aria-label={COPY.faisca.tools} className="pin-faisca-trilho">
          {ferramentas.map((info) => (
            <button
              key={info.id}
              type="button"
              className="pin-faisca-inst"
              aria-pressed={tool === info.id}
              aria-keyshortcuts={info.tecla}
              title={C.ferramentaTitulo(info.label, info.tecla)}
              onClick={() => escolherFerramenta(info.id)}
            >
              <span className="pin-faisca-lad" style={{ background: info.tile, color: info.ink }}>
                {info.id === 'mao' ? (
                  <Traco d={MAO} size={20} />
                ) : (
                  <IconeInstrumento tool={info.id} />
                )}
              </span>
              {info.label}
              {apoios.atalhos ? (
                <span className="pin-inventor-tecla pin-inventor-tecla--canto" aria-hidden="true">
                  {info.tecla}
                </span>
              ) : null}
            </button>
          ))}
        </nav>
        <div className="pin-faisca-centro pin-inventor-centro">
          <div className="pin-inventor-palco-barra">
            <fieldset className="pin-inventor-tarefas" aria-label={C.tarefa}>
              {TAREFAS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="pin-inventor-tarefa"
                  aria-pressed={tarefa === item.id}
                  onClick={() => trocarTarefa(item.id)}
                >
                  <Traco d={item.d} size={18} />
                  {C.tarefas[item.id]}
                </button>
              ))}
            </fieldset>
            <span className="pin-faisca-espaco" />
            {naFolha ? (
              <>
                <button
                  type="button"
                  className="pin-construtor-mini"
                  aria-pressed={referencia !== null}
                  onClick={alternarReferencia}
                >
                  {C.referencia}
                </button>
                <button
                  type="button"
                  className="pin-construtor-mini"
                  aria-pressed={simetria}
                  onClick={() => {
                    setSimetria(!simetria)
                    fala(simetria ? C.linhaDoMeioSaiu : C.linhaDoMeioLigou, true)
                  }}
                >
                  {C.linhaDoMeio}
                </button>
                <span className="pin-inventor-chip pin-inventor-dimensao" title={C.tamanhoDoQuadro}>
                  <span className="sr-only">{C.tamanhoDoQuadro}: </span>
                  {C.dimensao(quadro.width, quadro.height)}
                </span>
              </>
            ) : (
              <>
                <fieldset className="pin-inventor-tarefas" aria-label={C.fundoDaFase}>
                  {(['dia', 'noite'] as const).map((id) => (
                    <button
                      key={id}
                      type="button"
                      className="pin-inventor-tarefa"
                      aria-pressed={fundo === id}
                      onClick={() => {
                        setFundo(id)
                        fala(C.fundoFala(C.fundos[id].toLowerCase()), true)
                      }}
                    >
                      {C.fundos[id]}
                    </button>
                  ))}
                </fieldset>
                <button
                  type="button"
                  className="pin-construtor-mini"
                  aria-pressed={caixa}
                  onClick={() => {
                    setCaixa(!caixa)
                    fala(caixa ? C.caixaSaiu : C.caixaLigou, true)
                  }}
                >
                  {C.caixaDeContato}
                </button>
              </>
            )}
          </div>
          {cartaDaFerramenta}
          {naFolha ? (
            <div className="pin-faisca-folha pin-construtor-folha pin-inventor-folha">
              <VectorStage
                layout="faisca"
                overlay={desenhar.overlay}
                rotationSnap={45}
                baldePinta={balde}
                onlyGroup={tool === 'apagar' ? camadaAtiva : null}
              />
              {referencia ? (
                <aside
                  className="pin-inventor-referencia"
                  aria-label={C.referenciaAria(referencia.name)}
                >
                  <p className="pin-faisca-rotulo">{C.referencia}</p>
                  <div className="pin-inventor-referencia__imagem">
                    <AssetThumb asset={referencia} surface="checker" />
                  </div>
                  {creditoDaReferencia(referencia) ? (
                    <>
                      <span className="pin-inventor-chip" data-tipo="reuso">
                        {C.tipos.reuso}
                      </span>
                      <p className="pin-construtor-dica">{creditoDaReferencia(referencia)}</p>
                    </>
                  ) : (
                    <p className="pin-construtor-dica">{C.referenciaSemCredito}</p>
                  )}
                  <p className="pin-construtor-dica">{C.referenciaSoVista}</p>
                  <button
                    type="button"
                    className="pin-construtor-mini"
                    onClick={() => setPainel('referencia')}
                  >
                    {C.trocarReferencia}
                  </button>
                </aside>
              ) : null}
              {tocando ? <ExploradorTocador /> : null}
            </div>
          ) : (
            <div className="pin-inventor-fase">
              <PreviaDaFase asset={asset} shapes={doc.shapes} fundo={fundo} caixa={caixa} />
            </div>
          )}
          {tarefa === 'animar' && personagem ? (
            <ConstrutorQuadros
              tocando={tocando}
              onTocando={setTocando}
              onFala={(texto) => fala(texto, false)}
              opcoesDeMuda={[]}
              max={INVENTOR_QUADROS_MAX}
              soQuadros
            />
          ) : null}
        </div>
        <aside className="pin-faisca-lado pin-inventor-lado" aria-label={C.painelDa[tarefa]}>
          {tarefa === 'desenhar' ? (
            <PainelDesenhar
              desenhar={desenhar}
              apoios={apoios}
              quadros={quadros}
              deNovo={deNovo}
              onAlvo={(novo) => escolherCamada(camadaAtiva, novo)}
              onEscolher={escolherCamada}
              onConferir={() => trocarTarefa('conferir')}
              onFala={fala}
            />
          ) : tarefa === 'animar' ? (
            <PainelAnimar
              tocando={tocando}
              onTocando={setTocando}
              menosMovimento={apoios.menosMovimento}
              onFala={fala}
            />
          ) : (
            <PainelConferir
              asset={asset}
              shapes={doc.shapes}
              fundo={fundo}
              impressao={impressao}
              usando={usando}
              onMarcar={(id, ligar) => void marcar(id, ligar)}
              onContornoClaro={contornoClaro}
              {...(aula.podeRedimensionar ? { onAjustar: ajustar } : {})}
              {...(aula.naAula ? {} : { onUsar: () => void usarNoJogo() })}
            />
          )}
        </aside>
        {painel === 'plano' ? (
          <PainelPlano
            asset={asset}
            plano={plano}
            doPensa={(adapter.planParts?.length ?? 0) > 0}
            onCommit={commit}
            onFala={fala}
            onFechar={() => setPainel(null)}
          />
        ) : null}
        {painel === 'versoes' ? (
          <PainelVersoes
            versoes={asset.versions ?? []}
            agora={Date.now()}
            atual={{ width: doc.width, height: doc.height, shapes: doc.shapes }}
            ocupado={ocupado}
            onGuardar={guardarVersao}
            onVoltar={voltarAVersao}
            onFala={fala}
            onFechar={() => setPainel(null)}
          />
        ) : null}
        {painel === 'registro' ? (
          <PainelRegistro
            asset={asset}
            tarefa={tarefa}
            agora={Date.now()}
            renderVoiceInput={adapter.renderVoiceInput}
            onCommit={commit}
            onFala={fala}
            onFechar={() => setPainel(null)}
          />
        ) : null}
        {painel === 'arquivo' ? (
          <PainelArquivo
            asset={asset}
            apelido={adapter.authorNickname?.trim() || null}
            tamanho={tamanhoDoArquivo}
            dimensao={C.dimensao(quadro.width, quadro.height)}
            agora={Date.now()}
            ocupado={ocupado}
            // Na aula: sem arquivos sem exportar, e nunca o "Trazer de volta" (trocaria o
            // desenho do bloco por outro).
            {...(aula.podeExportar
              ? { onBaixar: () => void baixarEditavel(), onImagem: () => void exportarImagem() }
              : {})}
            {...(aula.naAula ? {} : { onTrazer: (file: File) => void trazerDeVolta(file) })}
            onCommit={commit}
            onFala={fala}
            onFechar={() => setPainel(null)}
          />
        ) : null}
        {painel === 'apoios' ? (
          <PainelApoios
            apoios={apoios}
            onTrocar={(id) => {
              if (id === 'menosMovimento') setTocando(false)
              setApoios((atual) => ({ ...atual, [id]: !atual[id] }))
            }}
            onFechar={() => setPainel(null)}
          />
        ) : null}
        {painel === 'atalhos' ? (
          <PainelAtalhos ferramentas={ferramentas} onFechar={() => setPainel(null)} />
        ) : null}
        {painel === 'referencia' ? (
          <EscolherReferencia
            opcoes={opcoesDeReferencia}
            onEscolher={(id) => {
              setReferenciaId(id)
              setReferenciaLigada(true)
              setPainel(null)
              fala(C.referenciaEntrou, true)
            }}
            onFechar={() => setPainel(null)}
          />
        ) : null}
      </div>
      <footer className="pin-inventor-rodape">
        <img src={FAISCA_ZAPPY_SRC} alt="" width={32} height={32} />
        <p role="status" className="pin-inventor-dica">
          {dica.texto}
        </p>
        {/* Os nomes escolhidos pela criança ficam só na tela. */}
        <FaiscaOuvir texto={dica.fixa ? dica.texto : C.tarefaFala[tarefa]} compacto />
        {apoios.atalhos ? (
          <button
            type="button"
            className="pin-inventor-atalhos"
            onClick={() => setPainel('atalhos')}
          >
            <kbd className="pin-inventor-tecla">?</kbd>
            {C.todosAtalhos}
          </button>
        ) : null}
      </footer>
      {aula.naAula ? <Festa open={festa} onClose={fecharFesta} onGallery={null} /> : null}
    </div>
  )
}
