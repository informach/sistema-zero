import { describe, expect, test } from 'bun:test'
import { Zap } from 'lucide-react'
import { renderToStaticMarkup as html } from 'react-dom/server'
import {
  BarraDePartes,
  Bolinhas,
  Cartaz,
  Diploma,
  Escolhas,
  Feitos,
  Ganhos,
  NotaEmEstrelas,
  RotuloDaAtividade,
  TelaCheia,
} from '../../src/kids'

/** O que as telas do Início, de Aprender, do curso e da aula pedem às peças. */
const nada = () => {}

test('a marca do cartaz vem antes do nome', () => {
  const cartaz = html(<Cartaz foto={null} marca={<i data-numero>2</i>} nome="Pontos e vidas" />)
  expect(cartaz).toContain('data-numero')
  expect(cartaz.indexOf('data-numero')).toBeLessThan(cartaz.indexOf('Pontos e vidas'))
})

describe('as bolinhas de uma trilha comprida', () => {
  const estados = (feitas: number, total: number) =>
    [
      ...html(<Bolinhas feitas={feitas} total={total} rotulo="etapas" />).matchAll(
        /data-estado="(\w+)"/g,
      ),
    ].map((m) => m[1])

  test('até oito aparecem todas; depois, sete em volta da de agora', () => {
    expect(estados(2, 8)).toHaveLength(8)
    const meio = estados(5, 12)
    expect(meio).toHaveLength(7)
    expect(meio.indexOf('agora')).toBe(2)
    expect(estados(12, 12)).toEqual(Array(7).fill('feito'))
  })
})

test('a pergunta de preferência põe as opções na mesma linha, com a marca da escolhida', () => {
  const pergunta = html(
    <Escolhas
      rotulo="Você já montou blocos?"
      ladoALado
      opcoes={[
        { id: 'nao', texto: 'Ainda não' },
        { id: 'sim', texto: 'Já montei' },
      ]}
      escolhidas={['sim']}
      onEscolher={nada}
    />,
  )
  expect(pergunta).toContain('kz-escolhas--lado')
  expect(pergunta.match(/aria-pressed="true"/g)).toHaveLength(1)
  expect(pergunta.match(/lucide-check/g)).toHaveLength(1)
})

test('a barra em partes diz em que parte está, e cada pedaço diz o estado dele', () => {
  const barra = html(<BarraDePartes estados={['feito', 'agora', 'depois']} />)
  expect(barra).toContain('aria-label="Parte 2 de 3"')
  expect(barra.match(/aria-current="step"/g)).toHaveLength(1)
  expect(barra).toContain('Parte 1, feita')
  expect(barra).toContain('Parte 2, agora')
})

test('os ganhos em fichas têm o número e, embaixo, o que ele conta', () => {
  const ficha = html(
    <Ganhos
      emFichas
      itens={[{ icone: Zap, cor: 'azul', texto: '+10 XP', detalhe: 'nesta aula' }]}
    />,
  )
  expect(ficha).toContain('kz-ganhos--fichas')
  expect(ficha.replace(/<[^>]+>/g, '')).toBe('+10 XP nesta aula')
  expect(html(<Ganhos emFichas itens={[]} />)).toBe('')
})

test('o que você fez: um certo por linha, e nada sem objetivo cumprido', () => {
  const lista = html(<Feitos itens={['O placar mostra 3', 'O robô chegou']} />)
  expect(lista).toContain('O que você fez')
  expect(lista.match(/lucide-check/g)).toHaveLength(2)
  expect(html(<Feitos itens={[]} />)).toBe('')
})

test('o rótulo da atividade leva a cor da função', () => {
  expect(
    html(
      <RotuloDaAtividade icone={Zap} cor="roxo">
        Crie
      </RotuloDaAtividade>,
    ),
  ).toContain('var(--kz-roxo)')
})

test('a tela cheia é uma janela com nome, e o cartão é só de quem pede', () => {
  const tela = (emCartao: boolean) =>
    html(
      <TelaCheia aria-labelledby="fim" emCartao={emCartao} onFechar={nada} pe={<b>Continuar</b>}>
        <h2 id="fim">Aula concluída!</h2>
      </TelaCheia>,
    )
  expect(tela(false)).toContain('role="dialog"')
  expect(tela(false)).toContain('aria-labelledby="fim"')
  expect(tela(false)).not.toContain('kz-carta')
  expect(tela(true)).toContain('kz-cheia__miolo kz-carta')
  expect(tela(true).indexOf('Aula concluída!')).toBeLessThan(tela(true).indexOf('Continuar'))
})

test('a nota em estrelas acende até a escolhida, e cada quadrado diz a palavra dele', () => {
  const nota = html(<NotaEmEstrelas nota={2} palavras={['Ruim', 'Legal']} onEscolher={nada} />)
  expect(nota.match(/data-cheia="true"/g)).toHaveLength(2)
  expect(nota).toContain('aria-label="1 estrela: Ruim"')
  expect(nota).toContain('aria-label="2 estrelas: Legal"')
  expect(nota).toContain('aria-label="5 estrelas"')
  expect(nota.match(/aria-pressed="true"/g)).toHaveLength(1)
})

test('o certificado pequeno conta só o que já se sabe', () => {
  const pronto = html(<Diploma nome="Debinha" curso="Corre, Dino!" numero="SZ-1" />)
  for (const texto of ['Debinha', 'concluiu o curso', 'Corre, Dino!', 'Nº SZ-1'])
    expect(pronto).toContain(texto)
  const apagado = html(<Diploma apagado curso="Corre, Dino!" />)
  expect(apagado).toContain('kz-certificado-pequeno--apagado')
  expect(apagado).not.toContain('concluiu o curso')
  expect(apagado).not.toContain('Nº')
})
