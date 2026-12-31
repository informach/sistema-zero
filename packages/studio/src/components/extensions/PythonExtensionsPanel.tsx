import { usePecasDoKids } from '@sistemazero/ui/kids'
import { Plus, Trash2 } from 'lucide-react'
import { useLayoutEffect, useRef, useState } from 'react'
import { Button, ConfirmDialog, Modal, NotaDaJanela } from '#ui'
import { isPythonProject, type PythonProjectDocument } from '../../core/editableProject'
import { PYTHON_EXTENSIONS } from '../../python/extensions/catalog'
import {
  activePythonPintaSceneExtension,
  changePythonExtension,
  PYTHON_MULTIPLAYER_EXTENSION,
  pythonExtensionCodeCheck,
  pythonExtensionInstallIssue,
  pythonRaylibSwapRival,
} from '../../python/extensions/operations'
import { studioRuntimeEditingAuthorityKey } from '../../runtime/authority'
import { useProjectStore, useProjectStoreApi } from '../../state/projectStore'
import { useStudioConfig } from '../../studio/config'
import { useStudioMultiplayerChild, useStudioMultiplayerLab } from '../../studio/multiplayer-lab'
import { useStudioExecution } from '../../studio/observation'
import { useStudioRuntimeEnvironment } from '../../studio/runtime-environment'
import { CartaoDoConjunto } from './CartaoDoConjunto'
import type { ExtensionsPanelProps } from './ExtensionsPanel'

/**
 * O complemento Multiplayer no painel Python (MP-30). Ele entra sempre junto de um motor (Turtle,
 * Pygame Zero, pygame-ce, Raylib 2D ou Raylib 3D); sem motor, a composição explica o que falta.
 */
const PYTHON_MULTIPLAYER_ENTRY = Object.freeze({
  ...PYTHON_MULTIPLAYER_EXTENSION,
  name: 'Multiplayer',
  description:
    'Complemento para jogar junto com até quatro pessoas. As regras da sala valem para todos; cada pessoa joga no próprio aparelho.',
  help: 'Funciona junto com o Turtle, o Pygame Zero, o Pygame-ce, o Raylib 2D ou o Raylib 3D. Depois de instalar, a aba "Jogar junto" abre a sala.',
})

export function PythonExtensionsPanel({ open, onClose }: ExtensionsPanelProps) {
  const kids = usePecasDoKids()
  const apoio = kids ? 'kz-apoio' : 'mt-2 text-sm text-sz-fg-soft'
  const project = useProjectStore((state) => state.project)
  const editingAccess = useProjectStore((state) => state.editingAccess)
  const store = useProjectStoreApi()
  const environment = useStudioRuntimeEnvironment()
  // A chave de edição, não o retrato inteiro: a análise da remoção instala um recibo sem as
  // capacidades de execução, e isso não pode cancelar a própria operação (runtime/authority.ts).
  const authority = studioRuntimeEditingAuthorityKey(environment?.authority?.getSnapshot())
  const allowedIds = useStudioConfig().learning.allowExtensions
  const multiplayerLab = useStudioMultiplayerLab()
  const multiplayerChild = useStudioMultiplayerChild()
  const execution = useStudioExecution()
  const mount = useRef<HTMLDivElement>(null)
  const operation = useRef<{ cancelled: boolean; dispose(): void } | null>(null)
  const policyRef = useRef({
    environment,
    authority,
    allowedIds,
    writerEpoch: execution.writerEpoch,
  })
  useLayoutEffect(() => {
    policyRef.current = {
      environment: open && execution.editingAccess === 'author' ? environment : null,
      authority,
      allowedIds,
      writerEpoch: execution.writerEpoch,
    }
    setPending(false)
    setError(null)
    return () => {
      if (operation.current) {
        operation.current.cancelled = true
        operation.current.dispose()
        operation.current = null
      }
      policyRef.current = {
        environment: null,
        authority: undefined,
        allowedIds: [],
        writerEpoch: execution.writerEpoch,
      }
    }
  }, [environment, authority, allowedIds, execution.writerEpoch, execution.editingAccess, open])
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [removal, setRemoval] = useState<{
    project: PythonProjectDocument
    extension: { id: string; version: string }
  } | null>(null)
  if (!project || !isPythonProject(project)) return null
  const multiplayerInstalled = project.installedExtensions.some(
    (item) => item.id === PYTHON_MULTIPLAYER_EXTENSION.id,
  )
  // O Multiplayer (oculto na loja) é oferecido com o mesmo portão do JavaScript: a equipe no
  // laboratório e a criança que pode abrir salas com os jogos que criou (MP-45). Numa aula ou
  // biblioteca, a lista de ferramentas da tarefa decide: sem o Multiplayer nela, nada aparece.
  const multiplayerOffered =
    !multiplayerInstalled &&
    (multiplayerLab || multiplayerChild) &&
    (allowedIds === undefined || allowedIds.includes(PYTHON_MULTIPLAYER_EXTENSION.id))
  const entries = [
    ...PYTHON_EXTENSIONS,
    ...(multiplayerOffered ? [PYTHON_MULTIPLAYER_ENTRY] : []),
    ...project.installedExtensions
      .filter((item) => !PYTHON_EXTENSIONS.some((known) => known.id === item.id))
      .map((item) =>
        item.id === PYTHON_MULTIPLAYER_EXTENSION.id
          ? { ...PYTHON_MULTIPLAYER_ENTRY, ...item }
          : { ...item, name: item.id, description: 'Extensão salva neste projeto.', help: '' },
      ),
  ]
  const disabled = pending || editingAccess !== 'author'
  async function change(
    expected: PythonProjectDocument,
    extension: { id: string; version: string },
    action: 'install' | 'remove',
  ) {
    if (operation.current) return
    const owner = { cancelled: false, dispose() {} }
    operation.current = owner
    const policy = policyRef.current
    const initialAuthority = policy.authority
    let unsubscribe = () => {}
    setPending(true)
    setError(null)
    try {
      let analysis:
        | Pick<import('../../python/language/controller').PythonAnalysisController, 'run'>
        | undefined
      if (
        pythonExtensionCodeCheck(
          expected.installedExtensions,
          extension,
          action,
          activePythonPintaSceneExtension(expected, policy.environment),
        )
      ) {
        const { createPythonAnalysisController } = await import('../../python/language/controller')
        if (owner.cancelled) throw new Error('O contexto da análise mudou. Tente novamente.')
        const controller = createPythonAnalysisController({
          project: () =>
            !owner.cancelled &&
            policyRef.current.environment === policy.environment &&
            studioRuntimeEditingAuthorityKey(policy.environment?.authority?.getSnapshot()) ===
              initialAuthority &&
            store.getState().editingAccess === 'author' &&
            store.getState().project === expected
              ? expected
              : null,
          environment: () => policyRef.current.environment,
          writerEpoch: () => policyRef.current.writerEpoch ?? null,
          mountFrame() {
            if (owner.cancelled || !mount.current?.isConnected)
              throw new Error('A análise Python foi encerrada.')
            const frame = document.createElement('iframe')
            frame.hidden = true
            mount.current.append(frame)
            return { frame, release: () => frame.remove() }
          },
        })
        owner.dispose = () => controller.dispose()
        unsubscribe = store.subscribe((state) => {
          if (state.project !== expected || state.editingAccess !== 'author') {
            owner.cancelled = true
            owner.dispose()
          }
        })
        analysis = controller
      }
      await changePythonExtension({
        store,
        expected,
        extension,
        action,
        policy: () => policyRef.current,
        analysis,
        assertCurrent() {
          if (
            operation.current !== owner ||
            owner.cancelled ||
            studioRuntimeEditingAuthorityKey(policy.environment?.authority?.getSnapshot()) !==
              initialAuthority
          )
            throw new Error(
              'O contexto da análise mudou. Tente novamente; seu código foi preservado.',
            )
        },
      })
      if (operation.current === owner) setRemoval(null)
    } catch (cause) {
      if (operation.current === owner && !owner.cancelled)
        setError(cause instanceof Error ? cause.message : 'Não foi possível alterar a extensão.')
    } finally {
      unsubscribe()
      owner.dispose()
      if (operation.current === owner) {
        operation.current = null
        setPending(false)
      }
    }
  }
  return (
    <>
      <div ref={mount} hidden />
      <Modal
        open={open}
        onClose={() => !pending && onClose()}
        title="Extensões Python"
        closeLabel="Fechar"
        kids={{ presa: Boolean(pending) }}
      >
        <p className={kids ? 'kz-apoio' : 'mb-4 text-sm text-sz-fg-soft'}>
          Os recursos de Programação já fazem parte do Python. Escolha uma extensão para acrescentar
          novas ferramentas.
        </p>
        <ul className={kids ? 'sz-conjuntos' : 'space-y-3'}>
          {entries.map((extension) => {
            const installed = project.installedExtensions.find((item) => item.id === extension.id)
            const issue = installed
              ? null
              : pythonExtensionInstallIssue(project, environment, extension, allowedIds)
            // Raylib 2D and 3D take each other's place: the button says so.
            const replaces = installed
              ? undefined
              : PYTHON_EXTENSIONS.find(
                  (item) =>
                    item.id === pythonRaylibSwapRival(project.installedExtensions, extension)?.id,
                )
            const verb = installed ? 'Remover' : replaces ? 'Trocar para' : 'Instalar'

            return (
              <CartaoDoConjunto
                key={extension.id}
                nome={extension.name}
                noJogo={installed && 'Instalada'}
                frase={extension.description}
                acao={
                  <Button
                    size="sm"
                    variant={installed ? 'ghost' : 'primary'}
                    icone={installed ? Trash2 : Plus}
                    papel={installed ? 'tirar' : undefined}
                    disabled={disabled || !!issue}
                    aria-label={`${verb} ${extension.name}`}
                    onClick={() =>
                      installed
                        ? setRemoval({ project, extension: installed })
                        : void change(project, extension, 'install')
                    }
                  >
                    {replaces ? `Trocar para ${extension.name}` : verb}
                  </Button>
                }
              >
                {extension.help && <p className={apoio}>{extension.help}</p>}
                {replaces && !issue && (
                  <p className={apoio}>
                    Entra no lugar da {replaces.name}, e o código continua o mesmo.
                  </p>
                )}
                {issue && <p className={apoio}>{issue}</p>}
              </CartaoDoConjunto>
            )
          })}
        </ul>
        {error && <NotaDaJanela tom="falha">{error}</NotaDaJanela>}
      </Modal>
      <ConfirmDialog
        open={open && !!removal}
        title="Remover extensão?"
        confirmLabel="Remover"
        onConfirm={() => {
          if (removal) void change(removal.project, removal.extension, 'remove')
        }}
        onCancel={() => setRemoval(null)}
        busy={Boolean(pending)}
        danger
      >
        <p>
          Seu código continua salvo. Para executar os comandos desta extensão, você precisará
          instalá-la novamente. Antes de remover, vamos conferir os imports Python. Se a extensão
          ainda estiver em uso, indicaremos os arquivos e as linhas que precisam ser ajustados.
        </p>
        {error && <NotaDaJanela tom="falha">{error}</NotaDaJanela>}
      </ConfirmDialog>
    </>
  )
}
