import { afterAll, afterEach, beforeEach, describe, expect, it, mock } from 'bun:test'
import { act, cleanup, render, waitFor } from '@testing-library/react'
import { type ReactNode, StrictMode } from 'react'
import { buildWorkspaceStateFromIR } from '#blockly'
import { createEmptyProject } from '#core'
import type { SZIR, SZIRV2 } from '#ir'
import { cenaVivaStarterIR } from '../official-extensions/cena-viva/starter'
import { useProjectStore } from '../state/projectStore'
import { useUIStore } from '../state/uiStore'
import { type StudioLayout, StudioLayoutProvider } from '../studio/layoutContext'
import { BlocksMode } from './BlocksMode'

// bun:test NÃO isola module mocks por arquivo (módulos são compartilhados na
// suíte inteira): captura os exports reais ANTES de mockar e restaura no
// afterAll — sem isso o stub vazaria para os próximos arquivos (ex.:
// PreviewIframe.test passaria a ver <iframe title="preview" />).
const realPanels = { ...(await import('react-resizable-panels')) }
const realBlocklyPanel = { ...(await import('../components/blocks/BlocklyPanel')) }
const realPreviewIframe = { ...(await import('../components/preview/PreviewIframe')) }

mock.module('react-resizable-panels', () => ({
  PanelGroup: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  Panel: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  PanelResizeHandle: () => <div />,
}))

mock.module('../components/blocks/BlocklyPanel', () => ({
  BlocklyPanel: () => <div data-testid="blockly-panel" />,
}))

mock.module('../components/preview/PreviewIframe', () => ({
  PreviewIframe: () => <iframe title="preview" />,
}))

afterAll(() => {
  mock.module('react-resizable-panels', () => realPanels)
  mock.module('../components/blocks/BlocklyPanel', () => realBlocklyPanel)
  mock.module('../components/preview/PreviewIframe', () => realPreviewIframe)
})

const narrow: StudioLayout = { width: 800, isNarrow: true, isCompact: false }

describe('BlocksMode × preview no estreito', () => {
  it('Cena Viva sem programas abre sem reconstruir a cena ou sujar o documento', async () => {
    const ir = cenaVivaStarterIR('2d')
    const project = {
      ...createEmptyProject('cena-vazia', 'Minha cena'),
      ir,
      blocksState: buildWorkspaceStateFromIR(ir, { omitEmptyAuxFrames: true }),
    }
    useProjectStore.setState({
      project,
      blocksHydration: 'restored',
      isDirty: false,
      saveError: null,
    })
    render(
      <StrictMode>
        <BlocksMode />
      </StrictMode>,
    )
    await act(async () => {
      await Promise.resolve()
    })
    expect(useProjectStore.getState().project).toBe(project)
    expect(useProjectStore.getState().isDirty).toBe(false)
  })
  afterEach(() => {
    cleanup()
    useUIStore.setState({ showPreview: true })
  })

  /**
   * No estreito o olhinho da Topbar não é renderizado, então `showPreview` ali é só
   * uma preferência velha de desktop. Se ela apagasse a aba, quem desligou o preview
   * no computador abriria no celular sem preview E sem botão para trazer de volta.
   */
  it('a aba de preview sobrevive a showPreview=false', async () => {
    useProjectStore.setState({
      project: createEmptyProject('project-narrow', 'Projeto'),
      isDirty: false,
      saveError: null,
    })
    useUIStore.setState({ showPreview: false })

    const { findByTitle } = render(
      <StudioLayoutProvider value={narrow}>
        <BlocksMode />
      </StudioLayoutProvider>,
    )

    expect(await findByTitle('preview')).toBeTruthy()
  })
})

describe('BlocksMode', () => {
  beforeEach(() => {
    useProjectStore.setState({
      project: null,
      isDirty: false,
      saveError: null,
      blocksHydration: 'idle',
      bridgeCodeEditEpoch: 0,
      bridgeBlocksSyncedEpoch: 0,
    })
  })

  afterEach(() => {
    cleanup()
    useProjectStore.setState({
      project: null,
      isDirty: false,
      saveError: null,
      blocksHydration: 'idle',
      bridgeCodeEditEpoch: 0,
      bridgeBlocksSyncedEpoch: 0,
    })
  })

  it('deriva blocksState da IR ao abrir direto no modo Blocos', async () => {
    const ir: SZIR = {
      html: [],
      css: [],
      js: [{ type: 'consoleLog', value: { type: 'str', value: 'oi' } }],
      extensions: [],
    }
    useProjectStore.setState({
      project: { ...createEmptyProject('project-1', 'Projeto'), ir, blocksState: null },
      isDirty: false,
      saveError: null,
    })

    render(<BlocksMode />)

    await waitFor(() => {
      const state = useProjectStore.getState()
      // Projeto só-JS legado: as áreas vazias são omitidas e o código é migrado
      // transparentemente para ⚙️ Ao iniciar.
      expect(state.project?.blocksState).toMatchObject({
        blocks: {
          languageVersion: 0,
          blocks: [
            {
              type: 'sz_frame_start',
              inputs: { CHILDREN: { block: { type: 'sz_js_console_log_text' } } },
            },
          ],
        },
      })
    })
  })

  it('não marca projeto vazio como sujo só para criar workspace vazio', () => {
    useProjectStore.setState({
      project: createEmptyProject('project-empty', 'Projeto vazio'),
      isDirty: false,
      saveError: null,
    })

    render(<BlocksMode />)

    const state = useProjectStore.getState()
    // Projeto novo nasce EM BRANCO (sem os frames-semente); BlocksMode não deriva
    // nada por cima nem marca o projeto como sujo só por criar o workspace vazio.
    expect(state.project?.blocksState).toMatchObject({ blocks: { blocks: [] } })
    expect(state.isDirty).toBe(false)
  })

  it('reconstrói os blocos quando o blocksState salvo está vazio mas o IR tem conteúdo', async () => {
    // Cenário: o sanitizer descartou o estado em ciclos anteriores e gravou
    // `{ blocks: { languageVersion: 0, blocks: [] } }`. Sem o tratamento de
    // "vazio = ausente", o early-return passaria e o canvas abria em branco.
    const ir: SZIR = {
      html: [],
      css: [],
      js: [{ type: 'consoleLog', value: { type: 'str', value: 'oi' } }],
      extensions: [],
    }
    useProjectStore.setState({
      project: {
        ...createEmptyProject('project-vazio', 'Projeto com state vazio'),
        ir,
        blocksState: { blocks: { languageVersion: 0, blocks: [] } },
      },
      isDirty: false,
      saveError: null,
    })

    render(<BlocksMode />)

    await waitFor(() => {
      const state = useProjectStore.getState()
      const tops =
        (state.project?.blocksState as { blocks?: { blocks?: unknown[] } } | null)?.blocks
          ?.blocks ?? []
      expect(tops.length).toBeGreaterThan(0)
    })
  })

  it('reconstrói os blocos quando a IR tem conteúdo somente em Meus moldes', async () => {
    const ir: SZIRV2 = {
      version: 2,
      html: [],
      css: [],
      behavior: {
        molds: [{ type: 'var', name: 'dificuldade', value: { type: 'num', value: 3 } }],
        start: [],
        events: [],
        loops: [],
      },
      extensions: [],
    }
    useProjectStore.setState({
      project: {
        ...createEmptyProject('project-moldes', 'Somente moldes'),
        ir,
        blocksState: { blocks: { languageVersion: 0, blocks: [] } },
      },
      isDirty: false,
      saveError: null,
    })

    render(<BlocksMode />)

    await waitFor(() => {
      expect(useProjectStore.getState().project?.blocksState).toMatchObject({
        blocks: {
          blocks: [
            {
              type: 'sz_frame_molds',
              inputs: { CHILDREN: { block: { type: 'sz_js_var_create' } } },
            },
          ],
        },
      })
    })
  })

  it('NÃO deriva nada enquanto a partição real hidrata (pending)', async () => {
    // A derivação (do IR ou do código) durante a janela de hidratação marcaria o
    // projeto sujo/vivo e descartaria o layout salvo prestes a chegar.
    const ir: SZIR = {
      html: [],
      css: [],
      js: [{ type: 'consoleLog', value: { type: 'str', value: 'oi' } }],
      extensions: [],
    }
    useProjectStore.setState({
      project: { ...createEmptyProject('project-pending', 'Aguardando'), ir, blocksState: null },
      isDirty: false,
      saveError: null,
      blocksHydration: 'pending',
    })

    render(<BlocksMode />)
    await Bun.sleep(50)

    const state = useProjectStore.getState()
    expect(state.project?.blocksState).toBeNull()
    expect(state.isDirty).toBe(false)
  })

  it('recovery da corrida da Ponte funciona no StrictMode e deriva blocos DEFASADOS do CÓDIGO', async () => {
    // O aluno digitou na Ponte e trocou p/ Blocos dentro da janela do
    // reverse-parse (o worker morre com a Ponte): files têm o código NOVO,
    // ir/blocksState estão velhos e a época de código está à frente. O recovery
    // deriva os blocos do código e FECHA a época — os arquivos ficam intactos.
    const base = createEmptyProject('project-race', 'Corrida da Ponte')
    const typed = 'console.log("sobrevivi");\n'
    useProjectStore.setState({
      project: {
        ...base,
        files: { ...base.files, 'script.js': typed },
        // ir/blocksState VELHOS: o seed vazio de projeto novo (pré-digitação).
      },
      isDirty: false,
      saveError: null,
      blocksHydration: 'restored',
      bridgeCodeEditEpoch: 1,
      bridgeBlocksSyncedEpoch: 0,
    })

    render(
      <StrictMode>
        <BlocksMode />
      </StrictMode>,
    )

    await waitFor(() => {
      const state = useProjectStore.getState()
      // Blocos derivados do código digitado (só-JS legado → ⚙️ Ao iniciar; as
      // demais áreas vazias não ressuscitam).
      expect(state.project?.blocksState).toMatchObject({
        blocks: {
          blocks: [
            {
              type: 'sz_frame_start',
              inputs: { CHILDREN: { block: { type: 'sz_js_console_log_text' } } },
            },
          ],
        },
      })
      // Época fechada: os blocos agora refletem os arquivos.
      expect(state.bridgeBlocksSyncedEpoch).toBe(1)
      // O código digitado NUNCA é regenerado por cima.
      expect(state.project?.files?.['script.js']).toBe(typed)
    })
  })

  it('recovery da Ponte não substitui blocos válidos por código com erro de sintaxe', async () => {
    const base = createEmptyProject('project-race-syntax', 'Código incompleto')
    const previousBlocks = base.blocksState
    useProjectStore.setState({
      project: {
        ...base,
        files: { ...base.files, 'script.js': 'if (' },
      },
      blocksHydration: 'restored',
      bridgeCodeEditEpoch: 2,
      bridgeBlocksSyncedEpoch: 1,
    })

    render(<BlocksMode />)
    await act(async () => {
      await Bun.sleep(75)
    })

    const state = useProjectStore.getState()
    expect(state.project?.blocksState).toBe(previousBlocks)
    expect(state.bridgeBlocksSyncedEpoch).toBe(1)
  })

  it('recovery da Ponte não substitui blocos válidos por IR semanticamente inválida', async () => {
    const base = createEmptyProject('project-race-semantic', 'Áreas incompatíveis')
    const previousBlocks = base.blocksState
    useProjectStore.setState({
      project: {
        ...base,
        files: {
          ...base.files,
          'script.js': `// Meus moldes
let dificuldade = base + 1;
// Ao iniciar
let base = 2;
// Quando acontecer
// Enquanto estiver rodando`,
        },
      },
      blocksHydration: 'restored',
      bridgeCodeEditEpoch: 3,
      bridgeBlocksSyncedEpoch: 1,
    })

    render(<BlocksMode />)
    await act(async () => {
      await Bun.sleep(75)
    })

    const state = useProjectStore.getState()
    expect(state.project?.blocksState).toBe(previousBlocks)
    expect(state.bridgeBlocksSyncedEpoch).toBe(1)
  })

  it('rede de segurança no StrictMode: sem IR e sem partição, deriva blocos do CÓDIGO sem sujar', async () => {
    // Aula só-Blocos reabrindo um rascunho cujo blocksState não existe/foi
    // descartado: o canvas não pode ficar em branco se há código nos arquivos.
    const base = createEmptyProject('project-code-only', 'Só código')
    useProjectStore.setState({
      project: {
        ...base,
        files: { ...base.files, 'script.js': 'console.log("oi");\n' },
        ir: null,
        blocksState: null,
      },
      isDirty: false,
      saveError: null,
      blocksHydration: 'empty',
    })

    render(
      <StrictMode>
        <BlocksMode />
      </StrictMode>,
    )

    await waitFor(() => {
      const state = useProjectStore.getState()
      expect(state.project?.blocksState).toMatchObject({
        blocks: {
          blocks: [
            {
              type: 'sz_frame_start',
              inputs: { CHILDREN: { block: { type: 'sz_js_console_log_text' } } },
            },
          ],
        },
      })
      // hydrateProjectState, não applyProjectState: nada é persistido por cima
      // da partição até o aluno editar de verdade.
      expect(state.isDirty).toBe(false)
      expect(state.project?.ir).not.toBeNull()
    })
  })
})
