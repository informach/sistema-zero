import { z } from 'zod'
import { card, cardSolution } from '../../comum'
import { contratoEstudo } from './estudos'
import { tipoOficina } from './experimentos'
import { contratoFluxo } from './fluxograma'
import { contratoLab } from './laboratorios'
import { praticaGuiada } from './oficina/cenarios'

/** O contrato do computador das atividades: o que a missão traz, o que a criança fez e a resposta. */
export const apps = [
  'Arquivos',
  'Navegador',
  'Texto',
  'Desenho',
  'Slides',
  'Planilha',
  'Calculadora',
  'Mensagens',
  'Ajustes',
  'Lixeira',
  'Laboratório',
  'Mercado',
  'Banco',
  'Jornal',
  'Investimentos',
  'Digitação',
  'Geometria',
  'Fluxograma',
  'Oficina de Ideias',
] as const
/** As cores do Desenho. O número pintado é a posição na lista da missão, a partir do 1. */
export const CORES_DO_DESENHO = [
  'amarelo',
  'vermelho',
  'verde',
  'azul',
  'escuro',
  'claro',
  'laranja',
  'roxo',
] as const
export type CorDoDesenho = (typeof CORES_DO_DESENHO)[number]
/** As cores das missões feitas antes de cada uma dizer as suas. */
export const CORES_DE_ANTES: readonly CorDoDesenho[] = ['verde', 'azul', 'amarelo']

const id = z.string().regex(/^[a-z][a-z0-9-]{0,39}$/)
const text = z.string().trim().min(1).max(220)
const curto = z.string().trim().min(1).max(60)
/** Um desenho do catálogo do computador (`simulador/desenhos.tsx`, no member-shell). */
const arte = z.string().regex(/^[a-z][a-z0-9-]{0,39}$/)
/** Reais ou graus, com até duas casas. */
const valor = z
  .number()
  .min(-1000000)
  .max(1000000)
  .refine((n) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-6, 'Use até duas casas.')
const inteiro = (de: number, ate: number) => z.number().int().min(de).max(ate)
const app = z.enum(apps)
const mechanic = z.literal('simulador')

const versao = z.strictObject({
  id,
  when: curto,
  size: curto,
  who: curto,
  body: z.string().max(600),
})
const file = z.object({
  id,
  name: text,
  folder: id,
  kind: z.enum(['pasta', 'texto', 'imagem', 'projeto', 'slides', 'tabela', 'som', 'link']),
  body: z.string().max(600),
  /** A figura de uma imagem, ou o som que toca. */
  art: arte.optional(),
  /** Embaixo do nome, em ícones: "6 fotos", "mudou dia 12". */
  note: curto.optional(),
  /** Os detalhes, do Inventor em diante. `mark` destaca um deles. */
  info: z
    .strictObject({
      size: curto.optional(),
      when: curto.optional(),
      who: curto.optional(),
      status: curto.optional(),
      mark: z.enum(['size', 'when', 'who', 'status']).optional(),
    })
    .optional(),
  /** O histórico, da mais nova (a de agora) para a mais antiga. */
  versions: z.array(versao).min(2).max(5).optional(),
  /** Já começa na Lixeira: de que lugar saiu e quando. */
  from: id.optional(),
  deleted: curto.optional(),
})
export type VirtualFile = z.infer<typeof file>

const page = z.object({
  id,
  title: text,
  author: text,
  date: text,
  body: text,
  tags: text,
  source: id,
  ad: z.boolean().optional(),
  /** Sem tipo, é notícia; com `ad`, anúncio. */
  kind: z.enum(['noticia', 'relatorio', 'opiniao', 'encaminhada', 'anuncio']).optional(),
  art: arte.optional(),
  /** Os dados lado a lado na comparação das fontes: "Quando", "Como mediu". */
  facts: z
    .array(z.strictObject({ label: curto, value: curto }))
    .max(4)
    .optional(),
})
export type VirtualPage = z.infer<typeof page>

const field = z.object({
  id,
  label: text,
  choices: z.array(text).min(2).max(12),
  /** A figura de cada resposta, na mesma ordem. */
  art: z.array(arte).optional(),
  /** Quem desenha as respostas é o programa aberto (o termômetro, a loja, as páginas), e não a faixa de baixo. */
  inside: z.boolean().optional(),
})

const passo = z.strictObject({
  /** O nome curto, na fila dos passos: "Copiar da Nuvem". */
  title: z.string().trim().min(1).max(40),
  /** O programa em que o passo acontece. */
  app: app.optional(),
  /** O que o Zappy diz no balão enquanto este é o passo de agora. */
  say: text,
  /** A Dica deste passo: aponta onde olhar, sem resolver. */
  tip: text,
  /**
   * O que mostra que o passo foi feito, pelas chaves de `fatos`. Um passo que depende da resposta
   * certa só diz que a pergunta foi respondida: a configuração é pública.
   */
  done: z
    .array(z.strictObject({ key: z.string().min(1).max(80), is: z.string().max(200).optional() }))
    .min(1)
    .max(6),
})
export type PassoDaMissao = z.infer<typeof passo>

const item = z.strictObject({ nome: curto, art: arte.optional() })
const produto = z.strictObject({ nome: curto, art: arte, preco: inteiro(1, 60) })
const linhaDoPreco = z.strictObject({
  nome: curto,
  /** Um valor em reais (negativo é desconto; zero é grátis)... */
  valor: valor.optional(),
  /** ...ou uma porcentagem da primeira linha: -15 é um cupom de 15%. */
  porcento: inteiro(-100, 100).optional(),
  /** Multiplica pela quantidade escolhida. */
  vezes: z.boolean().optional(),
  /** Só informa, sem entrar no total: o preço de cada unidade. */
  solta: z.boolean().optional(),
})
/** O laboratório da missão. Um formato por assunto; a tela muda de desenho em cada faixa. */
const painel = z.discriminatedUnion('tipo', [
  z.strictObject({
    tipo: z.literal('canteiro'),
    /** `plantar`: uma flor em cada quadrado. `medir`: largura e altura. */
    modo: z.enum(['plantar', 'medir']),
    colunas: inteiro(2, 10),
    linhas: inteiro(1, 10),
    unidade: z.enum(['m', 'cm']).optional(),
    /** A lista "Já testei", para comparar formatos. */
    testes: z.boolean().optional(),
    materiais: z
      .array(z.strictObject({ nome: curto, medida: z.enum(['volta', 'dentro']), preco: valor }))
      .max(3)
      .optional(),
  }),
  z.strictObject({
    tipo: z.literal('clima'),
    modo: z.enum(['figuras', 'semana', 'faixas']),
    dias: z
      .array(
        z.strictObject({
          nome: curto,
          tempo: z.enum(['sol', 'chuva', 'nuvem', 'vento', 'neve']).optional(),
          min: valor.optional(),
          max: valor.optional(),
        }),
      )
      .min(2)
      .max(7),
    media: z.boolean().optional(),
  }),
  z.strictObject({
    tipo: z.literal('votos'),
    modo: z.enum(['figuras', 'barras']),
    opcoes: z.array(item).min(2).max(6),
    /** Os votos que já estavam registrados, um número por opção. */
    ja: z.array(inteiro(0, 1000)).max(6),
    /** Os que faltam, na ordem em que chegam. */
    fila: z
      .array(z.strictObject({ quem: curto.optional(), opcao: inteiro(0, 5) }))
      .max(40)
      .default([]),
    porcento: z.boolean().optional(),
    linha: z.strictObject({ valor: inteiro(1, 1000), nome: curto }).optional(),
  }),
  z.strictObject({
    tipo: z.literal('compra'),
    tem: inteiro(1, 20),
    itens: z.array(produto).min(2).max(4),
  }),
  z.strictObject({
    tipo: z.literal('lojas'),
    lojas: z
      .array(z.strictObject({ nome: curto, itens: z.array(produto).min(1).max(4) }))
      .min(2)
      .max(3),
  }),
  z.strictObject({
    tipo: z.literal('carrinhos'),
    nome: z.enum(['Carrinho', 'Loja']),
    lojas: z
      .array(z.strictObject({ linhas: z.array(linhaDoPreco).min(1).max(5) }))
      .min(2)
      .max(3),
    quantidade: z.strictObject({ nome: curto, max: inteiro(2, 60) }).optional(),
  }),
  z.strictObject({ tipo: z.literal('cofre'), moedas: inteiro(2, 12) }),
  z.strictObject({
    tipo: z.literal('notas'),
    notas: z.array(inteiro(1, 200)).min(2).max(8),
    nome: curto,
    art: arte,
    preco: inteiro(1, 1000),
  }),
  z.strictObject({
    tipo: z.literal('pix'),
    saldo: valor,
    /** Com mais de um, a criança confere quem recebe antes de pagar. */
    contatos: z
      .array(z.strictObject({ nome: curto, detalhe: curto.optional() }))
      .min(1)
      .max(4),
  }),
  z.strictObject({
    tipo: z.literal('faltam'),
    nome: curto,
    art: arte,
    preco: inteiro(2, 12),
    tem: inteiro(0, 11),
  }),
  z.strictObject({
    tipo: z.literal('semanas'),
    inicio: inteiro(0, 20),
    porSemana: inteiro(1, 20),
    max: inteiro(2, 8),
  }),
  z.strictObject({
    tipo: z.literal('periodos'),
    /** No plural: Semanas, Meses, Anos, Parcelas. */
    nome: curto,
    max: inteiro(2, 24),
    inicio: valor,
    conta: z.discriminatedUnion('tipo', [
      /** A cada período entra (ou sai) o mesmo valor. As parcelas são isso, com início zero. */
      z.strictObject({ tipo: z.literal('soma'), valor }),
      z.strictObject({
        tipo: z.literal('juro'),
        porcento: valor,
        composto: z.boolean(),
        /** As duas contas lado a lado, simples e composta. */
        comparar: z.boolean().optional(),
      }),
    ]),
    /** O que o valor é: Saldo, Dívida, Total pago. */
    rotulo: curto,
    titulo: curto.optional(),
    linha: z.strictObject({ valor, nome: curto }).optional(),
  }),
  z.strictObject({
    tipo: z.literal('jornal'),
    edicoes: z
      .array(z.strictObject({ nome: curto, manchete: text, texto: text.optional() }))
      .min(2)
      .max(3),
  }),
  z.strictObject({
    tipo: z.literal('momentos'),
    itens: z
      .array(z.strictObject({ nome: curto, valor }))
      .min(2)
      .max(5),
  }),
  z.strictObject({
    tipo: z.literal('tabela'),
    titulo: curto,
    colunas: z.array(curto).min(2).max(4),
    linhas: z
      .array(
        z.strictObject({
          nome: curto,
          art: arte.optional(),
          valores: z.array(valor).min(1).max(3),
        }),
      )
      .min(2)
      .max(8),
    /** `escrever`: passar os números das fichas. `contar`: pôr um a um, com a pilha ao lado. */
    preencher: z.enum(['escrever', 'contar']).optional(),
    /** A coluna do gráfico e das contas, a partir do 1. */
    coluna: inteiro(1, 3).default(1),
    comandos: z.array(z.enum(['grafico', 'ordem', 'filtro', 'soma', 'media'])).max(5),
    filtro: z
      .strictObject({ nome: curto, linhas: z.array(inteiro(0, 7)).min(1).max(7) })
      .optional(),
  }),
  z.strictObject({
    tipo: z.literal('historia'),
    /** Fora de ordem: a ordem certa mora na resposta. */
    quadros: z
      .array(z.strictObject({ nome: curto, art: arte }))
      .min(2)
      .max(4),
  }),
])
export type PainelDaMissao = z.infer<typeof painel>
export type TipoDePainel = PainelDaMissao['tipo']
export type PainelDe<T extends TipoDePainel> = Extract<PainelDaMissao, { tipo: T }>

export const FAIXAS_DO_COMPUTADOR = [
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
] as const

const schema = z.strictObject({
  mechanic,
  version: z.literal(1),
  id,
  band: z.enum(FAIXAS_DO_COMPUTADOR),
  title: text,
  goal: text,
  help: text,
  apps: z.array(app).min(1).max(apps.length),
  files: z.array(file).max(18),
  pages: z.array(page).max(16),
  fields: z.array(field).max(8),
  model: z.enum([
    'desktop',
    'pesquisa',
    'geometria',
    'temperatura',
    'votos',
    'tabela',
    'loja',
    'orcamento',
    'juros',
    'bolsa',
    'banco',
    'jornal',
  ]),
  data: z.array(z.number().int().min(-1000000).max(1000000)).max(60),
  labels: z.array(text).max(16),
  card: card.optional(),
  /** Os passos da missão, com a fala e a dica de cada um. Sem eles, vale o pedido inteiro. */
  steps: z.array(passo).min(1).max(6).optional(),
  panel: painel.optional(),
  /** Nível e rodada da prática avaliada, ambos contados a partir de 1. */
  estudo: contratoEstudo.optional(),
  lab: contratoLab.optional(),
  comparacaoOrientada: z.literal(true).optional(),
  workshop: z
    .union([
      tipoOficina,
      z
        .strictObject({
          round: z.number().int().min(1).max(5),
          scenario: z.number().int().min(1).max(18).optional(),
          pratica: z.literal(true).optional(),
        })
        .refine((v) => (!v.scenario && !v.pratica) || v.round <= 3),
    ])
    .optional(),
  flow: contratoFluxo.optional(),
  treinoLivre: z.string().min(1).max(20).optional(),
  montagemLivre: z.literal('arquiteto-basico').optional(),
  typing: z
    .strictObject({
      level: z.number().int().min(1).max(4),
      round: z.number().int().min(1).max(3),
      /** Alvo da atividade. Sem ele, a rodada usa o treino livre da faixa. */
      phrase: z
        .string()
        .min(1)
        .max(20)
        .regex(/^(?! |.* {2}|.* $)[a-záéíóúàãõâêôç0-9 .,;:!?$%()=+*<>/"'@]+$/i)
        .optional(),
    })
    .optional(),
  /** As palavras prontas da busca. Na Faísca, com a figura no lugar da palavra. */
  words: z.array(item).max(6).optional(),
  /** Os nomes prontos para um arquivo, onde a criança ainda digita pouco. */
  names: z.array(curto).max(4).optional(),
  /** A missão começa com a internet desligada. */
  offline: z.boolean().optional(),
  draw: z
    .strictObject({
      colors: z.array(z.enum(CORES_DO_DESENHO)).min(2).max(5),
      /** 6 por 6 na Faísca; 8 por 8 nas outras. */
      size: z.union([z.literal(6), z.literal(8)]).default(8),
      /** O desenho para copiar, um número por quadradinho. */
      model: z.string().max(64).optional(),
      /** O que já vem pintado. */
      start: z.string().max(64).optional(),
    })
    .optional(),
  write: z
    .strictObject({
      title: curto.optional(),
      /** O começo de cada linha: "Vantagem:", "Cuidado:". */
      lines: z.array(curto).max(4).optional(),
      sugestoes: z.array(text).max(4).optional(),
      /** Os pedaços da frase, fora de ordem, onde a criança monta em vez de digitar. */
      blocks: z.array(curto).min(2).max(5).optional(),
      /** O nome sugerido para o arquivo. */
      name: curto.optional(),
    })
    .optional(),
  slides: z
    .strictObject({
      /** O que cada slide pede: "O assunto", "A sua ideia". */
      asks: z.array(curto).min(2).max(4),
      /** Os textos que já vêm prontos, na ordem; vazio é o que a criança faz. */
      ready: z.array(z.string().max(100)).max(4).optional(),
      /** As frases para escolher, onde a criança ainda não digita. */
      choices: z.array(curto).min(2).max(4).optional(),
      art: z.array(arte).max(4).optional(),
      name: curto.optional(),
    })
    .optional(),
  mail: z
    .strictObject({
      to: curto,
      /** Os recados prontos. Sem eles, a criança escreve. */
      notes: z.array(text).min(2).max(4).optional(),
    })
    .optional(),
})
export const simConfig = schema
  .refine(
    (c) =>
      typeof c.workshop !== 'object' ||
      !c.workshop.pratica ||
      praticaGuiada(c.band, c.workshop.scenario ?? 0, c.workshop.round),
  )
  .readonly()
export type SimConfig = z.infer<typeof simConfig>
export type AppDoComputador = (typeof apps)[number]

const command = z.tuple([z.string().min(1).max(44), z.string().max(480)])
export type Command = z.infer<typeof command>
/** O limite de uma tentativa não se aplica aos arquivos pessoais da ferramenta. */
export const acoesLivres = z.array(command)
export const simPlay = z.strictObject({ mechanic, id, steps: z.array(command).max(240) }).readonly()
export type SimPlay = z.infer<typeof simPlay>

const rule = z.strictObject({
  key: z.string().min(1).max(80),
  accept: z.array(z.string().max(200)).min(1).max(24),
  /** O que o Zappy diz quando isto ainda falta. */
  hint: text,
  /** O que ele diz para um engano em especial: "Azul diz a cor. Falta contar o que é o desenho." */
  when: z
    .array(z.strictObject({ is: z.string().max(200), say: text }))
    .max(12)
    .optional(),
})
export type RegraDaMissao = z.infer<typeof rule>
export const simSolution = z
  .strictObject({
    mechanic,
    id,
    rules: z.array(rule).min(1).max(24),
    example: z.array(command).min(1).max(180),
    explanation: text,
    card: cardSolution.optional(),
  })
  .readonly()
export type SimSolution = z.infer<typeof simSolution>

/**
 * O nome do que a tela destaca depois de Conferir. As marcas da correção só aceitam letras, números
 * e hífen, até 40: com outro sinal, o servidor recusaria a correção inteira.
 */
export const marcaDe = (tipo: 'campo' | 'arquivo', id: string) => `${tipo}-${id}`.slice(0, 40)
