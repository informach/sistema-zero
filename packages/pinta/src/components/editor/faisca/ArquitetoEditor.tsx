/**
 * O Pinta do Arquiteto (17/12/2026, prancha 3 do canvas "Pinta e Molda para o Arquiteto"): a tela
 * do personagem e do cenário VETORIAIS da faixa de 13 e 14 anos. O `FaiscaVectorEditor` a monta com
 * `band="arquiteto"`; o `EditorScreen` só escolhe a faixa com `ARQUITETO_FORMATO.grava` e só em
 * `vector-sprite`/`vector-background`; no bloco de aula, só com `FAIXA_NA_AULA.liga` (o modo aula:
 * `useFaixaNaAula`, com o "Pronto!" que envia o bloco).
 *
 * De cima para baixo, como a prancha:
 * - a barra: Voltar (o mesmo flush), miniatura, nome e "Guardado", Desfazer, Refazer, Decisões,
 *   Versões, Arquivo, Apoios, "Como fazer" (`hostChrome.askHelp`) e, na aula, "Pronto!";
 * - o trilho: as ferramentas do Inventor e as novas (Pontos, Caneta, Texto, Degradê, Misturar),
 *   com o ponto verde até a primeira vez (a carta "Nova nesta faixa", com "Experimentar num
 *   estudo" = uma versão temporária). Nomes e letras de `PINTA_VECTOR_TOOL_NAMES`;
 * - no meio, as tarefas Desenhar | Comparar | Conferir | Estados e a barra do palco; a folha (ou as
 *   duas alternativas, ou os contextos); no Desenhar, as cores do projeto com nome;
 * - a coluna da tarefa (`PainelDesenhar` do Inventor, `ColunaComparar`, `ColunaConferir`,
 *   `ColunaEstados`);
 * - o rodapé com a dica do Zappy, o Ouvir (só frase fixa) e "? todos os atalhos".
 *
 * Por baixo é o MESMO editor vetorial (`VectorEditorScope` + `VectorStage`): mesmo documento,
 * mesmo desfazer, mesmo salvamento. Tudo que muda o documento é UM commit. O trabalho do Arquiteto
 * (critérios, comparação, decisões, pendências, referências, cores com nome) mora no documento
 * (`arquiteto`, carimbo 3; `core/arquitetoFormat.ts`).
 */
import type {
  ArquitetoContexto,
  ArquitetoNota,
  ArquitetoSeta,
} from '@sistemazero/core/creations/arquiteto-work'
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
import type { PathfinderOp } from '../../../vector/pathfinder'
import { VectorFrameSvg } from '../../../vector/VectorFrameSvg'
import { usePintaApp } from '../../appContext'
import { isPlainClick, usePintaHostChrome } from '../../hostChrome'
import { useToast } from '../../ui/Toast'
import { useEditor, useEditorStores, useSession } from '../editorContext'
import { useStudioResync } from '../useStudioResync'
import { useVectorEditor } from '../vector/VectorEditorScope'
import { VectorStage } from '../vector/VectorStage'
import {
  type ApoiosDoArquiteto,
  PainelApoiosDoArquiteto,
  PainelArquivoDoArquiteto,
  PainelAtalhosDoArquiteto,
  PainelDecisoes,
} from './ArquitetoPaineis'
import {
  CartaNova,
  ColunaComparar,
  ColunaConferir,
  ColunaEstados,
  CoresDoProjeto,
  PalcoComparar,
  PalcoConferir,
} from './ArquitetoTarefas'
import {
  ARQUITETO_TOOLS,
  type ArquitetoTool,
  abrirEstudo,
  apagarSetasDoAparelho,
  arquitetoLiberada,
  arquitetoToolFor,
  CONTEXTOS_DO_PALCO,
  comArquiteto,
  comSetas,
  conferirCriterio,
  criteriosQueMudaram,
  type FerramentaNova,
  fazerAlternativa,
  ficarCom,
  gravarUsadas,
  lerUsadas,
  levarSetasDoAparelho,
  marcarCriterio,
  novoCriterio,
  placarDaComparacao,
  prontoParaOJogo,
  sairDoEstudo,
  setasDoAparelho,
  trabalhoDe,
  votar,
} from './arquiteto'
import { ARQUITETO_COPY as A } from './arquitetoCopy'
import { Traco } from './ConstrutorEscolher'
import { ConstrutorQuadros } from './ConstrutorQuadros'
import { camadasDoDesenho, type DesenhoComCamadas, temCamadas } from './camadas'
import { ExploradorTocador } from './ExploradorQuadros'
import { FAISCA_ZAPPY_SRC, FaiscaOuvir } from './FaiscaZappy'
import { CONSTRUTOR_THICKNESS, FAISCA_COLORS, FAISCA_START_COLOR, paintShape } from './faiscaEditor'
import { useFaixaNaAula } from './faixaNaAula'
import type { AlvoDoInventor } from './InventorCamadas'
import { PainelDesenhar, useDesenharDoInventor } from './InventorDesenhar'
import { PainelVersoes } from './InventorPaineis'
import {
  IconeAjuda,
  IconeDesfazer,
  IconeEstrelaCheia,
  IconeRefazer,
  IconeVisto,
  IconeVoltar,
} from './icones'
import {
  INVENTOR_QUADROS_MAX,
  impressaoParaConferir,
  tamanhoDoQuadro,
  tamanhoEmTexto,
} from './inventor'
import { Festa, useProntoDaFaixa } from './ProntoDaFaixa'

type Tarefa = 'desenhar' | 'comparar' | 'conferir' | 'estados'
type PainelDoArquiteto = 'decisoes' | 'versoes' | 'arquivo' | 'apoios' | 'atalhos'

/** A frase do rodapé. `fixa` = frase da plataforma, sem texto da criança (pode ir para a voz). */
interface Dica {
  texto: string
  fixa: boolean
}

const TAREFAS: ReadonlyArray<{ id: Tarefa; d: string }> = [
  { id: 'desenhar', d: 'M4 20l1-5L16 4a2.1 2.1 0 0 1 3 3L8 18z' },
  { id: 'comparar', d: 'M4 5h7v14H4zM13 5h7v14h-7z' },
  { id: 'conferir', d: 'M5 12.5l4.5 4.5L19 7.5' },
  { id: 'estados', d: 'M4 7h6v6H4zM14 11h6v6h-6zM10 10h4' },
]

const BOTOES_DA_BARRA: ReadonlyArray<{
  id: 'decisoes' | 'versoes' | 'arquivo' | 'apoios'
  d: string
}> = [
  { id: 'decisoes', d: 'M5 4h11l3 3v13H5zM9 10h6M9 14h6' },
  { id: 'versoes', d: 'M12 8v4l3 2M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5' },
  { id: 'arquivo', d: 'M6 3h9l4 4v14H6zM14 3v5h5' },
  { id: 'apoios', d: 'M4 6h16M4 12h16M4 18h10' },
]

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

const MISTURAS: readonly PathfinderOp[] = ['unir', 'menos-frente', 'intersecao', 'excluir']

/** Os contextos ligados ao abrir o Conferir (os do canvas). */
const CONTEXTOS_INICIAIS: readonly ArquitetoContexto[] = [
  'dia',
  'noite',
  'icone',
  'semcor',
  'silhueta',
]

/** As ferramentas que desenham com a cor e a grossura de agora. */
const DE_TRACO: readonly ArquitetoTool[] = ['lapis', 'linha', 'balde', 'apagar', 'caneta', 'texto']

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

/** As guias em terços, só de vista (no `overlay` do palco, nunca no documento). */
function Tercos({ width, height }: { width: number; height: number }): JSX.Element {
  const linhas = [1, 2]
  return (
    <g data-pin-tercos="" stroke="#6D3BF5" strokeOpacity={0.55} strokeDasharray="4 4" fill="none">
      {linhas.map((n) => (
        <line
          key={`v${n}`}
          x1={(width * n) / 3}
          x2={(width * n) / 3}
          y1={0}
          y2={height}
          vectorEffect="non-scaling-stroke"
        />
      ))}
      {linhas.map((n) => (
        <line
          key={`h${n}`}
          y1={(height * n) / 3}
          y2={(height * n) / 3}
          x1={0}
          x2={width}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </g>
  )
}

export function ArquitetoEditor({
  onBack,
  closing,
}: {
  onBack: (() => void) | null
  closing: boolean
}): JSX.Element | null {
  const asset = useEditor((state) => state.asset)
  if (!temCamadas(asset)) return null
  return <ArquitetoTela onBack={onBack} closing={closing} />
}

function ArquitetoTela({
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
    applyGradientPreset,
    clearGradient,
    pathfinderSelected,
  } = useVectorEditor()
  const asset = useEditor((state) => state.asset) as DesenhoComCamadas
  const savedAsset = useEditor((state) => state.savedAsset)
  const canUndo = useEditor((state) => state.canUndo)
  const canRedo = useEditor((state) => state.canRedo)
  const animationId = useSession((state) => state.animationId)
  const frameIndex = useSession((state) => state.frameIndex)
  // O modo aula (`FAIXA_NA_AULA`): só o que a professora liberou aparece (o resto SOME), sem
  // arquivos sem `podeExportar`, sem "Trazer de volta", sem reenvio, sem estudo, e com o "Pronto!"
  // no fim da barra enviando o bloco. Fora da aula nada muda.
  const aula = useFaixaNaAula()
  const { liberada } = aula
  const ferramentas = useMemo(
    () => ARQUITETO_TOOLS.filter((info) => arquitetoLiberada(info, liberada)),
    [liberada],
  )
  const { pronto, finishing, festa, fecharFesta } = useProntoDaFaixa()

  const [tarefa, setTarefa] = useState<Tarefa>('desenhar')
  const [tool, setArquitetoTool] = useState<ArquitetoTool>(() =>
    ferramentas.some((info) => info.id === 'escolher')
      ? 'escolher'
      : (ferramentas[0]?.id ?? 'escolher'),
  )
  const [painel, setPainel] = useState<PainelDoArquiteto | null>(null)
  const [dica, setDica] = useState<Dica>({ texto: A.dicaInicial, fixa: true })
  const [apoios, setApoios] = useState<ApoiosDoArquiteto>({
    numeros: true,
    graus: true,
    original: true,
    atalhos: true,
    menosMovimento: false,
    tritanopia: false,
  })
  const [cor, setCor] = useState(FAISCA_START_COLOR)
  const [grossura, setGrossura] = useState(6)
  const [forma, setForma] = useState<Forma>('retangulo')
  const [preenchimento, setPreenchimento] = useState<Preenchimento>('contorno')
  const [balde, setBalde] = useState<'fundo' | 'contorno'>('fundo')
  const [tercos, setTercos] = useState(false)
  const [testarJogo, setTestarJogo] = useState(false)
  const [ligados, setLigados] = useState<readonly ArquitetoContexto[]>(CONTEXTOS_INICIAIS)
  const [tocando, setTocando] = useState(false)
  const [usadas, setUsadas] = useState<FerramentaNova[]>(() => lerUsadas())
  const [novidade, setNovidade] = useState<FerramentaNova | null>(null)
  const [estudo, setEstudo] = useState<{ id: string; titulo: string } | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [impressao, setImpressao] = useState<string | null>(null)
  const camadas = camadasDoDesenho(asset)
  const [camadaAtiva, setCamadaAtiva] = useState<string | null>(() => camadas.at(-1)?.id ?? null)
  const [alvo, setAlvo] = useState<AlvoDoInventor>('camada')
  const [usando, setUsando] = useState(false)

  // As setas dos Estados moram no documento (`arquiteto.setas`). Um personagem antigo pode ter
  // setas só neste aparelho (a chave de antes de 18/12/2026) e nenhuma no documento: a tela as
  // mostra e as leva ao documento no PRIMEIRO commit da criança (nunca grava sozinha ao abrir);
  // depois que o documento com elas foi salvo, a chave do aparelho é apagada.
  const [abertura] = useState(() => {
    const inicial = editor.getState().asset
    if (inicial.kind !== 'vector-sprite') return { pendentes: null, chaveVelha: false }
    if ((trabalhoDe(inicial).setas?.length ?? 0) > 0) return { pendentes: null, chaveVelha: true }
    const doAparelho = setasDoAparelho(inicial.id)
    return { pendentes: doAparelho.length ? doAparelho : null, chaveVelha: false }
  })
  const setasPendentes = useRef<ArquitetoSeta[] | null>(abertura.pendentes)
  const [setasLevadas, setSetasLevadas] = useState(abertura.chaveVelha)
  const dirty = useEditor((state) => state.dirty)
  const saveState = useEditor((state) => state.saveState)

  function fala(texto: string, fixa: boolean): void {
    setDica({ texto, fixa })
  }

  const desenhar = useDesenharDoInventor({
    asset,
    ativa: camadaAtiva,
    alvo,
    apoios,
    simetria: false,
    ligado: tarefa === 'desenhar',
    onFala: fala,
  })

  // O reenvio ao Estúdio depois de salvar (como nas outras faixas). Na aula, o bloco é a entrega.
  useStudioResync({
    asset: savedAsset,
    animationId,
    frameIndex,
    gallery,
    send: aula.naAula ? undefined : adapter.resyncToStudio,
    onFailure: (message) => showToast(message ?? COPY.editor.studioSyncFailed),
  })

  // A tinta do primeiro traço.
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
  // segue o trilho.
  const sincronizado = useRef(false)
  useEffect(() => {
    const info = ARQUITETO_TOOLS.find((item) => item.id === tool)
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
    const next = arquitetoToolFor(vectorTool)
    // Na aula, um atalho para uma ferramenta não liberada volta para a do instrumento.
    if (next && ferramentas.some((item) => item.id === next) && liberada(vectorTool))
      setArquitetoTool(next)
    else setTool(info.vectorTool)
  }, [vectorTool, tool, setTool, ferramentas, liberada])

  // Abre com a camada de cima escolhida e o papel de seda ligado no personagem (como o Inventor).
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

  // Um commit que não passa pela tela (um traço no palco, Degradê, Misturar) também leva as setas
  // antigas: no microtask seguinte, sem entrada nova de desfazer (o mesmo passo do traço).
  useEffect(
    () =>
      editor.subscribe((state, antes) => {
        if (!setasPendentes.current || state.asset === antes.asset || !state.canUndo) return
        queueMicrotask(() => {
          const pendentes = setasPendentes.current
          if (!pendentes) return
          setasPendentes.current = null
          const atual = editor.getState().asset
          if (temCamadas(atual)) {
            const levado = levarSetasDoAparelho(atual, pendentes)
            if (levado !== atual) editor.getState().replace(levado)
          }
          setSetasLevadas(true)
        })
      }),
    [editor],
  )

  // As setas já estão no documento salvo: a chave antiga do aparelho sai.
  const idDoDesenho = asset.id
  useEffect(() => {
    if (setasLevadas && !dirty && saveState === 'saved') apagarSetasDoAparelho(idDoDesenho)
  }, [setasLevadas, dirty, saveState, idDoDesenho])

  // A impressão do conteúdo de agora (o que os critérios conferidos comparam). Ignora o trabalho
  // do Arquiteto: marcar um critério ou escrever uma decisão não muda o desenho.
  useEffect(() => {
    let vivo = true
    void impressaoParaConferir(asset).then((valor) => {
      if (vivo) setImpressao(valor)
    })
    return () => {
      vivo = false
    }
  }, [asset])

  // "?" abre os atalhos; Esc fecha o painel e a carta da ferramenta nova.
  useEffect(() => {
    function tecla(event: KeyboardEvent): void {
      const alvoDoEvento = event.target as HTMLElement | null
      const digitando =
        alvoDoEvento?.tagName === 'INPUT' ||
        alvoDoEvento?.tagName === 'TEXTAREA' ||
        alvoDoEvento?.tagName === 'SELECT' ||
        alvoDoEvento?.isContentEditable === true
      if (event.key === 'Escape') {
        setPainel(null)
        setNovidade(null)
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
    // O primeiro commit leva as setas antigas do aparelho junto (o mesmo desfazer).
    const pendentes = setasPendentes.current
    setasPendentes.current = null
    const ok = editor.getState().commit(pendentes ? levarSetasDoAparelho(next, pendentes) : next)
    if (!pendentes) return ok
    if (ok) setSetasLevadas(true)
    else setasPendentes.current = pendentes
    return ok
  }

  /** A lista inteira de setas no documento: um commit (as do aparelho já estão nela). */
  function gravarSetas(setas: readonly ArquitetoSeta[]): boolean {
    const atual = editor.getState().asset
    if (!temCamadas(atual)) return false
    const pendentes = setasPendentes.current
    setasPendentes.current = null
    const ok = commit(comSetas(atual, setas))
    if (ok && pendentes) setSetasLevadas(true)
    else if (!ok) setasPendentes.current = pendentes
    return ok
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

  function marcarUsada(id: FerramentaNova): void {
    if (usadas.includes(id)) return
    const next = [...usadas, id]
    setUsadas(next)
    gravarUsadas(next)
  }

  function escolherFerramenta(next: ArquitetoTool): void {
    const info = ARQUITETO_TOOLS.find((item) => item.id === next)
    if (!info) return
    setArquitetoTool(next)
    setTocando(false)
    if (tarefa !== 'desenhar') setTarefa('desenhar')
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
      if (DE_TRACO.includes(next)) {
        setSelectedIds([])
        armarTraco(cor, grossura)
      }
      if (next === 'pegar') setSelectedIds([])
    }
    const nova = info.nova ? (next as FerramentaNova) : null
    if (nova && !usadas.includes(nova)) {
      setNovidade(nova)
      fala(A.novaFala(A.novidade[nova].titulo), true)
      return
    }
    setNovidade(null)
    if (next === 'degrade' && selected.length === 0) fala(A.degradeEscolha, true)
    else if (next === 'misturar' && selected.length < 2) fala(A.misturarEscolha, true)
    else fala(A.ferramentaFala(info.label, info.tecla), true)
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

  /** A cor com nome vira a cor de pintar (sem pintar a escolha). */
  function armarCor(hex: string): void {
    setCor(hex)
    if (tool === 'formas') armarFormas(hex, preenchimento, grossura)
    else armarTraco(hex, grossura)
  }

  function escolherCamada(id: string | null, novoAlvo: AlvoDoInventor): void {
    setCamadaAtiva(id)
    setAlvo(novoAlvo)
    if (!id) return
    const lista = camadasDoDesenho(editor.getState().asset as DesenhoComCamadas)
    const camada = lista.find((item) => item.id === id)
    const ids =
      novoAlvo === 'grupo' && camada?.groupId
        ? lista.filter((item) => item.groupId === camada.groupId).map((item) => item.id)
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
    setNovidade(null)
    fala(A.tarefaFala[next], true)
  }

  function trocarPainel(next: PainelDoArquiteto): void {
    setPainel((atual) => (atual === next ? null : next))
    if (next !== 'atalhos') fala(A.painelFala[next], true)
  }

  // ── A ferramenta nova e o estudo ─────────────────────────────────────────
  function experimentar(): void {
    if (!novidade) return
    const titulo = A.novidade[novidade].titulo
    const id = newId()
    const next = abrirEstudo(editor.getState().asset as DesenhoComCamadas, titulo, {
      now: Date.now(),
      id,
    })
    marcarUsada(novidade)
    setNovidade(null)
    if (!next || !commit(next)) {
      fala(A.estudoNaoAbriu, true)
      return
    }
    setEstudo({ id, titulo })
    fala(A.estudoAberto, true)
  }

  function sairDoEstudoAgora(): void {
    if (!estudo) return
    const next = sairDoEstudo(
      editor.getState().asset as DesenhoComCamadas,
      estudo.id,
      estudo.titulo,
      {
        now: Date.now(),
        newId: newId(),
      },
    )
    setEstudo(null)
    if (!next || !commit(next)) {
      fala(COPY.inventor.naoVoltou, true)
      return
    }
    setSelectedIds([])
    session.getState().selectFrame(0)
    fala(A.estudoSaiu, true)
  }

  // ── Degradê e Misturar (ações na escolha, cada uma um commit) ────────────
  function degrade(preset: 'horizontal' | 'vertical' | 'radial' | null): void {
    if (selected.length === 0) {
      fala(A.degradeEscolha, true)
      return
    }
    if (preset) applyGradientPreset(preset)
    else clearGradient()
    fala(preset ? A.degradeFeito : A.usarFala, true)
  }

  function misturar(op: PathfinderOp): void {
    if (selected.length < 2) {
      fala(A.misturarEscolha, true)
      return
    }
    const antes = editor.getState().asset
    pathfinderSelected(op)
    // Recusado (traço aberto, formas que não se encostam): o escopo já avisou; a frase não muda.
    if (editor.getState().asset !== antes) fala(A.misturarFeito, true)
  }

  // ── Comparar ─────────────────────────────────────────────────────────────
  const work = trabalhoDe(asset)
  const comparacao = work.comparacao ?? null
  const versaoA = comparacao
    ? ((asset.versions ?? []).find((versao) => versao.id === comparacao.a) ?? null)
    : null
  const placar = placarDaComparacao(work)
  const escolhida = comparacao?.escolhida ?? null

  function alternativa(): void {
    const next = fazerAlternativa(editor.getState().asset as DesenhoComCamadas, {
      now: Date.now(),
      id: newId(),
    })
    if (!next || !commit(next)) {
      fala(A.alternativaNaoCoube, true)
      return
    }
    fala(A.alternativaFeita, true)
  }

  function votarNoCriterio(criterioId: string, nota: ArquitetoNota, nome: string): void {
    if (!commit(comArquiteto(asset, votar(work, criterioId, nota)))) return
    fala(A.votoFala(nome, nota), false)
  }

  function ficar(): void {
    if (placar.faltam > 0) {
      fala(A.faltaJulgar(placar.faltam), true)
      return
    }
    const vencedora = placar.vencedora
    if (!vencedora || vencedora === (escolhida ?? 'B')) {
      fala(A.nadaATrocar, true)
      return
    }
    const next = ficarCom(editor.getState().asset as DesenhoComCamadas, vencedora, {
      now: Date.now(),
      newId: newId(),
      jogo: testarJogo,
    })
    if (!next || !commit(next)) {
      fala(COPY.inventor.naoVoltou, true)
      return
    }
    setSelectedIds([])
    fala(A.ficouFala(vencedora), true)
  }

  function contraexemplo(): void {
    setTarefa('conferir')
    setLigados((atual) =>
      CONTEXTOS_DO_PALCO.filter(
        (id) => atual.includes(id) || id === 'noite' || id === 'deuteranopia',
      ),
    )
    fala(A.contraexemploFala, true)
  }

  // ── Conferir ─────────────────────────────────────────────────────────────
  const disponiveis: readonly ArquitetoContexto[] = apoios.tritanopia
    ? [...CONTEXTOS_DO_PALCO, 'tritanopia']
    : CONTEXTOS_DO_PALCO
  const ligadosVisiveis = disponiveis.filter((id) => ligados.includes(id))

  function alternarContexto(id: ArquitetoContexto): void {
    const ligado = ligados.includes(id)
    setLigados((atual) => (ligado ? atual.filter((item) => item !== id) : [...atual, id]))
  }

  async function marcar(criterioId: string, pedido: boolean | null): Promise<void> {
    const antes = editor.getState().asset
    if (!temCamadas(antes)) return
    const criterio = trabalhoDe(antes).criterios?.find((item) => item.id === criterioId)
    if (!criterio) return
    const resultado = conferirCriterio(criterio, doc.shapes, ligadosVisiveis, pedido)
    if (resultado.tipo === 'ligar') {
      fala(A.ligueOContexto(A.contexto[resultado.contexto]), true)
      return
    }
    if (resultado.tipo === 'nada') {
      fala(A.nada, true)
      return
    }
    const valor = await impressaoParaConferir(antes)
    if (!valor) {
      fala(A.semImpressao, true)
      return
    }
    const atual = editor.getState().asset
    if (!temCamadas(atual)) return
    const trabalho = marcarCriterio(
      trabalhoDe(atual),
      criterioId,
      resultado.passou,
      resultado.evidencia,
      valor,
    )
    if (!commit(comArquiteto(atual, trabalho))) return
    fala(resultado.passou ? A.passouFala(criterio.nome) : A.naoPassouFala(criterio.nome), false)
  }

  function criterioNovo(nome: string, contexto: ArquitetoContexto | null): boolean {
    const novo = novoCriterio(work, nome, contexto)
    if (!novo) {
      fala(nome.trim() ? A.criteriosCheios : A.criterioSemNome, true)
      return false
    }
    if (!commit(comArquiteto(asset, novo.work))) return false
    fala(A.criterioGuardado, true)
    return true
  }

  // ── Usar no jogo (o do Inventor, com os critérios do Arquiteto) ─────────
  async function usarNoJogo(): Promise<void> {
    if (usando) return
    const atual = editor.getState().asset
    if (!temCamadas(atual)) return
    const agora = await impressaoParaConferir(atual)
    const pronto = prontoParaOJogo(trabalhoDe(atual), agora)
    if (!pronto.pronto) {
      if (pronto.motivo === 'naoPassou')
        // Os nomes dos critérios são da criança: a frase não vai à voz.
        fala(A.usarNaoPassou(pronto.nomes.join(', ')), false)
      else if (pronto.motivo === 'faltam') fala(A.usarFaltam(pronto.quantos), true)
      else fala(A.usarSemCriterios, true)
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

  // ── Versões ──────────────────────────────────────────────────────────────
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

  // ── Arquivo ──────────────────────────────────────────────────────────────
  const quadro = tamanhoDoQuadro(asset)
  const tamanhoDoArquivo = useMemo(() => {
    if (painel !== 'arquivo') return ''
    try {
      return tamanhoEmTexto(new TextEncoder().encode(assetToJson(asset)).byteLength)
    } catch {
      return ''
    }
  }, [painel, asset])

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

  // ── O que a tela mostra ──────────────────────────────────────────────────
  const personagem = asset.kind === 'vector-sprite'
  const quadros =
    asset.kind === 'vector-sprite'
      ? (() => {
          const animation =
            asset.animations.find((item) => item.id === animationId) ?? asset.animations[0]
          return animation ? { atual: frameIndex, total: animation.frames.length } : null
        })()
      : null
  const deNovo = criteriosQueMudaram(work, impressao)
  const partesDoPlano = (asset.plan?.length ? asset.plan : (adapter.planParts ?? [])).map(
    (parte) => ({ name: parte.name }),
  )
  const ganhou = {
    A: (work.criterios ?? [])
      .filter((item) => comparacao?.notas[item.id] === 'A')
      .map((item) => item.nome),
    B: (work.criterios ?? [])
      .filter((item) => comparacao?.notas[item.id] === 'B')
      .map((item) => item.nome),
  }
  const comCor = tool !== 'apagar' && tool !== 'mao' && tool !== 'misturar' && tool !== 'pontos'

  const cartaDaFerramenta =
    tarefa !== 'desenhar' || tool === 'mao' ? null : (
      <div className="pin-inventor-carta">
        {tool === 'lapis' || tool === 'linha' || tool === 'apagar' || tool === 'caneta' ? (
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
        {tool === 'degrade' ? (
          <fieldset className="pin-inventor-segmentos" aria-label={A.degradeAria}>
            {(['horizontal', 'vertical', 'radial'] as const).map((id) => (
              <button
                key={id}
                type="button"
                className="pin-inventor-segmento"
                onClick={() => degrade(id)}
              >
                {A.degradePresets[id]}
              </button>
            ))}
            <button type="button" className="pin-inventor-segmento" onClick={() => degrade(null)}>
              {A.semDegrade}
            </button>
          </fieldset>
        ) : null}
        {tool === 'misturar' ? (
          <fieldset className="pin-inventor-segmentos" aria-label={A.misturarAria}>
            {MISTURAS.map((id) => (
              <button
                key={id}
                type="button"
                className="pin-inventor-segmento"
                onClick={() => misturar(id)}
              >
                {A.misturar[id]}
              </button>
            ))}
          </fieldset>
        ) : null}
        {comCor ? (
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
        ) : null}
      </div>
    )

  const naFolha = tarefa === 'desenhar' || tarefa === 'estados'
  return (
    <div
      className="pin-faisca pin-faisca--explorador pin-faisca--construtor pin-faisca--inventor pin-faisca--arquiteto flex min-h-0 flex-1 flex-col"
      data-pin-faisca=""
      data-pin-faixa="arquiteto"
    >
      <header className="pin-faisca-barra">
        {onBack ? (
          <button
            type="button"
            className="pin-faisca-ib"
            aria-label={A.voltar}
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
            {A.paineis[botao.id]}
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
          // Na aula, o fim da barra envia o bloco.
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
        <nav aria-label={COPY.faisca.tools} className="pin-faisca-trilho pin-arquiteto-trilho">
          {ferramentas.map((info) => {
            const marca = info.nova && !usadas.includes(info.id as FerramentaNova)
            return (
              <button
                key={info.id}
                type="button"
                className="pin-faisca-inst"
                aria-pressed={tool === info.id}
                aria-keyshortcuts={info.tecla ?? undefined}
                title={A.ferramentaTitulo(info.label, info.tecla)}
                onClick={() => escolherFerramenta(info.id)}
              >
                <span className="pin-faisca-lad" style={{ background: info.tile, color: info.ink }}>
                  <Traco d={info.d} size={20} />
                </span>
                {info.label}
                {marca ? (
                  <>
                    <span className="pin-arquiteto-nova-ponto" aria-hidden="true" />
                    <span className="sr-only">{A.novaSr}</span>
                  </>
                ) : null}
                {apoios.atalhos && info.tecla ? (
                  <span className="pin-inventor-tecla pin-inventor-tecla--canto" aria-hidden="true">
                    {info.tecla}
                  </span>
                ) : null}
              </button>
            )
          })}
        </nav>
        <div className="pin-faisca-centro pin-inventor-centro pin-arquiteto-centro">
          <div className="pin-inventor-palco-barra">
            <fieldset className="pin-inventor-tarefas" aria-label={A.tarefa}>
              {TAREFAS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="pin-inventor-tarefa"
                  aria-pressed={tarefa === item.id}
                  onClick={() => trocarTarefa(item.id)}
                >
                  <Traco d={item.d} size={18} />
                  {A.tarefas[item.id]}
                </button>
              ))}
            </fieldset>
            <span className="pin-faisca-espaco" />
            {tarefa === 'desenhar' ? (
              <>
                <button
                  type="button"
                  className="pin-construtor-mini"
                  aria-pressed={tercos}
                  onClick={() => setTercos(!tercos)}
                >
                  {A.guiasEmTercos}
                </button>
                <span className="pin-inventor-chip pin-inventor-dimensao" title={A.tamanhoDoQuadro}>
                  <span className="sr-only">{A.tamanhoDoQuadro}: </span>
                  {A.dimensao(quadro.width, quadro.height)}
                </span>
              </>
            ) : null}
            {tarefa === 'comparar' && versaoA ? (
              <button
                type="button"
                className="pin-construtor-mini"
                aria-pressed={testarJogo}
                onClick={() => {
                  setTestarJogo(!testarJogo)
                  fala(testarJogo ? A.testarSaiu : A.testarFala, true)
                }}
              >
                {A.testarNoJogo}
              </button>
            ) : null}
          </div>
          {estudo ? (
            <div className="pin-arquiteto-estudo" role="status">
              <span>{A.estudoFaixa(estudo.titulo)}</span>
              <button type="button" className="pin-construtor-mini" onClick={sairDoEstudoAgora}>
                {A.voltarAoDesenho}
              </button>
            </div>
          ) : null}
          {cartaDaFerramenta}
          {novidade ? (
            <CartaNova
              id={novidade}
              podeEstudar={!aula.naAula}
              onFechar={() => {
                marcarUsada(novidade)
                setNovidade(null)
              }}
              onExperimentar={experimentar}
              onUsar={() => {
                marcarUsada(novidade)
                setNovidade(null)
                fala(A.usarFala, true)
              }}
            />
          ) : null}
          {naFolha ? (
            <div className="pin-faisca-folha pin-construtor-folha pin-inventor-folha">
              <VectorStage
                layout="faisca"
                overlay={
                  tercos && tarefa === 'desenhar' ? (
                    <>
                      {desenhar.overlay}
                      <Tercos width={doc.width} height={doc.height} />
                    </>
                  ) : (
                    desenhar.overlay
                  )
                }
                rotationSnap={45}
                baldePinta={balde}
                onlyGroup={tool === 'apagar' ? camadaAtiva : null}
              />
              {tocando ? <ExploradorTocador /> : null}
            </div>
          ) : tarefa === 'comparar' ? (
            <PalcoComparar
              versaoA={versaoA}
              atual={{ width: doc.width, height: doc.height, shapes: doc.shapes }}
              escolhida={escolhida}
              testarJogo={testarJogo}
              ganhou={ganhou}
              onFazer={alternativa}
            />
          ) : (
            <PalcoConferir
              ligados={ligadosVisiveis}
              folha={{ width: doc.width, height: doc.height }}
              shapes={doc.shapes}
            />
          )}
          {tarefa === 'desenhar' ? (
            <CoresDoProjeto
              asset={asset}
              cor={cor}
              onUsar={armarCor}
              onCommit={commit}
              onFala={fala}
            />
          ) : null}
          {tarefa === 'estados' && personagem ? (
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
        <aside className="pin-faisca-lado pin-inventor-lado" aria-label={A.colunaDa[tarefa]}>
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
          ) : tarefa === 'comparar' ? (
            <ColunaComparar
              work={work}
              placar={placar}
              escolhida={escolhida}
              temAlternativa={versaoA !== null}
              onVotar={votarNoCriterio}
              onFicar={ficar}
              onContraexemplo={contraexemplo}
              onFazer={alternativa}
            />
          ) : tarefa === 'conferir' ? (
            <ColunaConferir
              work={work}
              disponiveis={disponiveis}
              ligados={ligadosVisiveis}
              impressao={impressao}
              onAlternar={alternarContexto}
              onMarcar={(id, pedido) => void marcar(id, pedido)}
              onNovo={criterioNovo}
              // Na aula, o bloco é a entrega: sem "Usar no jogo".
              {...(aula.naAula
                ? {}
                : {
                    usar: {
                      liberado: prontoParaOJogo(work, impressao).pronto,
                      usando,
                      onUsar: () => void usarNoJogo(),
                    },
                  })}
            />
          ) : asset.kind === 'vector-sprite' ? (
            <ColunaEstados
              asset={asset}
              setas={work.setas?.length ? work.setas : (setasPendentes.current ?? [])}
              onSetas={gravarSetas}
              onCommit={commit}
              onFala={fala}
            />
          ) : (
            <p className="pin-construtor-dica">{A.cenarioSemEstados}</p>
          )}
        </aside>
        {painel === 'decisoes' ? (
          <PainelDecisoes
            asset={asset}
            partesDoPlano={partesDoPlano}
            agora={Date.now()}
            renderVoiceInput={adapter.renderVoiceInput}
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
            acoes={
              <>
                <p className="pin-construtor-dica">{A.versoesNota}</p>
                <button
                  type="button"
                  className="pin-construtor-botao pin-arquiteto-roxo"
                  onClick={alternativa}
                >
                  {A.fazerAlternativa}
                </button>
              </>
            }
          />
        ) : null}
        {painel === 'arquivo' ? (
          <PainelArquivoDoArquiteto
            asset={asset}
            tamanho={tamanhoDoArquivo}
            dimensao={A.dimensao(quadro.width, quadro.height)}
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
          <PainelApoiosDoArquiteto
            apoios={apoios}
            onTrocar={(id) => {
              if (id === 'menosMovimento') setTocando(false)
              setApoios((atual) => ({ ...atual, [id]: !atual[id] }))
            }}
            onFechar={() => setPainel(null)}
          />
        ) : null}
        {painel === 'atalhos' ? (
          <PainelAtalhosDoArquiteto ferramentas={ferramentas} onFechar={() => setPainel(null)} />
        ) : null}
      </div>
      <footer className="pin-inventor-rodape">
        <img src={FAISCA_ZAPPY_SRC} alt="" width={32} height={32} />
        <p role="status" className="pin-inventor-dica">
          {dica.texto}
        </p>
        {/* A voz do Zappy só lê frases da plataforma: com texto da criança, lê a da tarefa. */}
        <FaiscaOuvir texto={dica.fixa ? dica.texto : A.tarefaFala[tarefa]} compacto />
        {apoios.atalhos ? (
          <button
            type="button"
            className="pin-inventor-atalhos"
            onClick={() => setPainel('atalhos')}
          >
            <kbd className="pin-inventor-tecla">?</kbd>
            {A.todosAtalhos}
          </button>
        ) : null}
      </footer>
      {aula.naAula ? <Festa open={festa} onClose={fecharFesta} onGallery={null} /> : null}
    </div>
  )
}
