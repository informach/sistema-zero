/**
 * O desenho em PIXEL de cada faixa (`FAIXA_NO_PIXEL`, 17/12/2026, plano §3): a casca da Faísca ao
 * Arquiteto para o personagem (`pixel-sprite`) e o cenário (`pixel-background`) de pixel. Mapas e
 * peças seguem no editor comum. Decisão dela: o Admin cria o bloco de aula do Pinta em pixel por
 * padrão, e os blocos usam a tela da faixa de quem estuda; então esta casca vale FORA e DENTRO da
 * aula (com `FAIXA_NA_AULA.liga`, pelo `useFaixaNaAula`).
 *
 * ⭐ Uma casca, o MESMO motor: por dentro é o `PixelCanvas` de sempre (o palco, a seleção com a
 * barra do pedaço, o desfazer e o autosave do editor comum), e as ações são as das stores de sessão
 * e de editor que o editor comum já usa. Cada ação é UM commit (um Desfazer). As partes de cada
 * faixa moram em arquivos próprios: `PixelQuadros` (quadros e Estados), `PixelCamadas`,
 * `PixelPaineis` (Plano e Conferir no jogo) e `PixelArquiteto` (contextos, decisões, cores com nome).
 *
 * O que cada faixa tem (ferramentas pelo dicionário comum, `pixelFaixa.ts`):
 * - Faísca: Lápis grosso, Apagar, Balde; 9 cores; grade; "Pronto!".
 * - Explorador: + Linha, Retângulo, Círculo, Pegar cor, Espelho; quadros curtos com "Ver mexer".
 * - Construtor: + Escolher (e mover); camadas com nome; quadros; Plano.
 * - Inventor: + Trocar cor, girar e espelhar (o pedaço escolhido ou, sem pedaço, o quadro); 12
 *   quadros com papel de seda; Conferir no jogo.
 * - Arquiteto: o do Inventor + Contextos com critérios, Comparar A|B, cores com nome, Decisões,
 *   Estados, Arquivo (PNG e `.pinta.json`) e "Usar no jogo" no Conferir no jogo (18/12/2026).
 * - Visionário (18/12/2026): o do Arquiteto + Proposta, Testar (Contextos, Pessoas, Custo), Entrega
 *   (no lugar do Arquivo, com os mesmos arquivos e o "Usar no jogo"), os Apoios dele, a intenção
 *   nos Estados, Protótipo | Arte final (4 cinzas da paleta; passar para a arte guarda a versão
 *   "Protótipo"), Versões dentro do desenho (`core/pixelVersions.ts`, painel `PixelVersoes.tsx`),
 *   os estudos do "Começar por aqui", o "Trazer de volta" e o Zappy só com "Pedir uma dica". Os
 *   painéis são os do vetor (`VisionarioPaineis`, `VisionarioTarefas`); o do pixel mora em
 *   `PixelVisionario.tsx`.
 *
 * Na aula: some a ferramenta que a professora não liberou (nunca com cadeado), o Voltar some
 * (`onBack` nulo), o Arquivo do Arquiteto só aparece com `podeExportar`, sem "Usar no jogo" nem
 * redimensionar, e o "Pronto!" envia o bloco
 * (`useProntoDaFaixa`) e mostra a festa sem "Meus desenhos".
 */
import { INVENTOR_CHECK_IDS, inventorCheckState } from '@sistemazero/core/creations/inventor-work'
import { resumoDosTestes } from '@sistemazero/core/creations/visionario-work'
import { PINTA_PIXEL_TOOL_NAMES } from '@sistemazero/core/creator-tools/tool-names'
import { type JSX, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { activeBitmapOf, withActiveCels } from '../../../../core/assetEdit'
import { colorNameFor } from '../../../../core/colorName'
import { COPY } from '../../../../core/copy'
import { newId } from '../../../../core/id'
import { restorePixelVersion, savePixelVersion } from '../../../../core/pixelVersions'
import {
  isPixelLayeredKind,
  type PixelLayeredAsset,
  resolveAssetPalette,
} from '../../../../core/project'
import { triggerDownload } from '../../../../export/download'
import { bitmapToPngDataUrl, dataUrlToBlob } from '../../../../export/png'
import { buildStudioMapBundle } from '../../../../export/studioMapBundle'
import { hasLockedLayer } from '../../../../pixel/layers'
import { flipHorizontal, flipVertical, rotate90 } from '../../../../pixel/ops'
import { type PintaSessionTool, ZOOM_LEVELS } from '../../../../state/sessionStore'
import { usePintaApp } from '../../../appContext'
import { isPlainClick, usePintaHostChrome } from '../../../hostChrome'
import {
  Circle,
  Eraser,
  FlipHorizontal,
  FlipHorizontal2,
  FlipVertical2,
  Grid3x3,
  type LucideIcon,
  PaintBucket,
  PaintRoller,
  Pencil,
  Pipette,
  Replace,
  RotateCw,
  Slash,
  Square,
  SquareDashed,
} from '../../../ui/icons'
import { useToast } from '../../../ui/Toast'
import { CarinhasButton } from '../../Carinhas'
import { useEditor, useEditorStores, useSession } from '../../editorContext'
import { PixelCanvas, type PixelSelectionControl, type PixelSelectionKind } from '../../PixelCanvas'
import { useStudioResync } from '../../useStudioResync'
import { toolShortcutMap, useToolShortcuts } from '../../useToolShortcuts'
import { ARQUITETO_COPY as A } from '../arquitetoCopy'
import { FAISCA_ZAPPY_SRC, FaiscaApoios, FaiscaOuvir, FaiscaZappyFala } from '../FaiscaZappy'
import type { FaixaDoEditor } from '../faiscaEditor'
import { useFaixaNaAula } from '../faixaNaAula'
import {
  IconeAjuda,
  IconeDesfazer,
  IconeEstrelaCheia,
  IconeRefazer,
  IconeVisto,
  IconeVoltar,
} from '../icones'
import { Festa, useProntoDaFaixa } from '../ProntoDaFaixa'
import { proporcaoDaFolha } from '../proporcaoDaFolha'
import { useTrazerDeVolta } from '../useTrazerDeVolta'
import {
  type ApoiosDoVisionario,
  PainelApoiosDoVisionario,
  PainelEntrega,
  PainelProposta,
} from '../VisionarioPaineis'
import {
  type EstadoDoMostrar,
  FaseDoDesenhoBloco,
  IntencaoDoEstado,
  type SubDoTestar,
} from '../VisionarioTarefas'
import {
  comCriteriosDaParte,
  comIntencao,
  decisaoDosTestes,
  estadosEmPalavras,
  type FaseDoDesenho,
  faseDe,
  kbEmTexto,
  MOSTRAR_POR,
  metaDePeso,
  novoCriterioNaProposta,
  propostaDe,
  trabalhoDoVisionario,
  voltarAoPrototipo,
} from '../visionario'
import { VISIONARIO_COPY as V } from '../visionarioCopy'
import {
  CorComNome,
  PainelApoiosDoArquiteto,
  PainelContextos,
  PainelDecisoes,
} from './PixelArquiteto'
import { PixelCamadas } from './PixelCamadas'
import { PainelArquivoDoPixel, PainelComparar } from './PixelComparar'
import { PixelImagem } from './PixelImagem'
import { PainelConferirDoPixel, PainelPlanoDoPixel } from './PixelPaineis'
import { PixelEstados, PixelQuadros, PixelTocador } from './PixelQuadros'
import { PainelVersoesDoPixel } from './PixelVersoes'
import { PainelTestarDoPixel } from './PixelVisionario'
import {
  type AjusteDoPixel,
  ajustesDoPixel,
  cinzasDaPaleta,
  coresDaFaixa,
  desenhoDoQuadro,
  FAISCA_PIXEL_GROSSURA,
  type FaixaDoPixel,
  faixaChega,
  ferramentasDoPixel,
  impressaoDoPixel,
  nomesDasCores,
  type PixelToolDaFaixa,
  pesoDoPixel,
  quadrosMaxDoPixel,
} from './pixelFaixa'
import { PIXEL_FAIXA_COPY as P } from './pixelFaixaCopy'
import { abrirEstudoNoPixel, passarParaArteNoPixel, sairDoEstudoNoPixel } from './versoesDoPixel'

/** O ícone e o ladrilho de cada ferramenta (as cores da paleta da plataforma). */
const VISUAL: Record<PixelToolDaFaixa['id'], { icon: LucideIcon; tile: string; ink: string }> = {
  pencil: { icon: Pencil, tile: '#1B5CF3', ink: '#FFFFFF' },
  eraser: { icon: Eraser, tile: '#C8246F', ink: '#FFFFFF' },
  fill: { icon: PaintBucket, tile: '#0E7C86', ink: '#FFFFFF' },
  recolor: { icon: Replace, tile: '#6D3BF5', ink: '#FFFFFF' },
  select: { icon: SquareDashed, tile: '#0F1A33', ink: '#FFFFFF' },
  line: { icon: Slash, tile: '#6D3BF5', ink: '#FFFFFF' },
  rect: { icon: Square, tile: '#0B7A54', ink: '#FFFFFF' },
  ellipse: { icon: Circle, tile: '#0B7A54', ink: '#FFFFFF' },
  picker: { icon: Pipette, tile: '#FFC02E', ink: '#0F1A33' },
}

/** As ferramentas que têm grossura (a régua da sessão vai de 1 a 3). */
const COM_GROSSURA: ReadonlySet<string> = new Set(['pencil', 'eraser', 'line', 'rect', 'ellipse'])

/** As classes da raiz: a régua de cada faixa é a das cascas de vetor (`.pin-faisca--*`). */
const RAIZ: Record<FaixaDoPixel, string> = {
  faisca: 'pin-faisca',
  explorador: 'pin-faisca pin-faisca--explorador',
  construtor: 'pin-faisca pin-faisca--explorador pin-faisca--construtor',
  inventor: 'pin-faisca pin-faisca--explorador pin-faisca--construtor pin-faisca--inventor',
  arquiteto:
    'pin-faisca pin-faisca--explorador pin-faisca--construtor pin-faisca--inventor pin-pixel--arquiteto',
  visionario:
    'pin-faisca pin-faisca--explorador pin-faisca--construtor pin-faisca--inventor pin-pixel--arquiteto pin-pixel--visionario',
}

type PainelDoPixel =
  | 'plano'
  | 'conferir'
  | 'contextos'
  | 'comparar'
  | 'decisoes'
  | 'arquivo'
  | 'apoios'
  | 'testar'
  | 'proposta'
  | 'entrega'
  | 'versoes'

/** Os apoios do Visionário que valem no pixel (sem números, graus, original nem atalhos). */
const CHAVES_DO_VISIONARIO: readonly (keyof ApoiosDoVisionario)[] = [
  'zappySoQuandoPedir',
  'ouvir',
  'menosMovimento',
  'tritanopia',
]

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

/** O desenho em pixel na faixa: só monta quando o asset aberto é de pixel. */
export function FaiscaPixelEditor({
  onBack,
  closing,
  band,
}: {
  /** Salva e volta para a galeria (o Voltar do editor comum). `null` numa aula. */
  onBack: (() => void) | null
  closing: boolean
  /** A faixa EXATA (o `EditorScreen` compara pelo nome). */
  band: FaixaDoEditor
}): JSX.Element | null {
  const kind = useEditor((state) => state.asset.kind)
  if (kind !== 'pixel-sprite' && kind !== 'pixel-background') return null
  return <CascaDoPixel onBack={onBack} closing={closing} band={band} />
}

function CascaDoPixel({
  onBack,
  closing,
  band,
}: {
  onBack: (() => void) | null
  closing: boolean
  band: FaixaDoPixel
}): JSX.Element {
  const { editor, session } = useEditorStores()
  const { adapter, gallery } = usePintaApp()
  const { showToast } = useToast()
  const aula = useFaixaNaAula()
  const hostChrome = usePintaHostChrome()
  const askHelp = hostChrome?.askHelp ?? null
  const askGuidance = hostChrome?.askGuidance ?? null
  const asset = useEditor((state) => state.asset) as PixelLayeredAsset
  const savedAsset = useEditor((state) => state.savedAsset)
  const canUndo = useEditor((state) => state.canUndo)
  const canRedo = useEditor((state) => state.canRedo)
  const tool = useSession((state) => state.tool)
  const color = useSession((state) => state.color)
  const brushSize = useSession((state) => state.brushSize)
  const showGrid = useSession((state) => state.showGrid)
  const mirrorX = useSession((state) => state.mirrorX)
  const filled = useSession((state) => state.filled)
  const onion = useSession((state) => state.onion)
  const animationId = useSession((state) => state.animationId)
  const frameIndex = useSession((state) => state.frameIndex)
  const layerId = useSession((state) => state.layerId)
  const { pronto, finishing, festa, fecharFesta } = useProntoDaFaixa()
  const [recado, setRecadoDaTela] = useState<string | null>(null)
  // O recado tem texto da pessoa (`fixa: false`)? Então o Ouvir lê a frase da ferramenta.
  const [recadoFixo, setRecadoFixo] = useState(true)
  const [painel, setPainel] = useState<PainelDoPixel | null>(null)
  const [tocando, setTocando] = useState(false)
  const [tritanopia, setTritanopia] = useState(false)
  const [usando, setUsando] = useState(false)
  const [ocupado, setOcupado] = useState(false)
  // O pedaço escolhido no palco: com ele, girar e espelhar valem só para o pedaço.
  const pedacoRef = useRef<PixelSelectionControl | null>(null)
  const [selecao, setSelecao] = useState<PixelSelectionKind>('none')
  const folhaRef = useRef<HTMLDivElement>(null)
  // Visionário: o Testar (a aba, as confirmações e o "Mostrar por 5 s", só da tela), a dica pedida
  // e os apoios dele. Nada disso vai ao documento.
  const [sub, setSub] = useState<SubDoTestar>('contextos')
  const [preparo, setPreparo] = useState({ topou: false, parar: false })
  const [mostrar, setMostrar] = useState<EstadoDoMostrar>('pronto')
  const esconder = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [dicaAberta, setDicaAberta] = useState(false)
  const [apoiosDoVisionario, setApoiosDoVisionario] = useState({
    zappySoQuandoPedir: true,
    ouvir: true,
    menosMovimento: false,
  })
  const [emDia, setEmDia] = useState(false)
  // O estudo aberto (Começar por aqui): a versão temporária e o nome dele. Nunca na aula.
  const [estudo, setEstudo] = useState<{ id: string; titulo: string } | null>(null)
  const trazerDeVolta = useTrazerDeVolta()

  /** A fala da tela. `fixa: false` = tem texto da pessoa (nunca vai à voz). */
  function setRecado(texto: string | null, fixa = true): void {
    setRecadoDaTela(texto)
    setRecadoFixo(fixa)
  }

  const colors = useMemo(() => resolveAssetPalette(asset), [asset])
  const personagem = asset.kind === 'pixel-sprite'
  const ferramentas = ferramentasDoPixel(band, aula.liberada)
  const ajustes = ajustesDoPixel(band, aula.liberada)
  const temAjuste = (id: AjusteDoPixel) => ajustes.includes(id)
  const idsDasFerramentas = ferramentas.map((item) => item.id).join(',')
  const quadrosMax = quadrosMaxDoPixel(band)
  // O Visionário leva o Arquiteto inteiro por baixo.
  const arquiteto = faixaChega(band, 'arquiteto')
  const visionario = band === 'visionario'
  const trabalho = trabalhoDoVisionario(asset)
  // Na aula, os critérios da parte entram no documento (Proposta e Arquiteto, ids `parte-N`) na
  // primeira gravação da Proposta ou de um teste, como no vetor e no Molda.
  const parteDaAula = visionario && aula.naAula ? aula.proposta?.criterios : undefined
  const assetDaProposta = useMemo(
    () => comCriteriosDaParte(asset, parteDaAula),
    [asset, parteDaAula],
  )
  const fase: FaseDoDesenho = faseDe(trabalho)
  const prototipo = visionario && fase === 'prototipo'
  const cinzas = useMemo(() => cinzasDaPaleta(colors), [colors])
  const ref = { animationId, frameIndex, layerId }
  const desenho = desenhoDoQuadro(asset, ref)

  // O reenvio ao Estúdio depois de salvar: a casca não monta o `EditorTopbar`, onde ele mora. Na
  // aula nunca (o desenho é do bloco, como nas cascas de vetor).
  useStudioResync({
    asset: savedAsset,
    animationId,
    frameIndex,
    gallery,
    send: aula.naAula ? undefined : adapter.resyncToStudio,
    onFailure: (message) => showToast(message ?? COPY.editor.studioSyncFailed),
  })

  // A Faísca pinta com o "Lápis grosso" (a régua da sessão vai de 1 a 3).
  const armado = useRef(false)
  useLayoutEffect(() => {
    if (armado.current) return
    armado.current = true
    if (band === 'faisca') session.getState().setBrushSize(FAISCA_PIXEL_GROSSURA)
  }, [band, session])

  // A ferramenta na mão está sempre no trilho: uma que a faixa não tem (ou que a aula não
  // liberou) volta para a primeira do trilho.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `idsDasFerramentas` resume a lista
  useEffect(() => {
    const primeira = ferramentas[0]
    if (primeira && !ferramentas.some((item) => item.id === tool))
      session.getState().setTool(primeira.id as PintaSessionTool)
  }, [tool, idsDasFerramentas, session])

  // A folha inteira à vista: o maior degrau de zoom em que o desenho cabe no palco.
  useLayoutEffect(() => {
    const folha = folhaRef.current
    if (!folha) return
    const largura = desenho?.width ?? 0
    const altura = desenho?.height ?? 0
    function caber(): void {
      if (!folha || !largura || !altura) return
      const w = folha.clientWidth - 32
      const h = folha.clientHeight - 32
      if (w <= 0 || h <= 0) return
      const cabem = ZOOM_LEVELS.filter((nivel) => largura * nivel <= w && altura * nivel <= h)
      session.getState().setZoom(cabem.length ? Math.max(...cabem) : Math.min(...ZOOM_LEVELS))
    }
    caber()
    if (typeof ResizeObserver === 'undefined') return
    const observador = new ResizeObserver(caber)
    observador.observe(folha)
    return () => observador.disconnect()
  }, [desenho?.width, desenho?.height, session])

  // As letras do dicionário comum, só das ferramentas que aparecem. A lista muda só quando os ids
  // mudam (`idsDasFerramentas`); sem o memo o atalho se registraria de novo a cada render.
  const atalhos = useMemo(
    () =>
      toolShortcutMap(
        idsDasFerramentas
          .split(',')
          .filter(Boolean)
          .map((id) => ({
            id: id as PixelToolDaFaixa['id'],
            shortcut: PINTA_PIXEL_TOOL_NAMES[id as PixelToolDaFaixa['id']].tecla,
          })),
      ),
    [idsDasFerramentas],
  )
  useToolShortcuts(atalhos, (id) => escolherFerramenta(id))

  function escolherFerramenta(id: PixelToolDaFaixa['id']): void {
    session.getState().setTool(id as PintaSessionTool)
    setRecado(null)
  }

  function escolherCor(index: number): void {
    const s = session.getState()
    s.setColor(index)
    // Com a Borracha ou o Pegar cor na mão, a cor nova pede o Lápis (se ele estiver no trilho).
    if ((s.tool === 'eraser' || s.tool === 'picker') && ferramentas.some((f) => f.id === 'pencil'))
      s.setTool('pencil')
    setRecado(P.falaCor)
  }

  /**
   * Espelhar ou girar: com um pedaço escolhido, SÓ o pedaço (levantado, como o espelhar da barra do
   * palco; assenta num commit ao sair do Escolher ou tocar fora). Sem pedaço, o QUADRO inteiro
   * (todas as camadas juntas), num commit.
   */
  function girarOuEspelhar(op: 'flipH' | 'flipV' | 'rotate'): void {
    const pedaco = pedacoRef.current
    if (selecao !== 'none' && pedaco) {
      const resultado = op === 'rotate' ? pedaco.rotate() : pedaco.flip(op === 'flipH' ? 'h' : 'v')
      if (resultado === 'ok') {
        setRecado(op === 'rotate' ? P.falaGirouPedaco : P.falaEspelhouPedaco)
        return
      }
      if (resultado === 'travada') {
        setRecado(P.pedacoTravado)
        return
      }
      if (resultado === 'naoCabe') {
        setRecado(P.pedacoNaoCabe)
        return
      }
    }
    const state = editor.getState()
    const atual = state.asset
    if (!isPixelLayeredKind(atual)) return
    if (hasLockedLayer(atual)) {
      setRecado(P.giroTravado)
      return
    }
    const transform = op === 'flipH' ? flipHorizontal : op === 'flipV' ? flipVertical : rotate90
    const next = withActiveCels(atual, ref, transform)
    if (next !== atual && state.commit(next))
      setRecado(op === 'rotate' ? P.falaGirou : P.falaEspelhou)
  }

  function trocarPainel(next: PainelDoPixel): void {
    setPainel((atual) => (atual === next ? null : next))
  }

  /**
   * "Usar no jogo" (Arquiteto), como o Inventor faz: só com as três conferências do Conferir no
   * jogo em dia; grava (flush) e manda pelo `sendToStudio` do host. O botão só existe fora da aula,
   * com `projectRef` e `sendToStudio`.
   */
  async function usarNoJogo(): Promise<void> {
    if (usando) return
    const atual = editor.getState().asset
    if (!isPixelLayeredKind(atual)) return
    const agora = await impressaoDoPixel(atual)
    const faltam = INVENTOR_CHECK_IDS.filter(
      (id) => inventorCheckState(atual.checks, id, agora) !== 'conferido',
    )
    if (faltam.length > 0) {
      const nomes = faltam.map((id) => COPY.inventor.faltaNomes[id])
      setRecado(
        COPY.inventor.falta(
          nomes.length < 2 ? nomes.join('') : `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}`,
        ),
      )
      return
    }
    if (!adapter.sendToStudio || !atual.projectRef) {
      setRecado(COPY.inventor.semJogo)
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
      setRecado(COPY.inventor.foiParaOJogo)
    } catch {
      showToast(COPY.sendToStudio.error)
    } finally {
      setUsando(false)
    }
  }

  /** O `.pinta.json` editável (o mesmo caminho do Arquivo do Inventor). */
  async function baixarEditavel(): Promise<void> {
    if (ocupado) return
    setOcupado(true)
    try {
      const atual = editor.getState().asset
      const { workshopAssetBundleToJson } = await import('../../../../export/workshopDocument')
      const result = await workshopAssetBundleToJson(atual, gallery.getState().assets)
      if (!result.ok) {
        showToast(COPY.exportDialog.editableFailed)
        return
      }
      triggerDownload(
        new Blob([result.json], { type: 'application/json' }),
        `${atual.name}.pinta.json`,
      )
      // Sem o nome do desenho (texto da criança): a fala vai ao Ouvir.
      setRecado(P.falaBaixado)
    } catch {
      showToast(COPY.exportDialog.editableFailed)
    } finally {
      setOcupado(false)
    }
  }

  /** O PNG do quadro de agora (as camadas visíveis achatadas, 1:1). */
  function exportarImagem(): void {
    if (ocupado) return
    const atual = editor.getState().asset
    if (!isPixelLayeredKind(atual)) return
    try {
      const quadro = desenhoDoQuadro(atual, ref)
      const dataUrl = quadro ? bitmapToPngDataUrl(quadro, resolveAssetPalette(atual)) : null
      const blob = dataUrl ? dataUrlToBlob(dataUrl) : null
      if (!quadro || !blob) {
        showToast(COPY.toast.downloadError)
        return
      }
      triggerDownload(blob, `${atual.name}.png`)
      try {
        adapter.onImageExported?.({ id: atual.id, name: atual.name }, 'png')
      } catch {
        // O registro na conta é um extra: a imagem já foi baixada.
      }
      setRecado(P.falaImagem(COPY.inventor.dimensao(quadro.width, quadro.height)))
    } catch {
      showToast(COPY.toast.downloadError)
    }
  }

  // ── Visionário ─────────────────────────────────────────────────────────────

  /** Um commit do documento (um Desfazer). O mesmo desenho não vira entrada. */
  function commitDoc(next: PixelLayeredAsset): boolean {
    const state = editor.getState()
    if (next === state.asset) return false
    return state.commit(next)
  }

  function atual(): PixelLayeredAsset | null {
    const agora = editor.getState().asset
    return isPixelLayeredKind(agora) ? agora : null
  }

  const proposta = propostaDe(trabalho)
  const testes = trabalho.testes ?? []
  const resumo = resumoDosTestes(testes)
  // Na aula, os critérios da parte também entram no documento (`parte-N`): um nome aparece uma vez.
  const nomesDosCriterios = [
    ...new Set([
      ...(aula.proposta?.criterios ?? []),
      ...proposta.criterios.map((item) => item.nome),
    ]),
  ]
  const subs: readonly SubDoTestar[] =
    aula.naAula && !aula.proposta?.pedirTeste
      ? ['contextos', 'custo']
      : ['contextos', 'pessoas', 'custo']

  /**
   * Protótipo | Arte final, num commit. Para a arte, guarda a versão "Protótipo" e escreve
   * `fase`/`prototipoVersao` juntos (como o `passarParaArte` do vetor); de volta, só a fase.
   */
  function trocarFase(proxima: FaseDoDesenho): void {
    const agora = atual()
    if (!agora || proxima === fase) return
    if (proxima === 'arte') {
      const feito = passarParaArteNoPixel(agora, { now: Date.now(), id: newId() })
      if (!feito || !commitDoc(feito)) {
        setRecado(V.prototipoNaoCoube)
        return
      }
      setRecado(P.falaArte)
      return
    }
    if (commitDoc(voltarAoPrototipo(agora))) setRecado(V.voltouAoPrototipo)
  }

  /** Depois de trocar o desenho por um retrato: o quadro, a animação e a camada existem. */
  function ajustarSessao(next: PixelLayeredAsset): void {
    const s = session.getState()
    if (next.kind === 'pixel-sprite' && !next.animations.some((a) => a.id === s.animationId)) {
      const primeira = next.animations[0]
      if (primeira) s.selectAnimation(primeira.id)
    }
    if (s.layerId !== null && !next.layers.some((layer) => layer.id === s.layerId))
      s.selectLayer(null)
    s.selectFrame(0)
  }

  // ── Versões (dentro do desenho) e estudos ─────────────────────────────────

  function guardarVersao(nome: string, porque: string): boolean {
    const limpo = nome.trim()
    if (!limpo) {
      setRecado(COPY.inventor.versaoSemNome)
      return false
    }
    const agora = atual()
    if (!agora) return false
    const next = savePixelVersion(agora, { name: limpo, now: Date.now(), id: newId(), why: porque })
    if (!next) {
      setRecado(COPY.inventor.versaoGrande)
      return false
    }
    if (!commitDoc(next)) return false
    // O nome é texto da pessoa: a frase não vai à voz.
    setRecado(COPY.inventor.versaoGuardada(limpo), false)
    return true
  }

  function voltarAVersao(id: string): void {
    const agora = atual()
    if (!agora) return
    const nome = agora.versions?.find((versao) => versao.id === id)?.name ?? ''
    const next = restorePixelVersion(agora, id, { now: Date.now(), newId: newId() })
    if (!next || !commitDoc(next)) {
      setRecado(COPY.inventor.naoVoltou)
      return
    }
    ajustarSessao(next)
    setPainel(null)
    setRecado(COPY.inventor.voltou(nome), false)
  }

  /** Abrir um estudo: uma versão temporária guarda o desenho de agora (um commit). */
  function abrirUmEstudo(titulo: string): boolean {
    if (aula.naAula || estudo) return false
    const agora = atual()
    const id = newId()
    const next = agora ? abrirEstudoNoPixel(agora, titulo, { now: Date.now(), id }) : null
    if (!next || !commitDoc(next)) {
      setRecado(A.estudoNaoAbriu)
      return false
    }
    setEstudo({ id, titulo })
    return true
  }

  /** "Voltar ao desenho": o desenho volta e o estudo fica em Versões com o nome dele. */
  function sairDoEstudoAgora(): void {
    if (!estudo) return
    const agora = atual()
    const next = agora
      ? sairDoEstudoNoPixel(agora, estudo.id, estudo.titulo, { now: Date.now(), newId: newId() })
      : null
    setEstudo(null)
    if (!next || !commitDoc(next)) {
      setRecado(COPY.inventor.naoVoltou)
      return
    }
    ajustarSessao(next)
    setRecado(A.estudoSaiu)
  }

  // No protótipo a cor na mão é uma das cinzas (a paleta mostrada).
  useEffect(() => {
    const primeira = cinzas[0]
    if (!prototipo || primeira === undefined || cinzas.includes(color)) return
    session.getState().setColor(primeira)
  }, [prototipo, cinzas, color, session])

  function abrirTestar(proxima: SubDoTestar): void {
    setSub(subs.includes(proxima) ? proxima : 'contextos')
    setPainel('testar')
    setRecado(V.subFala[subs.includes(proxima) ? proxima : 'contextos'])
  }

  function mostrarAgora(): void {
    if (!preparo.topou || !preparo.parar) {
      setRecado(V.mostrarAntes)
      return
    }
    if (mostrar === 'mostrando') return
    if (esconder.current) clearTimeout(esconder.current)
    setMostrar('mostrando')
    setRecado(V.mostrando)
    esconder.current = setTimeout(() => {
      esconder.current = null
      setMostrar('escondido')
      setRecado(V.escondido)
    }, MOSTRAR_POR.ms)
  }
  useEffect(
    () => () => {
      if (esconder.current) clearTimeout(esconder.current)
    },
    [],
  )

  function guardarIntencao(texto: string): void {
    const agora = atual()
    if (agora && commitDoc(comIntencao(agora, agora.id, texto))) setRecado(V.intencaoGuardada)
  }

  function virarDecisao(): void {
    const agora = atual()
    if (!agora) return
    if (testes.length === 0) {
      setRecado(V.viraDecisaoSemTestes)
      return
    }
    const next = decisaoDosTestes(agora, resumo, new Date().toISOString())
    if (!next) {
      setRecado(V.viraDecisaoSemCriterio)
      return
    }
    if (!commitDoc(next)) return
    setPainel('decisoes')
    setRecado(V.virouDecisao)
  }

  /** Um critério novo vai para a Proposta (e para os Contextos e o Comparar), num commit. */
  function criterioNovo(nome: string): boolean {
    const agora = atual()
    const next = agora
      ? novoCriterioNaProposta(comCriteriosDaParte(agora, parteDaAula), nome, null)
      : null
    if (!next) {
      setRecado(nome.trim() ? V.criteriosCheios : V.criterioSemNome)
      return false
    }
    return commitDoc(next)
  }

  // A Entrega libera o "Usar no jogo" com as três conferências do Conferir no jogo em dia.
  useEffect(() => {
    if (!visionario || painel !== 'entrega') return
    let vivo = true
    void impressaoDoPixel(asset).then((agora) => {
      if (vivo)
        setEmDia(
          INVENTOR_CHECK_IDS.every(
            (id) => inventorCheckState(asset.checks, id, agora) === 'conferido',
          ),
        )
    })
    return () => {
      vivo = false
    }
  }, [visionario, painel, asset])

  const apoiosVisionario: ApoiosDoVisionario = {
    ...apoiosDoVisionario,
    tritanopia,
    numeros: false,
    graus: false,
    original: false,
    atalhos: false,
  }

  const ativo = activeBitmapOf(asset, ref)
  const comPedaco = selecao !== 'none'
  // O quadro do personagem não quadrado não gira; o pedaço escolhido gira (preso no quadro).
  const podeGirar = ativo !== null && (comPedaco || !personagem || ativo.width === ativo.height)
  const podeUsar =
    arquiteto && !aula.naAula && !!adapter.sendToStudio && asset.projectRef !== undefined
  const podeBaixar = arquiteto && aula.podeExportar
  const ferramenta = ferramentas.find((item) => item.id === tool) ?? null
  const falaDaFerramenta = ferramenta
    ? P.fala[ferramenta.id]
    : ((ferramentas[0] && P.fala[ferramentas[0].id]) ?? '')
  const fala = recado ?? falaDaFerramenta
  // A voz só lê frase da plataforma: com texto da pessoa no recado, lê a da ferramenta.
  const falaDoOuvir = recado !== null && !recadoFixo ? falaDaFerramenta : fala
  const nomes = arquiteto ? nomesDasCores(asset) : null
  const corAtual = colors[color] || null
  const zappyNoRodape = faixaChega(band, 'inventor')
  const pill = (id: PainelDoPixel, rotulo: string) => (
    <button
      type="button"
      className="pin-construtor-pilula"
      aria-expanded={painel === id}
      onClick={() => trocarPainel(id)}
    >
      {rotulo}
    </button>
  )

  const carta = (() => {
    const partes: JSX.Element[] = []
    if (band !== 'faisca' && COM_GROSSURA.has(tool)) {
      partes.push(
        <fieldset key="grossura" className="pin-pixel-segmentos" aria-label={P.grossura}>
          {[1, 2, 3].map((size) => (
            <button
              key={size}
              type="button"
              className="pin-construtor-mini"
              aria-pressed={brushSize === size}
              onClick={() => session.getState().setBrushSize(size)}
            >
              <span
                aria-hidden="true"
                className="pin-pixel-ponto"
                style={{ width: size * 5 + 4, height: size * 5 + 4 }}
              />
              {P.grossuras[size]}
            </button>
          ))}
        </fieldset>,
      )
    }
    if ((tool === 'rect' || tool === 'ellipse') && temAjuste('filled')) {
      partes.push(
        <button
          key="cheia"
          type="button"
          className="pin-construtor-mini"
          aria-pressed={filled}
          onClick={() => session.getState().toggleFilled()}
        >
          <PaintRoller aria-hidden="true" className="size-5" />
          {P.cheia}
        </button>,
      )
    }
    if (tool === 'select') {
      partes.push(
        <p key="dica" className="pin-construtor-dica pin-pixel-dica">
          {P.escolherDica}
        </p>,
      )
      if (temAjuste('flipH') || temAjuste('flipV') || temAjuste('rotate'))
        partes.push(
          <p key="giros-dica" className="pin-construtor-dica pin-pixel-dica">
            {P.girosDica}
          </p>,
        )
      const giros = (
        [
          { id: 'flipH', rotulo: P.espelharLado, icon: FlipHorizontal2 },
          { id: 'flipV', rotulo: P.espelharCima, icon: FlipVertical2 },
          { id: 'rotate', rotulo: P.girar, icon: RotateCw },
        ] as const
      ).filter((item) => temAjuste(item.id))
      if (giros.length)
        partes.push(
          <fieldset
            key="giros"
            className="pin-pixel-segmentos"
            aria-label={comPedaco ? P.girosPedaco : P.giros}
            // Tocar aqui não desfaz a escolha do pedaço (o palco carimbaria antes do clique):
            // o atributo é o `PIXEL_KEEP_SELECTION_ATTR` do `PixelCanvas`.
            data-pin-mantem-selecao=""
          >
            {giros.map((item) => (
              <button
                key={item.id}
                type="button"
                className="pin-construtor-mini"
                disabled={item.id === 'rotate' && !podeGirar}
                onClick={() => girarOuEspelhar(item.id)}
              >
                <item.icon aria-hidden="true" className="size-5" />
                {item.rotulo}
              </button>
            ))}
          </fieldset>,
        )
    }
    return partes.length ? (
      <div className="pin-faisca-carta pin-pixel-carta" data-pin-carta={tool}>
        {partes}
      </div>
    ) : null
  })()

  const zappy = zappyNoRodape ? null : <FaiscaZappyFala texto={fala} compacto={band !== 'faisca'} />
  // A dica pedida no rodapé do Visionário: a do painel aberto (frases fixas da plataforma).
  const dicaDoVisionario =
    painel === 'testar'
      ? V.dicas.testar
      : painel === 'comparar'
        ? V.dicas.comparar
        : V.dicas.desenhar

  return (
    <div
      className={`${RAIZ[band]} pin-pixel flex min-h-0 flex-1 flex-col`}
      data-pin-faisca=""
      data-pin-pixel=""
      data-pin-faixa={band}
      style={proporcaoDaFolha(desenho?.width ?? 1, desenho?.height ?? 1, 32)}
    >
      <header className="pin-faisca-barra">
        {onBack ? (
          <button
            type="button"
            className="pin-faisca-ib"
            aria-label={COPY.faisca.back}
            disabled={closing}
            aria-busy={closing}
            onClick={onBack}
          >
            <IconeVoltar />
          </button>
        ) : null}
        <span className="pin-faisca-miniatura pin-pixel-miniatura" aria-hidden="true">
          <PixelImagem
            face={asset.kind === 'pixel-sprite' ? asset.carinha : undefined}
            bitmap={desenho}
            colors={colors}
          />
        </span>
        <span className="pin-faisca-nome">
          <span className="pin-faisca-nome__texto" title={asset.name}>
            {asset.name}
          </span>
          <SeloGuardado />
        </span>
        <CarinhasButton />
        <span className="pin-faisca-espaco" />
        <button
          type="button"
          className="pin-faisca-ib"
          aria-label={COPY.faisca.undo}
          disabled={!canUndo}
          onClick={() => editor.getState().undo()}
        >
          <IconeDesfazer />
        </button>
        {band !== 'faisca' ? (
          <button
            type="button"
            className="pin-faisca-ib"
            aria-label={COPY.explorador.redo}
            disabled={!canRedo}
            onClick={() => editor.getState().redo()}
          >
            <IconeRefazer />
          </button>
        ) : null}
        <span className="pin-faisca-divisoria" aria-hidden="true" />
        {visionario ? pill('proposta', V.paineis.proposta) : null}
        {faixaChega(band, 'construtor') ? pill('plano', P.plano) : null}
        {faixaChega(band, 'inventor') ? pill('conferir', P.conferir) : null}
        {arquiteto && !visionario ? pill('contextos', P.contextos) : null}
        {visionario ? pill('testar', P.testar) : null}
        {arquiteto ? pill('comparar', P.comparar) : null}
        {arquiteto ? pill('decisoes', P.decisoes) : null}
        {visionario ? pill('versoes', V.paineis.versoes) : null}
        {podeBaixar && !visionario ? pill('arquivo', P.arquivo) : null}
        {visionario ? pill('entrega', V.paineis.entrega) : null}
        {arquiteto ? (
          <button
            type="button"
            className="pin-construtor-pilula"
            aria-expanded={painel === 'apoios'}
            onClick={() => trocarPainel('apoios')}
          >
            {P.apoios}
          </button>
        ) : (
          <FaiscaApoios />
        )}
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
      </header>
      <div className="pin-faisca-linha pin-pixel-linha">
        <nav aria-label={P.ferramentas} className="pin-faisca-trilho">
          {ferramentas.map((item) => {
            const visual = VISUAL[item.id]
            const Icone = visual.icon
            return (
              <button
                key={item.id}
                type="button"
                className="pin-faisca-inst"
                aria-pressed={tool === item.id}
                aria-keyshortcuts={item.tecla}
                title={`${item.nome} (${item.tecla})`}
                onClick={() => escolherFerramenta(item.id)}
              >
                <span
                  className="pin-faisca-lad"
                  style={{ background: visual.tile, color: visual.ink }}
                >
                  <Icone aria-hidden="true" />
                </span>
                {item.nome}
                {band === 'faisca' ? null : (
                  <span className="pin-pixel-tecla" aria-hidden="true">
                    {item.tecla}
                  </span>
                )}
              </button>
            )
          })}
          {temAjuste('grid') || temAjuste('mirror') ? (
            <fieldset className="pin-pixel-ajustes" aria-label={P.ajustes}>
              {temAjuste('grid') ? (
                <button
                  type="button"
                  className="pin-faisca-inst pin-pixel-ajuste"
                  aria-pressed={showGrid}
                  onClick={() => {
                    session.getState().toggleGrid()
                    setRecado(P.falaGrade(!showGrid))
                  }}
                >
                  <Grid3x3 aria-hidden="true" />
                  {P.grade}
                </button>
              ) : null}
              {temAjuste('mirror') ? (
                <button
                  type="button"
                  className="pin-faisca-inst pin-pixel-ajuste"
                  aria-pressed={mirrorX}
                  onClick={() => {
                    session.getState().toggleMirror()
                    setRecado(P.falaEspelho(!mirrorX))
                  }}
                >
                  <FlipHorizontal aria-hidden="true" />
                  {P.espelho}
                </button>
              ) : null}
            </fieldset>
          ) : null}
        </nav>
        <div className="pin-faisca-centro">
          <div className="pin-faisca-opcoes">{carta}</div>
          {estudo ? (
            <div className="pin-arquiteto-estudo" role="status">
              <span>{A.estudoFaixa(estudo.titulo)}</span>
              <button type="button" className="pin-construtor-mini" onClick={sairDoEstudoAgora}>
                {A.voltarAoDesenho}
              </button>
            </div>
          ) : null}
          <div ref={folhaRef} className="pin-faisca-folha pin-pixel-folha">
            <PixelCanvas control={pedacoRef} onSelectionChange={setSelecao} />
            {tocando ? <PixelTocador /> : null}
          </div>
          {personagem && quadrosMax > 0 ? (
            <PixelQuadros
              max={quadrosMax}
              seda={faixaChega(band, 'inventor')}
              tocando={tocando}
              onTocando={setTocando}
              onFala={setRecado}
            />
          ) : null}
        </div>
        <aside className="pin-faisca-lado">
          {visionario ? (
            <FaseDoDesenhoBloco
              fase={fase}
              criterios={nomesDosCriterios}
              resumo={resumo}
              onFase={trocarFase}
              onVerTestes={() => abrirTestar('pessoas')}
            />
          ) : null}
          <fieldset aria-label={P.cores} className="pin-faisca-cores">
            {band !== 'faisca' ? <legend className="pin-faisca-rotulo">{P.cores}</legend> : null}
            {(prototipo ? cinzas : coresDaFaixa(colors, band)).map((index) => {
              const hex = colors[index] ?? ''
              const nome = nomes?.get(hex.toLowerCase()) ?? colorNameFor(hex)
              return (
                <button
                  key={index}
                  type="button"
                  className="pin-faisca-cor"
                  aria-label={nome}
                  aria-pressed={color === index}
                  style={{ background: hex }}
                  onClick={() => escolherCor(index)}
                />
              )
            })}
          </fieldset>
          {prototipo ? <p className="pin-construtor-dica">{P.cinzasNota}</p> : null}
          {arquiteto ? <CorComNome asset={asset} hex={corAtual} onFala={setRecado} /> : null}
          {faixaChega(band, 'construtor') ? <PixelCamadas onFala={setRecado} /> : null}
          {arquiteto && personagem ? <PixelEstados onFala={setRecado} /> : null}
          {visionario && asset.kind === 'pixel-sprite' ? (
            <IntencaoDoEstado asset={asset} onCommit={commitDoc} onFala={setRecado} />
          ) : null}
          {zappy}
        </aside>
        {painel === 'plano' ? (
          <PainelPlanoDoPixel asset={asset} onFala={setRecado} onFechar={() => setPainel(null)} />
        ) : null}
        {painel === 'conferir' ? (
          <PainelConferirDoPixel
            asset={asset}
            bitmap={desenho}
            colors={colors}
            usando={usando}
            {...(podeUsar ? { onUsar: () => void usarNoJogo() } : {})}
            onFala={setRecado}
            onFechar={() => setPainel(null)}
          />
        ) : null}
        {painel === 'contextos' ? (
          <PainelContextos
            asset={asset}
            bitmap={desenho}
            colors={colors}
            tritanopia={tritanopia}
            onFala={setRecado}
            onFechar={() => setPainel(null)}
          />
        ) : null}
        {painel === 'comparar' ? (
          <PainelComparar
            asset={asset}
            bitmap={desenho}
            colors={colors}
            quadro={ref}
            onFala={setRecado}
            onFechar={() => setPainel(null)}
          />
        ) : null}
        {painel === 'arquivo' && podeBaixar && !visionario ? (
          <PainelArquivoDoPixel
            asset={asset}
            dimensao={COPY.inventor.dimensao(desenho?.width ?? 0, desenho?.height ?? 0)}
            ocupado={ocupado}
            onBaixar={() => void baixarEditavel()}
            onImagem={exportarImagem}
            onFechar={() => setPainel(null)}
          />
        ) : null}
        {painel === 'decisoes' ? (
          <PainelDecisoes asset={asset} onFala={setRecado} onFechar={() => setPainel(null)} />
        ) : null}
        {painel === 'testar' && visionario ? (
          <PainelTestarDoPixel
            asset={asset}
            bitmap={desenho}
            colors={colors}
            tritanopia={tritanopia}
            sub={sub}
            subs={subs}
            onSub={(proxima) => {
              setSub(proxima)
              setRecado(V.subFala[proxima])
            }}
            pessoas={{
              intencao: trabalho.intencoes?.[asset.id] ?? '',
              preparo,
              mostrar,
              menosMovimento: apoiosDoVisionario.menosMovimento,
              onPreparo: (id) => setPreparo((agora) => ({ ...agora, [id]: !agora[id] })),
              onMostrar: mostrarAgora,
              onIntencao: guardarIntencao,
              onVirarDecisao: virarDecisao,
              asset: assetDaProposta,
            }}
            meta={metaDePeso(nomesDosCriterios)?.bytes ?? null}
            onCommit={commitDoc}
            onFala={setRecado}
            onFechar={() => setPainel(null)}
          />
        ) : null}
        {painel === 'proposta' && visionario ? (
          <PainelProposta
            asset={assetDaProposta}
            daAula={aula.naAula ? aula.proposta : undefined}
            onCommit={commitDoc}
            onFala={setRecado}
            onFechar={() => setPainel(null)}
          />
        ) : null}
        {painel === 'versoes' && visionario ? (
          <PainelVersoesDoPixel
            versoes={asset.versions ?? []}
            agora={Date.now()}
            onGuardar={guardarVersao}
            onVoltar={voltarAVersao}
            onFechar={() => setPainel(null)}
            nota={<p className="pin-construtor-dica">{V.versoesNota}</p>}
          />
        ) : null}
        {painel === 'entrega' && visionario ? (
          <PainelEntrega
            asset={asset}
            publico={aula.proposta?.publico || proposta.publico}
            comoUsar={
              asset.kind === 'pixel-sprite'
                ? V.comoUsarTexto(
                    COPY.inventor.dimensao(desenho?.width ?? 0, desenho?.height ?? 0),
                    estadosEmPalavras(asset.animations.map((item) => item.name)),
                    asset.animations[0]?.fps ?? null,
                  )
                : V.comoUsarTexto(
                    COPY.inventor.dimensao(desenho?.width ?? 0, desenho?.height ?? 0),
                    '',
                    null,
                  )
            }
            tamanho={(() => {
              const peso = pesoDoPixel(asset)
              return peso === null ? '?' : kbEmTexto(peso)
            })()}
            dimensao={COPY.inventor.dimensao(desenho?.width ?? 0, desenho?.height ?? 0)}
            ocupado={ocupado}
            // Na aula: sem arquivos sem exportar; nunca o "Usar no jogo".
            {...(aula.podeExportar
              ? { onBaixar: () => void baixarEditavel(), onImagem: exportarImagem }
              : {})}
            {...(podeUsar
              ? { usar: { liberado: emDia, usando, onUsar: () => void usarNoJogo() } }
              : {})}
            // Fora da aula: o "Trazer de volta" da galeria (na aula trocaria o desenho do bloco).
            {...(aula.naAula ? {} : { onTrazer: (file: File) => void trazerDeVolta(file) })}
            onCommit={commitDoc}
            onFala={setRecado}
            onFechar={() => setPainel(null)}
          />
        ) : null}
        {painel === 'apoios' && visionario ? (
          <PainelApoiosDoVisionario
            asset={asset}
            apoios={apoiosVisionario}
            askHelp={askHelp}
            askGuidance={askGuidance}
            chaves={CHAVES_DO_VISIONARIO}
            // Começar por aqui: estudos numa versão temporária. Nunca na aula.
            {...(aula.naAula
              ? {}
              : {
                  onEstudo: (nome: string) => {
                    if (abrirUmEstudo(nome)) {
                      setPainel(null)
                      setRecado(A.estudoAberto)
                    }
                  },
                })}
            onDesafio={(nome) => {
              if (criterioNovo(nome)) setRecado(V.desafioEntrou)
            }}
            onTrocar={(id) => {
              if (id === 'tritanopia') {
                setTritanopia((ligada) => !ligada)
                return
              }
              if (id !== 'zappySoQuandoPedir' && id !== 'ouvir' && id !== 'menosMovimento') return
              if (id === 'zappySoQuandoPedir') setDicaAberta(false)
              const chave = id
              setApoiosDoVisionario((agora) => ({ ...agora, [chave]: !agora[chave] }))
            }}
            onCommit={commitDoc}
            onFala={setRecado}
            onFechar={() => setPainel(null)}
          >
            {personagem ? (
              <button
                type="button"
                role="switch"
                aria-checked={onion}
                className="pin-construtor-apoio"
                onClick={() => session.getState().toggleOnion()}
              >
                <span className="pin-construtor-apoio__texto">
                  <b>{P.apoioSeda.nome}</b>
                  <span>{P.apoioSeda.texto}</span>
                </span>
                <span className="pin-construtor-chave" aria-hidden="true" />
              </button>
            ) : null}
          </PainelApoiosDoVisionario>
        ) : null}
        {painel === 'apoios' && !visionario ? (
          <PainelApoiosDoArquiteto
            tritanopia={tritanopia}
            seda={personagem ? onion : null}
            onTritanopia={() => setTritanopia((ligada) => !ligada)}
            onSeda={() => session.getState().toggleOnion()}
            onFechar={() => setPainel(null)}
          />
        ) : null}
      </div>
      {visionario && apoiosDoVisionario.zappySoQuandoPedir ? (
        // O Visionário: a linha de estado e o Zappy só com "Pedir uma dica" (frase da plataforma).
        <footer
          className="pin-pixel-rodape pin-visionario-rodape"
          data-zappy={dicaAberta ? '' : undefined}
        >
          {dicaAberta ? (
            <img src={FAISCA_ZAPPY_SRC} alt={COPY.faisca.zappy} width={40} height={40} />
          ) : null}
          <p role="status">{dicaAberta ? dicaDoVisionario : fala}</p>
          {apoiosDoVisionario.ouvir ? (
            <FaiscaOuvir texto={dicaAberta ? dicaDoVisionario : falaDoOuvir} compacto />
          ) : null}
          <button
            type="button"
            className="pin-construtor-mini pin-visionario-dica"
            aria-pressed={dicaAberta}
            onClick={() => setDicaAberta(!dicaAberta)}
          >
            {dicaAberta ? V.fecharDica : V.pedirDica}
          </button>
        </footer>
      ) : zappyNoRodape ? (
        <footer className="pin-pixel-rodape">
          <img src={FAISCA_ZAPPY_SRC} alt={COPY.faisca.zappy} width={40} height={40} />
          <p aria-live="polite">{fala}</p>
          <FaiscaOuvir texto={falaDoOuvir} compacto />
        </footer>
      ) : null}
      {/* A festa é a das cascas de vetor (`ProntoDaFaixa`), com o desenho de pixel no lugar. */}
      <Festa
        open={festa}
        onClose={fecharFesta}
        onGallery={
          onBack && !aula.naAula
            ? () => {
                fecharFesta()
                onBack()
              }
            : null
        }
        obra={<PixelImagem bitmap={desenho} colors={colors} />}
        obraClassName="pin-pixel-festa"
        fala={aula.naAula && aula.aoTerminar ? P.festaAula : COPY.faisca.festaFala}
      />
    </div>
  )
}
