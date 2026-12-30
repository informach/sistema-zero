/**
 * Chrome do HOST dentro do Pinta (07/09/2026): o botão de esconder o menu da comunidade e o
 * selo "Guardado na sua conta" entram no cabeçalho da galeria e na barra do editor, desenhados
 * pelo Pinta a partir dos DADOS que o host passa pelo `PintaHostChromeProvider`. Sem Provider
 * nada aparece — é o que mantém playground, adulto e o bloco de aula intocados.
 */
import { beforeEach, describe, expect, it, mock } from 'bun:test'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { COPY } from '../core/copy'
import { createPixelSpriteAsset } from '../core/project'
import type { PintaHostChrome } from '../core/types'
import { clearIdbMock } from '../testing/idbMock'

const { PintaApp } = await import('./PintaApp')
const { PintaHostChromeProvider } = await import('./hostChrome')
const { setPintaStorageNamespace } = await import('../state/persistence')
const { createMemoryPersistence } = await import('../state/memoryPersistence')

beforeEach(() => {
  clearIdbMock()
  setPintaStorageNamespace('')
})

function chromeWith(overrides: Partial<PintaHostChrome> = {}): {
  chrome: PintaHostChrome
  onToggle: ReturnType<typeof mock>
} {
  const onToggle = mock(() => {})
  return {
    onToggle,
    chrome: {
      menu: { hidden: false, label: 'Esconder menu', onToggle },
      status: {
        tone: 'ok',
        icon: 'cloud',
        label: 'Guardado na sua conta',
        text: 'Guardado na sua conta',
      },
      back: null,
      account: null,
      ...overrides,
    },
  }
}

async function esperarGaleria(): Promise<void> {
  await waitFor(() => {
    expect(screen.getByRole('heading', { name: COPY.gallery.title })).toBeTruthy()
  })
}

async function abrirNave(): Promise<void> {
  await waitFor(() => {
    expect(screen.getByRole('button', { name: /Abrir nave/ })).toBeTruthy()
  })
  fireEvent.click(screen.getByRole('button', { name: /Abrir nave/ }))
  await waitFor(() => {
    expect(screen.getByRole('button', { name: COPY.editor.back })).toBeTruthy()
  })
}

describe('chrome do host — galeria', () => {
  it('o botão de esconder o menu fica só no editor; o recado de como está guardado, no alto', async () => {
    const nave = createPixelSpriteAsset({ name: 'nave', frameSize: 32 })
    const { chrome } = chromeWith()
    render(
      <PintaHostChromeProvider value={chrome}>
        <PintaApp persistence={createMemoryPersistence([nave])} />
      </PintaHostChromeProvider>,
    )
    await screen.findByRole('button', { name: 'Abrir nave' })
    expect(screen.queryByRole('button', { name: /menu/i }) === null).toBe(true)
    expect(document.querySelector('.kz-galeria__guardado')?.getAttribute('title')).toBe(
      'Guardado na sua conta',
    )
  })

  it('sem Provider (playground, adulto) nada do host aparece', async () => {
    render(<PintaApp />)
    await esperarGaleria()
    expect(screen.queryByRole('button', { name: /menu/i })).toBeNull()
    expect(screen.queryByText(/na sua conta/)).toBeNull()
    expect(screen.queryByRole('link', { name: 'Voltar para Criar' })).toBeNull()
  })

  it('a volta para Criar: o clique simples é do host, com Ctrl abre outra aba', async () => {
    const onNavigate = mock(() => {})
    const { chrome } = chromeWith({
      back: { label: 'Voltar para Criar', href: '/criar', onNavigate },
    })
    render(
      <PintaHostChromeProvider value={chrome}>
        <PintaApp />
      </PintaHostChromeProvider>,
    )
    await esperarGaleria()
    const volta = screen.getByRole('link', { name: 'Voltar para Criar' })
    expect(volta.getAttribute('href')).toBe('/criar')
    expect(fireEvent.click(volta, { ctrlKey: true })).toBe(true)
    expect(onNavigate).not.toHaveBeenCalled()
    expect(fireEvent.click(volta)).toBe(false)
    expect(onNavigate).toHaveBeenCalledTimes(1)
  })

  it('sem a nuvem da conta o pé diz "neste aparelho"; o recado do host vence o da conta', async () => {
    const naves = [createPixelSpriteAsset({ name: 'nave', frameSize: 32 })]
    const semInternet: PintaHostChrome['status'] = {
      tone: 'warn',
      icon: 'offline',
      label: 'Sem internet',
      text: 'Sem internet agora',
    }
    const { unmount } = render(
      <PintaHostChromeProvider value={chromeWith({ status: null }).chrome}>
        <PintaApp persistence={createMemoryPersistence(naves)} />
      </PintaHostChromeProvider>,
    )
    await screen.findByRole('button', { name: 'Abrir nave' })
    expect(screen.queryByText(/neste aparelho/) !== null).toBe(true)
    unmount()

    render(
      <PintaHostChromeProvider
        value={
          chromeWith({ status: semInternet, account: { label: 'Guardado na sua conta' } }).chrome
        }
      >
        <PintaApp persistence={createMemoryPersistence(naves)} />
      </PintaHostChromeProvider>,
    )
    await screen.findByRole('button', { name: 'Abrir nave' })
    const guardado = document.querySelector('.kz-galeria__guardado')
    expect(guardado?.getAttribute('title')).toBe('Sem internet agora')
    // Enquanto falta subir, o pé também não fala da conta.
    expect(screen.queryByText(/na sua conta/) === null).toBe(true)
  })
})

describe('chrome do host — editor', () => {
  it('o botão do menu vem antes do Voltar e o selo ao lado do "Salvo" (rótulo curto)', async () => {
    const nave = createPixelSpriteAsset({ name: 'nave', frameSize: 32 })
    const { chrome, onToggle } = chromeWith({
      status: {
        tone: 'muted',
        icon: 'upload',
        label: 'Guardando…',
        text: 'Guardando na sua conta…',
      },
    })
    render(
      <PintaHostChromeProvider value={chrome}>
        <PintaApp persistence={createMemoryPersistence([nave])} />
      </PintaHostChromeProvider>,
    )
    await abrirNave()
    const header = screen.getByRole('button', { name: COPY.editor.back }).closest('header')
    expect(header).not.toBeNull()
    const menu = screen.getByRole('button', { name: 'Esconder menu' })
    expect(header?.contains(menu)).toBe(true)
    // Ordem: menu ANTES do Voltar (o canto mais perto do painel que ele controla).
    const botoes: Element[] = Array.from(header?.querySelectorAll('button') ?? [])
    expect(botoes.indexOf(menu)).toBeLessThan(
      botoes.indexOf(screen.getByRole('button', { name: COPY.editor.back })),
    )
    fireEvent.click(menu)
    expect(onToggle).toHaveBeenCalledTimes(1)
    // O selo usa o rótulo CURTO na barra, com a frase inteira no title.
    const selo = screen.getByText('Guardando…').closest('[role="status"]')
    expect(selo?.getAttribute('title')).toBe('Guardando na sua conta…')
    // E o "Salvo" local continua lá, ao lado.
    expect(screen.getByText(COPY.editor.saved)).toBeTruthy()
  })

  it('o editor ignora a seta da galeria (lá o Voltar leva à galeria)', async () => {
    const nave = createPixelSpriteAsset({ name: 'nave', frameSize: 32 })
    const { chrome } = chromeWith({
      back: { label: 'Voltar para Criar', href: '/criar', onNavigate: () => {} },
    })
    render(
      <PintaHostChromeProvider value={chrome}>
        <PintaApp persistence={createMemoryPersistence([nave])} />
      </PintaHostChromeProvider>,
    )
    await abrirNave()
    expect(screen.queryByRole('link', { name: 'Voltar para Criar' })).toBeNull()
  })
})

it('a galeria observa a conta até abrir o editor, que explica o conflito sem depender do mouse', async () => {
  const stop = mock(() => {})
  const watchGallery = mock(() => stop)
  const persistence = {
    ...createMemoryPersistence([createPixelSpriteAsset({ name: 'nave', frameSize: 32 })]),
    watchGallery,
  }
  const text = 'Volte à galeria para separar as duas versões.'
  const { chrome } = chromeWith({
    status: { tone: 'warn', icon: 'alert', label: 'Duas versões', text },
  })
  const { unmount } = render(
    <PintaHostChromeProvider value={chrome}>
      <PintaApp persistence={persistence} />
    </PintaHostChromeProvider>,
  )
  await esperarGaleria()
  expect(watchGallery).toHaveBeenCalledTimes(1)
  await abrirNave()
  expect(stop).toHaveBeenCalledTimes(1)
  expect(screen.getByText(text)).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: COPY.editor.back }))
  await esperarGaleria()
  expect(watchGallery).toHaveBeenCalledTimes(2)
  unmount()
  expect(stop).toHaveBeenCalledTimes(2)
})
