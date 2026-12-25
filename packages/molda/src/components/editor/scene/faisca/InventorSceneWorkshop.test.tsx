/**
 * ⭐ O Molda do Inventor (17/12/2026): a tela da prancha 3 com o probe do palco (sem WebGL).
 * Portão, tarefas, vistas e 4 vistas pela porta, eixos, relação, espelho de montagem, tamanho
 * com proporção, pintar, animar, contato só no corpo (`noContact`), conferências que mudam depois
 * e os painéis (Plano, Registro com o Falar, Arquivo com o apelido, Versões).
 */
import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test'
import {
  CONSTRUTOR_FORMATO,
  FAIXA_NA_AULA,
  INVENTOR_FORMATO,
} from '@sistemazero/core/creations/named-versions'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { CreatorPresentationProvider } from '@sistemazero/ui/creator-presentation'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { FAISCA_SCENE_COPY, INVENTOR_SCENE_COPY } from '../../../../core/faiscaSceneCopy'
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
import {
  type MoldaAppContextValue,
  MoldaAppProvider,
  type MoldaPlatformListen,
} from '../../../appContext'
import { MoldaToolAccessProvider } from '../../../toolAccess'
import { SceneWorkshopHost } from '../SceneWorkshopHost'
import { FaiscaSceneWorkshop } from './FaiscaSceneWorkshop'
import { MoldaFaixaNaAulaProvider } from './faixaNaAula'
import { inventorBounds, inventorMedidas } from './inventorScene'

const c = INVENTOR_SCENE_COPY
const inventor = INVENTOR_FORMATO.grava
const construtor = CONSTRUTOR_FORMATO.grava
beforeEach(() => {
  INVENTOR_FORMATO.grava = true
  CONSTRUTOR_FORMATO.grava = true
})
afterEach(() => {
  INVENTOR_FORMATO.grava = inventor
  CONSTRUTOR_FORMATO.grava = construtor
})

/** O drone do protótipo, enxuto: corpo no meio e dois braços espelhados. */
function drone(): MoldaSceneDocument {
  let doc = addScenePrimitiveStacked(
    createSceneProject({ kind: 'empty', name: 'Drone patrulha' }),
    'box',
    'corpo',
    [],
  )
  doc = addScenePrimitiveStacked(doc, 'box', 'braço esquerdo', [])
  doc = addScenePrimitiveStacked(doc, 'box', 'braço direito', [])
  for (const [name, x] of [
    ['corpo', -1],
    ['braço esquerdo', -4],
    ['braço direito', 2],
  ] as const) {
    const id = doc.nodes.find((node) => node.name === name)!.id
    const b = inventorBounds(doc, [id])!
    const delta = identityMatrix()
    delta[12] = x - b.min[0]
    delta[13] = -b.min[1]
    delta[14] = -1 - b.min[2]
    doc = transformSceneNodes(doc, [id], delta)
  }
  return doc
}

const glbFalso = async () =>
  ({
    ok: true,
    asset: {
      id: 'x',
      name: 'x',
      kind: 'model',
      dataUrl: 'data:model/gltf-binary;base64,AAAA',
      originalFileName: 'x.glb',
      bytes: 12 * 1024,
      thumbDataUrl: null,
    },
  }) as const

function mount(adapter: Record<string, unknown> = {}) {
  const editor = createDocumentEditorStore({
    asset: drone(),
    sizeOf: structuredBytes,
    persistence: { save: async () => {} },
    autosaveMs: 60_000,
  })
  const probe = sceneViewportProbe()
  const view = render(
    <MoldaAppProvider value={{ adapter } as unknown as MoldaAppContextValue}>
      <CreatorPresentationProvider value={creatorPedagogicalPresentation('molda', 'inventor')}>
        <FaiscaSceneWorkshop
          band="inventor"
          editor={editor}
          viewportFactory={probe.factory}
          exportGlb={glbFalso as never}
          listen={adapter.renderPlatformListen as MoldaPlatformListen | undefined}
        />
      </CreatorPresentationProvider>
    </MoldaAppProvider>,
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
const medidas = (editor: EditorStore<MoldaSceneDocument>, name: string) =>
  inventorMedidas(inventorBounds(doc(editor), [idOf(editor, name)])!)
const button = (name: string | RegExp) => screen.getByRole('button', { name })
const dica = () => document.querySelector('.kz-rodape-da-ferramenta p')?.textContent ?? ''
const tarefa = (name: string) =>
  fireEvent.click(
    within(screen.getByRole('group', { name: c.tarefas.group })).getByRole('button', { name }),
  )
const escolher = (f: ReturnType<typeof mount>, name: string) =>
  act(() => f.probe.ports[0]!.callbacks.select(idOf(f.editor, name), false))
const undoCount = (editor: EditorStore<MoldaSceneDocument>) => {
  let count = 0
  while (editor.getState().canUndo) {
    act(() => editor.getState().undo())
    count++
  }
  for (let i = 0; i < count; i++) act(() => editor.getState().redo())
  return count
}

describe('Molda do Inventor: quem escolhe a oficina', () => {
  for (const [band, exitable, on, screenName] of [
    ['inventor', true, true, 'inventor'],
    ['inventor', true, false, 'comum'],
    ['inventor', false, true, 'comum'],
    ['construtor', true, true, 'construtor'],
  ] as const) {
    test(`${band}${exitable ? '' : ' no bloco de aula'}${on ? '' : ' no passo A'}: oficina ${screenName}`, async () => {
      INVENTOR_FORMATO.grava = on
      const db = await nativeDatabase({ name: `inventor-host-${band}-${exitable}-${on}` })
      const probe = sceneViewportProbe()
      const source = createSceneProject({ kind: 'empty', name: 'Cena' })
      await createScenePersistence(db.store).save(source, null)
      const view = render(
        <CreatorPresentationProvider value={creatorPedagogicalPresentation('molda', band)}>
          <SceneWorkshopHost
            store={db.store}
            initialId={source.id}
            viewportFactory={probe.factory}
            exitable={exitable}
          />
        </CreatorPresentationProvider>,
      )
      try {
        await screen.findByRole('heading', { level: 1, name: source.name })
        expect(document.querySelector('[data-mld-faixa="inventor"]') !== null).toBe(
          screenName === 'inventor',
        )
        expect(document.querySelector('[data-mld-faixa="construtor"]') !== null).toBe(
          screenName === 'construtor',
        )
        expect(screen.queryByRole('button', { name: c.bar.log }) !== null).toBe(
          screenName === 'inventor',
        )
      } finally {
        view.unmount()
      }
    })
  }
})

describe('Molda do Inventor: a tela da prancha 3', () => {
  test('barra, trilho sem letras, tarefas trocam o painel, rodapé com atalhos de verdade', async () => {
    const f = mount()
    try {
      await waitFor(() => expect(f.probe.ports.length).toBe(1))
      expect(document.querySelector('.mld-fx--construtor.mld-fx--inventor') !== null).toBe(true)
      for (const name of [c.bar.plan, c.bar.versions, c.bar.log, c.bar.file, c.bar.supports])
        expect(button(name) !== null).toBe(true)
      expect(button('Pronto!') !== null).toBe(true)
      const rail = screen.getByRole('navigation', { name: c.rail })
      expect(
        within(rail)
          .getAllByRole('button')
          .map((b) => b.textContent),
      ).toEqual(['Bloco', 'Rampa', 'Tubo', 'Bola', 'Cone', 'Telhado', 'Anel'])
      expect(screen.getByRole('complementary', { name: c.side.painel.montar }) !== null).toBe(true)
      tarefa(c.tarefas.pintar)
      expect(screen.getByRole('complementary', { name: c.side.painel.pintar }) !== null).toBe(true)
      expect(dica()).toBe(c.say.tarefa.pintar)
      tarefa(c.tarefas.animar)
      expect(screen.getByRole('complementary', { name: c.side.painel.animar }) !== null).toBe(true)
      // Os atalhos do rodapé são os do registro de comandos (G, R, S) e 1 a 5.
      const atalhos = document.querySelector('.kz-rodape-da-ferramenta__teclas')?.textContent ?? ''
      expect(atalhos).toBe('G moverR girarS tamanho1 a 5 vistas')
      // Trilho: a peça nova entra com nome de fábrica e um desfazer.
      const antes = undoCount(f.editor)
      fireEvent.click(within(rail).getByRole('button', { name: 'Tubo' }))
      expect(doc(f.editor).nodes.some((node) => node.name === 'Tubo 1')).toBe(true)
      expect(undoCount(f.editor)).toBe(antes + 1)
    } finally {
      f.close()
    }
  })

  test('vistas pela porta: Frente, Lado, Cima e as 4 vistas; no Conferir, a câmera do jogo', async () => {
    const f = mount()
    try {
      await waitFor(() => expect(f.probe.ports.length).toBe(1))
      const port = f.probe.ports[0]!
      const vistas = () => within(screen.getByRole('group', { name: c.vistas.rotulo }))
      expect(port.turntable).toEqual([0])
      fireEvent.click(vistas().getByRole('button', { name: c.vistas.frente }))
      fireEvent.click(vistas().getByRole('button', { name: c.vistas.lado }))
      fireEvent.click(vistas().getByRole('button', { name: c.vistas.cima }))
      expect(port.views).toEqual(['front', 'right', 'top'])
      expect(screen.getByText(c.vistas.nota) !== null).toBe(true)
      fireEvent.click(vistas().getByRole('button', { name: c.vistas.quatro }))
      expect(port.quadView.at(-1)).toBe(true)
      expect(document.querySelectorAll('.mld-inv-quatro__nome')).toHaveLength(4)
      // A tecla 1 volta para a Perspectiva e desliga as 4 vistas.
      fireEvent.keyDown(document.querySelector('[data-mld-faixa="inventor"]')!, { key: '1' })
      expect(port.quadView.at(-1)).toBe(false)
      tarefa(c.tarefas.conferir)
      const cameras = within(screen.getByRole('group', { name: c.cameras.rotulo }))
      fireEvent.click(cameras.getByRole('button', { name: c.cameras.cima }))
      expect(port.views.at(-1)).toBe('top')
      expect(dica()).toBe(c.say.camera(c.cameras.cima))
      // O robô ao lado é ajudante de tela: vai pelo guia de referência, nunca pelo documento.
      expect(port.referenceGuide?.robo).toBeDefined()
      expect(port.referenceGuide?.contato).toBeDefined()
      fireEvent.click(button(c.stage.robo))
      expect(port.referenceGuide?.robo ?? null).toBeNull()
    } finally {
      f.close()
    }
  })

  test('onde está, eixos a partir do canto A1 (desligados ao abrir) e a relação com o par', async () => {
    const f = mount()
    try {
      await waitFor(() => expect(f.probe.ports.length).toBe(1))
      escolher(f, 'braço esquerdo')
      expect(document.querySelector('.mld-peca__onde')?.textContent).toBe(
        'nas casas A3 a B3, no chão',
      )
      expect(
        screen.queryByText(
          'Em relação ao braço direito: na mesma altura, à esquerda, a 3 casas de distância, no mesmo fundo.',
        ) !== null,
      ).toBe(true)
      expect(f.probe.ports[0]!.referenceGuide?.eixos ?? null).toBeNull()
      fireEvent.click(button(c.bar.supports))
      fireEvent.click(screen.getByRole('switch', { name: /^Eixos e números/ }))
      expect(document.querySelector('.mld-peca__onde')?.textContent).toBe(
        'nas casas A3 a B3, no chão · x ½ y 0 z 2',
      )
      expect(f.probe.ports[0]!.referenceGuide?.eixos?.origin).toEqual([-5, 0, -5])
      // Esc fecha o painel.
      fireEvent.keyDown(document.querySelector('[data-mld-faixa="inventor"]')!, { key: 'Escape' })
      expect(screen.queryByRole('complementary', { name: c.panels.apoios.titulo }) === null).toBe(
        true,
      )
    } finally {
      f.close()
    }
  })

  test('espelho de montagem: o tamanho muda nos dois braços, num desfazer só; comparar a mudança', async () => {
    const f = mount()
    try {
      await waitFor(() => expect(f.probe.ports.length).toBe(1))
      escolher(f, 'braço esquerdo')
      const antes = undoCount(f.editor)
      fireEvent.click(button(c.side.maior(c.side.medidas.largura)))
      expect(medidas(f.editor, 'braço esquerdo').largura).toBe(1.5)
      expect(medidas(f.editor, 'braço direito').largura).toBe(1.5)
      expect(undoCount(f.editor)).toBe(antes + 1)
      expect(dica()).toBe(`${c.say.sized('mais larga')}${c.say.mirrored}`)
      const esq = inventorBounds(doc(f.editor), [idOf(f.editor, 'braço esquerdo')])!
      const dir = inventorBounds(doc(f.editor), [idOf(f.editor, 'braço direito')])!
      expect(dir.min[0]).toBeCloseTo(-esq.max[0], 9)
      expect(
        screen.queryByText(
          'Antes: 1 × 1 × 1, nas casas A3 a B3. Agora: 1½ × 1 × 1, nas casas A3 a B3. Mudou: o tamanho e a proporção. Ficou igual: o lugar e a direção.',
        ) !== null,
      ).toBe(true)
      // Desligado, só a escolhida muda.
      fireEvent.click(
        within(screen.getByRole('group', { name: c.side.jeitos })).getByRole('button', {
          name: c.side.jeito.espelho,
        }),
      )
      fireEvent.click(screen.getByRole('switch', { name: c.side.espelho }))
      fireEvent.click(
        within(screen.getByRole('group', { name: c.side.jeitos })).getByRole('button', {
          name: c.side.jeito.mover,
        }),
      )
      fireEvent.click(button(c.side.mover.subir))
      const subiu = inventorBounds(doc(f.editor), [idOf(f.editor, 'braço esquerdo')])!
      expect(subiu.min[1]).toBe(1)
      expect(inventorBounds(doc(f.editor), [idOf(f.editor, 'braço direito')])!.min[1]).toBe(0)
      // No chão não desce mais: a recusa não abre passo de desfazer.
      fireEvent.click(button(c.side.mover.descer))
      const n = undoCount(f.editor)
      fireEvent.click(button(c.side.mover.descer))
      expect(dica()).toBe(c.say.floor)
      expect(undoCount(f.editor)).toBe(n)
    } finally {
      f.close()
    }
  })

  test('tamanho com a proporção: as três medidas mudam juntas', async () => {
    const f = mount()
    try {
      await waitFor(() => expect(f.probe.ports.length).toBe(1))
      escolher(f, 'corpo')
      fireEvent.click(button(c.side.proporcao))
      fireEvent.click(button(c.side.maior(c.side.medidas.altura)))
      expect(medidas(f.editor, 'corpo')).toEqual({ largura: 1.5, altura: 1.5, fundo: 1.5 })
      expect(dica()).toBe(c.say.proportion)
    } finally {
      f.close()
    }
  })

  test('pintar a peça inteira ou só o topo, e o acabamento', async () => {
    const f = mount()
    try {
      await waitFor(() => expect(f.probe.ports.length).toBe(1))
      escolher(f, 'corpo')
      tarefa(c.tarefas.pintar)
      const antes = undoCount(f.editor)
      fireEvent.click(button('vermelho'))
      expect(button('vermelho').getAttribute('aria-pressed')).toBe('true')
      expect(dica()).toBe(c.say.painted('o corpo', 'vermelho'))
      fireEvent.click(button(c.side.pintarTopo))
      fireEvent.click(button('azul'))
      expect(button('azul').getAttribute('aria-pressed')).toBe('true')
      fireEvent.click(button(c.side.pintarPeca))
      expect(button('vermelho').getAttribute('aria-pressed')).toBe('true')
      fireEvent.click(button(c.side.brilho))
      expect(button(c.side.brilho).getAttribute('aria-pressed')).toBe('true')
      expect(undoCount(f.editor)).toBe(antes + 3)
    } finally {
      f.close()
    }
  })

  test('animar: um movimento por peça, a velocidade em números e Ver mexer', async () => {
    const f = mount()
    try {
      await waitFor(() => expect(f.probe.ports.length).toBe(1))
      escolher(f, 'braço direito')
      tarefa(c.tarefas.animar)
      const group = within(
        screen.getByRole('group', { name: c.side.movimentoPara('braço direito') }),
      )
      fireEvent.click(group.getByRole('button', { name: c.side.movimentos.girar }))
      expect(doc(f.editor).animations).toHaveLength(1)
      expect(screen.getByText('2 voltas por segundo') !== null).toBe(true)
      fireEvent.click(button(c.side.rapido))
      expect(screen.getByText('3 voltas por segundo') !== null).toBe(true)
      expect(doc(f.editor).animations).toHaveLength(1)
      expect(screen.getByText('braço direito: girar, 3 por segundo') !== null).toBe(true)
      fireEvent.click(button(c.side.verMexer))
      expect(button(c.side.parar).getAttribute('aria-pressed')).toBe('true')
      fireEvent.click(button(c.side.parar))
      fireEvent.click(group.getByRole('button', { name: c.side.movimentos.nenhum }))
      expect(doc(f.editor).animations ?? []).toHaveLength(0)
    } finally {
      f.close()
    }
  })

  test('contato só no corpo marca noContact; conferências ficam "Mudou depois" quando o modelo muda', async () => {
    const f = mount()
    try {
      await waitFor(() => expect(f.probe.ports.length).toBe(1))
      tarefa(c.tarefas.conferir)
      const cartao = (name: string) => within(screen.getByRole('region', { name }))
      expect(
        cartao(c.conferir.titulos.contato).getByText(c.conferir.contatoInteiro('4 casas')) !== null,
      ).toBe(true)
      escolher(f, 'braço esquerdo')
      fireEvent.click(button(c.conferir.contatoAcao('braço esquerdo')))
      expect(doc(f.editor).nodes.find((node) => node.name === 'braço esquerdo')?.noContact).toBe(
        true,
      )
      expect(doc(f.editor).formatVersion).toBe(4)
      escolher(f, 'braço direito')
      fireEvent.click(button(c.conferir.contatoAcao('braço direito')))
      expect(
        cartao(c.conferir.titulos.contato).getByText(
          c.conferir.contatoCorpo('1 casa', ['braço esquerdo', 'braço direito']),
        ) !== null,
      ).toBe(true)
      // A caixa de contato da prévia ignora as peças marcadas.
      const contato = f.probe.ports[0]!.referenceGuide?.contato
      expect(contato && contato.max[0] - contato.min[0]).toBe(2)
      // "Usar no jogo" só com as três conferidas.
      fireEvent.click(button(c.conferir.usar))
      expect(dica()).toBe(c.say.usarBloqueado(['o tamanho', 'o que a câmera mostra', 'o contato']))
      for (const name of [
        c.conferir.titulos.tamanho,
        c.conferir.titulos.visivel,
        c.conferir.titulos.contato,
      ]) {
        fireEvent.click(cartao(name).getByRole('button', { name: c.conferir.botao.hipotese }))
        await waitFor(() =>
          expect(cartao(name).queryByText(c.conferir.estados.conferido) !== null).toBe(true),
        )
      }
      expect(Object.keys(doc(f.editor).checks ?? {}).sort()).toEqual([
        'contato',
        'tamanho',
        'visivel',
      ])
      expect(button(c.conferir.usar).getAttribute('aria-disabled')).toBeNull()
      fireEvent.click(button(c.conferir.usar))
      // A janela "Usar num jogo": sem jogo aberto o modelo fica guardado para o Estúdio trazer.
      const janela = await screen.findByRole('dialog', { name: c.conferir.guardou })
      expect(within(janela).queryByRole('button', { name: 'Abrir o Estúdio' }) === null).toBe(true)
      fireEvent.click(within(janela).getByRole('button', { name: c.conferir.ficar }))
      await waitFor(() => expect(screen.queryByRole('dialog') === null).toBe(true))
      // Mudar o modelo depois: as três voltam a pedir conferência.
      tarefa(c.tarefas.montar)
      fireEvent.click(
        within(screen.getByRole('group', { name: c.side.jeitos })).getByRole('button', {
          name: c.side.jeito.mover,
        }),
      )
      fireEvent.click(button(c.side.mover.subir))
      await waitFor(() => expect(screen.queryByText(c.side.afeta(3)) !== null).toBe(true))
      tarefa(c.tarefas.conferir)
      await waitFor(() => expect(screen.getAllByText(c.conferir.estados.mudou).length).toBe(3))
      expect(screen.getAllByRole('button', { name: c.conferir.botao.mudou })).toHaveLength(3)
    } finally {
      f.close()
    }
  })
})

describe('Molda do Inventor: os painéis', () => {
  test('Plano com as partes do Pensa: espera, como confiro e estimativa', async () => {
    const f = mount({
      planParts: [
        { id: 'corpo', name: 'Corpo e cúpula' },
        { id: 'helices', name: 'Hélices girando' },
      ],
    })
    try {
      await waitFor(() => expect(f.probe.ports.length).toBe(1))
      fireEvent.click(button(c.bar.plan))
      const plano = within(screen.getByRole('complementary', { name: c.panels.plano.titulo }))
      expect(plano.getByText(c.panels.plano.nota) !== null).toBe(true)
      expect(plano.getByText(c.panels.plano.espera('Corpo e cúpula')) !== null).toBe(true)
      fireEvent.click(
        plano.getByRole('button', { name: c.panels.plano.avancar('Hélices girando', 'Fazer') }),
      )
      expect(dica()).toBe(c.say.plan.waits('Corpo e cúpula'))
      expect(doc(f.editor).plan?.map((part) => part.state)).toEqual(['fazer', 'fazendo'])
      fireEvent.click(plano.getAllByRole('button', { name: c.panels.plano.mais })[0]!)
      expect(doc(f.editor).plan?.[0]?.estimate).toBe(2)
      fireEvent.change(plano.getByRole('textbox', { name: c.panels.plano.nova }), {
        target: { value: 'Cores da patrulha' },
      })
      fireEvent.change(plano.getByRole('textbox', { name: c.panels.plano.como }), {
        target: { value: 'Mesmas cores do Pinta' },
      })
      fireEvent.click(plano.getByRole('button', { name: c.panels.plano.por }))
      const nova = doc(f.editor).plan?.at(-1)
      expect(nova).toMatchObject({
        name: 'Cores da patrulha',
        check: 'Mesmas cores do Pinta',
        dependsOn: 'helices',
      })
      fireEvent.click(plano.getByRole('button', { name: c.panels.close }))
      expect(screen.queryByRole('complementary', { name: c.panels.plano.titulo }) === null).toBe(
        true,
      )
    } finally {
      f.close()
    }
  })

  test('Registro: começo de frase, Falar pelo host e hipótese ligada à conferência', async () => {
    const falas: string[] = []
    const f = mount({
      renderVoiceInput: ({ rotulo, onTexto }: { rotulo: string; onTexto: (t: string) => void }) => (
        <button type="button" onClick={() => onTexto('Acho que de lado não dá para ver a cúpula.')}>
          {rotulo}
        </button>
      ),
      renderPlatformListen: ({ textos }: { textos: readonly string[] }) => {
        falas.push(...textos)
        return null
      },
    })
    try {
      await waitFor(() => expect(f.probe.ports.length).toBe(1))
      tarefa(c.tarefas.conferir)
      fireEvent.click(button(c.bar.log))
      const registro = within(screen.getByRole('complementary', { name: c.panels.registro.titulo }))
      fireEvent.click(
        registro.getByRole('button', { name: c.panels.registro.inicios.conferir[0]![0] }),
      )
      fireEvent.click(registro.getByRole('button', { name: c.panels.registro.guardar }))
      expect(doc(f.editor).testLog?.[0]).toMatchObject({
        text: c.panels.registro.inicios.conferir[0]![0],
        checkId: 'tamanho',
        status: 'aberta',
      })
      // O cartão do Conferir mostra a hipótese ligada.
      expect(
        screen.getByText(c.conferir.hipotese(c.panels.registro.inicios.conferir[0]![0])) !== null,
      ).toBe(true)
      fireEvent.click(registro.getByRole('button', { name: c.panels.registro.falar }))
      expect(
        (registro.getByRole('textbox', { name: c.panels.registro.nova }) as HTMLInputElement).value,
      ).toBe('Acho que de lado não dá para ver a cúpula.')
      expect(dica()).toBe(c.say.test.heard)
      fireEvent.click(registro.getByRole('button', { name: c.panels.registro.confirmou }))
      expect(doc(f.editor).testLog?.[0]?.status).toBe('confirmou')
      // Texto da criança nunca vai para a voz da plataforma.
      expect(falas.some((texto) => texto.includes('cúpula'))).toBe(false)
    } finally {
      f.close()
    }
  })

  test('Arquivo: autoria pelo apelido, créditos guardados no projeto', async () => {
    const f = mount({ authorNickname: 'Aninha' })
    try {
      await waitFor(() => expect(f.probe.ports.length).toBe(1))
      fireEvent.click(button(c.bar.file))
      const arquivo = within(screen.getByRole('complementary', { name: c.panels.arquivo.titulo }))
      expect(arquivo.getByText(c.panels.arquivo.autoria('Aninha')) !== null).toBe(true)
      expect(arquivo.getByText('drone-patrulha.molda.json') !== null).toBe(true)
      fireEvent.click(arquivo.getByRole('button', { name: c.panels.arquivo.tipos.ajuda }))
      fireEvent.change(arquivo.getByRole('textbox', { name: c.panels.arquivo.creditoLabel }), {
        target: { value: 'A Bia me mostrou o espelho.' },
      })
      fireEvent.click(arquivo.getByRole('button', { name: c.panels.arquivo.guardar }))
      expect(doc(f.editor).credits).toEqual([
        expect.objectContaining({ kind: 'ajuda', text: 'A Bia me mostrou o espelho.' }),
      ])
      expect(arquivo.getByText('A Bia me mostrou o espelho.') !== null).toBe(true)
    } finally {
      f.close()
    }
  })

  test('Versões: guardar com o porquê, comparar duas e voltar a uma', async () => {
    const f = mount()
    try {
      await waitFor(() => expect(f.probe.ports.length).toBe(1))
      fireEvent.click(button(c.bar.versions))
      const versoes = within(screen.getByRole('complementary', { name: c.panels.versoes.titulo }))
      fireEvent.change(versoes.getByRole('textbox', { name: c.panels.versoes.nome }), {
        target: { value: 'Braços curtos' },
      })
      fireEvent.change(versoes.getByRole('textbox', { name: c.panels.versoes.porque }), {
        target: { value: 'cabem no corredor' },
      })
      fireEvent.click(versoes.getByRole('button', { name: c.panels.versoes.guardar }))
      expect(doc(f.editor).versions?.[0]?.name).toBe('Braços curtos: cabem no corredor')
      expect(versoes.getByText('cabem no corredor') !== null).toBe(true)
      fireEvent.click(
        versoes.getByRole('button', { name: c.panels.versoes.compararLabel('Braços curtos') }),
      )
      fireEvent.click(
        versoes.getByRole('button', {
          name: c.panels.versoes.compararLabel(c.panels.versoes.agora),
        }),
      )
      expect(versoes.getAllByRole('img')).toHaveLength(2)
      fireEvent.click(versoes.getByRole('button', { name: c.panels.versoes.lados.cima }))
      expect(versoes.getByRole('img', { name: 'Braços curtos, de cima' }) !== null).toBe(true)
      fireEvent.click(
        versoes.getByRole('button', { name: c.panels.versoes.voltarLabel('Braços curtos') }),
      )
      expect(dica()).toBe(c.say.version.back('Braços curtos'))
      expect(doc(f.editor).versions).toHaveLength(2)
    } finally {
      f.close()
    }
  })
})

test('ao escolher uma peça o Zappy orienta a tarefa sem falar o nome da peça', async () => {
  const falas: string[] = []
  const f = mount({
    renderPlatformListen: ({ textos }: { textos: readonly string[] }) => {
      falas.push(...textos)
      return null
    },
  })
  try {
    await waitFor(() => expect(f.probe.ports.length).toBe(1))
    falas.length = 0
    escolher(f, 'braço esquerdo')
    expect(dica()).toContain('braço esquerdo')
    expect(falas.at(-1)).toBe(c.say.tarefa.montar)
    expect(falas.join(' ')).not.toContain('braço esquerdo')
  } finally {
    f.close()
  }
})

test('downloads usam o nome exibido no Arquivo sem enviá-lo à narração', async () => {
  const falas: string[] = [],
    arquivos: string[] = []
  const f = mount({
    renderPlatformListen: ({ textos }: { textos: readonly string[] }) => {
      falas.push(...textos)
      return null
    },
  })
  const click = spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    arquivos.push(this.download)
  })
  try {
    await waitFor(() => expect(f.probe.ports.length).toBe(1))
    fireEvent.click(button(c.bar.file))
    const painel = within(screen.getByRole('complementary', { name: c.panels.arquivo.titulo }))
    for (const nome of [c.panels.arquivo.baixar, c.panels.arquivo.glb]) {
      fireEvent.click(painel.getByText(nome, { exact: false, selector: 'button' }))
    }
    await waitFor(() => expect(arquivos.length).toBe(2))
    expect(falas.join(' ')).not.toContain('drone-patrulha')
    expect(arquivos).toEqual(['drone-patrulha.molda.json', 'drone-patrulha.glb'])
  } finally {
    click.mockRestore()
    f.close()
  }
})

async function abrirNaAula({
  band,
  liga,
  allow,
}: {
  band: 'construtor' | 'inventor'
  liga: boolean
  allow?: readonly string[]
}) {
  const antes = FAIXA_NA_AULA.liga
  FAIXA_NA_AULA.liga = liga
  const db = await nativeDatabase({ name: `${band}-aula-${liga}-${allow?.length ?? 'tudo'}` })
  const probe = sceneViewportProbe()
  const source = createSceneProject({ kind: 'empty', name: 'Cena' })
  await createScenePersistence(db.store).save(source, null)
  const envios: number[] = []
  const view = render(
    <CreatorPresentationProvider value={creatorPedagogicalPresentation('molda', band)}>
      <MoldaToolAccessProvider access={allow ? { allow } : undefined}>
        <MoldaFaixaNaAulaProvider
          aoTerminar={async () => {
            envios.push(1)
            return true
          }}
        >
          <SceneWorkshopHost
            store={db.store}
            initialId={source.id}
            viewportFactory={probe.factory}
            exitable={false}
          />
        </MoldaFaixaNaAulaProvider>
      </MoldaToolAccessProvider>
    </CreatorPresentationProvider>,
  )
  await screen.findByRole('heading', { level: 1, name: source.name })
  return {
    envios,
    close: () => {
      view.unmount()
      FAIXA_NA_AULA.liga = antes
    },
  }
}

describe('Molda do Inventor no bloco de aula (FAIXA_NA_AULA)', () => {
  test('interruptor desligado: o bloco segue na oficina comum', async () => {
    const f = await abrirNaAula({ band: 'inventor', liga: false })
    try {
      expect(document.querySelector('[data-mld-faixa="inventor"]')).toBeNull()
    } finally {
      f.close()
    }
  })

  test('ligado: a tela do Inventor sem Voltar e sem "Trazer de volta", com o "Pronto!"', async () => {
    const f = await abrirNaAula({ band: 'inventor', liga: true })
    try {
      expect(document.querySelector('[data-mld-faixa="inventor"]') !== null).toBe(true)
      expect(screen.queryByRole('button', { name: FAISCA_SCENE_COPY.bar.back })).toBeNull()
      fireEvent.click(screen.getByRole('button', { name: c.bar.file }))
      const arquivo = within(screen.getByRole('complementary', { name: c.panels.arquivo.titulo }))
      expect(arquivo.queryByRole('button', { name: c.panels.arquivo.trazer })).toBeNull()
      fireEvent.click(screen.getByRole('button', { name: FAISCA_SCENE_COPY.bar.done }))
      await screen.findByRole('dialog', { name: FAISCA_SCENE_COPY.party.title })
      expect(f.envios).toEqual([1])
    } finally {
      f.close()
    }
  })

  test('tarefas e ações trancadas somem: sem Pintar, Animar, espelho e downloads', async () => {
    const f = await abrirNaAula({ band: 'inventor', liga: true, allow: ['model.pieces'] })
    try {
      const tarefas = within(screen.getByRole('group', { name: c.tarefas.group }))
      expect(tarefas.queryByRole('button', { name: c.tarefas.pintar })).toBeNull()
      expect(tarefas.queryByRole('button', { name: c.tarefas.animar })).toBeNull()
      expect(tarefas.getByRole('button', { name: c.tarefas.montar })).toBeTruthy()
      expect(screen.queryByRole('button', { name: c.side.jeito.espelho })).toBeNull()
      // Peças liberadas: mover, girar e tamanho continuam.
      expect(screen.getByRole('group', { name: c.side.jeitos })).toBeTruthy()
      fireEvent.click(screen.getByRole('button', { name: c.bar.file }))
      expect(screen.queryByRole('button', { name: /Baixar o editável/ })).toBeNull()
    } finally {
      f.close()
    }
  })

  test('peças trancadas: os jeitos de mover, girar e tamanho somem, como o trilho', async () => {
    const f = await abrirNaAula({ band: 'inventor', liga: true, allow: ['model.finish'] })
    try {
      expect(screen.queryByRole('navigation', { name: c.rail })).toBeNull()
      expect(screen.queryByRole('group', { name: c.side.jeitos })).toBeNull()
      for (const id of ['mover', 'girar', 'tamanho'] as const)
        expect(screen.queryByRole('button', { name: c.side.jeito[id] })).toBeNull()
    } finally {
      f.close()
    }
  })
})
