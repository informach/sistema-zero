/**
 * MP-49: o pacote local do "Baixar fonte" de um projeto Python com Multiplayer.
 *
 * O projeto baixado não tem vínculo nenhum com a plataforma (decisão de 07/12/2026): nada de conta,
 * token, código de pareamento ou endereço do servidor da plataforma. O zip leva:
 * - `servidor_da_sala.py` e `jogar_em_rede.py`: a sala da rede de casa (até quatro pessoas), em
 *   Python puro, e a entrada de cada computador nela;
 * - `sistemazero_multiplayer/`: a biblioteca com o mesmo `sz` do navegador e a sala que roda o
 *   kernel (`packages/multiplayer-python/pacote`, gerado em `multiplayerPythonPackage.generated.ts`);
 * - `sistemazero_multiplayer/kernel/`: o MESMO `.wasm` qualificado da plataforma, pelo hash;
 * - `sistemazero_multiplayer/partida.json`: as regras que o compilador da plataforma preparou desta
 *   fonte, a apresentação do laboratório e o hash de cada `.py` exportado.
 *
 * As regras e a física nunca são reescritas em Python: a sala só monta os quadros e roda o kernel.
 */
import { canonicalJson } from '@sistemazero/core/creations'
import type { RulesArtifact } from '@sistemazero/core/multiplayer'
import { sha256Hex } from '@sistemazero/core/security/sha256'
import { studioPortableFileConflict } from '@sistemazero/core/studio/project-environment'
import { COMMITTED_KERNEL_HASH } from '@sistemazero/multiplayer-sim/committed-kernel'
import type { ExportFileMap } from './fileMap'

export type PythonMultiplayerEngineId =
  | 'python-turtle'
  | 'python-pgzero'
  | 'python-pygame'
  | 'python-raylib-2d'
  | 'python-raylib-3d'

/** As regras do projeto, compiladas pelo compilador da plataforma no editor. */
export interface PythonMultiplayerCompiled {
  readonly engineId: PythonMultiplayerEngineId
  readonly rules: RulesArtifact
  readonly rulesHash: string
}

/**
 * O que só o editor tem: o analisador Python aprovado do projeto (para compilar as regras) e o
 * kernel servido pelo app. Sem esta porta (outro host, teste), o pacote não entra e o aviso diz.
 */
export interface PythonMultiplayerExportPort {
  compile(project: unknown, signal?: AbortSignal): Promise<PythonMultiplayerCompiled>
  kernel(signal?: AbortSignal): Promise<{ readonly bytes: Uint8Array; readonly hash: string }>
}

export const PYTHON_MULTIPLAYER_LOCAL_REQUIREMENTS = 'requisitos-multiplayer.txt'
export const PYTHON_MULTIPLAYER_LOCAL_SERVER = 'servidor_da_sala.py'
export const PYTHON_MULTIPLAYER_LOCAL_LAUNCHER = 'jogar_em_rede.py'
const LIBRARY = 'sistemazero_multiplayer'

export interface PythonMultiplayerLocalPackage {
  /** Os arquivos do pacote, menos o `partida.json` (escrito por `finishPythonMultiplayerLocalPackage`). */
  readonly files: ExportFileMap
  readonly game: Readonly<Record<string, unknown>>
  readonly generated: readonly string[]
  readonly manifest: {
    readonly engineId: PythonMultiplayerEngineId
    readonly kernelSha256: string
    readonly rulesSha256: string
    readonly minimumPlayers: number
    readonly requirementsPath: string
    readonly gamePath: string
  }
}

export function hasPythonMultiplayer(project: {
  readonly installedExtensions: readonly { readonly id: string }[]
}) {
  return project.installedExtensions.some((extension) => extension.id === 'multiplayer')
}

const utf8 = new TextEncoder()

/**
 * Monta o pacote local (as regras compiladas desta fonte, o kernel e a biblioteca). `files` é o
 * mapa da exportação com as fontes: nenhuma peça do pacote pode tomar o lugar de um arquivo dele.
 */
export async function buildPythonMultiplayerLocalPackage(input: {
  project: unknown
  files: ExportFileMap
  directories: readonly string[]
  entrypoint: string
  port: PythonMultiplayerExportPort
  signal?: AbortSignal
}): Promise<PythonMultiplayerLocalPackage> {
  const { MULTIPLAYER_PYTHON_PACKAGE_FILES } = await import('./multiplayerPythonPackage.generated')
  const kernelPath = `${LIBRARY}/kernel/multiplayer_sim-${COMMITTED_KERNEL_HASH}.wasm`
  const gamePath = `${LIBRARY}/partida.json`
  const paths = [...Object.keys(MULTIPLAYER_PYTHON_PACKAGE_FILES), kernelPath, gamePath]
  const occupied = Object.keys(input.files)
  if (studioPortableFileConflict([...occupied, ...paths], [...input.directories]))
    throw new PythonMultiplayerLocalProblem(
      `O projeto já tem um arquivo com o nome de uma peça do pacote de rede (${LIBRARY}, ${PYTHON_MULTIPLAYER_LOCAL_SERVER} ou ${PYTHON_MULTIPLAYER_LOCAL_LAUNCHER}). Renomeie o seu arquivo para levar o jogo em rede de casa.`,
    )
  const compiled = await input.port.compile(input.project, input.signal)
  input.signal?.throwIfAborted()
  const [
    { canonicalRulesBytes, multiplayerActionChannel },
    { labPythonPresentation },
    { pythonCanvasShapes },
    descriptors,
  ] = await Promise.all([
    import('@sistemazero/core/multiplayer'),
    import('../official-extensions/multiplayer/editorHost/labPython'),
    import('../official-extensions/multiplayer/adapters/pythonCanvasRuntimeBridge'),
    presentationDescriptors(),
  ])
  const rulesText = new TextDecoder().decode(canonicalRulesBytes(compiled.rules))
  if ((await sha256Hex(utf8.encode(rulesText))) !== compiled.rulesHash)
    throw new PythonMultiplayerLocalProblem(
      'As regras compiladas não conferem com o hash da compilação. Tente baixar de novo.',
    )
  const kernel = await input.port.kernel(input.signal)
  input.signal?.throwIfAborted()
  if (kernel.hash !== COMMITTED_KERNEL_HASH || (await sha256Hex(kernel.bytes)) !== kernel.hash)
    throw new PythonMultiplayerLocalProblem(
      'O kernel recebido não é o kernel qualificado da plataforma. Tente baixar de novo.',
    )
  const descriptor = descriptors[compiled.engineId]
  const lab = JSON.parse(labPythonPresentation(compiled.engineId, compiled.rules)) as {
    appearance: unknown
    controls: unknown
  }
  const game = {
    formato: 1,
    motor: compiled.engineId,
    entrada: input.entrypoint,
    kernel: { sha256: COMMITTED_KERNEL_HASH },
    regras: { texto: rulesText, sha256: compiled.rulesHash },
    minimoDeJogadores: 2,
    apresentacao: {
      appearance: lab.appearance,
      controls: lab.controls,
      shapes: pythonCanvasShapes(compiled.rules),
      // Por onde cada ação de entrada vai: controle de movimento (mp.input) ou ação (mp.command).
      channels: Object.fromEntries(
        compiled.rules.actions.flatMap((action) => {
          const channel = multiplayerActionChannel(action)
          return channel ? [[action.id, channel]] : []
        }),
      ),
      unitsPerKernelUnit: descriptor.unitsPerKernelUnit,
      verticalAxis: descriptor.verticalAxis,
    },
  }
  const files: ExportFileMap = { ...MULTIPLAYER_PYTHON_PACKAGE_FILES }
  files[kernelPath] = Uint8Array.from(kernel.bytes)
  return {
    files,
    game,
    generated: [...Object.keys(files), gamePath].sort(),
    manifest: {
      engineId: compiled.engineId,
      kernelSha256: COMMITTED_KERNEL_HASH,
      rulesSha256: compiled.rulesHash,
      minimumPlayers: game.minimoDeJogadores,
      requirementsPath: PYTHON_MULTIPLAYER_LOCAL_REQUIREMENTS,
      gamePath,
    },
  }
}

/**
 * Escreve o `partida.json` com o hash de CADA `.py` do zip final (fontes da criança e módulos que
 * a exportação acrescenta), menos a própria biblioteca: o lançador recusa jogar em rede com um
 * código diferente do que as regras compiladas descrevem.
 */
export async function finishPythonMultiplayerLocalPackage(
  pkg: PythonMultiplayerLocalPackage,
  files: ExportFileMap,
): Promise<void> {
  const own = new Set(pkg.generated)
  const sources: { caminho: string; sha256: string }[] = []
  for (const path of Object.keys(files)
    .filter((item) => item.endsWith('.py') && !own.has(item))
    .sort()) {
    const content = files[path]!
    sources.push({
      caminho: path,
      sha256: await sha256Hex(typeof content === 'string' ? utf8.encode(content) : content),
    })
  }
  files[pkg.manifest.gamePath] = `${JSON.stringify(
    JSON.parse(canonicalJson({ ...pkg.game, fontes: sources })),
    null,
    2,
  )}\n`
}

/** Um motivo para o pacote local não entrar, com a frase para quem baixou. */
export class PythonMultiplayerLocalProblem extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'PythonMultiplayerLocalProblem'
  }
}

async function presentationDescriptors() {
  const [turtle, pgzero, pygame, raylib] = await Promise.all([
    import('../official-extensions/multiplayer/adapters/pythonTurtlePresentation'),
    import('../official-extensions/multiplayer/adapters/pythonPgzeroPresentation'),
    import('../official-extensions/multiplayer/adapters/pythonPygamePresentation'),
    import('../official-extensions/multiplayer/adapters/pythonRaylibPresentation'),
  ])
  return {
    'python-turtle': turtle.PYTHON_TURTLE_PRESENTATION,
    'python-pgzero': pgzero.PYTHON_PGZERO_PRESENTATION,
    'python-pygame': pygame.PYTHON_PYGAME_PRESENTATION,
    'python-raylib-2d': raylib.PYTHON_RAYLIB2D_PRESENTATION,
    'python-raylib-3d': raylib.PYTHON_RAYLIB3D_PRESENTATION,
  } as const
}
