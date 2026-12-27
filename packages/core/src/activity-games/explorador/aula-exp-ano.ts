import { z } from 'zod'
import { ANO_FIGURAS, card, cardSolution } from '../comum'
import { defineExplorador, xexplanation, xint, xnotYet, xok, xshortText, xunique } from './base'

/**
 * Explorador · o conteúdo do ano (aulas 19 a 32 do curso de matemática e os jogos dos acampamentos
 * 6 a 8 da biblioteca, nos três níveis). Decisão de 24/12/2026: a prova e a BNCC do 2º e do 3º ano
 * mandam no conteúdo; o Guia manda no jeito. Por isso os nomes aparecem (cilindro, trapézio, terça
 * parte), sempre depois de a criança mexer no material.
 *
 * Uma mecânica só, com um `quadro` por tipo de material: relógio, medidas, blocos de base dez, reta,
 * grupos iguais, repartir, pintar partes, separar, malha (espelho, deslizar, papel dobrado), ordenar,
 * saco de bolas, pesquisa, pares, linhas e colunas sem repetir, a planta de um lugar, contas de mesmo resultado, o problema que a
 * criança inventa e a figura parada (`mostra`). A jogada é sempre uma lista de números
 * (`valores`), que cada quadro lê do seu jeito. Depois do quadro certo pode vir uma pergunta com
 * cartas de texto (`depois` + `cartas`): o avaliador devolve `etapa-2` e a tela abre as cartas.
 */

const mechanic = z.literal('aula_exp_ano')
const figura = z.enum(ANO_FIGURAS)
const cor = z.enum(['vermelho', 'azul', 'amarelo', 'verde', 'roxo', 'laranja'])
const curto = z.string().trim().min(1).max(60)
/** Um item que se toca: o desenho, o texto ou os dois. `gira` é em graus. */
const item = z
  .strictObject({
    texto: curto.optional(),
    figura: figura.optional(),
    gira: xint(0, 345).optional(),
  })
  .readonly()
const itens = z.array(item).min(2).max(8).readonly()
const casas = z.array(xint(0, 99)).min(1).max(24).refine(xunique).readonly()
/** Os desenhos da planta, vistos de cima. */
export const DESENHOS_DA_PLANTA = [
  'porta',
  'portao',
  'janela',
  'cama',
  'mesa',
  'armario',
  'sofa',
  'arvore',
  'bebedouro',
  'parede',
] as const
const nomeDaPlanta = { nome: curto, desenho: z.enum(DESENHOS_DA_PLANTA) }
const ponto = z.tuple([xint(0, 11), xint(0, 6)]).readonly()
/** Uma figura de quadradinhos, contada a partir do canto dela. */
const casinhas = z.array(ponto).min(2).max(12).refine(xunique).readonly()
const quatro = z.tuple([xint(0, 9), xint(0, 19), xint(0, 19), xint(0, 19)]).readonly()

const quadro = z.discriminatedUnion('tipo', [
  /**
   * O relógio. `ponteiros`: a criança gira os ponteiros (o digital com o alvo aparece quando
   * `mostraAlvo`). `digital`: os ponteiros parados mostram o alvo e a criança acerta o digital.
   */
  z.strictObject({
    tipo: z.literal('relogio'),
    modo: z.enum(['ponteiros', 'digital']),
    inicio: xint(0, 1439),
    alvo: xint(0, 1439),
    passo: z.union([z.literal(1), z.literal(5), z.literal(15), z.literal(30)]),
    mostraAlvo: z.boolean(),
  }),
  /** Juntar peças até o alvo: a jarra, a balança, a régua, a barra do tempo ou o dinheiro. */
  z.strictObject({
    tipo: z.literal('medidas'),
    desenho: z.enum(['jarra', 'balanca', 'regua', 'tempo', 'dinheiro']),
    alvo: xint(1, 9999),
    rotulo: curto,
    pecas: z
      .array(z.strictObject({ valor: xint(1, 5000), rotulo: curto }).readonly())
      .min(1)
      .max(5)
      .readonly(),
    /** No máximo tantas peças (“com 3 notas”). */
    ate: xint(1, 12).optional(),
  }),
  /**
   * O material de base dez: milhar, centena, dezena e unidade. Começa em `inicio` (com mais de nove
   * numa casa, falta trocar) e termina no `alvo`, com no máximo nove em cada casa. `conta` desenha a
   * conta armada ao lado, preenchida pelo que está nas casas.
   */
  z.strictObject({
    tipo: z.literal('blocos'),
    inicio: quatro,
    alvo: xint(1, 9999),
    casas: z.union([z.literal(2), z.literal(3), z.literal(4)]),
    conta: z
      .strictObject({ a: xint(0, 9999), b: xint(0, 9999), op: z.enum(['+', '-']) })
      .readonly()
      .optional(),
  }),
  /** A reta numérica: andar com os saltos até o alvo. */
  z.strictObject({
    tipo: z.literal('reta'),
    min: xint(0, 9999),
    max: xint(1, 9999),
    marcas: xint(1, 1000),
    inicio: xint(0, 9999),
    alvo: xint(0, 9999),
    saltos: z.array(xint(1, 1000)).min(1).max(3).refine(xunique).readonly(),
    mostraAlvo: z.boolean(),
    /** A mesma reta em pé, com os graus: o termômetro (Mirim 1). */
    desenho: z.literal('termometro').optional(),
    /** Lugares com nome que a pergunta já deu (“de manhã”, 18). */
    pontos: z
      .array(z.strictObject({ valor: xint(0, 9999), nome: curto }).readonly())
      .min(1)
      .max(3)
      .readonly()
      .optional(),
  }),
  /** Grupos iguais em fileiras. */
  z.strictObject({
    tipo: z.literal('grupos'),
    figura,
    grupos: xint(1, 10),
    cada: xint(1, 10),
    mexe: z.enum(['grupos', 'cada', 'ambos']),
    /** Como a pergunta chama os grupos e o que há em cada um (“fileiras”, “flores em cada fileira”). */
    nomes: z.tuple([curto, curto]).readonly().optional(),
  }),
  /** Repartir em partes iguais. */
  z.strictObject({ tipo: z.literal('partes'), figura, total: xint(2, 40), partes: xint(2, 10) }),
  /** Pintar uma quantidade de partes de um inteiro repartido igual. */
  z.strictObject({
    tipo: z.literal('pintar'),
    forma: z.enum(['barra', 'roda', 'malha']),
    partes: xint(2, 20),
    alvo: xint(1, 20),
    colunas: xint(1, 10).optional(),
    /** O que está escrito em cada parte (as faces do dado, de 1 a 6). */
    nomes: z.array(curto).min(2).max(20).readonly().optional(),
  }),
  /** Levar cada item ao seu grupo. Com `pistas` e `unico`, vira o quadro de quem é quem. */
  z.strictObject({
    tipo: z.literal('separar'),
    notas: z
      .array(z.union([z.literal(2), z.literal(5), z.literal(10)]))
      .min(1)
      .max(3)
      .readonly()
      .optional(),
    itens,
    destinos: z.array(item).min(2).max(5).readonly(),
    pistas: z.array(xshortText).min(1).max(4).readonly().optional(),
    unico: z.boolean().optional(),
  }),
  /** A malha: o espelho, a figura que desliza ou os furos do papel dobrado (`vh`: duas vezes). */
  z.strictObject({
    tipo: z.literal('malha'),
    modo: z.enum(['espelho', 'deslizar', 'dobra']),
    colunas: xint(3, 10),
    linhas: xint(2, 6),
    modelo: casas,
    eixo: z.enum(['v', 'h', 'vh']).optional(),
    desloca: z
      .tuple([xint(-9, 9), xint(-5, 5)])
      .readonly()
      .optional(),
  }),
  /** Tocar na ordem: números, figuras ou as folhas de uma pilha (`folhas`, da de baixo à de cima). */
  z.strictObject({
    tipo: z.literal('ordenar'),
    itens,
    folhas: z
      .array(
        z
          .strictObject({
            item: xint(0, 7),
            x: xint(0, 9),
            y: xint(0, 6),
            w: xint(1, 9),
            h: xint(1, 6),
            cor,
          })
          .readonly(),
      )
      .min(2)
      .max(6)
      .readonly()
      .optional(),
    pistas: z.array(xshortText).min(1).max(4).readonly().optional(),
    /** As figuras estão coladas num vidro, nesta ordem: a criança dá a ordem de quem vê por trás. */
    vidro: z.literal(true).optional(),
    /** A roleta: o item 1 é o número 1, o item 2 é o número 2… e este é o código a trocar. */
    roleta: z.array(xint(1, 8)).min(3).max(8).refine(xunique).readonly().optional(),
  }),
  /**
   * Comparar o lugar que duas figuras ocupam pondo uma em cima da outra (EF03MA21). A jogada é a
   * casa do canto da figura que anda: `[x, y]`. Está certo quando não dá para cobrir mais.
   */
  z.strictObject({
    tipo: z.literal('sobrepor'),
    colunas: xint(4, 12),
    linhas: xint(3, 7),
    fixa: z.strictObject({ nome: curto, cor, casas: casinhas, lugar: ponto }).readonly(),
    anda: z.strictObject({ nome: curto, cor, casas: casinhas, lugar: ponto }).readonly(),
  }),
  /** Encher o saco para a frase ficar verdadeira. */
  z.strictObject({
    tipo: z.literal('saco'),
    cores: z.array(cor).min(2).max(3).refine(xunique).readonly(),
    total: xint(2, 12),
    regra: z.enum(['mais', 'menos', 'igual', 'impossivel', 'certeza']),
    cor: xint(0, 2),
  }),
  /** Contar as respostas de uma pesquisa e montar o gráfico. */
  z.strictObject({
    tipo: z.literal('pesquisa'),
    categorias: z.array(item).min(2).max(4).readonly(),
    respostas: z.array(xint(0, 3)).min(3).max(20).readonly(),
  }),
  /** A tabela de dupla entrada (EF02MA22, EF03MA26 e 27): tocar onde a linha e a coluna se encontram. */
  z.strictObject({
    tipo: z.literal('tabela'),
    linhas: z.array(item).min(2).max(4).readonly(),
    colunas: z.array(curto).min(2).max(3).refine(xunique).readonly(),
    valores: z
      .array(z.array(xint(0, 99)).min(2).max(3).readonly())
      .min(2)
      .max(4)
      .readonly(),
  }),
  /** Formar pares: sobra um ou não sobra. */
  z.strictObject({ tipo: z.literal('pares'), figura, quantos: xint(2, 21) }),
  /**
   * Linhas e colunas sem repetir (o quadro clássico da prova): cada figura aparece uma vez em cada
   * linha e em cada coluna. `dadas` são as casas que já vêm prontas: `[casa, figura]`.
   */
  z.strictObject({
    tipo: z.literal('latino'),
    figuras: z.array(figura).min(3).max(4).refine(xunique).readonly(),
    dadas: z
      .array(z.tuple([xint(0, 15), xint(0, 3)]).readonly())
      .min(2)
      .max(14)
      .readonly(),
  }),
  /**
   * A planta de um lugar, visto de cima (EF02MA13 e EF03MA12). `montar`: a criança põe cada peça na
   * malha, do jeito dela, dentro das regras (`na: 'parede'` encosta na beirada; `lado` + `de` pedem a
   * peça logo ao lado de outra). `caminho`: ela traça o trajeto da entrada à saída, passa pelos
   * pontos de referência e desvia do que está no meio.
   */
  z.strictObject({
    tipo: z.literal('planta'),
    modo: z.enum(['montar', 'caminho']),
    colunas: xint(4, 8),
    linhas: xint(3, 6),
    pecas: z
      .array(
        z
          .strictObject({
            ...nomeDaPlanta,
            na: z.literal('parede').optional(),
            lado: z.enum(['direita', 'esquerda', 'em cima', 'embaixo']).optional(),
            de: xint(0, 7).optional(),
          })
          .readonly(),
      )
      .min(2)
      .max(6)
      .readonly()
      .optional(),
    pistas: z.array(xshortText).min(1).max(4).readonly().optional(),
    fixos: z
      .array(
        z
          .strictObject({
            ...nomeDaPlanta,
            casa: xint(0, 47),
            papel: z.enum(['entrada', 'saida', 'passa', 'movel']),
          })
          .readonly(),
      )
      .min(2)
      .max(20)
      .readonly()
      .optional(),
  }),
  /** Contas diferentes com o mesmo resultado (EF03MA11). Os números andam de `passo` em `passo`. */
  z.strictObject({
    tipo: z.literal('contas'),
    op: z.enum(['+', '-', '×']),
    alvo: xint(1, 1000),
    quantas: xint(2, 4),
    max: xint(2, 1000),
    passo: xint(1, 100),
  }),
  /** Inventar um problema: a criança escolhe os pedaços da história, e o Zappy a lê. */
  z.strictObject({
    tipo: z.literal('problema'),
    partes: z
      .array(
        z.union([
          z.strictObject({ texto: curto }).readonly(),
          z
            .strictObject({ opcoes: z.array(curto).min(2).max(4).refine(xunique).readonly() })
            .readonly(),
        ]),
      )
      .min(3)
      .max(14)
      .readonly(),
  }),
  /** Só a figura: a rodada é a pergunta. */
  z.strictObject({ tipo: z.literal('mostra'), itens: z.array(item).min(1).max(6).readonly() }),
])
export type QuadroDoAno = z.infer<typeof quadro>

/**
 * O que o cartão A–E mostra parado, no lugar do quadro ainda vazio: os dados que a pergunta já deu,
 * nunca a resposta. `valores` preenche o próprio quadro; `fileiras` desenha as coisas da pergunta.
 */
const cena = z.union([
  z.strictObject({ valores: z.array(xint(0, 20)).min(1).max(10).readonly() }).readonly(),
  z
    .strictObject({
      fileiras: z.array(z.array(item).min(1).max(8).readonly()).min(1).max(8).readonly(),
      legenda: curto.optional(),
    })
    .readonly(),
])
export type CenaDoAno = z.infer<typeof cena>

const config = z
  .strictObject({
    mechanic,
    quadro,
    cena: cena.optional(),
    /** A pergunta depois do quadro certo (o Zappy fala) e as cartas dela. */
    depois: xshortText.optional(),
    cartas: z.array(curto).min(2).max(4).refine(xunique).readonly().optional(),
    card: card.optional(),
  })
  .readonly()
const play = z
  .strictObject({
    mechanic,
    valores: z.array(xint(-1, 9999)).max(60).readonly(),
    resposta: xint(0, 3).nullable(),
  })
  .readonly()
const solution = z
  .strictObject({
    mechanic,
    /** `separar`: o grupo de cada item. `ordenar`: a ordem certa. `tabela`: a linha e a coluna. */
    certo: z.array(xint(0, 7)).min(2).max(8).readonly().optional(),
    /** `separar`: o que o Zappy diz do item no grupo errado. */
    porItem: z.array(z.string().trim().max(300)).max(8).readonly().optional(),
    /** `problema`: as escolhas que servem em cada lacuna (todas, quando é gosto da criança). */
    aceita: z
      .array(z.array(xint(0, 3)).min(1).max(4).readonly())
      .min(1)
      .max(8)
      .readonly()
      .optional(),
    /** `problema`: outra história que dá a mesma conta (6 bolas de 4 reais também são 24). */
    outroJeito: z
      .array(z.array(xint(0, 3)).min(1).max(4).readonly())
      .min(1)
      .max(8)
      .readonly()
      .optional(),
    /** A carta certa e o porquê de cada errada (vazio na certa). */
    resposta: xint(0, 3).optional(),
    porques: z.array(z.string().trim().max(300)).max(4).readonly().optional(),
    explanation: xexplanation,
    card: cardSolution.optional(),
  })
  .readonly()
type Config = z.infer<typeof config>
type Solution = z.infer<typeof solution>
type Falta = Readonly<{ fala: string; marks?: readonly string[] }>

export const CASAS_DO_ANO = ['milhar', 'centena', 'dezena', 'unidade'] as const
const CASAS_NO_PLURAL = ['milhares', 'centenas', 'dezenas', 'unidades'] as const
const PESO = [1000, 100, 10, 1] as const
const LUGAR = [
  'primeira',
  'segunda',
  'terceira',
  'quarta',
  'quinta',
  'sexta',
  'sétima',
  'oitava',
] as const
/** Quanto vale o que está nas casas do material de base dez. */
export const valorDosBlocos = (v: readonly number[]) =>
  PESO.reduce<number>((total, peso, i) => total + peso * (v[i] ?? 0), 0)
/** “7:05”: o relógio digital de um total de minutos. */
export function relogioDigital(minutos: number) {
  const m = ((minutos % 1440) + 1440) % 1440
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`
}

type Malha = Extract<QuadroDoAno, { tipo: 'malha' }>
/** As casas que a criança pinta: o reflexo, a figura deslizada ou os furos do outro lado da dobra. */
export function alvoDaMalha(q: Malha): readonly number[] | null {
  const saida: number[] = []
  for (const casa of q.modelo) {
    const x = casa % q.colunas
    const y = Math.floor(casa / q.colunas)
    const [vx, vy] = [q.colunas - 1 - x, q.linhas - 1 - y]
    const novas: (readonly [number, number])[] =
      q.modo === 'deslizar'
        ? [[x + (q.desloca?.[0] ?? 0), y + (q.desloca?.[1] ?? 0)]]
        : q.eixo === 'h'
          ? [[x, vy]]
          : q.eixo === 'vh'
            ? [
                [vx, y],
                [x, vy],
                [vx, vy],
              ]
            : [[vx, y]]
    for (const [nx, ny] of novas) {
      if (nx < 0 || ny < 0 || nx >= q.colunas || ny >= q.linhas) return null
      const nova = ny * q.colunas + nx
      if (q.modelo.includes(nova) || saida.includes(nova)) return null
      saida.push(nova)
    }
  }
  return saida.sort((a, b) => a - b)
}

type Sobrepor = Extract<QuadroDoAno, { tipo: 'sobrepor' }>
/** As casas da figura que anda, no lugar `[x, y]`; `null` se ela sai da malha. */
export function casasNoLugar(
  q: Pick<Sobrepor, 'colunas' | 'linhas'>,
  casas: readonly (readonly [number, number])[],
  [x, y]: readonly [number, number],
): readonly number[] | null {
  if (casas.some(([cx, cy]) => x + cx >= q.colunas || y + cy >= q.linhas)) return null
  return casas.map(([cx, cy]) => (y + cy) * q.colunas + x + cx)
}
/** Quantas casas uma figura cobre da outra com a que anda em `[x, y]`; -1 fora da malha. */
function cobertas(q: Sobrepor, x: number, y: number): number {
  const fixa = casasNoLugar(q, q.fixa.casas, q.fixa.lugar)
  const anda = casasNoLugar(q, q.anda.casas, [x, y])
  return fixa && anda ? anda.filter((casa) => fixa.includes(casa)).length : -1
}
/** O lugar que mais cobre (o primeiro, da esquerda para a direita, de cima para baixo). */
function melhorLugar(q: Sobrepor): readonly [x: number, y: number, casas: number] {
  let melhor: readonly [number, number, number] = [0, 0, -1]
  for (let y = 0; y < q.linhas; y++)
    for (let x = 0; x < q.colunas; x++) {
      const n = cobertas(q, x, y)
      if (n > melhor[2]) melhor = [x, y, n]
    }
  return melhor
}

type Planta = Extract<QuadroDoAno, { tipo: 'planta' }>
const DIRECAO = {
  direita: [1, 0],
  esquerda: [-1, 0],
  'em cima': [0, -1],
  embaixo: [0, 1],
} as const
/** A casa ao lado, ou -1 fora da planta. */
function aoLado(
  q: Pick<Planta, 'colunas' | 'linhas'>,
  casa: number,
  [dx, dy]: readonly [number, number],
) {
  const x = (casa % q.colunas) + dx
  const y = Math.floor(casa / q.colunas) + dy
  return x < 0 || y < 0 || x >= q.colunas || y >= q.linhas ? -1 : y * q.colunas + x
}
const vizinhas = (q: Pick<Planta, 'colunas' | 'linhas'>, casa: number) =>
  Object.values(DIRECAO)
    .map((delta) => aoLado(q, casa, delta))
    .filter((c) => c >= 0)
const naParede = (q: Pick<Planta, 'colunas' | 'linhas'>, casa: number) =>
  vizinhas(q, casa).length < 4
const comPapel = (q: Planta, papel: string) =>
  (q.fixos ?? []).filter((f) => f.papel === papel).map((f) => f.casa)
/** O trajeto anda de vizinha em vizinha, a partir da entrada, sem atravessar um móvel? */
export function trajetoPossivel(q: Planta, v: readonly number[]): boolean {
  const moveis = comPapel(q, 'movel')
  const trajeto = [comPapel(q, 'entrada')[0] ?? 0, ...v]
  return (
    xunique(trajeto) &&
    v.every((casa, i) => vizinhas(q, trajeto[i] ?? 0).includes(casa) && !moveis.includes(casa))
  )
}
/** Um trajeto certo: o primeiro que a busca acha, do mais curto ao mais comprido. */
function trajetoCerto(q: Planta): number[] | null {
  const saida = comPapel(q, 'saida')[0]
  const moveis = comPapel(q, 'movel')
  const passa = comPapel(q, 'passa')
  let fila: number[][] = [[comPapel(q, 'entrada')[0] ?? 0]]
  for (let passos = 0; passos < q.colunas * q.linhas && fila.length; passos++) {
    const proxima: number[][] = []
    const vistas = new Set<string>()
    for (const trajeto of fila) {
      const aqui = trajeto[trajeto.length - 1] ?? 0
      if (aqui === saida) {
        if (passa.every((c) => trajeto.includes(c))) return trajeto.slice(1)
        continue
      }
      for (const casa of vizinhas(q, aqui)) {
        if (moveis.includes(casa) || trajeto.includes(casa)) continue
        // Uma cópia por casa e por pontos já visitados basta para achar um trajeto.
        const chave = `${casa}:${passa.filter((c) => c === casa || trajeto.includes(c)).join()}`
        if (vistas.has(chave)) continue
        vistas.add(chave)
        proxima.push([...trajeto, casa])
      }
    }
    fila = proxima
  }
  return null
}
type Latino = Extract<QuadroDoAno, { tipo: 'latino' }>
/** A casa que repete a figura de outra, na mesma linha ou na mesma coluna; -1 sem repetição. */
function repetida(lado: number, v: readonly number[]): number {
  return v.findIndex(
    (n, i) =>
      n >= 0 &&
      v.some(
        (m, j) =>
          j < i &&
          m === n &&
          (i % lado === j % lado || Math.floor(i / lado) === Math.floor(j / lado)),
      ),
  )
}
/** As maneiras de completar o quadro, até `teto` (a rodada precisa ter uma só). */
function completos(q: Latino, teto = 2): number[][] {
  const lado = q.figuras.length
  const achados: number[][] = []
  const tentar = (v: number[]) => {
    if (achados.length >= teto || repetida(lado, v) >= 0) return
    const casa = v.indexOf(-1)
    if (casa < 0) {
      achados.push(v)
      return
    }
    for (let n = 0; n < lado; n++) tentar(v.map((x, i) => (i === casa ? n : x)))
  }
  tentar(inicial(q))
  return achados
}
type Problema = Extract<QuadroDoAno, { tipo: 'problema' }>
/** As lacunas do problema, na ordem. */
export const lacunasDoProblema = (q: Problema) =>
  q.partes.flatMap((parte) => ('opcoes' in parte ? [parte.opcoes] : []))
type Contas = Extract<QuadroDoAno, { tipo: 'contas' }>
export const resultadoDaConta = (op: Contas['op'], a: number, b: number) =>
  op === '+' ? a + b : op === '-' ? a - b : a * b

/** A jogada do começo de cada quadro. */
function inicial(q: QuadroDoAno): number[] {
  switch (q.tipo) {
    case 'relogio':
    case 'reta':
      return [q.inicio]
    case 'medidas':
      return q.pecas.map(() => 0)
    case 'blocos':
      return [...q.inicio]
    case 'grupos':
      return [
        q.mexe === 'cada' ? q.grupos : 0,
        q.mexe === 'grupos' ? q.cada : q.mexe === 'cada' ? 0 : 1,
      ]
    case 'partes':
      return Array.from({ length: q.partes }, () => 0)
    case 'separar':
      return q.itens.map(() => -1)
    case 'saco':
      return q.cores.map(() => 0)
    case 'pesquisa':
      return q.categorias.map(() => 0)
    case 'tabela':
      return [-1, -1]
    case 'pares':
      return [0]
    case 'latino': {
      const v = Array.from({ length: q.figuras.length ** 2 }, () => -1)
      for (const [casa, qual] of q.dadas) v[casa] = qual
      return v
    }
    case 'planta':
      return (q.modo === 'montar' && q.pecas?.map(() => -1)) || []
    case 'sobrepor':
      return [...q.anda.lugar]
    case 'contas':
      return Array.from({ length: q.quantas * 2 }, () => 0)
    case 'problema':
      return lacunasDoProblema(q).map(() => -1)
    default:
      return []
  }
}

/** A jogada cabe no quadro? */
function impossivel(q: QuadroDoAno, v: readonly number[]): boolean {
  const cada = (n: number, min: number, max: number) =>
    v.length !== n || v.some((x) => x < min || x > max)
  const lista = (teto: number, tamanho: number) =>
    v.length > tamanho || !xunique(v) || v.some((x) => x < 0 || x >= teto)
  switch (q.tipo) {
    case 'relogio':
      return cada(1, 0, 1439)
    case 'reta':
      return cada(1, q.min, q.max)
    case 'medidas':
      return cada(q.pecas.length, 0, 20)
    case 'blocos':
      return cada(4, 0, 19)
    case 'grupos':
      return cada(2, 0, 10)
    case 'partes':
      return cada(q.partes, 0, q.total) || v.reduce((a, b) => a + b, 0) > q.total
    case 'pintar':
      return lista(q.partes, q.partes)
    case 'separar':
      return cada(q.itens.length, -1, q.destinos.length - 1)
    case 'malha':
      return lista(q.colunas * q.linhas, 59) || v.some((x) => q.modelo.includes(x))
    case 'ordenar':
      return lista(q.itens.length, q.itens.length)
    case 'sobrepor':
      return v.length !== 2 || cobertas(q, v[0] ?? 0, v[1] ?? 0) < 0
    case 'saco':
      return cada(q.cores.length, 0, q.total)
    case 'pesquisa':
      return cada(q.categorias.length, 0, 20)
    case 'tabela':
      return (
        v.length !== 2 ||
        (v[0] ?? 0) >= q.linhas.length ||
        (v[1] ?? 0) >= q.colunas.length ||
        v.some((x) => x < -1) ||
        (v[0] === -1) !== (v[1] === -1)
      )
    case 'pares':
      return cada(1, 0, Math.floor(q.quantos / 2))
    case 'latino':
      return (
        cada(q.figuras.length ** 2, -1, q.figuras.length - 1) ||
        q.dadas.some(([casa, qual]) => v[casa] !== qual)
      )
    case 'planta': {
      if (q.modo === 'caminho') return !trajetoPossivel(q, v)
      const postas = v.filter((casa) => casa >= 0)
      return cada(q.pecas?.length ?? 0, -1, q.colunas * q.linhas - 1) || !xunique(postas)
    }
    case 'contas':
      return cada(q.quantas * 2, 0, q.max) || v.some((n) => n % q.passo)
    case 'problema': {
      const lacunas = lacunasDoProblema(q)
      return v.length !== lacunas.length || v.some((n, i) => n >= (lacunas[i]?.length ?? 0))
    }
    case 'mostra':
      return v.length > 0
  }
}

const soma = (v: readonly number[]) => v.reduce((a, b) => a + b, 0)

/** O que falta no quadro, na fala do Zappy; `null` = está certo. */
function falta(
  q: QuadroDoAno,
  s: Pick<Solution, 'certo' | 'porItem' | 'aceita' | 'outroJeito'>,
  v: readonly number[],
): Falta | null {
  switch (q.tipo) {
    case 'relogio': {
      const minutos = v[0] ?? 0
      const [a, b] = [((minutos % 720) + 720) % 720, q.alvo % 720]
      if (a === b) return null
      if (a % 60 === b % 60)
        return {
          fala:
            q.modo === 'digital'
              ? 'Os minutos estão certos. Agora olhe o ponteiro pequeno: ele mostra a hora.'
              : 'Os minutos estão certos. Agora confira a hora no ponteiro pequeno.',
          marks: ['hora'],
        }
      return {
        fala: 'Confira o ponteiro grande: de um número para o outro passam cinco minutos.',
        marks: ['minuto'],
      }
    }
    case 'medidas': {
      const total = q.pecas.reduce((t, peca, i) => t + peca.valor * (v[i] ?? 0), 0)
      if ((q.desenho === 'jarra' || q.desenho === 'regua') && total !== q.alvo) {
        const peca = q.desenho === 'jarra' ? 'um copo' : 'uma fita'
        const fala =
          total < q.alvo
            ? `Falta um pouco. Toque no mais para pôr ${peca}.`
            : `Passou de ${q.rotulo}. Toque no menos para tirar ${peca}.`
        return { fala, marks: ['total'] }
      }
      if (total < q.alvo)
        return { fala: `Ainda não chegou em ${q.rotulo}. Junte mais.`, marks: ['total'] }
      if (total > q.alvo)
        return { fala: `Passou de ${q.rotulo}. Tire uma peça e tente outra.`, marks: ['total'] }
      if (q.ate !== undefined && soma(v) > q.ate)
        return { fala: `O valor está certo, mas use no máximo ${q.ate} peças.`, marks: ['total'] }
      return null
    }
    case 'blocos': {
      const valor = valorDosBlocos(v)
      const errada = PESO.findIndex((peso, i) => Math.floor(q.alvo / peso) % 10 !== (v[i] ?? 0))
      // Na conta de menos, abrir deixa dez ou mais numa casa de propósito: o que falta é tirar.
      if (q.conta?.op === '-' && valor !== q.alvo) {
        const { a, b } = q.conta
        const saiu = a - valor
        return {
          fala:
            saiu > b
              ? `Saíram ${saiu}, mais do que ${b}. Ponha de volta o que passou.`
              : saiu > 0
                ? `Até agora saíram ${saiu}. A conta pede para tirar ${b}.`
                : saiu === 0
                  ? `Ainda não saiu nada. A conta pede para tirar ${b}.`
                  : `Agora há ${valor}, mais do que os ${a} do começo. Tire o que entrou.`,
          marks: [`casa-${errada}`],
        }
      }
      const cheia = v.findIndex((n) => n > 9)
      if (cheia > 0)
        return {
          fala: `Há ${v[cheia]} ${CASAS_NO_PLURAL[cheia]}. Dez ${CASAS_NO_PLURAL[cheia]} viram 1 ${CASAS_DO_ANO[cheia - 1]}: toque em Trocar.`,
          marks: [`casa-${cheia}`],
        }
      if (valor === q.alvo) return null
      return {
        fala: `Olhe a casa das ${CASAS_NO_PLURAL[errada]} e conte de novo.`,
        marks: [`casa-${errada}`],
      }
    }
    case 'reta': {
      const lugar = v[0] ?? 0
      if (lugar === q.alvo) return null
      return {
        fala:
          lugar < q.alvo ? 'Ainda falta andar para a frente.' : 'Passou do lugar. Volte um pouco.',
        marks: ['pino'],
      }
    }
    case 'grupos': {
      if (v[0] !== q.grupos)
        return {
          fala: q.nomes
            ? `Confira o número de ${q.nomes[0]}. Leia a pergunta de novo.`
            : 'Conte os grupos: cada fileira é um grupo.',
          marks: ['grupos'],
        }
      if (v[1] !== q.cada)
        return {
          fala: q.nomes
            ? `Agora confira o número de ${q.nomes[1]}.`
            : 'Agora confira quantos ficam em cada grupo.',
          marks: ['cada'],
        }
      return null
    }
    case 'partes': {
      const resto = q.total - soma(v)
      if (resto > 0)
        return {
          fala:
            resto === 1 ? 'Ainda falta 1 para repartir.' : `Ainda faltam ${resto} para repartir.`,
          marks: ['resto'],
        }
      const maior = v.indexOf(Math.max(...v))
      return v.every((n) => n === v[0])
        ? null
        : {
            fala: 'Use o menos na parte com mais peças. Toque na que tem menos para pôr uma lá.',
            marks: [`parte-${maior}`],
          }
    }
    case 'pintar':
      if (v.length === q.alvo) return null
      return {
        fala:
          v.length < q.alvo
            ? 'Falta pintar mais partes.'
            : 'Você pintou partes a mais. Toque numa para tirar.',
        marks: ['pintar'],
      }
    case 'separar': {
      const solto = v.indexOf(-1)
      if (solto >= 0)
        return { fala: 'Ainda há peça sem lugar. Leve todas.', marks: [`item-${solto}`] }
      const errado = v.findIndex((destino, i) => destino !== s.certo?.[i])
      if (errado < 0) return null
      return {
        fala:
          s.porItem?.[errado] ||
          (q.pistas
            ? 'Leia as pistas de novo. Uma delas não combina.'
            : 'Uma peça está no grupo errado. Olhe com calma.'),
        marks: [`item-${errado}`],
      }
    }
    case 'malha': {
      const alvo = alvoDaMalha(q) ?? []
      const aMais = v.find((casa) => !alvo.includes(casa))
      if (aMais !== undefined)
        return {
          fala:
            q.modo === 'deslizar'
              ? 'Ao deslizar, todas as casas andam a mesma distância, para o mesmo lado.'
              : 'Conte as casas até a linha: do outro lado é a mesma distância.',
          marks: [`malha-${aMais}`],
        }
      return v.length < alvo.length
        ? { fala: 'Está indo bem. Ainda faltam casas.', marks: ['malha'] }
        : null
    }
    case 'ordenar': {
      if (v.length < q.itens.length) return { fala: 'Toque em todas, na ordem.', marks: ['ordem'] }
      const errado = v.findIndex((qual, i) => qual !== s.certo?.[i])
      if (errado < 0) return null
      const marks = [`item-${v[errado]}`]
      if (q.folhas)
        return {
          fala: 'Olhe onde uma folha tapa a outra: a que está inteira está por cima.',
          marks,
        }
      if (q.vidro)
        return {
          fala: 'Quem vê por trás troca os lados: a figura da ponta direita aparece na esquerda.',
          marks,
        }
      if (q.roleta)
        return {
          fala: `Olhe a roleta: a ${LUGAR[errado]} letra é a do número ${q.roleta[errado]}.`,
          marks,
        }
      return {
        fala:
          s.porItem?.[v[errado] ?? 0] ||
          (q.pistas
            ? 'Leia as pistas de novo. Uma delas não combina com esta ordem.'
            : 'A ordem mudou em algum lugar. Compare uma com a vizinha.'),
        marks,
      }
    }
    case 'sobrepor':
      return cobertas(q, v[0] ?? 0, v[1] ?? 0) === melhorLugar(q)[2]
        ? null
        : { fala: 'Ainda dá para cobrir mais. Leve uma figura bem em cima da outra.', marks: [] }
    case 'saco': {
      const total = soma(v)
      if (total !== q.total)
        return { fala: `O saco precisa de ${q.total} bolas. Agora tem ${total}.`, marks: ['total'] }
      const esta = v[q.cor] ?? 0
      const outras = v.filter((_, i) => i !== q.cor)
      const bate =
        q.regra === 'mais'
          ? outras.every((n) => esta > n)
          : q.regra === 'menos'
            ? esta > 0 && outras.every((n) => esta < n)
            : q.regra === 'igual'
              ? outras.every((n) => n === esta)
              : q.regra === 'impossivel'
                ? esta === 0
                : esta === q.total
      if (bate) return null
      if (q.regra === 'mais' && outras.length === 1 && outras[0] === esta)
        return {
          fala: 'Empatou! Tire uma bola com o menos. Depois, ponha outra cor com o mais.',
          marks: ['saco'],
        }
      if (q.regra === 'impossivel')
        return {
          fala: 'Ainda há uma bola dessa cor no saco. Use o menos para tirar e o mais para trocar a cor.',
          marks: ['saco'],
        }
      return { fala: 'Olhe a frase de novo e conte as bolas de cada cor.', marks: ['saco'] }
    }
    case 'pesquisa': {
      const errada = q.categorias.findIndex(
        (_, i) => q.respostas.filter((r) => r === i).length !== v[i],
      )
      return errada < 0
        ? null
        : {
            fala:
              (v[errada] ?? 0) > q.respostas.filter((r) => r === errada).length
                ? 'Tem votos a mais na coluna destacada. Confira os cartões e use o menos.'
                : 'Faltam votos na coluna destacada. Confira os cartões e use o mais.',
            marks: [`coluna-${errada}`],
          }
    }
    case 'pares':
      return v[0] === Math.floor(q.quantos / 2)
        ? null
        : { fala: 'Ainda dá para formar mais um par.', marks: ['pares'] }
    case 'latino': {
      const lado = q.figuras.length
      const casa = repetida(lado, v)
      if (casa >= 0) {
        const outra = v.findIndex(
          (n, j) =>
            j !== casa &&
            n === v[casa] &&
            (j % lado === casa % lado || Math.floor(j / lado) === Math.floor(casa / lado)),
        )
        return {
          fala:
            Math.floor(outra / lado) === Math.floor(casa / lado)
              ? 'Há uma figura repetida nesta linha.'
              : 'Há uma figura repetida nesta coluna.',
          marks: [`casa-${casa}`, `casa-${outra}`],
        }
      }
      return v.includes(-1)
        ? {
            fala: 'Ainda há casa vazia. Procure uma linha ou coluna em que falte só uma figura.',
          }
        : null
    }
    case 'planta': {
      if (q.modo === 'caminho') {
        const [saida] = comPapel(q, 'saida')
        const falta = q.fixos?.find((f) => f.papel === 'passa' && !v.includes(f.casa))
        if (v[v.length - 1] !== saida)
          return { fala: 'O caminho ainda não chegou à saída. Continue.', marks: ['planta'] }
        return falta
          ? {
              fala: `O caminho precisa passar por este ponto: ${falta.nome}.`,
              marks: [`casa-${falta.casa}`],
            }
          : null
      }
      const pecas = q.pecas ?? []
      const solta = v.indexOf(-1)
      if (solta >= 0)
        return {
          fala: `Ainda falta pôr na planta: ${pecas[solta]?.nome}.`,
          marks: [`peca-${solta}`],
        }
      for (const [i, peca] of pecas.entries()) {
        const casa = v[i] ?? 0
        if (peca.na && !naParede(q, casa))
          return {
            fala: `Esta peça fica na parede, na beirada da planta: ${peca.nome}.`,
            marks: [`peca-${i}`, `casa-${casa}`],
          }
        const de = peca.de === undefined ? undefined : v[peca.de]
        if (peca.lado && de !== undefined && aoLado(q, de, DIRECAO[peca.lado]) !== casa)
          return {
            fala: `Leia a pista de novo e confira o lugar desta peça: ${peca.nome}.`,
            marks: [`peca-${i}`, `casa-${casa}`],
          }
        // Uma entrada tapada não serve: do lado dela precisa haver uma casa livre.
        if (peca.desenho === 'porta' && vizinhas(q, casa).every((c) => v.includes(c)))
          return { fala: 'A porta ficou tapada. Deixe uma casa livre ao lado dela.', marks: [] }
      }
      return null
    }
    case 'contas': {
      const feitas: string[] = []
      for (let i = 0; i < q.quantas; i++) {
        const [a, b] = [v[2 * i] ?? 0, v[2 * i + 1] ?? 0]
        if (!a || !b)
          return {
            fala: 'Ainda há conta sem número. Use números maiores que zero.',
            marks: [`conta-${i}`],
          }
        const deu = resultadoDaConta(q.op, a, b)
        if (deu !== q.alvo)
          return {
            fala:
              deu < 0
                ? 'Na conta de menos, comece pelo número maior.'
                : `Esta conta dá ${deu}. Precisa dar ${q.alvo}.`,
            marks: [`conta-${i}`],
          }
        const chave = q.op === '-' ? `${a}-${b}` : [a, b].sort((x, y) => x - y).join()
        if (feitas.includes(chave))
          return {
            fala: 'Esta conta usa os mesmos números de outra. Pense numa diferente.',
            marks: [`conta-${i}`],
          }
        feitas.push(chave)
      }
      return null
    }
    case 'tabela':
      if ((v[0] ?? -1) < 0)
        return { fala: 'Toque num número da tabela.', marks: ['linha', 'coluna'] }
      if (v[0] !== s.certo?.[0])
        return {
          fala: 'Leia o nome no começo da linha. A pergunta fala de outra.',
          marks: ['linha'],
        }
      if (v[1] !== s.certo?.[1])
        return {
          fala: 'A linha está certa. Agora leia o nome no alto da coluna.',
          marks: ['coluna'],
        }
      return null
    case 'problema': {
      const vazia = v.indexOf(-1)
      if (vazia >= 0)
        return { fala: 'Ainda falta escolher um pedaço da história.', marks: [`lacuna-${vazia}`] }
      const erradas = (jeito: Solution['aceita']) =>
        v.flatMap((n, i) => (jeito?.[i]?.includes(n) ? [] : [i]))
      const um = erradas(s.aceita)
      const outro = s.outroJeito ? erradas(s.outroJeito) : um
      // O recado segue o jeito de que a criança está mais perto.
      const errada = (outro.length < um.length ? outro : um)[0]
      return errada === undefined
        ? null
        : {
            fala: s.porItem?.[errada] || 'Este pedaço não combina com a conta. Leia de novo.',
            marks: [`lacuna-${errada}`],
          }
    }
    case 'mostra':
      return null
  }
}

/** Uma jogada certa (as provas e o gerador usam para jogar a rodada). */
export function jogadaCertaDoAno(
  c: Config,
  s: Pick<Solution, 'certo' | 'porItem' | 'aceita' | 'outroJeito'>,
): number[] | null {
  const q = c.quadro
  switch (q.tipo) {
    case 'relogio':
    case 'reta':
      return [q.alvo]
    case 'medidas': {
      // Busca com as peças maiores primeiro; os conjuntos são pequenos.
      const achar = (i: number, resta: number, usadas: number): number[] | null => {
        if (resta === 0) return q.pecas.slice(i).map(() => 0)
        const peca = q.pecas[i]
        if (!peca) return null
        for (let n = Math.min(20, Math.floor(resta / peca.valor)); n >= 0; n--) {
          if (q.ate !== undefined && usadas + n > q.ate) continue
          const depois = achar(i + 1, resta - n * peca.valor, usadas + n)
          if (depois) return [n, ...depois]
        }
        return null
      }
      return achar(0, q.alvo, 0)
    }
    case 'blocos':
      return PESO.map((peso) => Math.floor(q.alvo / peso) % 10)
    case 'grupos':
      return [q.grupos, q.cada]
    case 'partes':
      return q.total % q.partes ? null : Array.from({ length: q.partes }, () => q.total / q.partes)
    case 'pintar':
      return q.alvo > q.partes ? null : Array.from({ length: q.alvo }, (_, i) => i)
    case 'separar':
    case 'ordenar':
    case 'tabela':
      return s.certo ? [...s.certo] : null
    case 'malha': {
      const alvo = alvoDaMalha(q)
      return alvo ? [...alvo] : null
    }
    case 'saco': {
      const n = q.cores.length
      const todas: number[][] = [[]]
      for (let i = 0; i < n; i++)
        todas.splice(
          0,
          todas.length,
          ...todas.flatMap((ja) => Array.from({ length: q.total + 1 }, (_, k) => [...ja, k])),
        )
      return todas.find((v) => falta(q, {}, v) === null) ?? null
    }
    case 'pesquisa':
      return q.categorias.map((_, i) => q.respostas.filter((r) => r === i).length)
    case 'pares':
      return [Math.floor(q.quantos / 2)]
    case 'sobrepor':
      return melhorLugar(q).slice(0, 2)
    case 'latino':
      return completos(q, 1)[0] ?? null
    case 'planta': {
      if (q.modo === 'caminho') return trajetoCerto(q)
      // Peça por peça, com volta atrás: as plantas são pequenas e as regras, poucas.
      const pecas = q.pecas ?? []
      const achar = (v: number[]): number[] | null => {
        if (v.length === pecas.length) return falta(q, s, v) ? null : v
        const peca = pecas[v.length]
        for (let casa = 0; casa < q.colunas * q.linhas; casa++) {
          if (v.includes(casa) || (peca?.na && !naParede(q, casa))) continue
          const de = peca?.de === undefined ? undefined : v[peca.de]
          if (peca?.lado && de !== undefined && aoLado(q, de, DIRECAO[peca.lado]) !== casa) continue
          const fim = achar([...v, casa])
          if (fim) return fim
        }
        return null
      }
      return achar([])
    }
    case 'contas': {
      const v: number[] = []
      for (let a = q.max - (q.max % q.passo); a > 0 && v.length < q.quantas * 2; a -= q.passo)
        for (let b = q.passo; b <= (q.op === '-' ? q.max : a); b += q.passo)
          if (resultadoDaConta(q.op, a, b) === q.alvo && v.length < q.quantas * 2) v.push(a, b)
      return v.length === q.quantas * 2 ? v : null
    }
    case 'problema':
      return s.aceita?.map((certas) => certas[0] ?? 0) ?? null
    case 'mostra':
      return []
  }
}

const mesma = (a: readonly number[], b: readonly number[]) =>
  a.length === b.length && a.every((x, i) => x === b[i])

const logica = defineExplorador(
  { config, play, solution },
  {
    label: 'Explorador · O conteúdo do ano',
    guide: {
      skill: 'Montar com o material e só depois dar o nome e o número',
      home: 'Refaçam com coisas de casa antes da conta: tampinhas em grupos iguais, copos numa jarra, caixas abertas para ver as faces. Pergunte: “Como você sabe?”.',
    },
    configIssue(c) {
      const q = c.quadro
      if (Boolean(c.depois) !== Boolean(c.cartas))
        return [['depois'], 'A pergunta e as cartas vêm juntas.']
      if (c.cena && !c.card) return [['cena'], 'A cena é a figura do cartão A–E.']
      if (c.cena && 'valores' in c.cena && impossivel(q, c.cena.valores))
        return [['cena', 'valores'], 'Esses valores não cabem no quadro.']
      if (
        c.cena &&
        'fileiras' in c.cena &&
        c.cena.fileiras.flat().some((i) => !i.texto && !i.figura)
      )
        return [['cena', 'fileiras'], 'Cada coisa da cena tem desenho ou texto.']
      if (q.tipo === 'pintar' && q.nomes && q.nomes.length !== q.partes)
        return [['quadro', 'nomes'], 'Um nome para cada parte.']
      if (c.card && c.cartas) return [['card'], 'O cartão A–E já é a pergunta da rodada.']
      if (q.tipo === 'mostra' && !c.cartas && !c.card)
        return [['quadro'], 'A figura parada precisa de uma pergunta.']
      if (q.tipo === 'malha') {
        if (q.modo === 'deslizar' ? !q.desloca : !q.eixo)
          return [['quadro'], 'Diga o eixo do espelho ou para onde a figura desliza.']
        if (q.modelo.some((casa) => casa >= q.colunas * q.linhas) || !alvoDaMalha(q))
          return [['quadro'], 'O desenho e a resposta precisam caber na malha, sem se cruzar.']
        if (q.eixo === 'vh' && q.modo !== 'dobra')
          return [['quadro', 'eixo'], 'Só o papel se dobra duas vezes.']
      }
      if (q.tipo === 'sobrepor') {
        if (
          !casasNoLugar(q, q.fixa.casas, q.fixa.lugar) ||
          !casasNoLugar(q, q.anda.casas, q.anda.lugar)
        )
          return [['quadro'], 'As duas figuras precisam caber na malha.']
        if (q.fixa.cor === q.anda.cor) return [['quadro'], 'Cada figura tem a sua cor.']
      }
      if (q.tipo === 'reta' && q.pontos?.some(({ valor }) => valor < q.min || valor > q.max))
        return [['quadro', 'pontos'], 'O lugar com nome precisa caber na reta.']
      if (
        q.tipo === 'reta' &&
        (q.min >= q.max || [q.inicio, q.alvo].some((n) => n < q.min || n > q.max))
      )
        return [['quadro'], 'O começo e o alvo precisam caber na reta.']
      if (q.tipo === 'reta' && (q.max - q.min) / q.marcas > 20)
        return [['quadro', 'marcas'], 'São marcas demais para ler.']
      if (q.tipo === 'pesquisa' && q.respostas.some((r) => r >= q.categorias.length))
        return [['quadro'], 'Uma resposta não tem coluna.']
      if (
        q.tipo === 'tabela' &&
        (q.valores.length !== q.linhas.length ||
          q.valores.some((linha) => linha.length !== q.colunas.length) ||
          q.linhas.some((linha) => !linha.texto && !linha.figura))
      )
        return [['quadro', 'valores'], 'Um número para cada linha e cada coluna, todas com nome.']
      if (
        q.tipo === 'latino' &&
        (q.dadas.some(
          ([casa, qual]) => casa >= q.figuras.length ** 2 || qual >= q.figuras.length,
        ) ||
          !xunique(q.dadas.map(([casa]) => casa)) ||
          completos(q).length !== 1)
      )
        return [['quadro', 'dadas'], 'O quadro precisa ter um só jeito de completar.']
      if (q.tipo === 'saco' && q.cor >= q.cores.length)
        return [['quadro'], 'A cor não está no saco.']
      if (q.tipo === 'ordenar' && q.folhas) {
        if (q.folhas.length !== q.itens.length || !xunique(q.folhas.map((f) => f.item)))
          return [['quadro'], 'Cada folha da pilha é um item.']
      }
      if (q.tipo === 'ordenar') {
        if ([q.folhas, q.vidro, q.roleta].filter(Boolean).length > 1)
          return [['quadro'], 'Só um desenho por vez: as folhas, o vidro ou a roleta.']
        if (
          q.roleta &&
          (q.roleta.length !== q.itens.length || q.roleta.some((n) => n > q.itens.length))
        )
          return [['quadro', 'roleta'], 'O código usa uma vez cada número da roleta.']
      }
      if (
        q.tipo === 'blocos' &&
        q.casas < 4 &&
        (q.alvo >= 10 ** q.casas || q.inicio.slice(0, 4 - q.casas).some(Boolean))
      )
        return [['quadro'], 'O número não cabe nas casas.']
      if (q.tipo === 'relogio' && (q.alvo - q.inicio) % q.passo)
        return [['quadro', 'passo'], 'Com esse passo não dá para chegar.']
      if (q.tipo === 'planta') {
        if (q.modo === 'montar') {
          if (!q.pecas || q.fixos) return [['quadro'], 'Montar a planta pede as peças.']
          if (q.pecas.some((p, i) => Boolean(p.lado) !== (p.de !== undefined) || (p.de ?? -1) >= i))
            return [['quadro', 'pecas'], 'A pista de lado fala de uma peça que veio antes.']
        } else {
          if (!q.fixos || q.pecas) return [['quadro'], 'O trajeto pede a planta pronta.']
          if (
            comPapel(q, 'entrada').length !== 1 ||
            comPapel(q, 'saida').length !== 1 ||
            !xunique(q.fixos.map((f) => f.casa)) ||
            q.fixos.some((f) => f.casa >= q.colunas * q.linhas)
          )
            return [['quadro', 'fixos'], 'Uma entrada, uma saída e cada coisa na sua casa.']
        }
      }
      if (q.tipo === 'problema' && !lacunasDoProblema(q).length)
        return [['quadro'], 'O problema precisa de um pedaço para escolher.']
      const semNada = ('itens' in q ? q.itens : []).some((i) => !i.texto && !i.figura)
      return semNada ? [['quadro'], 'Cada peça tem desenho ou texto.'] : null
    },
    solutionIssue(c, s) {
      const q = c.quadro
      if ((s.resposta === undefined) !== (c.cartas === undefined))
        return 'As cartas e a resposta vêm juntas.'
      if (c.cartas && (s.resposta ?? 9) >= c.cartas.length) return 'A resposta não está nas cartas.'
      if (c.cartas && s.porques && s.porques.length !== c.cartas.length)
        return 'Um porquê para cada carta (vazio na certa).'
      if (q.tipo === 'separar') {
        if (s.certo?.length !== q.itens.length || s.certo.some((d) => d >= q.destinos.length))
          return 'Diga o grupo certo de cada peça.'
        if (q.unico && !xunique(s.certo)) return 'Cada peça vai para um lugar diferente.'
      } else if (q.tipo === 'ordenar') {
        if (s.certo?.length !== q.itens.length || !xunique(s.certo)) return 'Diga a ordem certa.'
        const ultimo = q.itens.length - 1
        if (q.vidro && s.certo.some((qual, i) => qual !== ultimo - i))
          return 'Por trás do vidro, a ordem é ao contrário.'
        if (q.roleta && s.certo.some((qual, i) => qual !== (q.roleta?.[i] ?? 0) - 1))
          return 'A ordem certa é a do código da roleta.'
      } else if (q.tipo === 'tabela') {
        if (s.certo?.length !== 2) return 'Diga a linha e a coluna certas.'
      } else if (s.certo) return 'Este quadro calcula a própria resposta.'
      if (q.tipo === 'problema') {
        const lacunas = lacunasDoProblema(q)
        if (
          [s.aceita, s.outroJeito ?? s.aceita].some(
            (jeito) =>
              jeito?.length !== lacunas.length ||
              jeito.some((certas, i) => certas.some((n) => n >= (lacunas[i]?.length ?? 0))),
          )
        )
          return 'Diga o que serve em cada lacuna do problema.'
      } else if (s.aceita || s.outroJeito) return 'Só o problema inventado tem escolhas que servem.'
      const certa = jogadaCertaDoAno(c, s)
      if (!certa || impossivel(q, certa) || falta(q, s, certa)) return 'O quadro não tem solução.'
      if (q.tipo !== 'mostra' && !falta(q, s, inicial(q))) return 'O quadro já começa resolvido.'
      return null
    },
    initialPlay: (c) => ({ mechanic: 'aula_exp_ano', valores: inicial(c.quadro), resposta: null }),
    playIssue(c, p) {
      if (impossivel(c.quadro, p.valores)) return 'Jogada fora do quadro.'
      if (p.resposta !== null && (!c.cartas || p.resposta >= c.cartas.length))
        return 'Carta desconhecida.'
      return null
    },
    answered: (c, p) => p.resposta !== null || !mesma(p.valores, inicial(c.quadro)),
    hasCheckButton: (c) => c.quadro.tipo !== 'mostra',
    decides: (_, antes, agora) => agora.resposta !== null && agora.resposta !== antes.resposta,
    evaluate(c, s, p) {
      const resumo = `Quadro ${p.valores.join(', ') || 'parado'}.`
      const pendente = falta(c.quadro, s, p.valores)
      if (pendente) return xnotYet(pendente.fala, resumo, ['ajustar', ...(pendente.marks ?? [])])
      if (!c.cartas) return xok(s.explanation, resumo)
      if (p.resposta === null) return xnotYet(c.depois ?? '', resumo, ['etapa-2'])
      const carta = `${resumo} Carta ${c.cartas[p.resposta]}.`
      if (p.resposta === s.resposta) return xok(s.explanation, carta)
      return xnotYet(s.porques?.[p.resposta] || 'Olhe o quadro de novo, com calma.', carta, [
        'etapa-2',
        'ajustar',
        `carta-${p.resposta}`,
      ])
    },
  },
)

export {
  config as anoConfig,
  logica as anoLogica,
  play as anoPlay,
  quadro as anoQuadro,
  solution as anoSolution,
}
