import { describe, expect, test } from 'bun:test'
import { BUILTIN_ART } from '@sistemazero/edisvg/builtins'
import { renderToStaticMarkup } from 'react-dom/server'
import { AvisoDaFerramenta, PortaDoArquipelago } from '../src/components/arquipelago-porta'

const porta = (estado: 'carregando' | 'indisponivel' | 'erro') =>
  renderToStaticMarkup(<PortaDoArquipelago estado={estado} voltarPara="/inicio" />)

describe('a porta do Arquipélago no Kids', () => {
  test('o Zappy acende o caminho', () => {
    expect(porta('carregando')).toContain(BUILTIN_ART.happy.poster.url)
    expect(porta('carregando')).toContain('O Zappy está acendendo')
  })

  test('esperando não oferece botão; os outros estados levam de volta', () => {
    expect(porta('carregando')).not.toContain('href="/inicio"')
    expect(porta('indisponivel')).toContain('href="/inicio"')
    expect(porta('indisponivel')).not.toContain('Tentar de novo')
    expect(porta('erro')).toContain('Tentar de novo')
    expect(porta('erro')).toContain('href="/inicio"')
  })

  test('os botões são os do design system: azul tenta de novo, amarelo segue, branco é a outra escolha', () => {
    expect(porta('erro')).toContain('kz-botao--denovo')
    expect(porta('erro')).toContain('kz-botao--branco')
    expect(porta('indisponivel')).toContain('kz-botao--seguir')
  })

  test('o estado é anunciado e o texto segue as regras da casa', () => {
    for (const estado of ['carregando', 'indisponivel', 'erro'] as const) {
      const html = porta(estado)
      expect(html).toContain('aria-live="polite"')
      const texto = html.replace(/<[^>]+>/g, ' ')
      expect(texto).not.toContain('!')
      expect(texto).not.toContain('—')
      expect(texto).not.toContain('…')
    }
  })
})

describe('o aviso da ferramenta por cima do jogo', () => {
  test('diz qual ferramenta está abrindo, sem botão enquanto espera', () => {
    const html = renderToStaticMarkup(<AvisoDaFerramenta ferramenta="molda" falhou={false} />)
    expect(html).toContain('Abrindo o Molda')
    expect(html).toContain('role="status"')
    expect(html).not.toContain('<button')
  })

  test('na falha, avisa que o jogo ficou pausado e devolve ao jogo', () => {
    const html = renderToStaticMarkup(
      <AvisoDaFerramenta ferramenta="estudio" falhou onVoltar={() => {}} />,
    )
    expect(html).toContain('O Estúdio não abriu agora')
    expect(html).toContain('role="alert"')
    expect(html).toContain('Voltar ao jogo')
  })
})
