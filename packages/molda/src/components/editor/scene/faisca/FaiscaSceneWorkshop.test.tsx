import { describe, expect, test } from 'bun:test'
import { CONSTRUTOR_FORMATO, FAIXA_NA_AULA } from '@sistemazero/core/creations/named-versions'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { CreatorPresentationProvider } from '@sistemazero/ui/creator-presentation'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { FAISCA_SCENE_COPY } from '../../../../core/faiscaSceneCopy'
import type { MoldaHostChrome } from '../../../../core/hostChrome'
import { structuredBytes } from '../../../../core/structuredBytes'
import { sceneBounds } from '../../../../scene/bounds'
import { createSceneProject } from '../../../../scene/createProject'
import type { MoldaSceneDocument } from '../../../../scene/document'
import { indexSceneDocument } from '../../../../scene/documentIndex'
import { sceneToJson } from '../../../../scene/documentJson'
import { SCENE_STACK_STEP } from '../../../../scene/placement'
import { createDocumentEditorStore, type EditorStore } from '../../../../state/editorStore'
import { createScenePersistence } from '../../../../state/scenePersistence'
import { MOLDA_TEMPLATE_IDS } from '../../../../templates/types'
import { nativeDatabase } from '../../../../testing/nativeDatabase'
import { sceneViewportProbe } from '../../../../testing/sceneViewportProbe'
import { MoldaHostChromeProvider } from '../../../hostChrome'
import { MoldaToolAccessProvider } from '../../../toolAccess'
import { SceneWorkshopHost } from '../SceneWorkshopHost'
import { FaiscaSceneWorkshop } from './FaiscaSceneWorkshop'
import { MoldaFaixaNaAulaProvider } from './faixaNaAula'

const copy = FAISCA_SCENE_COPY

function emptyScene(): MoldaSceneDocument {
  return createSceneProject({ kind: 'empty', name: 'Meu robô' })
}

function mount({
  source = emptyScene(),
  chrome = null,
  listen,
  onExit,
}: {
  source?: MoldaSceneDocument
  chrome?: MoldaHostChrome | null
  listen?: (props: { textos: readonly string[]; rotulo?: string }) => ReactNode
  onExit?: (mode: 'saved' | 'discard') => void
} = {}) {
  const editor = createDocumentEditorStore({
    asset: source,
    sizeOf: structuredBytes,
    persistence: { save: async () => {} },
    autosaveMs: 60_000,
  })
  const probe = sceneViewportProbe()
  const view = render(
    <CreatorPresentationProvider value={creatorPedagogicalPresentation('molda', 'faisca')}>
      <MoldaHostChromeProvider value={chrome}>
        <FaiscaSceneWorkshop
          editor={editor}
          viewportFactory={probe.factory}
          listen={listen}
          onExit={onExit}
        />
      </MoldaHostChromeProvider>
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
const meshes = (editor: EditorStore<MoldaSceneDocument>) =>
  doc(editor).nodes.filter((node) => node.kind === 'mesh')
const boundsOf = (editor: EditorStore<MoldaSceneDocument>, id: string) =>
  sceneBounds(indexSceneDocument(doc(editor)), { nodeIds: new Set([id]), includeMirrors: false })!
const center = (editor: EditorStore<MoldaSceneDocument>, id: string) => {
  const b = boundsOf(editor, id)
  return [(b.min[0] + b.max[0]) / 2, b.min[1], (b.min[2] + b.max[2]) / 2]
}
const button = (name: string) => screen.getByRole('button', { name })
const phrase = () => document.querySelector('.mld-fx-balao__fala')?.textContent ?? ''
const undoCount = (editor: EditorStore<MoldaSceneDocument>) => {
  let count = 0
  // Conta desfazendo de verdade e refazendo tudo de volta.
  while (editor.getState().canUndo) {
    act(() => editor.getState().undo())
    count++
  }
  for (let i = 0; i < count; i++) act(() => editor.getState().redo())
  return count
}

async function addPiece(name: string) {
  fireEvent.click(
    within(screen.getByRole('navigation', { name: copy.rail })).getByRole('button', { name }),
  )
  await waitFor(() => expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(name))
}

describe('Molda da Faísca: a oficina da prancha 3', () => {
  test('a barra: Voltar, nome, Guardado, Desfazer, Pronto; sem arquivos, refazer, abas nem vistas', async () => {
    const f = mount({ onExit: () => {} })
    try {
      await waitFor(() => expect(f.probe.ports.length).toBeGreaterThan(0))
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Meu robô')
      expect(button(copy.bar.backFaisca) !== null).toBe(true)
      expect(button(copy.bar.undo) !== null).toBe(true)
      expect(button(copy.bar.done) !== null).toBe(true)
      expect(document.querySelector('.mld-fx-saved')?.textContent).toBe(copy.bar.saved)
      for (const gone of [
        'Trazer 3D',
        'Salvar e exportar',
        'Refazer',
        'Enquadrar seleção',
        'Modelar',
        'Pintar',
        'Animar',
      ])
        expect(screen.queryByRole('button', { name: gone }) === null).toBe(true)
      expect(screen.queryByText('Salvar e exportar') === null).toBe(true)
      // Sem o link do host, nada de "Me ajuda".
      expect(screen.queryByRole('link') === null).toBe(true)
    } finally {
      f.close()
    }
  })

  test('"Me ajuda" é o link do host; clique simples navega pelo host', async () => {
    let navegou = 0
    const f = mount({
      chrome: {
        menu: null,
        status: null,
        back: null,
        account: null,
        askHelp: { href: '/como-fazer', label: 'Me ajuda', onNavigate: () => navegou++ },
      },
    })
    try {
      const link = screen.getByRole('link', { name: 'Me ajuda' })
      expect(link.getAttribute('href')).toBe('/como-fazer')
      fireEvent.click(link)
      expect(navegou).toBe(1)
      fireEvent.click(link, { ctrlKey: true })
      expect(navegou).toBe(1)
    } finally {
      f.close()
    }
  })

  test('o trilho: cinco peças na ordem; cada toque põe uma peça, escolhida, em um desfazer', async () => {
    const f = mount()
    try {
      const rail = screen.getByRole('navigation', { name: copy.rail })
      expect(
        within(rail)
          .getAllByRole('button')
          .map((b) => b.textContent),
      ).toEqual(['Bloco', 'Bola', 'Tubo', 'Cone', 'Telhado'])
      await addPiece('Bloco')
      expect(meshes(f.editor)).toHaveLength(1)
      const block = meshes(f.editor)[0]!.id
      expect(boundsOf(f.editor, block).min[1]).toBeCloseTo(0, 9)
      await addPiece('Bola')
      const ball = meshes(f.editor)[1]!.id
      // A bola pousou em cima do bloco escolhido.
      expect(boundsOf(f.editor, ball).min[1]).toBeCloseTo(boundsOf(f.editor, block).max[1], 9)
      await addPiece('Telhado')
      const roof = doc(f.editor).geometries.find(
        (g) => g.id === (meshes(f.editor)[2] as { geometryId: string }).geometryId,
      )
      expect(roof?.kind === 'cone' && roof.tessellation?.around).toBe(4)
      expect(undoCount(f.editor)).toBe(3)
      act(() => f.editor.getState().undo())
      expect(meshes(f.editor)).toHaveLength(2)
    } finally {
      f.close()
    }
  })

  test('girar a mesa chama a parada certa, acende o ponto e o Zappy explica', async () => {
    const f = mount()
    try {
      await waitFor(() => expect(f.probe.ports[0]?.turntable).toEqual([0]))
      // O palco da Faísca anda de bloco em bloco.
      expect(f.probe.ports[0]!.movementStep).toBe(SCENE_STACK_STEP)
      expect(f.probe.ports[0]!.transformTool).toBe('move')
      expect(screen.getByRole('img', { name: 'De frente' }) !== null).toBe(true)
      expect(phrase()).toBe(copy.say.hint)
      fireEvent.click(button(copy.turn.left))
      await waitFor(() => expect(f.probe.ports[0]!.turntable).toEqual([0, 3]))
      expect(screen.getByRole('img', { name: 'Do outro lado' }) !== null).toBe(true)
      expect(phrase()).toBe(copy.say.turned)
      fireEvent.click(button(copy.turn.right))
      fireEvent.click(button(copy.turn.right))
      await waitFor(() => expect(f.probe.ports[0]!.turntable).toEqual([0, 3, 0, 1]))
      const lit = document.querySelectorAll('.mld-fx-ponto[data-on]')
      expect(lit.length).toBe(1)
      expect([...document.querySelectorAll('.mld-fx-ponto')].indexOf(lit[0]!)).toBe(1)
      // Girar a mesa não mexe na criação.
      expect(f.editor.getState().canUndo).toBe(false)
    } finally {
      f.close()
    }
  })

  test('as setas levam a peça um bloco a partir de quem olha, um desfazer cada', async () => {
    const f = mount()
    try {
      await addPiece('Bloco')
      const id = meshes(f.editor)[0]!.id
      const start = center(f.editor, id)
      fireEvent.click(button(copy.move.right))
      await waitFor(() =>
        expect(center(f.editor, id)[0]).toBeCloseTo(start[0]! + SCENE_STACK_STEP, 9),
      )
      expect(phrase()).toBe(copy.say.side)
      fireEvent.click(button(copy.move.back))
      await waitFor(() =>
        expect(center(f.editor, id)[2]).toBeCloseTo(start[2]! - SCENE_STACK_STEP, 9),
      )
      expect(phrase()).toBe(copy.say.back)
      fireEvent.click(button(copy.move.front))
      await waitFor(() => expect(center(f.editor, id)[2]).toBeCloseTo(start[2]!, 9))
      expect(phrase()).toBe(copy.say.front)
      // Com a mesa girada um quarto, a direita da tela é o −Z do mundo.
      fireEvent.click(button(copy.turn.right))
      const before = center(f.editor, id)
      fireEvent.click(button(copy.move.right))
      await waitFor(() =>
        expect(center(f.editor, id)[2]).toBeCloseTo(before[2]! - SCENE_STACK_STEP, 9),
      )
      expect(center(f.editor, id)[0]).toBeCloseTo(before[0]!, 9)
      expect(center(f.editor, id)[1]).toBeCloseTo(0, 9)
      expect(undoCount(f.editor)).toBe(5)
    } finally {
      f.close()
    }
  })

  test('subir, levar e girar preservam a altura; descer para no chão', async () => {
    const f = mount()
    try {
      await addPiece('Bloco')
      const id = meshes(f.editor)[0]!.id
      const base = () => boundsOf(f.editor, id).min[1]
      fireEvent.click(button(copy.piece.up))
      const height = SCENE_STACK_STEP / 2
      expect(base()).toBeCloseTo(height)
      fireEvent.click(button(copy.move.right))
      fireEvent.click(button(copy.piece.rotate))
      expect(base()).toBeCloseTo(height)
      const box = boundsOf(f.editor, id)
      expect(box.max[0] - box.min[0]).toBeGreaterThan(SCENE_STACK_STEP)
      fireEvent.click(button(copy.piece.down))
      fireEvent.click(button(copy.piece.down))
      expect(base()).toBeCloseTo(0)
      expect(phrase()).toBe(copy.say.resting)
      fireEvent.click(button(copy.bar.undo))
      expect(base()).toBeCloseTo(height)
    } finally {
      f.close()
    }
  })

  test('virar deita o cone em um passo e mantém a base apoiada', async () => {
    const f = mount()
    try {
      await addPiece('Cone')
      const id = meshes(f.editor)[0]!.id
      const before = doc(f.editor)
      fireEvent.click(button(copy.piece.tip))
      expect(doc(f.editor)).not.toBe(before)
      expect(boundsOf(f.editor, id).min[1]).toBeCloseTo(0)
      expect(undoCount(f.editor)).toBe(2)
    } finally {
      f.close()
    }
  })

  test('Maior, Menor, Girar, Copiar e Tirar: um desfazer cada, com a frase certa', async () => {
    const f = mount()
    try {
      await addPiece('Bola')
      const id = meshes(f.editor)[0]!.id
      const width = () => {
        const b = boundsOf(f.editor, id)
        return b.max[0] - b.min[0]
      }
      const w = width()
      fireEvent.click(button(copy.piece.bigger))
      await waitFor(() => expect(width()).toBeCloseTo(w * 1.25, 9))
      expect(boundsOf(f.editor, id).min[1]).toBeCloseTo(0, 9)
      expect(phrase()).toBe('A bola ficou maior!')
      fireEvent.click(button(copy.piece.smaller))
      await waitFor(() => expect(width()).toBeCloseTo(w, 9))
      expect(phrase()).toBe('A bola ficou menor!')
      const rotation = () =>
        JSON.stringify(doc(f.editor).nodes.find((node) => node.id === id)?.transform)
      const turned = rotation()
      fireEvent.click(button(copy.piece.rotate))
      await waitFor(() => expect(rotation() !== turned).toBe(true))
      fireEvent.click(button(copy.piece.copy))
      await waitFor(() => expect(meshes(f.editor)).toHaveLength(2))
      fireEvent.click(button(copy.piece.remove))
      await waitFor(() => expect(meshes(f.editor)).toHaveLength(1))
      expect(phrase()).toBe(copy.say.hint)
      // A bola, Maior, Menor, Girar, Copiar e Tirar.
      expect(undoCount(f.editor)).toBe(6)
      fireEvent.click(button(copy.bar.undo))
      await waitFor(() => expect(meshes(f.editor)).toHaveLength(2))
      expect(phrase()).toBe(copy.say.undone)
    } finally {
      f.close()
    }
  })

  test('as nove cores pintam a peça em rgba, com o nome falado e a frase do artigo certo', async () => {
    const f = mount()
    try {
      const cores = screen.getByRole('group', { name: copy.colors })
      expect(
        within(cores)
          .getAllByRole('button')
          .map((b) => b.getAttribute('aria-label')),
      ).toEqual([
        'Amarelo',
        'Vermelho',
        'Laranja',
        'Verde',
        'Azul',
        'Roxo',
        'Rosa',
        'Marrom',
        'Branco',
      ])
      await addPiece('Bloco')
      // O bloco nasce azul.
      expect(button('Azul').getAttribute('aria-pressed')).toBe('true')
      fireEvent.click(button('Vermelho'))
      const node = meshes(f.editor)[0] as { materialId: string }
      await waitFor(() =>
        expect(doc(f.editor).materials.find((m) => m.id === node.materialId)?.baseColor).toEqual({
          kind: 'rgba',
          value: [1, 0x5a / 255, 0x4e / 255, 1],
        }),
      )
      expect(button('Vermelho').getAttribute('aria-pressed')).toBe('true')
      expect(phrase()).toBe('Pintou o bloco!')
      expect(undoCount(f.editor)).toBe(2)
    } finally {
      f.close()
    }
  })

  test('o Ouvir da plataforma recebe a frase do Zappy', async () => {
    const calls: Array<readonly string[]> = []
    const f = mount({
      listen: ({ textos, rotulo }) => {
        calls.push(textos)
        return (
          <button type="button" data-ouvir="">
            {rotulo}
          </button>
        )
      },
    })
    try {
      expect(calls.at(-1)).toEqual([copy.say.hint])
      fireEvent.click(button(copy.turn.right))
      await waitFor(() => expect(calls.at(-1)).toEqual([copy.say.turned]))
      expect(document.querySelector('.mld-fx-balao [data-ouvir]') !== null).toBe(true)
    } finally {
      f.close()
    }
  })

  test('nada flutua: seta para fora do apoio desce, Copiar cai assentado, um desfazer cada', async () => {
    const f = mount()
    try {
      await addPiece('Bloco')
      await addPiece('Bola')
      const [block, ball] = meshes(f.editor).map((node) => node.id) as [string, string]
      expect(center(f.editor, ball)[1]).toBeCloseTo(boundsOf(f.editor, block).max[1], 9)
      // Copiar a bola de cima do bloco: a cópia cai ao lado, no chão.
      fireEvent.click(button(copy.piece.copy))
      await waitFor(() => expect(meshes(f.editor)).toHaveLength(3))
      const copia = meshes(f.editor)[2]!.id
      expect(center(f.editor, copia)[1]).toBeCloseTo(0, 9)
      // A cópia fica escolhida; volta para a bola e a leva para fora do bloco.
      act(() => f.probe.ports[0]!.callbacks.select(ball, false))
      await waitFor(() =>
        expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Bola'),
      )
      fireEvent.click(button(copy.move.left))
      await waitFor(() => expect(center(f.editor, ball)[0]).toBeCloseTo(-SCENE_STACK_STEP, 9))
      // Fora do bloco ela desceu até o chão no MESMO passo.
      expect(center(f.editor, ball)[1]).toBeCloseTo(0, 9)
      // Bloco, Bola, Copiar e a seta: quatro desfazer.
      expect(undoCount(f.editor)).toBe(4)
      act(() => f.editor.getState().undo())
      expect(center(f.editor, ball)[1]).toBeCloseTo(boundsOf(f.editor, block).max[1], 9)
    } finally {
      f.close()
    }
  })

  test('arrastar na mesa assenta ao soltar: em cima de outra peça, num commit só', async () => {
    const f = mount()
    try {
      await addPiece('Bloco')
      act(() => f.probe.ports[0]!.callbacks.select(null, false))
      await addPiece('Bloco')
      const [first, second] = meshes(f.editor).map((node) => node.id) as [string, string]
      expect(center(f.editor, second)[1]).toBeCloseTo(0, 9)
      const [fx, , fz] = center(f.editor, first)
      const [sx, , sz] = center(f.editor, second)
      const actions = f.probe.ports[0]!.callbacks.transform!
      const delta = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, fx! - sx!, 0, fz! - sz!, 1] as Parameters<
        typeof actions.preview
      >[0]
      act(() => {
        expect(actions.begin()).toBe(true)
        expect(actions.preview(delta)).toBe(true)
      })
      // Na prévia o bloco ainda está "dentro" do outro; ao soltar ele sobe e fica em cima.
      act(() => actions.end(true))
      await waitFor(() =>
        expect(center(f.editor, second)[1]).toBeCloseTo(boundsOf(f.editor, first).max[1], 9),
      )
      expect(center(f.editor, second)[0]).toBeCloseTo(fx!, 9)
      // Dois blocos e um arrasto.
      expect(undoCount(f.editor)).toBe(3)
    } finally {
      f.close()
    }
  })

  test('"Pronto!" guarda e abre a festa; Continuar volta e Meus modelos sai guardado', async () => {
    const exits: string[] = []
    const f = mount({ onExit: (mode) => exits.push(mode) })
    try {
      await addPiece('Bloco')
      fireEvent.click(button(copy.bar.done))
      const festa = await screen.findByRole('dialog', { name: copy.party.title })
      expect(festa.textContent).toContain(copy.say.party)
      expect(f.editor.getState().saveState).toBe('saved')
      fireEvent.click(within(festa).getByRole('button', { name: copy.party.keep }))
      await waitFor(() =>
        expect(screen.queryByRole('dialog', { name: copy.party.title })).toBeNull(),
      )
      fireEvent.click(button(copy.bar.done))
      const again = await screen.findByRole('dialog', { name: copy.party.title })
      fireEvent.click(within(again).getByRole('button', { name: copy.party.galleryFaisca }))
      expect(exits).toEqual(['saved'])
    } finally {
      f.close()
    }
  })
})

describe('Molda da Faísca: quem escolhe a oficina é a faixa', () => {
  // O Explorador (17/12/2026) usa a mesma oficina com `band="explorador"`; o bloco de aula
  // (`exitable={false}`) segue na oficina de sempre nas duas faixas, e as outras faixas também.
  for (const [band, exitable, screenName] of [
    ['faisca', true, 'faisca'],
    ['explorador', true, 'explorador'],
    ['faisca', false, 'comum'],
    ['explorador', false, 'comum'],
    ['construtor', true, 'comum'],
  ] as const) {
    test(`${band}${exitable ? '' : ' no bloco de aula'}: oficina ${screenName}`, async () => {
      // O Construtor tem a tela dele só com o passo B do formato (ver
      // `ConstrutorSceneWorkshop.test.tsx`); aqui, no passo A, ele segue na oficina comum.
      const grava = CONSTRUTOR_FORMATO.grava
      CONSTRUTOR_FORMATO.grava = false
      const db = await nativeDatabase({ name: `faisca-host-${band}-${exitable}` })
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
        expect(document.querySelector('[data-mld-faisca]') !== null).toBe(screenName === 'faisca')
        expect(document.querySelector('[data-mld-explorador]') !== null).toBe(
          screenName === 'explorador',
        )
        expect(screen.queryByRole('navigation', { name: copy.rail }) !== null).toBe(
          screenName !== 'comum',
        )
        expect(screen.queryByText('Salvar e exportar') !== null).toBe(screenName === 'comum')
        // O JSON do documento não muda de formato: a Faísca grava o mesmo arquivo.
        expect(sceneToJson(source).formatVersion).toBe(2)
      } finally {
        view.unmount()
        CONSTRUTOR_FORMATO.grava = grava
      }
    })
  }
})

describe('o ladrilho da peça escolhida', () => {
  test('mostra a cor de verdade da peça, também a da paleta de um modelo pronto', () => {
    const f = mount({
      source: createSceneProject({
        kind: 'template',
        templateId: MOLDA_TEMPLATE_IDS[0],
        name: 'Modelo pronto',
      }),
    })
    try {
      const first = meshes(f.editor)[0]
      expect(first).toBeDefined()
      const material = doc(f.editor).materials.find(
        (entry) => first?.kind === 'mesh' && entry.id === first.materialId,
      )
      act(() => f.probe.ports[0]!.callbacks.select(first!.id, false))
      const swatch = document.querySelector<HTMLElement>('.mld-fx-piece__swatch')
      expect(swatch === null).toBe(false)
      const background = swatch!.style.background.toLowerCase()
      // A cor cinza de reserva só aparece para peça sem cor lisa.
      expect(background === '' || background.includes('196, 213, 234')).toBe(false)
      if (material?.baseColor.kind === 'palette') expect(background.length > 0).toBe(true)
    } finally {
      f.close()
    }
  })
})

describe('a tela da faixa no bloco de aula (FAIXA_NA_AULA)', () => {
  // Decisão de 17/12/2026: o bloco de aula abre a tela da faixa de quem estuda (passo B). O
  // `<MoldaLesson>` põe o provedor; o bloco só olhando não põe e segue na oficina comum.
  for (const [band, liga, naAula, screenName] of [
    ['faisca', true, true, 'faixa'],
    ['faisca', false, true, 'comum'],
    ['explorador', true, true, 'faixa'],
    ['explorador', false, true, 'comum'],
    ['faisca', true, false, 'comum'],
  ] as const) {
    test(`${band}, interruptor ${liga ? 'ligado' : 'desligado'}${naAula ? '' : ' sem provedor (só olhar)'}: oficina ${screenName}`, async () => {
      const antes = FAIXA_NA_AULA.liga
      FAIXA_NA_AULA.liga = liga
      const db = await nativeDatabase({ name: `faisca-aula-${band}-${liga}-${naAula}` })
      const probe = sceneViewportProbe()
      const source = createSceneProject({ kind: 'empty', name: 'Cena' })
      await createScenePersistence(db.store).save(source, null)
      const host = (
        <SceneWorkshopHost
          store={db.store}
          initialId={source.id}
          viewportFactory={probe.factory}
          exitable={false}
        />
      )
      const view = render(
        <CreatorPresentationProvider value={creatorPedagogicalPresentation('molda', band)}>
          {naAula ? (
            <MoldaFaixaNaAulaProvider aoTerminar={async () => true}>
              {host}
            </MoldaFaixaNaAulaProvider>
          ) : (
            host
          )}
        </CreatorPresentationProvider>,
      )
      try {
        await screen.findByRole('heading', { level: 1, name: source.name })
        expect(document.querySelector('.mld-fx') !== null).toBe(screenName === 'faixa')
        expect(screen.queryByText('Salvar e exportar') !== null).toBe(screenName === 'comum')
        // Na aula não há Voltar: o bloco mora na aula.
        expect(screen.queryByRole('button', { name: copy.bar.back })).toBeNull()
        expect(screen.queryByRole('button', { name: copy.bar.backFaisca })).toBeNull()
      } finally {
        view.unmount()
        FAIXA_NA_AULA.liga = antes
      }
    })
  }

  function mountAula({
    aoTerminar,
    allow,
  }: {
    aoTerminar: () => Promise<boolean>
    allow?: readonly string[]
  }) {
    const editor = createDocumentEditorStore({
      asset: emptyScene(),
      sizeOf: structuredBytes,
      persistence: { save: async () => {} },
      autosaveMs: 60_000,
    })
    const probe = sceneViewportProbe()
    const exits: string[] = []
    const view = render(
      <CreatorPresentationProvider value={creatorPedagogicalPresentation('molda', 'faisca')}>
        <MoldaToolAccessProvider access={allow ? { allow } : undefined}>
          <MoldaFaixaNaAulaProvider aoTerminar={aoTerminar}>
            <FaiscaSceneWorkshop
              editor={editor}
              viewportFactory={probe.factory}
              onExit={(mode) => exits.push(mode)}
            />
          </MoldaFaixaNaAulaProvider>
        </MoldaToolAccessProvider>
      </CreatorPresentationProvider>,
    )
    return {
      editor,
      probe,
      exits,
      close: () => {
        view.unmount()
        editor.getState().dispose()
      },
    }
  }

  test('"Pronto!" envia o bloco e, enviado, mostra a festa sem "Minhas criações" nem Voltar', async () => {
    let envios = 0
    const f = mountAula({
      aoTerminar: async () => {
        envios++
        return true
      },
    })
    try {
      expect(screen.queryByRole('button', { name: copy.bar.backFaisca })).toBeNull()
      fireEvent.click(button(copy.bar.done))
      const festa = await screen.findByRole('dialog', { name: copy.party.title })
      expect(envios).toBe(1)
      expect(festa.textContent).toContain(copy.say.submitted)
      expect(within(festa).queryByRole('button', { name: copy.party.galleryFaisca })).toBeNull()
      expect(f.exits).toEqual([])
    } finally {
      f.close()
    }
  })

  test('envio que não deu: sem festa (o bloco mostra o porquê)', async () => {
    let envios = 0
    const f = mountAula({
      aoTerminar: async () => {
        envios++
        return false
      },
    })
    try {
      fireEvent.click(button(copy.bar.done))
      await waitFor(() => expect(envios).toBe(1))
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0))
      })
      expect(screen.queryByRole('dialog', { name: copy.party.title })).toBeNull()
    } finally {
      f.close()
    }
  })

  test('família trancada some: sem cor e sem peças, nada de cadeado', () => {
    const f = mountAula({ aoTerminar: async () => true, allow: ['model.coordinates'] })
    try {
      expect(screen.queryByRole('navigation', { name: copy.rail })).toBeNull()
      expect(screen.queryByRole('group', { name: copy.colors })).toBeNull()
      expect(screen.queryByRole('button', { name: copy.piece.remove })).toBeNull()
    } finally {
      f.close()
    }
  })

  test('com as famílias liberadas, o trilho e as cores aparecem', () => {
    const f = mountAula({
      aoTerminar: async () => true,
      allow: ['model.pieces', 'model.finish'],
    })
    try {
      expect(screen.getByRole('navigation', { name: copy.rail })).toBeTruthy()
      expect(screen.getByRole('group', { name: copy.colors })).toBeTruthy()
    } finally {
      f.close()
    }
  })
})
