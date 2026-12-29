import type { LegacyFamilyBridgeRecord } from '@sistemazero/core/family-identity'

/**
 * Perfil → família durável, status e guarda, lidos do Auth (D3, `legacy-family-bridge`). Queda ou
 * resposta fora do contrato lança: o chamador recusa sem gravar nada.
 */
export interface ScholarshipFamilyDirectory {
  resolve(profileIds: readonly string[]): Promise<readonly LegacyFamilyBridgeRecord[]>
}
