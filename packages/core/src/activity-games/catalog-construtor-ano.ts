import type { FaiscaCatalogActivity, FaiscaCatalogRound } from './catalog'
import {
  type NivelDoConstrutor,
  paginasDoConstrutor,
  paradasDoConstrutor,
} from './construtor-biblioteca'
import type { ConfigDoCon, SolucaoDoCon } from './explorador/aula-con-ano'
import type { FaiscaGameConfig, FaiscaGameSolution } from './schemas'

/**
 * Como se escreve uma rodada das paradas 26 a 39 do Construtor (as três bibliotecas de Matemática). A
 * forma curta daqui vira a configuração (o que o navegador vê) e a solução (só do servidor) da mecânica
 * `aula_con_ano`. Privado: leva as soluções.
 */

/** Uma pergunta com cartas: a certa (contando de 0) e cada carta com o recado de quem a escolhe. */
export type Escolha = readonly [
  pergunta: string,
  certa: number,
  ...cartas: (readonly [texto: string, recado: string])[],
]
/** Um número do registro. `certo: null` sai da história que a criança inventou. */
export type Numero = Readonly<{
  certo: number | null
  outro: string
  erros?: readonly (readonly [valor: number, fala: string])[]
  /** Casas depois da vírgula; o número anda inteiro (815 é 8,15). */
  virgula?: 1 | 2
}>
export type RodadaCurta = Readonly<{
  pergunta: string
  dicas: readonly [string] | readonly [string, string]
  quadro: ConfigDoCon['quadro']
  /** O título e as linhas do painel; cada `[]` é uma lacuna do registro. */
  painel: readonly [titulo: string, ...linhas: string[]]
  antes?: Escolha
  registro?: readonly [pede: string, ...numeros: Numero[]]
  depois?: Escolha
  plano: readonly string[]
  /** Só do quadro de ligar: a resposta de cada linha e o recado de quem erra. */
  certo?: readonly number[]
  porItem?: readonly string[]
  /** O que o Zappy diz quando o quadro fica certo. */
  acerto: string
  /** O que ele diz no fim da rodada. */
  fim: string
}>
/** Uma rodada pronta: as da divisão em etapas e as da régua no mapa têm mecânica própria. */
export type RodadaPronta = FaiscaCatalogRound

const cartas = ([pergunta, , ...lista]: Escolha) => ({ pergunta, cartas: lista.map(([t]) => t) })
const respostas = ([, certa, ...lista]: Escolha) => ({
  certa,
  porques: lista.map(([, recado]) => recado),
})
const algarismos = (n: number) => String(n).length
/** Quem escreve 815 no lugar de 8,15 esqueceu a vírgula: a lacuna recebe 815,00. */
const semVirgula = (numero: Numero) =>
  numero.virgula && numero.certo !== null
    ? [
        [
          numero.certo * 10 ** numero.virgula,
          numero.virgula === 2
            ? 'Falta a vírgula. Ela separa os reais dos centavos.'
            : 'Falta a vírgula. Ela separa os inteiros dos décimos.',
        ] as const,
      ]
    : []
function lacuna(numero: Numero) {
  const { certo, virgula } = numero
  const valores = [...(numero.erros ?? []), ...semVirgula(numero)].map(([valor]) => valor)
  return {
    max: Math.min(8, Math.max(2, algarismos(certo ?? 100_000) + 1, ...valores.map(algarismos))),
    ...(virgula ? { decimais: virgula } : {}),
    ...(certo === null ? { daConta: true as const } : {}),
  }
}

/** A rodada curta por inteiro: a configuração, a solução e as dicas. */
function montarRodada(tema: string, r: RodadaCurta): FaiscaCatalogRound {
  const [titulo, ...linhas] = r.painel
  const [pede, ...numeros] = r.registro ?? []
  const config = {
    mechanic: 'aula_con_ano',
    quadro: r.quadro,
    painel: { titulo, linhas },
    ...(r.antes ? { antes: cartas(r.antes) } : {}),
    ...(numeros.length ? { lacunas: numeros.map(lacuna), pede } : {}),
    ...(r.depois ? { depois: cartas(r.depois) } : {}),
    plano: r.plano,
    tema,
  } as ConfigDoCon
  const solution = {
    mechanic: 'aula_con_ano',
    ...(r.certo ? { certo: r.certo } : {}),
    ...(r.porItem ? { porItem: r.porItem } : {}),
    acerto: r.acerto,
    ...(r.antes ? { antes: respostas(r.antes) } : {}),
    ...(numeros.length
      ? {
          registro: numeros.map((numero) => {
            const erros = [...(numero.erros ?? []), ...semVirgula(numero)]
            return {
              ...(numero.certo === null ? {} : { certo: numero.certo }),
              ...(erros.length ? { erros: erros.map(([valor, fala]) => ({ valor, fala })) } : {}),
              outro: numero.outro,
            }
          }),
        }
      : {}),
    ...(r.depois ? { depois: respostas(r.depois) } : {}),
    explanation: r.fim,
  } as SolucaoDoCon
  return {
    prompt: r.pergunta,
    hints: r.dicas,
    config: config as FaiscaGameConfig,
    solution: solution as FaiscaGameSolution,
  }
}

/** A cor de cada lugar do mapa: as mesmas do curso. */
export const TEMA_DO_LUGAR: Readonly<Record<number, string>> = {
  6: '#0b7a54',
  7: '#6637ca',
  8: '#b5470a',
}

type Texto = Readonly<{ pergunta: string; dicas: readonly [string, string]; fim: string }>
/** O porquê que fecha a divisão e a régua: três cartas. */
type Porque = readonly [
  pergunta: string,
  certa: 0 | 1 | 2,
  readonly [string, string],
  readonly [string, string],
  readonly [string, string],
]
const comPorque = (porque?: Porque) => {
  if (!porque) return { config: {}, solution: {} }
  const [pergunta, certo, ...lista] = porque
  return {
    config: { porque: { pergunta, itens: lista.map(([t]) => t) } },
    solution: { porque: { certo, falas: lista.map(([, fala]) => fala) } },
  }
}

/** Dividir em etapas: tirar grupos de 100, de 10 e de 1, e dizer os grupos e a sobra. */
export function rodadaDaDivisao({
  pergunta,
  dicas,
  fim,
  dividendo,
  divisor,
  grupos,
  coisa,
  resto,
  semAntecipar,
  porque,
}: Texto &
  Readonly<{
    dividendo: number
    divisor: number
    /** Como a pergunta chama os grupos (“caixas”). */
    grupos: string
    /** Como ela chama o que está no estoque (“ovos”). */
    coisa: string
    /** O recado de quem erra a sobra. */
    resto: string
    /** A tela não diz o total de grupos nem a sobra antes de a criança escrever (do Intermediário em diante). */
    semAntecipar?: true
    porque?: Porque
  }>): FaiscaCatalogRound {
  const q = Math.floor(dividendo / divisor)
  const r = dividendo % divisor
  const toques = [...String(q)].reduce((soma, d) => soma + Number(d), 0)
  const fechar = comPorque(porque)
  const erros = [
    { valor: toques, fala: `Você tocou ${toques} vezes, e há toques que valem 10 ou 100 grupos.` },
    { valor: q * 10, fala: `${q * 10} ${grupos} passam muito do que há. Confira os zeros.` },
    { valor: q * divisor, fala: `${q * divisor} são ${coisa}. A lacuna pede ${grupos}.` },
  ].filter((e, i, l) => e.valor !== q && l.findIndex((x) => x.valor === e.valor) === i)
  return {
    prompt: pergunta,
    hints: dicas,
    config: {
      mechanic: 'aula_con_divisao',
      momento: 1,
      dividendo,
      divisor,
      lacunas: [
        { caixas: algarismos(q), max: algarismos(q) + 1 },
        { caixas: algarismos(r), max: algarismos(r) + 1 },
      ],
      ...(semAntecipar ? { semAntecipar } : {}),
      plano: [
        q >= 100 ? 'Grupos grandes' : 'Grupos de dez',
        'Grupos de um',
        'O que sobra',
        ...(porque ? ['Responder à pergunta'] : []),
      ],
      tema: TEMA_DO_LUGAR[6],
      ...fechar.config,
    } as FaiscaGameConfig,
    solution: {
      mechanic: 'aula_con_divisao',
      registro: [
        { certo: q, erros, outro: 'Some os grupos de cada etapa.' },
        { certo: r, outro: resto },
      ],
      explanation: fim,
      ...fechar.solution,
    } as FaiscaGameSolution,
  }
}

/** Medir no mapa com a régua, passar pela escala e chegar aos metros. */
export function rodadaDaEscala({
  pergunta,
  dicas,
  fim,
  escala,
  cm,
  cartas: opcoes,
  soMetros,
  porque,
}: Texto &
  Readonly<{
    escala: number
    cm: number
    cartas: readonly [number, number, number]
    /** Só a última conta fica com a criança. */
    soMetros?: true
    porque?: Porque
  }>): FaiscaCatalogRound {
  const total = escala * cm
  const metros = total / 100
  const milhar = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  const fechar = comPorque(porque)
  const emMetros = {
    certo: metros,
    erros: [
      { valor: total, fala: `${milhar(total)} são centímetros. A lacuna pede metros.` },
      { valor: total / 10, fala: 'Você tirou só um zero. 1 metro tem 100 centímetros.' },
    ],
    outro: `Cada 100 centímetros formam 1 metro. Quantos 100 cabem em ${milhar(total)}?`,
  }
  return {
    prompt: pergunta,
    hints: dicas,
    config: {
      mechanic: 'aula_con_escala',
      momento: soMetros ? 2 : 1,
      escala,
      cm,
      cartas: opcoes,
      lacunas: soMetros
        ? [algarismos(total)]
        : [algarismos(total), Math.max(algarismos(total), algarismos(metros) + 1)],
      plano: [
        'Medir no mapa',
        `Cada cm vale ${milhar(escala)}`,
        'Passar a metros',
        ...(porque ? ['Responder à pergunta'] : []),
      ],
      ponto: true,
      tema: TEMA_DO_LUGAR[8],
      ...fechar.config,
    } as FaiscaGameConfig,
    solution: {
      mechanic: 'aula_con_escala',
      medida: {
        certo: cm,
        erros: opcoes
          .filter((n) => n !== cm)
          .map((n) => ({
            valor: n,
            fala:
              n < cm
                ? `O caminho passa do ${n}. Olhe na régua onde ele termina.`
                : `O caminho termina antes do ${n}. Olhe na régua.`,
          })),
      },
      registro: soMetros
        ? [emMetros]
        : [
            {
              certo: total,
              outro: `São ${cm} centímetros, e cada um vale ${milhar(escala)} centímetros.`,
            },
            emMetros,
          ],
      falas: [
        pergunta,
        'O zero está no começo do caminho. Quantos centímetros ele mede no mapa?',
        `Isso: ${cm} centímetros. Cada um vale ${milhar(escala)} na rua. Toque em cada centímetro.`,
        soMetros
          ? 'Agora passe para metros: 100 centímetros formam 1 metro.'
          : `Agora complete o registro: ${cm} × ${milhar(escala)}.`,
        ...(soMetros ? [] : ['Isso. Falta passar para metros: 100 centímetros formam 1 metro.']),
      ],
      explanation: fim,
      ...fechar.solution,
    } as FaiscaGameSolution,
  }
}

type Rodada = RodadaCurta | RodadaPronta
/** Os jogos de um nível, na ordem das paradas 26 a 39: o endereço e as três rodadas. */
export type JogosEscritos = readonly (readonly [slug: string, r1: Rodada, r2: Rodada, r3: Rodada])[]

export function montarJogosDoConstrutor(
  nivel: NivelDoConstrutor,
  jogos: JogosEscritos,
): readonly FaiscaCatalogActivity[] {
  const paradas = paradasDoConstrutor(nivel)
  if (paradas.length !== jogos.length) throw new Error('Uma lista de rodadas para cada parada.')
  return paradas.map((parada, i): FaiscaCatalogActivity => {
    const jogo = jogos[i]
    if (!jogo || !parada.skill || !parada.home)
      throw new Error(`Parada sem guia ou sem rodadas: ${parada.number}`)
    const [slug, ...rodadas] = jogo
    const tema = TEMA_DO_LUGAR[parada.island] ?? '#1b5cf3'
    const montar = (r: Rodada) => ('config' in r ? r : montarRodada(tema, r))
    return {
      number: parada.number,
      title: parada.title,
      skill: parada.skill,
      island: parada.island,
      home: parada.home,
      slug,
      rounds: [montar(rodadas[0]), montar(rodadas[1]), montar(rodadas[2])],
    }
  })
}

/** A área, a habilidade e o assunto das paradas 26 a 39 (os mesmos nos três níveis). */
export const AREAS_DO_CONSTRUTOR = {
  26: {
    primaryArea: 'ma-operacoes-calculo',
    skill: 'divisao-euclidiana',
    topic: 'Divisão por número de dois algarismos',
  },
  27: {
    primaryArea: 'ma-operacoes-calculo',
    skill: 'operacoes',
    topic: 'Escolher a conta do problema',
  },
  28: { primaryArea: 'ma-fracoes-decimais', skill: 'fracoes', topic: 'Frações na reta' },
  29: { primaryArea: 'ma-fracoes-decimais', skill: 'fracoes', topic: 'Frações equivalentes' },
  30: { primaryArea: 'ma-fracoes-decimais', skill: 'decimal', topic: 'Números com vírgula' },
  31: { primaryArea: 'ma-acaso-chances', skill: 'dados', topic: 'Chance' },
  32: {
    primaryArea: 'ma-tempo-dinheiro',
    skill: 'operacoes',
    topic: 'Adição e subtração com vírgula',
  },
  33: {
    primaryArea: 'ma-tempo-dinheiro',
    skill: 'operacoes',
    topic: 'Multiplicação e divisão com vírgula',
  },
  34: { primaryArea: 'ma-operacoes-calculo', skill: 'proporcao', topic: 'Partilha desigual' },
  35: { primaryArea: 'ma-localizacao-caminhos', skill: 'proporcao', topic: 'Escala do mapa' },
  36: {
    primaryArea: 'ma-formas-transformacoes',
    skill: 'transformacoes',
    topic: 'Ampliação e redução',
  },
  37: {
    primaryArea: 'ma-formas-transformacoes',
    skill: 'transformacoes',
    topic: 'Reflexão, translação e rotação',
  },
  38: { primaryArea: 'ma-formas-transformacoes', skill: 'cubos', topic: 'Sólidos e planificação' },
  39: { primaryArea: 'ma-dados-graficos', skill: 'dados', topic: 'Temperatura' },
} as const

/** O que cada assunto prepara: as habilidades da BNCC do 4º e do 5º ano e onde a prova cobra. */
const OBJETIVOS: Readonly<Record<number, string>> = {
  26: 'divisão com divisor de até dois algarismos e o sentido do resto (EF04MA07, EF05MA08); “quantas viagens no mínimo” na OBMEP Mirim 2.',
  27: 'escolher a operação pela história e desfazer uma conta com a outra (EF04MA03, 04, 06 e 13, EF05MA07 e 08); problemas de duas contas na Mirim 2 e no Canguru E.',
  28: 'frações unitárias e frações maiores que 1 na reta e como resultado de divisão (EF04MA09, EF05MA03 e 05); números na reta no Canguru E.',
  29: 'frações equivalentes e comparação de frações (EF05MA04 e 05); partes iguais de figuras na Mirim 2.',
  30: 'décimos, centésimos, leitura, composição e ordem dos números com vírgula (EF04MA10, EF05MA02).',
  31: 'eventos mais e menos prováveis e a chance como fração dos casos possíveis (EF04MA26, EF05MA22 e 23); contar casos na Mirim 2.',
  32: 'adição e subtração com vírgula, pagamento e troco (EF04MA25, EF05MA07).',
  33: 'multiplicação e divisão com vírgula por número natural, preço à vista e parcelado e consumo consciente (EF04MA25, EF05MA08).',
  34: 'partilha em partes desiguais e razão entre as partes (EF05MA13); barras no lugar da equação, na Mirim 2 e no Canguru E.',
  35: 'proporcionalidade e escala em mapas, metro e quilômetro (EF05MA12 e 19).',
  36: 'ampliação e redução com lados proporcionais e ângulos iguais (EF05MA18); área que cresce ao quadrado no Canguru E.',
  37: 'reflexão, translação e rotação de figuras (EF04MA19, EF05MA17); espelho, dobra e giro no Canguru E.',
  38: 'prismas, pirâmides, cilindros e cones, com faces, vértices, arestas e planificações (EF04MA17, EF05MA16); moldes e dados na Mirim 2 e no Canguru E.',
  39: 'temperatura máxima, mínima e variação, em gráficos (EF04MA23 e 24).',
}

/** A orientação da equipe, tirada das próprias rodadas: não há segunda cópia para desencontrar. */
export function equipeDoConstrutor(
  nivel: NivelDoConstrutor,
  jogos: readonly FaiscaCatalogActivity[],
): Readonly<Record<number, readonly [string, string, string]>> {
  const paginas = paginasDoConstrutor(nivel)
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
