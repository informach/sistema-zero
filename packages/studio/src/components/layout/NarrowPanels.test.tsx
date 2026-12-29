import { afterAll, afterEach, beforeEach, describe, expect, it, mock } from 'bun:test'
import { act, cleanup, fireEvent, render } from '@testing-library/react'
import type { JSX } from 'react'
import type { IDEMode } from '#core'
import { createEmptyProject } from '#core'
import { resetStudioSpeechForTests, setStudioZappyVoice } from '../../core/deviceSpeech'
import { useProjectStore } from '../../state/projectStore'
import { useUIStore } from '../../state/uiStore'
import { STANDALONE_CONFIG, StudioConfigProvider } from '../../studio/config'

// bun:test NÃO isola module mocks por arquivo — captura os exports reais ANTES
// de mockar e restaura no afterAll (ver BottomPanel.test.tsx).
const realTerminal = { ...(await import('../terminal/Terminal')) }
const realConsolePanel = { ...(await import('../console/ConsolePanel')) }

mock.module('../terminal/Terminal', () => ({
  Terminal: (): JSX.Element => <div data-testid="terminal-probe">terminal</div>,
}))
mock.module('../console/ConsolePanel', () => ({
  ConsolePanel: (): JSX.Element => <div data-testid="console-probe">console</div>,
}))

afterAll(() => {
  mock.module('../terminal/Terminal', () => realTerminal)
  mock.module('../console/ConsolePanel', () => realConsolePanel)
})

// Importa DEPOIS dos mocks para que o lazy() do bottomTabs resolva os stubs.
const { NarrowPanels } = await import('./NarrowPanels')

function setProject(mode: IDEMode): void {
  useProjectStore.setState({
    project: { ...createEmptyProject('p1', 'Projeto'), mode },
    isDirty: false,
    saveError: null,
  })
}

function resetUI(): void {
  useUIStore.setState({
    bottomTab: 'console',
    consoleVisibilityOverride: null,
    showTerminal: true,
    showAI: true,
    showPreview: true,
  })
}

const oneEditor = [
  { id: 'code', label: 'Código', content: <div data-testid="ed-code">editor</div> },
]

describe('NarrowPanels', () => {
  beforeEach(() => {
    setProject('code')
    resetUI()
  })

  afterEach(() => {
    cleanup()
    useProjectStore.setState({ project: null, isDirty: false, saveError: null })
    resetUI()
  })

  it('funde editor + preview + abas inferiores numa só tira (modo code)', () => {
    const { getByRole, getAllByRole } = render(
      <NarrowPanels editorPanes={oneEditor} preview={<div data-testid="prev">preview</div>} />,
    )
    expect(getByRole('tablist')).toBeTruthy()
    const tabs = getAllByRole('tab')
    // Código + Pré-visualização + Console + Terminal (Zappy has its own panel)
    expect(tabs.length).toBe(4)
    // O editor é a aba ativa por padrão.
    expect(tabs[0]?.getAttribute('aria-selected')).toBe('true')
    expect(tabs[0]?.textContent).toContain('Código')
  })

  it('no modo blocos o Console começa oculto e Terminal/IA não aparecem', () => {
    setProject('blocks')
    const { getAllByRole } = render(
      <NarrowPanels
        editorPanes={[{ id: 'blocks', label: 'Blocos', content: <div>blocos</div> }]}
        preview={<div>preview</div>}
      />,
    )
    const labels = getAllByRole('tab').map((t) => t.textContent)
    // Blocos + Pré-visualização (sem Console/Terminal/IA)
    expect(labels.length).toBe(2)
    expect(labels.some((l) => l?.includes('Console'))).toBe(false)
    expect(labels.some((l) => l?.includes('Terminal'))).toBe(false)
    expect(labels.some((l) => l?.includes('IA'))).toBe(false)
  })

  it('troca a aba ativa ao clicar', () => {
    const { getAllByRole } = render(<NarrowPanels editorPanes={oneEditor} preview={<div>p</div>} />)
    const previewTab = getAllByRole('tab').find((t) => t.textContent === 'Jogo')
    if (!previewTab) throw new Error('aba de preview não encontrada')
    act(() => {
      fireEvent.click(previewTab)
    })
    expect(previewTab.getAttribute('aria-selected')).toBe('true')
  })

  it('uma escolha manual pode esconder o Console no modo Código', () => {
    const { getAllByRole } = render(<NarrowPanels editorPanes={oneEditor} preview={<div>p</div>} />)
    expect(getAllByRole('tab').length).toBe(4)
    act(() => useUIStore.setState({ consoleVisibilityOverride: false }))
    const labels = getAllByRole('tab').map((t) => t.textContent)
    expect(labels.length).toBe(3)
    expect(labels.some((l) => l?.includes('Console'))).toBe(false)
  })

  it('uma escolha manual pode mostrar o Console no modo Ponte', () => {
    setProject('bridge')
    useUIStore.setState({ consoleVisibilityOverride: true })
    const { getAllByRole } = render(<NarrowPanels editorPanes={oneEditor} preview={<div>p</div>} />)
    const labels = getAllByRole('tab').map((t) => t.textContent)
    expect(labels.some((l) => l?.includes('Console'))).toBe(true)
  })

  it('sem preview, não há aba de Pré-visualização', () => {
    const { getAllByRole } = render(<NarrowPanels editorPanes={oneEditor} />)
    const labels = getAllByRole('tab').map((t) => t.textContent)
    expect(labels.some((l) => l?.includes('Pré'))).toBe(false)
  })

  it('mantém os painéis MONTADOS (hidden), incluindo os inativos', () => {
    const { getByTestId } = render(
      <NarrowPanels editorPanes={oneEditor} preview={<div data-testid="prev">preview</div>} />,
    )
    // Editor é a aba ativa; preview e console estão no DOM mesmo inativos
    // (o Tabs só alterna `hidden`).
    expect(getByTestId('ed-code')).toBeTruthy()
    expect(getByTestId('prev')).toBeTruthy()
    expect(getByTestId('console-probe')).toBeTruthy()
  })

  it('preview inativo fica VIVO (inert, sem display:none), console inativo usa hidden', () => {
    // Regressão: o preview NÃO pode virar `display:none` quando inativo — o navegador
    // pausa o `requestAnimationFrame` do iframe não renderizado e um erro dentro do
    // loop de jogo só apareceria no Console após abrir a aba Pré-visualização. Ele fica
    // renderizado (opacity:0 + inert). Já o Console inativo segue com `hidden` (barato).
    const { getByTestId } = render(
      <NarrowPanels editorPanes={oneEditor} preview={<div data-testid="prev">preview</div>} />,
    )
    const previewPanel = getByTestId('prev').closest('[role="tabpanel"]')
    if (!previewPanel) throw new Error('painel do preview não encontrado')
    expect(previewPanel.hasAttribute('hidden')).toBe(false)
    expect(previewPanel.hasAttribute('inert')).toBe(true)
    expect(previewPanel.className).toContain('opacity-0')

    const consolePanel = getByTestId('console-probe').closest('[role="tabpanel"]')
    if (!consolePanel) throw new Error('painel do console não encontrado')
    expect(consolePanel.hasAttribute('hidden')).toBe(true)
    expect(consolePanel.hasAttribute('inert')).toBe(false)
  })

  it('gaveta de Arquivos: abre, e escolher um arquivo fecha + foca o editor', () => {
    const { getByRole, queryByRole, getByText } = render(
      <NarrowPanels
        editorPanes={oneEditor}
        filesDrawer={(close) => (
          <button type="button" onClick={() => close()}>
            arquivo.js
          </button>
        )}
      />,
    )
    // Sem gaveta aberta de início.
    expect(queryByRole('dialog')).toBeNull()
    act(() => {
      fireEvent.click(getByRole('button', { name: 'Arquivos' }))
    })
    expect(getByRole('dialog')).toBeTruthy()
    // Escolher o arquivo invoca `close()` → fecha a gaveta.
    act(() => {
      fireEvent.click(getByText('arquivo.js'))
    })
    expect(queryByRole('dialog')).toBeNull()
  })

  it('sem filesDrawer, não há botão "Arquivos"', () => {
    const { queryByRole } = render(<NarrowPanels editorPanes={oneEditor} />)
    expect(queryByRole('button', { name: 'Arquivos' })).toBeNull()
  })

  it('an explicit preview request focuses the existing panel without remounting the editor or preview', () => {
    const preview = <div data-testid="requested-preview">preview</div>
    const view = render(<NarrowPanels editorPanes={oneEditor} preview={preview} />)
    const editor = view.getByTestId('ed-code'),
      game = view.getByTestId('requested-preview')
    view.rerender(<NarrowPanels editorPanes={oneEditor} preview={preview} previewRequest={1} />)
    expect(view.getByRole('tab', { name: 'Jogo' }).getAttribute('aria-selected')).toBe('true')
    expect(view.getByTestId('ed-code')).toBe(editor)
    expect(view.getByTestId('requested-preview')).toBe(game)
    fireEvent.click(view.getByRole('tab', { name: 'Código' }))
    view.rerender(<NarrowPanels editorPanes={oneEditor} preview={preview} previewRequest={1} />)
    expect(view.getByRole('tab', { name: 'Código' }).getAttribute('aria-selected')).toBe('true')
    view.rerender(<NarrowPanels editorPanes={oneEditor} preview={preview} previewRequest={2} />)
    expect(view.getByRole('tab', { name: 'Jogo' }).getAttribute('aria-selected')).toBe('true')
  })

  it('na Faísca e no Explorador cada parte tem desenho e palavra, com o Ouvir na mesma linha', () => {
    setProject('blocks')
    setStudioZappyVoice({ ready: () => null, resolve: async () => null })
    const abas = (faixa: 'faisca' | 'explorador' | 'construtor') => (
      <StudioConfigProvider value={{ ...STANDALONE_CONFIG, [faixa]: true }}>
        <NarrowPanels
          editorPanes={[{ id: 'blocks', label: 'Blocos', content: <div>blocos</div> }]}
          preview={<div>jogo</div>}
        />
      </StudioConfigProvider>
    )
    const view = render(abas('faisca'))
    for (const faixa of ['faisca', 'explorador'] as const) {
      view.rerender(abas(faixa))
      for (const nome of ['Blocos', 'Jogo'])
        expect(view.getByRole('tab', { name: nome }).querySelector('svg') !== null).toBe(true)
      expect(view.queryByRole('button', { name: 'Ouvir onde fica cada parte' }) !== null).toBe(true)
    }
    fireEvent.click(view.getByRole('tab', { name: 'Jogo' }))
    expect(view.getByRole('tab', { name: 'Jogo' }).getAttribute('aria-selected')).toBe('true')
    view.rerender(abas('construtor'))
    expect(view.queryByRole('button', { name: 'Ouvir onde fica cada parte' }) === null).toBe(true)
    resetStudioSpeechForTests()
  })
})
