/**
 * A moldura do Família no editor do Pinta (17/12/2026, `EditorFrame.tsx`): com `frame` no chrome
 * o editor comum veste o cabeçalho marinho, a barra branca e o rodapé de
 * `@sistemazero/ui/editor-frame`; sem ele, a `.pin-bar` de sempre. happy-dom não faz layout:
 * trava-se a estrutura, os nomes e o que cada botão faz.
 */
import { beforeEach, describe, expect, it } from 'bun:test'
import type { EditorFrameInfo } from '@sistemazero/ui/editor-frame'
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { COPY } from '../../core/copy'
import {
  createPixelBackgroundAsset,
  createPixelSpriteAsset,
  type PintaAsset,
} from '../../core/project'
import type { PintaHostChrome } from '../../core/types'
import { clearIdbMock } from '../../testing/idbMock'

const { PintaApp } = await import('../PintaApp')
const { PintaHostChromeProvider } = await import('../hostChrome')
const { setPintaStorageNamespace } = await import('../../state/persistence')
const { createMemoryPersistence } = await import('../../state/memoryPersistence')
const { FRAME_COPY } = await import('./EditorFrame')

beforeEach(() => {
  clearIdbMock()
  setPintaStorageNamespace('')
})

const FRAME: EditorFrameInfo = {
  tool: 'pinta',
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
      key: 'pinta',
      nome: 'Pinta',
      descricao: 'Desenhos',
      href: '/pinta',
      colecao: 'Meus desenhos',
      acao: { nome: 'Ver desenho', icone: 'olho' },
    },
    {
      key: 'molda',
      nome: 'Molda',
      descricao: 'Modelos 3D',
      href: '/molda',
      colecao: 'Meus modelos',
      acao: { nome: 'Ver modelo', icone: 'olho' },
    },
    {
      key: 'estudio',
      nome: 'Estúdio',
      descricao: 'Jogos',
      href: '/estudio',
      colecao: 'Meus jogos',
      acao: { nome: 'Testar jogo', icone: 'jogar' },
    },
  ],
}

function chromeCom(overrides: Partial<PintaHostChrome> = {}): PintaHostChrome {
  return {
    menu: null,
    status: null,
    back: { label: 'Voltar para Criar', href: '/criar', onNavigate: () => {} },
    account: null,
    frame: FRAME,
    ...overrides,
  }
}

function montar(assets: PintaAsset[], chrome: PintaHostChrome | null) {
  const persistence = createMemoryPersistence(assets)
  const app = <PintaApp adapter={{}} persistence={persistence} />
  const view = render(
    chrome ? <PintaHostChromeProvider value={chrome}>{app}</PintaHostChromeProvider> : app,
  )
  return { ...view, persistence }
}

async function abrirCom(nome: string, pronto: string): Promise<void> {
  await waitFor(() => {
    expect(screen.getByRole('button', { name: new RegExp(`Abrir ${nome} \\(`) })).toBeTruthy()
  })
  fireEvent.click(screen.getByRole('button', { name: new RegExp(`Abrir ${nome} \\(`) }))
  await waitFor(() => {
    expect(screen.getByRole('button', { name: pronto })).toBeTruthy()
  })
}

describe('a moldura do Família no editor do Pinta', () => {
  it('o cabeçalho mostra Pinta e o nome; a barra branca leva os comandos com Desfazer e Refazer no fim', async () => {
    const { container } = montar(
      [createPixelSpriteAsset({ name: 'nave', frameSize: 32 })],
      chromeCom(),
    )
    await abrirCom('nave', 'Meus desenhos')

    const topo = container.querySelector('.sz-ed-top') as HTMLElement
    expect(topo === null).toBe(false)
    expect(container.querySelector('.pin-bar') === null).toBe(true)
    expect(topo.querySelector('.sz-ed-tool__name')?.textContent).toBe('Pinta')
    expect(topo.querySelector('.sz-ed-title__text')?.textContent).toBe('nave')
    expect(within(topo).getByRole('link', { name: 'Voltar para Criar' }).getAttribute('href')).toBe(
      '/criar',
    )
    // Sem conta ligada, o desenho fica guardado neste aparelho.
    expect(within(topo).getByText(FRAME_COPY.save.device)).toBeTruthy()

    const barra = screen.getByRole('group', { name: FRAME_COPY.bar })
    const fim = barra.querySelector('.sz-ed-bar__end') as HTMLElement
    expect(within(fim).getByRole('button', { name: COPY.editor.undo })).toBeTruthy()
    expect(within(fim).getByRole('button', { name: COPY.editor.redo })).toBeTruthy()
    const principal = barra.querySelector('.sz-ed-bar__main') as HTMLElement
    const nomes = within(principal)
      .getAllByRole('button')
      .map((botao) => botao.getAttribute('aria-label') ?? botao.textContent)
    expect(nomes).toEqual([
      'Carinhas',
      COPY.editor.resize.button(32, 32),
      COPY.shortcuts.button,
      COPY.editor.download,
    ])
    // O que subiu para o cabeçalho saiu da barra: o Voltar de antes não existe mais.
    expect(screen.queryByRole('button', { name: COPY.editor.back }) === null).toBe(true)

    // O zoom mora no rodapé, e a faixa azul fica só com os quadros.
    const rodape = container.querySelector('.sz-ed-foot') as HTMLElement
    expect(rodape.querySelector('.pin-zoom') === null).toBe(false)
    expect(container.querySelector('.pin-band .pin-zoom') === null).toBe(true)
  })

  it('Carinhas edita o personagem em uma única ação e permite cancelar, tirar e desfazer', async () => {
    const { container } = montar(
      [createPixelSpriteAsset({ name: 'mel', frameSize: 32 })],
      chromeCom(),
    )
    await abrirCom('mel', 'Carinhas')
    const open = await screen.findByRole('button', { name: 'Carinhas' })
    const click = (name: string) =>
      fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name }))
    const layer = () => container.querySelector('.pin-paper img')
    fireEvent.click(open)
    click('Bichinho')
    click('Cancelar')
    expect(layer()).toBeNull()
    fireEvent.click(open)
    click('Bichinho')
    click('Triste')
    click('Pronto')
    expect(layer()).toBeTruthy()
    fireEvent.click(open)
    expect(screen.getByRole('button', { name: 'Bichinho' }).getAttribute('aria-pressed')).toBe(
      'true',
    )
    click('Tirar carinha')
    expect(layer()).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: COPY.editor.undo }))
    expect(layer()).toBeTruthy()
  })

  it('"Meus desenhos" volta para a galeria', async () => {
    montar([createPixelBackgroundAsset({ name: 'ceu', width: 8, height: 8 })], chromeCom())
    await abrirCom('ceu', 'Meus desenhos')
    fireEvent.click(screen.getByRole('button', { name: 'Meus desenhos' }))
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Abrir ceu \(/ })).toBeTruthy()
    })
  })

  it('"Ver desenho" abre o desenho grande numa janela e "Fechar" volta', async () => {
    const { container } = montar(
      [createPixelBackgroundAsset({ name: 'ceu', width: 8, height: 8 })],
      chromeCom(),
    )
    await abrirCom('ceu', 'Meus desenhos')
    fireEvent.click(screen.getByRole('button', { name: 'Ver desenho' }))
    const janela = await screen.findByRole('dialog', { name: 'ceu' })
    expect(janela.querySelector('[data-pin-drawing-view]') === null).toBe(false)
    const fechar = within(janela)
      .getAllByRole('button', { name: FRAME_COPY.close })
      .find((botao) => botao.textContent === FRAME_COPY.close) as HTMLElement
    fireEvent.click(fechar)
    await waitFor(() => {
      expect(container.querySelector('[data-pin-drawing-view]') === null).toBe(true)
    })
  })

  it('o lápis troca o nome pelo caminho da galeria, e a galeria mostra o nome novo', async () => {
    const { persistence } = montar(
      [createPixelBackgroundAsset({ name: 'ceu', width: 8, height: 8 })],
      chromeCom(),
    )
    await abrirCom('ceu', 'Meus desenhos')
    fireEvent.click(screen.getByRole('button', { name: 'Mudar o nome' }))
    const campo = screen.getByLabelText(FRAME_COPY.renameLabel) as HTMLInputElement
    fireEvent.change(campo, { target: { value: 'Céu Azul' } })
    fireEvent.submit(campo.closest('form') as HTMLFormElement)
    await waitFor(() => {
      expect(document.querySelector('.sz-ed-title__text')?.textContent).toBe('ceu-azul')
    })
    await waitFor(async () => {
      const salvos = await persistence.listAllAssets()
      expect(salvos.map((asset) => asset.name)).toEqual(['ceu-azul'])
    })
    fireEvent.click(screen.getByRole('button', { name: 'Meus desenhos' }))
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Abrir ceu-azul \(/ })).toBeTruthy()
    })
  })

  it('com a conta ligada e a nuvem em repouso, "Guardado na conta"; com aviso, o selo do host aparece', async () => {
    const { unmount } = montar(
      [createPixelBackgroundAsset({ name: 'ceu', width: 8, height: 8 })],
      chromeCom({ account: { label: 'Guardado na sua conta' } }),
    )
    await abrirCom('ceu', 'Meus desenhos')
    expect(screen.getByText(FRAME_COPY.save.account)).toBeTruthy()
    unmount()

    montar(
      [createPixelBackgroundAsset({ name: 'ceu', width: 8, height: 8 })],
      chromeCom({
        account: { label: 'Guardado na sua conta' },
        status: {
          tone: 'warn',
          icon: 'offline',
          label: 'Sem internet agora',
          text: 'Sem internet agora. Vou guardar na sua conta quando voltar.',
        },
      }),
    )
    await abrirCom('ceu', 'Meus desenhos')
    expect(screen.getByText(FRAME_COPY.save.device)).toBeTruthy()
    expect(screen.getByText('Sem internet agora')).toBeTruthy()
  })

  it('sem a moldura, a barra de sempre (.pin-bar) e nada da moldura', async () => {
    const { container } = montar([createPixelSpriteAsset({ name: 'nave', frameSize: 32 })], null)
    await abrirCom('nave', COPY.editor.back)
    expect(container.querySelector('header.pin-bar') === null).toBe(false)
    expect(container.querySelector('.sz-ed-top, .sz-ed-bar, .sz-ed-foot') === null).toBe(true)
    expect(container.querySelector('.pin-band .pin-zoom') === null).toBe(false)
  })

  it('com o chrome do host sem moldura (o Kids), a barra de sempre', async () => {
    const { container } = montar(
      [createPixelSpriteAsset({ name: 'nave', frameSize: 32 })],
      chromeCom({ frame: null }),
    )
    await abrirCom('nave', COPY.editor.back)
    expect(container.querySelector('header.pin-bar') === null).toBe(false)
    expect(container.querySelector('.sz-ed-top') === null).toBe(true)
  })
})
