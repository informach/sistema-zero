import { afterEach, beforeEach, describe, expect, it, mock } from 'bun:test'
import type { EditorFrameInfo } from '@sistemazero/ui/editor-frame'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { createEmptyProject } from '#core'
import { StudioStoresContext } from '../../../state/storesContext'
import { createStudioStores } from '../../../state/studioStores'
import { STANDALONE_CONFIG, StudioConfigProvider } from '../../../studio/config'
import { type StudioHostChrome, StudioHostChromeProvider } from '../../../studio/host-chrome'
import { type StudioLayout, StudioLayoutProvider } from '../../../studio/layoutContext'
import { Topbar } from '../Topbar'
import { StudioFrameFooter } from './StudioFrameFooter'
import { frameSaveState } from './useStudioFrame'

/**
 * A moldura do Família no Estúdio (17/12/2026): com `frame` no chrome, o cabeçalho marinho, a
 * barra branca e o rodapé de `@sistemazero/ui/editor-frame` tomam o lugar da `.sz-bar`; sem
 * `frame`, a barra de sempre. happy-dom não faz layout: trava-se a estrutura, os nomes e as ações.
 */
const FRAME: EditorFrameInfo = {
  tool: 'estudio',
  tools: [
    {
      key: 'pensa',
      nome: 'Pensa',
      href: '/pensa',
      descricao: 'Ideias e planos',
      colecao: 'Meus planos',
      acao: { nome: 'Montar plano de jogo', icone: 'plano' },
    },
    {
      key: 'estudio',
      nome: 'Estúdio',
      href: '/estudio',
      descricao: 'Jogos',
      colecao: 'Meus jogos',
      acao: { nome: 'Testar jogo', icone: 'jogar' },
    },
  ],
}

const layoutFor = (width: number): StudioLayout => ({
  width,
  isNarrow: width < 1024,
  isCompact: width < 440,
})

function chrome(frame: EditorFrameInfo | null): StudioHostChrome {
  return {
    menu: null,
    status: null,
    back: { label: 'Voltar para Criar', href: '/criar', onNavigate: () => {} },
    account: { label: 'Guardado na sua conta' },
    frame,
  }
}

function fakeHistory() {
  return {
    undo: mock(() => {}),
    redo: mock(() => {}),
    canUndo: () => true,
    canRedo: () => false,
    subscribe: () => () => {},
  }
}

function mountEditor(
  frame: EditorFrameInfo | null,
  { width = 1440, preview = true }: { width?: number; preview?: boolean } = {},
) {
  const stores = createStudioStores({ persistence: 'none' })
  const project = createEmptyProject('01J00000000000000000000FAM', 'Meu jogo de plataforma')
  stores.project.setState({ project, isDirty: false, saveError: null })
  const onExit = mock(() => {})
  const view = render(
    <StudioStoresContext.Provider value={stores}>
      <StudioConfigProvider value={{ ...STANDALONE_CONFIG, preview }}>
        <StudioLayoutProvider value={layoutFor(width)}>
          <StudioHostChromeProvider value={chrome(frame)}>
            <Topbar onExit={onExit} />
            {frame ? <StudioFrameFooter frame={frame} /> : null}
          </StudioHostChromeProvider>
        </StudioLayoutProvider>
      </StudioConfigProvider>
    </StudioStoresContext.Provider>,
  )
  return { stores, onExit, view }
}

beforeEach(() => {
  document.body.innerHTML = ''
})

afterEach(() => {
  cleanup()
})

describe('a moldura do Família no Estúdio', () => {
  it('o cabeçalho mostra "Estúdio", o nome do projeto e "Meus jogos" sai pelo onExit', async () => {
    const { onExit, view } = mountEditor(FRAME)
    const header = view.container.querySelector('header.sz-ed-top') as HTMLElement
    expect(header === null).toBe(false)
    expect(view.container.querySelector('.sz-bar') === null).toBe(true)
    expect(within(header).getByText('Estúdio').textContent).toBe('Estúdio')
    expect(within(header).getByText('Meu jogo de plataforma').textContent).toBe(
      'Meu jogo de plataforma',
    )
    // A nuvem da conta ligada, nada pendente: o guardar em palavras.
    expect(within(header).getByText('Guardado na conta').textContent).toBe('Guardado na conta')
    // A seta de voltar é a do chrome.
    expect(
      within(header).getByRole('link', { name: 'Voltar para Criar' }).getAttribute('href'),
    ).toBe('/criar')
    fireEvent.click(within(header).getByRole('button', { name: /Meus jogos/ }))
    await waitFor(() => expect(onExit.mock.calls.length).toBe(1))
  })

  it('o lápis do título renomeia o projeto (a mesma ação do campo de sempre)', () => {
    const { stores, view } = mountEditor(FRAME)
    const header = view.container.querySelector('header.sz-ed-top') as HTMLElement
    fireEvent.click(within(header).getByRole('button', { name: 'Mudar o nome' }))
    const field = within(header).getByLabelText('Nome do projeto') as HTMLInputElement
    fireEvent.change(field, { target: { value: 'Pulo do sapo' } })
    fireEvent.submit(field.closest('form') as HTMLFormElement)
    expect(stores.project.getState().project?.name).toBe('Pulo do sapo')
  })

  it('a barra branca tem os comandos e Desfazer e Refazer no fim; os modos vão ao rodapé', () => {
    const { stores, view } = mountEditor(FRAME)
    act(() => {
      stores.editorHistory.register('blocks', fakeHistory())
    })
    const bar = screen.getByRole('group', { name: 'Comandos do Estúdio' })
    const end = bar.querySelector('.sz-ed-bar__end') as HTMLElement
    expect(end === null).toBe(false)
    const nomes = within(end)
      .getAllByRole('button')
      .map((button) => button.getAttribute('aria-label'))
    expect(nomes).toEqual(['Desfazer', 'Refazer'])
    // O ⋯ continua na barra, fora do fim.
    const main = bar.querySelector('.sz-ed-bar__main') as HTMLElement
    expect(within(main).queryByRole('button', { name: 'Mais opções' }) === null).toBe(false)
    // O segmentado dos modos mora no rodapé, não na barra.
    expect(within(bar).queryByRole('button', { name: 'Blocos' }) === null).toBe(true)
    const footer = view.container.querySelector('footer.sz-ed-foot') as HTMLElement
    fireEvent.click(within(footer).getByRole('button', { name: 'Ponte' }))
    expect(stores.project.getState().project?.mode).toBe('bridge')
  })

  it('"Testar jogo" roda o jogo pelo mesmo Rodar da barra e, rodando, para o teste', () => {
    const { stores, view } = mountEditor(FRAME)
    const footer = view.container.querySelector('footer.sz-ed-foot') as HTMLElement
    // Sem prévia publicada ainda: desligado, com o motivo escrito.
    const parado = within(footer).getByRole('button', { name: 'Testar jogo' }) as HTMLButtonElement
    expect(parado.disabled).toBe(true)
    expect(within(footer).getByText('O jogo ainda está carregando.').textContent).toBeTruthy()

    const run = mock(() => {})
    const stop = mock(() => {})
    const revealStage = mock(() => {})
    act(() => {
      stores.proRun.getState().setRevealStage(revealStage)
      stores.proRun
        .getState()
        .publish({ phase: 'idle', canRun: true, canStop: false }, { run, stop })
    })
    const testar = within(footer).getByRole('button', { name: 'Testar jogo' }) as HTMLButtonElement
    expect(testar.disabled).toBe(false)
    fireEvent.click(testar)
    expect(run.mock.calls.length).toBe(1)
    expect(revealStage.mock.calls.length).toBe(1)

    act(() => {
      stores.proRun
        .getState()
        .publish({ phase: 'running', canRun: true, canStop: true }, { run, stop })
    })
    // Rodando, a ação continua "Testar jogo" e testa de novo do começo (o Parar é da barra).
    fireEvent.click(within(footer).getByRole('button', { name: 'Testar jogo' }))
    expect(run.mock.calls.length).toBe(2)
    expect(stop.mock.calls.length).toBe(0)
    // O Rodar de novo e o Parar da barra continuam lá.
    const bar = screen.getByRole('group', { name: 'Comandos do Estúdio' })
    expect(bar.querySelector('[data-live-target="studio-stop"]') === null).toBe(false)
  })

  it('sem prévia no editor, "Testar jogo" fica desligado e diz por quê', () => {
    const { view } = mountEditor(FRAME, { preview: false })
    const footer = view.container.querySelector('footer.sz-ed-foot') as HTMLElement
    const testar = within(footer).getByRole('button', { name: 'Testar jogo' }) as HTMLButtonElement
    expect(testar.disabled).toBe(true)
    const hint = within(footer).getByText('O teste do jogo está desligado neste editor.')
    // O motivo é a descrição do botão, não só um texto solto ao lado.
    expect(testar.getAttribute('aria-describedby') === hint.id).toBe(true)
  })

  it('na Faísca a moldura não vale: a barra é a do design system', () => {
    const stores = createStudioStores({ persistence: 'none' })
    stores.project.setState({
      project: createEmptyProject('01J00000000000000000000FAI', 'Meu jogo'),
      isDirty: false,
      saveError: null,
    })
    const view = render(
      <StudioStoresContext.Provider value={stores}>
        <StudioConfigProvider value={{ ...STANDALONE_CONFIG, faisca: true }}>
          <StudioLayoutProvider value={layoutFor(1440)}>
            <StudioHostChromeProvider value={chrome(FRAME)}>
              <Topbar onExit={() => {}} />
            </StudioHostChromeProvider>
          </StudioLayoutProvider>
        </StudioConfigProvider>
      </StudioStoresContext.Provider>,
    )
    expect(view.container.querySelector('.kz-editor') === null).toBe(false)
    expect(view.container.querySelector('.sz-ed-top') === null).toBe(true)
  })
})

describe('sem a moldura', () => {
  it('a barra de sempre (.sz-bar) e nada da moldura', () => {
    const { view } = mountEditor(null)
    expect(view.container.querySelector('header.sz-bar') === null).toBe(false)
    expect(view.container.querySelector('.sz-ed-top, .sz-ed-bar, .sz-ed-foot') === null).toBe(true)
    // O nome e os modos onde sempre estiveram.
    const header = view.container.querySelector('header.sz-bar') as HTMLElement
    expect(within(header).getByText('Meu jogo de plataforma').textContent).toBe(
      'Meu jogo de plataforma',
    )
    expect(within(header).queryByRole('button', { name: 'Blocos' }) === null).toBe(false)
  })
})

describe('frameSaveState: o guardar sempre em palavras', () => {
  const base = { saveError: null, isDirty: false, saving: false, hostStatus: null, account: false }
  it('cada estado tem a frase dele', () => {
    expect(frameSaveState({ ...base, saveError: 'quota' })).toEqual({
      state: 'failed',
      text: 'Não deu para guardar',
    })
    expect(frameSaveState({ ...base, saving: true }).text).toBe('Guardando…')
    expect(frameSaveState({ ...base, isDirty: true }).text).toBe('Alteração ainda não guardada')
    expect(frameSaveState(base)).toEqual({ state: 'local', text: 'Guardado neste aparelho' })
    expect(frameSaveState({ ...base, account: true }).text).toBe('Guardado na conta')
    expect(
      frameSaveState({
        ...base,
        hostStatus: { tone: 'muted', icon: 'upload', label: 'Guardando…', text: 'Guardando…' },
      }).state,
    ).toBe('saving')
    expect(
      frameSaveState({
        ...base,
        account: true,
        hostStatus: { tone: 'warn', icon: 'offline', label: 'Sem internet', text: 'Sem internet' },
      }).state,
    ).toBe('local')
  })
  it('nenhuma frase diz "Salvo" (o smoke procura esse texto estrito)', () => {
    const textos = [
      frameSaveState({ ...base, saveError: 'x' }),
      frameSaveState({ ...base, saving: true }),
      frameSaveState({ ...base, isDirty: true }),
      frameSaveState(base),
      frameSaveState({ ...base, account: true }),
    ].map((save) => save.text)
    expect(textos.some((texto) => texto.includes('Salvo'))).toBe(false)
  })
})
