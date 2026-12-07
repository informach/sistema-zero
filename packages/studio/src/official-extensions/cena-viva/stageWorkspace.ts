import type * as Blockly from 'blockly/core'
import {
  extensionWorkspaceData,
  setExtensionWorkspaceData,
} from '../../blockly/extensionWorkspaceData'
import { CENA_STAGE_DATA_KEY } from './areas'
import { applyCenaStageRequest, readCenaStageMessage } from './stageRequests'

/**
 * Aplica ao workspace aberto um pedido do palco (já conferido pela prévia): os dados do palco
 * mudam pelo serializador da extensão, e o evento faz o Estúdio regerar o código e salvar.
 * Confere de novo (o pedido atravessou uma store) e não mexe num workspace só de leitura.
 */
export function applyCenaStageRequestToWorkspace(
  workspace: Blockly.Workspace,
  request: unknown,
): void {
  if (workspace.options.readOnly || !request || typeof request !== 'object') return
  const message = readCenaStageMessage({ ...request, type: 'sz:cena-viva' })
  if (!message || message.request.acao === 'trazer') return
  const before = extensionWorkspaceData(workspace, CENA_STAGE_DATA_KEY)
  const after = applyCenaStageRequest(before, message.request)
  if (JSON.stringify(after) === JSON.stringify(before)) return
  setExtensionWorkspaceData(workspace, CENA_STAGE_DATA_KEY, after)
}
