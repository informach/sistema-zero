import { MULTIPLAYER_AUTHORING_VERSION } from '@sistemazero/core/multiplayer/compiler-contract'
import { inspectExtensionRoles } from '@sistemazero/core/multiplayer/composition'
import { resolveStudioProjectCapabilities } from '@sistemazero/core/studio/project-capabilities'
import { selectStudioRuntimeRelease } from '@sistemazero/core/studio/runtime-catalog'
import type { PythonProjectDocument } from '../../core/editableProject'
import { studioRuntimeEditingAuthorityKey } from '../../runtime/authority'
import type { StudioRuntimeEnvironment } from '../../runtime/environment'
import { PGZERO_EXTENSION } from '../../runtime/python/pgzero/contract'
import { supportsPythonPintaScenes } from '../../runtime/python/pintaScenesContract'
import { PYGAME_EXTENSION } from '../../runtime/python/pygame/contract'
import {
  RAYLIB_2D_EXTENSION,
  RAYLIB_3D_EXTENSION,
  RAYLIB_EXTENSION_IDS,
} from '../../runtime/python/raylib/contract'
import { TURTLE_EXTENSION } from '../../runtime/python/turtle/contract'
import type { ProjectStoreApi } from '../../state/projectStore'
import type { PythonAnalysisController } from '../language/controller'
import { PYTHON_CANVAS_EXTENSION_IDS, PYTHON_EXTENSIONS } from './catalog'

/**
 * Raylib 2D and Raylib 3D are mutually exclusive, like every canvas extension, but one can take
 * the place of the other in a single step: the same pyray code runs on both, and asking the
 * learner to remove one first would be blocked by code that uses it.
 */
export function pythonRaylibSwapRival(
  installed: readonly { id: string }[],
  extension: { id: string },
): { id: string } | undefined {
  if (!(RAYLIB_EXTENSION_IDS as readonly string[]).includes(extension.id)) return undefined
  return installed.find(
    (item) =>
      item.id !== extension.id && (RAYLIB_EXTENSION_IDS as readonly string[]).includes(item.id),
  )
}

/**
 * Which check of the learner's code a change needs, if any: removing Turtle or a Raylib while
 * the code still imports it, or swapping Raylib 3D for Raylib 2D while the code calls a 3D
 * function (it would fail with Raylib 2D). The panel prepares the analysis from this answer.
 */
/**
 * O complemento Multiplayer não fica no catálogo da loja (`PYTHON_EXTENSIONS`): ele só entra
 * junto de um motor (composição da MP-02) e quando a release o declara (capacidades abaixo).
 */
export const PYTHON_MULTIPLAYER_EXTENSION = Object.freeze({
  id: 'multiplayer',
  version: MULTIPLAYER_AUTHORING_VERSION,
})
function isPythonMultiplayer(extension: { id: string; version: string }) {
  return (
    extension.id === PYTHON_MULTIPLAYER_EXTENSION.id &&
    extension.version === PYTHON_MULTIPLAYER_EXTENSION.version
  )
}

export function pythonExtensionCodeCheck(
  installed: readonly { id: string }[],
  extension: { id: string },
  action: 'install' | 'remove',
  activePintaScene?: ReturnType<typeof supportsPythonPintaScenes>,
):
  | 'turtle'
  | 'pgzero'
  | 'pygame'
  | 'multiplayer'
  | 'raylib-remove'
  | 'raylib-to-2d'
  | 'pinta-removal'
  | null {
  if (action === 'remove') {
    if (extension.id === 'multiplayer') return 'multiplayer'
    if (extension.id === TURTLE_EXTENSION.id) return 'turtle'
    if (extension.id === PGZERO_EXTENSION.id) return 'pgzero'
    if (extension.id === PYGAME_EXTENSION.id) return 'pygame'
    return (RAYLIB_EXTENSION_IDS as readonly string[]).includes(extension.id)
      ? 'raylib-remove'
      : null
  }
  if (
    activePintaScene === RAYLIB_2D_EXTENSION.id &&
    extension.id === RAYLIB_3D_EXTENSION.id &&
    pythonRaylibSwapRival(installed, extension)?.id === RAYLIB_2D_EXTENSION.id
  )
    return 'pinta-removal'
  return extension.id === RAYLIB_2D_EXTENSION.id && pythonRaylibSwapRival(installed, extension)
    ? 'raylib-to-2d'
    : null
}

export function activePythonPintaSceneExtension(
  project: PythonProjectDocument,
  environment: StudioRuntimeEnvironment | null,
) {
  const features = environment
    ? selectStudioRuntimeRelease(environment.catalog, project.runtime)?.manifest.python?.features
    : undefined
  return supportsPythonPintaScenes(project.installedExtensions, features)
}

export function pythonExtensionInstallIssue(
  project: PythonProjectDocument,
  environment: StudioRuntimeEnvironment | null,
  extension: { id: string; version: string },
  allowedIds?: readonly string[],
): string | null {
  if (
    !PYTHON_EXTENSIONS.some(
      (item) => item.id === extension.id && item.version === extension.version,
    ) &&
    !isPythonMultiplayer(extension)
  )
    return 'Esta extensão Python ainda não está disponível.'
  const swapped = pythonRaylibSwapRival(project.installedExtensions, extension)
  const canvasRival = PYTHON_CANVAS_EXTENSION_IDS.includes(extension.id)
    ? project.installedExtensions.find(
        (item) =>
          item.id !== extension.id &&
          item.id !== swapped?.id &&
          PYTHON_CANVAS_EXTENSION_IDS.includes(item.id),
      )
    : undefined
  if (canvasRival) {
    const name = (id: string) => PYTHON_EXTENSIONS.find((item) => item.id === id)?.name ?? id
    return `${name(canvasRival.id)} e ${name(extension.id)} usam a mesma tela: remova ${name(canvasRival.id)} antes de instalar ${name(extension.id)}.`
  }
  // A tela compartilhada vem antes da regra de composição: é a instrução que a criança entende,
  // e a composição não deve citar o Multiplayer (oculto) para quem nem o instalou.
  const composition = inspectExtensionRoles([
    ...project.installedExtensions
      .filter((item) => item.id !== extension.id && item.id !== swapped?.id)
      .map((item) => item.id),
    extension.id,
  ])
  if (!composition.ok) return composition.diagnostics.map((issue) => issue.message).join(' ')
  if (!environment) return 'O ambiente Python ainda não está disponível nesta página.'
  if (allowedIds && !allowedIds.includes(extension.id))
    return 'Esta ferramenta não está liberada nesta tarefa.'
  const release = selectStudioRuntimeRelease(environment.catalog, project.runtime)
  const profile = environment.catalog.profiles.find((item) => item.id === project.runtime.profileId)
  if (!release || !profile) return 'O ambiente deste projeto não está no catálogo aprovado.'
  const access = environment.access(project)
  if (access.releaseStatus !== 'active')
    return 'Esta versão do ambiente não aceita novas extensões.'
  const installedExtensions = project.installedExtensions
    .filter((item) => item.id !== extension.id && item.id !== swapped?.id)
    .map(({ id, version }) => ({ id, version }))
  const resolved = resolveStudioProjectCapabilities({
    ...access,
    project: {
      programmingLanguage: 'python',
      kind: project.kind,
      runtime: project.runtime,
      installedExtensions: [
        ...installedExtensions,
        { id: extension.id, version: extension.version },
      ],
    },
    profile,
    release,
  })
  return resolved.valid &&
    resolved.extensionIds.includes(extension.id) &&
    resolved.operations.some(
      (operation) => operation.capability === 'edit' && operation.state === 'available',
    )
    ? null
    : 'Esta extensão não está liberada para este projeto.'
}

function extensionName(id: string) {
  if (id === PYTHON_MULTIPLAYER_EXTENSION.id) return 'Multiplayer'
  return PYTHON_EXTENSIONS.find((item) => item.id === id)?.name ?? id
}

/** Re-check authority at the action boundary; never delete or rewrite learner source. */
export async function changePythonExtension(options: {
  store: ProjectStoreApi
  expected: PythonProjectDocument
  policy(): { environment: StudioRuntimeEnvironment | null; allowedIds?: readonly string[] }
  extension: { id: string; version: string }
  action: 'install' | 'remove'
  analysis?: Pick<PythonAnalysisController, 'run'>
  assertCurrent?(): void
}): Promise<void> {
  const { store, expected, extension, action } = options
  const initialPolicy = options.policy()
  // A chave de edição: a análise desta mesma operação instala um recibo sem as capacidades de
  // execução, e isso não é mudança de autorização (runtime/authority.ts).
  const authorityKey = (policy: { environment: StudioRuntimeEnvironment | null }) =>
    studioRuntimeEditingAuthorityKey(policy.environment?.authority?.getSnapshot())
  const initialAuthority = authorityKey(initialPolicy)
  const removalPolicy = action === 'remove' ? initialPolicy : null
  let retired = false
  const unsubscribe =
    action === 'remove'
      ? store.subscribe((state) => {
          if (state.project !== expected || state.editingAccess !== 'author') retired = true
        })
      : () => {}
  function current() {
    options.assertCurrent?.()
    const latestPolicy = options.policy()
    if (
      initialAuthority &&
      (latestPolicy.environment !== initialPolicy.environment ||
        authorityKey(latestPolicy) !== initialAuthority)
    )
      throw new Error('A autorização mudou. Tente novamente; seu código foi preservado.')
    if (retired || store.getState().project !== expected)
      throw new Error('O projeto mudou. Tente novamente.')
    if (store.getState().editingAccess !== 'author')
      throw new Error('Este projeto está em observação.')
    if (removalPolicy) {
      const policy = options.policy()
      if (
        policy.environment !== removalPolicy.environment ||
        policy.allowedIds !== removalPolicy.allowedIds ||
        policy.environment?.signal?.aborted
      )
        throw new Error('O contexto da análise mudou. Tente novamente; seu código foi preservado.')
      if (policy.allowedIds && !policy.allowedIds.includes(extension.id))
        throw new Error('Esta ferramenta não pode ser removida nesta tarefa.')
      if (policy.environment?.access(expected).releaseStatus === 'revoked')
        throw new Error('O ambiente da análise foi desativado. Seu código foi preservado.')
    }
    if (action === 'install') {
      const policy = options.policy()
      const issue = pythonExtensionInstallIssue(
        expected,
        policy.environment,
        extension,
        policy.allowedIds,
      )
      if (issue) throw new Error(issue)
    }
    if (action === 'remove') {
      const composition = inspectExtensionRoles(
        expected.installedExtensions
          .filter((item) => item.id !== extension.id)
          .map((item) => item.id),
      )
      if (!composition.ok)
        throw new Error(composition.diagnostics.map((issue) => issue.message).join(' '))
    }
    // Host policy callbacks may synchronously replace the project or its writer.
    if (
      retired ||
      (initialAuthority && authorityKey(initialPolicy) !== initialAuthority) ||
      store.getState().project !== expected ||
      store.getState().editingAccess !== 'author'
    )
      throw new Error('O projeto mudou. Tente novamente.')
  }
  try {
    current()
    const existing = expected.installedExtensions.find((item) => item.id === extension.id)
    if (action === 'install') {
      if (existing?.version === extension.version) return
      if (existing) throw new Error('Remova a versão instalada antes de escolher outra.')
    } else if (!existing) return
    const activePintaScene = activePythonPintaSceneExtension(expected, initialPolicy.environment)
    const check = pythonExtensionCodeCheck(
      expected.installedExtensions,
      extension,
      action,
      activePintaScene,
    )
    if (
      check === 'turtle' ||
      check === 'pgzero' ||
      check === 'pygame' ||
      check === 'multiplayer' ||
      check === 'pinta-removal'
    ) {
      if (!options.analysis || !(removalPolicy ?? initialPolicy).environment)
        throw new Error(
          'A análise Python não está disponível para conferir a remoção. Seu código foi preservado.',
        )
      const { inspectPythonReferences, PythonExtensionInUseError } = await import(
        './removalReferences'
      )
      current()
      const label = extensionName(check === 'pinta-removal' ? RAYLIB_2D_EXTENSION.id : extension.id)
      const modules =
        check === 'multiplayer'
          ? ['sistema_zero', 'sistema_zero.multiplayer', 'sz']
          : check === 'turtle'
            ? ['turtle', 'formas_do_pinta']
            : check === 'pgzero'
              ? [
                  'pgzero',
                  'pgzrun',
                  'pygame',
                  ...(activePintaScene === extension.id ? ['pinta'] : []),
                ]
              : check === 'pinta-removal'
                ? ['pinta']
                : ['pygame', 'pinta']
      let references: Awaited<ReturnType<typeof inspectPythonReferences>>
      try {
        const implicit =
          check === 'multiplayer'
            ? {
                // `sz` é fornecido pelo complemento sem import e reservado em todo arquivo
                // que o compilador lê: qualquer uso impede a remoção.
                provided: {
                  provider: 'multiplayer',
                  names: ['sz'],
                  handlers: [],
                  everywhere: true as const,
                },
              }
            : check === 'pgzero'
              ? await import('./pgzero/catalog').then(({ PGZERO_BUILTINS }) => ({
                  provided: {
                    provider: 'pgzero',
                    names: [...PGZERO_BUILTINS.keys()],
                    handlers: [
                      'draw',
                      'update',
                      'on_key_down',
                      'on_key_up',
                      'on_mouse_down',
                      'on_mouse_up',
                      'on_mouse_move',
                      'on_music_end',
                    ],
                  },
                }))
              : {}
        current()
        references = await inspectPythonReferences(expected, options.analysis, current, {
          modules,
          label,
          ...implicit,
        })
      } catch (cause) {
        current()
        throw new Error(
          `Não foi possível concluir a análise de remoção de ${label}: ${cause instanceof Error ? cause.message : 'análise indisponível'}. Seu código e seus materiais foram preservados.`,
        )
      }
      current()
      if (references.length)
        throw new PythonExtensionInUseError(references, {
          subject: `${label} ainda é usada`,
          advice: 'Ajuste esses trechos antes de remover.',
        })
    }
    const swapped =
      action === 'install'
        ? pythonRaylibSwapRival(expected.installedExtensions, extension)
        : undefined
    const raylibCheck =
      check === 'raylib-remove' ? 'remove' : check === 'raylib-to-2d' ? 'to-2d' : null
    if (raylibCheck) {
      if (!options.analysis || !(removalPolicy ?? initialPolicy).environment)
        throw new Error(
          'A análise Python não está disponível para conferir o código. Seu código foi preservado.',
        )
      const { inspectPythonReferences, PythonExtensionInUseError } = await import(
        './removalReferences'
      )
      const label = raylibCheck === 'remove' ? extensionName(extension.id) : 'Raylib 3D'
      const query =
        raylibCheck === 'remove'
          ? {
              modules: ['pyray', 'raylib', ...(activePintaScene === extension.id ? ['pinta'] : [])],
              label,
            }
          : await import('../../runtime/python/raylib/threeDFunctions.generated').then(
              ({ RAYLIB_3D_FUNCTIONS, RAYLIB_3D_C_FUNCTIONS }) => ({
                modules: ['pyray', 'raylib'],
                label,
                names: new Set([...RAYLIB_3D_FUNCTIONS, ...RAYLIB_3D_C_FUNCTIONS]),
              }),
            )
      current()
      let references: Awaited<ReturnType<typeof inspectPythonReferences>>
      try {
        references = await inspectPythonReferences(expected, options.analysis, current, query)
      } catch (cause) {
        current()
        throw new Error(
          `Não foi possível conferir o código: ${cause instanceof Error ? cause.message : 'análise indisponível'}. Seu código e seus materiais foram preservados.`,
        )
      }
      current()
      if (references.length)
        throw new PythonExtensionInUseError(
          references,
          raylibCheck === 'remove'
            ? {
                subject:
                  activePintaScene === extension.id
                    ? `${label} ainda é usada`
                    : 'O código ainda usa o raylib',
                advice:
                  activePintaScene === extension.id
                    ? `Ajuste esses trechos antes de remover ${label}.`
                    : `Apague esses trechos antes de remover ${label}. Para trocar de Raylib, instale ${extensionName(extension.id === RAYLIB_2D_EXTENSION.id ? RAYLIB_3D_EXTENSION.id : RAYLIB_2D_EXTENSION.id)} direto: ela entra no lugar desta.`,
              }
            : {
                subject: 'O código usa funções que só a Raylib 3D tem',
                advice:
                  'Com a Raylib 2D elas dariam erro. Tire esses trechos antes de trocar para a Raylib 2D.',
              },
        )
    }
    const extensions =
      action === 'install'
        ? [
            ...expected.installedExtensions.filter((item) => item.id !== swapped?.id),
            { id: extension.id, version: extension.version, installedAt: Date.now() },
          ]
        : expected.installedExtensions.filter((item) => item.id !== extension.id)
    if (expected.kind === 'pro') {
      const { captureProRevision, applyProEditorChange } = await import('../../state/proRevision')
      const before = await captureProRevision(expected)
      current()
      if (before.version !== 2 || before.configuration.programmingLanguage !== 'python')
        throw new Error('Configuração Python inválida.')
      await applyProEditorChange(
        store,
        expected.id,
        {
          operationId: crypto.randomUUID(),
          change: {
            baseHash: before.hash,
            summary: `${action === 'install' ? 'Instalar' : 'Remover'} extensão ${extension.id}`,
            patches: [],
            configuration: {
              before: before.configuration,
              after: {
                ...before.configuration,
                extensions: extensions.map(({ id, version }) => ({ id, version })),
              },
            },
          },
        },
        undefined,
        current,
      )
    } else {
      const issue = await store.getState().applyPythonExtensions(expected, extensions, current)
      if (issue) throw new Error(issue)
    }
  } finally {
    unsubscribe()
  }
}
