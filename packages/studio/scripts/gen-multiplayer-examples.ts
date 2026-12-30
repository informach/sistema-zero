/**
 * MP-51: gera dois arquivos a partir do catálogo dos projetos de referência do Multiplayer:
 *
 * - `src/examples/__gen_multiplayerReferenceIndex.ts`: o índice LEVE para o servidor
 *   (`@sistemazero/studio/server-examples`): o que cada exemplo ensina, os passos, os blocos e as
 *   conferências, SEM o código do projeto;
 * - `src/examples/multiplayer/__gen_editorData.ts`: o que a seção da equipe aplica no editor, SEM
 *   nenhum import (um módulo folha, baixado só no clique, não reparte o pacote dos modos): a IR que
 *   a Ponte lê do código JavaScript e o `main.py` do Python.
 *
 * `bun run gen:multiplayer-examples` escreve; `--check` só confere (CI).
 */
import { join } from 'node:path'
import type { MultiplayerExampleEditorEntry } from '../src/examples/multiplayer/__gen_editorData'
import { multiplayerExamples } from '../src/examples/multiplayer/catalog'
import type { MultiplayerReferenceIndexEntry } from '../src/examples/serverExamples'
import { hasBlockingParseDiagnostics, parseProjectFilesFromParts } from '../src/parsers/project'
import { writeGeneratedSource } from './writeGeneratedSource'

export function buildMultiplayerReferenceIndex(): MultiplayerReferenceIndexEntry[] {
  return multiplayerExamples.map((example) => ({
    id: example.id,
    engineId: example.engineId,
    language: example.project.programmingLanguage,
    mode: example.mode,
    enabledModes: [...example.enabledModes],
    hybrid: example.hybrid,
    order: example.order,
    name: example.name,
    summary: example.summary,
    steps: [...example.steps],
    learningGoals: [...example.learningGoals],
    sharedState: [...example.sharedState],
    localState: [...example.localState],
    players: { ...example.players },
    requiredBlocks: [...example.requiredBlocks],
    expectedChecks: example.expectedChecks.map((check) => check.id),
  }))
}

/** O que a seção da equipe aplica: a IR lida pela Ponte (JavaScript) ou o `main.py` (Python). */
export function buildMultiplayerEditorData(): MultiplayerExampleEditorEntry[] {
  return multiplayerExamples.map((example) => {
    const base = {
      id: example.id,
      engineId: example.engineId,
      order: example.order,
      name: example.name,
      summary: example.summary,
      steps: [...example.steps],
    }
    if (example.project.programmingLanguage === 'python')
      return {
        ...base,
        language: 'python',
        mainPy: example.project.files['main.py'] ?? '',
        ...(example.project.assets.length
          ? { assets: example.project.assets.map((asset) => ({ ...asset })) }
          : {}),
      }
    const parsed = parseProjectFilesFromParts({
      html: [],
      cssSource: '',
      jsSource: example.project.files['script.js'] ?? '',
    })
    if (hasBlockingParseDiagnostics(parsed.diagnostics))
      throw new Error(`A Ponte não leu ${example.id}: ${JSON.stringify(parsed.diagnostics)}`)
    return {
      ...base,
      language: 'javascript',
      ir: {
        ...parsed.ir,
        extensions: [{ extensionId: example.engineId }, { extensionId: 'multiplayer' }],
      },
    }
  })
}

const EDITOR_DATA_HEADER = `// GERADO por scripts/gen-multiplayer-examples.ts. NÃO EDITE À MÃO.
// Mudou um exemplo do Multiplayer? Rode \`bun run gen:multiplayer-examples\`.
// Sem imports: a seção da equipe baixa este módulo só no clique (fora do pacote dos modos).

/** Um exemplo como a seção "Exemplos de referência" o aplica no editor. */
export interface MultiplayerExampleEditorEntry {
  readonly id: string
  readonly engineId: string
  readonly order: number
  readonly name: string
  readonly summary: string
  readonly steps: readonly string[]
  readonly language: 'javascript' | 'python'
  /** JavaScript: a IR que a Ponte lê do código do exemplo (motor + Multiplayer). */
  readonly ir?: unknown
  /** Python: o \`main.py\` do exemplo. */
  readonly mainPy?: string
  /**
   * Python: as imagens que o programa usa e que o projeto aberto ainda não tem (o desenho
   * \`jogador\` do Actor do Pygame Zero), no formato dos recursos do projeto.
   */
  readonly assets?: readonly {
    readonly id: string
    readonly name: string
    readonly kind: 'image' | 'audio' | 'font'
    readonly source: 'upload'
    readonly proPath: string
    readonly dataUrl: string
    readonly license?: { readonly name: string; readonly attribution: string }
  }[]
}
`

const SRC = join(import.meta.dir, '..', 'src', 'examples')
const INDEX_FILE = join(SRC, '__gen_multiplayerReferenceIndex.ts')
const EDITOR_FILE = join(SRC, 'multiplayer', '__gen_editorData.ts')

if (import.meta.main) {
  const entries = buildMultiplayerReferenceIndex()
  const editorData = buildMultiplayerEditorData()
  if (process.argv.includes('--check')) {
    const current = (await import(INDEX_FILE)).MULTIPLAYER_REFERENCE_INDEX
    if (JSON.stringify(current) !== JSON.stringify(entries))
      throw new Error(
        'O índice dos exemplos do Multiplayer mudou; rode bun run gen:multiplayer-examples',
      )
    const editor = (await import(EDITOR_FILE)).MULTIPLAYER_EXAMPLES_EDITOR_DATA
    if (JSON.stringify(editor) !== JSON.stringify(editorData))
      throw new Error(
        'Os dados dos exemplos do Multiplayer no editor mudaram; rode bun run gen:multiplayer-examples',
      )
    console.log(`índice e dados do editor do Multiplayer conferidos: ${entries.length} exemplos`)
  } else {
    writeGeneratedSource(
      INDEX_FILE,
      [
        '// GERADO por scripts/gen-multiplayer-examples.ts. NÃO EDITE À MÃO.',
        '// Mudou um exemplo do Multiplayer? Rode `bun run gen:multiplayer-examples`.',
        "import type { MultiplayerReferenceIndexEntry } from './serverExamples'",
        '',
        `export const MULTIPLAYER_REFERENCE_INDEX: readonly MultiplayerReferenceIndexEntry[] = ${JSON.stringify(entries, null, 2)}`,
        '',
      ].join('\n'),
    )
    // Uma linha de JSON num texto: o módulo fica pequeno para o Biome e não tem import.
    writeGeneratedSource(
      EDITOR_FILE,
      `${EDITOR_DATA_HEADER}
export const MULTIPLAYER_EXAMPLES_EDITOR_DATA: readonly MultiplayerExampleEditorEntry[] = JSON.parse(
  ${JSON.stringify(JSON.stringify(editorData))},
)
`,
    )
    const formatted = Bun.spawnSync({
      cmd: [process.execPath, 'x', 'biome', 'format', '--write', INDEX_FILE, EDITOR_FILE],
      cwd: join(import.meta.dir, '..'),
      stdout: 'inherit',
      stderr: 'inherit',
    })
    if (formatted.exitCode !== 0) throw new Error('O Biome não formatou os arquivos gerados.')
    console.log(`gerado: ${entries.length} exemplos do Multiplayer (índice e dados do editor)`)
  }
}
