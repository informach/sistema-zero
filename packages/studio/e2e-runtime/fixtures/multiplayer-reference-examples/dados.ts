/**
 * MP-51: os dados dos e2e da tela de cada exemplo de referência, num JSON no stdout:
 *
 * - `planos`: o plano de cada exemplo (`scripts/multiplayer/exemplos-de-referencia.ts`);
 * - `bases`: o projeto JavaScript que o e2e importa antes de escolher o exemplo (o motor e o
 *   Multiplayer instalados, com o código de OUTRO exemplo do mesmo motor, para a galeria trocar de
 *   verdade);
 * - `fontesPython`: o `main.py` de outro exemplo do mesmo motor, que a bancada Python abre antes;
 * - `exemplosPython`: o `main.py` de cada exemplo Python (o zip baixado tem que trazer este);
 * - `lancamento`: o `versao.json` do lançamento atual (o mesmo do `fontes.ts` da MP-49).
 *
 * Uso (na raiz): bun packages/studio/e2e-runtime/fixtures/multiplayer-reference-examples/dados.ts
 */
import { PLANOS_DOS_EXEMPLOS } from '../../../../../scripts/multiplayer/exemplos-de-referencia'
import {
  currentRelease,
  localPackageVersion,
} from '../../../../../scripts/multiplayer/sdk-release-deps'
import { createBlankProjectSnapshot } from '../../../src/core/blankProject'
import { multiplayerExamples } from '../../../src/examples/multiplayer/catalog'
import type { MultiplayerExample } from '../../../src/examples/multiplayer/types'

/** Outro exemplo do mesmo motor: o código que a galeria vai trocar. */
function outro(example: MultiplayerExample) {
  const vizinho = multiplayerExamples.find(
    (item) => item.engineId === example.engineId && item.id !== example.id,
  )
  if (!vizinho) throw new Error(`Sem outro exemplo do motor ${example.engineId}`)
  return vizinho
}

const bases: Record<string, string> = {}
const fontesPython: Record<string, string> = {}
const exemplosPython: Record<string, string> = {}
for (const example of multiplayerExamples) {
  const vizinho = outro(example)
  if (example.project.programmingLanguage === 'python') {
    fontesPython[example.id] = vizinho.project.files['main.py'] ?? ''
    exemplosPython[example.id] = example.project.files['main.py'] ?? ''
    continue
  }
  bases[example.id] = JSON.stringify({
    ...createBlankProjectSnapshot(`mp51-${example.engineId}`, vizinho.name),
    createdAt: 1,
    updatedAt: 2,
    mode: 'bridge' as const,
    ir: null,
    blocksState: null,
    files: { ...vizinho.project.files },
    installedExtensions: vizinho.project.installedExtensions.map((extension) => ({
      ...extension,
      installedAt: 1,
    })),
  })
}

process.stdout.write(
  JSON.stringify({
    planos: PLANOS_DOS_EXEMPLOS,
    bases,
    fontesPython,
    exemplosPython,
    // O que o versao.json de todo zip baixado tem que dizer: o lançamento atual da biblioteca.
    lancamento: localPackageVersion(currentRelease().manifest),
  }),
)
