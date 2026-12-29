import { describe, expect, test } from 'bun:test'
import { Shirt, Smile } from 'lucide-react'
import { renderToStaticMarkup as html } from 'react-dom/server'
import {
  Amostras,
  Familias,
  MesaDeMontar,
  Moedas,
  PecaDaLoja,
  Prateleira,
  Setas,
} from '../../src/kids/loja'

/** As peças de quem escolhe roupa e móvel. */
const nada = () => {}

describe('Moedas', () => {
  test('o número vem falado por inteiro, também no singular e na conta da equipe', () => {
    expect(html(<Moedas quantas={120} />)).toContain('aria-label="120 moedas"')
    expect(html(<Moedas quantas={1} />)).toContain('aria-label="1 moeda"')
    expect(html(<Moedas quantas={0} semLimite />)).toContain('aria-label="Moedas sem limite"')
  })
})

describe('Setas', () => {
  test('cada seta diz para onde a peça anda', () => {
    const setas = html(<Setas rotulo="Mudar de lugar" onMover={nada} />)
    expect(setas).toContain('aria-label="Mudar de lugar"')
    for (const nome of ['Para trás', 'Para a esquerda', 'Para a direita', 'Para a frente'])
      expect(setas).toContain(`aria-label="${nome}"`)
  })
})

describe('Famílias e prateleira', () => {
  test('cada família é um botão com desenho e palavra, e a aberta fica marcada', () => {
    const familias = html(
      <Familias
        rotulo="Partes"
        colunas={5}
        aberta="roupa"
        onAbrir={nada}
        itens={[
          { id: 'rosto', nome: 'Rosto', icone: Smile },
          { id: 'roupa', nome: 'Roupa', icone: Shirt },
          { id: 'meias', nome: 'Meias', figura: <img src="/meias.webp" alt="" /> },
        ]}
      />,
    )
    expect(familias.match(/aria-pressed="true"/g)).toHaveLength(1)
    expect(familias).toContain('--kz-colunas:5')
    expect(familias).toContain('src="/meias.webp"')
    for (const nome of ['Rosto', 'Roupa', 'Meias'])
      expect(familias).toContain(`<span>${nome}</span>`)
  })

  test('a família que abre uma tela vem com o desenho grande, na cor dela', () => {
    const itens = [{ id: 'luzes', nome: 'Luzes', icone: Smile, cor: 'laranja' }] as const
    const familias = (grandes: boolean) =>
      html(
        <Familias
          rotulo="Peças"
          colunas={2}
          aberta={null}
          onAbrir={nada}
          itens={itens}
          grandes={grandes}
        />,
      )
    expect(familias(true)).toContain('data-grandes="true"')
    expect(familias(true)).toContain('--kz-laranja')
    expect(familias(false)).not.toContain('--kz-laranja')
  })

  test('a peça diz o nome e o que falta para tê-la, mesmo sem o nome à vista', () => {
    const paga = html(
      <PecaDaLoja nome="Chapéu" semNome figura={<i />} estado="É seu" preco={30} onClick={nada} />,
    )
    expect(paga).toContain('aria-label="Chapéu, custa 30 moedas"')
    expect(paga).not.toContain('kz-peca__nome')
    const minha = html(<PecaDaLoja nome="Chapéu" figura={<i />} estado="Usando" escolhida />)
    expect(minha).toContain('aria-label="Chapéu, Usando"')
    expect(minha).toContain('aria-pressed="true"')
    const textura = html(<PecaDaLoja nome="Madeira" figura={<i />} onClick={nada} />)
    expect(textura).toContain('aria-label="Madeira"')
    expect(textura).not.toContain('kz-peca__estado')
    expect(html(<Prateleira colunas={3}>{null}</Prateleira>)).toStartWith('<ul')
  })

  test('a cor escolhida tem o desenho de certo, não só o contorno', () => {
    const cores = html(
      <Amostras
        rotulo="A cor"
        escolhida="azul"
        onEscolher={nada}
        opcoes={[
          { id: 'azul', nome: 'Azul', fundo: 'blue' },
          { id: 'rosa', nome: 'Rosa', fundo: 'pink' },
        ]}
      />,
    )
    expect(cores.match(/<svg/g)).toHaveLength(1)
    expect(cores).toContain('aria-label="Rosa"')
  })
})

test('a mesa: um título só, a cena com nome e o pé dentro do painel', () => {
  const mesa = html(
    <MesaDeMontar
      montando="quarto"
      barra={<header />}
      titulo="Meu quarto"
      rotulo="O seu quarto"
      cena={<canvas />}
      painel={<p>peças</p>}
      rotuloDoPainel="Escolhas do quarto"
      pe={<button type="button">Tirar foto</button>}
    />,
  )
  expect(mesa.match(/<h1/g)).toHaveLength(1)
  expect(mesa).toContain('aria-label="O seu quarto"')
  expect(mesa).toMatch(/aria-label="Escolhas do quarto".*Tirar foto/)
  expect(mesa).not.toContain('kz-montar__em-cima')
})
