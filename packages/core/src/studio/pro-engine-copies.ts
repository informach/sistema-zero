import copies3D from './pro-3d-copies.generated.json' with { type: 'json' }
import type { StudioProPlatformFiles } from './pro-build'
import {
  STUDIO_PRO_ENGINE_COPIES,
  STUDIO_PRO_ENGINE_EQUIVALENT_COPIES,
} from './pro-engine-copies.generated'
import multiplayerLoaders from './pro-multiplayer-loaders.generated.json' with { type: 'json' }

/**
 * As cópias do motor 2D que a conversão para o Pro escreve como arquivo do projeto
 * (`public/sz-ext/<id>.js`, perto de 400 mil caracteres). Este inventário guarda o sha256 de cada
 * cópia que o Estúdio já publicou e é a fonte única de quem precisa reconhecê-las: o "Atualizar o
 * motor" e a revisão local do Estúdio, e os servidores (BFF, Members e o compilador remoto), que
 * aceitam uma cópia intacta fora do orçamento dos arquivos da criança. O gerador do Estúdio o
 * atualiza: `bun run --cwd packages/studio gen:pro-engine-copies` (o teste do Estúdio falha quando
 * o motor de agora não está aqui).
 */
export const STUDIO_PRO_ENGINE_EXTENSION_IDS = ['game-2d', 'game-2d-advanced'] as const
export type StudioProEngineExtensionId = (typeof STUDIO_PRO_ENGINE_EXTENSION_IDS)[number]
/** `completo` leva o cenário do Pinta; `sem-cenario-pinta` é a variante que a conversão escreve para quem não o usa. */
export const STUDIO_PRO_ENGINE_VARIANTS = ['completo', 'sem-cenario-pinta'] as const
export type StudioProEngineVariant = (typeof STUDIO_PRO_ENGINE_VARIANTS)[number]
export type StudioProEngineInventory = Readonly<
  Record<StudioProEngineExtensionId, Readonly<Record<StudioProEngineVariant, readonly string[]>>>
>
/** Same engine implementation, differing only in its published factory serialization. */
export type StudioProEngineEquivalentCopies = Readonly<
  Record<StudioProEngineExtensionId, Readonly<Record<string, readonly string[]>>>
>

export const studioProEngineCopyPath = (extensionId: StudioProEngineExtensionId) =>
  `public/sz-ext/${extensionId}.js`

export { STUDIO_PRO_ENGINE_COPIES, STUDIO_PRO_ENGINE_EQUIVALENT_COPIES }

/** Older engine implementations remain distinct; this table only attests identical bodies. */
export function studioProEngineCopyEquivalent(
  extensionId: StudioProEngineExtensionId,
  currentDigest: string,
  candidateDigest: string,
): boolean {
  return (
    currentDigest === candidateDigest ||
    STUDIO_PRO_ENGINE_EQUIVALENT_COPIES[extensionId][currentDigest]?.includes(candidateDigest) ===
      true
  )
}

/** Cada caminho do motor com todo sha256 publicado nele, nas duas variantes. */
export function studioProEnginePlatformFiles(
  inventory: StudioProEngineInventory = STUDIO_PRO_ENGINE_COPIES,
): StudioProPlatformFiles {
  return Object.fromEntries(
    STUDIO_PRO_ENGINE_EXTENSION_IDS.map((extensionId) => [
      studioProEngineCopyPath(extensionId),
      [
        ...new Set(
          STUDIO_PRO_ENGINE_VARIANTS.flatMap((variant) => inventory[extensionId][variant]),
        ),
      ],
    ]),
  )
}

/** Cópias 3D reconhecidas para o orçamento, sem habilitar a atualização de motores ou a partida online. */
export const STUDIO_PRO_3D_PLATFORM_FILES = {
  'src/converted/sz-ext/game-3d.js': copies3D['game-3d'],
  'src/converted/sz-ext/game-3d-advanced.js': copies3D['game-3d-advanced'],
  'src/converted/sz-ext/world-3d.js': copies3D['world-3d'],
  'src/converted/sz-ext/molda-cenarios.js': copies3D['molda-cenarios'],
} satisfies StudioProPlatformFiles

/**
 * MP-50: o carregador da partida do Pro (o bootstrap oficial e a variante do motor com a porta
 * nativa) que a projeção do jogo da partida põe no caminho da cópia do motor, nunca gravado no
 * projeto. É da plataforma: fica fora do orçamento do autor, como a cópia. Gerado por
 * `gen:pro-engine-copies` no Estúdio, que monta o carregador; acumula.
 */
export const STUDIO_PRO_MULTIPLAYER_LOADERS: StudioProPlatformFiles = multiplayerLoaders

function mergePlatformFiles(...tables: StudioProPlatformFiles[]): StudioProPlatformFiles {
  const merged: Record<string, string[]> = {}
  for (const table of tables)
    for (const [path, digests] of Object.entries(table))
      merged[path] = [...new Set([...(merged[path] ?? []), ...digests])]
  return merged
}

export const STUDIO_PRO_PLATFORM_FILES: StudioProPlatformFiles = mergePlatformFiles(
  studioProEnginePlatformFiles(),
  STUDIO_PRO_3D_PLATFORM_FILES,
  STUDIO_PRO_MULTIPLAYER_LOADERS,
)
