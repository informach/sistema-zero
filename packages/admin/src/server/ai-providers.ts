import 'server-only'
import type { AiSettings, AiSettingsView, AiSpendView } from '@sistemazero/ai-contracts'
import { type GatewayResponse, gatewayFetch } from './gateway'

// Página "Fornecedores de IA": o serviço de IA (@sistemazero/ai) pelo gateway, com o JWT de quem
// está no painel. Leitura da equipe; gravação só admin (o gateway confere o papel e audita).

export function getAiSettings(): Promise<GatewayResponse<AiSettingsView>> {
  return gatewayFetch('/ai/admin/settings')
}

export function saveAiSettings(
  settings: AiSettings,
  expectedVersion: number,
): Promise<GatewayResponse<AiSettingsView>> {
  return gatewayFetch('/ai/admin/settings', { method: 'PUT', body: { settings, expectedVersion } })
}

export function getAiSpend(): Promise<GatewayResponse<AiSpendView>> {
  return gatewayFetch('/ai/admin/spend')
}
