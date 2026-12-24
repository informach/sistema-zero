import { afterEach, describe, expect, it } from 'bun:test'
import { act, cleanup, render, screen } from '@testing-library/react'
import { createEmptyProject } from '#core'
import { StudioStoresContext } from '../../state/storesContext'
import { createStudioStores } from '../../state/studioStores'
import {
  type ResolvedStudioConfig,
  STANDALONE_CONFIG,
  StudioConfigProvider,
} from '../../studio/config'
import { StudioLayoutProvider } from '../../studio/layoutContext'
import { ClassicStage } from './ClassicStage'
import { fraseDoTeste } from './UmaMudancaUmTeste'

const ID = '01J0000000000000000000TEST'

/** O palco clássico com um projeto de blocos; `codigo` troca o script.js como os blocos fazem. */
function palco(config: Partial<ResolvedStudioConfig>) {
  const stores = createStudioStores({ persistence: 'none' })
  const project = createEmptyProject(ID, 'Pega estrela')
  stores.project.setState({ project, isDirty: false, saveError: null })
  render(
    <StudioStoresContext.Provider value={stores}>
      <StudioConfigProvider value={{ ...STANDALONE_CONFIG, ...config }}>
        <StudioLayoutProvider value={{ width: 1440, isNarrow: false, isCompact: false }}>
          <ClassicStage subject="game" phone={false} cards="error">
            <div />
          </ClassicStage>
        </StudioLayoutProvider>
      </StudioConfigProvider>
    </StudioStoresContext.Provider>,
  )
  const codigo = (js: string) =>
    act(() => {
      const atual = stores.project.getState().project
      if (!atual) return
      stores.project.setState({
        project: { ...atual, files: { ...atual.files, 'script.js': js } } as typeof atual,
      })
    })
  const rodar = () => act(() => stores.ui.setState((s) => ({ cenaRodadas: s.cenaRodadas + 1 })))
  return { stores, codigo, rodar }
}

const lembrete = () => document.querySelector('[data-sz-uma-mudanca]') as HTMLElement | null

describe('"Uma mudança, um teste" do Explorador (L8)', () => {
  afterEach(cleanup)

  it('conta as mudanças desde o último Rodar e sugere rodar depois de cada uma', () => {
    const { codigo, rodar } = palco({ explorador: true })
    expect(screen.getByRole('status').textContent).toBe(fraseDoTeste(0))
    codigo('eu.andar("direita", 1);')
    expect(lembrete()?.dataset.mudancas).toBe('1')
    expect(screen.getByRole('status').textContent).toBe(fraseDoTeste(1))
    // O mesmo código (arrastar sem mudar o que o jogo faz) não conta.
    codigo('eu.andar("direita", 1);')
    codigo('eu.andar("esquerda", 1);')
    expect(lembrete()?.dataset.mudancas).toBe('2')
    expect(screen.getByRole('status').textContent).toContain('Rode depois de cada mudança')
    rodar()
    expect(lembrete()?.dataset.mudancas).toBe('0')
  })

  it('escolher um personagem não conta como mudança', () => {
    const { codigo } = palco({ explorador: true })
    const cena = (quem: string, passo = '') =>
      `SZCenaViva.cena({\n  palco: "2d",\n  escolhido: "${quem}",\n  elenco: [],\n${passo}});\n`
    codigo(cena('pronta:gato'))
    const antes = lembrete()?.dataset.mudancas
    codigo(cena('pronta:estrela'))
    expect(lembrete()?.dataset.mudancas).toBe(antes)
    // A primeira edição do projeto da aula acrescenta o comentário do alto.
    codigo(`// Gerado pelo Sistema Zero Studio\n\n${cena('pronta:gato')}`)
    expect(lembrete()?.dataset.mudancas).toBe(antes)
    codigo(cena('pronta:estrela'))
    codigo(cena('pronta:estrela', '  roteiros: [],\n'))
    expect(lembrete()?.dataset.mudancas).toBe(String(Number(antes) + 1))
  })

  it('na aula, quem pôs os blocos que ela pediu só é convidado a rodar', () => {
    const { codigo } = palco({ explorador: true, extensions: false })
    codigo('eu.andar("direita", 1);')
    codigo('eu.andar("cima", 1);')
    expect(screen.getByRole('status').textContent).toBe(
      'Você mudou 2 coisas. Aperte Rodar para ver o que elas fizeram.',
    )
    expect(lembrete()?.className).not.toContain('bg-amber-50')
  })

  it('o "Voltar a uma versão" abre as Versões só no Estúdio livre', () => {
    const { stores } = palco({ explorador: true, extensions: true })
    act(() => screen.getByRole('button', { name: 'Voltar a uma versão' }).click())
    expect(stores.ui.getState().versoesAbertas).toBe(true)
    cleanup()
    palco({ explorador: true, extensions: false })
    expect(screen.queryByRole('button', { name: 'Voltar a uma versão' }) === null).toBe(true)
  })

  it('a Faísca e as faixas sem jeito seguem sem o lembrete', () => {
    palco({ faisca: true })
    expect(lembrete() === null).toBe(true)
    cleanup()
    palco({})
    expect(lembrete() === null).toBe(true)
    cleanup()
    palco({ construtor: true })
    expect(lembrete() === null).toBe(true)
  })
})
