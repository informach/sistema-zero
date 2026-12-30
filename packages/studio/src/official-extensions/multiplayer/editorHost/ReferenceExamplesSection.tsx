/**
 * Os projetos de referência do Multiplayer (MP-51) na aba "Quatro jogadores" da equipe: os
 * exemplos do motor do projeto, na ordem do percurso (cooperação, turnos, ação e o híbrido), com
 * o que cada um ensina e o passo a passo. "Usar este exemplo" troca o código do projeto aberto
 * pelo do exemplo, depois de confirmar (como "Carregar exemplo" do painel de Extensões); no
 * Python, acrescenta antes as imagens que o programa usa e o projeto ainda não tem.
 *
 * Só para a equipe, como toda a galeria de exemplos: o painel já é do laboratório
 * (`multiplayerLab`), e a seção ainda pede os exemplos liberados pelo host. O catálogo é baixado
 * só no clique (fora da carga inicial do editor).
 */
import { type JSX, useState } from 'react'
import type { SZIRV2 } from '#ir'
import { Button } from '#ui'
import type { MultiplayerExampleEditorEntry } from '../../../examples/multiplayer/__gen_editorData'
import { useProjectStoreApi } from '../../../state/projectStore'
import { useStudioExamplesVisible } from '../../../studio/examples-visibility'
import { useStudioExecution } from '../../../studio/observation'

const TEXT = {
  title: 'Exemplos de referência',
  intro: 'Jogos prontos deste motor para testar com quatro pessoas. Só a equipe vê.',
  show: 'Ver os exemplos',
  loading: 'Abrindo os exemplos...',
  failed: 'Não deu para abrir os exemplos. Tente de novo.',
  use: 'Usar este exemplo',
  confirm: 'O código deste projeto vai ser trocado pelo do exemplo. Quer continuar?',
  yes: 'Trocar o código',
  no: 'Cancelar',
  done: 'Pronto! O exemplo está no projeto.',
  steps: 'Passo a passo',
  empty: 'Este motor ainda não tem exemplos.',
}

const MODE_LABEL: Readonly<Record<number, string>> = {
  1: 'Cooperação',
  2: 'Turnos',
  3: 'Ação',
  4: 'Híbrido',
}

/**
 * Troca o código do projeto aberto pelo do exemplo (o motor e o Multiplayer já estão nele). Os
 * dados vêm de um módulo gerado sem imports, e os blocos e os arquivos do JavaScript saem do mesmo
 * caminho da galeria (`buildProjectFromIR`, que o editor já baixa sob demanda): nenhuma entrada
 * nova reparte o pacote dos modos.
 */
async function applyExample(
  store: ReturnType<typeof useProjectStoreApi>,
  example: MultiplayerExampleEditorEntry,
): Promise<string | null> {
  const project = store.getState().project
  if (!project) return 'Abra um projeto antes.'
  const python = 'programmingLanguage' in project && project.programmingLanguage === 'python'
  if (example.language === 'python') {
    if (!python) return 'Este exemplo é de um projeto Python.'
    // Primeiro as imagens que o programa usa e o projeto ainda não tem (o desenho `jogador` do
    // Actor do Pygame Zero), pelo mesmo caminho dos materiais do jogo; depois o código.
    for (const asset of example.assets ?? []) {
      if (store.getState().project?.assets?.some((current) => current.name === asset.name)) continue
      const problem = store.getState().addAsset({
        name: asset.name,
        dataUrl: asset.dataUrl,
        kind: asset.kind,
        ...(asset.license ? { license: asset.license } : {}),
      })
      if (problem) return problem
    }
    return store.getState().setPythonFile('main.py', example.mainPy ?? '')
  }
  if (python) return 'Este exemplo é de um projeto JavaScript.'
  const { buildProjectFromIR } = await import('../../../projects/projectFromIR')
  const built = buildProjectFromIR(project.name, example.ir as SZIRV2)
  store.getState().applyProjectState({
    ir: built.ir,
    blocksState: built.blocksState,
    files: built.files,
  })
  return null
}

export function ReferenceExamplesSection({ engineId }: { engineId: string }): JSX.Element | null {
  const visible = useStudioExamplesVisible()
  const execution = useStudioExecution()
  const store = useProjectStoreApi()
  const [examples, setExamples] = useState<readonly MultiplayerExampleEditorEntry[] | null>(null)
  const [status, setStatus] = useState<'idle' | 'loading' | 'failed'>('idle')
  const [pending, setPending] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  if (!visible) return null
  const author = execution.editingAccess === 'author'

  async function load() {
    setStatus('loading')
    try {
      const { MULTIPLAYER_EXAMPLES_EDITOR_DATA } = await import(
        '../../../examples/multiplayer/__gen_editorData'
      )
      setExamples(
        MULTIPLAYER_EXAMPLES_EDITOR_DATA.filter((example) => example.engineId === engineId),
      )
      setStatus('idle')
    } catch {
      setStatus('failed')
    }
  }

  async function use(example: MultiplayerExampleEditorEntry) {
    setPending(null)
    const problem = await applyExample(store, example).catch(() => TEXT.failed)
    setMessage(problem ?? TEXT.done)
  }

  return (
    <section
      className="flex flex-col gap-2 rounded-2xl border-2 border-sz-border p-3"
      aria-label={TEXT.title}
      data-multiplayer-examples=""
    >
      <h3 className="m-0 text-sm font-bold text-sz-fg">{TEXT.title}</h3>
      <p className="m-0 text-xs text-sz-fg-soft">{TEXT.intro}</p>
      {examples === null ? (
        <Button
          size="sm"
          variant="ghost"
          disabled={status === 'loading'}
          onClick={() => void load()}
        >
          {status === 'loading' ? TEXT.loading : TEXT.show}
        </Button>
      ) : examples.length === 0 ? (
        <p className="m-0 text-xs">{TEXT.empty}</p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {examples.map((example) => (
            <li
              key={example.id}
              className="flex flex-col gap-1 rounded-xl bg-sz-bg p-2"
              data-example-id={example.id}
            >
              <span className="text-xs font-bold text-sz-fg-soft">
                {MODE_LABEL[example.order] ?? ''}
              </span>
              <span className="font-semibold text-sz-fg">{example.name}</span>
              <span className="text-xs">{example.summary}</span>
              <details className="text-xs">
                <summary className="cursor-pointer">{TEXT.steps}</summary>
                <ol className="m-0 pl-5">
                  {example.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </details>
              {pending === example.id ? (
                <fieldset className="m-0 flex flex-wrap items-center gap-2 border-0 p-0">
                  <legend className="text-xs font-bold">{TEXT.confirm}</legend>
                  <Button size="sm" onClick={() => void use(example)}>
                    {TEXT.yes}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setPending(null)}>
                    {TEXT.no}
                  </Button>
                </fieldset>
              ) : (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={!author}
                  onClick={() => {
                    setMessage(null)
                    setPending(example.id)
                  }}
                >
                  {TEXT.use}
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {status === 'failed' ? (
        <p role="alert" className="m-0 text-xs text-sz-error">
          {TEXT.failed}
        </p>
      ) : null}
      {message ? (
        <p role="status" className="m-0 text-xs">
          {message}
        </p>
      ) : null}
    </section>
  )
}

export default ReferenceExamplesSection
