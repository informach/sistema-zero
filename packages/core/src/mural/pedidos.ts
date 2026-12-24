import { z } from 'zod'
import { ageInFullYears } from '../age-bands'
import { InstantSchema } from '../contracts'
import { IdentityUuidSchema } from '../identity'
import { STUDIO_PROJECT_ID_PATTERN } from '../studio/project-format'

/**
 * Publicações pessoais no Mural dos Criadores. A faixa escolhida para estudar
 * não prova a idade. Sem data confiável, mantenha a aprovação por projeto.
 * O consentimento da família e a moderação são conferidos à parte pelo Hub.
 */
export function muralExigePedido(birthDate: string | null | undefined, hoje: string) {
  const idade = ageInFullYears(birthDate ?? '', hoje)
  return idade === null || idade < 13 || idade > 120
}

/**
 * "Mostrar uma criação" no Mural do Explorador (proposta visual de 11/12/2026, pranchas P9 e P10):
 * a criança de 7 e 8 anos escolhe um jogo do Estúdio, marca os três combinados e PEDE para um
 * adulto. O pedido não publica nada: fica guardado no Members até o responsável decidir no Família.
 * Aprovado, a publicação segue o caminho de sempre do Estúdio (`studioPublishStandalone`), que confere
 * o pedido aprovado do projeto antes de criar o post e o marca como publicado depois.
 *
 * Os estados:
 * - `pendente`: esperando um adulto;
 * - `aprovado`: o adulto liberou; falta a criança colocar no Mural pelo Estúdio;
 * - `recusado`: não foi desta vez (com um recado curto do adulto);
 * - `publicado`: a publicação aprovada entrou no Mural.
 *
 * O recado curto do adulto (opcional) vale para recusar e, desde 16/12/2026 (Mesa da família, lote
 * 3), também para aprovar: a criança lê no pedido aprovado e ele continua quando o pedido vira
 * `publicado`.
 */
export const PEDIDO_MURAL_ESTADOS = ['pendente', 'aprovado', 'recusado', 'publicado'] as const
export const PedidoMuralEstadoSchema = z.enum(PEDIDO_MURAL_ESTADOS)
export type PedidoMuralEstado = z.infer<typeof PedidoMuralEstadoSchema>

/** Os estados em que o pedido ainda está aberto (um por projeto). */
export const PEDIDO_MURAL_ABERTOS = [
  'pendente',
  'aprovado',
] as const satisfies readonly PedidoMuralEstado[]

export const PEDIDO_MURAL_TITULO_MAX = 120
export const PEDIDO_MURAL_DESCRICAO_MAX = 140
export const PEDIDO_MURAL_RECADO_MAX = 140
/** O apelido público da criança que o responsável lê no pedido (o mesmo que o Mural mostraria). */
export const PEDIDO_MURAL_APELIDO_MAX = 64
/** A miniatura guardada com a criação (data URL pequena), o mesmo teto da lista de criações. */
export const PEDIDO_MURAL_CAPA_MAX = 20_000
/** Quantos pedidos abertos a criança pode ter ao mesmo tempo. */
export const PEDIDO_MURAL_ABERTOS_MAX = 10
/** Quantos pedidos a criança vê no Mural (os mais recentes). */
export const PEDIDO_MURAL_LISTA_MAX = 20

/**
 * Os três combinados da prancha P10 ("Antes de mostrar, confira com um adulto"). A criança marca os
 * três antes de pedir; o responsável lê os mesmos três no Família.
 */
export const COMBINADOS_DO_MURAL = [
  { titulo: 'Sem o seu nome completo', texto: 'O nome do jogo não diz quem você é.' },
  { titulo: 'Sem foto de pessoas', texto: 'Só desenhos e personagens do jogo.' },
  { titulo: 'Sem escola, endereço ou telefone', texto: 'Nada que mostre onde você está.' },
] as const

/** O recado que a criança lê quando o adulto recusa sem escrever nada. */
export const RECADO_PADRAO_DA_RECUSA = 'Um adulto da sua família preferiu não mostrar desta vez.'

/** O id do projeto do Estúdio (o mesmo formato que o hub aceita como identidade do projeto). */
export const PedidoMuralProjetoIdSchema = z.string().regex(STUDIO_PROJECT_ID_PATTERN)

const titulo = z.string().trim().min(1).max(PEDIDO_MURAL_TITULO_MAX)
const descricao = z.string().trim().min(1).max(PEDIDO_MURAL_DESCRICAO_MAX)
const recado = z.string().trim().min(1).max(PEDIDO_MURAL_RECADO_MAX)

/** Só imagem em data URL, até o teto da miniatura (nunca um endereço de fora). */
export const PedidoMuralCapaSchema = z
  .string()
  .max(PEDIDO_MURAL_CAPA_MAX)
  .refine((value) => /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(value), {
    message: 'A capa precisa ser a miniatura da criação.',
  })

export function capaDoPedido(value: string | null | undefined): string | null {
  const parsed = PedidoMuralCapaSchema.safeParse(value)
  return parsed.success ? parsed.data : null
}

/** O que a tela do Kids manda: o projeto escolhido e os três combinados marcados. */
export const PedidoMuralPedirSchema = z.strictObject({
  projetoId: PedidoMuralProjetoIdSchema,
  /** Os três combinados marcados (a tela só libera o botão com os três). */
  combinados: z.literal(true),
  descricao: descricao.nullable().default(null),
})
export type PedidoMuralPedir = z.infer<typeof PedidoMuralPedirSchema>

/**
 * O que o BFF do Kids manda ao Members: o pedido da tela com o nome e a miniatura que o BFF leu da
 * conta da criança (nunca o que o navegador disse).
 */
export const RevisaoMuralSchema = z.strictObject({
  galeria: z.boolean().optional(),
  versao: z.string().regex(/^[0-9a-f]{64}$/),
  texto: z.string().min(1).max(280),
  detalhes: z.string().min(1).max(480),
})
export type RevisaoMural = z.infer<typeof RevisaoMuralSchema>

export const PedidoMuralNovoSchema = z.strictObject({
  revisao: RevisaoMuralSchema.optional(),
  aviso: IdentityUuidSchema.optional(),
  projetoId: PedidoMuralProjetoIdSchema,
  combinados: z.literal(true),
  titulo,
  descricao: descricao.nullable().default(null),
  capa: PedidoMuralCapaSchema.nullable().default(null),
})
export type PedidoMuralNovo = z.infer<typeof PedidoMuralNovoSchema>

/** Um pedido como a criança vê no Mural. */
export const PedidoMuralSchema = z.strictObject({
  galeria: z.boolean().optional(),
  id: IdentityUuidSchema,
  projetoId: PedidoMuralProjetoIdSchema,
  titulo,
  capa: PedidoMuralCapaSchema.nullable(),
  estado: PedidoMuralEstadoSchema,
  /**
   * O recado curto do adulto: na recusa e, desde 16/12/2026, também no aprovado e no publicado
   * (o recado da aprovação continua depois de publicar). Nunca no pendente.
   */
  recado: recado.nullable(),
  criadoEm: InstantSchema,
  decididoEm: InstantSchema.nullable(),
  /**
   * O jogo publicado deste pedido (só no `publicado`), para o "Ver no Mural". Opcional desde
   * 24/12/2026: o Members de antes não o manda.
   */
  playId: IdentityUuidSchema.nullable().optional(),
})
export type PedidoMural = z.infer<typeof PedidoMuralSchema>

export const PedidosMuralSchema = z.strictObject({
  pedidos: z.array(PedidoMuralSchema).max(PEDIDO_MURAL_LISTA_MAX).readonly(),
})
export type PedidosMural = z.infer<typeof PedidosMuralSchema>

/** A resposta do pedido: o pedido como ficou (o mesmo, quando já havia um aberto). */
export const PedidoMuralCriadoSchema = z.strictObject({ pedido: PedidoMuralSchema })

/** O apelido público da criança, o mesmo nome que o Mural mostraria como autor do jogo. */
export const PedidoMuralApelidoSchema = z.string().trim().min(1).max(PEDIDO_MURAL_APELIDO_MAX)

/**
 * Os pedidos que esperam o responsável, com a capa e o nome.
 *
 * Campos opcionais desde 16/12/2026 (Mesa da família, lote 3; opcionais porque o Members de antes
 * não os manda):
 * - `apelidoPublico`: o apelido público da criança, o que o Mural mostra como autor (o Hub tira do
 *   mesmo apelido do Auth). `null` quando não deu para ler agora. O nome completo nunca vem aqui.
 * - `projetoId` de cada pedido: o projeto do Estúdio da criança. Não há link para jogar: o projeto
 *   ainda não publicado fica no espaço da criança, que o adulto não abre (o `/jogar` só serve jogo
 *   visível no Mural).
 */
export const PedidosMuralDoResponsavelSchema = z.strictObject({
  avisos: z
    .array(z.strictObject({ titulo, publicadoEm: InstantSchema, playId: IdentityUuidSchema }))
    .max(5)
    .optional(),
  profileId: IdentityUuidSchema,
  apelidoPublico: PedidoMuralApelidoSchema.nullable().optional(),
  pedidos: z
    .array(
      z.strictObject({
        id: IdentityUuidSchema,
        revisao: RevisaoMuralSchema.optional(),
        projetoId: PedidoMuralProjetoIdSchema.optional(),
        titulo,
        descricao: descricao.nullable(),
        capa: PedidoMuralCapaSchema.nullable(),
        criadoEm: InstantSchema,
      }),
    )
    .max(PEDIDO_MURAL_ABERTOS_MAX)
    .readonly(),
})
export type PedidosMuralDoResponsavel = z.infer<typeof PedidosMuralDoResponsavelSchema>

/**
 * A decisão do responsável: aprovar ou recusar, as duas com um recado curto opcional. No aprovar o
 * recado é só opcional (sem `default`): a decisão sem recado segue byte a byte a de antes, e o
 * Members de antes (que recusa o campo no aprovar) continua aceitando.
 */
export const DecisaoPedidoMuralSchema = z.discriminatedUnion('decisao', [
  z.strictObject({ decisao: z.literal('aprovar'), recado: recado.nullable().optional() }),
  z.strictObject({ decisao: z.literal('recusar'), recado: recado.nullable().default(null) }),
])
export type DecisaoPedidoMural = z.infer<typeof DecisaoPedidoMuralSchema>

export const DecisaoPedidoMuralFeitaSchema = z.strictObject({
  id: IdentityUuidSchema,
  estado: z.enum(['aprovado', 'recusado']),
})

/** O que a publicação do Estúdio pergunta: há um pedido aprovado para este projeto? */
export const LiberacaoDoMuralSchema = z.strictObject({
  versao: RevisaoMuralSchema.shape.versao.optional(),
  liberado: z.boolean(),
  pedidoId: IdentityUuidSchema.nullable(),
})
export type LiberacaoDoMural = z.infer<typeof LiberacaoDoMuralSchema>

/** A publicação aprovada entrou no Mural: o post do jogo (`playId`). */
export const PedidoMuralPublicadoSchema = z.strictObject({ playId: IdentityUuidSchema })
