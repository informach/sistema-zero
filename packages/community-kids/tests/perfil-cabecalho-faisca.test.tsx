import { afterEach, describe, expect, mock, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { cleanup, render } from '@testing-library/react'

/**
 * Marco C (C6, pedido da dona): o cabeçalho do Meu espaço da Faísca com o avatar num círculo
 * centrado (não mais o arco cortado pela borda) e tudo num lugar só: o selo da faixa embaixo do
 * nome, as estrelas e o aviso do ranking à direita, e o "Editar perfil" junto do "Meu personagem" e
 * do "Meu quarto", os três da mesma largura. O cartão repetido de baixo sai.
 */
const navigation = await import('next/navigation')
mock.module('next/navigation', () => ({
  ...navigation,
  useRouter: () => ({ refresh() {}, push() {} }),
}))
const { FaiscaEspacoTopo } = await import('../src/components/kids/faisca/faisca-espaco')
const { EditarPerfilBotao } = await import('../src/app/(app)/perfil/profile-client')
afterEach(cleanup)

describe('o cabeçalho do Meu espaço da Faísca', () => {
  test('o avatar é um círculo centrado na vertical, com borda e relevo, sem encostar nas bordas', () => {
    const view = render(<FaiscaEspacoTopo nome="Lia" fotoDoAvatar={null} trilhas={null} />)
    const secao = view.getByRole('region', { name: 'O espaço de Lia' })
    expect(secao.className).toContain('items-center')
    expect(secao.className).toContain('p-8')
    const avatar = secao.querySelector('[data-avatar-do-espaco]') as HTMLElement
    expect(avatar.className).toContain('rounded-full')
    expect(avatar.className).toContain('size-40')
    expect(avatar.className).not.toContain('rounded-t-full')
    expect(avatar.className).not.toContain('-mb-1')
    expect(avatar.className).toContain('0_8px_0_6px')
  })

  test('a faixa embaixo do nome, e o "Editar perfil" junto dos outros botões', () => {
    const view = render(
      <FaiscaEspacoTopo
        nome="Lia"
        fotoDoAvatar={null}
        trilhas={null}
        selos={<span>Faixa Faísca</span>}
        editar={<EditarPerfilBotao profileId="p" className="fx-botao fx-botao--branco" />}
      />,
    )
    const nome = view.getByRole('heading', { name: 'Lia' })
    expect(nome.nextElementSibling?.textContent).toContain('Faixa Faísca')
    const editar = view.getByRole('button', { name: 'Editar perfil' })
    const quarto = view.getByRole('link', { name: 'Meu quarto' })
    expect(editar.parentElement === quarto.parentElement).toBe(true)
    // O mesmo desenho de botão branco do "Meu personagem" e do "Meu quarto".
    expect(editar.className).toContain('fx-botao--branco')
    expect(quarto.className).toContain('fx-botao--branco')
  })

  test('as estrelas e o ranking à direita, e os três botões numa fileira de mesma largura', () => {
    const view = render(
      <FaiscaEspacoTopo
        nome="Lia"
        fotoDoAvatar={null}
        trilhas={null}
        selos={<span>Faixa Faísca</span>}
        ranking={<span>O ranking geral não faz parte deste espaço</span>}
        editar={<EditarPerfilBotao profileId="p" className="fx-botao fx-botao--branco" />}
      />,
    )
    const coluna = view.container.querySelector('[data-estrelas-do-espaco]') as HTMLElement
    expect(coluna.textContent).toContain('0 estrelas acesas')
    expect(coluna.textContent).toContain('O ranking geral não faz parte deste espaço')
    // O ranking não fica mais embaixo do nome, junto da faixa.
    const nome = view.getByRole('heading', { name: 'Lia' })
    expect(nome.nextElementSibling?.textContent).not.toContain('ranking')
    const botoes = view.container.querySelector('[data-botoes-do-espaco]') as HTMLElement
    expect(botoes.className).toContain('sm:grid-cols-3')
    expect(botoes.children.length).toBe(3)
  })

  test('a página não repete o cartão do perfil na Faísca', () => {
    const fonte = readFileSync(
      join(import.meta.dir, '..', 'src', 'app', '(app)', 'perfil', 'page.tsx'),
      'utf8',
    )
    expect(fonte).toContain("band === 'faisca' ? null : (")
    expect(fonte).toContain('<EditarPerfilBotao')
  })
})
