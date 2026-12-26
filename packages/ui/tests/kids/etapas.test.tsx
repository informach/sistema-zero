import { expect, test } from 'bun:test'
import { Blocks, MessageCircle, Play } from 'lucide-react'
import { renderToStaticMarkup as html } from 'react-dom/server'
import {
  type EtapaNaBarra,
  Etapas,
  FichaDaAtividade,
  OQueJaFunciona,
  OQueVaiFazer,
} from '../../src/kids/jogo'

const ETAPAS: EtapaNaBarra[] = [
  { id: 'a', nome: 'Montar', icone: Blocks, titulo: 'Construir a regra', feita: true },
  { id: 'b', nome: 'Jogar', icone: Play, feita: false },
  { id: 'c', nome: 'Contar', icone: MessageCircle, feita: false },
]

test('as etapas dizem a ordem, o que se faz e o que já foi feito, e cada uma se abre', () => {
  const tela = html(
    <Etapas etapas={ETAPAS} agora="b" abrir={(id) => ({ 'data-go': id, disabled: id === 'c' })} />,
  )
  expect([...tela.matchAll(/<button[^>]*aria-label="([^"]*)"/g)].map(([, nome]) => nome)).toEqual([
    '1. Montar: Construir a regra, feita',
    '2. Jogar',
    '3. Contar',
  ])
  expect(tela).toMatch(/data-go="b"[^>]*aria-current="step"/)
  expect(tela.match(/aria-current/g)?.length).toBe(1)
  // Com a resposta por guardar, quem monta a tela desliga a troca.
  expect(tela).toMatch(/<button[^>]*(disabled=""[^>]*data-go="c"|data-go="c"[^>]*disabled="")/)
})

test('só com muitas etapas a palavra de cada uma sai da barra', () => {
  const muitas = Array.from({ length: 5 }, (_, i) => ({
    id: String(i),
    nome: `Parte ${i + 1}`,
    icone: Blocks,
    feita: false,
  }))
  const tela = (etapas: EtapaNaBarra[]) =>
    html(<Etapas etapas={etapas} agora="0" abrir={() => ({})} />)
  expect(tela(muitas)).toContain('data-muitas')
  expect(tela(ETAPAS)).not.toContain('data-muitas')
})

test('a ficha mostra as etapas só quando há mais de uma', () => {
  const etapas = [
    { id: 'a', nome: 'Montar', icone: Blocks, cor: 'azul' },
    { id: 'b', nome: 'Jogar', icone: Play, cor: 'verde' },
  ] as const
  const tela = (quantas: number) =>
    html(<FichaDaAtividade fala="Vamos!" etapas={etapas.slice(0, quantas)} acao={<i>acao</i>} />)
  expect(tela(2)).toContain('aria-label="Etapas"')
  expect(tela(1)).not.toContain('aria-label="Etapas"')
  expect(tela(1)).toContain('<i>acao</i>')
})

test('o que já funciona diz o estado de cada critério com palavras', () => {
  const tela = html(
    <OQueJaFunciona
      itens={[
        { id: '1', texto: 'A nave atira', estado: 'funciona' },
        { id: '2', texto: 'O placar soma', estado: 'ainda' },
        { id: '3', texto: 'O jogo acaba', estado: 'semResposta' },
      ]}
    />,
  ).replace(/<[^>]+>/g, '|')
  expect(tela).toMatch(
    /A nave atira\|+Está funcionando.*O placar soma\|+Ainda não.*O jogo acaba\|+Não deu para conferir agora/,
  )
})

test('o que a pessoa vai fazer, com o Ouvir de quem ainda não lê', () => {
  const tela = html(
    <OQueVaiFazer itens={[{ id: '1', texto: 'Somar um ponto' }]} ouvir={<i>ouvir</i>} />,
  )
  expect(tela).toContain('aria-label="O que você vai fazer"')
  expect(tela).toContain('Somar um ponto')
  expect(tela).toContain('<i>ouvir</i>')
})
