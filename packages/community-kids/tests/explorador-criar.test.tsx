import { afterEach, describe, expect, mock, test } from 'bun:test'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import type { HomeCreation } from '../src/lib/home-model'

/** O Criar e as portas das ferramentas do Explorador (24/12/2026). */
const navigation = await import('next/navigation')
const refresh = mock(() => {})
mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ refresh }) }))
const { CriarDoExplorador, EXPLORADOR_ESCOLHA, nomeDaCriacao } = await import(
  '../src/components/kids/explorador/criar'
)
const { PlatformSupports } = await import('../src/components/kids/platform-supports')
const { KidsLockedMolda } = await import('../src/components/kids/kids-locked-molda')
const { KidsBandLockedTool } = await import('../src/components/kids/kids-band-locked-tool')
const { KidsStudioUnavailable } = await import('../src/components/kids/kids-studio-unavailable')
const { KidsPensaUnavailable } = await import('../src/components/kids/kids-pensa-unavailable')

afterEach(() => {
  cleanup()
  refresh.mockClear()
})

const TODAS = ['estudio-completo', 'pinta', 'molda', 'pensa'] as const
const abertas = TODAS.map((id) => ({ id, estado: 'abre' as const }))
const criacao = (n: number, tool: HomeCreation['tool'], title: string): HomeCreation => ({
  kind: 'creation',
  title,
  href: `/abrir/${n}`,
  description: '',
  coverImageUrl: null,
  updatedAt: new Date(Date.now() - n * 86_400_000).toISOString(),
  itemId: `i${n}`,
  ...(tool ? { tool } : {}),
})
const naFaixa = (band: AgeBand, tela: ReactNode) =>
  render(
    <PlatformSupports band={band} viewerId="v" readOnly={false}>
      {tela}
    </PlatformSupports>,
  )

const criar = (props: Partial<Parameters<typeof CriarDoExplorador>[0]> = {}) =>
  naFaixa('explorador', <CriarDoExplorador escolhas={abertas} criacoes={[]} completo {...props} />)

describe('o Criar', () => {
  test('a última criação para continuar é o único amarelo, com a data', () => {
    const { container } = criar({
      criacoes: [criacao(1, 'pinta', 'dragao-verde'), criacao(2, 'pensa', 'O sapo e o robô')],
    })
    expect(screen.getByRole('heading', { level: 2, name: 'Dragao verde' })).toBeTruthy()
    expect(screen.getByText('Você mexeu nele ontem.')).toBeTruthy()
    const amarelos = container.querySelectorAll('.fx-botao--amarelo')
    expect(amarelos).toHaveLength(1)
    expect(amarelos[0]?.getAttribute('href')).toBe('/abrir/1')
    expect(screen.getByRole('link', { name: 'Ver todas' }).getAttribute('href')).toBe(
      '/criar/acervo',
    )
  })

  test('as quatro escolhas levam às ferramentas e têm figura', () => {
    criar()
    for (const id of TODAS) {
      const { titulo, href, arte } = EXPLORADOR_ESCOLHA[id]
      expect(
        screen.getByRole('link', { name: new RegExp(`^${titulo}`) }).getAttribute('href'),
      ).toBe(href)
      expect([
        arte,
        existsSync(join(import.meta.dir, '../public/ilustra/explorador', `${arte}.svg`)),
      ]).toEqual([arte, true])
    }
    expect(screen.getByText('Suas criações vão ficar aqui')).toBeTruthy()
    expect(screen.queryByRole('heading', { name: 'Minhas criações' })).toBeNull()
  })

  test('a que não abre diz o motivo e o caminho, sem preço', () => {
    const { container } = criar({
      criacoes: [criacao(1, 'pinta', 'Gato')],
      escolhas: [
        { id: 'estudio-completo', estado: 'cursos' },
        { id: 'pinta', estado: 'abre' },
        { id: 'molda', estado: 'adulto' },
        { id: 'pensa', estado: 'falhou' },
      ],
    })
    expect(screen.getByText('O Molda não faz parte do seu acesso.')).toBeTruthy()
    expect(screen.getByText('O Pensa não abriu agora.')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Ver os cursos' }).getAttribute('href')).toBe(
      '/trilhas',
    )
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(refresh).toHaveBeenCalledTimes(1)
    expect(container.textContent).not.toMatch(/R\$|assinatura|plano|pais/i)
    fireEvent.click(screen.getByRole('button', { name: 'Mostrar para um adulto' }))
    expect(screen.getByRole('dialog').textContent).toContain('Mostre esta tela')
  })

  test('a leitura que falhou não vira "primeira vez"', () => {
    criar({ criacoes: null, completo: false })
    expect(screen.getByText('Suas criações não vieram agora.')).toBeTruthy()
    expect(screen.queryByText('Suas criações vão ficar aqui')).toBeNull()
    cleanup()
    criar({ criacoes: [criacao(1, 'pinta', 'Gato')], completo: false })
    expect(screen.getByText('Algumas criações não vieram agora.')).toBeTruthy()
  })

  test('"⋯" continua, e o caminho da galeria é onde se cuida dela', () => {
    criar({ criacoes: [criacao(1, 'pinta', 'Gato'), criacao(2, 'molda', 'casa-da-praia')] })
    fireEvent.click(screen.getByRole('button', { name: 'Opções de Casa da praia' }))
    const janela = within(screen.getByRole('dialog'))
    expect(janela.getByRole('link', { name: 'Continuar' }).getAttribute('href')).toBe('/abrir/2')
    expect(janela.getByRole('link', { name: 'Ver no Molda' }).getAttribute('href')).toBe('/molda')
  })

  test('o nome do arquivo vira nome só no Pinta e no Molda', () => {
    expect(nomeDaCriacao({ tool: 'molda', title: 'ceu-da-manha' })).toBe('Céu da manhã')
    expect(nomeDaCriacao({ tool: 'pinta', title: 'Gato herói' })).toBe('Gato herói')
    expect(nomeDaCriacao({ tool: 'pensa', title: 'bem-te-vi' })).toBe('bem-te-vi')
  })
})

describe('as portas das ferramentas', () => {
  test('fora do acesso: mostrar para um adulto, sem a oferta; o Arquiteto vai direto', () => {
    const { container } = naFaixa('explorador', <KidsLockedMolda opensAt="construtor" />)
    expect(screen.getByRole('heading', { name: 'O Molda ainda não abre para você.' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Mostrar para um adulto' })).toBeTruthy()
    expect(container.querySelector('a[target="_blank"]')).toBeNull()
    cleanup()
    // O Construtor também mostra a um adulto antes de ver a assinatura.
    const construtor = naFaixa('construtor', <KidsLockedMolda opensAt="construtor" />)
    expect(construtor.container.querySelector('a[target="_blank"]') === null).toBe(true)
    cleanup()
    const outra = naFaixa('arquiteto', <KidsLockedMolda opensAt="construtor" />)
    expect(outra.container.querySelector('a[target="_blank"]') !== null).toBe(true)
  })

  test('de outra faixa: o nome da faixa e o Molda como saída', () => {
    naFaixa('explorador', <KidsBandLockedTool tool="estudio" opensAt="construtor" moldaAberto />)
    expect(
      screen.getByRole('heading', { name: 'O Estúdio chega na faixa Construtor.' }),
    ).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Abrir o Molda' }).getAttribute('href')).toBe('/molda')
    cleanup()
    naFaixa('explorador', <KidsBandLockedTool tool="estudio" opensAt={null} />)
    expect(screen.queryByRole('link', { name: 'Abrir o Molda' })).toBeNull()
  })

  test('não abriu agora: o que continua guardado e tentar de novo', () => {
    naFaixa('explorador', <KidsStudioUnavailable />)
    expect(screen.getByText('Pode ser a internet. Seus jogos continuam guardados.')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(refresh).toHaveBeenCalledTimes(1)
    cleanup()
    naFaixa('explorador', <KidsPensaUnavailable />)
    expect(screen.getByRole('heading', { name: 'O Pensa não abriu agora.' })).toBeTruthy()
  })
})
