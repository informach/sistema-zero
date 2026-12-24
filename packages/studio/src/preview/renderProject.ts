import { copyStudioProjectJson } from '@sistemazero/core/studio/project-json'
import {
  asset3DManifest,
  assetManifest,
  assetMetaManifest,
  type JavaScriptProjectDocument,
  type Project,
  soundManifest,
} from '#core'
import {
  hasRegionalPintaReference,
  PRIVATE_REGIONAL_PROJECT,
  type PrivateRegionalProjectReadOptions,
} from '../core/pintaRegionalReference'
import { isDocumentRecord } from '../core/projectDocument'
import { criarTransporteDeCenas3D } from '../core/scene3d/transporte'
import { extensionBootstrapContext } from '../extensions/runtime'
import { preloadPlayModels } from '../official-extensions/cena-viva/readyModels'
import { resolveGameUiFontId } from '../official-extensions/gameUiFonts/resolve'
import {
  buildJavaScriptClassicDocument,
  loadJavaScriptClassicResources,
} from '../runtime/javascript/classicDocument'
import { prepareProjectForHost } from '../state/projectValidation'
import type { PreviewSecurityProfile } from './csp'

export interface RenderProjectOptions extends PrivateRegionalProjectReadOptions {
  /** Opt-in host diagnostics. Inspectors return snapshots; the public game API is unchanged. */
  runtimeInspection?: boolean
  /** Private host-owned observer nonce, initialized before student scripts. */
  checkScope?: string
  /** Origem do host (targetOrigin dos interceptors — defesa em profundidade). */
  parentOrigin?: string
  /** Origens liberadas para fetch/XHR (opt-in; raríssimo num player público). */
  fetchAllowedOrigins?: readonly string[]
  /** Perfil da CSP. O player público usa `strict`; chamadas diretas preservam `creative`. */
  securityProfile?: PreviewSecurityProfile
  /** Orçamento síncrono do loopGuard (ms). */
  loopBudgetMs?: number
  /** Host-owned packaged replacements for existing official ESM imports (e.g. offline desktop). */
  runtimeImports?: Readonly<Record<string, string>>
  /**
   * Troca o `script.js` DEPOIS de o projeto ser preparado (o teste dos objetivos injeta o leitor
   * de variáveis aqui, `check/instrumentCheckScript.ts`). Antes da preparação ele seria refeito.
   */
  transformScript?: (script: string) => string
  /**
   * Scripts confiáveis a mais, depois dos motores e antes do código da criança (como os da fábrica
   * do documento do editor). A foto do Mundo 3D no servidor põe aqui o script da foto.
   */
  trustedScripts?: readonly string[]
  signal?: AbortSignal
}

/**
 * Monta o `srcdoc` COMPLETO e AUTO-SUFICIENTE que RODA o jogo de um projeto — a
 * MESMA receita do preview do editor e da captura de capa (extensões instaladas
 * → bootstrap scripts + imports ESM + permissões; assets embutidos →
 * manifesto; `buildPreviewDoc`), porém SEM editor/console/harness.
 *
 * Para a página PÚBLICA de jogar (sem login), renderizada FORA do Studio pelo
 * community-kids. Toda a segurança (CSP + loopGuard + permissionGuard +
 * modalGuard) viaja DENTRO do doc, independente do host. Projetos são
 * auto-suficientes (assets são data URLs) — nenhuma chamada externa é necessária.
 */
export async function renderProjectToPreviewDocAsync(
  project: Project | JavaScriptProjectDocument,
  options: RenderProjectOptions = {},
): Promise<string> {
  const captured = copyStudioProjectJson(project)
  if (!isDocumentRecord(captured)) throw new Error('Não foi possível preparar este jogo.')
  const opts = {
    ...options,
    fetchAllowedOrigins: options.fetchAllowedOrigins ? [...options.fetchAllowedOrigins] : undefined,
    runtimeImports: options.runtimeImports ? { ...options.runtimeImports } : undefined,
  }
  if (captured.kind === 'pro')
    throw new Error('Projetos Pro precisam de um artefato compilado para jogar ou capturar.')
  const regional =
    Array.isArray(captured.assets) && captured.assets.some(hasRegionalPintaReference)
      ? await (
          await import('../runtime/javascript/pintaRegionalMaterials')
        ).prepareJavaScriptRegionalMaterials(
          captured.assets,
          captured.installedExtensions,
          opts[PRIVATE_REGIONAL_PROJECT],
          opts.signal,
        )
      : undefined
  const policy = regional ? { regionalMaterials: regional.proof } : undefined
  const playableProject =
    captured.formatVersion === 3
      ? (await import('../state/javaScriptProjectValidation')).refineJavaScriptProjectDocument(
          captured,
          policy,
        )
      : await prepareProjectForHost(captured, policy)
  if (!playableProject) throw new Error('Não foi possível preparar este jogo.')
  const prepared = playableProject.files ?? { 'index.html': '', 'style.css': '', 'script.js': '' }
  const files = opts.transformScript
    ? { ...prepared, 'script.js': opts.transformScript(prepared['script.js'] ?? '') }
    : prepared
  const installedExtensions = Array.isArray(playableProject.installedExtensions)
    ? playableProject.installedExtensions
    : []
  const extraFiles = Array.isArray(playableProject.extraFiles)
    ? playableProject.extraFiles
    : undefined
  const assets = Array.isArray(playableProject.assets) ? playableProject.assets : undefined
  // Modelos da biblioteca dos cursos: o projeto guarda a referência, o jogo precisa do arquivo.
  const models = await preloadPlayModels(assets, files['script.js'])
  const cenas3d = criarTransporteDeCenas3D(assets)
  const resources = await loadJavaScriptClassicResources(
    installedExtensions.flatMap((e) => (e && typeof e.id === 'string' ? [e.id] : [])),
    resolveGameUiFontId({ ir: playableProject.ir, files }),
    // O MESMO contexto do preview, da capa e do export (o código que vai para o documento).
    extensionBootstrapContext({
      html: files['index.html'],
      js: files['script.js'],
      extraFiles,
    }),
    !!cenas3d,
    regional,
  )
  opts.signal?.throwIfAborted()
  opts[PRIVATE_REGIONAL_PROJECT]?.signal?.throwIfAborted()

  return buildJavaScriptClassicDocument({
    html: files['index.html'] ?? '',
    css: files['style.css'] ?? '',
    js: files['script.js'] ?? '',
    resources: opts.trustedScripts?.length
      ? { ...resources, extensionScripts: [...resources.extensionScripts, ...opts.trustedScripts] }
      : resources,
    extraFiles,
    assets: assetManifest(assets, regional?.proof),
    assetsMeta: assetMetaManifest(
      assets,
      extensionBootstrapContext({ html: files['index.html'], js: files['script.js'], extraFiles }),
      regional?.proof,
    ),
    sounds: soundManifest(assets),
    models3d: asset3DManifest(models),
    cenas3d,
    parentOrigin: opts.parentOrigin,
    fetchAllowedOrigins: opts.fetchAllowedOrigins,
    securityProfile: opts.securityProfile,
    loopBudgetMs: opts.loopBudgetMs,
    runtimeInspection: opts.runtimeInspection,
    checkScope: opts.checkScope,
    runtimeImports: opts.runtimeImports,
  })
}

/**
 * @deprecated A montagem passou a carregar runtimes lazy. Use o nome explícito
 * `renderProjectToPreviewDocAsync` e aguarde a Promise retornada.
 */
export const renderProjectToPreviewDoc = renderProjectToPreviewDocAsync
