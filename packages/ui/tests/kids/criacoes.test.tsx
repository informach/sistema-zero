import { describe, expect, test } from 'bun:test'
import { Gamepad2 } from 'lucide-react'
import { renderToStaticMarkup as html } from 'react-dom/server'
import { Comeco, ContinuarCriacao, Filtro, Foto, Procurar, Quando, quandoFoi } from '../../src/kids'

/** As peças das listas de criação: começar, continuar, filtrar, procurar e a data. */
const nada = () => {}

describe('Começar uma criação', () => {
  test('sem lugar para ir é botão; com lugar, um link só', () => {
    const botao = html(
      <Comeco nome="Criar um jogo" icone={Gamepad2} cor="azul" arte={<i />} onClick={nada} />,
    )
    expect(botao).toStartWith('<button type="button"')
    const link = html(
      <Comeco como="a" href="/pinta" nome="Desenhar" icone={Gamepad2} cor="roxo" arte={<i />} />,
    )
    expect(link).toStartWith('<a href="/pinta"')
    expect(link).not.toContain('type="button"')
    // A arte só enfeita: quem ouve a tela ouve o nome.
    expect(link).toContain('<span class="kz-comeco__arte" aria-hidden="true">')
  })
})

describe('Continuar', () => {
  const peca = (faixa: 'faisca' | 'construtor' | 'arquiteto', frase?: string) =>
    html(
      <ContinuarCriacao
        faixa={faixa}
        id="continuar"
        cor="azul"
        nome="Meu jogo"
        frase={frase}
        capa={null}
        figura={<i data-figura />}
        acoes={<button type="button">Continuar</button>}
      />,
    )

  test('o nome dá título ao bloco nas sete faixas, e a falta de capa mostra a figura', () => {
    for (const faixa of ['faisca', 'construtor', 'arquiteto'] as const) {
      const bloco = peca(faixa)
      expect([faixa, bloco.includes('aria-labelledby="continuar"')]).toEqual([faixa, true])
      expect([faixa, bloco.includes('data-figura')]).toEqual([faixa, true])
    }
  })

  test('na cor da ferramenta do Explorador ao Inventor; em linha nas outras', () => {
    expect(peca('construtor')).toContain('kz-continuar-na-cor')
    expect(peca('faisca')).toContain('kz-carta kz-continuar')
    expect(peca('arquiteto', 'Você mexeu nele hoje.')).toContain('<p>Você mexeu nele hoje.</p>')
  })
})

describe('Filtro e procurar', () => {
  test('as mesmas opções nas abas e na lista do celular', () => {
    const filtro = html(
      <Filtro
        rotulo="Ordem"
        aberta="nome"
        onAbrir={nada}
        opcoes={[
          { id: 'novas', nome: 'Mais recentes' },
          { id: 'nome', nome: 'Por nome' },
        ]}
      />,
    )
    expect(filtro.match(/Mais recentes/g)).toHaveLength(2)
    expect(filtro).toContain('<select aria-label="Ordem"')
    expect(filtro).toContain('<option value="nome" selected="">Por nome</option>')
  })

  test('Limpar só aparece quando há algo escrito', () => {
    const caixa = (valor: string) =>
      html(<Procurar rotulo="Procurar jogo" valor={valor} onMudar={nada} />)
    expect(caixa('')).not.toContain('Limpar')
    expect(caixa('gato')).toContain('Limpar')
  })
})

describe('a foto e a data', () => {
  test('com arte, a figura da ferramenta não aparece', () => {
    expect(html(<Foto src="/a.webp" figura={<i data-figura />} />)).not.toContain('data-figura')
    expect(html(<Foto src={null} figura={<i data-figura />} />)).toContain('data-figura')
  })

  test('hoje, ontem, há 3 dias e, depois de uma semana, o dia', () => {
    const agora = new Date(2026, 11, 25, 15, 30).getTime()
    const em = (dias: number) => new Date(2026, 11, 25 - dias, 9, 5).getTime()
    expect([0, 1, 3, 6].map((dias) => quandoFoi(em(dias), { agora }))).toEqual([
      'hoje',
      'ontem',
      'há 3 dias',
      'há 6 dias',
    ])
    expect(quandoFoi(new Date(2026, 7, 6).getTime(), { agora })).toBe('6 de agosto')
    expect(quandoFoi(new Date(2025, 7, 6).getTime(), { agora })).toBe('6 de agosto de 2025')
    expect(quandoFoi(em(1), { agora, hora: true })).toBe('ontem às 9h05')
    expect(quandoFoi('não é data')).toBe('')
  })

  test('o servidor não chuta a data de quem lê', () => {
    expect(html(<Quando de={Date.now()} antes="Você mexeu nele " sem="Guardado" />)).toBe(
      'Guardado',
    )
  })
})
