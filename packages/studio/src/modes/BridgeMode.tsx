import { CodeXml } from 'lucide-react'
import type { JSX } from 'react'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels'
import { useShallow } from 'zustand/react/shallow'
import { buildWorkspaceStateFromIR, isBlocksStateEmpty } from '#blockly'
import type { InstalledExtension } from '#core'
import type { GeneratedFiles, SourceMap, SourceMappedFile } from '#generators'
import { buildCssSourceMapFromText, GENERATED_JS_HEADER } from '#generators'
import { deepEqualIR, hasBehaviorStatements, irBlockStructureEqual, normalizeSZIR } from '#ir'
import type { MonacoCursorPosition } from '#monaco'
import type { ParseProjectDiagnostic } from '#parsers'
import { hasGuidedBlocklyMetadata } from '../blockly/guidedMetadata'
import { BlocklyPanel } from '../components/blocks/BlocklyPanel'
import { InventorVocabulario } from '../components/code/InventorVocabulario'
import { ClassicDock } from '../components/layout/ClassicDock'
import { EditorSkeleton } from '../components/layout/LoadingViews'
import { ModeLimitationsNotice } from '../components/layout/ModeLimitationsNotice'
import { NarrowPanels } from '../components/layout/NarrowPanels'
import { ClassicRunFab, ClassicStage, useClassicStage } from '../components/preview/ClassicStage'
import { PreviewIframe } from '../components/preview/LazyPreviewIframe'
import { classicStageSubject } from '../components/preview/stageSubject'
import { javaScriptProject } from '../core/editableProject'
import { useCrossHighlight } from '../hooks/useCrossHighlight'
import { useDebounced } from '../hooks/useDebounced'
import { extractInlineAssets } from '../parsers/html'
import { PREVIEW_MESSAGE_SOURCE } from '../preview/types'
import { getCanonicalSourceMap } from '../state/canonicalSourceMap'
import { useDiagnosticsStoreApi } from '../state/diagnosticsStore'
import { useHighlightStore } from '../state/highlightStore'
import { useLogsStore } from '../state/logsStore'
import { useProjectStore, useProjectStoreApi } from '../state/projectStore'
import { useSourcemapStore } from '../state/sourcemapStore'
import { useEditorHistory } from '../state/studioStores'
import { useUIStore } from '../state/uiStore'
import { useStudioConfig } from '../studio/config'
import { useT } from '../studio/i18n'
import { useStudioLayout } from '../studio/layoutContext'
import { canvas3DInternalCodeRanges } from '../three/canvas3dMacroCodec'
import type { BridgeReverseParseWorkerResponse } from './bridgeReverseParse'

const BridgeCodeEditor = lazy(() => import('../components/code/BridgeCodeEditor'))

const EMPTY_INSTALLED_EXTENSIONS: InstalledExtension[] = []
const MAX_BRIDGE_REVERSE_PARSE_CHARS = 500_000

/**
 * Decide se um resultado código->blocos do worker está OBSOLETO. Além do
 * `requestId` (que só avança quando o efeito do lado-código posta um novo
 * pedido), comparamos um `stateEpoch` monotônico que avança a CADA mudança de
 * `ir`/`blocksState` no store — venha do lado-código OU do lado-blocos. Sem o
 * epoch, uma edição de BLOCO em voo (BlocklyPanel.regenerateFromBlocks atualiza
 * o IR sem mexer no `requestId`) seria sobrescrita por um resultado de reparse
 * mais antigo que ainda estava no worker. Pura para ser testável isoladamente.
 */
export function isReverseParseResultStale(args: {
  resultRequestId: number
  currentRequestSeq: number
  epochAtPost: number
  currentStateEpoch: number
  codeEpochAtPost: number
  currentCodeEpoch: number
}): boolean {
  if (args.resultRequestId !== args.currentRequestSeq) return true
  // O debounce ainda pode não ter postado um segundo pedido quando o primeiro
  // termina. A época do texto muda a cada onChange e fecha essa janela: um
  // resultado parcial nunca pode reconstruir os blocos nem regenerar arquivos
  // por cima do restante que o aluno acabou de digitar.
  if (args.codeEpochAtPost !== args.currentCodeEpoch) return true
  // O epoch avançou desde que o pedido foi postado => o store (ir/blocksState)
  // mudou por OUTRA fonte (tipicamente uma edição de bloco) e tem precedência.
  return args.currentStateEpoch !== args.epochAtPost
}

/**
 * Modo Ponte: blocos à esquerda, Monaco à direita, preview à direita-direita
 * (opcional). Mudanças no Monaco fazem parse e atualizam IR/workspace sem
 * sobrescrever os arquivos digitados. Mudanças nos blocos seguem o fluxo
 * padrão (BlocklyPanel já atualiza files+IR).
 */
export function BridgeMode(): JSX.Element {
  const t = useT()
  const {
    hasProject,
    projectId,
    projectName,
    files,
    ir,
    blocksState,
    installedExtensions,
    bridgeCodeEditEpoch,
  } = useProjectStore(
    useShallow((s) => ({
      hasProject: Boolean(javaScriptProject(s.project)),
      projectId: javaScriptProject(s.project)?.id,
      projectName: javaScriptProject(s.project)?.name ?? 'Projeto',
      files: javaScriptProject(s.project)?.files,
      ir: javaScriptProject(s.project)?.ir ?? null,
      blocksState: javaScriptProject(s.project)?.blocksState ?? null,
      installedExtensions:
        javaScriptProject(s.project)?.installedExtensions ?? EMPTY_INSTALLED_EXTENSIONS,
      bridgeCodeEditEpoch: s.bridgeCodeEditEpoch,
    })),
  )
  const blocksHydration = useProjectStore((s) => s.blocksHydration)
  // A Ponte mostra o código da atividade, mas não pode apagar marcas que o código não representa.
  // A edição continua nos blocos/cartões; projetos sem essas marcas mantêm a Ponte editável.
  const guidedCodeReadOnly = useMemo(() => hasGuidedBlocklyMetadata(blocksState), [blocksState])
  const applyProjectState = useProjectStore((s) => s.applyProjectState)
  const projectStoreApi = useProjectStoreApi()
  const setFiles = useProjectStore((s) => s.setFiles)
  const studioConfig = useStudioConfig()
  const showPreview = useUIStore((s) => s.showPreview) && studioConfig.preview
  // No ESTREITO (abas) o olhinho da Topbar não é renderizado, então `showPreview`
  // ali é só uma preferência velha de desktop. Se ela apagasse a aba, quem
  // desligou o preview no computador abriria no celular sem preview E sem botão
  // para trazer de volta. A aba existe sempre que o host oferece preview.
  const previewAvailable = studioConfig.preview
  const { isNarrow } = useStudioLayout()
  const stage = useClassicStage({ normal: [35, 35, 30], large: [25, 25, 50] }, showPreview)
  const stageSubject = useProjectStore((s) => classicStageSubject(javaScriptProject(s.project)))
  const setSourceMap = useSourcemapStore((s) => s.setMap)
  const pushLog = useLogsStore((s) => s.push)
  const editorHistory = useEditorHistory()
  const [parseDiagnostics, setParseDiagnostics] = useState<ParseProjectDiagnostic[]>([])
  const [showCanvas3DInternals, setShowCanvas3DInternals] = useState(false)

  // Source mapping cruzado bloco ↔ linha.
  const cross = useCrossHighlight()
  const selectedBlockId = useHighlightStore((s) => s.selectedBlockId)
  const selectionNonce = useHighlightStore((s) => s.selectionNonce)
  const highlightSource = useHighlightStore((s) => s.source)
  const setCursor = useHighlightStore((s) => s.setCursor)
  const monacoHighlight = useMemo(() => {
    if (highlightSource !== 'blocks' || !selectedBlockId) return null
    const entry = cross.lookupBlock(selectedBlockId)
    if (!entry) return null
    return {
      file: entry.file,
      startLine: entry.startLine,
      endLine: entry.endLine,
      startColumn: entry.startColumn,
      endColumn: entry.endColumn,
      nonce: selectionNonce,
    }
  }, [highlightSource, selectedBlockId, selectionNonce, cross])

  // Código→bloco (o inverso do monacoHighlight acima): publica o cursor do
  // Monaco no highlightStore com um pequeno debounce (uma rajada de cliques/
  // setas vira UMA sincronização). O BlocklyPanel resolve linha→bloco pelo
  // MESMO source map e seleciona o bloco. Só nos 3 arquivos canônicos.
  const cursorDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (cursorDebounceRef.current) clearTimeout(cursorDebounceRef.current)
    },
    [],
  )
  const handleCursorChange = useMemo(
    () => (pos: MonacoCursorPosition) => {
      // Digitação também move o cursor (reason NotSet) — só gesto explícito.
      if (!pos.explicit) return
      if (pos.file !== 'index.html' && pos.file !== 'style.css' && pos.file !== 'script.js') return
      const file = pos.file as SourceMappedFile
      if (cursorDebounceRef.current) clearTimeout(cursorDebounceRef.current)
      cursorDebounceRef.current = setTimeout(() => {
        setCursor(file, pos.line, pos.column)
      }, 150)
    },
    [setCursor],
  )

  // O efeito que monta o sourcemap vive ABAIXO (depende de `debouncedCss`, que
  // é declarado mais adiante) — ver "Source map (HTML/JS canônico + CSS posicional)".

  const filesArray = useMemo(
    () =>
      files
        ? [
            { name: 'index.html', value: files['index.html'] },
            { name: 'style.css', value: files['style.css'] },
            { name: 'script.js', value: files['script.js'] },
          ]
        : [],
    [files],
  )
  const canvas3DInternalRanges = useMemo(
    () => canvas3DInternalCodeRanges(files?.['script.js'] ?? ''),
    [files],
  )
  const hasCanvas3DInternals = canvas3DInternalRanges.length > 0
  const hiddenCanvas3DAreas = useMemo(
    () =>
      showCanvas3DInternals
        ? undefined
        : (file: { name: string; value: string }) =>
            file.name === 'script.js' ? canvas3DInternalCodeRanges(file.value) : [],
    [showCanvas3DInternals],
  )
  // Texto e época formam UM snapshot atômico. Debounces separados por arquivo
  // permitiam que HTML novo + CSS antigo fossem postados com a época global do
  // CSS novo; o worker então marcava blocos incompletos como sincronizados.
  const reverseParseInput = useMemo(
    () => ({
      html: files?.['index.html'] ?? '',
      css: files?.['style.css'] ?? '',
      js: files?.['script.js'] ?? '',
      codeEpoch: bridgeCodeEditEpoch,
    }),
    [files, bridgeCodeEditEpoch],
  )
  const debouncedReverseParseInput = useDebounced(reverseParseInput, 900)
  const debouncedHtml = debouncedReverseParseInput.html
  const debouncedCss = debouncedReverseParseInput.css
  const debouncedJs = debouncedReverseParseInput.js

  // Cabeçalho do JS exibido: o source map precisa CASAR com o `script.js` REAL.
  // Código gerado dos blocos traz o cabeçalho; código DIGITADO/COLADO ("código é
  // sagrado") não — usar o cabeçalho canônico deslocava todas as linhas do JS
  // (clicar num bloco realçava a linha errada). Memorizamos só a PRESENÇA do
  // cabeçalho (string|undefined) para não regenerar o canônico a cada tecla no
  // corpo do JS — só quando a presença do cabeçalho realmente vira.
  const displayedJsHeader = useMemo(
    () => (debouncedJs.startsWith(GENERATED_JS_HEADER) ? GENERATED_JS_HEADER : undefined),
    [debouncedJs],
  )

  // Source map canônico (HTML/JS): derivado SÓ do `ir`. ANTES o efeito também
  // dependia de `debouncedCss`, então CADA tecla no CSS re-rodava o gerador
  // INTEIRO (HTML+CSS+JS) só para remontar o mapa — desperdício O(programa) por
  // tecla. Agora o canônico recomputa apenas quando o `ir`/cabeçalho mudam.
  const [canonicalSourceMap, setCanonicalSourceMap] = useState<SourceMap | null>(null)
  useEffect(() => {
    if (!ir) {
      setCanonicalSourceMap(null)
      return
    }
    try {
      // Memo por `ir`: numa edição de bloco, o `regenerateFromBlocks` já gerou
      // este mesmo `ir` (precisava dos `files`) e SEMEOU o cache — aqui reusamos
      // em vez de regerar o projeto inteiro. Na edição de CÓDIGO, o regenerate
      // não rodou: cache-miss gera UMA vez.
      setCanonicalSourceMap(getCanonicalSourceMap(ir, projectName, displayedJsHeader))
    } catch {
      // Geração best-effort; em caso de erro mantém o mapa anterior.
    }
  }, [ir, projectName, displayedJsHeader])

  // Entradas de CSS reconstruídas do TEXTO EXIBIDO (`style.css` do aluno), não do
  // CSS canônico: o realce bloco↔código cai na linha EXATA mesmo quando a
  // formatação do aluno difere da canônica (seletor multilinha como `html,\nbody
  // {`, linhas em branco, comentários, indentação). Recalcula só quando o TEXTO
  // do CSS (ou `ir.css`) muda — parse barato de CSS, sem regerar HTML/JS.
  const positionalCssMap = useMemo(() => {
    if (!ir || !debouncedCss.trim()) return null
    try {
      return buildCssSourceMapFromText(debouncedCss, ir.css, 'style.css')
    } catch {
      return null
    }
  }, [ir, debouncedCss])

  // Publica a mescla `{ ...canônico, ...posicional }`: o posicional sobrepõe só os
  // ids que conseguiu resolver no texto; @media/raw e ids não encontrados mantêm
  // o canônico (nunca realça linha errada nos demais).
  useEffect(() => {
    if (!canonicalSourceMap) {
      setSourceMap({})
      return
    }
    setSourceMap(
      positionalCssMap ? { ...canonicalSourceMap, ...positionalCssMap } : canonicalSourceMap,
    )
  }, [canonicalSourceMap, positionalCssMap, setSourceMap])

  const lastSnapshot = useRef<GeneratedFiles | null>(null)
  // Cache LRU-1 do parse de HTML (`extractInlineAssets` roda DOMParser na main
  // thread). A árvore HTML + casca dependem só do `index.html` e de se CSS/JS são
  // externos vs. inline (a extração inline só dispara com o arquivo externo
  // vazio). Então, ao digitar CÓDIGO/CSS sem mexer no HTML, reaproveitamos o
  // parse e só trocamos as fontes externas — evita re-parsear o HTML por tecla.
  const inlineAssetsCache = useRef<{
    html: string
    cssExternal: boolean
    jsExternal: boolean
    result: ReturnType<typeof extractInlineAssets>
  } | null>(null)
  const lastReportedParseError = useRef<string | null>(null)
  const lastReportedLargeProject = useRef(false)
  const reverseParseWorkerRef = useRef<Worker | null>(null)
  const reverseParseRequestSeq = useRef(0)
  // Single-flight do worker: TRUE entre o post e a resposta. Enquanto ocupado,
  // NÃO enfileiramos um 2º parse (o worker é uma thread só; pedidos empilhados
  // seriam processados por inteiro e descartados pelo requestId — CPU à toa em
  // arquivos grandes). Um novo texto enquanto ocupado aguarda; ao liberar, o
  // `workerFreeNonce` re-dispara o efeito, que posta SÓ o texto mais novo.
  const reverseParseBusy = useRef(false)
  const [workerFreeNonce, setWorkerFreeNonce] = useState(0)
  // Epoch monotônico do estado relevante para os blocos (`ir`/`blocksState`).
  // Avança em QUALQUER mudança dessas duas chaves no store — lado-código
  // (reverse-parse aplica novo IR) E lado-blocos (regenerateFromBlocks). O
  // pedido de reparse memoriza o epoch vigente no momento do post; o handler
  // dropa o resultado se o epoch avançou (edição de bloco concorrente venceu).
  const stateEpoch = useRef(0)
  const epochAtPost = useRef(0)
  // Época de edição de CÓDIGO (store) vigente quando o pedido foi postado: ao
  // aplicar o resultado, os blocos passam a refletir os arquivos ATÉ esta época
  // (`markBridgeBlocksSynced`). Teclas digitadas DURANTE o parse avançam a época
  // no store e mantêm os blocos marcados como defasados — trocar de modo nesse
  // meio-tempo não pode regenerar arquivos deles.
  const bridgeCodeEpochAtPost = useRef(0)
  const parseError = parseDiagnostics.find(
    (diagnostic) => diagnostic.kind === 'syntaxError' || diagnostic.kind === 'semanticError',
  )

  // Inscreve no store e avança o `stateEpoch` sempre que `ir` OU `blocksState`
  // mudarem de referência, independentemente da fonte. `setFiles` (edição de
  // código) NÃO mexe nessas chaves, então não conta — só mudanças que os blocos
  // representam invalidam um reparse em voo.
  useEffect(() => {
    let prev = javaScriptProject(projectStoreApi.getState().project)
    const unsubscribe = projectStoreApi.subscribe((state) => {
      const next = javaScriptProject(state.project)
      if (next?.ir !== prev?.ir || next?.blocksState !== prev?.blocksState) {
        stateEpoch.current += 1
      }
      prev = next
    })
    return unsubscribe
  }, [projectStoreApi])

  // Refs com os valores mais recentes lidos pelo handler PERSISTENTE do worker.
  // O handler é instalado UMA vez (efeito de criação do worker abaixo) e não pode
  // depender de closures: ele lê `ir`/`blocksState` FRESCOS via store getState() e
  // as funções estáveis via refs, evitando dropar o resultado de um reparse quando
  // uma edição de bloco re-renderiza o componente no meio do parse.
  const applyProjectStateRef = useRef(applyProjectState)
  const pushLogRef = useRef(pushLog)
  useEffect(() => {
    applyProjectStateRef.current = applyProjectState
    pushLogRef.current = pushLog
  }, [applyProjectState, pushLog])

  useEffect(() => {
    const worker = new Worker(new URL('./bridgeReverseParseWorker.ts', import.meta.url), {
      type: 'module',
    })
    reverseParseWorkerRef.current = worker
    // Handler PERSISTENTE instalado uma única vez. Despacha por `requestId`
    // contra o seq atual e lê o estado FRESCO do store — nunca via closure.
    worker.onmessage = (event: MessageEvent<BridgeReverseParseWorkerResponse>) => {
      const message = event.data
      // O worker terminou: libera o single-flight e cutuca o efeito de post para
      // reavaliar (pode haver um texto mais novo que ficou retido enquanto
      // ocupado). Feito ANTES do drop por obsolescência — mesmo um resultado
      // descartado significa que o worker está livre.
      reverseParseBusy.current = false
      setWorkerFreeNonce((n) => n + 1)
      // Dropa resultados obsoletos: por `requestId` (lado-código postou outro
      // pedido) E por `stateEpoch` (uma edição de BLOCO mudou o ir/blocksState
      // desde o post — ela tem precedência e não pode ser clobberada por um
      // reparse mais antigo que ainda estava no worker).
      if (
        isReverseParseResultStale({
          resultRequestId: message.requestId,
          currentRequestSeq: reverseParseRequestSeq.current,
          epochAtPost: epochAtPost.current,
          currentStateEpoch: stateEpoch.current,
          codeEpochAtPost: bridgeCodeEpochAtPost.current,
          currentCodeEpoch: projectStoreApi.getState().bridgeCodeEditEpoch,
        })
      ) {
        return
      }
      if ('error' in message) {
        pushLogRef.current({
          source: PREVIEW_MESSAGE_SOURCE,
          kind: 'error',
          parts: [`Erro ao sincronizar código -> blocos: ${message.error}`],
          timestamp: Date.now(),
        })
        return
      }

      const result = message.result
      setParseDiagnostics(result.diagnostics)
      // Todo desfecho de SUCESSO abaixo significa "os blocos/IR refletem os
      // arquivos até a época capturada no post" — inclusive os atalhos que não
      // tocam o store (IR igual / generated-match): a igualdade É a prova da
      // sincronia. Falha de parse (branch de erro acima) NÃO marca: os blocos
      // seguem defasados e a trava anti-regeneração continua de pé.
      const markSynced = () =>
        projectStoreApi.getState().markBridgeBlocksSynced(bridgeCodeEpochAtPost.current)
      // O sourcemap é responsabilidade do efeito acima (derivado do `ir` do
      // store): quando este handler adota um novo `ir`, o efeito regenera o
      // sourcemap com as chaves certas. Nos atalhos abaixo o `ir` exibido não
      // muda, então o sourcemap atual continua válido.
      if (result.kind !== 'parsed' || !result.ir) {
        // 'generated-match': os arquivos já batem com o que o IR gera.
        if (result.kind === 'generated-match') markSynced()
        return
      }
      // Lê o `ir`/`blocksState` FRESCOS do store (closure obsoleta dropava o
      // resultado quando uma edição de bloco mudava o `ir` durante o parse).
      const currentProject = javaScriptProject(projectStoreApi.getState().project)
      const currentIR = currentProject?.ir ?? null
      if (deepEqualIR(result.ir, currentIR)) {
        markSynced()
        return
      }
      // Mudança só na casca (head/doctype) ou nos ids — os blocos não representam
      // isso. Atualiza a casca SEM reconstruir o workspace, preservando o layout
      // do aluno (ex.: colunas separadas de JS) em edições cosméticas no código.
      if (currentIR && irBlockStructureEqual(result.ir, currentIR)) {
        applyProjectStateRef.current({ ir: { ...currentIR, htmlShell: result.ir.htmlShell } })
        markSynced()
        return
      }
      // Modelo de áreas: o reverse-parse reconstrói Estrutura, Aparência,
      // Meus moldes, Ao iniciar, Quando acontecer e Enquanto estiver rodando a
      // partir da IR. Rascunhos não estão na IR, então não voltam — esperado ao
      // sincronizar pelo código.
      // `omitEmptyAuxFrames`: HTML/CSS vazios NÃO ressuscitam num projeto só-JS
      // (ex.: Canvas 3D) a cada ida-e-volta pela Ponte.
      applyProjectStateRef.current({
        ir: result.ir,
        blocksState: buildWorkspaceStateFromIR(result.ir, { omitEmptyAuxFrames: true }),
      })
      markSynced()
    }
    worker.onerror = (event) => {
      // Worker falhou: também libera o single-flight, senão um erro travaria os
      // posts seguintes (busy ficaria true para sempre).
      reverseParseBusy.current = false
      setWorkerFreeNonce((n) => n + 1)
      pushLogRef.current({
        source: PREVIEW_MESSAGE_SOURCE,
        kind: 'error',
        parts: [`Erro no worker de sincronização: ${event.message}`],
        timestamp: Date.now(),
      })
    }
    return () => {
      reverseParseRequestSeq.current += 1
      reverseParseWorkerRef.current = null
      // Worker recriado/desmontado: zera o single-flight para o próximo não
      // nascer travado.
      reverseParseBusy.current = false
      worker.onmessage = null
      worker.onerror = null
      worker.terminate()
    }
  }, [projectStoreApi])

  // Ao entrar num projeto que TEM IR mas ainda não tem `blocksState` — ou tem
  // um `blocksState` VAZIO (sobra de um ciclo anterior em que o sanitizer
  // descartava o estado salvo) — deriva os blocos do IR. Sem isso, o
  // reverse-parse cairia no atalho "generated-match" (o IR já bate com os
  // arquivos) e nunca construiria os blocos: o aluno via o código mas não os
  // blocos até recortar/colar. Quando não há IR, o reverse-parse cuida.
  // ⚠️ Não derivar enquanto a partição real hidrata ('pending'): sujaria o
  // projeto e descartaria o layout salvo prestes a chegar (mesmo gate do
  // BlocksMode).
  useEffect(() => {
    if (!hasProject || !ir) return
    if (blocksHydration === 'pending') return
    if (!isBlocksStateEmpty(blocksState)) return
    const behavior = normalizeSZIR(ir).behavior
    if (ir.html.length === 0 && ir.css.length === 0 && !hasBehaviorStatements(behavior)) return
    const derived = buildWorkspaceStateFromIR(ir, { omitEmptyAuxFrames: true })
    if (isBlocksStateEmpty(derived)) return
    applyProjectState({ blocksState: derived })
  }, [hasProject, blocksState, ir, blocksHydration, applyProjectState])

  // O código que não vira blocos aparece também na aba Problemas da gaveta (redesenho do
  // clássico, 11/2026); sai quando o código volta a fazer sentido ou a Ponte fecha.
  const diagnosticsApi = useDiagnosticsStoreApi()
  const codeIssueMessage = parseError?.message ?? null
  const codeIssueKind = parseError?.kind === 'semanticError' ? 'semantic' : 'syntax'
  useEffect(() => {
    diagnosticsApi
      .getState()
      .setCodeIssue(codeIssueMessage ? { kind: codeIssueKind, message: codeIssueMessage } : null)
  }, [diagnosticsApi, codeIssueMessage, codeIssueKind])
  useEffect(() => () => diagnosticsApi.getState().setCodeIssue(null), [diagnosticsApi])

  // Centraliza erros de parse no Console — evitamos painel próprio para
  // que todo aviso/erro da IDE viva num só lugar.
  useEffect(() => {
    const message = parseError?.message ?? null
    if (message === lastReportedParseError.current) return
    lastReportedParseError.current = message
    if (!message) return
    pushLog({
      source: PREVIEW_MESSAGE_SOURCE,
      kind: 'error',
      parts: [
        `${parseError?.kind === 'semanticError' ? 'Código incompatível com as áreas' : 'Erro de sintaxe'}: ${message}`,
      ],
      timestamp: Date.now(),
    })
  }, [parseError, pushLog])

  // Reverso: ao mudar arquivos, reparse → atualiza IR (que regenera arquivos
  // no próximo ciclo? Não — em modo Ponte, o blocosToFiles vem dos blocos,
  // então só atualizamos IR. UI/Blocks reagirão à mudança do IR via load.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `workerFreeNonce` é só um gatilho de re-execução (single-flight do worker), não é lido no corpo
  useEffect(() => {
    if (!hasProject) return
    const reverseParseChars = debouncedHtml.length + debouncedCss.length + debouncedJs.length
    if (reverseParseChars > MAX_BRIDGE_REVERSE_PARSE_CHARS) {
      setParseDiagnostics([])
      // Zera o snapshot: ao voltar para baixo do limite, a PRIMEIRA edição
      // sub-limite deve sempre reparsear (sem isso, um snapshot velho idêntico
      // ao texto reduzido faria o atalho abaixo pular o reparse).
      lastSnapshot.current = null
      if (!lastReportedLargeProject.current) {
        pushLog({
          source: PREVIEW_MESSAGE_SOURCE,
          kind: 'warn',
          parts: [
            'Projeto muito grande: sincronização código -> blocos pausada para manter a interface responsiva.',
          ],
          timestamp: Date.now(),
        })
        lastReportedLargeProject.current = true
      }
      return
    }
    lastReportedLargeProject.current = false

    const worker = reverseParseWorkerRef.current
    if (!worker) return

    const last = lastSnapshot.current
    if (
      last &&
      last['index.html'] === debouncedHtml &&
      last['style.css'] === debouncedCss &&
      last['script.js'] === debouncedJs
    ) {
      return
    }
    // Worker ainda processando o parse anterior: NÃO enfileira um 2º. Retornamos
    // SEM tocar `lastSnapshot`, então ao liberar (workerFreeNonce muda → o efeito
    // re-roda) este texto (ou um mais novo) será reprocessado e postado uma vez.
    if (reverseParseBusy.current) return
    const currentFiles: GeneratedFiles = {
      'index.html': debouncedHtml,
      'style.css': debouncedCss,
      'script.js': debouncedJs,
    }
    // O HTML é parseado AQUI, na main thread, porque depende do `DOMParser`
    // nativo — que não existe em `WorkerGlobalScope`. `extractInlineAssets`
    // também resolve de onde vêm CSS/JS (arquivo externo vs. `<style>`/`<script>`
    // inline) e grava o `placement` na casca. O resultado (objetos planos)
    // viaja serializável ao worker, que faz o trabalho pesado (Babel/CSS).
    let assets: ReturnType<typeof extractInlineAssets>
    const cssExternal = debouncedCss.trim() !== ''
    const jsExternal = debouncedJs.trim() !== ''
    const cached = inlineAssetsCache.current
    if (
      cached &&
      cached.html === debouncedHtml &&
      cached.cssExternal === cssExternal &&
      cached.jsExternal === jsExternal
    ) {
      // HTML e o MODO (inline/externo) de CSS/JS inalterados: a árvore HTML e a
      // casca não mudam. Reusamos o parse e só repassamos as fontes externas
      // atuais (as inline já vivem dentro do HTML, que não mudou).
      assets = {
        ...cached.result,
        cssSource: cssExternal ? debouncedCss : cached.result.cssSource,
        jsSource: jsExternal ? debouncedJs : cached.result.jsSource,
      }
    } else {
      try {
        assets = extractInlineAssets(debouncedHtml, debouncedCss, debouncedJs)
      } catch (err) {
        pushLog({
          source: PREVIEW_MESSAGE_SOURCE,
          kind: 'error',
          parts: [
            `Erro ao sincronizar código -> blocos: ${err instanceof Error ? err.message : String(err)}`,
          ],
          timestamp: Date.now(),
        })
        return
      }
      inlineAssetsCache.current = { html: debouncedHtml, cssExternal, jsExternal, result: assets }
    }

    // Só marca como processado DEPOIS de `extractInlineAssets` ter dado certo e
    // imediatamente antes de postar: um snapshot que lança não pode ser lembrado
    // como já processado (senão uma edição idêntica posterior seria pulada).
    lastSnapshot.current = currentFiles
    const requestId = reverseParseRequestSeq.current + 1
    reverseParseRequestSeq.current = requestId
    // Memoriza o epoch vigente: o handler dropa o resultado se uma edição de
    // bloco avançar o epoch enquanto este reparse está no worker.
    epochAtPost.current = stateEpoch.current
    bridgeCodeEpochAtPost.current = debouncedReverseParseInput.codeEpoch
    // O handler (onmessage/onerror) é PERSISTENTE — instalado uma vez na criação
    // do worker — e despacha por `requestId`. Aqui só postamos o pedido.
    worker.postMessage({
      requestId,
      files: currentFiles,
      html: assets.html,
      htmlShell: assets.htmlShell,
      cssSource: assets.cssSource,
      jsSource: assets.jsSource,
      ir: javaScriptProject(projectStoreApi.getState().project)?.ir ?? null,
      projectName,
      installedExtensionIds: installedExtensions.map((extension) => extension.id),
    })
    // A partir daqui o worker está ocupado até responder (single-flight).
    reverseParseBusy.current = true
  }, [
    debouncedHtml,
    debouncedCss,
    debouncedJs,
    debouncedReverseParseInput.codeEpoch,
    hasProject,
    installedExtensions,
    projectName,
    projectStoreApi,
    pushLog,
    // Re-roda quando o worker libera: posta o texto mais novo retido enquanto
    // ocupado (single-flight com coalescing para o último).
    workerFreeNonce,
  ])

  if (!hasProject) return <div />

  const codeEditor = (
    <div className="flex h-full min-h-0 flex-col">
      {guidedCodeReadOnly ? (
        <p
          className="shrink-0 border-sz-border border-b bg-sz-panel px-3 py-2 text-sm text-sz-fg"
          role="note"
        >
          O código acompanha seus blocos. Nesta atividade, faça as mudanças nos blocos ou nos
          cartões para preservar os cadeados e as lacunas.
        </p>
      ) : null}
      <div className="min-h-0 flex-1">
        <Suspense
          fallback={
            <EditorSkeleton
              message="Carregando editor de código…"
              kids={{ titulo: 'Abrindo o código', icone: CodeXml }}
            />
          }
        >
          <BridgeCodeEditor
            files={filesArray}
            readOnly={guidedCodeReadOnly}
            modelPathPrefix={projectId}
            hiddenAreas={hiddenCanvas3DAreas}
            tabsRightSlot={
              <div className="flex items-center gap-1">
                {hasCanvas3DInternals && (
                  <button
                    type="button"
                    onClick={() => setShowCanvas3DInternals((visible) => !visible)}
                    aria-pressed={showCanvas3DInternals}
                    title={
                      showCanvas3DInternals
                        ? t('bridge.hideGeneratedInternals')
                        : t('bridge.showGeneratedInternals')
                    }
                    className="sz-code-btn rounded px-2 py-1 text-xs font-medium text-sz-fg hover:bg-sz-bg"
                  >
                    {showCanvas3DInternals
                      ? t('bridge.hideGeneratedInternals')
                      : t('bridge.showGeneratedInternals')}
                  </button>
                )}
              </div>
            }
            onChange={(name, value) => {
              if (
                files &&
                (name === 'index.html' || name === 'style.css' || name === 'script.js')
              ) {
                if (guidedCodeReadOnly) return { rejectedValue: files[name] }
                setFiles({ ...files, [name]: value })
              }
            }}
            highlight={monacoHighlight}
            // Sincronização código→bloco: só em gesto EXPLÍCITO (clique/navegação
            // — `pos.explicit`), nunca ao digitar. Do outro lado, o BlocklyPanel
            // apenas seleciona e SÓ recentraliza o canvas se o bloco estiver fora
            // da viewport, então o acoplamento não sacode a edição.
            onCursorChange={handleCursorChange}
          />
        </Suspense>
      </div>
      <InventorVocabulario />
    </div>
  )

  const stagePreview = (
    <ClassicStage
      subject={stageSubject}
      phone={stage.phone}
      cards="all"
      onToggleLarge={isNarrow ? undefined : stage.toggleLarge}
      onShowBlock={stage.showBlock}
      onOpenProblems={stage.openProblems}
      liveTargets={stage.stageLiveTargets}
    >
      <PreviewIframe />
    </ClassicStage>
  )

  if (isNarrow) {
    return (
      <div className="flex h-full w-full min-h-0 flex-col">
        <ModeLimitationsNotice />
        <div className="min-h-0 flex-1">
          <NarrowPanels
            editorPanes={[
              {
                id: 'blocks',
                label: t('tab.blocks'),
                content: <BlocklyPanel />,
                onSelect: () => editorHistory?.markActive('blocks'),
              },
              {
                id: 'code',
                label: t('tab.code'),
                content: codeEditor,
                onSelect: () => editorHistory?.markActive('code'),
              },
            ]}
            preview={previewAvailable ? stagePreview : undefined}
            previewRequest={stage.previewRequest}
            dock={<ClassicDock variant="tab" onRevealBlock={stage.revealBlocks} />}
            editorRequest={stage.editorRequest}
            dockRequest={stage.dockRequest}
            onActiveChange={stage.setNarrowTab}
            editorOverlay={stage.phone && previewAvailable ? <ClassicRunFab /> : undefined}
          />
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full w-full min-h-0 flex-col">
      <ModeLimitationsNotice />
      <PanelGroup ref={stage.group} direction="horizontal" className="min-h-0 w-full flex-1">
        <Panel id="bridge-blocks" order={1} defaultSize={35} minSize={20}>
          <BlocklyPanel />
        </Panel>
        <PanelResizeHandle className="sz-resize-handle sz-resize-handle--vertical" />
        <Panel id="bridge-code" order={2} defaultSize={showPreview ? 35 : 65} minSize={20}>
          {codeEditor}
        </Panel>
        {showPreview && (
          <>
            <PanelResizeHandle className="sz-resize-handle sz-resize-handle--vertical" />
            <Panel id="bridge-preview" order={3} defaultSize={30} minSize={15}>
              {stagePreview}
            </Panel>
          </>
        )}
      </PanelGroup>
    </div>
  )
}
