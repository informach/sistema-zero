import { NomesDasRodadas } from '@sistemazero/ui/kids/jogo'
import {
  type BotaoDoJogo,
  emTexto,
  type JanelaDoJogo,
  type Liga,
} from '@sistemazero/ui/kids/moldura'
import { ZAPPY_SRC } from '../../../lesson-ui/mascot'
import { MaoDaDemonstracao } from '../mao-da-demonstracao'
import { botoesDoExemplo } from '../moldura-das-financas/quadro'
import type { TelaDasFinancas } from '../moldura-das-financas/tela'

const liga = (ato: string): Liga => ({ 'data-a': ato })

/** Cada bairro da vila num lugar: feira, parque, praça, banco, bolsa e clube das pistas. */
const LUGARES = ['feira', 'horta', 'praca', 'atelie', 'oficina', 'sala'] as const

type Resposta = { tipo: 'dica' | 'certa' | 'quase'; texto: string }
/** Em que momento da missão a criança está. */
type Momento =
  | {
      em: 'abertura'
      historia: string
      legenda: string
      chamando: boolean
      acao: 'Vamos!' | 'Continuar' | 'Jogar de novo'
    }
  | { em: 'exemplo'; passo: number; de: number; pausado: boolean; fala: string }
  | {
      em: 'rodada'
      /** As linhas com ✓: o que já foi feito nesta rodada. */
      feito: readonly string[]
      pergunta: string
      resposta: Resposta | null
      podeDesfazer: boolean
      recomecou: boolean
      /** Experimentando fora da rodada: a frase que lembra que a escolha está guardada. */
      teste?: { icone: 'laboratorio' | 'perguntar'; texto: string }
    }
  | { em: 'ganhou'; pergunta: string; resposta: string; todas: boolean }
  | { em: 'festa'; frase?: string; temProxima: boolean }

export type MissaoNaTela = {
  nome: string
  /** O bairro da missão no mapa, a partir de 0. */
  bairro: number
  rodada: number
  nomesDasRodadas: readonly string[]
  estrelas: readonly boolean[]
  /** A missão não está disponível: dá para ver, não para jogar. */
  presa: boolean
  momento: Momento
}

/** A tela da Vila das Moedas: a mesma ordem no pé e os mesmos nomes dos outros jogos. */
export function telaDaVila({
  nome,
  bairro,
  rodada,
  nomesDasRodadas,
  estrelas,
  presa,
  momento,
}: MissaoNaTela): TelaDasFinancas {
  const comum = {
    nome,
    voltar: { liga: liga('map'), rotulo: 'Voltar ao mapa' },
    rodadas: {
      feitas: estrelas,
      agora: rodada + 1,
      abrir: (qual: number) => ({ ...liga(`round:${qual - 1}`), title: nomesDasRodadas[qual - 1] }),
      fechada: () => presa || momento.em === 'exemplo' || momento.em === 'festa',
    },
    adulto: { liga: liga('adult') },
    lugar: LUGARES[bairro % LUGARES.length],
  } satisfies Partial<TelaDasFinancas>
  const ouvir = { liga: liga('hear') }
  if (momento.em === 'abertura')
    return {
      ...comum,
      fala: { zappy: 'falando', pergunta: momento.historia, ouvir },
      abertura: {
        nomes: nomesDasRodadas,
        telinha: { legenda: momento.legenda, deNovo: liga('again') },
        chamando: momento.chamando && !presa,
        mao: emTexto(<MaoDaDemonstracao />),
        acao: { nome: momento.acao, papel: 'seguir', desligado: presa, liga: liga('start') },
      },
    }
  if (momento.em === 'exemplo')
    return {
      ...comum,
      fala: { zappy: 'falando', pergunta: momento.fala, ouvir },
      aviso: { icone: 'ver', texto: `Exemplo, passo ${momento.passo} de ${momento.de}` },
      ...botoesDoExemplo(momento, {
        anterior: liga('prev'),
        pausar: liga('run'),
        proximo: liga('next'),
        deNovo: liga('again'),
        minhaVez: liga('close'),
      }),
    }
  if (momento.em === 'festa')
    return {
      ...comum,
      fim: { frase: momento.frase },
      botoes: [
        { nome: 'Voltar ao mapa', papel: 'outro', icone: 'mapa', liga: liga('map') },
        { nome: 'Jogar de novo', papel: 'outro', icone: 'recomecar', liga: liga('replay') },
      ],
      acao: momento.temProxima
        ? {
            nome: 'Próxima parada',
            papel: 'seguir',
            icone: 'seguir',
            iconeNoFim: true,
            liga: liga('continue'),
          }
        : undefined,
    }
  const jogando = momento.em === 'rodada' && !presa
  const teste = momento.em === 'rodada' ? momento.teste : undefined
  const recomecou = momento.em === 'rodada' && momento.recomecou
  const acao: BotaoDoJogo =
    momento.em === 'ganhou'
      ? {
          nome: momento.todas ? 'Ver as estrelas' : 'Próxima rodada',
          papel: 'seguir',
          icone: 'seguir',
          iconeNoFim: true,
          liga: liga('continue'),
        }
      : {
          nome: 'Conferir',
          papel: 'terminar',
          icone: 'conferir',
          desligado: presa,
          liga: liga('check'),
        }
  return {
    ...comum,
    fala:
      momento.em === 'ganhou'
        ? {
            zappy: 'festejando',
            pergunta: momento.pergunta,
            resposta: { tipo: 'certa', texto: momento.resposta },
            ouvir,
          }
        : {
            zappy: momento.resposta ? 'falando' : 'pensando',
            pergunta:
              momento.feito.map((linha) => `<small>✓ ${linha}</small><br>`).join('') +
              momento.pergunta,
            resposta: momento.resposta,
            ouvir,
          },
    apoios: [
      {
        nome: 'Ver como',
        papel: 'outro',
        icone: 'ver',
        desligado: !jogando,
        liga: liga('help'),
      },
    ],
    aviso: recomecou
      ? {
          icone: 'recomecar',
          texto: 'A rodada voltou ao começo.',
          acao: { nome: 'Desfazer', liga: liga('undoReset') },
        }
      : teste,
    dica: { nome: 'Dica', acao: 'dica', desligado: !jogando, liga: liga('hint') },
    botoes: [
      { nome: 'Recomeçar', acao: 'recomecar', desligado: !jogando, liga: liga('reset') },
      {
        nome: 'Desfazer',
        acao: 'desfazer',
        desligado: !jogando || !momento.podeDesfazer,
        liga: liga('undo'),
      },
      { nome: 'Descoberta', figura: 'caderno', cor: 'laranja', liga: liga('fact') },
    ],
    // Enquanto experimenta, o botão que volta para a rodada fica junto da mesa.
    acao: teste ? undefined : acao,
  }
}

const VOLTAR = {
  nome: 'Voltar ao jogo',
  papel: 'outro',
  icone: 'voltar',
  liga: liga('close'),
} as const

/** O que a missão ensina, uma frase por linha, e os cartões das palavras novas. */
export const descoberta =
  ({
    titulo,
    figuras,
    cartoes,
    frases,
  }: {
    titulo: string
    figuras: string
    cartoes: () => string
    frases: string
  }) =>
  (falando: boolean): JanelaDoJogo => ({
    titulo: 'Descoberta',
    simbolo: { icone: 'caderno', cor: 'laranja' },
    fechar: liga('close'),
    conteudo: [
      { cru: `<div class="do-jogo figuras" aria-hidden="true">${figuras}</div>` },
      { titulo },
      { cru: cartoes() },
      { cru: emTexto(<NomesDasRodadas nomes={frases.split(/(?<=[.!?])\s+/)} />) },
      { ouvir: liga('readFact'), estado: falando ? 'falando' : 'parado' },
    ],
    acoes: [VOLTAR],
  })

/** "Para o adulto", com a narração da criança. */
export const adultoDaMissao =
  ({
    helena,
    missao,
    seAprende,
    comoAjudar,
    dica,
    conversa,
    narrar,
  }: {
    helena?: string
    missao: string
    seAprende: string
    comoAjudar: string
    dica: string
    /** A pergunta para conversar depois, do Avançado. */
    conversa?: string
    narrar: () => boolean
  }) =>
  (falando: boolean): JanelaDoJogo => ({
    titulo: 'Para o adulto',
    frase: missao,
    simbolo: helena ? { rosto: helena } : { icone: 'adulto', cor: 'azul' },
    fechar: liga('close'),
    conteudo: [
      {
        linhas: [
          { titulo: 'O que se aprende', texto: seAprende, icone: 'aprender', cor: 'roxo' },
          { titulo: 'Como ajudar', texto: comoAjudar, icone: 'ajudar', cor: 'rosa' },
          conversa
            ? { titulo: 'Para conversar', texto: conversa, icone: 'perguntar', cor: 'azul' }
            : { titulo: 'A dica desta rodada', texto: dica, icone: 'perguntar', cor: 'azul' },
          {
            titulo: 'Palavras novas',
            texto:
              'Leiam juntos os cartões da Descoberta. A criança pode rever o exemplo e ouvir as dicas. Não é preciso decorar as siglas.',
            icone: 'caderno',
            cor: 'laranja',
          },
        ],
      },
      ...(conversa
        ? [{ ouvir: liga('coach'), estado: falando ? 'falando' : 'parado' } as const]
        : []),
      {
        chave: {
          nome: 'narrar',
          rotulo: 'Narrar as rodadas automaticamente',
          ligada: narrar(),
          liga: liga('mute'),
        },
      },
      {
        texto:
          'As moedas das histórias são de brincadeira. Taxas e crescimentos são exemplos simplificados, sem recomendação de investimento. As estrelas acompanham as rodadas conferidas, e a missão fica guardada quando a criança sai.',
        discreto: true,
      },
    ],
    acoes: [VOLTAR],
  })

/** O Voltar no meio da rodada: a missão fica guardada. */
export const querParar = (rodada: number): JanelaDoJogo => ({
  largura: 'comum',
  titulo: 'Quer parar agora?',
  frase: guardadoNa(rodada),
  simbolo: { rosto: ZAPPY_SRC.thinking },
  fechar: liga('close'),
  acoes: [
    { nome: 'Continuar jogando', papel: 'seguir', icone: 'continuar', liga: liga('close') },
    { nome: 'Parar', papel: 'outro', icone: 'parar', liga: liga('leave') },
  ],
})
export const guardadoNa = (rodada: number) => `O jogo fica guardado na rodada ${rodada}.`
