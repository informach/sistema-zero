import type { PintaMemoryAsset } from './assetMemory'
import { assetRole, assetStyle, type PintaAssetRole, type PintaAssetStyle } from './project'

type Filtravel = Pick<PintaMemoryAsset, 'kind'>

/** Pixel art ou vetor. O mapa não tem estilo próprio: aparece nos dois. */
export function matchesStyleFilter(asset: Filtravel, style: PintaAssetStyle): boolean {
  const own = assetStyle(asset.kind)
  return own === null || own === style
}

/** Personagem, cenário, peças ou mapa. */
export function matchesRoleFilter(asset: Filtravel, role: PintaAssetRole): boolean {
  return assetRole(asset.kind) === role
}
