import type { FaiscaCatalogActivity } from './catalog'
import { type NivelDoAno, paginasDoAno, paradasDoAno } from './explorador-ano'
import type { FaiscaGameConfig, FaiscaGameSolution } from './schemas'

/**
 * Uma rodada escrita: a pergunta, a dica e o par configuração e solução. Com segunda pergunta
 * (`depois`), são duas dicas: a do quadro e a da pergunta.
 */
export type RodadaEscrita = readonly [
  prompt: string,
  dica: string | readonly [doQuadro: string, daPergunta: string],
  jogo: Readonly<{ config: FaiscaGameConfig; solution: FaiscaGameSolution }>,
]

/** Junta as rodadas de um nível às paradas públicas 19 a 32, pela ordem. */
export function montarJogosDoAno(
  nivel: NivelDoAno,
  jogos: readonly (readonly [slug: string, rodadas: readonly RodadaEscrita[]])[],
): readonly FaiscaCatalogActivity[] {
  const paradas = paradasDoAno(nivel)
  if (paradas.length !== jogos.length) throw new Error('Uma lista de rodadas para cada parada.')
  return paradas.map((parada, i): FaiscaCatalogActivity => {
    const [slug, rodadas] = jogos[i] ?? ['', []]
    if (!parada.skill || !parada.home) throw new Error(`Parada sem guia: ${parada.number}`)
    const [primeira, segunda, terceira] = rodadas
    if (!primeira || !segunda || !terceira || rodadas.length !== 3)
      throw new Error(`Esperadas três rodadas na parada ${parada.number}`)
    function montar([prompt, dica, { config, solution }]: RodadaEscrita) {
      const hints = typeof dica === 'string' ? [dica] : dica
      if ((hints.length === 2) !== ('depois' in config && config.depois !== undefined))
        throw new Error(`Uma dica para cada pergunta: ${prompt}`)
      return { prompt, hints, config, solution }
    }
    return {
      number: parada.number,
      title: parada.title,
      skill: parada.skill,
      island: parada.island,
      home: parada.home,
      slug,
      rounds: [montar(primeira), montar(segunda), montar(terceira)],
    }
  })
}

/** A área, a habilidade e o assunto das paradas 19 a 32 (os mesmos nos três níveis). */
export const AREAS_DO_ANO = {
  19: { primaryArea: 'ma-contagem-numeracao', skill: 'decimal', topic: 'Números até 1000' },
  20: { primaryArea: 'ma-contagem-numeracao', skill: 'decimal', topic: 'Reta numérica' },
  21: { primaryArea: 'ma-operacoes-calculo', skill: 'operacoes', topic: 'Adição e subtração' },
  22: { primaryArea: 'ma-operacoes-calculo', skill: 'operacoes', topic: 'Multiplicação' },
  23: { primaryArea: 'ma-operacoes-calculo', skill: 'operacoes', topic: 'Divisão' },
  24: { primaryArea: 'ma-operacoes-calculo', skill: 'operacoes', topic: 'Partes do inteiro' },
  25: { primaryArea: 'ma-formas-transformacoes', skill: 'cubos', topic: 'Sólidos e planificação' },
  26: {
    primaryArea: 'ma-formas-transformacoes',
    skill: 'formas-e-posicoes',
    topic: 'Figuras planas',
  },
  27: {
    primaryArea: 'ma-formas-transformacoes',
    skill: 'transformacoes',
    topic: 'Simetria e translação',
  },
  28: { primaryArea: 'ma-tempo-dinheiro', skill: 'relogio', topic: 'Horas, minutos e segundos' },
  29: { primaryArea: 'ma-medidas', skill: 'medidas-unidades', topic: 'Medidas e unidades' },
  30: { primaryArea: 'ma-acaso-chances', skill: 'dados', topic: 'Chance' },
  31: { primaryArea: 'ma-dados-graficos', skill: 'dados', topic: 'Pesquisa e gráficos' },
  32: { primaryArea: 'pc-logica-decisoes', skill: 'logica', topic: 'Pistas e paridade' },
} as const

/** O que cada assunto prepara: as habilidades da BNCC do 2º e do 3º ano e onde a prova cobra. */
const OBJETIVOS: Readonly<Record<number, string>> = {
  19: 'valor de cada algarismo e ordem dos números (EF02MA01 a 03, EF03MA01 e 02); maior número com cartões e soma dos algarismos na OBMEP Mirim 1.',
  20: 'número e lugar na reta, vizinhos, estimativa e contas diferentes com o mesmo resultado (EF02MA02, EF03MA04 e 11); distância e meio do caminho no Canguru P.',
  21: 'adição e subtração com troca, conferência e estimativa (EF02MA05 e 06, EF03MA03, 05 e 06); problemas de uma e de duas contas na Mirim 1 e no Canguru P.',
  22: 'grupos iguais, tabuada e problema inventado (EF02MA07, EF03MA03 e 07); mesas, rodas e fileiras na Mirim 1 e no Canguru P.',
  23: 'dividir em partes iguais, dobro, metade, triplo, terça parte e problema inventado (EF02MA08, EF03MA08 e 09); “ficou com a metade do que sobrou” na Mirim 1.',
  24: 'metade, terça, quarta, quinta e décima parte de um inteiro e de uma coleção (EF03MA09); metade e um terço no Canguru P.',
  25: 'sólidos, faces e planificação (EF02MA14, EF03MA13 e 14); dado, blocos e pirâmides na Mirim 1 e no Canguru P.',
  26: 'figuras planas, lados paralelos e congruência (EF02MA15, EF03MA15 e 16); contar e compor figuras na Mirim 1 e no Canguru P.',
  27: 'reflexão, translação e papel dobrado (EF03MA16); espelho, dobra e furo na Mirim 1 e no Canguru P.',
  28: 'relógio de ponteiros e digital, duração e segundos (EF02MA19, EF03MA22 e 23); hora e duração na Mirim 1 e no Canguru P.',
  29: 'comprimento, capacidade e massa com as unidades usuais (EF02MA16 e 17, EF03MA17 a 21); km, m, cm, kg e g no Canguru P.',
  30: 'o que é certo, provável, pouco provável e impossível (EF02MA21, EF03MA25).',
  31: 'coletar, organizar e ler dados em tabelas e gráficos (EF02MA22 e 23, EF03MA26 a 28); gráfico e “a mais” na Mirim 1.',
  32: 'dedução por pistas, planta e trajeto (EF02MA12 e 13, EF03MA12), par e ímpar, ordem e verdade ou mentira: os clássicos de lógica da Mirim 1 e do Canguru P.',
}

/** A orientação da equipe, tirada das próprias rodadas: não há segunda cópia para desencontrar. */
export function equipeDoAno(
  nivel: NivelDoAno,
  jogos: readonly FaiscaCatalogActivity[],
): Readonly<Record<number, readonly [string, string, string]>> {
  const paginas = paginasDoAno(nivel)
  return Object.fromEntries(
    jogos.map((jogo) => [
      jogo.number,
      [
        jogo.rounds
          .map(({ prompt, solution }, i) => `R${i + 1}: ${prompt} → ${solution.explanation}`)
          .join(' '),
        `Objetivo olímpico: ${OBJETIVOS[jogo.number]}`,
        `Observe: ${paginas[jogo.number]?.observar.join(' ')}`,
      ],
    ]),
  )
}
