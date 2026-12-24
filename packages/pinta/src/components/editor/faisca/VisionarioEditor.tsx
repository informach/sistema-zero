/**
 * O Pinta do Visionário (18/12/2026, prancha 3 do canvas "Pinta e Molda para o Visionário"): a tela
 * do personagem e do cenário VETORIAIS da faixa de 15 a 17 anos. O `FaiscaVectorEditor` a monta com
 * `band="visionario"`; o `EditorScreen` só escolhe a faixa com `VISIONARIO_FORMATO.grava` (e o do
 * Arquiteto e do Inventor), só em `vector-sprite`/`vector-background`; no bloco de aula, só com
 * `FAIXA_NA_AULA.liga` (o modo aula: `useFaixaNaAula`, com o "Pronto!" que envia o bloco).
 *
 * O Visionário é o Arquiteto com as partes dele por cima. De cima para baixo, como a prancha:
 * - a barra: Voltar, miniatura, nome, "Guardado" e o projeto (objetivo e público), Desfazer,
 *   Refazer, os painéis Proposta | Decisões | Versões | Entrega | Apoios (um por vez, Esc fecha),
 *   "Como fazer" (`hostChrome.askHelp`) e, na aula, "Pronto!";
 * - o trilho com TODAS as ferramentas em grupos (Escolher, Desenhar, Cor, Combinar), nomes e letras
 *   de `PINTA_VECTOR_TOOL_NAMES`; Polígono e Estrela novos, com a carta "Nova nesta faixa"
 *   (`sz:pinta:visionario:usadas`);
 * - as tarefas Desenhar (Protótipo | Arte final) | Comparar | Testar (Contextos, Pessoas, Custo) |
 *   Estados e a coluna de cada uma;
 * - o rodapé: a linha de estado; o Zappy só com "Pedir uma dica" (o apoio desligado volta ao rodapé
 *   do Arquiteto). Texto da pessoa nunca vai ao `renderPlatformListen`.
 *
 * Por baixo é o MESMO editor vetorial (`VectorEditorScope` + `VectorStage`): mesmo documento, mesmo
 * desfazer, mesmo salvamento. Tudo que muda o documento é UM commit. O trabalho mora no documento:
 * `arquiteto` (critérios, comparação, decisões, referências, cores, setas) e `visionario`.
 */
import type { ArquitetoContexto, ArquitetoNota } from '@sistemazero/core/creations/arquiteto-work'
import { resumoDosTestes } from '@sistemazero/core/creations/visionario-work'
import { type JSX, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { COPY } from '../../../core/copy'
import { newId } from '../../../core/id'
import { snapshotVectorAsset } from '../../../core/vectorVersions'
import type { PathfinderOp } from '../../../vector/pathfinder'
import { usePintaApp } from '../../appContext'
import { isPlainClick, usePintaHostChrome } from '../../hostChrome'
import { useToast } from '../../ui/Toast'
import { CarinhasButton } from '../Carinhas'
import { useEditor, useEditorStores, useSession } from '../editorContext'
import { useStudioResync } from '../useStudioResync'
import { useVectorEditor } from '../vector/VectorEditorScope'
import { VectorStage } from '../vector/VectorStage'
import { PainelAtalhosDoArquiteto, PainelDecisoes } from './ArquitetoPaineis'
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
  abrirEstudo,
  CONTEXTOS_DO_PALCO,
  comArquiteto,
  comSetas,
  conferirCriterio,
  criteriosQueMudaram,
  fazerAlternativa,
  ficarCom,
  marcarCriterio,
  placarDaComparacao,
  prontoParaOJogo,
  sairDoEstudo,
  trabalhoDe,
  votar,
} from './arquiteto'
import { ARQUITETO_COPY as A } from './arquitetoCopy'
import { FORMAS, type Forma, Miniatura, type Preenchimento, SeloGuardado } from './BarraVetorial'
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
import { IconeAjuda, IconeDesfazer, IconeEstrelaCheia, IconeRefazer, IconeVoltar } from './icones'
import { INVENTOR_QUADROS_MAX, impressaoParaConferir } from './inventor'
import { Festa, useProntoDaFaixa } from './ProntoDaFaixa'
import { useArquivoVetorial } from './useArquivoVetorial'
import { useCamadasVetoriais } from './useCamadasVetoriais'
import {
  type ApoiosDoVisionario,
  PainelApoiosDoVisionario,
  PainelEntrega,
  PainelProposta,
} from './VisionarioPaineis'
import {
  AlinharEDistribuir,
  type BordaDeAlinhar,
  CinzasDoPrototipo,
  ColunaCusto,
  ColunaPessoas,
  type EstadoDoMostrar,
  type EstudoDeSimplificar,
  FaseDoDesenhoBloco,
  IntencaoDoEstado,
  PalcoMostrar,
  SubabasDoTestar,
  type SubDoTestar,
} from './VisionarioTarefas'
import {
  comCriteriosDaParte,
  comIntencao,
  custoDoDesenho,
  type DesenhoDoVisionario,
  decisaoDosTestes,
  estadosEmPalavras,
  type FaseDoDesenho,
  FORMAS_DO_VISIONARIO,
  faseDe,
  GRUPOS_DO_TRILHO,
  gravarUsadasDoVisionario,
  kbEmTexto,
  lerUsadasDoVisionario,
  MOSTRAR_POR,
  metaDePeso,
  type NovidadeDoVisionario,
  notaDoPeso,
  novoCriterioNaProposta,
  passarParaArte,
  pesoDoArquivo,
  pesoDoRetrato,
  propostaDe,
  simplificarDesenho,
  trabalhoDoVisionario,
  VISIONARIO_TOOLS,
  type VisionarioTool,
  visionarioLiberada,
  visionarioToolFor,
  voltarAoPrototipo,
} from './visionario'
import { VISIONARIO_COPY as V } from './visionarioCopy'

type Tarefa = 'desenhar' | 'comparar' | 'testar' | 'estados'
type PainelDoVisionario = 'proposta' | 'decisoes' | 'versoes' | 'entrega' | 'apoios' | 'atalhos'

/** A frase do rodapé. `fixa` = frase da plataforma, sem texto da pessoa (pode ir para a voz). */
interface Dica {
  texto: string
  fixa: boolean
}

const TAREFAS: ReadonlyArray<{ id: Tarefa; d: string }> = [
  { id: 'desenhar', d: 'M4 20l1-5L16 4a2.1 2.1 0 0 1 3 3L8 18z' },
  { id: 'comparar', d: 'M4 5h7v14H4zM13 5h7v14h-7z' },
  { id: 'testar', d: 'M5 12.5l4.5 4.5L19 7.5' },
  { id: 'estados', d: 'M4 7h6v6H4zM14 11h6v6h-6zM10 10h4' },
]

const BOTOES_DA_BARRA: ReadonlyArray<{
  id: Exclude<PainelDoVisionario, 'atalhos'>
  d: string
}> = [
  { id: 'proposta', d: 'M12 3l2.5 5 5.5.8-4 3.9.9 5.5L12 15.6 7.1 18.2 8 12.7 4 8.8 9.5 8z' },
  { id: 'decisoes', d: 'M5 4h11l3 3v13H5zM9 10h6M9 14h6' },
  { id: 'versoes', d: 'M12 8v4l3 2M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5' },
  { id: 'entrega', d: 'M4 7l8-4 8 4v10l-8 4-8-4zM4 7l8 4 8-4M12 11v10' },
  { id: 'apoios', d: 'M4 6h16M4 12h16M4 18h10' },
]

const MISTURAS: readonly PathfinderOp[] = ['unir', 'menos-frente', 'intersecao', 'excluir']

/** Os contextos ligados ao abrir o Testar (os do canvas). */
const CONTEXTOS_INICIAIS: readonly ArquitetoContexto[] = ['dia', 'noite', 'icone', 'silhueta']

/** As ferramentas que desenham com a cor e a grossura de agora. */
const DE_TRACO: readonly VisionarioTool[] = ['lapis', 'linha', 'balde', 'apagar', 'caneta', 'texto']
/** As que desenham uma forma de arrastar (cheia, contorno ou os dois). */
const DE_FORMA: readonly VisionarioTool[] = ['formas', 'poligono', 'estrela']

export function VisionarioEditor({
  onBack,
  closing,
}: {
  onBack: (() => void) | null
  closing: boolean
}): JSX.Element | null {
  const asset = useEditor((state) => state.asset)
  if (!temCamadas(asset)) return null
  return <VisionarioTela onBack={onBack} closing={closing} />
}

function VisionarioTela({
  onBack,
  closing,
}: {
  onBack: (() => void) | null
  closing: boolean
}): JSX.Element {
  const { editor, session } = useEditorStores()
  const { adapter, gallery } = usePintaApp()
  const { showToast } = useToast()
  const hostChrome = usePintaHostChrome()
  const askHelp = hostChrome?.askHelp ?? null
  const askGuidance = hostChrome?.askGuidance ?? null
  const {
    doc,
    tool: vectorTool,
    setTool,
    selected,
    setSelectedIds,
    adoptStyle,
    updateSelected,
    polygonSides,
    setPolygonSides,
    starTips,
    setStarTips,
    applyGradientPreset,
    clearGradient,
    pathfinderSelected,
    alignSelected,
    canDistributeSelected,
    distributeSelected,
  } = useVectorEditor()
  const asset = useEditor((state) => state.asset) as DesenhoDoVisionario
  const savedAsset = useEditor((state) => state.savedAsset)
  const canUndo = useEditor((state) => state.canUndo)
  const canRedo = useEditor((state) => state.canRedo)
  const animationId = useSession((state) => state.animationId)
  const frameIndex = useSession((state) => state.frameIndex)
  // O modo aula (`FAIXA_NA_AULA`): só o que a professora liberou aparece (o resto SOME), sem
  // estudo, sem Voltar, sem "Trazer de volta" nem "Usar no jogo", e o "Pronto!" envia o bloco.
  const aula = useFaixaNaAula()
  const { liberada } = aula
  const ferramentas = useMemo(
    () => VISIONARIO_TOOLS.filter((info) => visionarioLiberada(info, liberada)),
    [liberada],
  )
  const { pronto, finishing, festa, fecharFesta } = useProntoDaFaixa()

  const [tarefa, setTarefa] = useState<Tarefa>('desenhar')
  const [sub, setSub] = useState<SubDoTestar>('contextos')
  const [tool, setVisionarioTool] = useState<VisionarioTool>(() =>
    ferramentas.some((info) => info.id === 'escolher')
      ? 'escolher'
      : (ferramentas[0]?.id ?? 'escolher'),
  )
  const [painel, setPainel] = useState<PainelDoVisionario | null>(null)
  const [dica, setDica] = useState<Dica>({ texto: V.dicaInicial, fixa: true })
  const [dicaAberta, setDicaAberta] = useState(false)
  const [apoios, setApoios] = useState<ApoiosDoVisionario>({
    zappySoQuandoPedir: true,
    ouvir: true,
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
  const [testarJogo, setTestarJogo] = useState(false)
  const [ligados, setLigados] = useState<readonly ArquitetoContexto[]>(CONTEXTOS_INICIAIS)
  const [tocando, setTocando] = useState(false)
  const [usadas, setUsadas] = useState<NovidadeDoVisionario[]>(() => lerUsadasDoVisionario())
  const [novidade, setNovidade] = useState<'poligono' | 'estrela' | null>(null)
  const [estudo, setEstudo] = useState<{ id: string; titulo: string } | null>(null)
  const [simplificado, setSimplificado] = useState<EstudoDeSimplificar | null>(null)
  const [impressao, setImpressao] = useState<string | null>(null)
  // O consentimento de quem testa: SÓ nesta tela, nunca gravado.
  const [preparo, setPreparo] = useState({ topou: false, parar: false })
  const [mostrar, setMostrar] = useState<EstadoDoMostrar>('pronto')
  const esconder = useRef<ReturnType<typeof setTimeout> | null>(null)
  const { camadaAtiva, setCamadaAtiva, alvo, setAlvo } = useCamadasVetoriais(
    asset,
    tool === 'poligono' || tool === 'estrela' ? 'formas' : tool,
    setDica,
    setCor,
  )

  function fala(texto: string, fixa: boolean): void {
    setDica({ texto, fixa })
    setDicaAberta(false)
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
    const info = VISIONARIO_TOOLS.find((item) => item.id === tool)
    const daForma = tool === 'formas' && FORMAS_DO_VISIONARIO.includes(vectorTool)
    if (!info || info.vectorTool === vectorTool || daForma) {
      sincronizado.current = true
      return
    }
    if (!sincronizado.current) {
      sincronizado.current = true
      setTool(info.vectorTool)
      return
    }
    const next = visionarioToolFor(vectorTool)
    // Na aula, um atalho para uma ferramenta não liberada volta para a do instrumento.
    if (next && ferramentas.some((item) => item.id === next) && liberada(vectorTool))
      setVisionarioTool(next)
    else setTool(info.vectorTool)
  }, [vectorTool, tool, setTool, ferramentas, liberada])

  // A impressão do conteúdo de agora (o que os critérios conferidos comparam).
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

  // O "Mostrar por 5 s" esconde sozinho; ao sair da tela, o relógio para.
  useEffect(
    () => () => {
      if (esconder.current) clearTimeout(esconder.current)
    },
    [],
  )

  function commit(next: DesenhoComCamadas): boolean {
    if (next === editor.getState().asset) return false
    return editor.getState().commit(next)
  }

  function atual(): DesenhoDoVisionario {
    return editor.getState().asset as DesenhoDoVisionario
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

  function marcarUsada(id: NovidadeDoVisionario): void {
    if (usadas.includes(id)) return
    const next = [...usadas, id]
    setUsadas(next)
    gravarUsadasDoVisionario(next)
  }

  function escolherFerramenta(next: VisionarioTool): void {
    const info = VISIONARIO_TOOLS.find((item) => item.id === next)
    if (!info) return
    setVisionarioTool(next)
    setTocando(false)
    if (tarefa !== 'desenhar') setTarefa('desenhar')
    if (next === 'formas') {
      // Na aula, a forma de antes pode não estar liberada: vai para a primeira que está.
      const doVisionario = FORMAS.filter((item) => FORMAS_DO_VISIONARIO.includes(item.tool))
      const daVez = doVisionario.find((item) => item.id === forma)
      const livre =
        daVez && liberada(daVez.tool) ? daVez : doVisionario.find((item) => liberada(item.tool))
      if (livre && livre.id !== forma) setForma(livre.id)
      setTool(livre?.tool ?? 'rect')
    } else setTool(info.vectorTool)
    if (DE_FORMA.includes(next)) {
      setSelectedIds([])
      armarFormas(cor, preenchimento, grossura)
    } else if (DE_TRACO.includes(next)) {
      setSelectedIds([])
      armarTraco(cor, grossura)
    }
    if (next === 'pegar') setSelectedIds([])
    if ((next === 'poligono' || next === 'estrela') && !usadas.includes(next)) {
      setNovidade(next)
      fala(A.novaFala(V.novidade[next].titulo), true)
      return
    }
    setNovidade(null)
    if (next === 'degrade' && selected.length === 0) fala(A.degradeEscolha, true)
    else if (next === 'misturar' && selected.length < 2) fala(A.misturarEscolha, true)
    else fala(A.ferramentaFala(info.label, info.tecla), true)
  }

  /** A cor de pintar (na escolha, pinta as formas escolhidas: um commit). */
  function escolherCor(hex: string): void {
    setCor(hex)
    if (tool === 'escolher' && selected.length > 0) {
      updateSelected((shape) => paintShape(shape, hex))
      return
    }
    if (DE_FORMA.includes(tool)) {
      armarFormas(hex, preenchimento, grossura)
      return
    }
    armarTraco(hex, grossura)
  }

  /** A cor com nome (ou a cinza do protótipo) vira a cor de pintar, sem pintar a escolha. */
  function armarCor(hex: string): void {
    setCor(hex)
    if (DE_FORMA.includes(tool)) armarFormas(hex, preenchimento, grossura)
    else armarTraco(hex, grossura)
  }

  function escolherCamada(id: string | null, novoAlvo: AlvoDoInventor): void {
    setCamadaAtiva(id)
    setAlvo(novoAlvo)
    if (!id) return
    const lista = camadasDoDesenho(atual())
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

  function trocarTarefa(next: Tarefa, proximaSub?: SubDoTestar): void {
    setTarefa(next)
    setTocando(false)
    setPainel(null)
    setNovidade(null)
    if (proximaSub) setSub(proximaSub)
    fala(proximaSub ? V.subFala[proximaSub] : V.tarefaFala[next], true)
  }

  function trocarPainel(next: Exclude<PainelDoVisionario, 'atalhos'>): void {
    setPainel((agora) => (agora === next ? null : next))
    setNovidade(null)
    fala(V.painelFala[next], true)
  }

  // ── O estudo (ferramenta nova, Começar por aqui, simplificar) ────────────
  function abrirUmEstudo(
    titulo: string,
    depois?: (salvo: DesenhoDoVisionario) => DesenhoDoVisionario,
  ): boolean {
    if (aula.naAula || estudo) return false
    const id = newId()
    const salvo = abrirEstudo(atual(), titulo, { now: Date.now(), id })
    const next = salvo && depois ? depois(salvo) : salvo
    if (!next || !commit(next)) {
      fala(A.estudoNaoAbriu, true)
      return false
    }
    setEstudo({ id, titulo })
    return true
  }

  function experimentar(): void {
    if (!novidade) return
    const titulo = V.novidade[novidade].titulo
    marcarUsada(novidade)
    setNovidade(null)
    if (abrirUmEstudo(titulo)) fala(A.estudoAberto, true)
  }

  function sairDoEstudoAgora(): void {
    if (!estudo) return
    const next = sairDoEstudo(atual(), estudo.id, estudo.titulo, {
      now: Date.now(),
      newId: newId(),
    })
    setEstudo(null)
    setSimplificado(null)
    if (!next || !commit(next)) {
      fala(COPY.inventor.naoVoltou, true)
      return
    }
    setSelectedIds([])
    session.getState().selectFrame(0)
    fala(A.estudoSaiu, true)
  }

  function simplificar(): void {
    const agora = atual()
    const simples = simplificarDesenho(agora)
    if (simples === agora) {
      fala(V.nadaASimplificar, true)
      return
    }
    // As medidas com as mesmas versões dos dois lados: só o desenho muda.
    const medida = {
      antes: { pontos: custoDoDesenho(agora).pontos, peso: pesoDoArquivo(agora) },
      depois: { pontos: custoDoDesenho(simples).pontos, peso: pesoDoArquivo(simples) },
    }
    if (!abrirUmEstudo(V.simplificarTitulo, (salvo) => simplificarDesenho(salvo))) return
    setSimplificado(medida)
    fala(V.estudoSimplificar, true)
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
    if (editor.getState().asset !== antes) fala(A.misturarFeito, true)
  }

  // ── Alinhar e distribuir (cada um um commit, pelo escopo) ────────────────
  function alinhar(borda: BordaDeAlinhar): void {
    if (selected.length === 0) {
      fala(V.alinharEscolha, true)
      return
    }
    const antes = editor.getState().asset
    alignSelected(borda)
    if (editor.getState().asset !== antes) fala(V.alinhado, true)
  }

  function distribuir(eixo: 'horizontal' | 'vertical'): void {
    if (!canDistributeSelected) {
      fala(V.distribuirEscolha, true)
      return
    }
    const antes = editor.getState().asset
    distributeSelected(eixo)
    if (editor.getState().asset !== antes) fala(V.distribuido, true)
  }

  // ── A fase: protótipo e arte final ───────────────────────────────────────
  const visionario = trabalhoDoVisionario(asset)
  const fase = faseDe(visionario)
  const proposta = propostaDe(visionario)
  // Na aula, os critérios da parte entram no documento (Proposta e Arquiteto, ids `parte-N`) na
  // primeira gravação da Proposta ou de um teste: o painel e o Pessoas gravam a partir disto.
  const parteDaAula = aula.naAula ? aula.proposta?.criterios : undefined
  const assetDaProposta = useMemo(
    () => comCriteriosDaParte(asset, parteDaAula),
    [asset, parteDaAula],
  )

  function trocarFase(next: FaseDoDesenho): void {
    if (next === fase) return
    if (next === 'arte') {
      const feito = passarParaArte(atual(), { now: Date.now(), id: newId() })
      if (!feito || !commit(feito)) {
        fala(V.prototipoNaoCoube, true)
        return
      }
      fala(V.passouParaArte, true)
      return
    }
    if (commit(voltarAoPrototipo(atual()))) fala(V.voltouAoPrototipo, true)
  }

  // ── Comparar (o do Arquiteto; o peso é medido, não votado) ───────────────
  const work = trabalhoDe(asset)
  const comparacao = work.comparacao ?? null
  const versaoA = comparacao
    ? ((asset.versions ?? []).find((versao) => versao.id === comparacao.a) ?? null)
    : null
  const criteriosDoArquiteto = work.criterios ?? []
  const medida = useMemo(() => {
    if (tarefa !== 'comparar' || !versaoA) return null
    const meta = metaDePeso(criteriosDoArquiteto.map((item) => item.nome))
    const criterio = meta ? criteriosDoArquiteto[meta.indice] : null
    if (!meta || !criterio) return null
    const a = pesoDoRetrato(versaoA.snapshot)
    const b = pesoDoRetrato(snapshotVectorAsset(asset))
    return {
      id: criterio.id,
      nota: notaDoPeso(a, b, meta.bytes),
      texto: V.medidoNaoVotado(kbEmTexto(a), kbEmTexto(b), kbEmTexto(meta.bytes)),
    }
  }, [tarefa, versaoA, criteriosDoArquiteto, asset])
  const workComparado = medida ? votar(work, medida.id, medida.nota) : work
  const placar = placarDaComparacao(workComparado)
  const escolhida = comparacao?.escolhida ?? null

  function alternativa(): void {
    const next = fazerAlternativa(atual(), { now: Date.now(), id: newId() })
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
    // O voto medido entra no documento junto com a escolha (um commit).
    const next = ficarCom(comArquiteto(atual(), workComparado), vencedora, {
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
    trocarTarefa('testar', 'contextos')
    setLigados((agora) =>
      CONTEXTOS_DO_PALCO.filter(
        (id) => agora.includes(id) || id === 'noite' || id === 'deuteranopia',
      ),
    )
    fala(A.contraexemploFala, true)
  }

  // ── Testar: Contextos (o Conferir do Arquiteto) ──────────────────────────
  const disponiveis: readonly ArquitetoContexto[] = apoios.tritanopia
    ? [...CONTEXTOS_DO_PALCO, 'tritanopia']
    : CONTEXTOS_DO_PALCO
  const ligadosVisiveis = disponiveis.filter((id) => ligados.includes(id))

  function alternarContexto(id: ArquitetoContexto): void {
    const ligado = ligados.includes(id)
    setLigados((agora) => (ligado ? agora.filter((item) => item !== id) : [...agora, id]))
  }

  async function marcar(criterioId: string, pedido: boolean | null): Promise<void> {
    const antes = atual()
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
    const depois = atual()
    const trabalho = marcarCriterio(
      trabalhoDe(depois),
      criterioId,
      resultado.passou,
      resultado.evidencia,
      valor,
    )
    if (!commit(comArquiteto(depois, trabalho))) return
    fala(resultado.passou ? A.passouFala(criterio.nome) : A.naoPassouFala(criterio.nome), false)
  }

  /** Um critério novo vai para a Proposta (e para os Contextos e o Comparar): um commit. */
  function criterioNovo(nome: string, contexto: ArquitetoContexto | null): boolean {
    const next = novoCriterioNaProposta(comCriteriosDaParte(atual(), parteDaAula), nome, contexto)
    if (!next) {
      fala(nome.trim() ? V.criteriosCheios : V.criterioSemNome, true)
      return false
    }
    if (!commit(next)) return false
    fala(V.criterioNaProposta, true)
    return true
  }

  // ── Testar: Pessoas ──────────────────────────────────────────────────────
  const testes = visionario.testes ?? []
  const resumo = resumoDosTestes(testes)
  const intencao = visionario.intencoes?.[asset.id] ?? ''
  const subs: readonly SubDoTestar[] =
    aula.naAula && !aula.proposta?.pedirTeste
      ? ['contextos', 'custo']
      : ['contextos', 'pessoas', 'custo']
  const subVisivel: SubDoTestar = subs.includes(sub) ? sub : 'contextos'

  function mostrarAgora(): void {
    if (!preparo.topou || !preparo.parar) {
      fala(V.mostrarAntes, true)
      return
    }
    if (mostrar === 'mostrando') return
    if (esconder.current) clearTimeout(esconder.current)
    setMostrar('mostrando')
    fala(V.mostrando, true)
    esconder.current = setTimeout(() => {
      esconder.current = null
      setMostrar('escondido')
      fala(V.escondido, true)
    }, MOSTRAR_POR.ms)
  }

  function guardarIntencao(texto: string): void {
    if (commit(comIntencao(atual(), asset.id, texto))) fala(V.intencaoGuardada, true)
  }

  function virarDecisao(): void {
    if (testes.length === 0) {
      fala(V.viraDecisaoSemTestes, true)
      return
    }
    const next = decisaoDosTestes(atual(), resumo, new Date().toISOString())
    if (!next) {
      fala(V.viraDecisaoSemCriterio, true)
      return
    }
    if (!commit(next)) return
    setPainel('decisoes')
    fala(V.virouDecisao, true)
  }

  // ── Usar no jogo (o do Arquiteto, na Entrega) ────────────────────────────
  function conferirParaOJogo(desenho: DesenhoComCamadas, agora: string | null): boolean {
    const estado = prontoParaOJogo(trabalhoDe(desenho), agora)
    if (!estado.pronto) {
      if (estado.motivo === 'naoPassou')
        // Os nomes dos critérios são da pessoa: a frase não vai à voz.
        fala(A.usarNaoPassou(estado.nomes.join(', ')), false)
      else if (estado.motivo === 'faltam') fala(A.usarFaltam(estado.quantos), true)
      else fala(A.usarSemCriterios, true)
      return false
    }
    return true
  }

  const {
    usando,
    usarNoJogo,
    guardarVersao,
    voltarAVersao,
    tamanhoDoArquivo,
    quadro,
    baixarEditavel,
    exportarImagem,
    trazerDeVolta,
    ocupado,
  } = useArquivoVetorial(
    asset,
    painel === 'entrega',
    fala,
    () => setPainel(null),
    conferirParaOJogo,
  )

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
    A: criteriosDoArquiteto
      .filter((item) => workComparado.comparacao?.notas[item.id] === 'A')
      .map((item) => item.nome),
    B: criteriosDoArquiteto
      .filter((item) => workComparado.comparacao?.notas[item.id] === 'B')
      .map((item) => item.nome),
  }
  // Na aula, os critérios da parte também entram no documento (`parte-N`): um nome aparece uma vez.
  const nomesDosCriterios = [
    ...new Set([
      ...(aula.proposta?.criterios ?? []),
      ...proposta.criterios.map((item) => item.nome),
    ]),
  ]
  const objetivo = aula.proposta?.objetivo || proposta.objetivo
  const publico = aula.proposta?.publico || proposta.publico
  const comoUsar =
    asset.kind === 'vector-sprite'
      ? V.comoUsarTexto(
          A.dimensao(quadro.width, quadro.height),
          estadosEmPalavras(asset.animations.map((item) => item.name)),
          asset.animations[0]?.fps ?? null,
        )
      : V.comoUsarTexto(A.dimensao(quadro.width, quadro.height), '', null)
  const comCor = tool !== 'apagar' && tool !== 'mao' && tool !== 'misturar' && tool !== 'pontos'
  const paleta =
    fase === 'prototipo'
      ? V.cinzas.map((item) => ({ name: item.nome, hex: item.hex }))
      : FAISCA_COLORS.map((item) => ({ name: item.name, hex: item.hex }))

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
          <fieldset className="pin-inventor-segmentos" aria-label={COPY.construtor.formas}>
            {FORMAS.filter(
              (item) => FORMAS_DO_VISIONARIO.includes(item.tool) && liberada(item.tool),
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                className="pin-inventor-segmento"
                aria-label={COPY.construtor.forma[item.id]}
                aria-pressed={forma === item.id}
                onClick={() => {
                  setForma(item.id)
                  setTool(item.tool)
                }}
              >
                <Traco d={item.d} size={18} />
              </button>
            ))}
          </fieldset>
        ) : null}
        {tool === 'poligono' || tool === 'estrela' ? (
          <fieldset
            className="pin-inventor-segmentos pin-visionario-passo"
            aria-label={tool === 'poligono' ? V.lados : V.pontas}
          >
            <button
              type="button"
              className="pin-inventor-segmento"
              aria-label={V.menos(tool === 'poligono' ? V.lados : V.pontas)}
              onClick={() =>
                tool === 'poligono'
                  ? setPolygonSides(Math.max(3, polygonSides - 1))
                  : setStarTips(Math.max(3, starTips - 1))
              }
            >
              −
            </button>
            <output className="pin-visionario-passo__valor" aria-live="polite">
              {tool === 'poligono' ? polygonSides : starTips}
            </output>
            <button
              type="button"
              className="pin-inventor-segmento"
              aria-label={V.mais(tool === 'poligono' ? V.lados : V.pontas)}
              onClick={() =>
                tool === 'poligono'
                  ? setPolygonSides(Math.min(12, polygonSides + 1))
                  : setStarTips(Math.min(12, starTips + 1))
              }
            >
              +
            </button>
          </fieldset>
        ) : null}
        {DE_FORMA.includes(tool) ? (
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
          <fieldset
            className="pin-inventor-cores"
            aria-label={fase === 'prototipo' ? V.cinzasRotulo : COPY.faisca.colors}
          >
            {paleta.map((item) => (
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

  const naFolha =
    tarefa === 'desenhar' || tarefa === 'estados' || (tarefa === 'testar' && subVisivel === 'custo')
  const mostraZappy = !apoios.zappySoQuandoPedir || dicaAberta
  const textoDoRodape = apoios.zappySoQuandoPedir && dicaAberta ? V.dicas[tarefa] : dica.texto
  // A voz só lê frases da plataforma: com texto da pessoa, lê a da tarefa.
  const textoDoOuvir =
    apoios.zappySoQuandoPedir && dicaAberta
      ? V.dicas[tarefa]
      : dica.fixa
        ? dica.texto
        : V.tarefaFala[tarefa]

  return (
    <div
      className="pin-faisca pin-faisca--explorador pin-faisca--construtor pin-faisca--inventor pin-faisca--arquiteto pin-faisca--visionario flex min-h-0 flex-1 flex-col"
      data-pin-faisca=""
      data-pin-faixa="visionario"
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
          {objetivo || publico ? (
            <span className="pin-visionario-projeto">{V.projeto(objetivo, publico)}</span>
          ) : null}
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
        <CarinhasButton />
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
            {V.paineis[botao.id]}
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
        <nav
          aria-label={COPY.faisca.tools}
          className="pin-faisca-trilho pin-arquiteto-trilho pin-visionario-trilho"
        >
          {GRUPOS_DO_TRILHO.map((grupo) => {
            const doGrupo = ferramentas.filter((info) => info.grupo === grupo)
            if (doGrupo.length === 0) return null
            return (
              <fieldset key={grupo} aria-label={V.grupos[grupo]} className="pin-visionario-grupo">
                <p className="pin-visionario-grupo__nome" aria-hidden="true">
                  {V.grupos[grupo]}
                </p>
                {doGrupo.map((info) => {
                  const marca = info.nova && !usadas.includes(info.id as NovidadeDoVisionario)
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
                      <span
                        className="pin-faisca-lad"
                        style={{ background: info.tile, color: info.ink }}
                      >
                        <Traco d={info.d} size={20} />
                      </span>
                      {info.label}
                      {marca ? (
                        <>
                          <span className="pin-visionario-nova" aria-hidden="true" />
                          <span className="sr-only">{V.novaNestaFaixaSr}</span>
                        </>
                      ) : null}
                      {apoios.atalhos && info.tecla ? (
                        <span
                          className="pin-inventor-tecla pin-inventor-tecla--canto"
                          aria-hidden="true"
                        >
                          {info.tecla}
                        </span>
                      ) : null}
                    </button>
                  )
                })}
              </fieldset>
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
                  {V.tarefas[item.id]}
                </button>
              ))}
            </fieldset>
            <span className="pin-faisca-espaco" />
            {tarefa === 'desenhar' ? (
              <span className="pin-inventor-chip pin-inventor-dimensao" title={A.tamanhoDoQuadro}>
                <span className="sr-only">{A.tamanhoDoQuadro}: </span>
                {A.dimensao(quadro.width, quadro.height)}
              </span>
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
            {tarefa === 'testar' ? (
              <SubabasDoTestar
                sub={subVisivel}
                subs={subs}
                onSub={(id) => {
                  setSub(id)
                  fala(V.subFala[id], true)
                }}
              />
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
              id={null}
              info={V.novidade[novidade]}
              podeEstudar={!aula.naAula && !estudo}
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
                overlay={desenhar.overlay}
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
          ) : subVisivel === 'pessoas' ? (
            <PalcoMostrar
              estado={mostrar}
              quadro={{ width: doc.width, height: doc.height, shapes: doc.shapes }}
              menosMovimento={apoios.menosMovimento}
            />
          ) : (
            <PalcoConferir
              ligados={ligadosVisiveis}
              folha={{ width: doc.width, height: doc.height }}
              shapes={doc.shapes}
            />
          )}
          {tarefa === 'desenhar' ? (
            fase === 'prototipo' ? (
              <CinzasDoPrototipo cor={cor} onUsar={armarCor} />
            ) : (
              <CoresDoProjeto
                asset={asset}
                cor={cor}
                onUsar={armarCor}
                onCommit={commit}
                onFala={fala}
              />
            )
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
        <aside
          className="pin-faisca-lado pin-inventor-lado"
          aria-label={tarefa === 'testar' ? V.subs[subVisivel] : V.colunaDa[tarefa]}
        >
          {tarefa === 'desenhar' ? (
            <>
              <FaseDoDesenhoBloco
                fase={fase}
                criterios={nomesDosCriterios}
                resumo={resumo}
                onFase={trocarFase}
                onVerTestes={() =>
                  trocarTarefa('testar', subs.includes('pessoas') ? 'pessoas' : 'contextos')
                }
              />
              <PainelDesenhar
                desenhar={desenhar}
                apoios={apoios}
                quadros={quadros}
                deNovo={deNovo}
                onAlvo={(novo) => escolherCamada(camadaAtiva, novo)}
                onEscolher={escolherCamada}
                onConferir={() => trocarTarefa('testar', 'contextos')}
                onFala={fala}
              />
              <AlinharEDistribuir
                nova={!usadas.includes('alinhar')}
                podeDistribuir={canDistributeSelected}
                onAbrir={() => {
                  const primeira = !usadas.includes('alinhar')
                  marcarUsada('alinhar')
                  if (primeira) fala(V.alinharFala, true)
                }}
                onAlinhar={alinhar}
                onDistribuir={distribuir}
              />
            </>
          ) : tarefa === 'comparar' ? (
            <ColunaComparar
              onCriarCriterio={() => trocarTarefa('testar', 'contextos')}
              work={workComparado}
              placar={placar}
              escolhida={escolhida}
              temAlternativa={versaoA !== null}
              onVotar={votarNoCriterio}
              onFicar={ficar}
              onContraexemplo={contraexemplo}
              onFazer={alternativa}
              {...(medida ? { medidos: { [medida.id]: medida.texto } } : {})}
            />
          ) : tarefa === 'testar' ? (
            subVisivel === 'contextos' ? (
              <>
                <p className="pin-construtor-dica pin-visionario-nota">{V.contextosNota}</p>
                <ColunaConferir
                  work={work}
                  disponiveis={disponiveis}
                  ligados={ligadosVisiveis}
                  impressao={impressao}
                  onAlternar={alternarContexto}
                  onMarcar={(id, pedido) => void marcar(id, pedido)}
                  onNovo={criterioNovo}
                />
              </>
            ) : subVisivel === 'pessoas' ? (
              <ColunaPessoas
                asset={assetDaProposta}
                intencao={intencao}
                preparo={preparo}
                mostrar={mostrar}
                onPreparo={(id) => setPreparo((agora) => ({ ...agora, [id]: !agora[id] }))}
                onMostrar={mostrarAgora}
                onIntencao={guardarIntencao}
                onCommit={commit}
                onFala={fala}
                onVirarDecisao={virarDecisao}
              />
            ) : (
              <ColunaCusto
                asset={asset}
                meta={metaDePeso(nomesDosCriterios)?.bytes ?? null}
                estudo={estudo && simplificado ? simplificado : null}
                {...(aula.naAula || estudo ? {} : { onSimplificar: simplificar })}
              />
            )
          ) : asset.kind === 'vector-sprite' ? (
            <>
              <ColunaEstados
                asset={asset}
                setas={work.setas ?? []}
                onSetas={(setas) => commit(comSetas(atual(), setas))}
                onCommit={commit}
                onFala={fala}
              />
              <IntencaoDoEstado asset={asset} onCommit={commit} onFala={fala} />
            </>
          ) : (
            <p className="pin-construtor-dica">{A.cenarioSemEstados}</p>
          )}
        </aside>
        {painel === 'proposta' ? (
          <PainelProposta
            asset={assetDaProposta}
            daAula={aula.naAula ? aula.proposta : undefined}
            onCommit={commit}
            onFala={fala}
            onFechar={() => setPainel(null)}
          />
        ) : null}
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
                <p className="pin-construtor-dica">{V.versoesNota}</p>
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
        {painel === 'entrega' ? (
          <PainelEntrega
            asset={asset}
            publico={publico}
            comoUsar={comoUsar}
            tamanho={tamanhoDoArquivo}
            dimensao={A.dimensao(quadro.width, quadro.height)}
            ocupado={ocupado}
            // Na aula: sem arquivos sem exportar, nunca o "Trazer de volta" nem "Usar no jogo".
            {...(aula.podeExportar
              ? { onBaixar: () => void baixarEditavel(), onImagem: () => void exportarImagem() }
              : {})}
            {...(aula.naAula
              ? {}
              : {
                  onTrazer: (file: File) => void trazerDeVolta(file),
                  usar: {
                    liberado: prontoParaOJogo(work, impressao).pronto,
                    usando,
                    onUsar: () => void usarNoJogo(),
                  },
                })}
            onCommit={commit}
            onFala={fala}
            onFechar={() => setPainel(null)}
          />
        ) : null}
        {painel === 'apoios' ? (
          <PainelApoiosDoVisionario
            asset={asset}
            apoios={apoios}
            askHelp={askHelp}
            askGuidance={askGuidance}
            {...(aula.naAula
              ? {}
              : {
                  onEstudo: (nome: string) => {
                    if (abrirUmEstudo(nome)) {
                      setPainel(null)
                      fala(A.estudoAberto, true)
                    }
                  },
                })}
            onDesafio={(nome) => {
              if (criterioNovo(nome, null)) fala(V.desafioEntrou, true)
            }}
            onTrocar={(id) => {
              if (id === 'menosMovimento') setTocando(false)
              if (id === 'zappySoQuandoPedir') setDicaAberta(false)
              setApoios((agora) => ({ ...agora, [id]: !agora[id] }))
            }}
            onCommit={commit}
            onFala={fala}
            onFechar={() => setPainel(null)}
          />
        ) : null}
        {painel === 'atalhos' ? (
          <PainelAtalhosDoArquiteto ferramentas={ferramentas} onFechar={() => setPainel(null)} />
        ) : null}
      </div>
      <footer
        className="pin-inventor-rodape pin-visionario-rodape"
        data-zappy={mostraZappy ? '' : undefined}
      >
        {mostraZappy ? <img src={FAISCA_ZAPPY_SRC} alt="" width={32} height={32} /> : null}
        <p role="status" className="pin-inventor-dica">
          {textoDoRodape}
        </p>
        {apoios.ouvir || !apoios.zappySoQuandoPedir ? (
          <FaiscaOuvir texto={textoDoOuvir} compacto />
        ) : null}
        {apoios.zappySoQuandoPedir ? (
          <button
            type="button"
            className="pin-construtor-mini pin-visionario-dica"
            aria-pressed={dicaAberta}
            onClick={() => setDicaAberta(!dicaAberta)}
          >
            {dicaAberta ? V.fecharDica : V.pedirDica}
          </button>
        ) : null}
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
