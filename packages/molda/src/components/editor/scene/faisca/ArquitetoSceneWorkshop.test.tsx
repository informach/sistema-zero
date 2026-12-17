/**
 * ⭐ O Molda do Arquiteto (17/12/2026): a tela da prancha 4 com o probe do palco (sem WebGL).
 * Portão (ligado e desligado), as seis tarefas, o referencial com o zero no centro e os eixos no
 * guia, o Prever (fantasma no guia, sequência e registro num desfazer, recusa na borda), as relações
 * (guardar, quebrar, consertar, cada uma um desfazer), as cores com nome e o modo aula.
 */
import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import {
  ARQUITETO_FORMATO,
  FAIXA_NA_AULA,
  INVENTOR_FORMATO,
} from '@sistemazero/core/creations/named-versions'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { CreatorPresentationProvider } from '@sistemazero/ui/creator-presentation'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import {
  ARQUITETO_SCENE_COPY,
  FAISCA_SCENE_COPY,
  INVENTOR_SCENE_COPY,
} from '../../../../core/faiscaSceneCopy'
import { structuredBytes } from '../../../../core/structuredBytes'
import { transformSceneNodes } from '../../../../scene/commands'
import { createSceneProject } from '../../../../scene/createProject'
import type { MoldaSceneDocument } from '../../../../scene/document'
import { identityMatrix } from '../../../../scene/matrix'
import { addScenePrimitiveStacked } from '../../../../scene/placement'
import { createDocumentEditorStore, type EditorStore } from '../../../../state/editorStore'
import { createScenePersistence } from '../../../../state/scenePersistence'
import { nativeDatabase } from '../../../../testing/nativeDatabase'
import { sceneViewportProbe } from '../../../../testing/sceneViewportProbe'
import { MoldaToolAccessProvider } from '../../../toolAccess'
import { SceneWorkshopHost } from '../SceneWorkshopHost'
import { arquitetoBounds } from './arquitetoScene'
import { FaiscaSceneWorkshop } from './FaiscaSceneWorkshop'
import { MoldaFaixaNaAulaProvider } from './faixaNaAula'

const c = ARQUITETO_SCENE_COPY
const inv = INVENTOR_SCENE_COPY
const antes = {
  arquiteto: ARQUITETO_FORMATO.grava,
  inventor: INVENTOR_FORMATO.grava,
  aula: FAIXA_NA_AULA.liga,
}
beforeEach(() => {
  ARQUITETO_FORMATO.grava = true
  INVENTOR_FORMATO.grava = true
})
afterEach(() => {
  ARQUITETO_FORMATO.grava = antes.arquiteto
  INVENTOR_FORMATO.grava = antes.inventor
  FAIXA_NA_AULA.liga = antes.aula
})

/** Torre esquerda, porta e torre direita lado a lado (x de −3 a 3), um bloco cada. */
function portao(): MoldaSceneDocument {
  let doc = createSceneProject({ kind: 'empty', name: 'Portão da torre' })
  for (const name of ['torre esquerda', 'porta', 'torre direita'])
    doc = addScenePrimitiveStacked(doc, 'box', name, [])
  for (const [name, x] of [
    ['torre esquerda', -3],
    ['porta', -1],
    ['torre direita', 1],
  ] as const) {
    const id = doc.nodes.find((node) => node.name === name)!.id
    const b = arquitetoBounds(doc, [id])!
    const delta = identityMatrix()
    delta[12] = x - b.min[0]
    delta[13] = -b.min[1]
    delta[14] = -1 - b.min[2]
    doc = transformSceneNodes(doc, [id], delta)
  }
  return doc
}

function mount({ allow, aula }: { allow?: readonly string[]; aula?: () => Promise<boolean> } = {}) {
  const editor = createDocumentEditorStore({
    asset: portao(),
    sizeOf: structuredBytes,
    persistence: { save: async () => {} },
    autosaveMs: 60_000,
  })
  const probe = sceneViewportProbe()
  const oficina = (
    <FaiscaSceneWorkshop band="arquiteto" editor={editor} viewportFactory={probe.factory} />
  )
  const view = render(
    <CreatorPresentationProvider value={creatorPedagogicalPresentation('molda', 'arquiteto')}>
      {aula ? (
        <MoldaToolAccessProvider access={allow ? { allow } : undefined}>
          <MoldaFaixaNaAulaProvider aoTerminar={aula}>{oficina}</MoldaFaixaNaAulaProvider>
        </MoldaToolAccessProvider>
      ) : (
        oficina
      )}
    </CreatorPresentationProvider>,
  )
  return {
    editor,
    probe,
    close: () => {
      view.unmount()
      editor.getState().dispose()
    },
  }
}

const doc = (editor: EditorStore<MoldaSceneDocument>) => editor.getState().content
const idOf = (editor: EditorStore<MoldaSceneDocument>, name: string) =>
  doc(editor).nodes.find((node) => node.name === name)!.id
const caixa = (editor: EditorStore<MoldaSceneDocument>, name: string) =>
  arquitetoBounds(doc(editor), [idOf(editor, name)])!
const button = (name: string | RegExp) => screen.getByRole('button', { name })
const dica = () => document.querySelector('.mld-inv-rodape__dica')?.textContent ?? ''
const tarefas = () => within(screen.getByRole('group', { name: c.tarefas.group }))
const tarefa = (name: string) => fireEvent.click(tarefas().getByRole('button', { name }))
const escolher = (f: ReturnType<typeof mount>, name: string) =>
  act(() => f.probe.ports[0]!.callbacks.select(idOf(f.editor, name), false))
const numeros = () =>
  [...document.querySelectorAll('.mld-arq-numero dd')].map((dd) => dd.textContent)
const guia = (f: ReturnType<typeof mount>) => f.probe.ports[0]!.referenceGuide
const undoCount = (editor: EditorStore<MoldaSceneDocument>) => {
  let count = 0
  while (editor.getState().canUndo) {
    act(() => editor.getState().undo())
    count++
  }
  for (let i = 0; i < count; i++) act(() => editor.getState().redo())
  return count
}

describe('Molda do Arquiteto: quem escolhe a oficina', () => {
  for (const [nome, arquiteto, inventor, exitable, liga, esperado] of [
    ['passo B', true, true, true, false, true],
    ['passo A do Arquiteto', false, true, true, false, false],
    ['sem o gravador do Inventor', true, false, true, false, false],
    ['bloco de aula com o interruptor desligado', true, true, false, false, false],
    ['bloco de aula com o interruptor ligado', true, true, false, true, true],
  ] as const) {
    test(`${nome}: ${esperado ? 'a tela do Arquiteto' : 'outra oficina'}`, async () => {
      ARQUITETO_FORMATO.grava = arquiteto
      INVENTOR_FORMATO.grava = inventor
      FAIXA_NA_AULA.liga = liga
      const db = await nativeDatabase({ name: `arquiteto-host-${nome}` })
      const probe = sceneViewportProbe()
      const source = createSceneProject({ kind: 'empty', name: 'Cena' })
      await createScenePersistence(db.store).save(source, null)
      const host = (
        <SceneWorkshopHost
          store={db.store}
          initialId={source.id}
          viewportFactory={probe.factory}
          exitable={exitable}
        />
      )
      const view = render(
        <CreatorPresentationProvider value={creatorPedagogicalPresentation('molda', 'arquiteto')}>
          {exitable ? host : <MoldaFaixaNaAulaProvider>{host}</MoldaFaixaNaAulaProvider>}
        </CreatorPresentationProvider>,
      )
      try {
        await screen.findByRole('heading', { level: 1, name: source.name })
        expect(document.querySelector('[data-mld-arquiteto]') !== null).toBe(esperado)
        expect(screen.queryByRole('group', { name: c.tarefas.group }) !== null).toBe(esperado)
      } finally {
        view.unmount()
      }
    })
  }
})

describe('Molda do Arquiteto: a tela da prancha 4', () => {
  test('as seis tarefas trocam a coluna; Montar mostra as letras comuns', async () => {
    const f = mount()
    try {
      await waitFor(() => expect(f.probe.ports.length).toBe(1))
      expect(document.querySelector('.mld-fx--inventor.mld-fx--arquiteto') !== null).toBe(true)
      expect(
        tarefas()
          .getAllByRole('button')
          .map((b) => b.textContent),
      ).toEqual(['Montar', 'Prever', 'Relações', 'Pintar', 'Animar', 'Conferir'])
      for (const id of ['prever', 'relacoes', 'pintar', 'animar', 'conferir', 'montar'] as const) {
        tarefa(c.tarefas[id])
        expect(screen.getByRole('complementary', { name: c.coluna[id] }) !== null).toBe(true)
        expect(dica()).toBe(c.dica[id])
      }
      // Os jeitos do Montar com o nome e a letra comuns (G mover, R girar, S tamanho).
      const jeitos = within(screen.getByRole('group', { name: inv.side.jeitos }))
      expect(jeitos.getByRole('button', { name: /Mover/ }).textContent).toContain('G')
    } finally {
      f.close()
    }
  })

  test('referencial: zero no centro com negativos, eixos no guia e mover meio bloco num desfazer', async () => {
    const f = mount()
    try {
      await waitFor(() => expect(f.probe.ports.length).toBe(1))
      escolher(f, 'torre esquerda')
      expect(screen.getByText(c.referencial.chip.mundo)).toBeTruthy()
      // A torre esquerda vai de x = −3 a −1: o meio dela está em −1 bloco; base no chão.
      expect(numeros()).toEqual(['−1', '0', '0', '0°'])
      const eixos = guia(f)?.eixos
      expect(eixos?.dirs?.[0]).toEqual([1, 0, 0])
      expect(eixos?.origin).toEqual([-2, 2, 0])
      fireEvent.click(button(c.referencial.nome.peca))
      expect(screen.getByText(c.referencial.chip.peca)).toBeTruthy()
      expect(numeros()).toEqual(['0', '0', '0', '0°'])
      fireEvent.click(button(c.referencial.nome.vista))
      expect(numeros()).toEqual(['·', '·', '·', '·'])
      fireEvent.click(button(c.referencial.nome.mundo))
      const x0 = caixa(f.editor, 'torre esquerda').min[0]
      fireEvent.click(button(c.mover.eixo('X', 'mundo', -1)))
      expect(caixa(f.editor, 'torre esquerda').min[0]).toBeCloseTo(x0 - 1, 9)
      expect(numeros()[0]).toBe('−1,5')
      expect(dica()).toBe(c.mover.feito('torre esquerda', c.mover.eixo('X', 'mundo', -1)))
      expect(undoCount(f.editor)).toBe(1)
    } finally {
      f.close()
    }
  })

  test('Prever: fantasma no guia, sequência e registro num desfazer, e o desfazer de prever', async () => {
    const f = mount()
    try {
      await waitFor(() => expect(f.probe.ports.length).toBe(1))
      escolher(f, 'porta')
      tarefa(c.tarefas.prever)
      // Sem previsão, aplicar só pede a previsão.
      fireEvent.click(button(c.prever.marqueAntes))
      expect(dica()).toBe(c.prever.say.primeiro)
      expect(guia(f)?.fantasma ?? null).toBeNull()
      fireEvent.click(button(c.prever.opcao('B')))
      // B: ¼ de volta e 2 blocos para trás (o X da peça depois do giro): o contorno roxo vai lá.
      expect(guia(f)?.fantasma).toEqual({ min: [-1, 0, -5], max: [1, 2, -3] })
      fireEvent.click(button(c.prever.aplicar))
      const b = caixa(f.editor, 'porta')
      expect([b.min[2], b.max[2]]).toEqual([-5, -3])
      expect(screen.getByText(c.prever.bateu('B', 'B'))).toBeTruthy()
      const previsoes = doc(f.editor).arquiteto?.previsoes ?? []
      expect(previsoes.map((p) => [p.texto, p.acertou])).toEqual([
        [c.prever.registroTexto('B', 'B', 'girar', 'peca'), true],
      ])
      // O fantasma fica para comparar.
      expect(guia(f)?.fantasma).toEqual({ min: [-1, 0, -5], max: [1, 2, -3] })
      // "Desfazer para prever de novo": a peça volta num passo novo; o registro fica.
      fireEvent.click(button(c.prever.desfazer))
      const volta = caixa(f.editor, 'porta')
      // De volta ao lugar (o giro de ida e volta deixa só ruído de ponto flutuante).
      expect(
        [volta.min[0], volta.max[0], volta.min[2], volta.max[2]].map(
          (v) => Math.round(v * 1e6) / 1e6,
        ),
      ).toEqual([-1, 1, -1, 1])
      expect(doc(f.editor).arquiteto?.previsoes?.length).toBe(1)
      expect(dica()).toBe(c.prever.say.desfeito)
      // Aplicar (peça + registro) e voltar: dois desfazer, um por ação.
      expect(undoCount(f.editor)).toBe(2)
      act(() => f.editor.getState().undo())
      act(() => f.editor.getState().undo())
      expect(doc(f.editor).arquiteto).toBeUndefined()
    } finally {
      f.close()
    }
  })

  test('Prever: o Ctrl+Z da sequência tira a comparação (o desfazer de prever nunca anda duas vezes)', async () => {
    const f = mount()
    try {
      await waitFor(() => expect(f.probe.ports.length).toBe(1))
      escolher(f, 'porta')
      tarefa(c.tarefas.prever)
      fireEvent.click(button(c.prever.opcao('A')))
      fireEvent.click(button(c.prever.aplicar))
      expect(screen.getByText(c.prever.outra('A', 'B'))).toBeTruthy()
      expect(doc(f.editor).arquiteto?.previsoes?.[0]?.acertou).toBe(false)
      act(() => f.editor.getState().undo())
      await waitFor(() =>
        expect(screen.queryByRole('button', { name: c.prever.desfazer }) === null).toBe(true),
      )
      const b = caixa(f.editor, 'porta')
      expect([b.min[2], b.max[2]]).toEqual([-1, 1])
      expect(doc(f.editor).arquiteto).toBeUndefined()
    } finally {
      f.close()
    }
  })

  test('Prever: em X do mundo dá A; fora da mesa recusa sem passo de desfazer', async () => {
    const f = mount()
    try {
      await waitFor(() => expect(f.probe.ports.length).toBe(1))
      escolher(f, 'torre direita')
      tarefa(c.tarefas.prever)
      fireEvent.click(button(c.prever.refBotao.peca))
      expect(dica()).toBe(c.prever.say.ref('mundo'))
      fireEvent.click(button(c.prever.opcao('A')))
      // A torre direita andaria 2 blocos para a direita: sai da mesa (meia-largura 5).
      fireEvent.click(button(c.prever.aplicar))
      expect(dica()).toBe(c.prever.say.recusa)
      expect(f.editor.getState().canUndo).toBe(false)
      expect(doc(f.editor).arquiteto).toBeUndefined()
    } finally {
      f.close()
    }
  })

  test('relações: guardar, quebrar (sobe e avisa), consertar; cada ação um desfazer', async () => {
    const f = mount()
    try {
      await waitFor(() => expect(f.probe.ports.length).toBe(1))
      escolher(f, 'torre esquerda')
      tarefa(c.tarefas.relacoes)
      expect(screen.getByText(c.relacoes.vazio)).toBeTruthy()
      fireEvent.click(button(c.relacoes.nova))
      const form = within(screen.getByRole('form', { name: c.relacoes.novaRotulo }))
      fireEvent.change(form.getByLabelText(c.relacoes.tipo), { target: { value: 'mesmaAltura' } })
      fireEvent.change(form.getByLabelText(c.relacoes.segunda), {
        target: { value: idOf(f.editor, 'torre direita') },
      })
      fireEvent.click(form.getByRole('button', { name: c.relacoes.guardar }))
      expect(doc(f.editor).arquiteto?.relacoes?.map((r) => r.tipo)).toEqual(['mesmaAltura'])
      const nome = c.relacoes.nome.mesmaAltura('torre esquerda', 'torre direita')
      expect(screen.getByText(nome)).toBeTruthy()
      expect(undoCount(f.editor)).toBe(1)
      // A torre direita sobe 1 bloco (fora da oficina): a relação quebra e avisa.
      const subir = identityMatrix()
      subir[13] = 2
      act(() =>
        f.editor
          .getState()
          .commit(transformSceneNodes(doc(f.editor), [idOf(f.editor, 'torre direita')], subir)),
      )
      await waitFor(() => expect(dica()).toBe(c.relacoes.say.quebrou(nome)))
      expect(tarefas().getByRole('button', { name: /Relações/ }).textContent).toContain('1')
      expect(document.querySelector('.mld-arq-relacao:not([data-ok])') !== null).toBe(true)
      fireEvent.click(button(c.relacoes.conserto.mesmaAltura('torre direita')))
      expect(caixa(f.editor, 'torre direita').min[1]).toBeCloseTo(0, 9)
      expect(document.querySelector('.mld-arq-relacao[data-ok]') !== null).toBe(true)
      expect(dica()).toBe(c.relacoes.say.consertada)
      expect(undoCount(f.editor)).toBe(3)
      fireEvent.click(button(c.relacoes.tirar(nome)))
      expect(doc(f.editor).arquiteto).toBeUndefined()
    } finally {
      f.close()
    }
  })

  test('Pintar: a cor da peça entra nas cores do projeto com nome, num desfazer', async () => {
    const f = mount()
    try {
      await waitFor(() => expect(f.probe.ports.length).toBe(1))
      escolher(f, 'porta')
      tarefa(c.tarefas.pintar)
      expect(screen.getByText(c.pintar.semCores)).toBeTruthy()
      fireEvent.click(button(c.pintar.nova))
      expect(dica()).toBe(c.pintar.say.semNome)
      fireEvent.change(screen.getByLabelText(c.pintar.novaNome), { target: { value: 'Madeira' } })
      fireEvent.click(button(c.pintar.nova))
      const cores = doc(f.editor).arquiteto?.cores ?? []
      expect(cores.map((cor) => cor.nome)).toEqual(['Madeira'])
      expect(cores[0]?.cor).toMatch(/^#[0-9a-f]{6}$/)
      expect(button(/Madeira/)).toBeTruthy()
      expect(undoCount(f.editor)).toBe(1)
    } finally {
      f.close()
    }
  })

  test('o que esta vista não mostra muda com a vista', async () => {
    const f = mount()
    try {
      await waitFor(() => expect(f.probe.ports.length).toBe(1))
      const cartao = () => screen.getByRole('region', { name: c.vistas.rotulo })
      expect(within(cartao()).getByText(c.vistas.perspectiva[0])).toBeTruthy()
      fireEvent.click(button(new RegExp(inv.vistas.cima)))
      expect(within(cartao()).getByText(c.vistas.cima[0])).toBeTruthy()
    } finally {
      f.close()
    }
  })
})

describe('Molda do Arquiteto no bloco de aula', () => {
  test('"Pronto!" envia o bloco e mostra a festa', async () => {
    let envios = 0
    const f = mount({
      aula: async () => {
        envios++
        return true
      },
    })
    try {
      expect(screen.queryByRole('button', { name: FAISCA_SCENE_COPY.bar.back })).toBeNull()
      fireEvent.click(button(FAISCA_SCENE_COPY.bar.done))
      await screen.findByRole('dialog', { name: FAISCA_SCENE_COPY.party.title })
      expect(envios).toBe(1)
    } finally {
      f.close()
    }
  })

  test('sem peças: some o trilho, o Prever, os jeitos, o mover do referencial e o conserto', async () => {
    const f = mount({ aula: async () => true, allow: ['model.finish'] })
    try {
      await waitFor(() => expect(f.probe.ports.length).toBe(1))
      expect(screen.queryByRole('navigation', { name: FAISCA_SCENE_COPY.rail })).toBeNull()
      expect(
        tarefas()
          .getAllByRole('button')
          .map((b) => b.textContent),
      ).toEqual(['Montar', 'Relações', 'Pintar', 'Conferir'])
      escolher(f, 'torre esquerda')
      expect(screen.queryByRole('group', { name: inv.side.jeitos })).toBeNull()
      expect(screen.queryByRole('button', { name: c.mover.eixo('X', 'mundo', 1) })).toBeNull()
      // Os números continuam: o referencial é para ler.
      expect(numeros()).toEqual(['−1', '0', '0', '0°'])
    } finally {
      f.close()
    }
  })

  test('Animar liberado sem `model.pivot`: o ponto de giro some', async () => {
    const f = mount({
      aula: async () => true,
      allow: ['model.pieces', 'model.finish', 'animate.create'],
    })
    try {
      await waitFor(() => expect(f.probe.ports.length).toBe(1))
      escolher(f, 'porta')
      tarefa(c.tarefas.animar)
      expect(screen.queryByRole('group', { name: c.animar.pivo })).toBeNull()
      expect(tarefas().getByRole('button', { name: c.tarefas.prever })).toBeTruthy()
    } finally {
      f.close()
    }
  })
})
