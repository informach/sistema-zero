import * as Blockly from 'blockly/core'
import {
  extensionWorkspaceData,
  setExtensionWorkspaceData,
} from '../../blockly/extensionWorkspaceData'
import { CENA_STAGE_DATA_KEY } from './areas'
import { isCenaActorField } from './arrumacao'
import { isCenaHatType } from './faisca'
import { defaultCenaStageData } from './stage'
import {
  applyCenaStageRequest,
  placeCenaActor,
  readCenaArrumacaoRequest,
  readCenaStageMessage,
  removeCenaActor,
} from './stageRequests'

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
  const acao = message?.request.acao
  if (!message || acao === 'rodar' || acao === 'parar') return
  // Sem palco no projeto (nenhum "Quando" ainda), não há quem arrumar: o pedido não cria dados.
  const before = extensionWorkspaceData(workspace, CENA_STAGE_DATA_KEY)
  if (before === undefined) return
  const after = applyCenaStageRequest(before, message.request)
  if (JSON.stringify(after) === JSON.stringify(before)) return
  setExtensionWorkspaceData(workspace, CENA_STAGE_DATA_KEY, after)
}

/**
 * A arrumação pedida pelo painel do Estúdio (L2 da proposta do canvas da Faísca, 15/12/2026):
 * - `colocar`: o personagem entra na primeira casa livre e vira o escolhido;
 * - `tirar`: sai de cena junto com os programas dele (os "Quando…" que começam com ele), tudo num
 *   grupo de eventos só: um Desfazer volta os blocos e o palco.
 * Cada pedido é um gesto com Desfazer. Workspace só de leitura: nada.
 */
export function applyCenaArrumacaoToWorkspace(workspace: Blockly.Workspace, value: unknown): void {
  const request = readCenaArrumacaoRequest(value)
  if (!request || workspace.options.readOnly) return
  const before = extensionWorkspaceData(workspace, CENA_STAGE_DATA_KEY) ?? defaultCenaStageData()
  // A fila pode chegar depois de outra edição. Confira as referências no workspace atual
  // antes de apagar qualquer programa ou personagem.
  if (
    request.acao === 'tirar' &&
    cenaActorStacks(workspace, request.quem).some(
      (top) => isCenaHatType(top.type) && top.getFieldValue('QUEM') !== request.quem,
    )
  )
    return
  const group = Blockly.Events.getGroup()
  if (!group) Blockly.Events.setGroup(true)
  try {
    if (request.acao === 'tirar') {
      for (const top of workspace.getTopBlocks(false))
        if (isCenaHatType(top.type) && top.getFieldValue('QUEM') === request.quem)
          top.dispose(false)
    }
    const after =
      request.acao === 'colocar'
        ? placeCenaActor(before, request.quem)
        : removeCenaActor(before, request.quem)
    if (JSON.stringify(after) !== JSON.stringify(before))
      setExtensionWorkspaceData(workspace, CENA_STAGE_DATA_KEY, after, { undoable: true })
  } finally {
    if (!group) Blockly.Events.setGroup(false)
  }
}

/** Os programas (pilhas de cima) que citam o personagem em algum campo: o chapéu ou um EM/ATÉ. */
export function cenaActorStacks(workspace: Blockly.Workspace, quem: string): Blockly.Block[] {
  return workspace
    .getTopBlocks(true)
    .filter((top) =>
      top
        .getDescendants(false)
        .some((block) =>
          block.inputList.some((input) =>
            input.fieldRow.some(
              (field) => field.name && isCenaActorField(field.name) && field.getValue() === quem,
            ),
          ),
        ),
    )
}

export const CENA_VER_BLOCOS_MS = 2000

/**
 * "Ver os blocos" (F7): rola até os programas do personagem e os destaca por um instante
 * (`sz-cv-ver`, CSS em `cenaDrawerCss`). Devolve quantos achou. Sem efeito num workspace sem SVG.
 */
export function showCenaActorBlocks(workspace: Blockly.Workspace, quem: string): number {
  const stacks = cenaActorStacks(workspace, quem).filter(
    (block): block is Blockly.BlockSvg => block instanceof Blockly.BlockSvg,
  )
  if (stacks.length === 0 || !(workspace instanceof Blockly.WorkspaceSvg)) return stacks.length
  const boxes = stacks.map((block) => block.getBoundingRectangle())
  const union = new Blockly.utils.Rect(
    Math.min(...boxes.map((box) => box.top)),
    Math.max(...boxes.map((box) => box.bottom)),
    Math.min(...boxes.map((box) => box.left)),
    Math.max(...boxes.map((box) => box.right)),
  )
  workspace.scrollBoundsIntoView?.(union, 16)
  for (const block of stacks) block.addClass('sz-cv-ver')
  setTimeout(() => {
    for (const block of stacks) if (!block.isDisposed()) block.removeClass('sz-cv-ver')
  }, CENA_VER_BLOCOS_MS)
  return stacks.length
}
