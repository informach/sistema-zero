/**
 * O chrome do HOST dentro do Molda (11/09/2026, lote 6b): o menu, a seta de volta para Criar, a
 * pílula da nuvem e a conta, desenhados pelo Molda a partir dos DADOS do Provider.
 */
import { beforeEach, describe, expect, test } from 'bun:test'
import { fireEvent, render, screen, within } from '@testing-library/react'
import type { JSX } from 'react'
import { COPY } from '../core/copy'
import type { MoldaHostChrome, MoldaHostChromeStatus } from '../core/hostChrome'
import { createMemoryPersistence } from '../state/memoryPersistence'
import { resetMoldaPersistenceForTests } from '../state/persistence'
import { makeSky } from '../testing/fixtures'
import { MoldaHostChromeProvider } from './hostChrome'
import { MoldaApp } from './MoldaApp'

beforeEach(() => {
  resetMoldaPersistenceForTests()
})

const WARN: MoldaHostChromeStatus = {
  tone: 'warn',
  icon: 'offline',
  label: 'Sem internet agora',
  text: 'Sem internet agora. Vou guardar na sua conta quando voltar.',
}
const SAVED: MoldaHostChromeStatus = {
  tone: 'ok',
  icon: 'cloud',
  label: 'Guardado na sua conta',
  text: 'Guardado na sua conta',
}

function chrome(overrides: Partial<MoldaHostChrome> = {}): {
  value: MoldaHostChrome
  calls: { toggles: number; navigations: number }
} {
  const calls = { toggles: 0, navigations: 0 }
  return {
    calls,
    value: {
      menu: { hidden: false, label: 'Esconder menu', onToggle: () => (calls.toggles += 1) },
      status: null,
      back: {
        label: 'Voltar para Criar',
        href: '/criar',
        onNavigate: () => (calls.navigations += 1),
      },
      account: { label: 'Guardado na sua conta' },
      ...overrides,
    },
  }
}

function app(value: MoldaHostChrome | null): JSX.Element {
  const molda = <MoldaApp persistence={createMemoryPersistence([makeSky()])} />
  return value ? <MoldaHostChromeProvider value={value}>{molda}</MoldaHostChromeProvider> : molda
}

describe('chrome do host na galeria', () => {
  test('sem Provider não há volta, e o fecho fala do APARELHO', async () => {
    render(app(null))
    await screen.findByText('1 criação guardada neste aparelho')
    expect(screen.queryByRole('link', { name: 'Voltar para Criar' }) === null).toBe(true)
  })

  test('com a conta em dia, a volta fica no alto e o fecho fala da CONTA', async () => {
    const { value } = chrome()
    render(app(value))
    await screen.findByText('1 criação guardada na sua conta')
    expect(screen.getByRole('link', { name: 'Voltar para Criar' }).getAttribute('href')).toBe(
      '/criar',
    )
  })

  test('a volta: o clique simples navega pela casa; com Ctrl fica com o navegador', async () => {
    const { value, calls } = chrome()
    render(app(value))
    const volta = await screen.findByRole('link', { name: 'Voltar para Criar' })
    expect(fireEvent.click(volta)).toBe(false)
    expect(calls.navigations).toBe(1)
    expect(fireEvent.click(volta, { ctrlKey: true })).toBe(true)
    expect(calls.navigations).toBe(1)
  })

  test('sem internet, o alto diz o que está acontecendo', async () => {
    const { value } = chrome({ status: WARN })
    render(app(value))
    await screen.findByText('1 criação guardada neste aparelho')
    expect(screen.queryByTitle(WARN.text) !== null).toBe(true)
  })
})

describe('chrome do host na barra do editor', () => {
  test('o menu vem ANTES do Voltar, o selo depois do "Salvo", e o editor ignora a seta e a conta', async () => {
    const { value } = chrome({ status: SAVED })
    render(app(value))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Abrir fim-de-tarde',
      }),
    )
    const heading = await screen.findByRole('heading', { level: 1, name: 'fim-de-tarde' })
    const bar = heading.closest('header')
    if (!bar) throw new Error('sem barra')
    const menu = within(bar).getByRole('button', { name: 'Esconder menu' })
    const back = within(bar).getByRole('button', { name: COPY.editor.backToGallery })
    expect(menu.compareDocumentPosition(back)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
    expect(screen.queryByRole('link', { name: 'Voltar para Criar' })).toBeNull()

    const [save, seal] = within(bar).getAllByRole('status')
    expect(save?.getAttribute('aria-label')).toBe(COPY.a11y.editorStatus)
    // Em REPOUSO o selo é só a nuvem: o nome mora no `title`, sem frase ocupando a barra.
    expect(seal?.getAttribute('title')).toBe(SAVED.text)
    expect(seal?.textContent).toBe('')
    expect(save?.compareDocumentPosition(seal as Node)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  })

  test('com aviso, o selo da barra mostra o rótulo curto', async () => {
    const { value } = chrome({ status: WARN })
    render(app(value))
    fireEvent.click(
      await screen.findByRole('button', {
        name: 'Abrir fim-de-tarde',
      }),
    )
    const heading = await screen.findByRole('heading', { level: 1, name: 'fim-de-tarde' })
    const bar = heading.closest('header') as HTMLElement
    const seal = within(bar)
      .getAllByRole('status')
      .find((element) => element.getAttribute('title') === WARN.text)
    expect(seal?.textContent).toBe(WARN.label)
  })
})
