import { afterEach, describe, expect, test } from 'bun:test'
import { AGE_BANDS } from '@sistemazero/core/age-bands'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { toolInBand, toolOpensAtBand } from '../src/lib/tool-opens-at'
import { kidsTools, kidsToolsInBand, staffTools } from './learner-tools-fixtures'
import { naFaixa } from './support/plataforma'
import { fingirNavegacao } from './support/rota'

/** As portas das ferramentas: fora do acesso, de outra faixa e o Estúdio sem blocos. */
await fingirNavegacao({
  usePathname: () => '/molda',
  useRouter: () => ({ refresh() {} }),
})
const { EstudioSemBlocos, FerramentaDeOutraFaixa, FerramentaForaDoAcesso, fraseDaComunidade } =
  await import('../src/components/kids/ferramenta-fechada')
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
  test('até o Explorador: mostrar para um adulto, sem a oferta', () => {
    for (const faixa of ['faisca', 'explorador'] as const) {
      const { container } = render(<FerramentaForaDoAcesso ferramenta="molda" />, {
        wrapper: naFaixa(faixa),
      })
      expect(screen.getByRole('heading', { name: 'O Molda ainda não abre para você' })).toBeTruthy()
      expect(screen.getByRole('button', { name: 'Mostrar para um adulto' })).toBeTruthy()
      expect([faixa, externo()]).toEqual([faixa, null])
      expect(container.textContent).not.toMatch(/assinatura|R\$|Comunidade/)
      cleanup()
    }
  })

  test('do Construtor em diante: o que tem dentro e o caminho da Comunidade, com o endereço medido', () => {
    for (const ferramenta of FERRAMENTAS) {
      render(<FerramentaForaDoAcesso ferramenta={ferramenta} />, { wrapper: naFaixa('arquiteto') })
      expect(screen.getByRole('heading', { name: 'O que tem dentro' })).toBeTruthy()
      expect(screen.getAllByRole('listitem')).toHaveLength(3)
      expect(externo()).toBe(
        `https://sistemazero.com.br/kids/comunidade-dos-criadores/oferta/continuar?utm_source=plataforma&utm_medium=app&utm_content=ferramenta-${ferramenta}&lugar=crianca-produto-fechado`,
      )
      cleanup()
    }
  })

  test('o Construtor e o Inventor passam por "Um adulto está aqui"; o Realizador já é adulto', () => {
    for (const faixa of ['construtor', 'inventor'] as const) {
      render(<FerramentaForaDoAcesso ferramenta="pinta" />, { wrapper: naFaixa(faixa) })
      expect([faixa, externo()]).toEqual([faixa, null])
      fireEvent.click(screen.getByRole('button', { name: 'Ver com o meu responsável' }))
      expect(
        screen.getByRole('link', { name: 'Um adulto está aqui' }).getAttribute('href'),
      ).toContain('utm_content=ferramenta-pinta')
      cleanup()
    }
    const { container } = render(<FerramentaForaDoAcesso ferramenta="pinta" />, {
      wrapper: naFaixa('realizador'),
    })
    expect(screen.getByRole('link', { name: 'Conhecer a Comunidade' })).toBeTruthy()
    expect(container.textContent).not.toContain('responsável')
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

  test('as frases não prometem tudo de uma vez e seguem a Light Copy', () => {
    expect(fraseDaComunidade('pensa', 'arquiteto', 'visionario')).toBe(
      'Na Comunidade, cada faixa traz ferramentas novas. O Pensa chega na faixa Visionário. Chame o seu responsável para ver com você como entrar na Comunidade.',
    )
    for (const ferramenta of FERRAMENTAS)
      for (const frase of [
        fraseDaComunidade(ferramenta, 'construtor'),
        fraseDaComunidade(ferramenta, 'realizador', null, true),
      ])
        expect({ frase, ruim: /[!?—–]|tudo liberado/iu.test(frase) }).toEqual({
          frase,
          ruim: false,
        })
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
