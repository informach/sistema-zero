/**
 * A moldura do Família na oficina (17/12/2026): com `hostChrome.frame`, a barra do projeto vira o
 * cabeçalho marinho + a barra branca e a oficina ganha o rodapé com as vistas e o "Ver modelo"
 * (`@sistemazero/ui/editor-frame`). Sem `frame`, e no bloco de aula (sem `onExit`), a barra de
 * sempre. O céu e a textura (`EditorTopBar`) vestem o cabeçalho e a barra.
 */
import { beforeEach, describe, expect, test } from 'bun:test'
import type { EditorFrameInfo } from '@sistemazero/ui/editor-frame'
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { COPY } from '../../../core/copy'
import type { MoldaHostChrome } from '../../../core/hostChrome'
import { structuredBytes } from '../../../core/structuredBytes'
import { createSceneProject } from '../../../scene/createProject'
import type { MoldaSceneDocument } from '../../../scene/document'
import { createDocumentEditorStore } from '../../../state/editorStore'
import { createMemoryPersistence } from '../../../state/memoryPersistence'
import { resetMoldaPersistenceForTests } from '../../../state/persistence'
import { makeSky } from '../../../testing/fixtures'
import { sceneViewportProbe } from '../../../testing/sceneViewportProbe'
import { MoldaHostChromeProvider } from '../../hostChrome'
import { MoldaApp } from '../../MoldaApp'
import type { SceneExitMode } from './SceneExitControl'
import { SceneWorkshop } from './SceneWorkshop'

const FRAME: EditorFrameInfo = {
  tool: 'molda',
  tools: [
    {
      key: 'pensa',
      nome: 'Pensa',
      descricao: 'Ideias e planos',
      href: '/pensa',
      colecao: 'Meus planos',
      acao: { nome: 'Montar plano de jogo', icone: 'plano' },
    },
    {
      key: 'molda',
      nome: 'Molda',
      descricao: 'Modelos 3D',
      href: '/molda',
      colecao: 'Meus modelos',
      acao: { nome: 'Ver modelo', icone: 'olho' },
    },
  ],
}

function chrome(frame: EditorFrameInfo | null): MoldaHostChrome {
  return {
    menu: null,
    status: null,
    back: { label: 'Voltar para Criar', href: '/criar', onNavigate: () => {} },
    account: { label: 'Guardado na sua conta' },
    frame,
  }
}

function mount({
  frame = FRAME,
  exitable = true,
}: {
  frame?: EditorFrameInfo | null
  exitable?: boolean
} = {}) {
  const editor = createDocumentEditorStore<MoldaSceneDocument>({
    asset: createSceneProject({ kind: 'empty', name: 'casa-da-arvore' }),
    sizeOf: structuredBytes,
    persistence: { save: async () => {} },
    autosaveMs: 60_000,
  })
  const probe = sceneViewportProbe()
  const exits: SceneExitMode[] = []
  const view = render(
    <MoldaHostChromeProvider value={chrome(frame)}>
      <SceneWorkshop
        editor={editor}
        viewportFactory={probe.factory}
        onExit={exitable ? (mode) => exits.push(mode) : undefined}
      />
    </MoldaHostChromeProvider>,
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

describe('moldura do Família na oficina', () => {
  test('cabeçalho com Molda e o nome, Meus modelos sai para a galeria, Desfazer e Refazer no fim da barra', async () => {
    const { editor, probe, exits, close } = mount()
    try {
      await waitFor(() => expect(probe.ports.length > 0).toBe(true))
      // A barra antiga saiu inteira: nada de selo, seta ou abas duplicadas.
      expect(document.querySelector('.mld-workshop-header') === null).toBe(true)
      const header = document.querySelector<HTMLElement>('header.sz-ed-top')
      if (!header) throw new Error('sem o cabeçalho da moldura')
      const top = within(header)
      expect(top.getByRole('button', { name: 'Trocar de ferramenta. Agora: Molda' })).toBeTruthy()
      expect(top.getByText('casa-da-arvore')).toBeTruthy()
      expect(top.getByRole('link', { name: 'Voltar para Criar' }).getAttribute('href')).toBe(
        '/criar',
      )
      // Salvo com a conta ligada e a nuvem quieta = guardado na conta, sempre com palavra.
      expect(top.getByText('Guardado na conta')).toBeTruthy()

      const bar = screen.getByRole('group', { name: 'Comandos do Molda' })
      const end = bar.querySelector<HTMLElement>('.sz-ed-bar__end')
      if (!end) throw new Error('sem o fim da barra')
      expect(within(end).getByRole('button', { name: COPY.editor.undo })).toBeTruthy()
      expect(within(end).getByRole('button', { name: COPY.editor.redo })).toBeTruthy()
      expect(screen.getAllByRole('button', { name: COPY.editor.undo })).toHaveLength(1)
      // Os comandos de antes seguem na barra branca: as abas, Trazer 3D e Salvar e exportar.
      expect(within(bar).getByRole('button', { name: COPY.scene.modelMode })).toBeTruthy()
      expect(within(bar).getByText('Salvar e exportar')).toBeTruthy()

      // O lápis usa o MESMO renomear do formulário (nome normalizado, um commit).
      fireEvent.click(top.getByRole('button', { name: 'Mudar o nome' }))
      const field = top.getByRole('textbox', { name: 'Nome da criação' })
      fireEvent.change(field, { target: { value: 'Casa da Árvore 2' } })
      fireEvent.submit(field)
      expect(editor.getState().content.name).toBe('casa-da-arvore-2')

      fireEvent.click(top.getByRole('button', { name: 'Meus modelos' }))
      await waitFor(() => expect(exits.join()).toBe('saved'))
    } finally {
      close()
    }
  })

  test('Ver modelo liga o Olhar e enquadra o modelo inteiro; o mesmo botão volta a editar', async () => {
    const { probe, close } = mount()
    try {
      await waitFor(() => expect(probe.ports.length > 0).toBe(true))
      const footer = document.querySelector<HTMLElement>('footer.sz-ed-foot')
      if (!footer) throw new Error('sem o rodapé da moldura')
      const foot = within(footer)
      // As vistas moraram no rodapé pelos mesmos portais do palco.
      const views = foot.getByRole('group', { name: COPY.editor.model.viewControls })
      const look = await within(views).findByRole('button', { name: 'Olhar' })
      expect(look.getAttribute('aria-pressed')).toBe('false')
      expect(document.querySelector('.mld-stage-toolbar .mld-float.ml-auto') === null).toBe(true)

      const action = await foot.findByRole('button', { name: 'Ver modelo' })
      await waitFor(() => expect(action.hasAttribute('disabled')).toBe(false))
      act(() => {
        fireEvent.click(action)
      })
      expect(look.getAttribute('aria-pressed')).toBe('true')
      expect(probe.ports.at(-1)?.frames.at(-1)).toBe(false)

      fireEvent.click(foot.getByRole('button', { name: 'Voltar a editar' }))
      expect(look.getAttribute('aria-pressed')).toBe('false')
      expect(foot.getByRole('button', { name: 'Ver modelo' })).toBeTruthy()
    } finally {
      close()
    }
  })

  test('sem frame, a barra de sempre e as vistas no palco', async () => {
    const { probe, close } = mount({ frame: null })
    try {
      await waitFor(() => expect(probe.ports.length > 0).toBe(true))
      expect(document.querySelector('.mld-workshop-header') === null).toBe(false)
      expect(document.querySelector('.sz-ed-top, .sz-ed-bar, .sz-ed-foot') === null).toBe(true)
      expect(document.querySelector('.mld-stage-toolbar .mld-float.ml-auto') === null).toBe(false)
      expect(screen.queryByRole('button', { name: 'Ver modelo' })).toBeNull()
    } finally {
      close()
    }
  })

  test('o bloco de aula (sem saída) ignora a moldura e não quebra', async () => {
    const { probe, close } = mount({ exitable: false })
    try {
      await waitFor(() => expect(probe.ports.length > 0).toBe(true))
      expect(document.querySelector('.mld-workshop-header') === null).toBe(false)
      expect(document.querySelector('.sz-ed-top') === null).toBe(true)
    } finally {
      close()
    }
  })
})

describe('moldura do Família no céu e na textura', () => {
  beforeEach(() => {
    resetMoldaPersistenceForTests()
  })

  test('o EditorTopBar veste o cabeçalho e a barra; Meus modelos volta para a galeria', async () => {
    render(
      <MoldaHostChromeProvider value={chrome(FRAME)}>
        <MoldaApp persistence={createMemoryPersistence([makeSky()])} />
      </MoldaHostChromeProvider>,
    )
    fireEvent.click(
      await screen.findByRole('button', {
        name: COPY.a11y.assetCard('fim-de-tarde', COPY.kinds.sky.title),
      }),
    )
    const tool = await screen.findByRole('button', { name: 'Trocar de ferramenta. Agora: Molda' })
    const header = tool.closest('header')
    if (!header) throw new Error('sem o cabeçalho da moldura')
    expect(within(header).getByText('fim-de-tarde')).toBeTruthy()
    const bar = screen.getByRole('group', { name: 'Comandos do Molda' })
    const end = bar.querySelector<HTMLElement>('.sz-ed-bar__end')
    expect(end === null).toBe(false)
    expect(
      within(end as HTMLElement).getByRole('button', { name: COPY.editor.undo }) === null,
    ).toBe(false)
    expect(screen.queryByRole('button', { name: COPY.editor.backToGallery })).toBeNull()

    fireEvent.click(within(header).getByRole('button', { name: 'Meus modelos' }))
    expect(
      await screen.findByRole('button', {
        name: COPY.a11y.assetCard('fim-de-tarde', COPY.kinds.sky.title),
      }),
    ).toBeTruthy()
  })
})
