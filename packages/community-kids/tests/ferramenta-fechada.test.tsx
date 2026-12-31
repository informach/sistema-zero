import { afterEach, describe, expect, test } from 'bun:test'
import { AGE_BANDS } from '@sistemazero/core/age-bands'
import { cleanup, render, screen } from '@testing-library/react'
import { toolInBand, toolOpensAtBand } from '../src/lib/tool-opens-at'
import { kidsTools, kidsToolsInBand, staffTools } from './learner-tools-fixtures'
import { naFaixa } from './support/plataforma'
import { fingirNavegacao } from './support/rota'

/** As portas das ferramentas: fora do acesso, de outra faixa e o Estúdio sem blocos. */
await fingirNavegacao({
  usePathname: () => '/molda',
  useRouter: () => ({ refresh() {} }),
})
const { EstudioSemBlocos, FerramentaDeOutraFaixa, FerramentaForaDoAcesso } = await import(
  '../src/components/kids/ferramenta-fechada'
)
afterEach(cleanup)

const FERRAMENTAS = ['estudio', 'pinta', 'molda', 'pensa'] as const
const externo = () => document.querySelector('a[target="_blank"]')?.getAttribute('href') ?? null

describe('a faixa vem da política das faixas, nunca digitada', () => {
  test('cada ferramenta chega na faixa que a política padrão diz', () => {
    const faisca = kidsToolsInBand('faisca')
    expect(toolOpensAtBand('estudio-completo', faisca)).toBeNull()
    expect(toolInBand('estudio-completo', faisca)).toBe(true)
    // O quadro manual do Pensa está disponível desde a entrada; a IA tem autorização própria.
    expect(toolOpensAtBand('pensa', faisca)).toBeNull()
    expect(toolInBand('pensa', kidsTools(['pensa']))).toBe(true)
  })

  test('sem as ferramentas, sem faixa conhecida ou na equipe, nenhuma faixa é citada', () => {
    for (const tools of [null, kidsToolsInBand(null), staffTools])
      expect(toolOpensAtBand('pensa', tools)).toBeNull()
    expect(toolInBand('pensa', null)).toBe(false)
  })
})

describe('fora do acesso da conta', () => {
  test('nenhuma faixa vê oferta ou convite para comprar ao abrir uma ferramenta sem acesso', () => {
    for (const faixa of AGE_BANDS) {
      for (const ferramenta of FERRAMENTAS) {
        const { container } = render(<FerramentaForaDoAcesso ferramenta={ferramenta} />, {
          wrapper: naFaixa(faixa),
        })
        expect(screen.getByRole('heading', { name: /não está disponível agora/ })).toBeTruthy()
        for (const link of screen.getAllByRole('link', { name: 'Voltar para Criar' }))
          expect(link.getAttribute('href')).toBe('/criar')
        expect(container.querySelector('.kz-foto img')?.getAttribute('src')).toBe(
          `/ilustra/ferramentas/${ferramenta}.webp`,
        )
        expect(externo()).toBeNull()
        expect(container.textContent).not.toMatch(
          /assinatura|R\$|Comunidade|comprar|tudo liberado/i,
        )
        cleanup()
      }
    }
  })

  test('quem já usava lê que o que fez continua guardado, em todas as faixas', () => {
    for (const faixa of AGE_BANDS) {
      const { container } = render(<FerramentaForaDoAcesso ferramenta="pensa" earned />, {
        wrapper: naFaixa(faixa),
      })
      expect([faixa, container.textContent?.includes('Suas ideias continuam guardadas.')]).toEqual([
        faixa,
        true,
      ])
      cleanup()
    }
  })

  test('ao retomar criações, a ajuda respeita a autonomia da faixa', () => {
    for (const faixa of AGE_BANDS) {
      render(<FerramentaForaDoAcesso ferramenta="molda" earned />, { wrapper: naFaixa(faixa) })
      if (faixa === 'realizador') {
        expect(screen.getByRole('link', { name: 'Consultar ajuda' }).getAttribute('href')).toBe(
          '/como-fazer',
        )
        expect(screen.queryByRole('button', { name: /responsável|família/ })).toBeNull()
      } else {
        expect(
          screen.getByRole('button', { name: /Pedir ajuda|Avisar meu responsável/ }),
        ).toBeTruthy()
      }
      expect(externo()).toBeNull()
      cleanup()
    }
  })
})

describe('de outra faixa', () => {
  test('a Faísca volta às ferramentas dela quando a novidade ainda não abriu', () => {
    render(<FerramentaDeOutraFaixa ferramenta="molda" opensAt="explorador" />, {
      wrapper: naFaixa('faisca'),
    })
    expect(screen.getByRole('heading', { name: 'Esta espera você crescer!' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Ver as minhas' }).getAttribute('href')).toBe('/criar')
  })
  test('o nome da faixa e, até o Explorador, o Molda como saída', () => {
    render(<FerramentaDeOutraFaixa ferramenta="estudio" opensAt="construtor" moldaAberto />, {
      wrapper: naFaixa('explorador'),
    })
    expect(
      screen.getByRole('heading', { name: 'O Estúdio chega na faixa Construtor' }),
    ).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Abrir o Molda' }).getAttribute('href')).toBe('/molda')
    cleanup()
    render(<FerramentaDeOutraFaixa ferramenta="estudio" opensAt={null} moldaAberto />, {
      wrapper: naFaixa('construtor'),
    })
    expect(screen.queryByRole('link', { name: 'Abrir o Molda' }) === null).toBe(true)
    expect(screen.getByRole('link', { name: 'Ver as minhas trilhas' })).toBeTruthy()
    expect(document.body.textContent).toContain('Nas aulas, você continua usando o Estúdio')
  })
})

test('o Estúdio sem blocos leva aos cursos', () => {
  for (const [faixa, botao] of [
    ['faisca', 'Ir para a aula'],
    ['explorador', 'Ver os cursos'],
    ['construtor', 'Ir para as trilhas'],
    ['realizador', 'Ir para as trilhas'],
  ] as const) {
    render(<EstudioSemBlocos />, { wrapper: naFaixa(faixa) })
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      faixa === 'faisca' ? 'Criar' : 'Meus jogos',
    )
    expect(screen.getByRole('link', { name: botao }).getAttribute('href')).toBe('/trilhas')
    cleanup()
  }
})
