import {
  asset3DManifest,
  assetManifest,
  assetMetaManifest,
  isReservedProjectFileName,
  normalizeExtraFileName,
  normalizeProPath,
  type Project,
  soundManifest,
} from '#core'
import {
  extensionBootstrapContext,
  extensionEsmImports,
  loadExtensionBootstrapScript,
} from '#extensions'
import { findExtension } from '#official-extensions'
import { hasRegionalPintaReference } from '../core/pintaRegionalReference'
import { buildProAssetBundle } from '../core/proAssets'
import { criarTransporteDeCenas3D } from '../core/scene3d/transporte'
import { preloadPlayModels } from '../official-extensions/cena-viva/readyModels'
import { gameUiFontBootstrapScript, loadGameUiFont } from '../official-extensions/gameUiFont'
import { resolveGameUiFontId } from '../official-extensions/gameUiFonts/resolve'
import { buildAssetsRuntime } from '../preview/assetsBridge'
import { buildAudioRuntime } from '../preview/audioBridge'
import { coreImportsForCode } from '../preview/coreImports'
import { rewriteCssAssetUrlsToAssetNames } from '../preview/cssAssets'
import { buildInputRuntime } from '../preview/inputBridge'
import { transpileExtra } from '../preview/transpile'
import { carregarModuloDeCenas3D } from '../three/scene3dResources'
import type { Minifiers } from './minify'
import {
  addMultiplayerExportFiles,
  applyProMultiplayerExport,
  type MultiplayerExport,
} from './multiplayerExportFiles'
import { buildProductionIndexHtml, hasCanonicalCssLink } from './productionHtml'
import {
  buildPwaRevision,
  buildServiceWorker,
  buildWebAppManifest,
  PWA_ICON_SVG,
  publicPathToUrl,
} from './pwa'

/** Mapa de arquivos em memória: caminho (com `/`) → conteúdo. Vira ZIP. */
export type ExportFileMap = Record<string, string | Uint8Array>

export interface ClassicFileMapResult {
  files: ExportFileMap
  /** Avisos não-fatais (extra que não compilou, lib 3D via esm.sh, JS 3D inline). */
  warnings: string[]
  /** Import map separated from presentation so source conversion can install dependencies. */
  imports: Record<string, string>
}

const MODULE_RE = /^\s*(?:import|export)\b/m

/**
 * Monta os arquivos de um projeto CLÁSSICO sob `public/` (site estático). Usa
 * `project.files` (a fonte da verdade que o preview mostra) + extras transpilados
 * em arquivos reais + bootstraps de extensão + importmap, tudo via
 * `buildProductionIndexHtml`. `minifiers` é injetado (identity nos testes).
 *
 * Retorna `{ files, warnings }` (como `buildProFileMap`): falhas não-fatais (um
 * extra `.ts` quebrado, lib 3D via CDN, JS 3D inline ambíguo) viram aviso em vez
 * de quebrar o export silenciosamente.
 */
export async function buildClassicFileMap(
  project: Project,
  minifiers: Minifiers,
  options: {
    conversion?: boolean
    /**
     * A cópia exportada de um projeto com Multiplayer (MP-50): o runtime da cópia vai no lugar do
     * runtime da plataforma e o manifesto entra no site. A conversão para o Pro nunca o recebe.
     */
    multiplayer?: MultiplayerExport
  } = {},
): Promise<ClassicFileMapResult> {
  if (options.conversion && options.multiplayer)
    throw new Error('A conversão para o Pro leva o Multiplayer da plataforma, não o da cópia.')
  const files: ExportFileMap = {}
  const warnings: string[] = []
  const regional = project.assets?.some(hasRegionalPintaReference)
    ? await (
        await import('../runtime/javascript/pintaRegionalMaterials')
      ).prepareRegionalMaterialData(project.assets)
    : undefined
  const regionalEngine = regional
    ? (await import('../runtime/javascript/pintaRegionalMaterials')).regionalJavaScriptEngine(
        project.installedExtensions,
      )
    : undefined
  if (regional && !regionalEngine)
    throw new Error('Este cenário precisa de um só motor: Jogo 2D ou Jogo 2D Avançado.')
  // O site exportado leva o modelo de verdade, não a referência da biblioteca dos cursos.
  const models = await preloadPlayModels(project.assets, project.files['script.js'])

  let rawHtml = project.files['index.html'] ?? ''
  const rawCss = project.files['style.css'] ?? ''
  const rawJs = project.files['script.js'] ?? ''

  // Inline CSS needs no companion file. An existing external link still needs
  // its target, even when an extension-only project has no authored CSS.
  const hasExternalCss = rawCss.trim().length > 0 || hasCanonicalCssLink(rawHtml)
  let hasExternalJs = rawJs.trim().length > 0
  let jsIsModule = MODULE_RE.test(rawJs)

  // `url(<asset>)` no CSS aponta o NOME REAL do arquivo exportado (a chave do
  // manifest): `normalizeAssetName` remove pontos, então `url('fundo.png')` de
  // um tutorial referencia o asset `fundopng` — sem a reescrita o site
  // publicado dava 404 no fundo.
  const exportManifest = assetManifest(project.assets, regional?.proof)
  const exportCss = (css: string) => rewriteCssAssetUrlsToAssetNames(css, exportManifest)

  if (hasExternalCss) files['public/style.css'] = await minifiers.css(exportCss(rawCss))
  if (hasExternalJs) files['public/script.js'] = await minifiers.js(rawJs, { module: jsIsModule })

  // Runtime core dos blocos "a tecla está apertada?" e "x/y do mouse/dedo".
  // O preview instala o MESMO núcleo; o export precisa carregá-lo antes de
  // qualquer script do aluno, inclusive quando o JS foi escrito inline no HTML.
  const inputScriptSrc = 'sz-input.js'
  files[`public/${inputScriptSrc}`] = await minifiers.js(buildInputRuntime(), { module: false })
  // Runtime core dos blocos da categoria 🔊 Som do núcleo. Sem ele o jogo
  // exportado fica MUDO fora do Estúdio, mesmo com o sz-assets.js presente.
  const audioScriptSrc = 'sz-audio.js'
  files[`public/${audioScriptSrc}`] = await minifiers.js(buildAudioRuntime(), { module: false })

  // A FONTE do jogo. Só a escolhida vira arquivo — cinco embutidas somariam ~170 KB
  // em todo jogo que a criança baixa. Vira arquivo (e não `<style>` inline) porque o
  // ZIP de FONTE existe para ser aberto no editor, e um `@font-face` de 40 KB no meio
  // do index.html deixaria o HTML ilegível.
  let fontCssHref: string | undefined
  let fontScriptSrc: string | undefined
  if (project.installedExtensions.length) {
    const fonte = await loadGameUiFont(resolveGameUiFontId(project))
    fontCssHref = 'sz-font.css'
    fontScriptSrc = 'sz-font.js'
    files[`public/${fontCssHref}`] = fonte.css
    files[`public/${fontScriptSrc}`] = await minifiers.js(
      gameUiFontBootstrapScript(fonte.family, fonte.id),
      { module: false },
    )
  }

  // Extras → arquivos reais. CSS é linkado no <head>; HTML vira fragmento no
  // <body>; JS/TS é transpilado para `.js` real (import explícito com .js resolve).
  const extraCssHrefs: string[] = []
  const extraHtmlFragments: string[] = []
  for (const extra of project.extraFiles ?? []) {
    const name = normalizeExtraFileName(extra.name)
    if (!name || isReservedProjectFileName(name)) {
      if (options.conversion)
        throw new Error(
          `O arquivo ${extra.name} tem um nome inválido ou reservado. O original foi mantido.`,
        )
      continue
    }
    if (extra.language === 'css') {
      // Colisão pelo NOME DE SAÍDA: `isReservedProjectFileName` só barra os nomes
      // EXATOS (style.css), mas dois extras com o mesmo basename — ou um extra que
      // já exista como canônico — colidiriam em `public/<name>`. Pular + avisar em
      // vez de sobrescrever silenciosamente o trabalho do aluno.
      const destPath = `public/${name}`
      if (destPath in files) {
        warnings.push(outputCollisionWarning(name, name))
        continue
      }
      files[destPath] = await minifiers.css(exportCss(extra.content))
      extraCssHrefs.push(name)
    } else if (extra.language === 'html') {
      extraHtmlFragments.push(extractBodyFragment(extra.content))
    } else {
      const jsName = name.replace(/\.(?:tsx?|jsx|mjs|cjs)$/i, '.js')
      // Colisão pelo NOME DE SAÍDA pós-rewrite de extensão: um extra `script.ts`
      // NÃO é reservado (só os nomes exatos são), vira `script.js` e SOBRESCREVERIA
      // o `public/script.js` canônico do aluno — perda silenciosa do código
      // principal no site publicado / no "Virar profissional". `utils.ts` + `utils.js`
      // também colidem entre si. O canônico já foi gravado acima (linha 46), então
      // a checagem `in files` pega ambos os casos: pula + avisa, nunca clobra.
      const destPath = `public/${jsName}`
      if (destPath in files) {
        warnings.push(outputCollisionWarning(name, jsName))
        continue
      }
      // transpileExtra pode LANÇAR (extra .ts/.tsx malformado em algum caminho).
      // No clássico isso virava export quebrado SEM aviso (o ExportDialog só
      // captura throws; o ConvertLegacyPrompt engolia). Isolamos por extra:
      // pula o arquivo e COLETA um aviso para a UI surfar.
      try {
        const transpiled = transpileExtra(name, extra.content, { throwOnError: true })
        files[destPath] = await minifiers.js(transpiled, {
          module: MODULE_RE.test(transpiled),
        })
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error)
        warnings.push(
          `O arquivo "${name}" não pôde ser compilado e ficou de fora do site publicado (${reason}).`,
        )
      }
    }
  }

  // Extensões instaladas: bootstrap vira arquivo real; esmImports vão ao importmap.
  const extensionScriptSrcs: string[] = []
  const importmap: Record<string, string> = {}
  let usesEsmImports = false
  const cenas3d = criarTransporteDeCenas3D(project.assets)
  if (cenas3d) {
    const modulo = await carregarModuloDeCenas3D(),
      src = 'sz-ext/molda-cenarios.js',
      path = `public/${src}`
    if (path in files)
      throw Error(
        `O arquivo ${src} está reservado para o carregador do cenário. O original foi mantido.`,
      )
    files[path] = modulo.script
    extensionScriptSrcs.push(src)
    Object.assign(importmap, modulo.imports)
    usesEsmImports = true
  }
  // O MESMO contexto do preview e da capa (o código do aluno como ele é, antes do export): o
  // site publicado leva a mesma variante de cada runtime que o preview rodou.
  const bootstrapContext = extensionBootstrapContext({
    html: project.files['index.html'],
    js: project.files['script.js'],
    extraFiles: project.extraFiles,
  })
  for (const installed of project.installedExtensions) {
    const ext = findExtension(installed.id)
    if (!ext) {
      if (options.conversion)
        throw new Error(
          `A biblioteca ${installed.id} não está disponível para conversão. O original foi mantido.`,
        )
      continue
    }
    const src = `sz-ext/${installed.id}.js`
    // Os módulos da variante que este código usa (o palco 3D da Cena Viva pede o three).
    const esmImports = extensionEsmImports(ext, bootstrapContext)
    files[`public/${src}`] = await minifiers.js(
      installed.id === 'multiplayer' && options.multiplayer
        ? options.multiplayer.runtime
        : regional && regionalEngine?.id === installed.id && !options.conversion
          ? await (
              await import('../official-extensions/map-2d/regionBootstrap')
            ).mapTwoDRegionalMaterialsBootstrap(
              installed.id === 'game-2d' ? 'g2d' : 'gk',
              regional.wire,
            )
          : await loadExtensionBootstrapScript(ext, bootstrapContext),
      {
        module: Boolean(esmImports),
      },
    )
    extensionScriptSrcs.push(src)
    if (esmImports) {
      Object.assign(importmap, esmImports)
      usesEsmImports = true
    }
  }

  // + o three.js do NÚCLEO (Canvas 3D) se o script do aluno o importa — mesmo
  // canal do preview, para o site exportado ter o importmap do three.
  const coreImports = coreImportsForCode(project.files['script.js'])
  if (Object.keys(coreImports).length > 0) {
    Object.assign(importmap, coreImports)
    usesEsmImports = true
  }

  const needsModules = Object.keys(importmap).length > 0

  // A2: JS canônico INLINE + extensão ESM (precisa module). Um `<script>` clássico
  // inline no body roda no PARSE, antes do module deferido da extensão — então a
  // API da extensão (ex.: window.SZGame3D) fica undefined no site exportado. O
  // preview evita isso externalizando SEMPRE o JS do aluno. Aqui, quando o JS é
  // inline (hasExternalJs=false) e há exatamente UM `<script>` clássico candidato
  // no body, externalizamos: o conteúdo vai para public/script.js e a tag inline
  // vira `<script defer src="script.js">` (roda DEPOIS do module da extensão).
  if (needsModules && !hasExternalJs) {
    const candidates = findInlineClassicScripts(rawHtml)
    if (candidates.length === 1) {
      const candidate = candidates[0]!
      files['public/script.js'] = await minifiers.js(candidate.content, { module: false })
      rawHtml =
        rawHtml.slice(0, candidate.start) +
        '<script defer src="script.js"></script>' +
        rawHtml.slice(candidate.end)
      // Agora o JS é externo e clássico: o buildProductionIndexHtml NÃO precisa
      // reinjetar nem reajustar (a tag já está deferida e correta).
      hasExternalJs = true
      jsIsModule = false
    } else if (findInlineClassicScripts(rawHtml, false).length > 0) {
      // Scripts globais no head ou vários no body: não mexemos
      // no HTML do aluno, só avisamos para que ele coloque o JS em script.js — só
      // assim a biblioteca 3D (module) carrega ANTES do código que a usa.
      warnings.push(
        'Para a biblioteca 3D funcionar no site publicado, coloque o seu código JavaScript no arquivo script.js (e não dentro do index.html), para que a biblioteca carregue primeiro.',
      )
    }
  }

  // LOW: dependência esm.sh. Extensões com esmImports (ex.: game-3d → three) são
  // carregadas da internet em tempo de execução do VISITANTE no site estático.
  if (usesEsmImports && !options.conversion) {
    warnings.push(
      'A primeira abertura deste projeto 3D precisa de internet para carregar a biblioteca (esm.sh). Depois disso, o PWA prepara os recursos usados para as próximas aberturas offline.',
    )
  }

  // Assets embutidos → arquivo `sz-assets.js` que semeia `window.__SZGAME_ASSETS`.
  // Reusa o MESMO runtime do preview (assetsBridge) para garantir paridade. Não
  // minificamos: é quase só um literal JSON gigante (data: URLs) — terser não ganha
  // nada e gastaria tempo mastigando megabytes de base64.
  const manifest = exportManifest
  const soundsExport = soundManifest(project.assets)
  const models3dExport = asset3DManifest(models)
  let assetsScriptSrc: string | undefined
  if (
    Object.keys(manifest).length > 0 ||
    Object.keys(soundsExport).length > 0 ||
    Object.keys(models3dExport).length > 0 ||
    cenas3d
  ) {
    assetsScriptSrc = 'sz-assets.js'
    files['public/sz-assets.js'] = buildAssetsRuntime(
      manifest,
      assetMetaManifest(project.assets, bootstrapContext, regional?.proof),
      soundsExport,
      models3dExport,
      cenas3d,
    )
    // Cada asset (imagem OU som) TAMBÉM vira arquivo real `public/<nome>`: um
    // `background: url('background.png')` no CSS do aluno resolve RELATIVO no site
    // publicado/baixado (no preview quem resolve é o rewriteCssAssetUrls).
    // Mesmo padrão pular+avisar das colisões de nome de saída.
    for (const [name, dataUrl] of Object.entries({ ...manifest, ...soundsExport })) {
      if (!name || name.includes('/') || name.includes('\\') || name.includes('..')) continue
      const destPath = `public/${name}`
      if (destPath in files) {
        warnings.push(outputCollisionWarning(name, name))
        continue
      }
      const bytes = dataUrlToBytes(dataUrl)
      if (bytes) files[destPath] = bytes
    }
  }

  if (options.multiplayer)
    warnings.push(...addMultiplayerExportFiles(files, options.multiplayer, 'public/'))

  const indexHtml = buildProductionIndexHtml({
    includePwa: !options.conversion,
    html: rawHtml,
    hasExternalCss,
    hasExternalJs,
    jsIsModule,
    importmap,
    extensionScriptSrcs,
    extraCssHrefs,
    extraHtmlFragments,
    assetsScriptSrc,
    inputScriptSrc,
    audioScriptSrc,
    fontCssHref,
    fontScriptSrc,
  })
  files['public/index.html'] = minifiers.html(indexHtml)
  if (options.conversion) {
    if (warnings.length)
      throw new Error(`Não foi possível converter sem perder conteúdo. ${warnings.join(' ')}`)
    return { files, warnings, imports: importmap }
  }
  files['public/manifest.webmanifest'] = buildWebAppManifest(project.name)
  files['public/icon.svg'] = PWA_ICON_SVG

  const precacheUrls = Object.keys(files)
    .filter((path) => path.startsWith('public/') && path !== 'public/sw.js')
    .map(publicPathToUrl)
  files['public/sw.js'] = buildServiceWorker(precacheUrls, buildPwaRevision(files))

  return { files, warnings, imports: importmap }
}

export interface ProFileMapResult {
  files: ExportFileMap
  /** Avisos não-fatais (ex.: package.json sem script de build). */
  warnings: string[]
}

/**
 * Monta os arquivos de um projeto PRO: a árvore inteira como arquivos reais,
 * revalidando cada caminho cru com `normalizeProPath` no limite do ZIP (pula
 * `node_modules`, caminhos absolutos e travessias `..`). Não minifica — o Vite
 * minifica no build do deploy.
 */
export async function buildProFileMap(
  project: Project,
  options: {
    purpose?: 'source' | 'deploy'
    /** A cópia exportada de um projeto com Multiplayer (MP-50); o projeto não muda. */
    multiplayer?: MultiplayerExport
  } = {},
): Promise<ProFileMapResult> {
  const files: ExportFileMap = {}
  const warnings: string[] = []
  const tree = project.tree ?? {}
  for (const [path, node] of Object.entries(tree)) {
    if (node.kind !== 'file') continue
    // Zip-slip em profundidade no LIMITE do ZIP: revalida o caminho cru da árvore
    // antes de gravar. `normalizeProPath` já rejeita `node_modules`, caminhos
    // absolutos e `..` (então isto SUBSTITUI o antigo skip de node_modules) e
    // normaliza barras; gravamos só quando o caminho já está canônico (norm === path).
    // Espelha o padrão de "pular + avisar" das colisões de nome de saída acima.
    const norm = normalizeProPath(path)
    if (norm === null || norm !== path) {
      warnings.push(
        `O arquivo "${path}" ficou de fora do pacote porque o caminho não é seguro para o ZIP.`,
      )
      continue
    }
    files[path] = node.content
  }

  const bundle = await buildProAssetBundle(project.assets, tree, {
    legacyRuntime: Boolean(project.proMeta?.origin),
  })
  for (const [path, bytes] of bundle.files) files[path] = bytes
  const { regionalProBuildFiles } = await import('../modes/pro/pintaRegionalBuild')
  const regional = await regionalProBuildFiles(project)
  if (regional) files[regional.path] = regional.script
  if (!files['ASSET-CREDITS.md'])
    files['ASSET-CREDITS.md'] = [
      '# Materiais do jogo',
      '',
      ...bundle.manifest.assets.map(
        (asset) =>
          `${asset.name}: ${asset.license?.name ?? 'Licença não informada'}${asset.license?.attribution ? ` — ${asset.license.attribution}` : ''}${asset.license?.sourceUrl ? ` (${asset.license.sourceUrl})` : ''}`,
      ),
    ].join('\n')

  const pkgRaw =
    typeof files['package.json'] === 'string' ? (files['package.json'] as string) : null
  // Lote 7 (builds reproduzíveis): sem trava no projeto, a exportação leva a do grafo aprovado,
  // quando todas as dependências estão nele com as versões exatas (`approvedDependencyLock.ts`).
  const anyLock = ['package-lock.json', 'npm-shrinkwrap.json', 'pnpm-lock.yaml', 'yarn.lock']
    .concat(['bun.lock', 'bun.lockb'])
    .some((path) => path in files)
  if (pkgRaw && !anyLock) {
    const { approvedLockFor } = await import('./approvedDependencyLock')
    const lock = approvedLockFor(pkgRaw)
    if (lock) files['package-lock.json'] = lock
  }
  if (options.multiplayer) warnings.push(...applyProMultiplayerExport(files, options.multiplayer))
  if (options.purpose === 'source') return { files, warnings }
  if (!pkgRaw) {
    warnings.push('Este projeto nao tem package.json; o deploy precisa de um build que gere dist/.')
  } else {
    try {
      const pkg = JSON.parse(pkgRaw) as { scripts?: Record<string, string> }
      if (!pkg.scripts?.build) {
        warnings.push(
          'O package.json nao tem o script "build"; o Dockerfile espera que ele gere dist/.',
        )
      }
    } catch {
      warnings.push('O package.json esta invalido (JSON nao pode ser lido).')
    }
  }

  return { files, warnings }
}

/** Aviso de extra descartado por colidir no NOME DE SAÍDA com outro arquivo. */
function outputCollisionWarning(inputName: string, outName: string): string {
  return `O arquivo "${inputName}" ficou de fora do site publicado porque o nome de saída "${outName}" já é usado por outro arquivo do projeto (o conteúdo principal foi preservado).`
}

/** Decodifica um data:URL (base64 ou percent-encoded) em bytes. null = ilegível. */
function dataUrlToBytes(dataUrl: string): Uint8Array | null {
  const match = /^data:[^,]*?(;base64)?,([\s\S]*)$/.exec(dataUrl)
  if (!match) return null
  const [, isBase64, payload = ''] = match
  try {
    if (isBase64) {
      const binary = atob(payload)
      const bytes = new Uint8Array(binary.length)
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
      return bytes
    }
    return new TextEncoder().encode(decodeURIComponent(payload))
  } catch {
    return null
  }
}

/** Extrai o conteúdo do `<body>` de um extra HTML (ou usa o fragmento inteiro). */
function extractBodyFragment(html: string): string {
  const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)
  if (bodyMatch) return (bodyMatch[1] ?? '').trim()
  if (/<html[\s>]/i.test(html)) {
    return html
      .replace(/<!doctype[^>]*>/gi, '')
      .replace(/<\/?html[^>]*>/gi, '')
      .replace(/<head[^>]*>[\s\S]*?<\/head>/gi, '')
      .trim()
  }
  return html.trim()
}

interface InlineScriptMatch {
  /** Conteúdo (corpo) do `<script>` inline. */
  content: string
  /** Índice de início da tag de abertura no html. */
  start: number
  /** Índice (exclusivo) após o `</script>`. */
  end: number
}

/**
 * Localiza `<script>` INLINE clássicos no `<body>` (sem `src`, sem
 * `type="module"`, e sem outro `type` não-JS). Usado pela externalização A2: só
 * agimos quando há EXATAMENTE um candidato (ambíguo = aviso, não chute).
 */
function findInlineClassicScripts(html: string, bodyOnly = true): InlineScriptMatch[] {
  const bodyStart = bodyContentStart(html)
  const out: InlineScriptMatch[] = []
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi
  let m: RegExpExecArray | null = re.exec(html)
  while (m !== null) {
    const attrs = m[1] ?? ''
    const content = m[2] ?? ''
    const start = m.index
    const isInBody = !bodyOnly || start >= bodyStart
    const hasSrc = /[\s"']src=/i.test(attrs)
    const typeMatch = attrs.match(/\btype=["']?([^"'\s>]*)/i)
    const type = (typeMatch?.[1] ?? '').toLowerCase()
    // Clássico = sem type ou um type de JS clássico explícito. Module e qualquer
    // type não-JS (json, importmap, text/template…) NÃO são candidatos.
    const isClassic = type === '' || type === 'text/javascript' || type === 'application/javascript'
    if (isInBody && !hasSrc && isClassic && content.trim().length > 0) {
      out.push({ content, start, end: re.lastIndex })
    }
    m = re.exec(html)
  }
  return out
}

/** Índice onde o conteúdo do `<body>` começa (0 se não houver `<body>`). */
function bodyContentStart(html: string): number {
  const m = html.match(/<body[^>]*>/i)
  return m && m.index !== undefined ? m.index + m[0].length : 0
}
