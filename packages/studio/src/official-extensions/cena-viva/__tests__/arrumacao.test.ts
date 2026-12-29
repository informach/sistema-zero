import { beforeAll, describe, expect, test } from 'bun:test'
import * as Blockly from 'blockly/core'
import { registerExtensionBlocks } from '../../../blockly/blocks'
import {
  extensionWorkspaceData,
  setExtensionWorkspaceData,
} from '../../../blockly/extensionWorkspaceData'
import { ensureBlocklyInitialized } from '../../../blockly/setup'
import { CENA_STAGE_DATA_KEY } from '../areas'
import { cenaActorUsage, cenaStageOf } from '../arrumacao'
import { cenaVivaBlocks } from '../blocks'
import { CENA_MAX_CAST, firstFreeCenaCell } from '../stage'
import {
  applyCenaStageRequest,
  hideCenaScene,
  placeCenaActor,
  readCenaArrumacaoRequest,
  removeCenaActor,
  showCenaScene,
} from '../stageRequests'
import {
  applyCenaArrumacaoToWorkspace,
  applyCenaStageRequestToWorkspace,
  CENA_VENDO_CLASS,
  cenaActorHats,
  cenaActorStacks,
  showCenaActorBlocks,
} from '../stageWorkspace'

beforeAll(() => {
  ensureBlocklyInitialized()
  registerExtensionBlocks(cenaVivaBlocks)
})

/** Os eventos do Blockly headless chegam na tarefa seguinte. */
const tick = () => new Promise((resolve) => setTimeout(resolve, 0))

const STAGE = {
  palco: '2d',
  inicio: 'pronta:praia',
  casas: [
    { quem: 'pronta:gato', coluna: 2, linha: 3 },
    { quem: 'pronta:peixe', coluna: 3, linha: 3, auto: true },
  ],
  escolhido: 'pronta:gato',
}

describe('pôr e tirar personagem (painel do Estúdio)', () => {
  test('o pedido só aceita colocar/tirar com um nome válido', () => {
    expect(readCenaArrumacaoRequest({ acao: 'colocar', quem: 'pronta:sapo' })).toEqual({
      acao: 'colocar',
      quem: 'pronta:sapo',
    })
    expect(readCenaArrumacaoRequest({ acao: 'tirar', quem: 'pronta:gato' })?.acao).toBe('tirar')
    expect(readCenaArrumacaoRequest({ acao: 'casa', quem: 'pronta:gato' })).toBeNull()
    expect(readCenaArrumacaoRequest({ acao: 'colocar', quem: '<b>' })).toBeNull()
    expect(readCenaArrumacaoRequest(null)).toBeNull()
  })

  test('colocar: casa livre, vira o escolhido; quem entrou sozinho vira escolha da criança', () => {
    const placed = placeCenaActor(STAGE, 'pronta:sapo')
    expect(placed.escolhido).toBe('pronta:sapo')
    const sapo = placed.casas.find((m) => m.quem === 'pronta:sapo')
    expect(sapo).toBeDefined()
    expect(sapo?.auto).toBeUndefined()
    const taken = STAGE.casas.map((m) => `${m.coluna},${m.linha}`)
    expect(taken).not.toContain(`${sapo?.coluna},${sapo?.linha}`)
    const peixe = placeCenaActor(STAGE, 'pronta:peixe')
    expect(peixe.casas.find((m) => m.quem === 'pronta:peixe')).toEqual({
      quem: 'pronta:peixe',
      coluna: 3,
      linha: 3,
    })
    expect(peixe.escolhido).toBe('pronta:peixe')
  })

  test('colocar com o palco cheio não muda nada', () => {
    const casas: { quem: string; coluna: number; linha: number }[] = []
    for (let i = 0; i < CENA_MAX_CAST; i++) {
      const cell = firstFreeCenaCell(casas)
      if (!cell) break
      casas.push({ quem: `boneco-${i}`, coluna: cell[0], linha: cell[1] })
    }
    const full = { ...STAGE, casas }
    expect(placeCenaActor(full, 'pronta:sapo').casas).toHaveLength(casas.length)
  })

  test('tirar: sai de cena, e o escolhido passa ao primeiro que ficou', () => {
    const removed = removeCenaActor(STAGE, 'pronta:gato')
    expect(removed.casas.map((m) => m.quem)).toEqual(['pronta:peixe'])
    expect(removed.escolhido).toBe('pronta:peixe')
    const alone = removeCenaActor(removed, 'pronta:peixe')
    expect(alone.casas).toEqual([])
    expect(alone.escolhido).toBeUndefined()
  })

  test('no workspace: tirar apaga os programas dele e o palco; um Desfazer volta tudo', async () => {
    const workspace = new Blockly.Workspace()
    try {
      Blockly.serialization.workspaces.load(
        {
          blocks: {
            languageVersion: 0,
            blocks: [
              { type: 'sz_frame_cv_comecar', fields: { QUEM: 'pronta:gato' } },
              { type: 'sz_frame_cv_tocar', fields: { QUEM: 'pronta:gato' }, y: 200 },
              { type: 'sz_frame_cv_comecar', fields: { QUEM: 'pronta:peixe' }, y: 400 },
            ],
          },
        },
        workspace,
      )
      Blockly.Events.disable()
      setExtensionWorkspaceData(workspace, CENA_STAGE_DATA_KEY, STAGE)
      Blockly.Events.enable()
      await tick()
      workspace.clearUndo()

      const saved = Blockly.serialization.workspaces.save(workspace)
      expect(cenaStageOf(saved)?.escolhido).toBe('pronta:gato')
      expect(cenaActorUsage(saved, 'pronta:gato')).toEqual({ programas: 2, citado: false })
      expect(cenaActorStacks(workspace, 'pronta:gato')).toHaveLength(2)

      applyCenaArrumacaoToWorkspace(workspace, { acao: 'tirar', quem: 'pronta:gato' })
      await tick()
      expect(workspace.getTopBlocks(false).map((b) => b.getFieldValue('QUEM'))).toEqual([
        'pronta:peixe',
      ])
      expect(
        (extensionWorkspaceData(workspace, CENA_STAGE_DATA_KEY) as typeof STAGE).casas.map(
          (m) => m.quem,
        ),
      ).toEqual(['pronta:peixe'])

      workspace.undo(false)
      await tick()
      expect(workspace.getTopBlocks(false)).toHaveLength(3)
      expect(extensionWorkspaceData(workspace, CENA_STAGE_DATA_KEY)).toEqual(STAGE)

      workspace.undo(true)
      await tick()
      expect(workspace.getTopBlocks(false)).toHaveLength(1)
    } finally {
      workspace.dispose()
    }
  })

  test('citado noutro programa: o cartão só oferece "Ver os blocos"', () => {
    const workspace = new Blockly.Workspace()
    try {
      Blockly.serialization.workspaces.load(
        {
          blocks: {
            languageVersion: 0,
            blocks: [
              {
                type: 'sz_frame_cv_encostar',
                fields: { QUEM: 'pronta:peixe', EM: 'pronta:gato' },
              },
            ],
          },
        },
        workspace,
      )
      const saved = Blockly.serialization.workspaces.save(workspace)
      expect(cenaActorUsage(saved, 'pronta:gato')).toEqual({ programas: 0, citado: true })
      expect(cenaActorUsage(saved, 'pronta:peixe')).toEqual({ programas: 1, citado: false })
      expect(cenaActorStacks(workspace, 'pronta:gato')).toHaveLength(1)
      // O painel pode ter enfileirado a retirada antes de outro programa citar o gato.
      setExtensionWorkspaceData(workspace, CENA_STAGE_DATA_KEY, STAGE)
      applyCenaArrumacaoToWorkspace(workspace, { acao: 'tirar', quem: 'pronta:gato' })
      expect(extensionWorkspaceData(workspace, CENA_STAGE_DATA_KEY)).toEqual(STAGE)
    } finally {
      workspace.dispose()
    }
  })

  test('colocar no workspace sem palco cria o palco com o personagem; só leitura: nada', async () => {
    const workspace = new Blockly.Workspace()
    try {
      applyCenaArrumacaoToWorkspace(workspace, { acao: 'colocar', quem: 'pronta:sapo' })
      await tick()
      const data = extensionWorkspaceData(workspace, CENA_STAGE_DATA_KEY) as typeof STAGE
      expect(data.escolhido).toBe('pronta:sapo')
      expect(data.casas.map((m) => m.quem)).toEqual(['pronta:sapo'])
    } finally {
      workspace.dispose()
    }
    const readOnly = new Blockly.Workspace(new Blockly.Options({ readOnly: true }))
    try {
      applyCenaArrumacaoToWorkspace(readOnly, { acao: 'colocar', quem: 'pronta:sapo' })
      expect(extensionWorkspaceData(readOnly, CENA_STAGE_DATA_KEY)).toBeUndefined()
    } finally {
      readOnly.dispose()
    }
  })
})

describe('tirar e pôr cenário (painel do Estúdio, 17/12/2026)', () => {
  test('o pedido só aceita um cenário válido, e o novo começo diferente dele', () => {
    expect(readCenaArrumacaoRequest({ acao: 'tirarCenario', cena: 'pronta:noite' })).toEqual({
      acao: 'tirarCenario',
      cena: 'pronta:noite',
    })
    expect(
      readCenaArrumacaoRequest({
        acao: 'tirarCenario',
        cena: 'pronta:praia',
        inicio: 'pronta:noite',
      }),
    ).toEqual({ acao: 'tirarCenario', cena: 'pronta:praia', inicio: 'pronta:noite' })
    expect(
      readCenaArrumacaoRequest({
        acao: 'tirarCenario',
        cena: 'pronta:praia',
        inicio: 'pronta:praia',
      }),
    ).toBeNull()
    expect(readCenaArrumacaoRequest({ acao: 'tirarCenario', cena: '<b>' })).toBeNull()
    expect(readCenaArrumacaoRequest({ acao: 'porCenario', cena: 'pronta:noite' })).toEqual({
      acao: 'porCenario',
      cena: 'pronta:noite',
    })
  })

  test('tirar: o cenário vai para o fora; o do começo só sai com outro no lugar', () => {
    expect(hideCenaScene(STAGE, 'pronta:noite').fora).toEqual(['pronta:noite'])
    // Sem substituto, o do começo fica.
    expect(hideCenaScene(STAGE, 'pronta:praia').inicio).toBe('pronta:praia')
    expect(hideCenaScene(STAGE, 'pronta:praia').fora).toBeUndefined()
    const trocado = hideCenaScene(STAGE, 'pronta:praia', 'pronta:lagoa')
    expect(trocado.inicio).toBe('pronta:lagoa')
    expect(trocado.fora).toEqual(['pronta:praia'])
    // O novo começo não pode ser um tirado.
    const comNoite = hideCenaScene(STAGE, 'pronta:noite')
    expect(hideCenaScene(comNoite, 'pronta:praia', 'pronta:noite')).toEqual(comNoite)
  })

  test('pôr de volta e escolher como começo tiram do fora', () => {
    const fora = hideCenaScene(STAGE, 'pronta:noite')
    const volta = showCenaScene(fora, 'pronta:noite')
    expect(volta.inicio).toBe('pronta:noite')
    expect(volta.fora).toBeUndefined()
    const inicio = applyCenaStageRequest(fora, { acao: 'inicio', cena: 'pronta:noite' })
    expect(inicio.inicio).toBe('pronta:noite')
    expect(inicio.fora).toBeUndefined()
  })

  test('mudar a camada é um único gesto reversível e mantém o escolhido', async () => {
    const workspace = new Blockly.Workspace()
    try {
      const stage = { ...STAGE, casas: STAGE.casas.map((m) => ({ ...m, coluna: 2 })) }
      setExtensionWorkspaceData(workspace, CENA_STAGE_DATA_KEY, stage)
      await tick()
      workspace.clearUndo()
      applyCenaArrumacaoToWorkspace(workspace, {
        acao: 'camada',
        quem: 'pronta:gato',
        destino: 'frente',
      })
      await tick()
      expect(extensionWorkspaceData(workspace, CENA_STAGE_DATA_KEY)).toEqual({
        ...stage,
        casas: stage.casas.slice().reverse(),
      })
      workspace.undo(false)
      await tick()
      expect(extensionWorkspaceData(workspace, CENA_STAGE_DATA_KEY)).toEqual(stage)
    } finally {
      workspace.dispose()
    }
  })

  test('no workspace: tirar o cenário do começo é um gesto; um Desfazer volta', async () => {
    const workspace = new Blockly.Workspace()
    try {
      Blockly.Events.disable()
      setExtensionWorkspaceData(workspace, CENA_STAGE_DATA_KEY, STAGE)
      Blockly.Events.enable()
      await tick()
      workspace.clearUndo()
      applyCenaArrumacaoToWorkspace(workspace, {
        acao: 'tirarCenario',
        cena: 'pronta:praia',
        inicio: 'pronta:floresta',
      })
      await tick()
      const depois = extensionWorkspaceData(workspace, CENA_STAGE_DATA_KEY) as {
        inicio: string
        fora?: string[]
      }
      expect(depois.inicio).toBe('pronta:floresta')
      expect(depois.fora).toEqual(['pronta:praia'])
      workspace.undo(false)
      await tick()
      expect(extensionWorkspaceData(workspace, CENA_STAGE_DATA_KEY)).toEqual(STAGE)
      applyCenaArrumacaoToWorkspace(workspace, { acao: 'porCenario', cena: 'pronta:praia' })
      await tick()
      // Já estava à vista e era o começo: nada muda, nada entra no desfazer.
      expect(extensionWorkspaceData(workspace, CENA_STAGE_DATA_KEY)).toEqual(STAGE)
    } finally {
      workspace.dispose()
    }
  })
})

describe('trocar o escolhido mostra os "Quando" dele (L4, F7)', () => {
  test('troca rápida deixa aceso só o último escolhido e limpa ao escolher quem não tem programa', () => {
    const host = document.createElement('div')
    const hat = (quem: string) => {
      const mark = document.createElement('div').classList
      const block = Object.create(Blockly.BlockSvg.prototype, {
        type: { value: 'sz_frame_cv_comecar' },
        getFieldValue: { value: () => quem },
        getBoundingRectangle: { value: () => new Blockly.utils.Rect(0, 40, 0, 60) },
        addClass: { value: (name: string) => mark.add(name) },
        removeClass: { value: (name: string) => mark.remove(name) },
        isDisposed: { value: () => false },
      }) as Blockly.BlockSvg
      return { block, mark }
    }
    const gato = hat('pronta:gato')
    const peixe = hat('pronta:peixe')
    const workspace = Object.create(Blockly.WorkspaceSvg.prototype, {
      getTopBlocks: { value: () => [gato.block, peixe.block] },
      getInjectionDiv: { value: () => host },
      scrollBoundsIntoView: { value: () => {} },
    }) as Blockly.WorkspaceSvg
    const choose = (name: string) => showCenaActorBlocks(workspace, name, { onlyHats: true })
    expect(choose('pronta:gato')).toBe(1)
    expect(choose('pronta:peixe')).toBe(1)
    expect(gato.mark.contains('sz-cv-ver')).toBe(false)
    expect(peixe.mark.contains('sz-cv-ver')).toBe(true)
    expect(host.classList.contains(CENA_VENDO_CLASS)).toBe(true)
    expect(choose('pronta:gato')).toBe(1)
    expect(peixe.mark.contains('sz-cv-ver')).toBe(false)
    expect(choose('pronta:sapo')).toBe(0)
    expect(gato.mark.contains('sz-cv-ver')).toBe(false)
    expect(host.classList.contains(CENA_VENDO_CLASS)).toBe(false)
  })

  test('só os chapéus do personagem; o pedido diz se mudou o palco', async () => {
    const workspace = new Blockly.Workspace()
    try {
      Blockly.serialization.workspaces.load(
        {
          blocks: {
            languageVersion: 0,
            blocks: [
              { type: 'sz_frame_cv_comecar', fields: { QUEM: 'pronta:gato' } },
              { type: 'sz_frame_cv_tocar', fields: { QUEM: 'pronta:peixe' }, y: 200 },
              { type: 'sz_frame_cv_comecar', fields: { QUEM: 'pronta:peixe' }, y: 400 },
            ],
          },
        },
        workspace,
      )
      Blockly.Events.disable()
      setExtensionWorkspaceData(workspace, CENA_STAGE_DATA_KEY, STAGE)
      Blockly.Events.enable()
      await tick()
      expect(cenaActorHats(workspace, 'pronta:peixe')).toHaveLength(2)
      expect(cenaActorHats(workspace, 'pronta:gato')).toHaveLength(1)
      expect(cenaActorHats(workspace, 'pronta:sapo')).toHaveLength(0)
      const pedido = { acao: 'escolhido', quem: 'pronta:peixe' }
      expect(applyCenaStageRequestToWorkspace(workspace, pedido)).toBe(true)
      // O mesmo pedido de novo não muda nada (e o Estúdio não rola de novo).
      expect(applyCenaStageRequestToWorkspace(workspace, pedido)).toBe(false)
    } finally {
      workspace.dispose()
    }
  })
})
