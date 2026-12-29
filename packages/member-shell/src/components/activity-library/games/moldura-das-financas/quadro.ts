import {
  aberturaComExemplo,
  alternativasDoJogo,
  type BotaoDoJogo,
  type Liga,
} from '@sistemazero/ui/kids/moldura'
import type { TelaDasFinancas } from './tela'

const liga = (ato: string, id?: string): Liga => ({ 'data-do': ato, id })

/** Cada parte do mapa acontece num lugar, o mesmo em todos os jogos dela. */
const LUGARES = ['feira', 'sala', 'oficina', 'praca', 'atelie', 'horta', 'cinema'] as const

export type QuadroDoJogo = {
  /** A parte do mapa em que o jogo está, a partir de 0. */
  parte: number
  /** Cenário próprio da atividade. As demais usam o lugar da parte do mapa. */
  lugar?: TelaDasFinancas['lugar']
  nome: string
  /** Do Inventor em diante é o diário; antes, o caderno de palavras. Vazio: não tem. */
  caderno?: 'caderno' | 'diario'
  /** No Construtor e no Inventor a frase da abertura é para criança. */
  crianca?: boolean
  /** No Realizador, "Meu registro" no lugar de "Para o adulto". */
  registro?: boolean
  rodada: number
  nomesDasRodadas: readonly string[]
  estrelas: readonly boolean[]
  exemplo?: {
    passo: number
    de: number
    fala: string
    pausado: boolean
    /** Na primeira vez no jogo ele aparece na abertura, com os nomes das rodadas. */
    abertura?: boolean
  } | null
  /** Com o exemplo à mão: só antes da segunda pergunta e do acerto. */
  temExemplo: boolean
  ganhou: boolean
  segundaPergunta: boolean
  /** O que já foi feito nesta rodada, quando a pergunta é a segunda. */
  feito?: string
  pergunta: string
  resposta?: { tipo: 'dica' | 'certa' | 'quase'; texto: string } | null
  podeDesfazer: boolean
  /** A rodada voltou ao começo e ainda dá para desfazer. */
  recomecou: boolean
  /** O que o botão principal diz antes do acerto. */
  acao?: {
    nome: string
    icone: 'voltar' | 'ver' | 'laboratorio'
    /** Um atributo a mais, que o jogo lê para saber em que passo a tela está. */
    marca?: `data-${string}`
  } | null
  /** Num cenário a mais, depois da estrela, não há rodada para limpar. */
  semRecomecar?: boolean
  /** Depois da terceira estrela: a festa. */
  fim?: { temProxima: boolean; proxima: string } | null
}

/** O pé do exemplo, igual em todas as faixas: ele anda sozinho, e "Minha vez" volta para a rodada. */
export function botoesDoExemplo(
  { passo, de, pausado }: { passo: number; de: number; pausado: boolean },
  ligas: Record<'anterior' | 'pausar' | 'proximo' | 'deNovo' | 'minhaVez', Liga>,
): Pick<TelaDasFinancas, 'botoes' | 'acao'> {
  const ultimo = passo === de
  return {
    botoes: [
      {
        nome: 'Passo anterior',
        papel: 'outro',
        icone: 'voltar',
        desligado: passo === 1,
        liga: ligas.anterior,
      },
      {
        nome: pausado || ultimo ? 'Continuar' : 'Pausar',
        papel: 'outro',
        icone: pausado || ultimo ? 'continuar' : 'pausar',
        desligado: ultimo,
        liga: ligas.pausar,
      },
      {
        nome: 'Próximo passo',
        papel: 'outro',
        icone: 'seguir',
        desligado: ultimo,
        liga: ligas.proximo,
      },
      { nome: 'Ver de novo', papel: 'outro', icone: 'recomecar', liga: ligas.deNovo },
    ],
    acao: {
      nome: 'Minha vez',
      papel: 'seguir',
      icone: 'seguir',
      iconeNoFim: true,
      liga: ligas.minhaVez,
    },
  }
}

/** A tela dos jogos do Construtor ao Realizador: a mesma ordem no pé e os mesmos nomes. */
export function telaDoQuadro(q: QuadroDoJogo): TelaDasFinancas {
  const { exemplo, ganhou } = q
  const parado = ganhou || !!exemplo
  const todas = q.estrelas.every(Boolean)
  const comum = {
    nome: q.nome,
    voltar: { liga: liga('map', 'back'), rotulo: 'Voltar ao mapa' },
    rodadas: {
      feitas: q.estrelas,
      agora: q.rodada + 1,
      abrir: (rodada: number) => ({
        ...liga(`level:${rodada - 1}`),
        title: q.nomesDasRodadas[rodada - 1],
      }),
      fechada: () => !!exemplo,
    },
    adulto: { liga: liga('adult', 'adultButton'), registro: q.registro },
  } satisfies Partial<TelaDasFinancas>
  if (q.fim)
    return {
      ...comum,
      fim: {},
      botoes: [
        { nome: 'Voltar ao mapa', papel: 'outro', icone: 'mapa', liga: liga('map') },
        { nome: 'Jogar de novo', papel: 'outro', icone: 'recomecar', liga: liga('restart') },
      ],
      acao: q.fim.temProxima
        ? {
            nome: q.fim.proxima,
            papel: 'seguir',
            icone: 'seguir',
            iconeNoFim: true,
            liga: liga('next', 'check'),
          }
        : undefined,
    }
  const fala: TelaDasFinancas['fala'] = {
    zappy: ganhou ? 'festejando' : exemplo || q.resposta ? 'falando' : 'pensando',
    pergunta: exemplo
      ? exemplo.fala
      : (q.feito ? `<small>✓ ${q.feito}</small><br>` : '') + q.pergunta,
    resposta: exemplo ? null : q.resposta,
    ouvir: { liga: liga('listen', 'audio') },
  }
  const lugar = q.lugar ?? LUGARES[q.parte % LUGARES.length]
  if (exemplo?.abertura) {
    const { convite, abertura } = aberturaComExemplo({
      crianca: !!q.crianca,
      vamos: liga('endDemo', 'check'),
      nomes: q.nomesDasRodadas,
      telinha: {
        titulo: `Exemplo, passo ${exemplo.passo} de ${exemplo.de}`,
        legenda: exemplo.fala,
        ...(exemplo.passo < exemplo.de
          ? { proximo: liga('demoNext') }
          : { deNovo: liga('againDemo') }),
      },
    })
    return { ...comum, fala: { ...fala, pergunta: convite }, lugar, abertura }
  }
  if (exemplo) {
    return {
      ...comum,
      fala,
      lugar,
      aviso: { icone: 'ver', texto: `Exemplo, passo ${exemplo.passo} de ${exemplo.de}` },
      ...botoesDoExemplo(exemplo, {
        anterior: liga('demoPrev'),
        pausar: liga('pauseDemo'),
        proximo: liga('demoNext'),
        deNovo: liga('againDemo'),
        minhaVez: liga('endDemo', 'check'),
      }),
    }
  }
  const caderno: BotaoDoJogo[] = !q.caderno
    ? []
    : q.caderno === 'diario'
      ? [{ nome: 'Diário', figura: 'diario', cor: 'laranja', liga: liga('words', 'notebook') }]
      : [{ nome: 'Caderno', figura: 'caderno', cor: 'roxo', liga: liga('words', 'notebook') }]
  return {
    ...comum,
    fala,
    lugar,
    apoios: q.temExemplo
      ? [
          {
            nome: 'Ver exemplo',
            nomeNoPe: 'Exemplo',
            papel: 'outro',
            icone: 'ver',
            liga: liga('demo'),
          },
        ]
      : undefined,
    aviso: q.recomecou
      ? {
          icone: 'recomecar',
          texto: 'A rodada voltou ao começo.',
          acao: { nome: 'Desfazer', liga: liga('undoRestart') },
        }
      : undefined,
    dica: { nome: 'Dica', acao: 'dica', desligado: parado, liga: liga('hint', 'bulb') },
    botoes: [
      {
        nome: 'Recomeçar',
        acao: 'recomecar',
        desligado: parado || q.semRecomecar,
        liga: liga('restart', 'retry'),
      },
      {
        nome: q.segundaPergunta ? 'Rever montagem' : 'Desfazer',
        acao: 'desfazer',
        desligado: !q.podeDesfazer || ganhou,
        liga: liga('undo'),
      },
      ...caderno,
    ],
    acao: ganhou
      ? {
          nome: todas ? 'Ver as estrelas' : 'Próxima rodada',
          papel: 'seguir',
          icone: 'seguir',
          iconeNoFim: true,
          liga: liga('next', 'check'),
        }
      : {
          nome: q.acao?.nome ?? 'Conferir',
          papel: 'terminar',
          icone: q.acao?.icone ?? 'conferir',
          liga: { ...liga('check', 'check'), ...(q.acao?.marca && { [q.acao.marca]: '' }) },
        },
  }
}

type Ligacoes = { fichas: number[]; destinos: number[] }

/** As duas listas têm linhas iguais. O SVG acompanha a altura das fichas, inclusive com texto ampliado. */
export function fiosDosPares({ fichas, destinos }: Ligacoes): string {
  const linhas = destinos.map((id, destino) => {
    const origem = fichas.indexOf(id)
    if (origem < 0 || id < 0) return ''
    const de = origem * 100 + 50
    const para = destino * 100 + 50
    return `<path data-fio="${origem}" d="M0 ${de} C40 ${de} 60 ${para} 100 ${para}" vector-effect="non-scaling-stroke"/>`
  })
  return `<div class="fios" aria-hidden="true"><svg viewBox="0 0 100 ${100 * fichas.length}" preserveAspectRatio="none">${linhas.join('')}</svg></div>`
}

/** O palco: a folha do brinquedo de um lado e a das respostas do outro. */
export const palcoDoQuadro = ({
  pares,
  fase,
  parado,
  mesa,
  rotulo,
  lado,
}: {
  pares?: Ligacoes
  fase: string
  parado: boolean
  mesa: string
  rotulo: string
  lado: string
}) => {
  // As primeiras rodadas também têm bilhetes avulsos e fichas a mais.
  const ligar = pares && pares.fichas.length > 1 && pares.fichas.length === pares.destinos.length
  const modo = ligar ? ` data-pares style="--pares:${pares.fichas.length}"` : ''
  return `<div id="inside"${modo}><div id="work" data-phase="${fase}"${parado ? ' inert' : ''}>${mesa}</div>${ligar ? fiosDosPares(pares) : ''}<div class="side"><div class="meta">${rotulo}</div>${lado}</div></div>`
}

/** A pergunta já está no balão. O grupo mantém o nome dela para a leitura em voz alta. */
export const escolhasDaRodada = (pergunta: string, opcoes: readonly string[], escolhida: number) =>
  alternativasDoJogo(pergunta, opcoes, escolhida, (i) => `why:${i}`, 'choices')
