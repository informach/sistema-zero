import { z } from 'zod'
import { CorrespondenciaSchema } from './correspondencia'
import {
  BIT_DA_SEGREDO_MAXIMO,
  BIT_DO_COMODO,
  COMPANHIAS,
  COMPANHIAS_ATE_V20,
  MAPAS_DAS_ILHAS,
  MapaDaIlhaSchema,
} from './exploracao'
import { ILHA_IDS } from './ilhas'
import { ehLumiDeLuz, temOLumi } from './lumis-de-luz'
import { MOVEIS_NA_CASA_MAXIMO, MovelNaObraSchema } from './moveis'
import { GELADEIRA_GUARDA, OBJETOS_DA_CASA } from './objetos'
import { RecantoSchema } from './recanto'
import { contarCartoes, LIMITES_DA_ROTINA, RotinaSchema } from './rotinas'

/**
 * O salvamento do jogo de UM perfil. Tem versão: o serviço aceita a versão atual e as
 * anteriores (migradas por `migrarSalvamento`), então um jogo novo nunca perde o progresso de
 * quem salvou antes. Mudou o formato? Crie a próxima versão, escreva a migração da anterior e
 * mantenha os testes.
 */
export const VERSAO_SALVAMENTO = 23

const iso = z.iso.datetime({ offset: true })
const nivel = z.number().min(0).max(100)

export const SEMENTES = ['alface', 'tomate', 'milho'] as const
export type Semente = (typeof SEMENTES)[number]

/**
 * As plantas do jardim do céu, nas Nuvens (V22, 31/10/2026, B6): a arte de
 * `arte/itens/plantas_do_ceu.py`. Crescem nos seis canteiros do terraço (`ceu-1` a `ceu-6`).
 */
export const SEMENTES_DO_CEU = [
  'flor-de-nuvem',
  'estrela-trepadeira',
  'arco-iris-de-petala',
] as const
export type SementeDoCeu = (typeof SEMENTES_DO_CEU)[number]

export const CanteiroSchema = z.strictObject({
  id: z.string().min(1).max(20),
  semente: z.enum(SEMENTES).nullable(),
  plantadoEm: iso.nullable(),
  regadoEm: iso.nullable(),
})
export type Canteiro = z.infer<typeof CanteiroSchema>

/** Os seis canteiros do terraço do céu (`canteiro-ceu-1` a `-6` no `nuvens.glb`). */
export const CANTEIROS_DO_CEU = 6
/** Os minutos do jardim do céu contam a partir daqui (números curtos no salvamento). */
export const MINUTO_ZERO_DO_CEU = Date.UTC(2026, 0, 1)
/**
 * Um canteiro plantado no jardim do céu, em tupla para pesar pouco: o canteiro (1 a 6), a planta
 * (o índice em `SEMENTES_DO_CEU`) e o minuto em que foi plantada, contado de `MINUTO_ZERO_DO_CEU`.
 * Lá em cima a chuva das nuvens rega: plantar já começa a crescer.
 */
export const PlantaDoCeuSchema = z.tuple([
  z.number().int().min(1).max(CANTEIROS_DO_CEU),
  z
    .number()
    .int()
    .min(0)
    .max(SEMENTES_DO_CEU.length - 1),
  // Sete dígitos dão uns 19 anos de minutos.
  z.number().int().min(0).max(9_999_999),
])
export type PlantaDoCeu = z.infer<typeof PlantaDoCeuSchema>

export const SalvamentoV1Schema = z.strictObject({
  versao: z.literal(1),
  criadoEm: iso,
  necessidades: z.strictObject({ fome: nivel, energia: nivel, diversao: nivel }),
  horta: z.array(CanteiroSchema).max(24),
  /** Item → quantidade. Itens desconhecidos de uma versão futura são ignorados pelo jogo. */
  inventario: z.record(z.string().min(1).max(40), z.number().int().min(0).max(999)),
  posicao: z.strictObject({ x: z.number(), y: z.number(), z: z.number() }).nullable(),
  /** Pontes cuja chegada (a cor varrendo a ilha) a pessoa já viu. */
  pontesVistas: z.array(z.enum(ILHA_IDS)).max(ILHA_IDS.length),
  casa: z.strictObject({ portaNova: z.boolean() }),
})
export type SalvamentoV1 = z.infer<typeof SalvamentoV1Schema>

/**
 * Os percursos com tempo e estrelas. `vila-telhados` (a entrega pelos telhados da Vila Doce,
 * fase2-05) e `pico-cume` (a subida ao cume do Pico Gelado, fase3-07) entraram em 29/10/2026 sem
 * versão nova: só alargam o que a V2 em diante aceitam.
 */
const PERCURSOS_ATE_V15 = ['bosque-copas', 'vila-telhados', 'pico-cume'] as const
const PERCURSOS_ATE_V18 = [...PERCURSOS_ATE_V15, 'nuvens-saltos', 'nuvens-balao'] as const
/** V19 (30/10/2026): os percursos da praia e das pedras, dos corais do Recife e das pegadas do Vale. */
export const PERCURSOS = [
  ...PERCURSOS_ATE_V18,
  'praia-pedras',
  'recife-corais',
  'vale-pegadas',
  // V22 (31/10/2026, E04): a subida final por fora do Farol, na Lenda.
  'farol-subida',
  // Lacunas (01/11/2026): os brinquedos de ilha viram minijogo (a descida de trenó do Pico e a
  // corrida da montaria pela praia do Vale). Sem versão nova: o registro é parcial.
  'pico-treno',
  'vale-montaria',
  'barco-regata',
] as const
export type PercursoId = (typeof PERCURSOS)[number]

/** Uma hora: o jogo desiste da corrida que passa disto (nada acima vai para o salvamento). */
export const MELHOR_TEMPO_MAXIMO_MS = 60 * 60 * 1000

/**
 * O melhor de um percurso. Cada estrela vale sozinha e fica para sempre: a de chegar, a do
 * tempo-alvo e a dos vagalumes podem vir de corridas diferentes. O melhor tempo é o menor de
 * todas as corridas que chegaram.
 */
export const ResultadoDoPercursoSchema = z.strictObject({
  estrelas: z.strictObject({ chegada: z.boolean(), tempo: z.boolean(), vagalumes: z.boolean() }),
  melhorTempoMs: z.number().int().min(0).max(MELHOR_TEMPO_MAXIMO_MS),
})
export type ResultadoDoPercurso = z.infer<typeof ResultadoDoPercursoSchema>

/**
 * O resultado guardado na V22 (31/10/2026): a mesma coisa em tupla, para pesar pouco no salvamento
 * (de uns 95 para uns 25 bytes por percurso): as estrelas em bits (1 a chegada, 2 o tempo, 4 a
 * terceira) e o melhor tempo. O jogo lê e grava pelo `resultadoDoPercurso` e o `compactarResultado`.
 */
export const ResultadoCompactoSchema = z.tuple([
  z.number().int().min(0).max(7),
  z.number().int().min(0).max(MELHOR_TEMPO_MAXIMO_MS),
])
export type ResultadoCompacto = z.infer<typeof ResultadoCompactoSchema>

export function compactarResultado(r: ResultadoDoPercurso): ResultadoCompacto {
  const { chegada, tempo, vagalumes } = r.estrelas
  return [(chegada ? 1 : 0) | (tempo ? 2 : 0) | (vagalumes ? 4 : 0), r.melhorTempoMs]
}

export function expandirResultado([bits, melhorTempoMs]: ResultadoCompacto): ResultadoDoPercurso {
  return {
    estrelas: { chegada: (bits & 1) !== 0, tempo: (bits & 2) !== 0, vagalumes: (bits & 4) !== 0 },
    melhorTempoMs,
  }
}

export type PercursosGuardados = Partial<Record<PercursoId, ResultadoCompacto>>

/** O resultado de um percurso no salvamento atual, por extenso (ou `undefined`). */
export function resultadoDoPercurso(
  p: PercursosGuardados,
  id: PercursoId,
): ResultadoDoPercurso | undefined {
  const t = p[id]
  return t ? expandirResultado(t) : undefined
}

/** O melhor tempo guardado de um percurso (ou `undefined`). */
export function melhorTempoDoPercurso(
  p: PercursosGuardados | undefined,
  id: PercursoId,
): number | undefined {
  return p?.[id]?.[1]
}

/** Todos os resultados por extenso (para quem lê o formato de antes, como as visitas). */
export function percursosPorExtenso(
  p: PercursosGuardados,
): Partial<Record<PercursoId, ResultadoDoPercurso>> {
  const fora: Partial<Record<PercursoId, ResultadoDoPercurso>> = {}
  for (const [id, t] of Object.entries(p) as [PercursoId, ResultadoCompacto][])
    fora[id] = expandirResultado(t)
  return fora
}

/** V2 (27/10/2026): a V1 mais o melhor resultado de cada percurso. */
export const SalvamentoV2Schema = SalvamentoV1Schema.extend({
  versao: z.literal(2),
  percursos: z.partialRecord(z.enum(PERCURSOS_ATE_V15), ResultadoDoPercursoSchema),
})
export type SalvamentoV2 = z.infer<typeof SalvamentoV2Schema>

/** Da V1 para a V2: tudo igual, e nenhum percurso corrido ainda. */
export function migrarDaV1(v1: SalvamentoV1): SalvamentoV2 {
  return { ...v1, versao: 2, percursos: {} }
}

/** Os bichos do Bosque que se esconderam no Cinza e que a criança pode adotar. */
export const BICHOS_DO_BOSQUE = ['cachorro', 'gato', 'coelho', 'porquinho'] as const
export type BichoDoBosque = (typeof BICHOS_DO_BOSQUE)[number]

/** Um dia do calendário no horário do aparelho (`AAAA-MM-DD`): o "hoje" da Capi e dos bichos. */
const dia = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)

/** Até onde vai a amizade com um morador (5 corações de 100). */
export const AMIZADE_MAXIMA = 500

/**
 * O que a criança construiu com um morador (`sistemas/moradores.ts` tem as regras): a Capi, no
 * Bosque, e o Bento, na Vila Doce (V7), guardam o mesmo formato.
 */
export const MoradorSchema = z.strictObject({
  amizade: z.number().int().min(0).max(AMIZADE_MAXIMA),
  /** O último dia em que conversaram (a primeira conversa do dia é a que conta). */
  conversaEm: dia.nullable(),
  /** O último dia em que ela ganhou presente (só o primeiro do dia conta). */
  presenteEm: dia.nullable(),
  /** O pedido do dia, guardado para não mudar no meio do dia. */
  pedido: z.strictObject({ dia, id: z.string().min(1).max(40), entregue: z.boolean() }).nullable(),
})
export type Morador = z.infer<typeof MoradorSchema>
/** A Capi (o nome de antes da V7; o formato é o de qualquer morador). */
export const CapiSchema = MoradorSchema
export type Capi = Morador

/** Um morador que a criança ainda não conheceu. */
export const MORADOR_NOVO: Morador = {
  amizade: 0,
  conversaEm: null,
  presenteEm: null,
  pedido: null,
}

/** O bicho adotado (`sistemas/bichos.ts` tem as regras de cuidar, ensinar e crescer). */
export const BichoAdotadoSchema = z.strictObject({
  id: z.enum(BICHOS_DO_BOSQUE),
  nome: z.string().trim().min(1).max(16),
  fase: z.enum(['filhote', 'adulto']),
  fome: nivel,
  limpeza: nivel,
  carinho: nivel,
  /** Dias em que foi bem cuidado (as três medidas passaram de 60 em algum momento). */
  diasCuidados: z.number().int().min(0).max(999),
  /** O último dia que já contou em `diasCuidados`. */
  diaCuidadoEm: dia.nullable(),
  truque: z.strictObject({
    sessoes: z.number().int().min(0).max(99),
    ultimaEm: dia.nullable(),
    aprendido: z.boolean(),
  }),
})
export type BichoAdotado = z.infer<typeof BichoAdotadoSchema>

/** V3 (28/10/2026): a V2 mais a Capi e os bichos do Bosque (achados e o adotado). */
export const SalvamentoV3Schema = SalvamentoV2Schema.extend({
  versao: z.literal(3),
  moradores: z.strictObject({ capi: CapiSchema }),
  bichos: z.strictObject({
    achados: z
      .array(z.enum(BICHOS_DO_BOSQUE))
      .max(BICHOS_DO_BOSQUE.length)
      .refine((lista) => new Set(lista).size === lista.length, 'bicho achado repetido'),
    adotado: BichoAdotadoSchema.nullable(),
  }),
})
export type SalvamentoV3 = z.infer<typeof SalvamentoV3Schema>

/** Da V2 para a V3: tudo igual, a Capi sem amizade ainda e nenhum bicho achado. */
export function migrarDaV2(v2: SalvamentoV2): SalvamentoV3 {
  return {
    ...v2,
    versao: 3,
    moradores: { capi: { amizade: 0, conversaEm: null, presenteEm: null, pedido: null } },
    bichos: { achados: [], adotado: null },
  }
}

// ------------------------------------------------------------------ V4: o modo construção

/** Um ponto ou uma célula da grade de uma obra (1 célula = 1 unidade, coordenadas inteiras). */
const coordenada = z.number().int().min(-60).max(60)

export const EIXOS_DA_OBRA = ['x', 'z'] as const
export type EixoDaObra = (typeof EIXOS_DA_OBRA)[number]

/**
 * Um trecho reto de parede (ou de cerca) na linha da grade: sai do ponto (x, z) e anda `n`
 * células no eixo (`x`: até (x + n, z); `z`: até (x, z + n)).
 */
export const TrechoSchema = z.strictObject({
  x: coordenada,
  z: coordenada,
  eixo: z.enum(EIXOS_DA_OBRA),
  n: z.number().int().min(1).max(60),
})
export type Trecho = z.infer<typeof TrechoSchema>

/** Porta e janelas do kit: a largura de cada uma, em células, mora no jogo (`aberturas.ts`). */
export const TIPOS_DE_ABERTURA = [
  'porta',
  'janela-grande',
  'janela-arco',
  'janela-redonda',
] as const
export type TipoDeAbertura = (typeof TIPOS_DE_ABERTURA)[number]

/** Uma porta ou janela numa parede: começa no ponto (x, z) e ocupa a largura dela no eixo. */
export const AberturaSchema = z.strictObject({
  tipo: z.enum(TIPOS_DE_ABERTURA),
  x: coordenada,
  z: coordenada,
  eixo: z.enum(EIXOS_DA_OBRA),
})
export type Abertura = z.infer<typeof AberturaSchema>

export const PISOS_DA_CASA = ['tabua', 'ladrilho', 'azulejo'] as const
export type PisoDaCasa = (typeof PISOS_DA_CASA)[number]
export const PISOS_DO_QUINTAL = ['pedra', 'grama'] as const
export type PisoDoQuintal = (typeof PISOS_DO_QUINTAL)[number]

const celula = { x: coordenada, z: coordenada }

/** O piso de um cômodo inteiro, guardado por uma célula de dentro dele. */
export const PisoDoComodoSchema = z.strictObject({ ...celula, tipo: z.enum(PISOS_DA_CASA) })

/** Um objeto com função posto na obra: a célula do canto e o giro (em quartos de volta). */
export const ObjetoNaObraSchema = z.strictObject({
  ...celula,
  id: z.enum(OBJETOS_DA_CASA),
  giro: z.number().int().min(0).max(3),
})

/** Nenhuma chave repetida na lista. */
function semRepetir(chaves: readonly string[]): boolean {
  return new Set(chaves).size === chaves.length
}
const naCelula = (c: { x: number; z: number }) => `${c.x},${c.z}`

/**
 * Uma obra: a casa (o lote da sua ilha) ou uma cabana. Paredes e cercas vão em trechos, o piso vai
 * por cômodo e o caminho por célula. Os tetos seguram o salvamento abaixo de 64 KB no pior caso;
 * o jogo tem tetos menores por lote.
 */
export const ObraSchema = z.strictObject({
  paredes: z.array(TrechoSchema).max(200),
  aberturas: z.array(AberturaSchema).max(60),
  pisos: z.array(PisoDoComodoSchema).max(30),
  objetos: z
    .array(ObjetoNaObraSchema)
    .max(OBJETOS_DA_CASA.length)
    .refine((lista) => semRepetir(lista.map((o) => o.id)), 'objeto repetido'),
  cercas: z.array(TrechoSchema).max(120),
  caminhos: z
    .array(z.strictObject({ ...celula, tipo: z.enum(PISOS_DO_QUINTAL) }))
    .max(240)
    .refine((lista) => semRepetir(lista.map(naCelula)), 'caminho repetido'),
  canteiros: z
    .array(z.strictObject(celula))
    .max(18)
    .refine((lista) => semRepetir(lista.map(naCelula)), 'canteiro repetido'),
})
/** A obra das versões 4 a 19 (sem os móveis). */
export type ObraAteV19 = z.infer<typeof ObraSchema>

/**
 * A obra da casa na V20 (30/10/2026): a de antes mais os móveis da cozinha, da sala e do banheiro
 * (`moveis.ts`). A cabana tem o mesmo formato, mas sem móvel: eles são da casa, como os objetos.
 */
export const ObraDaCasaSchema = ObraSchema.extend({
  moveis: z.array(MovelNaObraSchema).max(MOVEIS_NA_CASA_MAXIMO),
})
export const ObraDaCabanaSchema = ObraSchema.extend({
  moveis: z.array(MovelNaObraSchema).max(0),
})

/** A primeira aventura tem seus próprios lotes. A Morada, o quarto e o progresso anterior
 * continuam intactos. O álbum registra os animais, sem gravar imagens no JSON da conta. */
const itemDaIlha = z.enum([
  'bed',
  'desk',
  'sofa',
  'chair',
  'bear',
  'stool',
  'floorlamp',
  'pot',
  'flowers',
  'bush',
  'bench',
  'sakura',
  'orchard',
  'post',
  'parasol',
  'tent',
  'mush',
  'rodaVento',
])
const casaDaIlha = z.strictObject({
  obra: ObraDaCasaSchema,
  decor: z
    .array(
      z.tuple([
        itemDaIlha,
        z.number().min(-16).max(16),
        z.number().min(-16).max(12),
        z.number().min(0).max(3),
      ]),
    )
    .max(120),
  baseFloor: z.enum(['tabua', 'azulejo', 'ladrilho']).optional(),
  roof: z.int().min(0).max(3),
})
const marcaDaIlha = (n: number) => z.int().min(0).max(n)
const colecaoDaIlha = (n: number) =>
  z
    .array(marcaDaIlha(n - 1))
    .max(n)
    .refine((a) => new Set(a).size === a.length)
const direcaoDaTrilha = z.int().min(-1).max(1)
const faixaDaAventura = z.enum([
  'faisca',
  'explorador',
  'construtor',
  'inventor',
  'arquiteto',
  'visionario',
  'realizador',
])
const canteiro = z
  .strictObject({
    planta: z.enum(['cenoura', 'tomate', 'couve']),
    etapa: z.int().min(1).max(2),
  })
  .nullable()
const caminhoDaCapi = z.tuple([direcaoDaTrilha, direcaoDaTrilha])
const quantidadeDoSinal = z.int().min(1).max(3)
const sinalDasIlhas = z
  .strictObject({
    valores: z.tuple([quantidadeDoSinal, quantidadeDoSinal, quantidadeDoSinal]),
    variacao: marcaDaIlha(2),
    faixa: faixaDaAventura,
  })
  .nullable()
const livroDasIlhas = z.strictObject({
  sinais: z
    .strictObject({
      lugares: z.tuple([sinalDasIlhas, sinalDasIlhas, sinalDasIlhas, sinalDasIlhas]),
      acesos: colecaoDaIlha(4),
      lembrancas: colecaoDaIlha(4),
      bandeira: z.strictObject({ simbolo: marcaDaIlha(3), cor: marcaDaIlha(3) }).optional(),
    })
    .optional(),
  primeiraRota: caminhoDaCapi.optional(),
  rotaFinal: caminhoDaCapi.optional(),
  ponte: z.literal(true).optional(),
  canteiros: z.tuple([canteiro, canteiro, canteiro]),
  colheitas: z.tuple([marcaDaIlha(99), marcaDaIlha(99), marcaDaIlha(99)]),
  paginas: colecaoDaIlha(6),
  saltos: z.tuple([marcaDaIlha(6), marcaDaIlha(6)]),
  piquenique: z.boolean(),
  convidados: z.strictObject({ faixa: faixaDaAventura, ordem: colecaoDaIlha(6) }).optional(),
})
// IDs estáveis das páginas do segundo mapa. As três posições guardam alternativas
// do catálogo local. Não há URLs, fotos ou texto livre de jogadores.
const composicao = z.tuple([marcaDaIlha(2), marcaDaIlha(2), marcaDaIlha(2)])
// Projetos interativos. A assinatura curta é mantida para ler as estreias
// anteriores. Só os parâmetros locais do desenho são sincronizados.
const planoDaIlha = z
  .partialRecord(
    z.enum([
      'nivelA',
      'nivelB',
      'passoA',
      'passoB',
      'bancaA',
      'bancaB',
      'bancaC',
      'pedidos',
      'fila',
      'turno',
      'guia',
      'plateia',
      'intervalo',
      'finale',
      'achados',
      'rotina',
      'abrigo',
      'visitasCampo',
      'manejo',
      'testesCampo',
      'protecao',
      'tracoIris',
      'versoes',
      'sinal',
      'cais',
      'curva',
      'final',
      'luz',
      'ordem',
      'contraste',
      'marcas',
      'desvio',
      'ensaio',
      'folhas',
      'luas',
      'pegadas',
      'chuva',
      'baixo',
      'alto',
      'ambiente',
      'cauda',
      'vento',
      'pano',
      'linha',
      'altura',
      'p0',
      'p1',
      'p2',
      'p3',
      'p4',
      'p5',
      'p6',
      'obstaculo',
      'passarela',
      'cipo',
      'tabuas',
      'ninho',
      'semente',
      'calha',
      'fluxo',
      'agua',
      'cesta',
      'destino',
      'entrada',
      'saida',
      'festa',
      'mesa',
      'tema',
      'angulo',
      'molde',
      'torre',
      'janela',
      'etapa',
      'ceu',
      'ritmo',
      'fim',
      'dia',
      'pulso',
      'fontes',
      'efeito',
      'quadro0',
      'quadro1',
      'quadro2',
      'parede',
      'visor',
      'juncos',
      'filhotes',
      'telhado',
      'seco',
      'posto',
      'espera',
      'gesto',
      'sombra',
      'petalas',
      'tronco',
      'volta',
      'molhado',
      'rastro',
      'pegada',
      'banco',
      'lua',
    ]),
    marcaDaIlha(255),
  )
  .refine((d) => Object.keys(d).length <= 18)
const arteDaFesta = z
  .string()
  .regex(/^[a-zA-Z0-9_-]{1,80}$/)
  .optional()
const paginaDoMapa = z.strictObject({
  obras: z
    .strictObject({
      primeira: arteDaFesta,
      anterior: arteDaFesta,
      atual: arteDaFesta,
      rascunho: arteDaFesta,
    })
    .optional(),
  desenhos: z
    .strictObject({
      primeira: planoDaIlha.optional(),
      anterior: planoDaIlha.optional(),
      atual: planoDaIlha.optional(),
      rascunho: planoDaIlha.optional(),
    })
    .optional(),
  id: marcaDaIlha(22),
  primeira: composicao.optional(),
  atual: composicao.optional(),
  anterior: composicao.optional(),
  rascunho: z
    .strictObject({ pecas: composicao, faixa: faixaDaAventura, desvio: z.boolean() })
    .optional(),
  visitas: marcaDaIlha(7).optional(),
  recorde: z.int().positive().max(3600000).optional(),
})
const vasosDaCasa = z.array(marcaDaIlha(30).refine((v) => (v & 7) !== 7)).max(120)
const segundoMapa = z.strictObject({
  praca: z
    .array(
      z.strictObject({
        id: marcaDaIlha(22),
        versao: marcaDaIlha(2),
        pecas: composicao,
        plano: planoDaIlha,
      }),
    )
    .max(3)
    .optional(),
  vasos: z.tuple([vasosDaCasa, vasosDaCasa]).optional(),
  bilhetes: marcaDaIlha(63).optional(),
  paginas: z
    .array(paginaDoMapa)
    .max(23)
    .refine((p) => new Set(p.map((v) => v.id)).size === p.length),
  ultima: marcaDaIlha(22).optional(),
  primeiras: z.tuple([casaDaIlha.nullable(), casaDaIlha.nullable()]).optional(),
  anteriores: z.tuple([casaDaIlha.nullable(), casaDaIlha.nullable()]).optional(),
})
export const AventuraDasIlhasSchema = z.strictObject({
  correspondencia: CorrespondenciaSchema.optional(),
  recanto: RecantoSchema.optional(),
  phase: marcaDaIlha(6),
  houses: z.tuple([casaDaIlha, casaDaIlha]),
  mapa: segundoMapa.optional(),
  pos: z
    .tuple([z.number().min(-320).max(320), z.number().min(-1020).max(320), z.number()])
    .nullable(),
  found: colecaoDaIlha(20),
  pets: colecaoDaIlha(6),
  farm: marcaDaIlha(2),
  livro: livroDasIlhas.optional(),
  fruit: marcaDaIlha(6),
  rides: z.int().nonnegative(),
  brinquedos: colecaoDaIlha(9).optional(),
  castelo: marcaDaIlha(2).optional(),
  dirs: z.tuple([direcaoDaTrilha, direcaoDaTrilha]),
  weather: z.boolean(),
  mark: marcaDaIlha(2),
  mode: z.enum(['', 'sign', 'gray', 'mute']),
  signal: z.boolean(),
  free: z.boolean().optional(),
  reduce: z.boolean().optional(),
  fast: z.boolean().optional(),
  etapa: marcaDaIlha(2).optional(),
  faixaDaTrilha: faixaDaAventura.optional(),
  enigma: z.strictObject({ faixa: faixaDaAventura, acertos: z.int().min(1).max(6) }).optional(),
})
export type AventuraDasIlhas = z.infer<typeof AventuraDasIlhasSchema>
export type Obra = z.infer<typeof ObraDaCasaSchema>

/** Uma obra das versões até a 19 com a lista de móveis vazia. */
export function obraComMoveis(obra: ObraAteV19): Obra {
  return { ...obra, moveis: [] }
}

/**
 * As ilhas onde dá para fazer cabana (28/10/2026: só o Bosque, a primeira ilha nova). O iglu do
 * Pico (E04) espera o lote na arte e um documento próprio no serviço: o salvamento está cheio.
 */
export const ILHAS_COM_CABANA = ['bosque'] as const
export type IlhaComCabana = (typeof ILHAS_COM_CABANA)[number]

/** De onde vem a aparência de um objeto: a galeria (comprada) ou feita por ela. */
export const ORIGENS_DA_APARENCIA = ['galeria', 'pinta', 'molda', 'criacao'] as const
export type OrigemDaAparencia = (typeof ORIGENS_DA_APARENCIA)[number]

/** Uma aparência: a origem e o id (o da galeria no catálogo, ou o da criação na conta). */
export const AparenciaDoObjetoSchema = z.strictObject({
  origem: z.enum(ORIGENS_DA_APARENCIA),
  id: z.string().min(1).max(80),
})
export type AparenciaDoObjeto = z.infer<typeof AparenciaDoObjetoSchema>

export function mesmaAparencia(a: AparenciaDoObjeto, b: AparenciaDoObjeto): boolean {
  return a.origem === b.origem && a.id === b.id
}

/**
 * O projeto azul de um objeto (V4 e V5): a função já vale desde que ele foi ganho. A aparência (da
 * galeria, do Pinta, do Molda ou de uma criação guardada) chega depois; `guardado` é o que está na
 * geladeira (alimento → quantidade).
 */
export const ProjetoAzulV4Schema = z.strictObject({
  ganhoEm: iso,
  aparencia: AparenciaDoObjetoSchema.nullable(),
  guardado: z
    .record(z.string().min(1).max(40), z.number().int().min(1).max(GELADEIRA_GUARDA.completa))
    .refine(
      (g) => Object.values(g).reduce((a, b) => a + b, 0) <= GELADEIRA_GUARDA.completa,
      'mais do que cabe',
    )
    .optional(),
})
export type ProjetoAzulV4 = z.infer<typeof ProjetoAzulV4Schema>

/** Quantas aparências um objeto guarda (as da galeria e as feitas por ela). */
export const APARENCIAS_GUARDADAS_MAXIMO = 12

/**
 * O projeto azul de hoje (V6, 29/10/2026): a V4 mais `aparencias`, as que ela já tem para este
 * objeto (a da galeria só entra depois de paga; as dela, ao voltar do Pinta ou do Molda). Trocar
 * entre elas não cobra de novo, e a aparência em uso é sempre uma delas.
 */
export const ProjetoAzulSchema = ProjetoAzulV4Schema.extend({
  aparencias: z.array(AparenciaDoObjetoSchema).max(APARENCIAS_GUARDADAS_MAXIMO),
})
  .refine(
    (p) => p.aparencias.every((a, i) => p.aparencias.findIndex((b) => mesmaAparencia(a, b)) === i),
    'aparência repetida',
  )
  .refine(
    (p) => p.aparencia === null || p.aparencias.some((a) => mesmaAparencia(a, p.aparencia!)),
    'a aparência em uso fica entre as guardadas',
  )
export type ProjetoAzul = z.infer<typeof ProjetoAzulSchema>

/**
 * V4 (28/10/2026): a V3 mais a construção (`casa` é `null` até a primeira obra: até lá a casa é a
 * de antes, do `casa.glb`) e os projetos azuis ganhos.
 */
export const SalvamentoV4Schema = SalvamentoV3Schema.extend({
  versao: z.literal(4),
  construcao: z.strictObject({
    casa: ObraSchema.nullable(),
    cabanas: z.partialRecord(z.enum(ILHAS_COM_CABANA), ObraSchema),
  }),
  projetos: z.partialRecord(z.enum(OBJETOS_DA_CASA), ProjetoAzulV4Schema),
})
export type SalvamentoV4 = z.infer<typeof SalvamentoV4Schema>

/** Da V3 para a V4: tudo igual, a casa de antes, nenhuma cabana e nenhum projeto azul. */
export function migrarDaV3(v3: SalvamentoV3): SalvamentoV4 {
  return { ...v3, versao: 4, construcao: { casa: null, cabanas: {} }, projetos: {} }
}

/** V5: a entrega única da Capi por encontrar os quatro bichos do Bosque. */
export const SalvamentoV5Schema = SalvamentoV4Schema.extend({
  versao: z.literal(5),
  presenteDosBichosEntregue: z.boolean(),
})
export type SalvamentoV5 = z.infer<typeof SalvamentoV5Schema>

/** Quem já achou os bichos ainda pode receber na próxima conversa com a Capi. */
export function migrarDaV4(v4: SalvamentoV4): SalvamentoV5 {
  return { ...v4, versao: 5, presenteDosBichosEntregue: false }
}

/** V6 (29/10/2026): os projetos azuis guardam as aparências que ela já tem (`aparencias`). */
export const SalvamentoV6Schema = SalvamentoV5Schema.extend({
  versao: z.literal(6),
  projetos: z.partialRecord(z.enum(OBJETOS_DA_CASA), ProjetoAzulSchema),
})
export type SalvamentoV6 = z.infer<typeof SalvamentoV6Schema>

/** Da V5 para a V6: a aparência em uso passa a ser a única guardada. */
export function migrarDaV5(v5: SalvamentoV5): SalvamentoV6 {
  const projetos: SalvamentoV6['projetos'] = {}
  for (const [id, p] of Object.entries(v5.projetos) as [
    keyof SalvamentoV6['projetos'],
    ProjetoAzulV4,
  ][])
    projetos[id] = { ...p, aparencias: p.aparencia ? [p.aparencia] : [] }
  return { ...v5, versao: 6, projetos }
}

/** V7 (29/10/2026): os moradores ganham o Bento, da Vila Doce (fase2-02). */
export const SalvamentoV7Schema = SalvamentoV6Schema.extend({
  versao: z.literal(7),
  moradores: z.strictObject({ capi: MoradorSchema, bento: MoradorSchema }),
})
export type SalvamentoV7 = z.infer<typeof SalvamentoV7Schema>

/** Da V6 para a V7: tudo igual, e o Bento ainda sem conhecer a criança. */
export function migrarDaV6(v6: SalvamentoV6): SalvamentoV7 {
  return { ...v6, versao: 7, moradores: { ...v6.moradores, bento: { ...MORADOR_NOVO } } }
}

/** Os balcões da Vila Doce onde se faz turno (fase2-03): a padaria do Bento, a sorveteria e a barraca de sucos. */
export const POSTOS_DA_VILA = ['padaria', 'sorveteria', 'sucos'] as const
export type PostoDaVila = (typeof POSTOS_DA_VILA)[number]

/** O que ela já fez num balcão (`sistemas/turnos.ts` tem as regras). */
export const TurnoSchema = z.strictObject({
  /** O último dia em que o turno pagou (só o primeiro turno do dia em cada balcão paga). */
  pagoEm: dia.nullable(),
  /** As melhores estrelas de um turno ali (de 1 a 3). */
  melhor: z.number().int().min(1).max(3),
  /** Quantos turnos ela já terminou ali. */
  vezes: z.number().int().min(1).max(9999),
})
export type Turno = z.infer<typeof TurnoSchema>

/** V8 (29/10/2026): os turnos nos balcões da Vila Doce (fase2-03). */
export const SalvamentoV8Schema = SalvamentoV7Schema.extend({
  versao: z.literal(8),
  turnos: z.partialRecord(z.enum(POSTOS_DA_VILA), TurnoSchema),
})
export type SalvamentoV8 = z.infer<typeof SalvamentoV8Schema>

/** Da V7 para a V8: tudo igual, e nenhum turno feito. */
export function migrarDaV7(v7: SalvamentoV7): SalvamentoV8 {
  return { ...v7, versao: 8, turnos: {} }
}

/**
 * Os Lumis (fase2-06), as criaturinhas de luz que nascem do Cinza: à noite a lanterna prende um
 * borrão de névoa e ele vira um Lumi da família da ilha. Duas espécies por ilha, a comum e a rara
 * (nomes e jeito de ser no README de `arquipelago/arte/lumis`). A lista inteira entra já, para as
 * ilhas seguintes não pedirem versão nova.
 */
export const LUMIS = [
  'estrelinha',
  'buzio',
  'pitanga',
  'ipe',
  'quindim',
  'brigadeiro',
  'bolha',
  'perola',
  'gelinho',
  'cristal',
  'ovinho',
  'brotinho',
  'algodao',
  'pluma',
  // Os Lumis de luz (B12, 31/10/2026): a terceira versão de cada família, que só sai dos baús
  // dos segredos (nunca sorteada nem vendida). Entram no fim, sem versão nova: só alargam o que
  // a V9 em diante aceitam, como os percursos novos.
  'buzio-de-luz',
  'ipe-de-luz',
  'brigadeiro-de-luz',
  'perola-de-luz',
  'cristal-de-luz',
  'brotinho-de-luz',
  'pluma-de-luz',
] as const
export type LumiId = (typeof LUMIS)[number]

/** V9 (29/10/2026): quantos Lumis de cada espécie ela já prendeu com a lanterna (fase2-06). */
export const SalvamentoV9Schema = SalvamentoV8Schema.extend({
  versao: z.literal(9),
  lumis: z.partialRecord(z.enum(LUMIS), z.number().int().min(1).max(999)),
})
export type SalvamentoV9 = z.infer<typeof SalvamentoV9Schema>

/** Da V8 para a V9: tudo igual, e nenhum Lumi preso ainda. */
export function migrarDaV8(v8: SalvamentoV8): SalvamentoV9 {
  return { ...v8, versao: 9, lumis: {} }
}

/**
 * V10 (29/10/2026, fase2-07): a rotina de cada Lumi preso, montada com os cartões (`rotinas.ts`).
 * Uma por espécie, só das que ela já prendeu (`lumis`), e com teto somando todas as rotinas.
 */
export const SalvamentoV10Schema = SalvamentoV9Schema.extend({
  versao: z.literal(10),
  rotinas: z.partialRecord(z.enum(LUMIS), RotinaSchema),
}).superRefine(conferirRotinas)

function conferirRotinas(
  s: {
    lumis: Partial<Record<LumiId, number>>
    rotinas: Partial<Record<LumiId, z.infer<typeof RotinaSchema>>>
    segredos?: number
  },
  ctx: z.RefinementCtx,
) {
  // Os Lumis de luz (B12) não têm contador: vêm do baú aberto (`lumis-de-luz.ts`).
  for (const lumi of Object.keys(s.lumis) as LumiId[])
    if (ehLumiDeLuz(lumi))
      ctx.addIssue({ code: 'custom', message: `Lumi de luz não se prende: ${lumi}` })
  for (const lumi of Object.keys(s.rotinas) as LumiId[])
    if (!temOLumi(s, lumi))
      ctx.addIssue({ code: 'custom', message: `rotina de um Lumi que ela não tem: ${lumi}` })
  const total = Object.values(s.rotinas).reduce((n, r) => n + (r ? contarCartoes(r) : 0), 0)
  if (total > LIMITES_DA_ROTINA.cartoesNasRotinas)
    ctx.addIssue({ code: 'custom', message: 'cartões demais somando as rotinas' })
}
export type SalvamentoV10 = z.infer<typeof SalvamentoV10Schema>

/** Da V9 para a V10: tudo igual, e nenhuma rotina montada ainda. */
export function migrarDaV9(v9: SalvamentoV9): SalvamentoV10 {
  return { ...v9, versao: 10, rotinas: {} }
}

/** Das versões até a V7, passando pelas migrações em ordem, até a atual. */
const daV7 = (v7: SalvamentoV7) => migrarDaV9(migrarDaV8(migrarDaV7(v7)))

/**
 * O formato atual. Aceita também as versões anteriores e já devolve migradas: um salvamento
 * guardado antes continua valendo, e a gravação antiga de uma aba aberta antes da atualização é
 * guardada já migrada. Essa aba antiga, porém, não lê a resposta (V12): a primeira gravação dela
 * fica, e as seguintes falham até a página recarregar.
 */
const SalvamentoAteV10Schema = z.union([
  SalvamentoV10Schema,
  SalvamentoV9Schema.transform(migrarDaV9),
  SalvamentoV8Schema.transform((v8) => migrarDaV9(migrarDaV8(v8))),
  SalvamentoV7Schema.transform(daV7),
  SalvamentoV6Schema.transform((v6) => daV7(migrarDaV6(v6))),
  SalvamentoV5Schema.transform((v5) => daV7(migrarDaV6(migrarDaV5(v5)))),
  SalvamentoV4Schema.transform((v4) => daV7(migrarDaV6(migrarDaV5(migrarDaV4(v4))))),
  SalvamentoV3Schema.transform((v3) => daV7(migrarDaV6(migrarDaV5(migrarDaV4(migrarDaV3(v3)))))),
  SalvamentoV2Schema.transform((v2) =>
    daV7(migrarDaV6(migrarDaV5(migrarDaV4(migrarDaV3(migrarDaV2(v2)))))),
  ),
  SalvamentoV1Schema.transform((v1) =>
    daV7(migrarDaV6(migrarDaV5(migrarDaV4(migrarDaV3(migrarDaV2(migrarDaV1(v1))))))),
  ),
])
/** V11: descobertas únicas do mergulho, sem guardar posição ou fôlego temporários. */
export const SalvamentoV11Schema = z
  .strictObject({
    ...SalvamentoV10Schema.shape,
    versao: z.literal(11),
    recife: z.strictObject({ bau: z.boolean(), pagina: z.boolean(), tesouro: z.boolean() }),
  })
  .superRefine(conferirRotinas)
export type SalvamentoV11 = z.infer<typeof SalvamentoV11Schema>
export function migrarDaV10(v10: SalvamentoV10): SalvamentoV11 {
  return { ...v10, versao: 11, recife: { bau: false, pagina: false, tesouro: false } }
}
const SalvamentoAteV11Schema = z.union([
  SalvamentoV11Schema,
  SalvamentoAteV10Schema.transform(migrarDaV10),
])
export const NINHOS_DO_VALE = ['ninho-1', 'ninho-2', 'ninho-3'] as const
export type NinhoDoVale = (typeof NINHOS_DO_VALE)[number]

/** V12: descobertas do Vale, sem prazo, perdas ou posição temporária de observação. */
export const ValeSchema = z.strictObject({
  pegadas: z.boolean(),
  escavacao: z.number().int().min(0).max(3),
  ninhos: z
    .array(z.enum(NINHOS_DO_VALE))
    .max(3)
    .refine((ids) => new Set(ids).size === ids.length, 'ninhos repetidos'),
})
export const SalvamentoV12Schema = z
  .strictObject({
    ...SalvamentoV11Schema.shape,
    versao: z.literal(12),
    vale: ValeSchema,
  })
  .superRefine(conferirRotinas)
export type SalvamentoV12 = z.infer<typeof SalvamentoV12Schema>
export function migrarDaV11(v11: SalvamentoV11): SalvamentoV12 {
  return { ...v11, versao: 12, vale: { pegadas: false, escavacao: 0, ninhos: [] } }
}
const SalvamentoAteV12Schema = z.union([
  SalvamentoV12Schema,
  SalvamentoAteV11Schema.transform(migrarDaV11),
])

/**
 * Os pontos de replantio da lagoa do Recife (fase3-03), um bit por ponto: o ponto N está
 * replantado quando o bit N - 1 está ligado. Um número de 0 a 15 cabe nos 64 KB (12 bytes no pior
 * caso); uma lista de nomes não caberia.
 */
export const PONTOS_DE_CORAL = 4
export const RecifeV13Schema = z.strictObject({
  ...SalvamentoV11Schema.shape.recife.shape,
  corais: z
    .number()
    .int()
    .min(0)
    .max(2 ** PONTOS_DE_CORAL - 1),
})

/** V13: os corais replantados no Recife, junto dos achados do mergulho. */
export const SalvamentoV13Schema = z
  .strictObject({
    ...SalvamentoV12Schema.shape,
    versao: z.literal(13),
    recife: RecifeV13Schema,
  })
  .superRefine(conferirRotinas)
export type SalvamentoV13 = z.infer<typeof SalvamentoV13Schema>
export function migrarDaV12(v12: SalvamentoV12): SalvamentoV13 {
  return { ...v12, versao: 13, recife: { ...v12.recife, corais: 0 } }
}
const SalvamentoAteV13Schema = z.union([
  SalvamentoV13Schema,
  SalvamentoAteV12Schema.transform(migrarDaV12),
])

/**
 * Os instrumentos da banda do festival de inverno do Pico Gelado (fase3-08), um bit por
 * instrumento de volta ao palco, na ordem xilofone, violão e bateria: o instrumento N voltou
 * quando o bit N - 1 está ligado. Um número de 0 a 7 cabe nos 64 KB (19 bytes no pior caso).
 */
export const INSTRUMENTOS_DA_BANDA = 3
export const PicoSchema = z.strictObject({
  banda: z
    .number()
    .int()
    .min(0)
    .max(2 ** INSTRUMENTOS_DA_BANDA - 1),
})

/** V14: a banda do Pico Gelado. */
export const SalvamentoV14Schema = z
  .strictObject({
    ...SalvamentoV13Schema.shape,
    versao: z.literal(14),
    pico: PicoSchema,
  })
  .superRefine(conferirRotinas)
export type SalvamentoV14 = z.infer<typeof SalvamentoV14Schema>
export function migrarDaV13(v13: SalvamentoV13): SalvamentoV14 {
  return { ...v13, versao: 14, pico: { banda: 0 } }
}
const SalvamentoAteV14Schema = z.union([
  SalvamentoV14Schema,
  SalvamentoAteV13Schema.transform(migrarDaV13),
])

/**
 * V15 (fase4-03, 29/10/2026). O id de uma aparência guardada vai até `ID_DA_APARENCIA_MAXIMO`
 * (40; eram 80): os ids de verdade são os do catálogo da galeria e os das criações da conta
 * (uuid, 36), e os 40 que sobram por aparência, vezes 12 aparências por objeto, abrem uns 5 KB
 * no pior caso para o que vem (o filhote do Vale e as próximas ilhas).
 */
export const ID_DA_APARENCIA_MAXIMO = 40
export const AparenciaV15Schema = z.strictObject({
  origem: z.enum(ORIGENS_DA_APARENCIA),
  id: z.string().min(1).max(ID_DA_APARENCIA_MAXIMO),
})
export const ProjetoAzulV15Schema = ProjetoAzulV4Schema.extend({
  aparencia: AparenciaV15Schema.nullable(),
  aparencias: z.array(AparenciaV15Schema).max(APARENCIAS_GUARDADAS_MAXIMO),
})
  .refine(
    (p) => p.aparencias.every((a, i) => p.aparencias.findIndex((b) => mesmaAparencia(a, b)) === i),
    'aparência repetida',
  )
  .refine(
    (p) => p.aparencia === null || p.aparencias.some((a) => mesmaAparencia(a, p.aparencia!)),
    'a aparência em uso fica entre as guardadas',
  )
export type ProjetoAzulV15 = z.infer<typeof ProjetoAzulV15Schema>

/**
 * O filhote de dino do Vale (fase4-03): `ovo` conta os dias em que o ovo foi aquecido no chão
 * quente do pé do vulcão (com `DIAS_PARA_CHOCAR` ele nasce), `aquecidoEm` o último desses dias;
 * nascido, ganha um `nome` (até lá, `null`), e `dias` conta os dias em que comeu e ganhou carinho
 * (`comeuEm` e `carinhoEm`, o último dia de cada um). Sem prazo: um dia sem cuidar não tira nada.
 */
export const DIAS_PARA_CHOCAR = 3
export const DIAS_CUIDADOS_MAXIMO = 99
export const FilhoteDoValeSchema = z.strictObject({
  ovo: z.number().int().min(0).max(DIAS_PARA_CHOCAR),
  aquecidoEm: dia.nullable(),
  nome: z.string().trim().min(1).max(16).nullable(),
  comeuEm: dia.nullable(),
  carinhoEm: dia.nullable(),
  dias: z.number().int().min(0).max(DIAS_CUIDADOS_MAXIMO),
})
export type FilhoteDoVale = z.infer<typeof FilhoteDoValeSchema>
export const ValeV15Schema = ValeSchema.extend({ filhote: FilhoteDoValeSchema.nullable() })

export const SalvamentoV15Schema = z
  .strictObject({
    ...SalvamentoV14Schema.shape,
    versao: z.literal(15),
    projetos: z.partialRecord(z.enum(OBJETOS_DA_CASA), ProjetoAzulV15Schema),
    vale: ValeV15Schema,
  })
  .superRefine(conferirRotinas)
export type SalvamentoV15 = z.infer<typeof SalvamentoV15Schema>

/**
 * Da V14: o filhote ainda não existe, e uma aparência com id além de 40 sai das guardadas (e da em
 * uso). Nenhum id real passa de 40; se um passar, perde-se só aquela aparência, nunca o objeto.
 */
export function migrarDaV14(v14: SalvamentoV14): SalvamentoV15 {
  const cabe = (a: AparenciaDoObjeto) => a.id.length <= ID_DA_APARENCIA_MAXIMO
  const projetos: SalvamentoV15['projetos'] = {}
  for (const [id, p] of Object.entries(v14.projetos) as [
    keyof SalvamentoV15['projetos'],
    ProjetoAzul,
  ][])
    projetos[id] = {
      ...p,
      aparencia: p.aparencia && cabe(p.aparencia) ? p.aparencia : null,
      aparencias: p.aparencias.filter(cabe),
    }
  return { ...v14, versao: 15, projetos, vale: { ...v14.vale, filhote: null } }
}
/**
 * V16 preserva as referências de até 80 caracteres que V14 já aceitava. A migração atual não
 * passa pelo filtro histórico da V15. Produtores novos continuam usando IDs canônicos (UUID
 * ou catálogo); o limite global em bytes é conferido antes de qualquer gravação.
 */
export const ProjetoAzulAtualSchema = ProjetoAzulSchema
export const CLIMAS_DO_JOGO = ['sol', 'nublado', 'chuva'] as const
export const SalvamentoV16Schema = z
  .strictObject({
    ...SalvamentoV15Schema.shape,
    versao: z.literal(16),
    projetos: z.partialRecord(z.enum(OBJETOS_DA_CASA), ProjetoAzulAtualSchema),
    percursos: z.partialRecord(z.enum(PERCURSOS_ATE_V18), ResultadoDoPercursoSchema),
    nuvens: z.strictObject({ constelacoes: z.number().int().min(0).max(63) }),
    farol: z
      .strictObject({ pagina: z.boolean(), concluido: z.boolean() })
      .refine((f) => !f.concluido || f.pagina, 'O final concluído tem a página lida.'),
    clima: z.enum(CLIMAS_DO_JOGO),
  })
  .superRefine(conferirRotinas)
export type SalvamentoV16 = z.infer<typeof SalvamentoV16Schema>

export function migrarDaV15(v15: SalvamentoV15): SalvamentoV16 {
  return {
    ...v15,
    versao: 16,
    nuvens: { constelacoes: 0 },
    farol: { pagina: false, concluido: false },
    clima: 'sol',
  }
}

/** Mesmo destino sem descartar referências aceitas nas versões até V14. */
export function migrarDaV14ParaV16(v14: SalvamentoV14): SalvamentoV16 {
  return {
    ...v14,
    versao: 16,
    vale: { ...v14.vale, filhote: null },
    nuvens: { constelacoes: 0 },
    farol: { pagina: false, concluido: false },
    clima: 'sol',
  }
}

/** Histórico até V16, inclusive o caminho que preserva aparências antigas. */
export const SalvamentoAteV16Schema = z.union([
  SalvamentoV16Schema,
  SalvamentoV15Schema.transform(migrarDaV15),
  SalvamentoAteV14Schema.transform(migrarDaV14ParaV16),
])

/** Os moradores do salvamento atual (o Nico, carteiro da sua ilha, desde a V21). */
export const MORADORES_DO_ANEL = ['capi', 'bento', 'mare', 'floco', 'jade', 'irie', 'nico'] as const
export const SalvamentoV17Schema = z
  .strictObject({
    ...SalvamentoV16Schema.shape,
    versao: z.literal(17),
    moradores: z.strictObject({
      capi: MoradorSchema,
      bento: MoradorSchema,
      mare: MoradorSchema,
      floco: MoradorSchema,
      jade: MoradorSchema,
      irie: MoradorSchema,
    }),
  })
  .superRefine(conferirRotinas)
export type SalvamentoV17 = z.infer<typeof SalvamentoV17Schema>

export function migrarDaV16(s: SalvamentoV16): SalvamentoV17 {
  return {
    ...s,
    versao: 17,
    moradores: {
      ...s.moradores,
      mare: { ...MORADOR_NOVO },
      floco: { ...MORADOR_NOVO },
      jade: { ...MORADOR_NOVO },
      irie: { ...MORADOR_NOVO },
    },
  }
}

export const SalvamentoAteV17Schema = z.union([
  SalvamentoV17Schema,
  SalvamentoAteV16Schema.transform(migrarDaV16),
])

export const SalvamentoV18Schema = z
  .strictObject({
    ...SalvamentoV17Schema.shape,
    versao: z.literal(18),
    ilhasVisitadas: z.number().int().min(0).max(255),
  })
  .superRefine(conferirRotinas)
export type SalvamentoV18 = z.infer<typeof SalvamentoV18Schema>

/** Não inferir visita a partir de posto, posição ou ponte vista. */
export function migrarDaV17(s: SalvamentoV17): SalvamentoV18 {
  return { ...s, versao: 18, ilhasVisitadas: 0 }
}

/** Destino atual, sem atravessar o filtro de aparências da V15 histórica. */
export function migrarDaV14ParaAtual(s: SalvamentoV14): SalvamentoV23 {
  return migrarDaV22(
    migrarDaV21(
      migrarDaV20(migrarDaV19(migrarDaV18(migrarDaV17(migrarDaV16(migrarDaV14ParaV16(s)))))),
    ),
  )
}

export const SalvamentoAteV18Schema = z.union([
  SalvamentoV18Schema,
  SalvamentoAteV17Schema.transform(migrarDaV17),
])

/**
 * V19 (30/10/2026, levantamento integrado): três percursos novos, as chaves dos cômodos da casa
 * da Íris (um bit por cômodo), os segredos que o kit de movimento abre nas ilhas antigas (um bit
 * por segredo), o mapa que se revela andando (uma grade de 8 × 8 por ilha, em hexadecimal) e
 * quem acompanha a criança pela ilha. Nada disso consome itens: as conquistas se juntam.
 */
export const SalvamentoV19Schema = z
  .strictObject({
    ...SalvamentoV18Schema.shape,
    versao: z.literal(19),
    percursos: z.partialRecord(z.enum(PERCURSOS), ResultadoDoPercursoSchema),
    chaves: z.number().int().min(0).max(15),
    segredos: z
      .number()
      .int()
      .min(0)
      .max(BIT_DA_SEGREDO_MAXIMO * 2 - 1),
    mapa: z.partialRecord(z.enum(MAPAS_DAS_ILHAS), MapaDaIlhaSchema),
    companhia: z.enum(COMPANHIAS_ATE_V20),
  })
  .superRefine(conferirRotinas)
export type SalvamentoV19 = z.infer<typeof SalvamentoV19Schema>

/**
 * As chaves que uma obra já usa (N11). Antes da V19 o modo construir era todo livre; o que a
 * criança já pôs continua dela: ladrilho é da cozinha, azulejo do banheiro, as janelas grande e
 * em arco da sala, e cerca, caminho ou canteiro do quintal.
 */
export function chavesUsadasNaObra(obra: ObraAteV19 | null | undefined): number {
  if (!obra) return 0
  let chaves = 0
  if (obra.pisos.some((p) => p.tipo === 'ladrilho')) chaves |= BIT_DO_COMODO.cozinha
  if (obra.pisos.some((p) => p.tipo === 'azulejo')) chaves |= BIT_DO_COMODO.banheiro
  if (obra.aberturas.some((a) => a.tipo === 'janela-grande' || a.tipo === 'janela-arco'))
    chaves |= BIT_DO_COMODO.sala
  if (obra.cercas.length > 0 || obra.caminhos.length > 0 || obra.canteiros.length > 0)
    chaves |= BIT_DO_COMODO.quintal
  return chaves
}

/**
 * Nenhum segredo nem célula do mapa é presumido. As chaves começam com o que a obra (a casa e as
 * cabanas) já usa, para nada construído deixar de ser editável. Quem já tinha bicho adotado
 * continua com ele acompanhando; sem ele, o bichinho do quarto acompanha.
 */
export function migrarDaV18(s: SalvamentoV18): SalvamentoV19 {
  let chaves = chavesUsadasNaObra(s.construcao.casa)
  for (const cabana of Object.values(s.construcao.cabanas)) chaves |= chavesUsadasNaObra(cabana)
  const companhia = s.bichos.adotado ? 'adotado' : 'quarto'
  return { ...s, versao: 19, chaves, segredos: 0, mapa: {}, companhia }
}

export const SalvamentoAteV19Schema = z.union([
  SalvamentoV19Schema,
  SalvamentoAteV18Schema.transform(migrarDaV18),
])

/** Quantas criações o alto do Farol expõe no modo livre (fase4-12). */
export const VAGAS_DA_GALERIA_DO_FAROL = 6

/**
 * Uma criação exposta no Farol, em tupla curta: `a` é uma aparência que um objeto guarda (o id da
 * criação do Pinta, do Molda ou guardada, lida em `projetos[objeto].aparencias`), `j` um jogo
 * publicado no Mural (o `playId`) e `d` um minijogo aprovado no Desafio (o `desafioId`).
 */
export const ExposicaoDoFarolSchema = z.union([
  z.tuple([z.literal('a'), z.enum(OBJETOS_DA_CASA), z.string().min(1).max(ID_DA_APARENCIA_MAXIMO)]),
  z.tuple([z.literal('j'), z.uuid()]),
  z.tuple([z.literal('d'), z.uuid()]),
])
export type ExposicaoDoFarol = z.infer<typeof ExposicaoDoFarolSchema>

/** A mesma criação nunca fica em duas vagas. */
export function chaveDaExposicao(e: ExposicaoDoFarol): string {
  return e.join(':')
}

/**
 * V20 (30/10/2026): os móveis da casa (`construcao.casa.moveis`) e a galeria do Farol (`farol.galeria`,
 * uma vaga por posição, `null` vazia). A galeria só se enche com o final concluído: é o modo livre.
 */
export const SalvamentoV20Schema = z
  .strictObject({
    ...SalvamentoV19Schema.shape,
    versao: z.literal(20),
    construcao: z.strictObject({
      casa: ObraDaCasaSchema.nullable(),
      cabanas: z.partialRecord(z.enum(ILHAS_COM_CABANA), ObraDaCabanaSchema),
    }),
    farol: z
      .strictObject({
        pagina: z.boolean(),
        concluido: z.boolean(),
        galeria: z.array(ExposicaoDoFarolSchema.nullable()).max(VAGAS_DA_GALERIA_DO_FAROL),
      })
      .refine((f) => !f.concluido || f.pagina, 'O final concluído tem a página lida.')
      .refine(
        (f) => f.concluido || f.galeria.every((e) => e === null),
        'A galeria abre com o final concluído.',
      )
      .refine((f) => {
        const chaves = f.galeria.flatMap((e) => (e ? [chaveDaExposicao(e)] : []))
        return new Set(chaves).size === chaves.length
      }, 'A mesma criação em duas vagas.'),
  })
  .superRefine(conferirRotinas)
export type SalvamentoV20 = z.infer<typeof SalvamentoV20Schema>

/** Nenhum móvel posto e a galeria vazia: nada é presumido. */
export function migrarDaV19(s: SalvamentoV19): SalvamentoV20 {
  const { casa, cabanas } = s.construcao
  // A V19 que já circulou no staging migrou da V18 sem as chaves da obra e com o bicho do quarto
  // acompanhando (ninguém podia escolher ainda). Aqui as duas coisas se acertam: as chaves só
  // somam o que a obra já usa, e o bicho adotado volta a acompanhar.
  let chaves = s.chaves | chavesUsadasNaObra(casa)
  for (const cabana of Object.values(cabanas)) chaves |= chavesUsadasNaObra(cabana)
  return {
    ...s,
    versao: 20,
    chaves,
    companhia: s.bichos.adotado ? 'adotado' : s.companhia,
    construcao: {
      casa: casa ? obraComMoveis(casa) : null,
      cabanas: Object.fromEntries(
        Object.entries(cabanas).map(([ilha, obra]) => [ilha, obraComMoveis(obra)]),
      ),
    },
    farol: { ...s.farol, galeria: [] },
  }
}

export const SalvamentoAteV20Schema = z.union([
  SalvamentoV20Schema,
  SalvamentoAteV19Schema.transform(migrarDaV19),
])

/**
 * V21 (31/10/2026, §6.28): o Nico, carteiro da sua ilha, vira morador com amizade e pedidos (A19),
 * e o filhote do Vale pode ser a companhia (A7).
 */
export const SalvamentoV21Schema = z
  .strictObject({
    ...SalvamentoV20Schema.shape,
    versao: z.literal(21),
    moradores: z.strictObject({
      capi: MoradorSchema,
      bento: MoradorSchema,
      mare: MoradorSchema,
      floco: MoradorSchema,
      jade: MoradorSchema,
      irie: MoradorSchema,
      nico: MoradorSchema,
    }),
    companhia: z.enum(COMPANHIAS),
  })
  .superRefine(conferirRotinas)
export type SalvamentoV21 = z.infer<typeof SalvamentoV21Schema>

/** O Nico começa sem amizade, como os outros moradores chegaram; a companhia continua a mesma. */
export function migrarDaV20(s: SalvamentoV20): SalvamentoV21 {
  return { ...s, versao: 21, moradores: { ...s.moradores, nico: { ...MORADOR_NOVO } } }
}

export const SalvamentoAteV21Schema = z.union([
  SalvamentoV21Schema,
  SalvamentoAteV20Schema.transform(migrarDaV20),
])

/** Os fósseis do museu (B4): cada um é um bit de `vale.fosseis`, nesta ordem, que nunca muda. */
export const FOSSEIS_DO_VALE = [
  'fossil-dente',
  'fossil-garra',
  'fossil-vertebra',
  'fossil-ovo',
  'fossil-chifre-triceratopo',
  'fossil-cranio-rex',
] as const
export type FossilDoVale = (typeof FOSSEIS_DO_VALE)[number]
export const BIT_DO_FOSSIL: Readonly<Record<FossilDoVale, number>> = Object.fromEntries(
  FOSSEIS_DO_VALE.map((id, i) => [id, 1 << i]),
) as Record<FossilDoVale, number>

/** Quantas flores do céu a florada da sua ilha conta (B6). */
export const FLORADA_MAXIMA = 999

/**
 * V22 (31/10/2026, lista B da proposta v3): os percursos em tupla (`ResultadoCompacto`, com a subida
 * do Farol), os seis fósseis do museu achados no Vale (`vale.fosseis`,
 * um bit por fóssil, B4), as plantas do jardim do céu (`ceu`, B6) e as flores do céu que a criança
 * já mandou para a sua ilha florescer (`florada`). O jardim do céu não entra na `horta`: os 24
 * canteiros dela podem estar todos no quintal.
 */
export const SalvamentoV22Schema = z
  .strictObject({
    ...SalvamentoV21Schema.shape,
    versao: z.literal(22),
    percursos: z.partialRecord(z.enum(PERCURSOS), ResultadoCompactoSchema),
    ceu: z
      .array(PlantaDoCeuSchema)
      .max(CANTEIROS_DO_CEU)
      .refine((l) => new Set(l.map((p) => p[0])).size === l.length, 'canteiro do céu repetido'),
    vale: ValeV15Schema.extend({
      fosseis: z
        .number()
        .int()
        .min(0)
        .max(2 ** FOSSEIS_DO_VALE.length - 1),
    }),
    florada: z.number().int().min(0).max(FLORADA_MAXIMA),
  })
  .superRefine(conferirRotinas)
export type SalvamentoV22 = z.infer<typeof SalvamentoV22Schema>

/** Nenhum fóssil novo e nenhuma flor do céu ainda; o osso da escavação continua contado. */
export function migrarDaV21(s: SalvamentoV21): SalvamentoV22 {
  const percursos: PercursosGuardados = {}
  for (const [id, r] of Object.entries(s.percursos) as [PercursoId, ResultadoDoPercurso][])
    percursos[id] = compactarResultado(r)
  return { ...s, versao: 22, percursos, vale: { ...s.vale, fosseis: 0 }, florada: 0, ceu: [] }
}

export const SalvamentoAteV22Schema = z.union([
  SalvamentoV22Schema,
  SalvamentoAteV21Schema.transform(migrarDaV21),
])

/** Quantos bichos do Bosque a criança adota de uma vez (o que vai junto e os outros). */
export const BICHOS_ADOTADOS_MAXIMO = 3

/**
 * V23 (01/11/2026, lacunas; a proposta: "No Bosque dá para adotar mais"): além do bicho adotado que
 * vai junto (`adotado`), até dois outros esperam no Bosque (`outros`), sem repetir bicho.
 */
export const SalvamentoV23Schema = z
  .strictObject({
    ...SalvamentoV22Schema.shape,
    versao: z.literal(23),
    aventura: AventuraDasIlhasSchema.optional(),
    bichos: z
      .strictObject({
        achados: z
          .array(z.enum(BICHOS_DO_BOSQUE))
          .max(BICHOS_DO_BOSQUE.length)
          .refine((lista) => new Set(lista).size === lista.length, 'bicho achado repetido'),
        adotado: BichoAdotadoSchema.nullable(),
        outros: z.array(BichoAdotadoSchema).max(BICHOS_ADOTADOS_MAXIMO - 1),
      })
      .refine((b) => {
        const ids = [...(b.adotado ? [b.adotado.id] : []), ...b.outros.map((o) => o.id)]
        return new Set(ids).size === ids.length && (b.adotado !== null || b.outros.length === 0)
      }, 'bicho adotado repetido'),
  })
  .superRefine(conferirRotinas)
export type SalvamentoV23 = z.infer<typeof SalvamentoV23Schema>

/** Da V22 para a V23: o mesmo bicho adotado e nenhum outro ainda. */
export function migrarDaV22(s: SalvamentoV22): SalvamentoV23 {
  return { ...s, versao: 23, bichos: { ...s.bichos, outros: [] } }
}

export const SalvamentoSchema = z.union([
  SalvamentoV23Schema,
  SalvamentoAteV22Schema.transform(migrarDaV22),
])
export type Salvamento = SalvamentoV23

/**
 * Teto do documento serializado (o serviço recusa acima disto). 80 KB desde 01/11/2026: o pior caso
 * de verdade (horta com os 24 canteiros, bicho adotado, posição e pontes junto da obra e das
 * rotinas no teto) já passava dos 64 KB de antes. O corpo da chamada vai até 96 KB (gateway, BFF e
 * `MAX_REQUEST_BODY_BYTES` do serviço), então cabe com a revisão.
 */
export const SALVAMENTO_MAX_BYTES = 80 * 1024

export function criarSalvamentoInicial(agora: Date): Salvamento {
  return {
    versao: VERSAO_SALVAMENTO,
    ilhasVisitadas: 0,
    chaves: 0,
    segredos: 0,
    mapa: {},
    companhia: 'quarto',
    nuvens: { constelacoes: 0 },
    farol: { pagina: false, concluido: false, galeria: [] },
    clima: 'sol',
    pico: { banda: 0 },
    vale: { pegadas: false, escavacao: 0, ninhos: [], filhote: null, fosseis: 0 },
    florada: 0,
    ceu: [],
    recife: { bau: false, pagina: false, tesouro: false, corais: 0 },
    presenteDosBichosEntregue: false,
    criadoEm: agora.toISOString(),
    necessidades: { fome: 80, energia: 100, diversao: 70 },
    horta: Array.from({ length: 6 }, (_, i) => ({
      id: `c${i + 1}`,
      semente: null,
      plantadoEm: null,
      regadoEm: null,
    })),
    inventario: { 'semente-alface': 3, 'semente-tomate': 2, 'semente-milho': 1 },
    posicao: null,
    pontesVistas: [],
    casa: { portaNova: false },
    percursos: {},
    moradores: {
      capi: { ...MORADOR_NOVO },
      bento: { ...MORADOR_NOVO },
      mare: { ...MORADOR_NOVO },
      floco: { ...MORADOR_NOVO },
      jade: { ...MORADOR_NOVO },
      irie: { ...MORADOR_NOVO },
      nico: { ...MORADOR_NOVO },
    },
    bichos: { achados: [], adotado: null, outros: [] },
    construcao: { casa: null, cabanas: {} },
    projetos: {},
    turnos: {},
    lumis: {},
    rotinas: {},
  }
}

/**
 * Lê qualquer versão conhecida e devolve a atual. Entrada inválida ou de versão futura volta
 * `null`: quem chama decide (o jogo começa do zero só se não houver nada guardado).
 */
export function migrarSalvamento(entrada: unknown): Salvamento | null {
  const lido = SalvamentoSchema.safeParse(entrada)
  return lido.success ? lido.data : null
}
