import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import {
  CONSTRUTOR_FORMATO,
  FAIXA_NA_AULA,
  INVENTOR_FORMATO,
} from '@sistemazero/core/creations/named-versions'
import { creatorPedagogicalPresentation } from '@sistemazero/core/creator-tools'
import { CreatorPresentationProvider } from '@sistemazero/ui/creator-presentation'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { CONSTRUTOR_SCENE_COPY, FAISCA_SCENE_COPY } from '../../../../core/faiscaSceneCopy'
import { structuredBytes } from '../../../../core/structuredBytes'
import { createSceneProject } from '../../../../scene/createProject'
import type { MoldaSceneDocument } from '../../../../scene/document'
import { addScenePrimitiveStacked, sceneRestingPlace } from '../../../../scene/placement'
import { createDocumentEditorStore, type EditorStore } from '../../../../state/editorStore'
import { createScenePersistence } from '../../../../state/scenePersistence'
import { nativeDatabase } from '../../../../testing/nativeDatabase'
import { sceneViewportProbe } from '../../../../testing/sceneViewportProbe'
import { type MoldaAppContextValue, MoldaAppProvider } from '../../../appContext'
import { MoldaToolAccessProvider } from '../../../toolAccess'
import { SceneWorkshopHost } from '../SceneWorkshopHost'
import { construtorAlinhada } from './construtorScene'
import { FaiscaSceneWorkshop } from './FaiscaSceneWorkshop'
import { MoldaFaixaNaAulaProvider } from './faixaNaAula'

const c = CONSTRUTOR_SCENE_COPY
const fcopy = FAISCA_SCENE_COPY
const grava = CONSTRUTOR_FORMATO.grava
const inventorGrava = INVENTOR_FORMATO.grava

// O Inventor tem a oficina dele desde o passo B do formato dele; aqui ele fica no passo A, na
// oficina comum (a oficina do Inventor é conferida no InventorSceneWorkshop.test.tsx).
beforeEach(() => {
  CONSTRUTOR_FORMATO.grava = true
  INVENTOR_FORMATO.grava = false
  localStorage.clear()
})
afterEach(() => {
  CONSTRUTOR_FORMATO.grava = grava
  INVENTOR_FORMATO.grava = inventorGrava
})

function mount({
  listen,
  planParts,
}: {
  listen?: (props: { textos: readonly string[]; rotulo?: string }) => ReactNode
  planParts?: { id: string; name: string }[]
} = {}) {
  const editor = createDocumentEditorStore({
    asset: createSceneProject({ kind: 'empty', name: 'Ponte da fase 2' }),
    sizeOf: structuredBytes,
    persistence: { save: async () => {} },
    autosaveMs: 60_000,
  })
  const probe = sceneViewportProbe()
  const workshop = (
    <CreatorPresentationProvider value={creatorPedagogicalPresentation('molda', 'construtor')}>
      <FaiscaSceneWorkshop
        band="construtor"
        editor={editor}
        viewportFactory={probe.factory}
        listen={listen}
      />
    </CreatorPresentationProvider>
  )
  const view = render(
    planParts ? (
      <MoldaAppProvider value={{ adapter: { planParts } } as unknown as MoldaAppContextValue}>
        {workshop}
      </MoldaAppProvider>
    ) : (
      workshop
    ),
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
const place = (editor: EditorStore<MoldaSceneDocument>, id: string) =>
  sceneRestingPlace(doc(editor), [id])!
const size = (editor: EditorStore<MoldaSceneDocument>, id: string, axis: 0 | 1 | 2) => {
  const b = place(editor, id).bounds
  return b.max[axis] - b.min[axis]
}
const button = (name: string) => screen.getByRole('button', { name })
const phrase = () => document.querySelector('.kz-balao__texto > p')?.textContent ?? ''
const undoCount = (editor: EditorStore<MoldaSceneDocument>) => {
  let count = 0
  while (editor.getState().canUndo) {
    act(() => editor.getState().undo())
    count++
  }
  for (let i = 0; i < count; i++) act(() => editor.getState().redo())
  return count
}
const rail = () => screen.getByRole('navigation', { name: fcopy.rail })

/** Põe uma peça do trilho e dá o nome no campo que abre sozinho. */
async function addPiece(label: string, name?: string) {
  fireEvent.click(within(rail()).getByRole('button', { name: label }))
  const field = await screen.findByRole('textbox', { name: c.side.nameLabel })
  if (name) fireEvent.change(field, { target: { value: name } })
  fireEvent.click(button(c.side.ok))
  await waitFor(() =>
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(
      name ?? `${label} ${meshesNamed(label)}`,
    ),
  )
}
let lastEditor: EditorStore<MoldaSceneDocument> | null = null
const meshesNamed = (label: string) =>
  lastEditor ? meshes(lastEditor).filter((node) => node.name.startsWith(label)).length : 1

describe('Molda do Construtor: a tela da prancha 3', () => {
  test('barra com Plano, Versões, Apoios e Conferir; sete peças; sem Pintar nem Animar', async () => {
    const f = mount()
    try {
      await waitFor(() => expect(f.probe.ports.length).toBeGreaterThan(0))
      expect(
        document.querySelector('[data-mld-faixa="construtor"].mld-fx--construtor') !== null,
      ).toBe(true)
      expect(document.querySelector('[data-mld-faixa="explorador"]') === null).toBe(true)
      for (const name of [c.bar.plan, c.bar.versions, c.bar.supports, c.bar.check])
        expect(button(name) !== null).toBe(true)
      expect(button(fcopy.bar.done) !== null).toBe(true)
      expect(screen.queryByText('Pintar') === null).toBe(true)
      expect(screen.queryByText('Animar') === null).toBe(true)
      expect(
        within(rail())
          .getAllByRole('button')
          .map((b) => b.textContent),
      ).toEqual(['Bloco', 'Bola', 'Tubo', 'Cone', 'Telhado', 'Rampa', 'Anel'])
      // A mesa presa com as casas.
      expect(f.probe.ports[0]!.turntable).toEqual([0])
      expect(f.probe.ports[0]!.groundLabels).toBe(true)
    } finally {
      f.close()
    }
  })

  test('a peça nova vem com nome de fábrica e o campo do nome aberto; o nome digitado fica', async () => {
    const f = mount()
    lastEditor = f.editor
    try {
      fireEvent.click(within(rail()).getByRole('button', { name: 'Bloco' }))
      const field = await screen.findByRole('textbox', { name: c.side.nameLabel })
      expect(meshes(f.editor)[0]!.name).toBe('Bloco 1')
      expect(phrase()).toBe(c.say.added('Bloco', 'a casa C3'))
      fireEvent.change(field, { target: { value: 'Pilar' } })
      fireEvent.click(button(c.side.ok))
      await waitFor(() => expect(meshes(f.editor)[0]!.name).toBe('Pilar'))
      expect(phrase()).toBe(c.say.renamed('Pilar'))
      // O lápis abre o nome de novo; um nome de fábrica ganha o lembrete.
      fireEvent.click(button(c.side.rename))
      fireEvent.change(screen.getByRole('textbox', { name: c.side.nameLabel }), {
        target: { value: 'Bloco 7' },
      })
      fireEvent.click(button(c.side.ok))
      await waitFor(() => expect(meshes(f.editor)[0]!.name).toBe('Bloco 7'))
      expect(phrase()).toBe(c.say.factoryName('Bloco 7'))
      // Pôr a peça e cada nome: um desfazer cada.
      expect(undoCount(f.editor)).toBe(3)
    } finally {
      f.close()
    }
  })

  test('Olhar prende as peças com a mesa presa nas quatro paradas; Mexer volta para a parada 0', async () => {
    const f = mount()
    lastEditor = f.editor
    try {
      await addPiece('Bloco', 'Pilar')
      const port = f.probe.ports[0]!
      expect(screen.queryByRole('button', { name: c.look.turn }) === null).toBe(true)
      fireEvent.click(button(c.look.look))
      expect(phrase()).toBe(c.say.toLook)
      expect(screen.getByText(c.look.looking) !== null).toBe(true)
      // A mesa continua presa, com as casas.
      expect(port.turntable).toEqual([0])
      expect(port.groundLabels).toBe(true)
      // Peças paradas: a coluna fora do toque, o trilho explica, o arrasto não começa.
      expect(document.querySelector('.kz-pedaco[data-locked]') !== null).toBe(true)
      fireEvent.click(within(rail()).getByRole('button', { name: 'Bola' }))
      expect(meshes(f.editor)).toHaveLength(1)
      expect(phrase()).toBe(c.say.lookRail)
      let began = true
      act(() => {
        began = port.callbacks.transform!.begin()
      })
      expect(began).toBe(false)
      // Girar a mesa só no Olhar da Mesa: de parada em parada, dando a volta.
      for (const next of [1, 2, 3, 0] as const) {
        fireEvent.click(button(c.look.turn))
        await waitFor(() => expect(port.turntable.at(-1)).toBe(next))
      }
      expect(phrase()).toBe(c.say.turned)
      fireEvent.click(button(c.look.turn))
      await waitFor(() => expect(port.turntable.at(-1)).toBe(1))
      // Frente olha a mesa presa reto, também no Olhar.
      fireEvent.click(button('Frente'))
      await waitFor(() => expect(port.views.at(-1)).toBe('front'))
      expect(screen.queryByRole('button', { name: c.look.turn }) === null).toBe(true)
      fireEvent.click(button(c.look.move))
      expect(phrase()).toBe(c.say.toMove)
      // No Mexer as vistas também valem; Mesa volta para a diagonal na parada 0.
      fireEvent.click(button('Cima'))
      await waitFor(() => expect(port.views.at(-1)).toBe('top'))
      fireEvent.click(button('Mesa'))
      await waitFor(() => expect(port.turntable.at(-1)).toBe(0))
      expect(port.groundLabels).toBe(true)
      // A mesa nunca é solta no Construtor.
      expect(port.turntable.includes(null)).toBe(false)
      expect(undoCount(f.editor)).toBe(2)
    } finally {
      f.close()
    }
  })

  test('Mover pelo mapa das casas: assenta e diz as casas, um desfazer', async () => {
    const f = mount()
    lastEditor = f.editor
    try {
      await addPiece('Bloco', 'Pilar')
      const id = meshes(f.editor)[0]!.id
      const map = screen.getByRole('group', { name: c.side.mapLabel })
      expect(within(map).getAllByRole('button')).toHaveLength(25)
      expect(button('Casa C3, ocupada agora').getAttribute('aria-pressed')).toBe('true')
      fireEvent.click(button('Casa B2'))
      await waitFor(() => expect(place(f.editor, id).bounds.min[0]).toBeCloseTo(-3, 9))
      expect(place(f.editor, id).bounds.min[2]).toBeCloseTo(-3, 9)
      expect(phrase()).toBe('O pilar foi para a casa B2. Ficou no chão.')
      // Em cima de outra peça, ela sobe e a frase diz em cima de quem.
      await addPiece('Bloco', 'Base')
      const base = meshes(f.editor)[1]!.id
      fireEvent.click(button('Casa D4'))
      await waitFor(() => expect(place(f.editor, base).bounds.min[0]).toBeCloseTo(1, 9))
      fireEvent.click(button('Casa B2'))
      await waitFor(() => expect(place(f.editor, base).bounds.min[1]).toBeCloseTo(2, 9))
      expect(phrase()).toBe('A base foi para a casa B2. Ficou em cima do pilar.')
      // Na borda a mesa cresce uma volta de casas (como no Explorador): os nomes acompanham.
      fireEvent.click(button(c.side.parts(2)))
      fireEvent.click(button('Pilar'))
      fireEvent.click(button('Casa E5'))
      await waitFor(() => expect(place(f.editor, id).bounds.min[0]).toBeCloseTo(3, 9))
      expect(phrase()).toBe('O pilar foi para a casa F6. Ficou no chão.')
      expect(
        within(screen.getByRole('group', { name: c.side.mapLabel })).getAllByRole('button'),
      ).toHaveLength(49)
      // Pilar (peça + nome + 2 movers) e Base (peça + nome + 2 movers).
      expect(undoCount(f.editor)).toBe(8)
    } finally {
      f.close()
    }
  })

  test('Tamanho por lado em meios blocos, e o ×2 e o ÷2 com o Prever e as recusas', async () => {
    const f = mount()
    lastEditor = f.editor
    try {
      await addPiece('Bloco', 'Tábua')
      const id = meshes(f.editor)[0]!.id
      fireEvent.click(button(c.side.way.tamanho))
      fireEvent.click(button('Mais comprimento'))
      await waitFor(() => expect(size(f.editor, id, 0)).toBeCloseTo(3, 9))
      expect(phrase()).toBe('Ficou mais comprida: 1½ blocos. A casa é a mesma?')
      fireEvent.click(button('Menos altura'))
      await waitFor(() => expect(size(f.editor, id, 1)).toBeCloseTo(1, 9))
      fireEvent.click(button('Menos altura'))
      expect(phrase()).toBe(c.say.sizeMin)
      expect(size(f.editor, id, 1)).toBeCloseTo(1, 9)
      // ÷2 recusa o que ficaria menor que meio bloco.
      fireEvent.click(button(c.side.halve))
      expect(phrase()).toBe(c.say.tooSmall)
      // ×2 pergunta antes (o Prever começa ligado).
      fireEvent.click(button(c.side.double))
      const card = screen.getByRole('group', { name: c.predict.region })
      expect(card.textContent).toContain('Dobrando tudo, a tábua ainda cabe na mesa de 5 casas?')
      expect(size(f.editor, id, 0)).toBeCloseTo(3, 9)
      fireEvent.click(within(card).getByRole('button', { name: c.predict.fits }))
      await waitFor(() => expect(size(f.editor, id, 0)).toBeCloseTo(6, 9))
      expect(phrase()).toBe(`Você previu certo! ${c.predict.doubleFits}`)
      expect(place(f.editor, id).bounds.min[1]).toBeCloseTo(0, 9)
      // Mais uma vez não cabe: errar a previsão não muda nada.
      fireEvent.click(button(c.side.double))
      fireEvent.click(button(c.predict.fits))
      expect(phrase()).toBe(
        `Você disse "${c.predict.fits}". Não coube: ficaria com 6 casas de comprimento. Olhe de Cima para conferir.`,
      )
      expect(size(f.editor, id, 0)).toBeCloseTo(6, 9)
      // Peça + nome + 2 lados + ×2.
      expect(undoCount(f.editor)).toBe(5)
    } finally {
      f.close()
    }
  })

  test('Girar ¼ e ⅛ com o Prever; dois ⅛ voltam a encaixar nas casas; sem Prever gira direto', async () => {
    const f = mount()
    lastEditor = f.editor
    try {
      await addPiece('Bloco', 'Tábua')
      const id = meshes(f.editor)[0]!.id
      fireEvent.click(button(c.side.way.tamanho))
      fireEvent.click(button('Mais comprimento'))
      fireEvent.click(button('Mais comprimento'))
      await waitFor(() => expect(size(f.editor, id, 0)).toBeCloseTo(4, 9))
      fireEvent.click(button(c.side.way.girar))
      // A setinha amarela da frente aparece no Girar, no topo da peça, apontando o comprimento.
      const port = f.probe.ports[0]!
      await waitFor(() => expect(port.referenceGuide?.frente?.dir).toEqual([1, 0]))
      expect(port.referenceGuide!.frente!.at[1]).toBeCloseTo(2, 9)
      fireEvent.click(button(c.side.spins.quarterLeft))
      const card = screen.getByRole('group', { name: c.predict.region })
      expect(card.textContent).toContain('Hoje a tábua está nas casas C3 a D3. Girando ¼')
      const options = within(card)
        .getAllByRole('button')
        .map((b) => b.textContent)
      expect(options).toContain(c.predict.same)
      fireEvent.click(within(card).getByRole('button', { name: c.predict.skip }))
      await waitFor(() => expect(size(f.editor, id, 2)).toBeCloseTo(4, 9))
      expect(phrase()).toContain('Da próxima vez, tente prever.')
      // ¼ para a esquerda: a frente passa a apontar para o fundo (−z).
      await waitFor(() => expect(port.referenceGuide?.frente?.dir[1]).toBeCloseTo(-1, 9))
      // Girada ¼ ela fica nas casas: o canto numa linha (ímpar) da mesa.
      const b = place(f.editor, id).bounds
      expect(Math.abs(b.min[0] % 2)).toBeCloseTo(1, 9)
      expect(Math.abs(b.min[2] % 2)).toBeCloseTo(1, 9)
      // Sem o Prever (Apoios), gira direto.
      fireEvent.click(button(c.bar.supports))
      fireEvent.click(screen.getByRole('switch', { name: new RegExp(c.supports.predict) }))
      fireEvent.click(button(c.supports.close))
      fireEvent.click(button(c.side.spins.eighthRight))
      await waitFor(() => expect(construtorAlinhada(doc(f.editor), [id])).toBe(false))
      expect(screen.queryByRole('group', { name: c.predict.region }) === null).toBe(true)
      // Virada ⅛, o Tamanho por lado recusa.
      fireEvent.click(button(c.side.way.tamanho))
      fireEvent.click(button('Mais altura'))
      expect(phrase()).toBe(c.say.sizeTurned)
      fireEvent.click(button(c.side.way.girar))
      fireEvent.click(button(c.side.spins.eighthRight))
      await waitFor(() => expect(construtorAlinhada(doc(f.editor), [id])).toBe(true))
      const back = place(f.editor, id).bounds
      expect(Math.abs(back.min[0] % 2)).toBeCloseTo(1, 9)
      expect(back.min[1]).toBeCloseTo(0, 9)
      // Peça + nome + 2 lados + 3 giros.
      expect(undoCount(f.editor)).toBe(7)
    } finally {
      f.close()
    }
  })

  test('Partes: grupo, olho e cadeado; a peça travada não muda', async () => {
    const f = mount()
    lastEditor = f.editor
    try {
      await addPiece('Bloco', 'Pilar')
      const pilar = meshes(f.editor)[0]!.id
      fireEvent.click(button(c.side.groupNew))
      await waitFor(() =>
        expect(doc(f.editor).nodes.some((node) => node.kind === 'group')).toBe(true),
      )
      const group = doc(f.editor).nodes.find((node) => node.kind === 'group')!
      expect(group.name).toBe('Grupo 1')
      // A peça no grupo: "Só o pilar" ou "O grupo 1"; o grupo mexe junto.
      const target = screen.getByRole('group', { name: c.side.target })
      expect(
        within(target)
          .getAllByRole('button')
          .map((b) => b.textContent),
      ).toEqual(['Só o pilar', 'O grupo 1'])
      fireEvent.click(within(target).getByRole('button', { name: 'O grupo 1' }))
      expect(phrase()).toBe('Agora o grupo 1 mexe junto, com todas as peças.')
      fireEvent.click(button('Casa D4'))
      await waitFor(() => expect(place(f.editor, pilar).bounds.min[0]).toBeCloseTo(1, 9))
      expect(phrase()).toBe('O grupo 1 foi para a casa D4.')
      fireEvent.click(within(target).getByRole('button', { name: 'Só o pilar' }))
      fireEvent.click(button(c.side.groupOut))
      await waitFor(() =>
        expect(doc(f.editor).nodes.some((node) => node.kind === 'group')).toBe(false),
      )
      expect(phrase()).toBe('O pilar saiu do grupo. Agora mexe sozinho.')

      fireEvent.click(button(c.side.parts(1)))
      fireEvent.click(button(c.side.hide('Pilar')))
      await waitFor(() => expect(meshes(f.editor)[0]!.hidden).toBe(true))
      expect(phrase()).toBe('O pilar sumiu da vista. Continua no modelo.')
      fireEvent.click(button(c.side.show('Pilar')))
      fireEvent.click(button(c.side.lock('Pilar')))
      await waitFor(() => expect(meshes(f.editor)[0]!.locked).toBe(true))
      expect(phrase()).toBe('O pilar ficou travado: nada muda sem querer.')
      const before = doc(f.editor)
      fireEvent.click(button('Pilar'))
      fireEvent.click(button('Casa A1'))
      expect(phrase()).toBe('O pilar está travado. Destrave em Partes para mudar.')
      expect(doc(f.editor)).toBe(before)
    } finally {
      f.close()
    }
  })

  test('Boneco e Medir: o guia do palco, as frases e nada no documento', async () => {
    const f = mount()
    lastEditor = f.editor
    try {
      await addPiece('Bloco', 'Pilar')
      const pilar = meshes(f.editor)[0]!.id
      fireEvent.click(button('Casa B3'))
      await addPiece('Bloco', 'Torre')
      const torre = meshes(f.editor)[1]!.id
      await waitFor(() => expect(place(f.editor, torre).bounds.min[1]).toBeCloseTo(2, 9))
      fireEvent.click(button('Casa D3'))
      await waitFor(() => expect(place(f.editor, torre).bounds.min[1]).toBeCloseTo(0, 9))
      const port = f.probe.ports[0]!
      const before = doc(f.editor)
      // Medir: com o pilar escolhido, tocar na torre conta as casas e desenha a linha.
      act(() => port.callbacks.select(pilar, false))
      fireEvent.click(button(c.stage.measure))
      expect(phrase()).toBe(c.say.measure('Pilar'))
      act(() => port.callbacks.select(torre, false))
      await waitFor(() => expect(port.referenceGuide?.medida !== null).toBe(true))
      expect(phrase()).toBe(
        'Entre o pilar e a torre cabe 1 casa, de lado. Ligue o Boneco para comparar.',
      )
      expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Pilar')
      // Boneco: 2 blocos numa casa, escolhido para o mapa; sobe no que está embaixo.
      fireEvent.click(button(c.stage.boneco))
      await waitFor(() => expect(port.referenceGuide?.boneco !== null).toBe(true))
      expect(port.referenceGuide!.boneco!.max[1] - port.referenceGuide!.boneco!.min[1]).toBe(4)
      expect(phrase()).toBe(c.say.boneco)
      // O boneco começa na casa A5 (o mapa marca a casa dele).
      expect(button('Casa A5, ocupada agora').getAttribute('aria-pressed')).toBe('true')
      fireEvent.click(button('Casa D3'))
      await waitFor(() => expect(port.referenceGuide?.boneco?.min[1]).toBe(2))
      expect(phrase()).toBe(c.say.bonecoUp('a casa D3'))
      fireEvent.click(button('Casa C3'))
      await waitFor(() => expect(port.referenceGuide?.boneco?.min[1]).toBe(0))
      expect(phrase()).toBe(c.say.bonecoMoved('a casa C3'))
      // O boneco e o Medir nunca entram no documento.
      expect(doc(f.editor)).toBe(before)
      fireEvent.click(button(c.stage.boneco))
      fireEvent.click(button(c.stage.measure))
      await waitFor(() =>
        expect(port.referenceGuide).toEqual({ boneco: null, medida: null, frente: null }),
      )
    } finally {
      f.close()
    }
  })

  test('2 vistas: o desenho de cima ao lado do 3D, ao vivo', async () => {
    const f = mount()
    lastEditor = f.editor
    try {
      await addPiece('Bloco', 'Pilar')
      fireEvent.click(button(c.stage.two))
      const map = screen.getByRole('img', { name: c.stage.map.top })
      expect(map.querySelectorAll('[data-peca]').length).toBe(1)
      await addPiece('Bola', 'Pedra')
      await waitFor(() => expect(map.querySelectorAll('[data-peca]').length).toBe(2))
      expect(map.querySelectorAll('ellipse[data-peca]').length).toBe(1)
      // Com o 3D de cima, o desenho mostra a frente.
      fireEvent.click(button('Cima'))
      expect(screen.getByRole('img', { name: c.stage.map.front }) !== null).toBe(true)
      fireEvent.click(button(c.stage.two))
      expect(screen.queryByRole('img', { name: c.stage.map.front }) === null).toBe(true)
    } finally {
      f.close()
    }
  })

  test('Versões: guardar, voltar a uma (guardando antes) e a imagem para mostrar', async () => {
    const f = mount()
    lastEditor = f.editor
    try {
      await addPiece('Bloco', 'Pilar')
      fireEvent.click(button(c.bar.versions))
      const dialog = screen.getByRole('complementary', { name: c.versions.title })
      expect(dialog.textContent).toContain('0 de 12')
      fireEvent.click(within(dialog).getByRole('button', { name: c.versions.save }))
      expect(phrase()).toBe(c.say.version.noName)
      fireEvent.change(within(dialog).getByRole('textbox', { name: c.versions.nameLabel }), {
        target: { value: 'Só o pilar' },
      })
      fireEvent.click(within(dialog).getByRole('button', { name: c.versions.save }))
      await waitFor(() => expect(doc(f.editor).versions).toHaveLength(1))
      expect(phrase()).toBe(c.say.version.saved('Só o pilar'))
      expect(dialog.textContent).toContain('1 de 12')
      fireEvent.click(button(c.bar.versions))
      await addPiece('Bola', 'Pedra')
      expect(meshes(f.editor)).toHaveLength(2)
      fireEvent.click(button(c.bar.versions))
      fireEvent.click(button(c.versions.backLabel('Só o pilar')))
      await waitFor(() => expect(meshes(f.editor)).toHaveLength(1))
      expect(doc(f.editor).versions?.map((v) => v.name)).toEqual([
        'Só o pilar',
        'Antes de voltar a Só o pilar',
      ])
      expect(phrase()).toBe(c.say.version.back('Só o pilar'))
      fireEvent.click(button(c.bar.versions))
      fireEvent.click(button(c.versions.image))
      expect(f.probe.ports[0]!.captures).toHaveLength(1)
    } finally {
      f.close()
    }
  })

  test('Plano: a lista da criança, Fazer, Fazendo e Feito, guardada no aparelho', async () => {
    const f = mount()
    try {
      fireEvent.click(button(c.bar.plan))
      const dialog = screen.getByRole('complementary', { name: c.plan.title('Ponte da fase 2') })
      fireEvent.change(within(dialog).getByRole('textbox', { name: c.plan.newLabel }), {
        target: { value: 'Os dois pilares' },
      })
      fireEvent.click(within(dialog).getByRole('button', { name: c.plan.add }))
      const item = () =>
        within(dialog)
          .getByRole('button', { name: /^Os dois pilares:/ })
          .getAttribute('aria-label')
      expect(item()).toBe(c.plan.item('Os dois pilares', 'Fazer', 'fazendo'))
      fireEvent.click(within(dialog).getByRole('button', { name: /^Os dois pilares:/ }))
      expect(item()).toBe(c.plan.item('Os dois pilares', 'Fazendo', 'feito'))
      expect(phrase()).toBe(c.say.plan.doing('Os dois pilares'))
      const saved = JSON.parse(localStorage.getItem(`sz:molda:plano:${doc(f.editor).id}`)!)
      expect(saved).toEqual([expect.objectContaining({ nome: 'Os dois pilares', coluna: 1 })])
    } finally {
      f.close()
    }
  })

  test('Plano com as partes da missão do Pensa (adapter `planParts`)', async () => {
    const f = mount({ planParts: [{ id: 'm1', name: 'A ponte' }] })
    try {
      fireEvent.click(button(c.bar.plan))
      const dialog = screen.getByRole('complementary', { name: c.plan.title('Ponte da fase 2') })
      expect(dialog.textContent).toContain(c.plan.fromPensa)
      expect(within(dialog).queryByRole('textbox') === null).toBe(true)
      expect(within(dialog).getByRole('button', { name: /^A ponte:/ }) !== null).toBe(true)
    } finally {
      f.close()
    }
  })

  test('Conferir mede sozinho: flutuando, vistas, nomes, boneco e versão de hoje', async () => {
    const f = mount()
    lastEditor = f.editor
    try {
      await addPiece('Bloco')
      fireEvent.click(button(c.bar.check))
      const dialog = screen.getByRole('complementary', { name: c.check.title('Ponte da fase 2') })
      const states = () =>
        [...dialog.querySelectorAll('[data-check]')].map(
          (item) => `${item.getAttribute('data-check')}:${item.hasAttribute('data-ok')}`,
        )
      expect(states()).toEqual([
        'flutuando:true',
        'vistas:false',
        'nomes:false',
        'boneco:false',
        'versao:false',
      ])
      expect(phrase()).toBe(c.say.check)
      expect(dialog.textContent).toContain(c.check.left(4, 5))
      fireEvent.click(button(c.side.rename))
      fireEvent.change(screen.getByRole('textbox', { name: c.side.nameLabel }), {
        target: { value: 'Degrau' },
      })
      fireEvent.click(button(c.side.ok))
      for (const name of ['Frente', 'Lado', 'Cima']) fireEvent.click(button(name))
      fireEvent.click(button(c.stage.boneco))
      fireEvent.click(button(c.bar.versions))
      fireEvent.change(screen.getByRole('textbox', { name: c.versions.nameLabel }), {
        target: { value: 'Primeira' },
      })
      fireEvent.click(button(c.versions.save))
      await waitFor(() => expect(doc(f.editor).versions).toHaveLength(1))
      fireEvent.click(button(c.bar.check))
      const again = screen.getByRole('complementary', {
        name: c.check.title('Ponte da fase 2'),
      })
      expect(again.textContent).toContain(c.check.all)
    } finally {
      f.close()
    }
  })

  test('o Ouvir da plataforma só recebe frase sem texto da criança', async () => {
    const heard: string[] = []
    const f = mount({
      listen: ({ textos }) => {
        heard.push(...textos)
        return <button type="button">Ouvir</button>
      },
    })
    lastEditor = f.editor
    try {
      await addPiece('Bloco', 'Tábua')
      expect(phrase()).toBe(c.say.renamed('Tábua'))
      expect(heard).toContain(c.say.hint)
      expect(heard.includes(c.say.renamed('Tábua'))).toBe(false)
    } finally {
      f.close()
    }
  })
})

describe('Molda do Construtor: quem escolhe a oficina', () => {
  for (const [band, exitable, on, screenName] of [
    ['construtor', true, true, 'construtor'],
    ['construtor', true, false, 'comum'],
    ['construtor', false, true, 'comum'],
    ['inventor', true, true, 'comum'],
  ] as const) {
    test(`${band}${exitable ? '' : ' no bloco de aula'}${on ? '' : ' no passo A'}: oficina ${screenName}`, async () => {
      CONSTRUTOR_FORMATO.grava = on
      const db = await nativeDatabase({ name: `construtor-host-${band}-${exitable}-${on}` })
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
        expect(document.querySelector('[data-mld-faixa="construtor"]') !== null).toBe(
          screenName === 'construtor',
        )
        expect(screen.queryByRole('navigation', { name: fcopy.rail }) !== null).toBe(
          screenName === 'construtor',
        )
      } finally {
        view.unmount()
      }
    })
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

describe('Molda do Construtor no bloco de aula (FAIXA_NA_AULA)', () => {
  test('interruptor desligado: o bloco segue na oficina comum', async () => {
    CONSTRUTOR_FORMATO.grava = true
    const f = await abrirNaAula({ band: 'construtor', liga: false })
    try {
      expect(document.querySelector('[data-mld-faixa="construtor"]')).toBeNull()
    } finally {
      f.close()
    }
  })

  test('ligado: a tela do Construtor sem Voltar, com o Conferir e o "Pronto!" que envia', async () => {
    CONSTRUTOR_FORMATO.grava = true
    const f = await abrirNaAula({ band: 'construtor', liga: true })
    try {
      expect(document.querySelector('[data-mld-faixa="construtor"]') !== null).toBe(true)
      expect(screen.queryByRole('button', { name: fcopy.bar.back })).toBeNull()
      expect(screen.getByRole('button', { name: c.bar.check })).toBeTruthy()
      fireEvent.click(screen.getByRole('button', { name: fcopy.bar.done }))
      const festa = await screen.findByRole('dialog', { name: fcopy.party.title })
      expect(f.envios).toEqual([1])
      expect(within(festa).queryByRole('button', { name: fcopy.party.gallery })).toBeNull()
    } finally {
      f.close()
    }
  })

  test('sem `files.export` as Versões não baixam arquivo nem imagem', async () => {
    CONSTRUTOR_FORMATO.grava = true
    const f = await abrirNaAula({
      band: 'construtor',
      liga: true,
      allow: ['model.pieces', 'model.finish'],
    })
    try {
      fireEvent.click(screen.getByRole('button', { name: c.bar.versions }))
      expect(screen.queryByRole('button', { name: c.versions.file })).toBeNull()
      expect(screen.queryByRole('button', { name: c.versions.image })).toBeNull()
    } finally {
      f.close()
    }
  })
})

describe('Molda do Construtor no bloco de aula: peças trancadas somem da coluna', () => {
  function mountAula(allow: readonly string[]) {
    const editor = createDocumentEditorStore({
      asset: addScenePrimitiveStacked(
        createSceneProject({ kind: 'empty', name: 'Cena' }),
        'box',
        'Bloco 1',
        [],
      ),
      sizeOf: structuredBytes,
      persistence: { save: async () => {} },
      autosaveMs: 60_000,
    })
    const probe = sceneViewportProbe()
    const view = render(
      <CreatorPresentationProvider value={creatorPedagogicalPresentation('molda', 'construtor')}>
        <MoldaToolAccessProvider access={{ allow }}>
          <MoldaFaixaNaAulaProvider aoTerminar={async () => true}>
            <FaiscaSceneWorkshop
              band="construtor"
              editor={editor}
              viewportFactory={probe.factory}
            />
          </MoldaFaixaNaAulaProvider>
        </MoldaToolAccessProvider>
      </CreatorPresentationProvider>,
    )
    const id = editor.getState().content.nodes.find((node) => node.kind === 'mesh')!.id
    return {
      escolher: () => act(() => probe.ports[0]!.callbacks.select(id, false)),
      probe,
      close: () => {
        view.unmount()
        editor.getState().dispose()
      },
    }
  }
  const jeitos = () =>
    screen.queryByRole('group', { name: c.side.ways })
      ? within(screen.getByRole('group', { name: c.side.ways }))
          .getAllByRole('button')
          .map((b) => b.textContent)
      : []

  test('só cor liberada: só o jeito Cor, sem Copiar nem Tirar', async () => {
    const f = mountAula(['model.finish'])
    try {
      await waitFor(() => expect(f.probe.ports.length).toBe(1))
      f.escolher()
      expect(jeitos()).toEqual([c.side.way.cor])
      expect(screen.queryByRole('group', { name: c.side.colors }) !== null).toBe(true)
      expect(screen.queryByRole('button', { name: c.side.copy })).toBeNull()
      expect(screen.queryByRole('button', { name: c.side.remove })).toBeNull()
    } finally {
      f.close()
    }
  })

  test('só peças liberadas: Mover, Tamanho e Girar, sem Cor', async () => {
    const f = mountAula(['model.pieces'])
    try {
      await waitFor(() => expect(f.probe.ports.length).toBe(1))
      f.escolher()
      expect(jeitos()).toEqual([c.side.way.mover, c.side.way.tamanho, c.side.way.girar])
      expect(screen.queryByRole('button', { name: c.side.remove }) !== null).toBe(true)
    } finally {
      f.close()
    }
  })
})
