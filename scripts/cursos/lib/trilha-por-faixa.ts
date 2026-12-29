/**
 * Trilha por faixa a partir de um arquivo do repositório (`docs/aulas-interativas/<app>/trilha.json`):
 * as marcações de cada curso (faixa, área, BNCC e competências socioemocionais, o painel "Faixa e
 * marcações" do Admin) e a trilha da área × faixa com os cursos na ordem (Admin › Faixas e trilhas).
 *
 * Só o planejamento, sem rede: o script `scripts/cursos/trilha-por-faixa.ts` lê o ambiente pelo
 * `members` (`remoto/trilha-por-faixa.mjs`), planeja aqui e manda só o que muda. Rodar de novo com
 * tudo igual não muda nada.
 *
 * Regras:
 * - As marcações do curso vêm do arquivo (o repositório manda, como o manifesto da aula). O curso de
 *   apoio é o que o curso já tem (a Faísca não tem faixa anterior: nenhum).
 * - A trilha é a única não arquivada do público, da área e da faixa (ou a escolhida pelo id). Sem
 *   nenhuma, nasce em rascunho com o nome, o objetivo e as metas do arquivo; já existindo, só os
 *   itens mudam (nome, objetivo, metas e publicar ficam com a equipe no Admin). Uma trilha já
 *   publicada não muda sem a escolha explícita (`trilhaPublicada`): as crianças veriam na hora.
 * - Os cursos do arquivo ficam juntos, na ordem, no lugar do primeiro deles que já estava na trilha
 *   (ou no fim). Os outros itens que a equipe pôs na trilha ficam onde estão.
 */
import { z } from 'zod'
import { type AgeBand, AgeBandSchema } from '../../../packages/core/src/age-bands'
import {
  CatalogBnccCodeSchema,
  COURSE_BNCC_CODES_MAX,
  type CourseBandMarkings,
  CourseBandMarkingsSchema,
  LearningAreaSlugSchema,
} from '../../../packages/core/src/band-authoring'
import {
  BAND_TRACK_AUDIENCES,
  BAND_TRACK_MAX_ITEMS,
  type BandTrackAudience,
  type BandTrackCreate,
  BandTrackCreateSchema,
  BandTrackGoalsSchema,
  type BandTrackItemInput,
  type BandTrackPatch,
  BandTrackPatchSchema,
  type BandTrackStatus,
} from '../../../packages/core/src/band-tracks'
import {
  SOCIOEMOTIONAL_SKILLS,
  SocioemotionalSkillSchema,
} from '../../../packages/core/src/socioemotional'

const SlugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)

/** O ator fictício que os scripts antigos usavam como padrão: nunca é quem roda. */
const ATOR_FICTICIO = '00000000-0000-4000-8000-00000000a007'

/**
 * `--ator <uuid>`: o id (no Auth) da pessoa da equipe que roda o script, gravado como autor das
 * marcações e da trilha. Obrigatório e sem padrão; recusa o ator fictício dos scripts antigos.
 */
export function atorDaEquipe(valor: unknown): string {
  const lido = z.uuid().safeParse(valor)
  if (!lido.success)
    throw new Error('--ator <uuid>: o id (no Auth) da pessoa da equipe que roda o script')
  const ator = lido.data.toLowerCase()
  if (ator === ATOR_FICTICIO || /^0{8}-0{4}-0{4}-0{4}-0{12}$/.test(ator))
    throw new Error('--ator: use o id da pessoa da equipe que roda, não um id fictício')
  return ator
}

/** O arquivo da trilha (gerado junto com os cursos). */
export const TrilhaArquivoSchema = z
  .strictObject({
    versao: z.literal(1),
    publico: z.enum(BAND_TRACK_AUDIENCES),
    faixa: AgeBandSchema,
    area: LearningAreaSlugSchema,
    nome: z.string(),
    objetivo: z.string(),
    metas: BandTrackGoalsSchema,
    /** Etapas de biblioteca entram depois dos cursos, na ordem dos endereços. */
    bibliotecas: z
      .array(SlugSchema)
      .max(BAND_TRACK_MAX_ITEMS)
      .refine((slugs) => new Set(slugs).size === slugs.length, 'Biblioteca repetida.')
      .optional(),
    cursos: z
      .array(
        z.strictObject({
          slug: SlugSchema,
          titulo: z.string().min(1),
          bncc: z
            .array(CatalogBnccCodeSchema)
            .min(1)
            .max(COURSE_BNCC_CODES_MAX)
            .refine((codes) => new Set(codes).size === codes.length, 'BNCC repetida.'),
          competencias: z
            .array(SocioemotionalSkillSchema)
            .min(1)
            .max(SOCIOEMOTIONAL_SKILLS.length)
            .refine((skills) => new Set(skills).size === skills.length, 'Competência repetida.'),
        }),
      )
      .min(1)
      .max(BAND_TRACK_MAX_ITEMS)
      .refine(
        (cursos) => new Set(cursos.map((c) => c.slug)).size === cursos.length,
        'Curso repetido.',
      ),
  })
  .superRefine((trilha, ctx) => {
    if (trilha.cursos.length + (trilha.bibliotecas?.length ?? 0) > BAND_TRACK_MAX_ITEMS)
      ctx.addIssue({
        code: 'custom',
        path: ['bibliotecas'],
        message: 'A trilha excede o limite de etapas.',
      })
    // O nome, o objetivo e as metas passam pelas mesmas regras da criação no Admin.
    const criacao = BandTrackCreateSchema.safeParse(corpoDaCriacao(trilha, []))
    for (const issue of criacao.success ? [] : criacao.error.issues)
      ctx.addIssue({ code: 'custom', path: issue.path, message: issue.message })
  })
export type TrilhaArquivo = z.infer<typeof TrilhaArquivoSchema>

export function lerTrilha(valor: unknown): TrilhaArquivo {
  return TrilhaArquivoSchema.parse(valor)
}

/** Um curso do ambiente com as marcações de agora (o que `remoto/trilha-por-faixa.mjs` lê). */
export interface CursoNoAmbiente {
  id: string
  slug: string
  titulo: string
  status: string
  marcacoes: {
    ageBand: AgeBand | null
    allAges: boolean
    primaryArea: string | null
    supportCourseId: string | null
    /** Só as do curso todo (as das aulas entram sozinhas na leitura e não se gravam aqui). */
    bnccCodes: string[]
    socioSkills: string[]
  }
}

/** Uma trilha do ambiente como `GET /members/admin/band-tracks/:id` devolve (só o que importa). */
export interface TrilhaNoAmbiente {
  id: string
  name: string
  audience: string
  areaSlug: string | null
  ageBand: AgeBand | null
  archived: boolean
  /** Publicada: as crianças veem cada mudança de itens na hora. */
  status: BandTrackStatus
  version: number
  items: readonly {
    kind: BandTrackItemInput['kind']
    unitId?: string | null
    id: string
    challenge: boolean
    position: number
    /** O título que o Admin mostra (só para o aviso). */
    title?: string
  }[]
}

/** Os cursos do arquivo no ambiente, na ordem do arquivo; recusa curso que falta ou repete. */
export function cursosDaTrilha(
  trilha: TrilhaArquivo,
  cursos: readonly CursoNoAmbiente[],
): CursoNoAmbiente[] {
  const faltam: string[] = []
  const repetidos: string[] = []
  const achados = trilha.cursos.flatMap(({ slug }) => {
    const iguais = cursos.filter((curso) => curso.slug === slug)
    if (iguais.length === 0) faltam.push(slug)
    if (iguais.length > 1) repetidos.push(slug)
    return iguais.length === 1 ? iguais : []
  })
  if (faltam.length)
    throw new Error(
      `Importe antes os cursos que faltam (${trilha.publico}): ${faltam.join(', ')}. Ver docs/operations/cursos-passo-a-passo.md.`,
    )
  if (repetidos.length)
    throw new Error(`Mais de um curso com o mesmo endereço: ${repetidos.join(', ')}.`)
  return achados
}

export interface MarcacaoPlanejada {
  slug: string
  courseId: string
  corpo: CourseBandMarkings
  /** O que muda (vazio = já está igual e nada é gravado). */
  muda: string[]
}

const mesmoConjunto = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && [...a].sort().join('|') === [...b].sort().join('|')

/** O corpo do `PUT /members/admin/courses/:id/band-markings` de cada curso, e o que muda. */
export function planoDasMarcacoes(
  trilha: TrilhaArquivo,
  cursos: readonly CursoNoAmbiente[],
): MarcacaoPlanejada[] {
  return cursosDaTrilha(trilha, cursos).map((curso, index) => {
    const desejado = trilha.cursos[index]
    if (!desejado) throw new Error('Curso fora do arquivo da trilha.')
    const atual = curso.marcacoes
    const corpo = CourseBandMarkingsSchema.parse({
      ageBand: trilha.faixa,
      allAges: false,
      primaryArea: trilha.area,
      supportCourseId: atual.supportCourseId,
      bnccCodes: desejado.bncc,
      socioSkills: desejado.competencias,
    })
    const muda = [
      atual.ageBand !== corpo.ageBand && 'faixa',
      atual.allAges !== corpo.allAges && 'para todas as idades',
      atual.primaryArea !== corpo.primaryArea && 'área',
      !mesmoConjunto(atual.bnccCodes, corpo.bnccCodes) && 'BNCC',
      !mesmoConjunto(atual.socioSkills, corpo.socioSkills) && 'competências',
    ].filter((item): item is string => typeof item === 'string')
    return { slug: curso.slug, courseId: curso.id, corpo, muda }
  })
}

/** A trilha do arquivo no ambiente: a escolhida pelo id, ou a única do público, área e faixa. */
export function escolherTrilha(
  trilha: TrilhaArquivo,
  trilhas: readonly TrilhaNoAmbiente[],
  idEscolhido?: string,
): TrilhaNoAmbiente | null {
  const daFaixa = trilhas.filter(
    (t) =>
      !t.archived &&
      t.audience === trilha.publico &&
      t.areaSlug === trilha.area &&
      t.ageBand === trilha.faixa,
  )
  if (idEscolhido) {
    const escolhida = daFaixa.find((t) => t.id === idEscolhido.toLowerCase())
    if (!escolhida)
      throw new Error(
        `A trilha ${idEscolhido} não é uma trilha em uso de ${trilha.area} na faixa ${trilha.faixa}.`,
      )
    return escolhida
  }
  if (daFaixa.length > 1)
    throw new Error(
      `Há ${daFaixa.length} trilhas de ${trilha.area} na faixa ${trilha.faixa}: escolha uma com --id-da-trilha (${daFaixa.map((t) => `${t.id} "${t.name}"`).join(', ')}).`,
    )
  return daFaixa[0] ?? null
}

/** O que a criação da trilha usa do arquivo (tipo próprio: o esquema do arquivo o usa por dentro). */
interface DadosDaCriacao {
  nome: string
  objetivo: string
  publico: BandTrackAudience
  area: string
  faixa: AgeBand
  metas: readonly string[]
}

function corpoDaCriacao(trilha: DadosDaCriacao, items: BandTrackItemInput[]): unknown {
  return {
    name: trilha.nome,
    objective: trilha.objetivo,
    audience: trilha.publico,
    areaSlug: trilha.area,
    ageBand: trilha.faixa,
    nextTrackId: null,
    goals: trilha.metas,
    items,
  }
}

/**
 * Os itens da trilha com os cursos do arquivo juntos e na ordem: no lugar do primeiro deles que já
 * estava na trilha, ou no fim. Os outros itens ficam onde estão, e cada item que já estava guarda
 * a marca de desafio.
 */
export function ordenarItens(
  atuais: readonly BandTrackItemInput[],
  cursos: readonly string[],
  bibliotecas: readonly string[] = [],
): BandTrackItemInput[] {
  const desejados = [
    ...cursos.map((id) => ({ kind: 'course' as const, id, challenge: false })),
    ...bibliotecas.map((id) => ({ kind: 'library' as const, id, challenge: false })),
  ]
  const mesmo = (a: BandTrackItemInput, b: BandTrackItemInput) => a.kind === b.kind && a.id === b.id
  const nosso = (item: BandTrackItemInput) => desejados.some((outro) => mesmo(item, outro))
  const bloco = desejados.map((item) => atuais.find((outro) => mesmo(item, outro)) ?? item)
  const primeiro = atuais.findIndex(nosso)
  const outros = atuais.filter((item) => !nosso(item))
  if (primeiro < 0) return [...outros, ...bloco]
  // Antes do primeiro curso do arquivo só há itens de fora dele.
  return [...outros.slice(0, primeiro), ...bloco, ...outros.slice(primeiro)]
}

export type PlanoDaTrilha =
  | { acao: 'criar'; corpo: BandTrackCreate }
  | {
      acao: 'mudar'
      id: string
      corpo: BandTrackPatch
      /** A trilha está no ar: a mudança aparece para as crianças na hora (só com a escolha). */
      publicada: boolean
    }
  | { acao: 'nada'; id: string }

export interface OpcoesDoPlanoDaTrilha {
  /**
   * Aceitar mudar os itens de uma trilha já publicada (`--trilha-publicada`). Sem isto, o plano
   * recusa: o PATCH só de itens mantém a trilha no ar, e as crianças veriam a mudança na hora.
   */
  trilhaPublicada?: boolean
  bibliotecas?: readonly { slug: string; id: string; state: string }[]
}

/** Os itens de antes e de depois, para o aviso de quem muda uma trilha no ar. */
export function avisoDaTrilhaPublicada(
  atual: TrilhaNoAmbiente,
  depois: readonly BandTrackItemInput[],
): string {
  const nome = (id: string) => atual.items.find((item) => item.id.toLowerCase() === id)?.title ?? id
  const antes = [...atual.items]
    .sort((a, b) => a.position - b.position)
    .map((item) => nome(item.id.toLowerCase()))
  return `A trilha "${atual.name}" está publicada: as crianças veem a mudança na hora. Antes: ${antes.join(' → ') || '(vazia)'}. Depois: ${depois.map((item) => nome(item.id)).join(' → ')}.`
}

/**
 * Criar a trilha, mudar os itens ou nada. Recusa enquanto algum curso não tiver a faixa da trilha
 * (o Admin recusaria o curso de outra faixa): rode o passo `marcar` antes. Recusa também mudar uma
 * trilha publicada, a não ser com `trilhaPublicada` (a mudança vai ao ar na hora).
 */
export function planoDaTrilha(
  trilha: TrilhaArquivo,
  cursos: readonly CursoNoAmbiente[],
  atual: TrilhaNoAmbiente | null,
  opcoes: OpcoesDoPlanoDaTrilha = {},
): PlanoDaTrilha {
  const daTrilha = cursosDaTrilha(trilha, cursos)
  const semFaixa = daTrilha.filter(
    (curso) => curso.marcacoes.ageBand !== trilha.faixa && !curso.marcacoes.allAges,
  )
  if (semFaixa.length)
    throw new Error(
      `Marque a faixa ${trilha.faixa} antes (passo marcar): ${semFaixa.map((c) => c.slug).join(', ')}.`,
    )
  const ids = daTrilha.map((curso) => curso.id.toLowerCase())
  const bibliotecas = (trilha.bibliotecas ?? []).map((slug) => {
    const candidatas = opcoes.bibliotecas?.filter((b) => b.slug === slug)
    const biblioteca = candidatas?.[0]
    if (!biblioteca || candidatas?.length !== 1 || biblioteca.state !== 'published')
      throw new Error(`É necessária uma única biblioteca publicada com o endereço ${slug}.`)
    return biblioteca.id.toLowerCase()
  })
  if (!atual) {
    const items = ordenarItens([], ids, bibliotecas)
    return { acao: 'criar', corpo: BandTrackCreateSchema.parse(corpoDaCriacao(trilha, items)) }
  }
  const atuais = [...atual.items]
    .sort((a, b) => a.position - b.position)
    .map(({ kind, id, challenge, unitId }) => ({
      kind,
      id: id.toLowerCase(),
      challenge,
      ...(unitId ? { unit: unitId } : {}),
    }))
  const items = ordenarItens(atuais, ids, bibliotecas)
  if (JSON.stringify(items) === JSON.stringify(atuais)) return { acao: 'nada', id: atual.id }
  const publicada = atual.status === 'published'
  if (publicada && !opcoes.trilhaPublicada)
    throw new Error(
      `${avisoDaTrilhaPublicada(atual, items)} Para mudar mesmo assim, passe --trilha-publicada; ou volte a trilha para rascunho no Admin.`,
    )
  return {
    acao: 'mudar',
    id: atual.id,
    corpo: BandTrackPatchSchema.parse({ version: atual.version, items }),
    publicada,
  }
}
