import { parse } from '@babel/parser'
import { isReservedProjectFileName, normalizeExtraFileName } from '#core'
import type { ExtensionPermission } from '#extensions'
import { buildCheckScopeBootstrap } from '../check/checkScopeBootstrap'
import { escapeScriptContent, escapeStyleContent } from '../generators/escape'
import { gameUiFontBootstrapScript, gameUiFontIdOrDefault } from '../official-extensions/gameUiFont'
import { buildAssetsRuntime } from './assetsBridge'
import { buildAudioRuntime } from './audioBridge'
import { buildPreviewCSPMetaTag, type PreviewSecurityProfile } from './csp'
import { rewriteCssAssetUrls } from './cssAssets'
import { type PreparedPreviewPrelude, readPreviewPrelude } from './executionPrelude'
import { prepareHtmlEventHandlers } from './htmlEventHandlers'
import { buildInputBridgeRuntime } from './inputBridge'
import { buildInterceptorScript } from './interceptors'
import { buildLoopGuardRuntime, instrumentLoops } from './loopGuard'
import { buildModalGuardRuntime } from './modalGuard'
import { buildPermissionGuardRuntime } from './permissionGuard'
import { scriptIntegrity } from './scriptIntegrity'
import { buildScriptSourceGuardRuntime } from './scriptSourceGuard'
import { buildScrollKeyGuardRuntime } from './scrollKeyGuard'
import { buildSnapshotBridgeRuntime } from './snapshotBridge'
import { buildStorageBridgeRuntime } from './storageBridge'
import { transpileExtra } from './transpile'

export interface PreviewExtraFile {
  /** Nome relativo (ex.: `utils.js`, `cores.css`, `tipos.ts`). */
  name: string
  language: 'html' | 'css' | 'javascript' | 'typescript'
  content: string
}

export interface BuildPreviewDocInput {
  html: string
  css: string
  js: string
  /** Scripts adicionais (ex.: runtimes de extensões oficiais instaladas). */
  extensionScripts?: string[]
  /** Execution-owned packaging, prepared in memory; never read from the project document. */
  executionPrelude?: PreparedPreviewPrelude
  /** Trusted opt-in diagnostics; initialized before extensions and any student HTML. */
  runtimeInspection?: boolean
  /** Private host-owned observer nonce; never read from project metadata. */
  checkScope?: string
  /** Arquivos extras criados pelo aluno (Fase 3). */
  extraFiles?: PreviewExtraFile[]
  /**
   * Origem da app, usada como `targetOrigin` do postMessage dos interceptors
   * (defesa em profundidade). Quando ausente, usa `'*'`.
   */
  parentOrigin?: string
  /**
   * Permissões concedidas (união dos manifests das extensões instaladas). O
   * permissionGuard usa isto + a baseline do aluno para liberar/travar rede.
   */
  installedPermissions?: readonly ExtensionPermission[]
  /** Origens liberadas pelo professor para fetch/XHR (opt-in). */
  fetchAllowedOrigins?: readonly string[]
  /** Perfil de subrecursos: editor criativo ou player público estrito. */
  securityProfile?: PreviewSecurityProfile
  /** Orçamento de tempo síncrono do loopGuard (ms). */
  loopBudgetMs?: number
  /**
   * Snapshot do `localStorage` persistido deste projeto, semeado no bridge de
   * armazenamento (src/preview/storageBridge.ts) para que os blocos "guardar/ler"
   * funcionem e o estado sobreviva ao recarregar. Ausente/vazio = começa zerado.
   */
  localStorageSnapshot?: Record<string, string>
  /** Projeto deste doc — carimbado nas mensagens de escrita do bridge. */
  storageProjectId?: string
  /**
   * Manifesto de assets embutidos do projeto (`nome → data:URL`), semeado em
   * `window.__SZGAME_ASSETS` pelo assetsBridge para os blocos de imagem do
   * game-2d. Ausente/vazio = sem assets (jogos só-fillRect seguem funcionando).
   */
  assets?: Record<string, string>
  /**
   * Manifesto de METADADOS de preview dos assets (`assetMetaManifest` do core —
   * hoje só `tilemap`), semeado em `window.__SZGAME_ASSET_META` no MESMO script
   * do assetsBridge. Ausente/vazio = saída idêntica à de antes.
   */
  assetsMeta?: Record<string, import('#core').ProjectAssetPreviewMeta>
  /**
   * Manifesto `nome → dataUrl` dos assets de ÁUDIO (`soundManifest` do core),
   * semeado em `window.__SZGAME_SOUNDS` no MESMO script do assetsBridge. O runtime
   * toca com `new Audio(dataUrl)`. Ausente/vazio = saída idêntica à de antes.
   */
  sounds?: Record<string, string>
  /**
   * Binários 3D (modelo GLB / céu HDR) do projeto — semeados em
   * . Canal PRÓPRIO: o manifesto de imagem filtra por
   *  e descartaria um  em silêncio.
   */
  models3d?: Record<string, import('#core').Asset3DManifestEntry>
  /** Scene manifests/fields plus ID references to the existing image/model channels. */
  cenas3d?: import('../core/scene3d/transporte').TransporteDeCenas3D
  /**
   * A fonte da interface do JOGO, já resolvida por quem monta o documento.
   *
   * ⚠️ Vem pronta de fora porque os dados da fonte são carregados sob demanda (um
   * chunk por fonte) e este montador é síncrono. Ausente = os runtimes de extensão
   * caem na reserva de sistema; presente = só a fonte ESCOLHIDA viaja, e nenhuma
   * das outras quatro entra no documento.
   */
  gameUiFont?: { id: string; family: string; css: string }
  /**
   * Módulos ESM de extensões instaladas (`specifier → URL`, ex.:
   * `{ three: 'https://esm.sh/three@0.180.0' }`). Entram no importmap e suas
   * URLs (e, no esm.sh, o prefixo do pacote pinado) são liberadas no
   * `script-src` da CSP.
   */
  extensionImports?: Record<string, string>
}

/**
 * Combina os arquivos do usuário + interceptors + extensões em um único
 * documento HTML que é atribuído como srcdoc do iframe sandboxed.
 *
 * Arquivos extras:
 * - `.html` → fragmento inserido no `<body>` antes do script principal.
 * - `.css` → inline como `<style>` adicional.
 * - `.js`  → cada um vira `<script type="module">` com `data:text/javascript;base64,…`
 *   no source. Importmap mapeia `./nome.js` para o data URL — assim
 *   `import { algo } from './utils.js'` funciona dentro do iframe sandbox
 *   sem allow-same-origin (data: URLs são opacas e self-contained).
 */
export function buildPreviewDoc(input: BuildPreviewDocInput): string {
  const scriptHashes = new Set<string>()
  const eventHandlerHashes = new Set<string>()
  const trustedScriptTag = (code: string, attrs: Record<string, string> = {}): string => {
    const content = inlineScriptContent(code)
    scriptHashes.add(scriptIntegrity(content))
    return scriptTagContent(content, attrs)
  }
  const authorizeDataScript = (code: string): AuthorizedDataScript => {
    // O hash segue na CSP, mas não vira SRI: `data:` não é elegível para
    // integridade e o Firefox recusaria o recurso.
    scriptHashes.add(scriptIntegrity(code))
    return { url: `data:text/javascript;base64,${base64Encode(code)}` }
  }
  const userHtml = input.html.trim()
  const split = splitHtml(userHtml)
  // `<script>` INLINE no HTML do aluno (index.html) também passa pela guarda de
  // loop: sem isto, `<script>while(true){}</script>` colado no index escapava o
  // loopGuard (que só instrumentava o JS canônico) e congelava a aba — o mesmo
  // que a Camada A promete cortar. Ver instrumentInlineScripts.
  const prepareHandlers = (html: string): string => {
    const prepared = prepareHtmlEventHandlers(html)
    for (const hash of prepared.hashes) eventHandlerHashes.add(hash)
    return prepared.html
  }
  const headInner = prepareHandlers(instrumentInlineScripts(split.headInner, authorizeDataScript))
  const bodyInner = prepareHandlers(instrumentInlineScripts(split.bodyInner, authorizeDataScript))

  // Quando há módulos ESM de extensão (ex.: three), os scripts que os usam
  // PRECISAM ser `type="module"` (importmap). Módulos são DEFERIDOS e rodam em
  // ordem após o parse — então o bootstrap da extensão (que importa three e
  // define window.SZGame3D) executa ANTES do código do aluno, que também vira
  // module para enxergar o global. (Caso comum sem isso: o script clássico do
  // aluno roda durante o parse, antes do module da extensão → SZGame3D undefined.)
  const needsModules = Object.keys(input.extensionImports ?? {}).length > 0
  // A blocking classic data script runs the official bootstrap/engine before any author HTML,
  // including when the project's own imports require deferred modules. No author source wraps.
  const executionPreludeTag = input.executionPrelude
    ? `${scriptTag('', { src: authorizeDataScript(readPreviewPrelude(input.executionPrelude)).url })}\n`
    : ''
  const extScripts = (input.extensionScripts ?? [])
    .map((s) => trustedScriptTag(s, needsModules ? { type: 'module' } : {}))
    .join('\n')
  // A deferred module must never let earlier student HTML forge a runtime observer.
  // Group gestures are deliberately unavailable in that environment until separately qualified.
  const runtimeInspectorsTag = input.runtimeInspection
    ? trustedScriptTag(`window.__SZSTUDIO_RUNTIME_INSPECTORS = Object.create(null);
Object.defineProperty(window, '__SZSTUDIO_RUNTIME_INSPECTORS', { value: window.__SZSTUDIO_RUNTIME_INSPECTORS, writable: false, configurable: false });
${needsModules ? "Object.defineProperty(window.__SZSTUDIO_RUNTIME_INSPECTORS, 'game-2d:observation', { value: null, writable: false, configurable: false });" : ''}`)
    : ''
  const safeExtraFiles = (input.extraFiles ?? [])
    .map((file) => {
      const safeName = normalizeExtraFileName(file.name)
      if (safeName && isReservedProjectFileName(safeName)) return null
      return safeName ? { ...file, name: safeName } : null
    })
    .filter((file): file is PreviewExtraFile => Boolean(file))

  const extraHtml = safeExtraFiles
    .filter((f) => f.language === 'html')
    .map((f) =>
      prepareHandlers(instrumentInlineScripts(splitHtml(f.content).bodyInner, authorizeDataScript)),
    )
    .filter(Boolean)
    .join('\n')

  // `url(<nome-de-asset>)` no CSS resolve para o data:URL do manifest — ANTES do
  // escapeStyleContent (data URLs são base64/mime, sem `</style`). O CSS
  // persistido do projeto fica intocado; a troca vive só neste documento.
  const cssAssets = input.assets ?? {}
  const extraCss = safeExtraFiles
    .filter((f) => f.language === 'css')
    .map(
      (f) =>
        `<style data-file="${escapeAttr(f.name)}">${escapeStyleContent(rewriteCssAssetUrls(f.content, cssAssets))}</style>`,
    )
    .join('\n')

  // Extras de script (JS e TS): cada um é transpilado (TS/TSX/JSX → JS via
  // Sucrase; .js/.mjs passam direto), instrumentado contra loop infinito (código
  // do aluno), vira data URL e entra no importmap. Para extras TS, mapeamos
  // também as formas comuns de import (`./nome`, `./nome.js`) além de `./nome.ts`.
  const extraJsFiles = safeExtraFiles.filter(
    (f) => f.language === 'javascript' || f.language === 'typescript',
  )
  const importmap: Record<string, string> = {}
  // Módulos ESM de extensões (specifier → URL pinada, ex.: three via CDN).
  for (const [spec, url] of Object.entries(input.extensionImports ?? {})) {
    if (spec && typeof url === 'string') importmap[spec] = url
  }
  for (const file of extraJsFiles) {
    const transpiled = transpileExtra(file.name, file.content)
    const asset = authorizeDataScript(instrumentLoops(transpiled))
    for (const key of importmapKeysFor(file.name)) {
      // Skip-on-conflict: o PRIMEIRO specifier (módulo de extensão ou extra
      // anterior, ex.: `utils.ts` vs `utils.js` que ambos mapeiam `./utils`)
      // vence. Sobrescrever quebraria silenciosamente o import que já resolvia.
      if (key in importmap) {
        console.warn(
          `[studio] Specifier de importmap em conflito ignorado: "${key}" (de "${file.name}").`,
        )
        continue
      }
      importmap[key] = asset.url
    }
  }
  // Invariante: o JSON do importmap NÃO passa por escapeScriptContent (suas
  // inserções de `\` são escapes inválidos de JSON e quebrariam o JSON.parse do
  // navegador). A ÚNICA substituição segura para JSON é neutralizar o fechamento
  // literal `</script` (que encerraria o elemento cedo): `<\/script` é JSON
  // válido (`\/` ≡ `/`) e o tokenizer HTML não fecha o <script>.
  const importmapTag =
    Object.keys(importmap).length > 0
      ? trustedScriptTag(
          // Sem `integrity`: a chave aplicaria SRI às `data:` URLs dos módulos
          // extras, que o Firefox recusa pelo mesmo motivo do script canônico.
          JSON.stringify({ imports: importmap }).replace(/<\/script/gi, '<\\/script'),
          {
            type: 'importmap',
          },
        )
      : ''

  // O CSS canônico entra como <style> inline para não depender de fetch
  // de style.css (iframe sandbox sem allow-same-origin não consegue resolver
  // hrefs relativos a parent). Assets por nome resolvem para data:URL aqui.
  const styleTag = input.css
    ? `<style>${escapeStyleContent(rewriteCssAssetUrls(input.css, cssAssets))}</style>`
    : ''

  // O JS canônico vira <script type="module"> APENAS quando o PRÓPRIO código do
  // aluno usa import/export (precisa do importmap dos extras). Senão é clássico,
  // para preservar funções globais e handlers `onclick="..."` da página do aluno
  // — em module, nomes do topo não viram globais e o `onclick` quebraria. Erros
  // continuam capturados pelo interceptor global. A detecção de module usa o JS
  // ORIGINAL (a guarda de loop não adiciona import/export); o conteúdo executado
  // é o instrumentado.
  const jsNeedsModule = javaScriptNeedsModule(input.js)
  const instrumentedJs = instrumentLoops(input.js)
  // ⚠️ Em TODOS os caminhos o JS do aluno é emitido como script EXTERNO via
  // `data:text/javascript;base64,…`, NÃO inline. Motivo: inline o conteúdo
  // passaria por `escapeScriptContent`, que insere `\` em `</script`, `<!--` e
  // `<script` — neutralização que corrompe literais legítimos do aluno (um regex
  // `/<!--/u` vira `/<\!--/u` → SyntaxError; `/<\/script>/` muda de significado).
  // A data: URL é opaca e self-contained (não passa pelo tokenizer HTML do
  // documento pai), então dispensa esse escape e preserva o código verbatim.
  // Semântica preservada por tipo:
  //  - module (jsNeedsModule): external type="module" — importmap resolve igual,
  //    escopo de módulo é idêntico inline vs externo.
  //  - clássico (default): external SEM defer — script clássico externo mantém
  //    escopo global (globais/onclick funcionam) e roda na ordem do documento
  //    (data: URL não faz round-trip de rede).
  //  - clássico DEFERIDO (needsModules e !jsNeedsModule): external + `defer` —
  //    escopo global + ordem APÓS o module da extensão (que define p.ex.
  //    window.SZGame3D). `<script defer>` INLINE é ignorado, por isso externo.
  const jsNeedsDeferredClassic = !jsNeedsModule && needsModules
  let userScript = ''
  if (instrumentedJs) {
    const asset = authorizeDataScript(instrumentedJs)
    // Marca o script do ALUNO para o interceptor: o window.onerror recebe o
    // `src` do script que lançou, e comparar a CAUDA da data URL distingue o
    // script.js do aluno dos runtimes de extensão/extras. É o que permite ao
    // Console apontar o BLOCO culpado só para erro do código dele (a linha do
    // onerror é relativa ao script externo, e o instrumentLoops não insere
    // quebras de linha — o número de linha bate com o script.js exibido).
    const tagTail = trustedScriptTag(
      `window.__SZ_USER_JS_TAIL=${JSON.stringify(asset.url.slice(-64))};`,
    )
    if (jsNeedsModule) {
      userScript = `${tagTail}\n${scriptTag('', { type: 'module', src: asset.url })}`
    } else if (jsNeedsDeferredClassic) {
      userScript = `${tagTail}\n${scriptTag('', { defer: '', src: asset.url })}`
    } else {
      userScript = `${tagTail}\n${scriptTag('', { src: asset.url })}`
    }
  }

  // Camadas de segurança no <head>, em ordem (defesa em profundidade):
  // CSP → interceptor (console/erros/heartbeat) → permissionGuard (rede) →
  // loopGuard (runtime do __szLoopTick) → modalGuard (rate-limit de alert/confirm/
  // prompt) → scriptSourceGuard → inputBridge → scrollKeyGuard → storageBridge (localStorage shim) → assetsBridge
  // (window.__SZGAME_ASSETS) → IMPORTMAP → scripts de extensão (NÃO instrumentados)
  // → estilos → conteúdo do <head> do aluno → corpo → código do aluno. ⚠️ O
  // importmap PRECISA vir antes
  // de QUALQUER `<script type="module">`
  // (extScripts viram module quando há extensionImports) — senão o `import ...
  // from 'three'` falha com "Failed to resolve module specifier".
  const permissionGuard = buildPermissionGuardRuntime({
    granted: input.installedPermissions,
    fetchAllowedOrigins: input.fetchAllowedOrigins,
  })
  const permissionGuardTag = permissionGuard ? trustedScriptTag(permissionGuard) : ''
  const checkScopeTag = input.checkScope
    ? trustedScriptTag(buildCheckScopeBootstrap(input.checkScope))
    : ''
  const loopGuardTag = trustedScriptTag(buildLoopGuardRuntime(input.loopBudgetMs))
  // Guarda de modais (1st-party): limita a taxa de alert/confirm/prompt para uma
  // enxurrada não travar a aba — sem REMOVER a permissão (`alert` é bloco ensinado,
  // o `allow-modals` continua). Vem DEPOIS do loopGuard e ANTES de extensões/aluno.
  const modalGuardTag = trustedScriptTag(buildModalGuardRuntime())
  // `script-src data:` é necessário no Firefox; esta guarda recusa scripts
  // data:/blob: criados em runtime antes de qualquer código do aluno executar.
  const scriptSourceGuardTag = trustedScriptTag(buildScriptSourceGuardRuntime())
  // Bridge de entrada: window.__szInput (teclado + ponteiro) — sempre presente,
  // para os blocos "a tecla … está apertada?" e "x/y do mouse/dedo" do caminho
  // "na mão" funcionarem em qualquer projeto, sem a extensão Jogo 2D.
  const inputBridgeTag = trustedScriptTag(
    buildInputBridgeRuntime(input.parentOrigin, input.storageProjectId),
  )
  // Guarda das teclas de navegação: as setas do jogo não rolam a página de FORA (a aula rolava
  // junto com o personagem). Só cancela quando não há o que rolar dentro do jogo.
  const scrollKeyGuardTag = trustedScriptTag(buildScrollKeyGuardRuntime())
  // Bridge de som: window.__szAudio — mesma ideia, para os blocos da categoria
  // 🔊 Som do núcleo tocarem os arquivos que a criança enviou sem depender de
  // nenhuma extensão de jogo. Lê o mesmo __SZGAME_SOUNDS do bridge de assets.
  const audioBridgeTag = trustedScriptTag(buildAudioRuntime())
  // Bridge de armazenamento: shima localStorage/sessionStorage (a origem opaca do
  // sandbox os faria LANÇAR) e espelha o store `local` ao parent. Vem antes do
  // importmap/extensões/aluno para que `localStorage` já exista quando rodarem.
  const storageBridgeTag = trustedScriptTag(
    buildStorageBridgeRuntime({
      localSnapshot: input.localStorageSnapshot,
      parentOrigin: input.parentOrigin,
      projectId: input.storageProjectId,
    }),
  )
  // Manifesto de assets (`window.__SZGAME_ASSETS`). Vem ANTES de importmap/extensões/
  // aluno para que os blocos de imagem (runtime SZGame2D) já o enxerguem. Semeadura
  // one-way (igual ao storageBridge): sem postMessage/targetOrigin. Omitido quando
  // não há assets (mantém o doc enxuto e idêntico para jogos legados só-fillRect).
  const hasAssets = input.assets && Object.keys(input.assets).length > 0
  const hasSounds = input.sounds && Object.keys(input.sounds).length > 0
  const has3D = input.models3d && Object.keys(input.models3d).length > 0
  // A FONTE do jogo. O `<style>` é estático (existe no parse, sem a corrida de
  // instalação que o bootstrap antigo tinha) e o script publica a família ANTES dos
  // scripts de extensão — é na primeira linha deles que ela é capturada.
  const gameUiFontTag = input.gameUiFont
    ? `<style data-sz-game-ui-font>${escapeStyleContent(input.gameUiFont.css)}</style>` +
      trustedScriptTag(
        gameUiFontBootstrapScript(
          input.gameUiFont.family,
          gameUiFontIdOrDefault(input.gameUiFont.id),
        ),
      )
    : ''
  const assetsBridgeTag =
    hasAssets || hasSounds || has3D || input.cenas3d
      ? trustedScriptTag(
          buildAssetsRuntime(
            input.assets,
            input.assetsMeta,
            input.sounds,
            input.models3d,
            input.cenas3d,
          ),
        )
      : ''
  // Bridge de FOTO: fica inerte até o editor pedir uma miniatura do jogo que já
  // está rodando na tela. É o que substitui abrir um iframe novo na saída (ver
  // `snapshotBridge.ts`). Só entra quando há para quem responder.
  const snapshotBridgeTag = input.parentOrigin
    ? trustedScriptTag(
        buildSnapshotBridgeRuntime({
          parentOrigin: input.parentOrigin,
          projectId: input.storageProjectId,
        }),
      )
    : ''
  const interceptorTag = trustedScriptTag(buildInterceptorScript(input.parentOrigin))
  const cspMeta = buildPreviewCSPMetaTag({
    securityProfile: input.securityProfile,
    fetchAllowedOrigins: input.fetchAllowedOrigins,
    scriptAllowedUrls: extensionImportUrls(input.extensionImports),
    scriptHashes: [...scriptHashes],
    eventHandlerHashes: [...eventHandlerHashes],
  })

  return `<!doctype html>
<html lang="pt-BR">
<head>
${cspMeta}
<meta charset="UTF-8" />
${interceptorTag}
${permissionGuardTag}
${loopGuardTag}
${modalGuardTag}
${scriptSourceGuardTag}
${inputBridgeTag}
${scrollKeyGuardTag}
${audioBridgeTag}
${storageBridgeTag}
${snapshotBridgeTag}
${assetsBridgeTag}
${gameUiFontTag}
${runtimeInspectorsTag}${checkScopeTag ? `\n${checkScopeTag}` : ''}
${importmapTag}
${executionPreludeTag}${extScripts}
${styleTag}
${extraCss}
${headInner}
</head>
<body>
${bodyInner}
${extraHtml}
${userScript}
</body>
</html>`
}

/**
 * Instrumenta os `<script>` INLINE executáveis (sem `src`, type clássico ou
 * module) de um fragmento de HTML do aluno, externalizando-os para `data:` URL —
 * o MESMO tratamento do JS canônico (ver buildPreviewDoc). Dois ganhos:
 *  1. o conteúdo passa por `instrumentLoops`, fechando o furo em que um
 *     `<script>while(true){}</script>` no index.html escapava a Camada A do
 *     loopGuard e congelava a aba;
 *  2. a `data:` URL é opaca/self-contained, então o código vai verbatim sem
 *     passar pelo tokenizer HTML (um `</script>` literal no corpo do script não
 *     fecha a tag cedo).
 * Scripts com `src`, importmap/json/template e tags não-`<script>` passam intactos.
 * Externalizar um clássico preserva o escopo GLOBAL e a ordem de documento (igual
 * ao caminho do JS canônico); module continua deferido.
 */
interface AuthorizedDataScript {
  url: string
}

function instrumentInlineScripts(
  html: string,
  authorize: (code: string) => AuthorizedDataScript,
): string {
  if (!html || !/<script\b/i.test(html)) return html
  // O fechamento casa o que o TOKENIZER de HTML aceita como fim de <script>:
  // `</script` seguido de espaço/tab/quebra, `/` ou `>` (ex.: `</script >`,
  // `</script\n>`, `</script/>`). Só `<\/script>` deixava um `<script>while(true){}
  // </script >` ESCAPAR a instrumentação do loopGuard e congelar a aba.
  return html.replace(
    /<script\b([^>]*)>([\s\S]*?)<\/script\s*\/?\s*>/gi,
    (full, rawAttrs, content) => {
      const attrs = String(rawAttrs)
      if (/[\s"']src\s*=/i.test(attrs)) return full
      const type = (attrs.match(/\btype\s*=\s*["']?([^"'\s>]*)/i)?.[1] ?? '').toLowerCase()
      const isClassic =
        type === '' || type === 'text/javascript' || type === 'application/javascript'
      const isModule = type === 'module'
      if (!isClassic && !isModule) return full
      const code = String(content)
      if (!code.trim()) return full
      const asset = authorize(instrumentLoops(code))
      // Preserva atributos que não sejam `type`/`src`; reemite `type="module"`
      // quando for o caso (mantém o deferimento e o escopo de módulo).
      const keptAttrs = attrs
        .replace(/\btype\s*=\s*["']?[^"'\s>]*["']?/i, '')
        .replace(/\bintegrity\s*=\s*["']?[^"'\s>]*["']?/i, '')
        .replace(/\s+/g, ' ')
        .trim()
      const typeAttr = isModule ? ' type="module"' : ''
      return `<script${typeAttr}${keptAttrs ? ` ${keptAttrs}` : ''} src="${asset.url}"></script>`
    },
  )
}

function splitHtml(html: string): { headInner: string; bodyInner: string } {
  if (!/<html[\s>]/i.test(html)) {
    return { headInner: '', bodyInner: html }
  }
  const headMatch = html.match(/<head[^>]*>([\s\S]*?)<\/head>/i)
  const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)
  let headInner = headMatch?.[1] ?? ''
  headInner = headInner.replace(/<link[^>]*href=["'][^"']*style\.css["'][^>]*>/gi, '')
  // Quando há <html> mas FALTA <body>, não despejamos o documento inteiro no
  // corpo gerado (doctype + <html> + <head> completo viriam junto, duplicando o
  // <head> e renderizando o conteúdo do head como texto). Removemos doctype,
  // a casca <html>/</html> e o bloco <head>...</head> antes de usar como corpo.
  let bodyInner: string
  if (bodyMatch) {
    bodyInner = bodyMatch[1] ?? ''
  } else {
    bodyInner = html
      .replace(/<!doctype[^>]*>/gi, '')
      .replace(/<\/?html[^>]*>/gi, '')
      .replace(/<head[^>]*>[\s\S]*?<\/head>/gi, '')
  }
  bodyInner = bodyInner.replace(/<script[^>]*src=["'][^"']*script\.js["'][^>]*><\/script>/gi, '')
  return { headInner: headInner.trim(), bodyInner: bodyInner.trim() }
}

function escapeAttr(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/"/g, '&quot;')
}

/**
 * URLs/prefixos mínimos dos módulos oficiais, para a allowlist de script da CSP.
 *
 * O esm.sh responde ao entrypoint com imports relativos para arquivos internos.
 * Por isso, um pacote com versão exata autoriza também o prefixo daquele pacote
 * (`/three@0.180.0/`), sem autorizar a origem inteira nem outros pacotes.
 */
export function extensionImportUrls(imports?: Record<string, string>): string[] {
  if (!imports) return []
  const urls = new Set<string>()
  for (const value of Object.values(imports)) {
    try {
      const url = new URL(value)
      if (url.protocol !== 'https:' && url.protocol !== 'http:') continue
      if (url.username || url.password || url.hash) continue

      // A URL sem query é uma fonte CSP válida. Imports com query continuam
      // cobertos pelo prefixo pinado abaixo, pois a query não participa do
      // casamento de path da CSP.
      if (!url.search) urls.add(url.href)

      const pinnedPrefix = esmShPinnedPackagePrefix(url)
      if (pinnedPrefix) urls.add(pinnedPrefix)
    } catch {
      // URL inválida → ignora (o importmap também não a usará de forma útil).
    }
  }
  return Array.from(urls)
}

function esmShPinnedPackagePrefix(url: URL): string | null {
  if (url.hostname !== 'esm.sh') return null
  const parts = url.pathname.split('/').filter(Boolean)
  const packageParts = parts[0]?.startsWith('@') ? parts.slice(0, 2) : parts.slice(0, 1)
  if (packageParts.length === 0) return null

  const packagePath = packageParts.join('/')
  const versionSeparator = packagePath.lastIndexOf('@')
  const version = packagePath.slice(versionSeparator + 1)
  if (versionSeparator <= 0 || !/^\d+\.\d+\.\d+(?:-[A-Za-z0-9.-]+)?$/.test(version)) {
    return null
  }
  return `${url.origin}/${packagePath}/`
}

/**
 * Chaves de importmap para um extra. JS/MJS: `./nome.js` e `nome.js`. TS/TSX/JSX:
 * além de `./nome.ts`, mapeia também `./nome.js`/`./nome` (formas de import mais
 * comuns em TS) para a MESMA data URL transpilada.
 */
function importmapKeysFor(name: string): string[] {
  const keys = [`./${name}`, name]
  const base = name.match(/^(.*)\.(?:tsx?|jsx)$/i)?.[1]
  if (base) {
    keys.push(`./${base}.js`, `${base}.js`, `./${base}`, base)
  }
  return keys
}

function inlineScriptContent(code: string): string {
  return escapeScriptContent(code).replace(/\r\n?/g, '\n')
}

function scriptTagContent(content: string, attrs: Record<string, string> = {}): string {
  const attrText = Object.entries(attrs)
    .map(([name, value]) => ` ${name}="${escapeAttr(value)}"`)
    .join('')
  return `<script${attrText}>${content}</script>`
}

function scriptTag(code: string, attrs: Record<string, string> = {}): string {
  return scriptTagContent(inlineScriptContent(code), attrs)
}

function base64Encode(s: string): string {
  // btoa não lida bem com caracteres multi-byte; passamos por utf-8 → bytes → btoa.
  if (typeof btoa === 'function') {
    const bytes = new TextEncoder().encode(s)
    let bin = ''
    for (const byte of bytes) bin += String.fromCharCode(byte)
    return btoa(bin)
  }
  // Fallback Node (testes)
  // biome-ignore lint/suspicious/noExplicitAny: API Node opcional
  const Buf = (globalThis as any).Buffer
  return Buf ? Buf.from(s, 'utf-8').toString('base64') : s
}

/** The native parser distinguishes static ESM syntax from strings/comments,
 * including same-line exports and import.meta. Invalid code keeps its original
 * syntax diagnostic; module selection never repairs or rewrites the program.
 */
export function javaScriptNeedsModule(source: string): boolean {
  if (!/\b(?:import|export|await)\b/.test(source)) return false
  try {
    return (
      parse(source, {
        sourceType: 'unambiguous',
        allowReturnOutsideFunction: true,
        errorRecovery: true,
      }).program.sourceType === 'module'
    )
  } catch {
    return /^\s*(?:import|export)\b/m.test(source)
  }
}
