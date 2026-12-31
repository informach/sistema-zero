import { afterEach, describe, expect, mock, test } from 'bun:test'
import { AGE_BANDS } from '@sistemazero/core/age-bands'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { AltoDaPagina } from '../src/components/kids/moldura/alto-da-pagina'
import { altoDoCaminho } from '../src/components/kids/moldura/lugares'
import { Numeros } from '../src/components/kids/moldura/numeros'
import { PlatformSupports } from '../src/components/kids/platform-supports'

/** O alto de toda página: a mesma peça nas sete faixas, na ordem Voltar, título, Ouvir e Apoios. */
afterEach(cleanup)

const naPlataforma = (alto: ReactNode) =>
  render(
    <PlatformSupports viewerId="ana" band="explorador" readOnly>
      {alto}
    </PlatformSupports>,
  )

describe('AltoDaPagina', () => {
  test('Voltar, título, ação e Apoios, nesta ordem', () => {
    naPlataforma(
      <AltoDaPagina
        titulo="Minhas criações"
        fala={null}
        voltar={{ href: '/criar', label: 'Voltar para Criar' }}
      >
        <button type="button">Novo projeto</button>
      </AltoDaPagina>,
    )
    const volta = screen.getByRole('link', { name: 'Voltar para Criar' })
    expect(volta.getAttribute('href')).toBe('/criar')
    const ordem = [
      volta,
      screen.getByRole('heading', { level: 1, name: 'Minhas criações' }),
      screen.getByRole('button', { name: 'Novo projeto' }),
      screen.getByRole('button', { name: 'Apoios' }),
    ]
    for (const [i, peca] of ordem.slice(1).entries())
      expect(
        Boolean(
          (ordem[i] as Element).compareDocumentPosition(peca) & Node.DOCUMENT_POSITION_FOLLOWING,
        ),
      ).toBe(true)
  })

  test('sem título, ficam o Voltar e os Apoios: o título mora no destaque da página', () => {
    naPlataforma(
      <AltoDaPagina
        titulo={null}
        fala={null}
        voltar={{ href: '/trilhas', label: 'Voltar para Aprender' }}
      />,
    )
    expect(screen.queryByRole('heading') === null).toBe(true)
    expect(screen.getAllByRole('link').length).toBe(1)
    const botoes = screen.getAllByRole('button').filter((item) => !item.closest('[popover]'))
    expect(botoes).toEqual([screen.getByRole('button', { name: 'Apoios' })])
  })

  test('uma tela aberta dentro da página volta por um botão e leva o foco ao título', () => {
    const voltar = mock(() => {})
    naPlataforma(
      <AltoDaPagina
        titulo="A ponte do castelo"
        fala={null}
        voltar={{ label: 'Voltar para o Mural', onClick: voltar }}
        levaOFoco
      />,
    )
    expect(document.activeElement?.textContent).toBe('A ponte do castelo')
    fireEvent.click(screen.getByRole('button', { name: 'Voltar para o Mural' }))
    expect(voltar).toHaveBeenCalledTimes(1)
  })

  test('os números do alto levam ao Meu espaço e respeitam a sequência escondida', () => {
    const dados = {
      xp: 640,
      streak: { current: 5, activeToday: false },
      coins: { balance: 120, unlimited: false },
    } as unknown as Parameters<typeof Numeros>[0]['dados']
    const { rerender } = render(<Numeros dados={dados} no="pagina" />)
    const link = screen.getByRole('link')
    expect(link.getAttribute('href')).toBe('/perfil')
    const falas = () =>
      screen.getAllByRole('img').map((numero) => numero.getAttribute('aria-label'))
    expect(falas()).toEqual(['5 dias seguidos', '120 moedas', '640 XP'])
    rerender(
      <Numeros
        dados={{ ...dados, parentControls: { streak: false } } as typeof dados}
        no="pagina"
      />,
    )
    expect(falas()).toEqual(['120 moedas', '640 XP'])
  })
})

describe('o alto pelo endereço', () => {
  const alto = (caminho: string, faixa: (typeof AGE_BANDS)[number]) => {
    const { titulo, voltar } = altoDoCaminho(caminho, faixa)
    return [titulo, voltar?.label ?? null]
  }

  test('as páginas de dentro dizem o mesmo título e o mesmo Voltar em toda faixa', () => {
    for (const faixa of AGE_BANDS) {
      expect(alto('/certificados', faixa)).toEqual(['Meus certificados', 'Voltar para Meu espaço'])
      expect(alto('/ranking', faixa)).toEqual(['Ranking e liga', 'Voltar para Meu espaço'])
      expect(alto('/atividades', faixa)).toEqual(['Para fazer', 'Voltar para Aprender'])
      expect(alto('/trilhas/desafio', faixa)).toEqual(['Quer ir além?', 'Voltar para Aprender'])
      expect(alto('/recados', faixa)).toEqual(['Recados', null])
      expect(alto('/recados/r1', faixa)).toEqual([null, 'Voltar para Recados'])
      expect(alto('/oficinas/aulas/a', faixa)).toEqual([null, 'Voltar para Oficinas'])
    }
  })

  test('o que muda com a faixa: Mural, Comunidade, Oficinas e a ajuda', () => {
    expect(alto('/mural-dos-criadores', 'explorador')).toEqual(['Mural', null])
    expect(alto('/mural-dos-criadores', 'construtor')).toEqual(['Mural dos Criadores', null])
    expect(alto('/clube-dos-criadores', 'explorador')[1]).toBe('Voltar para o Mural')
    expect(alto('/clube-dos-criadores', 'arquiteto')[1]).toBeNull()
    expect(alto('/comunidade', 'inventor')).toEqual(['Nossa turma', null])
    expect(alto('/comunidade', 'arquiteto')).toEqual(['Comunidade', null])
    expect(alto('/oficinas', 'construtor')).toEqual(['Oficinas ao vivo', 'Voltar para o Início'])
    expect(alto('/oficinas', 'inventor')).toEqual(['Oficinas', null])
    expect(alto('/como-fazer/x', 'explorador')[1]).toBe('Voltar para Me ajuda')
    expect(alto('/como-fazer/x', 'realizador')[1]).toBe('Voltar para Como fazer')
  })
})
