import { z } from 'zod'

/**
 * "De onde veio" de um post do Mural (Construtor, proposta visual de 11/12/2026, prancha P10): de
 * onde vieram os recursos do projeto publicado. Até 11/12/2026 o Estúdio colava a frase no fim da
 * descrição; agora ela é um dado do post no Hub (`threads.origem`), enviado pela publicação e
 * mostrado no detalhe do post. Posts antigos continuam com a frase dentro da descrição.
 *
 * Os tipos são os sufixos das chaves `share.origin.*` do Estúdio (`origensDoProjeto`). A lista
 * vazia quer dizer "Tudo foi feito aqui no Estúdio"; `null` (ou a coluna vazia) quer dizer que o
 * post não guarda a origem (post antigo ou de outra faixa).
 */
export const TIPOS_DE_ORIGEM = [
  'pinta',
  'molda',
  'lesson',
  'library',
  'licensed',
  'upload',
  'recorded',
  // Os blocos com a marca "veio do Zappy" que continuam no projeto (o Inventor, prancha P11).
  'zappy',
] as const
export type TipoDeOrigem = (typeof TIPOS_DE_ORIGEM)[number]

/** Teto da quantidade de um tipo (um projeto não chega perto; é só o limite do dado). */
export const ORIGEM_QUANTIDADE_MAX = 9999

export const ItemDeOrigemSchema = z.strictObject({
  tipo: z.enum(TIPOS_DE_ORIGEM),
  quantidade: z.number().int().min(1).max(ORIGEM_QUANTIDADE_MAX),
})
export type ItemDeOrigem = z.infer<typeof ItemDeOrigemSchema>

export const OrigemDoPostSchema = z.array(ItemDeOrigemSchema).max(TIPOS_DE_ORIGEM.length)
export type OrigemDoPost = ItemDeOrigem[]

/**
 * A origem na forma guardada: um item por tipo (repetidos somam, até o teto), na ordem fixa de
 * {@link TIPOS_DE_ORIGEM}. Valor que não é uma origem válida devolve `null` (o post fica sem o
 * "De onde veio", como os antigos); nunca lança.
 */
export function normalizarOrigem(valor: unknown): OrigemDoPost | null {
  if (!Array.isArray(valor) || valor.length > TIPOS_DE_ORIGEM.length * 4) return null
  const soma = new Map<TipoDeOrigem, number>()
  for (const item of valor) {
    const lido = ItemDeOrigemSchema.safeParse(item)
    if (!lido.success) return null
    soma.set(
      lido.data.tipo,
      Math.min(ORIGEM_QUANTIDADE_MAX, (soma.get(lido.data.tipo) ?? 0) + lido.data.quantidade),
    )
  }
  return TIPOS_DE_ORIGEM.flatMap((tipo) => {
    const quantidade = soma.get(tipo)
    return quantidade ? [{ tipo, quantidade }] : []
  })
}

/** As frases de cada tipo, na voz da criança (as mesmas do diálogo de publicar do Estúdio). */
export const FRASES_DA_ORIGEM: Record<TipoDeOrigem, (quantidade: number) => string> = {
  pinta: (n) => `desenhos meus do Pinta (${n})`,
  molda: (n) => `modelos meus do Molda (${n})`,
  lesson: (n) => `desenhos que fiz na aula (${n})`,
  library: (n) => `da biblioteca do Estúdio (${n})`,
  licensed: (n) => `de outra pessoa, com a licença contada (${n})`,
  upload: (n) => `arquivos que enviei (${n})`,
  recorded: (n) => `sons que gravei (${n})`,
  zappy: (n) => `blocos com apoio do Zappy (${n})`,
}

/** O começo da linha, igual ao que os posts antigos têm dentro da descrição. */
export const ORIGEM_PREFIXO = 'De onde veio:'
export const ORIGEM_NADA_DE_FORA = 'Tudo foi feito aqui no Estúdio.'

/** "desenhos meus do Pinta (2); sons que gravei (1)" ou "Tudo foi feito aqui no Estúdio.". */
export function textoDaOrigem(origem: OrigemDoPost): string {
  return origem.length
    ? origem.map((item) => FRASES_DA_ORIGEM[item.tipo](item.quantidade)).join('; ')
    : ORIGEM_NADA_DE_FORA
}
