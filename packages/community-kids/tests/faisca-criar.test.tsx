import { afterEach, describe, expect, mock, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { kidsPageCopy } from '@sistemazero/core/kids-platform'
import { CREATOR_GALLERY_BAND_COPY } from '@sistemazero/ui/creator-gallery-band'
import { cleanup, fireEvent, render } from '@testing-library/react'
import type { FaiscaEscolha } from '../src/components/kids/faisca/faisca-criar'
import type { HomeCreation } from '../src/lib/home-model'
import { naFaixa } from './support/plataforma'

const navigation = await import('next/navigation')
mock.module('next/navigation', () => ({ ...navigation, useRouter: () => ({ refresh() {} }) }))
const { FAISCA_ESCOLHA, FaiscaCriar, criacoesVazias, falaDoCriar } = await import(
  '../src/components/kids/faisca/faisca-criar'
)
afterEach(cleanup)

const TODAS = ['pinta', 'molda', 'estudio-completo', 'pensa'] as const
const GALERIA = { pinta: 'pinta', molda: 'molda', 'estudio-completo': 'estudio', pensa: 'pensa' }
const FALA = kidsPageCopy('faisca').create

function criacao(n: number, tool: HomeCreation['tool'] = 'pinta'): HomeCreation {
  return {
    kind: 'creation',
    title: `Criação ${n}`,
    href: `/pinta?abrir=${n}`,
    description: '',
    coverImageUrl: null,
    updatedAt: new Date(Date.UTC(2026, 11, 16 - n)).toISOString(),
    tool,
  } as HomeCreation
}

const abertas: FaiscaEscolha[] = TODAS.map((id) => ({
  id,
  frase: `no ${id}`,
  estado: { tipo: 'abre' as const, href: `/${id}` },
}))

function renderCriar(props: Partial<Parameters<typeof FaiscaCriar>[0]> = {}) {
  return render(<FaiscaCriar fala={FALA} escolhas={abertas} criacoes={[]} completo {...props} />, {
    wrapper: naFaixa('faisca'),
  })
}

describe('as palavras do Criar da Faísca', () => {
  test('cada escolha tem o nome do botão grande da galeria que ela abre', () => {
    for (const id of TODAS)
      expect([id, FAISCA_ESCOLHA[id]]).toEqual([
        id,
        CREATOR_GALLERY_BAND_COPY[GALERIA[id] as keyof typeof CREATOR_GALLERY_BAND_COPY].faisca
          .start,
      ])
  })

  test('a fala do Zappy cita as quatro escolhas com as mesmas palavras', () => {
    for (const id of TODAS)
      expect([id, FALA.includes(FAISCA_ESCOLHA[id].toLowerCase())]).toEqual([id, true])
  })

  test('o desenho do bloco Criar no Início tem as mesmas ferramentas, na mesma ordem', () => {
    const raiz = join(import.meta.dir, '..', 'src')
    const inicio = readFileSync(join(raiz, 'components/kids/home/faisca-home.tsx'), 'utf8')
    const criar = readFileSync(join(raiz, 'app/(app)/criar/page.tsx'), 'utf8')
    const ordem = "['pinta', 'molda', 'estudio-completo', 'pensa'] as const"
    expect([inicio.includes(ordem), criar.includes(ordem)]).toEqual([true, true])
  })

  test('o Ouvir lê a tela inteira e nunca os nomes das criações', () => {
    expect(falaDoCriar(FALA, abertas, null)).toEqual([
      'Criar',
      FALA,
      'Desenhar',
      'Montar',
      'Criar um jogo',
      'Nova ideia',
      'Minhas criações',
    ])
    expect(falaDoCriar(FALA, abertas.slice(0, 3), criacoesVazias(3)).at(-1)).toBe(
      'Ainda não tem criação aqui. Escolha uma das três e faça a primeira!',
    )
  })
})

describe('a tela', () => {
  test('o Continuar abre a criação mais recente e as quatro escolhas ficam juntas', () => {
    const view = renderCriar({ criacoes: [criacao(1), criacao(2, 'pensa')] })
    expect(view.getByText(FALA)).toBeTruthy()
    const continuar = view.getByRole('link', { name: 'Continuar' })
    expect(continuar.getAttribute('href')).toBe('/pinta?abrir=1')
    const escolhas = view.getByRole('navigation', { name: 'Escolha o que fazer' })
    expect([...escolhas.querySelectorAll('a')].map((a) => a.getAttribute('href'))).toEqual([
      '/pinta',
      '/molda',
      '/estudio-completo',
      '/pensa',
    ])
    expect(escolhas.textContent?.includes('Nova ideiano pensa')).toBe(true)
    expect(view.getByRole('heading', { name: 'Minhas criações' })).toBeTruthy()
  })

  test('Minhas criações mostra quatro e o "Ver mais criações" traz as próximas', () => {
    const criacoes = Array.from({ length: 14 }, (_, n) => criacao(n + 1))
    const view = renderCriar({ criacoes })
    const lista = () => view.getByRole('heading', { name: 'Minhas criações' }).parentElement
    const nomes = () =>
      [...(lista()?.querySelectorAll('li') ?? [])].map((li) => li.textContent).length
    expect(nomes()).toBe(4)
    fireEvent.click(view.getByRole('button', { name: 'Ver mais criações' }))
    expect(nomes()).toBe(12)
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Criação 5')
    fireEvent.click(view.getByRole('button', { name: 'Ver mais criações' }))
    expect(nomes()).toBe(14)
    expect(view.queryByRole('button', { name: 'Ver mais criações' }) === null).toBe(true)
  })

  test('primeira vez: sem Continuar, com o convite no molde do vazio das galerias', () => {
    const view = renderCriar()
    expect(view.queryByRole('link', { name: 'Continuar' }) === null).toBe(true)
    expect(
      view.getByText('Ainda não tem criação aqui. Escolha uma das quatro e faça a primeira!'),
    ).toBeTruthy()
  })

  test('as criações não vieram: o recado diz que continuam guardadas', () => {
    for (const props of [
      { criacoes: null, completo: false },
      { criacoes: [], completo: false },
    ]) {
      const view = renderCriar(props)
      expect(view.getByRole('status').textContent).toContain(
        'Suas criações não vieram agora. Elas continuam guardadas.',
      )
      expect(view.getByRole('button', { name: 'Tentar de novo' })).toBeTruthy()
      cleanup()
    }
  })

  test('fora do acesso da conta, o bloco chama um adulto; com a consulta falha, não leva a nada', () => {
    const view = renderCriar({
      escolhas: [
        abertas[0]!,
        { id: 'molda', frase: 'no Molda', estado: { tipo: 'adulto' } },
        { id: 'pensa', frase: 'no Pensa', estado: { tipo: 'fechada' } },
      ],
    })
    const escolhas = view.getByRole('navigation', { name: 'Escolha o que fazer' })
    expect(escolhas.querySelectorAll('a')).toHaveLength(1)
    const adulto = view.getByRole('button', { name: /Montar.*Chamar um adulto/ })
    expect(adulto.querySelector('[data-tool-art="molda"]') !== null).toBe(true)
    expect(escolhas.textContent?.includes('Nova ideiaAgora não abre')).toBe(true)
  })
})
