import { afterAll, afterEach, beforeAll, expect, mock, test } from 'bun:test'
import type { AgeBand } from '@sistemazero/core/age-bands'
import {
  ComAjudaAoLado,
  useAjudaAoLado,
} from '@sistemazero/member-shell/components/creator/ajuda-ao-lado'
import { LugarDoPainel, PecasDoKids } from '@sistemazero/ui/kids'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'

type Ferramenta = Parameters<typeof useAjudaAoLado>[0]

const ASSUNTOS = [
  { id: '1', slug: 'pinta-camada', title: 'Usar uma camada nova', toolRef: 'pinta', position: 2 },
  { id: '2', slug: 'pinta-carinha', title: 'Trocar a carinha', toolRef: 'pinta', position: 1 },
  { id: '3', slug: 'molda-cone', title: 'Deitar o cone', toolRef: 'molda', position: 1 },
].map((assunto) => ({
  ...assunto,
  collectionId: 'c',
  collectionSlug: 'c',
  summary: 'Um resumo.',
  keywords: [],
  searchText: assunto.title.toLowerCase(),
  updatedAt: '2026-12-25T12:00:00.000Z',
}))

const pedidos: string[] = []
let responde = true
const resposta = mock(async (url: string | URL | Request) => {
  const caminho = String(url)
  pedidos.push(caminho)
  if (!responde) return new Response('{}', { status: 503 })
  const slug = caminho.split('/api/ajuda/assuntos/')[1]
  return Response.json(
    slug
      ? {
          ...ASSUNTOS.find((assunto) => assunto.slug === slug),
          steps: [{ id: 'a', title: 'Abra Carinhas', body: 'Fica na barra.' }],
        }
      : { tutorials: ASSUNTOS },
  )
})
const fetchDeVerdade = globalThis.fetch
beforeAll(() => {
  globalThis.fetch = resposta as unknown as typeof fetch
})
afterAll(() => {
  globalThis.fetch = fetchDeVerdade
})

afterEach(() => {
  cleanup()
  pedidos.length = 0
  responde = true
})

function Oficina({
  ferramenta,
  faixa,
  comLugar,
}: {
  ferramenta: Ferramenta
  faixa: AgeBand | null
  comLugar: boolean
}) {
  const { askHelp, ajuda } = useAjudaAoLado(ferramenta, faixa, true, '12345678-perfil')
  return (
    <ComAjudaAoLado ajuda={ajuda}>
      {askHelp ? (
        <button type="button" onClick={askHelp.onNavigate}>
          {askHelp.label}
        </button>
      ) : null}
      <main>
        <textarea aria-label="O trabalho" />
        {comLugar ? <LugarDoPainel /> : null}
      </main>
    </ComAjudaAoLado>
  )
}

function abrir(ferramenta: Ferramenta, faixa: AgeBand, comLugar = true) {
  const tela = render(
    <PecasDoKids chamarAdulto={() => <button type="button">Chamar um adulto</button>}>
      <Oficina ferramenta={ferramenta} faixa={faixa} comLugar={comLugar} />
    </PecasDoKids>,
  )
  const botao = screen.getByRole('button', { name: /^(Me ajuda|Como fazer)$/ })
  botao.focus()
  fireEvent.click(botao)
  return { tela, botao }
}

const passosDe = () => screen.getAllByRole('listitem').map((item) => item.textContent)

test('fora do Kids e sem faixa não há ajuda na barra', () => {
  render(<Oficina ferramenta="pinta" faixa="realizador" comLugar />)
  expect(screen.queryByRole('button') === null).toBe(true)
  cleanup()
  render(
    <PecasDoKids>
      <Oficina ferramenta="pinta" faixa={null} comLugar />
    </PecasDoKids>,
  )
  expect(screen.queryByRole('button') === null).toBe(true)
})

test('Faísca: uma janela com três figuras, a volta e o adulto', () => {
  abrir('pinta', 'faisca')
  const janela = screen.getByRole('dialog', { name: 'Vamos desenhar?' })
  expect(passosDe()).toEqual(['Escolha o lápis', 'Escolha a cor', 'Passe o dedo'])
  expect(within(janela).getByRole('button', { name: 'Chamar um adulto' }).tagName).toBe('BUTTON')
  expect(pedidos).toEqual([])
  fireEvent.click(within(janela).getByRole('button', { name: 'Voltar ao desenho' }))
  expect(screen.queryByRole('dialog') === null).toBe(true)
})

test('Explorador: a coluna abre no lugar da ferramenta, com três passos e o adulto', async () => {
  const { botao } = abrir('pinta', 'explorador')
  const painel = screen.getByRole('complementary', { name: 'Me ajuda' })
  expect(painel.closest('main') !== null).toBe(true)
  expect(screen.queryByRole('dialog') === null).toBe(true)
  expect(passosDe()).toEqual([
    '1Toque em Balde.',
    '2Escolha uma cor.',
    '3Toque na parte do desenho.',
  ])
  expect(within(painel).queryByRole('textbox') === null).toBe(true)
  // Os assuntos do Pinta, na ordem da equipe; os do Molda ficam de fora.
  await waitFor(() =>
    expect(passosDe().slice(3)).toEqual(['Trocar a carinha', 'Usar uma camada nova']),
  )
  expect(within(painel).getByRole('button', { name: 'Chamar um adulto' }).tagName).toBe('BUTTON')
  fireEvent.keyDown(painel, { key: 'Escape' })
  expect(screen.queryByRole('complementary') === null).toBe(true)
  expect(document.activeElement === botao).toBe(true)
})

test('um assunto abre dentro da coluna e volta', async () => {
  abrir('pinta', 'construtor')
  fireEvent.click(await screen.findByRole('button', { name: 'Trocar a carinha' }))
  await screen.findByText('Fica na barra.')
  expect(screen.getByRole('complementary', { name: 'Trocar a carinha' }).tagName).toBe('ASIDE')
  fireEvent.click(screen.getByRole('button', { name: 'Voltar para a ajuda' }))
  expect(screen.getByRole('complementary', { name: 'Como fazer' }).tagName).toBe('ASIDE')
})

test('do Construtor em diante a coluna procura e leva à página inteira em outra aba', async () => {
  abrir('molda', 'inventor')
  await screen.findByRole('button', { name: 'Deitar o cone' })
  fireEvent.change(screen.getByRole('searchbox', { name: 'Procurar' }), {
    target: { value: 'carinha' },
  })
  expect(passosDe()).toEqual(['Trocar a carinha'])
  fireEvent.change(screen.getByRole('searchbox', { name: 'Procurar' }), {
    target: { value: 'xyz' },
  })
  expect(screen.getByRole('status').textContent).toBe('Não achei. Tente outra palavra.')
  const tudo = screen.getByRole('link', { name: /Ver tudo em Como fazer/ })
  expect(tudo.getAttribute('href')).toBe('/como-fazer')
  expect(tudo.getAttribute('target')).toBe('_blank')
})

test('sem a lista, os passos continuam; sem o assunto, dá para tentar de novo', async () => {
  responde = false
  abrir('pensa', 'arquiteto')
  await waitFor(() => expect(pedidos).toEqual(['/api/ajuda/assuntos']))
  expect(passosDe().length).toBe(3)
  cleanup()
  responde = true
  abrir('pinta', 'arquiteto')
  const assunto = await screen.findByRole('button', { name: 'Trocar a carinha' })
  responde = false
  fireEvent.click(assunto)
  const denovo = await screen.findByRole('button', { name: 'Tentar de novo' })
  responde = true
  fireEvent.click(denovo)
  await screen.findByText('Fica na barra.')
})

test('as cinco ferramentas têm três passos em todas as faixas com coluna', () => {
  for (const ferramenta of ['estudio', 'pinta', 'molda', 'pensa', 'sonora'] as const)
    for (const faixa of ['explorador', 'construtor', 'realizador'] as const) {
      abrir(ferramenta, faixa)
      expect([ferramenta, faixa, passosDe().length]).toEqual([ferramenta, faixa, 3])
      cleanup()
    }
})

test('sem lugar marcado pela ferramenta, a coluna abre ao lado dela inteira', () => {
  abrir('estudio', 'explorador', false)
  const painel = screen.getByRole('complementary', { name: 'Me ajuda' })
  expect(painel.closest('.kz-com-painel > .kz-lugar-do-painel') !== null).toBe(true)
})

test('o leitor dos assuntos vem com o assunto, e não com a ferramenta', async () => {
  // Ele traz o player de vídeo e o catálogo das aulas: na abertura, atrasa todas as ferramentas.
  const fonte = await Bun.file(
    new URL('../../member-shell/src/components/creator/ajuda-ao-lado.tsx', import.meta.url),
  ).text()
  expect(fonte).toContain("import('../help-tutorial-view')")
  expect(fonte).not.toContain("from '../help-tutorial-view'")
})
