import { z } from 'zod'
import { anoQuadro } from './aula-exp-ano'
import { xint, xunique } from './base'

/**
 * Construtor · os quadros do conteúdo do ano (as 45 aulas de matemática de 27/12/2026). Um `tipo` por
 * material. A jogada é sempre uma lista de números (`valores`), que cada quadro lê do seu jeito; as
 * regras de cada um ficam em `con-ano-regras.ts`. `ano` reaproveita um quadro do Explorador
 * (relógio, espelho, jarra, termômetro, saco…).
 *
 * Número com vírgula anda sempre inteiro: `menor: -2` quer dizer que 725 é 7,25; o dinheiro é em
 * centavos.
 */

const curto = z.string().trim().min(1).max(40)
const frase = z.string().trim().min(1).max(140)
const tipo = <T extends string>(nome: T) => z.literal(nome)
/** Um ponto da malha: coluna e linha, a partir do canto de cima à esquerda. */
const ponto = z.tuple([xint(0, 13), xint(0, 9)]).readonly()
/** Uma figura fechada, canto por canto (sem repetir o primeiro no fim). */
const figura = z.array(ponto).min(3).max(10).refine(xunique).readonly()

/** As casas do número, da centena de milhar (5) ao centésimo (-2). */
const casaMaior = xint(0, 5)
const casaMenor = xint(-2, 0)

export const FORMAS_DA_MALHA = [
  'triangulo',
  'quadrado',
  'retangulo',
  'losango',
  'paralelogramo',
  'trapezio',
  'pentagono',
  'hexagono',
] as const
export const SOLIDOS_DO_CON = [
  'cubo',
  'bloco',
  'prisma3',
  'prisma6',
  'piramide3',
  'piramide4',
] as const
export const DESENHOS_DO_MAPA = [
  'casa',
  'escola',
  'biblioteca',
  'padaria',
  'praca',
  'mercado',
  'arvore',
  'lago',
  'estrela',
  'bandeira',
  'bau',
] as const
/** As notas e moedas de verdade, em centavos. */
export const DINHEIRO = [10000, 5000, 2000, 1000, 500, 200, 100, 50, 25, 10, 5] as const
const peca = z.union(DINHEIRO.map((v) => z.literal(v)))
/** Uma ordem de caminho: 1 a 9 = ande tantas casas, 11 = vire à direita, 12 = vire à esquerda. */
const ordem = z.union([xint(1, 9), z.literal(11), z.literal(12)])

export const conQuadro = z.discriminatedUnion('tipo', [
  /**
   * Os algarismos nas casas. `maior`/`menor`: formar o maior (ou o menor) número com os cartões.
   * `numero`: montar o número pedido com o teclado de algarismos (`repete`).
   */
  z.strictObject({
    tipo: tipo('casas'),
    maior: casaMaior,
    menor: casaMenor,
    algarismos: z.array(xint(0, 9)).min(2).max(10).readonly(),
    repete: z.literal(true).optional(),
    pede: z.enum(['maior', 'menor', 'numero']),
    numero: xint(0, 99_999_999).optional(),
  }),
  /** Somar com fichas: `a` e `b` juntos nas casas; onde há dez, troca por uma da esquerda. */
  z.strictObject({
    tipo: tipo('fichas'),
    maior: casaMaior,
    menor: casaMenor,
    a: xint(1, 9_999_999),
    b: xint(1, 9_999_999),
  }),
  /** Notas e moedas: `montar` a quantia, dar o `troco` (de `preco` até `alvo`) ou `repartir`. */
  z.strictObject({
    tipo: tipo('dinheiro'),
    modo: z.enum(['montar', 'troco', 'repartir']),
    pecas: z.array(peca).min(2).max(6).refine(xunique).readonly(),
    alvo: xint(5, 100_000),
    preco: xint(5, 100_000).optional(),
    pessoas: xint(2, 6).optional(),
  }),
  /**
   * Frações, vírgula e por cento num inteiro cortado: a bandeira na `reta` ou a `barra` pintada.
   * Cada linha tem o seu alvo (`n`/`d`) e os cortes que a criança pode escolher.
   */
  z.strictObject({
    tipo: tipo('posicoes'),
    desenho: z.enum(['reta', 'barra']),
    de: xint(0, 20),
    ate: xint(1, 21),
    linhas: z
      .array(
        z
          .strictObject({
            rotulo: curto,
            n: xint(1, 5000),
            d: xint(1, 100),
            cortes: z.array(xint(1, 20)).min(1).max(5).refine(xunique).readonly(),
          })
          .readonly(),
      )
      .min(1)
      .max(3)
      .readonly(),
    /** O que a barra inteira é (“100%”, “1 hora”). */
    inteiro: curto.optional(),
  }),
  /** Cortar as barras até todos os pedaços terem o mesmo tamanho. */
  z.strictObject({
    tipo: tipo('cortar'),
    barras: z
      .array(z.strictObject({ n: xint(1, 12), d: xint(2, 12) }).readonly())
      .min(2)
      .max(3)
      .readonly(),
    ate: xint(2, 6),
  }),
  /** Tocar na ordem pedida; a ordem certa sai do `valor`. `barra` desenha a fração no cartão. */
  z.strictObject({
    tipo: tipo('fila'),
    sentido: z.enum(['crescente', 'decrescente']),
    itens: z
      .array(
        z
          .strictObject({
            rotulo: curto,
            nome: curto.optional(),
            valor: xint(0, 99_999_999),
            barra: z
              .tuple([xint(1, 12), xint(2, 12)])
              .readonly()
              .optional(),
          })
          .readonly(),
      )
      .min(3)
      .max(6)
      .readonly(),
  }),
  /** Dobro, triplo e partes: quantas barras para cada um e, com `total`, quanto vale a barra. */
  z.strictObject({
    tipo: tipo('razao'),
    linhas: z
      .array(z.strictObject({ nome: curto, vezes: xint(1, 5) }).readonly())
      .min(2)
      .max(3)
      .readonly(),
    parte: xint(1, 100),
    /** Com o total, a criança também descobre quanto vale cada barra. */
    total: xint(4, 500).optional(),
    coisa: curto,
  }),
  /** A tabela da receita: a primeira coluna vem pronta, e as outras crescem ou diminuem junto. */
  z.strictObject({
    tipo: tipo('proporcao'),
    coisa: curto,
    colunas: z.array(xint(1, 100)).min(2).max(4).refine(xunique).readonly(),
    linhas: z
      .array(
        z
          .strictObject({
            nome: curto,
            unidade: curto.optional(),
            valores: z.array(xint(0, 5000)).min(2).max(4).readonly(),
            passo: xint(1, 100),
          })
          .readonly(),
      )
      .min(1)
      .max(4)
      .readonly(),
  }),
  /**
   * O mapa. `casas`: letra na coluna e número na linha (A1 no alto). `pontos`: dois números, com o
   * (0, 0) embaixo à esquerda. `achar`: tocar os lugares pedidos. `seguir`: traçar o caminho das
   * ordens. `montar`: dar as ordens para o robô chegar.
   */
  z.strictObject({
    tipo: tipo('mapa'),
    estilo: z.enum(['casas', 'pontos']),
    modo: z.enum(['achar', 'seguir', 'montar']),
    colunas: xint(4, 9),
    linhas: xint(3, 6),
    lugares: z
      .array(
        z.strictObject({ nome: curto, desenho: z.enum(DESENHOS_DO_MAPA), onde: ponto }).readonly(),
      )
      .max(12)
      .readonly(),
    /** `achar`: o que cada toque procura, na ordem. */
    pedidos: z.array(ponto).min(1).max(5).readonly().optional(),
    /** Onde o robô começa e para onde olha (0 cima, 1 direita, 2 baixo, 3 esquerda). */
    inicio: z
      .strictObject({ onde: ponto, olha: xint(0, 3) })
      .readonly()
      .optional(),
    ordens: z.array(ordem).min(2).max(12).readonly().optional(),
    destino: ponto.optional(),
    /** Por onde o robô não passa. */
    cheias: z.array(ponto).max(20).readonly().optional(),
  }),
  /** Desenhar ligando os pontos: a figura pedida, a ampliada ou outra com a mesma área. */
  z.strictObject({
    tipo: tipo('desenhar'),
    colunas: xint(6, 14),
    linhas: xint(4, 9),
    pede: z.enum(['forma', 'escala', 'area']),
    forma: z.enum(FORMAS_DA_MALHA).optional(),
    modelo: figura.optional(),
    /** `escala`: por quanto multiplicar e dividir cada lado. */
    escala: z
      .tuple([xint(1, 4), xint(1, 4)])
      .readonly()
      .optional(),
    /** Uma resposta possível, para a equipe e os testes. */
    exemplo: figura,
  }),
  /** O esquadro em cada canto: reto (0), menor (1) ou maior (2) que o canto reto. */
  z.strictObject({
    tipo: tipo('esquadro'),
    colunas: xint(6, 14),
    linhas: xint(4, 9),
    figura,
  }),
  /** Do mesmo canto, traçar as linhas que cortam o polígono em triângulos. */
  z.strictObject({ tipo: tipo('dividir'), lados: xint(4, 8) }),
  /** Juntar duas metades de quadradinho em um inteiro. `metades`: `[casa, canto cheio 0 a 3]`. */
  z.strictObject({
    tipo: tipo('metades'),
    colunas: xint(4, 10),
    linhas: xint(3, 6),
    cheias: z.array(xint(0, 59)).min(1).max(40).refine(xunique).readonly(),
    metades: z
      .array(z.tuple([xint(0, 59), xint(0, 3)]).readonly())
      .min(2)
      .max(10)
      .readonly(),
  }),
  /** Dar a volta na figura, lado por lado. */
  z.strictObject({
    tipo: tipo('volta'),
    colunas: xint(4, 14),
    linhas: xint(3, 9),
    figura,
    unidade: curto,
  }),
  /** Canteiros diferentes com a mesma cerca: `[largura, altura]` de cada um. */
  z.strictObject({
    tipo: tipo('canteiros'),
    volta: xint(8, 24).refine((n) => n % 2 === 0),
    quantos: xint(2, 4),
  }),
  /** Girar o sólido e tocar em todas as faces, até as de trás. */
  z.strictObject({ tipo: tipo('solido'), forma: z.enum(SOLIDOS_DO_CON) }),
  /** Escolher o molde e dobrar: ele fecha o cubo? Cada molde são seis casas `[x, y]`. */
  z.strictObject({
    tipo: tipo('moldes'),
    moldes: z
      .array(
        z
          .array(z.tuple([xint(0, 4), xint(0, 4)]).readonly())
          .length(6)
          .refine(xunique)
          .readonly(),
      )
      .min(2)
      .max(4)
      .readonly(),
  }),
  /** Montar o gráfico da tabela: colunas (uma ou duas séries), figuras que valem `vale` ou linha. */
  z.strictObject({
    tipo: tipo('grafico'),
    desenho: z.enum(['colunas', 'figuras', 'linha']),
    titulo: curto,
    categorias: z.array(curto).min(2).max(7).refine(xunique).readonly(),
    series: z
      .array(
        z
          .strictObject({ nome: curto, valores: z.array(xint(0, 1000)).min(2).max(7).readonly() })
          .readonly(),
      )
      .min(1)
      .max(2)
      .readonly(),
    passo: xint(1, 100),
    max: xint(2, 1000),
    unidade: curto.optional(),
  }),
  /** Desfazer: a máquina fez `passos`; a criança escolhe a conta que volta em cada um. */
  z.strictObject({
    tipo: tipo('maquina'),
    passos: z
      .array(z.strictObject({ op: z.enum(['+', '-', '×', '÷']), n: xint(2, 999) }).readonly())
      .min(1)
      .max(3)
      .readonly(),
    saida: xint(1, 9999),
  }),
  /** A balança: pôr e multiplicar dos dois lados sem entortar. `[vezesE, vezesD, maisE, maisD]`. */
  z.strictObject({
    tipo: tipo('pratos'),
    caixa: xint(2, 12),
    vezes: xint(1, 4),
    mais: xint(0, 5),
  }),
  /** Os dois aros e quem fica de fora. */
  z.strictObject({
    tipo: tipo('aros'),
    nomes: z.tuple([curto, curto]).readonly(),
    pessoas: z
      .array(z.strictObject({ nome: curto, a: z.boolean(), b: z.boolean() }).readonly())
      .min(4)
      .max(12)
      .readonly(),
  }),
  /** Marcar todos os números que deixam a mesma sobra na divisão. */
  z.strictObject({
    tipo: tipo('marcar'),
    numeros: z.array(xint(1, 999)).min(6).max(24).refine(xunique).readonly(),
    por: xint(2, 12),
    resto: xint(0, 11),
    /** As cores do bloco que se repete, para pintar o que foi marcado certo. */
    cores: z
      .array(z.enum(['azul', 'amarelo', 'verde', 'vermelho', 'roxo']))
      .min(2)
      .max(6)
      .readonly()
      .optional(),
  }),
  /** A fila de figuras de palitos: a primeira tem `primeira` palitos, e cada nova põe `mais`. */
  z.strictObject({
    tipo: tipo('palitos'),
    forma: z.enum(['quadrados', 'triangulos', 'casinhas']),
    ate: xint(3, 10),
  }),
  /** Ligar cada história à resposta dela (a ligação certa fica na solução). */
  z.strictObject({
    tipo: tipo('ligar'),
    esquerda: z.array(frase).min(2).max(5).readonly(),
    direita: z.array(curto).min(2).max(5).refine(xunique).readonly(),
    unico: z.boolean().optional(),
  }),
  /** Escolher os dois números que deixam a conta fácil. */
  z.strictObject({
    tipo: tipo('juntar'),
    op: z.enum(['+', '×']),
    numeros: z.array(xint(2, 999)).min(3).max(5).readonly(),
    par: z.tuple([xint(0, 4), xint(0, 4)]).readonly(),
  }),
  /**
   * Inventar uma história: escolher pessoas, coisas e números. O Zappy lê, e a resposta sai dos
   * números escolhidos (`conta`: os índices são os das lacunas de número, na ordem).
   */
  z.strictObject({
    tipo: tipo('inventar'),
    partes: z
      .array(
        z.union([
          z.strictObject({ texto: z.string().trim().min(1).max(90) }).readonly(),
          z
            .strictObject({ opcoes: z.array(curto).min(2).max(4).refine(xunique).readonly() })
            .readonly(),
          z
            .strictObject({
              numero: z
                .strictObject({
                  min: xint(1, 100_000),
                  max: xint(2, 100_000),
                  passo: xint(1, 10_000),
                  /** `centavos` escreve R$ 4,50. */
                  jeito: z.enum(['numero', 'centavos']).optional(),
                })
                .readonly(),
            })
            .readonly(),
        ]),
      )
      .min(3)
      .max(14)
      .readonly(),
    conta: z
      .strictObject({
        op: z.enum(['+', '-', '×', '÷']),
        a: xint(0, 3),
        b: xint(0, 3),
        /** Para passar o primeiro número à unidade do segundo (quilo para grama: 1000). */
        fator: xint(1, 1000).optional(),
        /** A história tem de combinar com estes dois números (6 × 8), em qualquer ordem. */
        pede: z
          .tuple([xint(1, 1000), xint(1, 1000)])
          .readonly()
          .optional(),
      })
      .readonly(),
  }),
  /** Andar no calendário com saltos de uma semana e de um dia. */
  z.strictObject({
    tipo: tipo('calendario'),
    /** O dia da semana do dia 1 do primeiro mês (0 é domingo). */
    comeca: xint(0, 6),
    meses: z
      .array(z.strictObject({ nome: curto, dias: xint(28, 31) }).readonly())
      .min(1)
      .max(2)
      .readonly(),
    dia: xint(1, 31),
    anda: xint(2, 45),
    /** Mostra quantos dias já andou (`false` quando essa é a pergunta). */
    conta: z.boolean(),
  }),
  /** Repartir inteiros entre amigos: escolher o corte e dar uma fatia a cada um por vez. */
  z.strictObject({
    tipo: tipo('pizzas'),
    inteiros: xint(1, 5),
    pessoas: xint(2, 6),
    cortes: z.array(xint(2, 8)).min(2).max(4).refine(xunique).readonly(),
  }),
  /** Qual foto cresceu (ou diminuiu) sem esticar? */
  z.strictObject({
    tipo: tipo('fotos'),
    original: z.tuple([xint(1, 8), xint(1, 8)]).readonly(),
    fotos: z
      .array(z.tuple([xint(1, 10), xint(1, 10)]).readonly())
      .min(3)
      .max(4)
      .readonly(),
  }),
  /** A pilha de cubos: abrir camada por camada. `alturas[linha][coluna]`, a da frente por último. */
  z.strictObject({
    tipo: tipo('pilha'),
    alturas: z
      .array(z.array(xint(0, 4)).min(2).max(5).readonly())
      .min(2)
      .max(4)
      .readonly(),
  }),
  /** Repetir um valor tantas vezes (parcelas, garrafas) e ver o total crescer. */
  z.strictObject({
    tipo: tipo('vezes'),
    nome: curto,
    valor: xint(5, 100_000),
    vezes: xint(2, 12),
    /** O preço à vista, para comparar. */
    contra: z
      .strictObject({ nome: curto, valor: xint(5, 1_000_000) })
      .readonly()
      .optional(),
  }),
  /** Mudar o menor número de balões para a frase “todo balão é vermelho” ficar falsa. */
  z.strictObject({
    tipo: tipo('contraexemplo'),
    quantos: xint(4, 8),
    frase,
  }),
  /** Dizer o que a figura fez: espelhou (0), deslizou (1) ou girou (2). */
  z.strictObject({
    tipo: tipo('movimentos'),
    casos: z.array(xint(0, 2)).min(2).max(4).readonly(),
  }),
  /** Um quadro do Explorador, com as regras dele. */
  z.strictObject({ tipo: tipo('ano'), quadro: anoQuadro }),
])
export type QuadroDoCon = z.infer<typeof conQuadro>
export type QuadroDoConDe<T extends QuadroDoCon['tipo']> = Extract<QuadroDoCon, { tipo: T }>

// ── Os textos dos números ────────────────────────────────────────────────────────────────────

/** 48305 → “48.305”; com `decimais`, 725 → “7,25”. */
export function numeroDoCon(n: number, decimais = 0): string {
  const base = 10 ** decimais
  const inteiro = String(Math.floor(n / base)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return decimais ? `${inteiro},${String(n % base).padStart(decimais, '0')}` : inteiro
}
/** 725 → “R$ 7,25”. */
export const reaisDoCon = (centavos: number) => `R$ ${numeroDoCon(centavos, 2)}`

/** Os nomes das casas, da centena de milhar ao centésimo (a casa `e` está em `5 - e`). */
export const CASAS_DO_CON = [
  'centena de milhar',
  'dezena de milhar',
  'milhar',
  'centena',
  'dezena',
  'unidade',
  'décimo',
  'centésimo',
] as const
const CASAS_PLURAL = [
  'centenas de milhar',
  'dezenas de milhar',
  'milhares',
  'centenas',
  'dezenas',
  'unidades',
  'décimos',
  'centésimos',
] as const
export const nomeDaCasa = (expoente: number) => CASAS_DO_CON[5 - expoente] ?? ''
export const casaNoPlural = (expoente: number) => CASAS_PLURAL[5 - expoente] ?? ''
/** “dos milhares”, “das centenas”. */
export const dasCasas = (expoente: number) =>
  `${expoente === 3 || expoente < 0 ? 'dos' : 'das'} ${casaNoPlural(expoente)}`
/** Os expoentes das casas do quadro, da esquerda para a direita. */
export const casasDoQuadro = (q: Readonly<{ maior: number; menor: number }>) =>
  Array.from({ length: q.maior - q.menor + 1 }, (_, i) => q.maior - i)
/** O algarismo de `n` na casa `e` (com `menor` casas depois da vírgula). */
export const algarismoNaCasa = (n: number, e: number, menor: number) =>
  Math.floor(n / 10 ** (e - menor)) % 10
