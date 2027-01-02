import { readFileSync, realpathSync } from 'node:fs'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import {
  buildClassicShellPage,
  CLASSIC_SHELL_PATH,
  classicShellHeaders,
} from '../../core/src/studio/classic-shell'
import {
  COMMITTED_KERNEL_FILE,
  COMMITTED_KERNEL_PUBLIC_PATH,
} from '../../multiplayer-sim/src/committedKernel'

// Dev server LOCAL do package (não deployado). Adaptado do vite.config do repo
// de origem (sistema-zero-studio/apps/studio): mantém plugins, optimizeDeps,
// worker es e os headers de cross-origin isolation que o WebContainer exige.
// Bundler e CSP de produção pertencem ao app consumidor (ver docs/embedding.md).
const here = import.meta.dirname
// Resolve from the original Core package, not Vite's temporary bundled config or a store layout.
const coreRequire = createRequire(resolve(here, '../../core/package.json'))
const coreZodDirectory = realpathSync(dirname(coreRequire.resolve('zod/package.json')))
const coreZodPathPattern = coreZodDirectory
  .split(/[\\/]/)
  .map((segment) => segment.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  .join('[\\\\/]')
const coreZodModules = new RegExp(`^${coreZodPathPattern}[\\\\/]`)
// Forward slashes: paths com backslash (Windows) não casam no glob de
// optimizeDeps.entries — o crawl silenciosamente não acha nada e o Vite
// re-otimiza (com full reload) na primeira navegação ao editor.
const r = (p: string) => resolve(here, p).replace(/\\/g, '/')
const isolationHeaders = {
  'Cross-Origin-Embedder-Policy': 'credentialless',
  'Cross-Origin-Opener-Policy': 'same-origin',
}

/**
 * A casca da prévia do Clássico (lote 3.2) servida pelo playground, para os testes de navegador.
 * O editor abre em 127.0.0.1 e busca a casca em localhost (ou o contrário): outro site.
 */
function classicShellRoute(): Plugin {
  const handle = (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    if (!req.url?.startsWith(CLASSIC_SHELL_PATH)) return next()
    const port = (req.headers.host ?? '').split(':')[1] ?? ''
    const origins = [`http://127.0.0.1:${port}`, `http://localhost:${port}`]
    res.writeHead(200, classicShellHeaders(origins))
    res.end(buildClassicShellPage(origins))
  }
  return {
    name: 'sz-classic-shell',
    configureServer: (server) => void server.middlewares.use(handle),
    configurePreviewServer: (server) => void server.middlewares.use(handle),
  }
}

/**
 * O kernel versionado do Multiplayer no mesmo caminho em que os apps o servem (`public/multiplayer`,
 * copiado no build por `multiplayer-sim/scripts/sync-kernel.mjs`). O laboratório confere o hash.
 */
function multiplayerKernelRoute(): Plugin {
  const file = resolve(here, '../../multiplayer-sim/kernel', COMMITTED_KERNEL_FILE)
  const handle = (req: IncomingMessage, res: ServerResponse, next: () => void) => {
    if (req.url?.split('?')[0] !== COMMITTED_KERNEL_PUBLIC_PATH) return next()
    res.writeHead(200, { 'Content-Type': 'application/wasm', 'Cache-Control': 'no-store' })
    res.end(readFileSync(file))
  }
  return {
    name: 'sz-multiplayer-kernel',
    configureServer: (server) => void server.middlewares.use(handle),
    configurePreviewServer: (server) => void server.middlewares.use(handle),
  }
}

export default defineConfig({
  root: here,
  plugins: [react(), tailwindcss(), classicShellRoute(), multiplayerKernelRoute()],
  resolve: {
    alias: {
      '@sistemazero/studio/styles.css': r('../src/styles/studio.css'),
      // Subpaths ANTES do alias raiz: o alias do Vite casa por PREFIXO, então
      // `@sistemazero/studio` sozinho transformaria `.../personal-assets` em
      // `src/index.ts/personal-assets` (500 no dev server).
      '@sistemazero/studio/personal-assets': r('../src/asset-library/personal.ts'),
      '@sistemazero/studio/editor': r('../src/studio/StudioEditor.tsx'),
      '@sistemazero/studio/project': r('../src/core/project.ts'),
      '@sistemazero/studio/local-persistence': r('../src/persistence/local.ts'),
      '@sistemazero/studio/project-list': r('../src/projects/ProjectList.tsx'),
      '@sistemazero/studio': r('../src/index.ts'),
    },
  },
  optimizeDeps: {
    // `entries` define os PONTOS DE PARTIDA do crawl de dependências no cold
    // start. Os modos (Código/Ponte/Blocos) entram via import() dinâmico (ver
    // src/modes/lazyModes.ts), então as deps pesadas deles (Monaco
    // deep-imports, Blockly, workers e o @babel/parser do worker de
    // reverse-parse) só seriam descobertas na primeira navegação ao editor —
    // forçando um full reload no meio do caminho. Listando os modos + o worker
    // como entries, o Vite descobre tudo no start.
    entries: [
      r('index.html'),
      r('../src/modes/CodeMode.tsx'),
      r('../src/modes/BridgeMode.tsx'),
      r('../src/modes/BlocksMode.tsx'),
      r('../src/modes/bridgeReverseParseWorker.ts'),
    ],
    // Pré-empacota TODOS os specifiers profundos do Monaco que src/monaco
    // importa (ver src/monaco/workers.ts), além de Blockly e do parser usado
    // dentro do worker. Redundante com `entries` para deps já alcançadas pelo
    // crawl, mas mantém o pré-bundle determinístico.
    // Specifiers EXATOS como aparecem nos imports do src (incl. sufixo .js dos
    // deep imports do Monaco — sem ele o pre-bundle não casa e o Vite
    // re-otimiza com full reload na primeira entrada no modo).
    include: [
      'idb-keyval',
      'react-resizable-panels',
      'ulid',
      'zod',
      'zustand',
      'zustand/react/shallow',
      'monaco-editor',
      'blockly',
      'blockly/core',
      'blockly/blocks',
      'blockly/msg/pt-br',
      '@blockly/field-colour',
      '@blockly/toolbox-search',
      '@monaco-editor/react',
      '@babel/parser',
      'monaco-editor/esm/vs/editor/editor.api.js',
      'monaco-editor/esm/vs/editor/contrib/contextmenu/browser/contextmenu.js',
      'monaco-editor/esm/vs/editor/standalone/browser/quickAccess/standaloneCommandsQuickAccess.js',
      'monaco-editor/esm/vs/editor/standalone/browser/quickAccess/standaloneGotoLineQuickAccess.js',
      'monaco-editor/esm/vs/editor/contrib/find/browser/findController.js',
      'monaco-editor/esm/vs/editor/contrib/folding/browser/folding.js',
      'monaco-editor/esm/vs/basic-languages/css/css.contribution.js',
      'monaco-editor/esm/vs/basic-languages/html/html.contribution.js',
      'monaco-editor/esm/vs/basic-languages/javascript/javascript.contribution.js',
      'monaco-editor/esm/vs/basic-languages/typescript/typescript.contribution.js',
      'monaco-editor/esm/vs/editor/contrib/suggest/browser/suggestController.js',
      'monaco-editor/esm/vs/editor/contrib/snippet/browser/snippetController2.js',
      'monaco-editor/esm/vs/editor/contrib/format/browser/formatActions.js',
      'monaco-editor/esm/vs/editor/contrib/parameterHints/browser/parameterHints.js',
      'monaco-editor/esm/vs/editor/contrib/hover/browser/hoverContribution.js',
      'monaco-editor/esm/vs/editor/contrib/bracketMatching/browser/bracketMatching.js',
      'monaco-editor/esm/vs/language/css/monaco.contribution.js',
      'monaco-editor/esm/vs/language/html/monaco.contribution.js',
      'monaco-editor/esm/vs/language/typescript/monaco.contribution.js',
      'monaco-editor/esm/vs/language/json/monaco.contribution.js',
      'monaco-editor/esm/vs/basic-languages/markdown/markdown.contribution.js',
      'monaco-editor/esm/vs/basic-languages/xml/xml.contribution.js',
      // Grafo dos WORKERS do Monaco (src/monaco/workers/*.worker.ts). O 1º spawn
      // (1ª formatação/completion) descobria estes deep imports fora do
      // pré-bundle e o Vite re-otimizava com FULL RELOAD no meio da edição —
      // o editor "voltava sozinho" para a 1ª aba.
      'monaco-editor/esm/vs/editor/editor.worker.js',
      'monaco-editor/esm/vs/language/css/css.worker.js',
      'monaco-editor/esm/vs/language/html/html.worker.js',
      'monaco-editor/esm/vs/language/typescript/ts.worker.js',
      'monaco-editor/esm/vs/language/json/json.worker.js',
    ],
  },
  worker: {
    format: 'es',
  },
  build: {
    rolldownOptions: {
      output: {
        // Shared chunks must keep React and their dependencies initialized first,
        // including smaller hosts that import only the standalone preview.
        strictExecutionOrder: true,
        codeSplitting: {
          includeDependenciesRecursively: false,
          groups: [
            {
              // Group only the static entry graph. Rolldown 1.1 otherwise emits
              // tiny shared helpers separately; dynamic editor imports stay lazy.
              name: 'studio-initial',
              tags: ['$initial'],
            },
            {
              // Editor models, material/factory leaves, UI contexts and canonical runtime/preview
              // metadata share this boundary. Stores, validators and migrations keep their own
              // splitting; initial format/JSON/guard contracts must never be selected here.
              // Turtle contributes only its import-free extension descriptor, never a Python VM,
              // report producer or deployment client. Core's resolved Zod package was already
              // shared by every editor mode and absent from the project list; its separate
              // Studio/IR counterpart retains automatic splitting. Resolve the package rather
              // than depending on an installer store layout or repeating Core's version.
              // The catalog's provided-module schemas and text renderers belong to this same
              // boundary; splitting them with projectFactory creates a chunk initialization cycle.
              // Material metadata, byte manifests and bounded GLB facts share the asset boundary.
              // Keep Pro examples/operations, renderers and Python payloads outside it.
              // Let Rolldown place pinta-image with its consumers. Forcing it here creates a
              // cycle with the Python scene exporter on the first Bridge preview.
              name: 'studio-editor-contracts',
              test: new RegExp(
                [
                  /(?:[\\/]src[\\/](?:monaco[\\/]modelPaths|core[\\/](?:assetBinary|project|blankProject|projectAssets|pintaImageAsset|proAssets|proModelMetadata|proPaths|proAssetPaths|proProject)|creations[\\/]content-fingerprint|preview[\\/](?:limits|scriptIntegrity|types)|studio[\\/](?:observation|code-observation|pro-runtime|pro-revision|runtime-environment|examples-visibility|layoutContext|portable-path|python-learning|python-source-positions|python-material-policy)|state[\\/]pythonProjectLayout|runtime[\\/]types|hooks[\\/](?:useMeasuredWidth|useDebounced)|components[\\/](?:layout[\\/](?:TabStrip|layoutBreakpoints)|preview[\\/]playerOriginAdapter|assets[\\/]has3DConsumer))\.tsx?$|[\\/]core[\\/]src[\\/]studio[\\/](?:project-identity|lesson-project-id|project-environment|runtime-catalog|python-provided-modules|python-provided-modules-render|python-preview-input|python-preview-reference|pro-artifact)\.ts$|[\\/]studio[\\/]src[\\/]runtime[\\/]python[\\/]turtle[\\/]contract\.ts$|[\\/]zustand[\\/]esm[\\/](?:vanilla|react)[\\/]shallow\.mjs$)/
                    .source,
                  // Integrity and material contracts need this import-free primitive. Keeping
                  // its initializer in a lazy player chunk creates a reverse dependency from
                  // this shared contract chunk and can run project initializers before assignment.
                  /[\\/]core[\\/]src[\\/]security[\\/]sha256\.ts$/.source,
                  coreZodModules.source,
                ].join('|'),
              ),
            },
            {
              // Both validators run at the same document boundary. Keep the dispatch and
              // legacy validator and its document schema together; Python's refinement
              // remains a dynamic import. A second lazy document consumer must not
              // split the already loaded schema into another request per editor mode.
              // The Multiplayer record and its manifest schema are part of that document
              // schema; alone they became two one-module requests in every editor mode.
              name: 'studio-document-validation',
              test: /[\\/](?:studio[\\/]src[\\/](?:state[\\/](?:editableProjectValidation|projectValidation|proTree)|preview[\\/](?:permissionGuard|csp)|core[\\/]proAssistance)|core[\\/]src[\\/]studio[\\/](?:pro-assistance|project-pro-metadata|project-document|project-multiplayer)|core[\\/]src[\\/]multiplayer[\\/]manifest-schema)\.ts$/,
            },
            {
              // The Pro runtime bridge and the two contracts the project player also reads. The
              // Explorador gallery plays a game without the editor (24/12/2026); as a second lazy
              // consumer it split each contract into its own request in the Code mode.
              name: 'studio-pro-runtime-bridge',
              test: /[\\/]core[\\/]src[\\/]studio[\\/](?:pro-console|pro-dependencies|pro-publication|pro-runtime-bridge|pro-storage)\.ts$/,
            },
            {
              // Blockly-only presentation remains absent from source-only modes. The drawer row and
              // its titled flyout belong here; alone they were two one-module requests per mode.
              name: 'studio-blockly-presentation',
              test: /(?:[\\/]studio[\\/]src[\\/](?:blockly[\\/](?:theme|themeColors|drawerCategory|titledFlyout|toolboxNames|blocks[\\/]mutatorEvents|fields[\\/]declaringBlocks)|components[\\/]blocks[\\/]blocklyHistory)\.ts$|[\\/]blockly[\\/]msg[\\/]pt-br\.m?js$)/,
            },
            {
              // Coalesce shared modules already reachable through the editor's
              // static imports. Never follow a dynamic import into a lazy mode.
              minShareCount: 2,
              name(id, context) {
                const visited = new Set<string>()
                const pending = [r('../src/studio/StudioEditor.tsx')]
                while (pending.length) {
                  const current = pending.pop()!
                  if (current === id) return 'studio-editor-shared'
                  if (visited.has(current)) continue
                  visited.add(current)
                  const info = context.getModuleInfo(current)
                  if (info) pending.push(...info.importedIds)
                }
                return null
              },
            },
          ],
        },
      },
    },
  },
  server: {
    port: 5173,
    host: '127.0.0.1',
    // O WebContainer (Terminal) exige cross-origin isolation no documento host.
    headers: isolationHeaders,
  },
  preview: {
    headers: isolationHeaders,
  },
})
