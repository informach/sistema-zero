import type { AgeBand } from '@sistemazero/core/age-bands'
import type { LearnerTrackItemView, LearnerTrackView } from '@sistemazero/core/band-tracks'
import { textoFalado } from '@sistemazero/core/learning/voice'
import type { CourseNextStepEntry } from '@sistemazero/core/learning-identity'
import type { PartTone } from '@/components/community/page'
import { isCourseDone } from '@/lib/course-levels'
import { entradaCurso } from '@/lib/entrada-curso'
import type { Read } from '@/lib/home-data'
import { diaDaAnotacao } from '@/lib/inicio'
import type { BandTrackCard, LearnCourse, SavedCourseRef } from '@/lib/learn-shelves'
import type { LessonDetailView, LessonOutlineView, StudyCourseDetailView } from '@/lib/types'

/**
 * As telas de cursos de Aprender (Mesa da família, lote 4, pranchas Aprender, Trilha, Curso e
 * Aula): os tipos do que `server/aprender.ts` lê e as regras puras de cada bloco. Só tipos e
 * funções puras: o Client Component importa daqui sem levar `server/*`, e a prova de navegador
 * monta as mesmas telas com dados de exemplo.
 */

// ── As cores ────────────────────────────────────────────────────────────────────────────────────

/** A cor de cada capa, pela posição do curso no catálogo (o mesmo curso, a mesma cor em toda tela). */
const TONS_DE_CURSO: readonly PartTone[] = ['conta', 'comunidade', 'criar', 'aprender', 'familia']

export function tomDoCurso(index: number): PartTone {
  return TONS_DE_CURSO[Math.abs(index) % TONS_DE_CURSO.length] ?? 'conta'
}

/** A cor de cada curso pelo id, na ordem do catálogo inteiro. */
export function tonsDosCursos(courses: readonly { courseId: string }[]): Map<string, PartTone> {
  return new Map(courses.map((course, index) => [course.courseId, tomDoCurso(index)]))
}

/**
 * A cor da trilha vem da área dela (prancha Aprender: "A cor vem da área da trilha"). A área de
 * criação de jogos é a de Criar; as outras áreas não têm cor própria na mesa e seguem a vez delas.
 */
const TONS_DE_TRILHA: readonly PartTone[] = ['familia', 'comunidade', 'aprender', 'conta']

export function tomDaTrilha(areaSlug: string | null, index: number): PartTone {
  if (areaSlug === 'criacao-de-jogos') return 'criar'
  return TONS_DE_TRILHA[Math.abs(index) % TONS_DE_TRILHA.length] ?? 'aprender'
}

// ── Aprender ────────────────────────────────────────────────────────────────────────────────────

/** A anotação "Onde você parou" de um curso. */
export interface NotaDoCurso {
  text: string
  /** A aula em que foi anotada (o número contado no curso); `null` sem aula. */
  lessonNumber: number | null
  updatedAt: string
}

/** Um curso em "Continue assistindo", com a próxima aula lida do detalhe do curso. */
export interface CursoEmAndamento {
  course: LearnCourse
  /** A próxima aula (número e id), do detalhe; `null` quando o detalhe não veio. */
  proxima: { number: number; lessonId: string; title?: string } | null
  /** A anotação do curso; `null` (lida) = sem anotação. */
  nota: Read<NotaDoCurso | null>
}

/** Uma criança em "A trilha das crianças": a faixa e o guia da faixa (um curso para responsáveis). */
export interface CriancaDaTrilha {
  id: string
  name: string
  /** `null`: a faixa não é conhecida. */
  band: AgeBand | null
  /** O guia da faixa no catálogo dos cursos para responsáveis; `null` sem guia publicado. */
  guia: { slug: string; title: string } | null
}

export interface AprenderData {
  /** Os cursos do adulto e os cursos para responsáveis, com o progresso de Meus cursos. */
  courses: LearnCourse[]
  /** O catálogo do adulto foi lido. */
  catalogo: 'ok' | 'falhou'
  /** Os cursos para responsáveis foram lidos (catálogo e Meus cursos). */
  paraResponsaveis: 'ok' | 'falhou'
  /** Os salvos, do mais novo ao mais antigo; `null` quando a lista não pôde ser lida. */
  saved: readonly SavedCourseRef[] | null
  /** "Trilhas para você": a faixa Realizador e as livres. */
  trilhas: Read<BandTrackCard[]>
  /** "Continue assistindo": até dois cursos começados (o largo e o da coluna). */
  emAndamento: CursoEmAndamento[]
  /** "A trilha das crianças"; `null` sem criança na família. */
  criancas: Read<CriancaDaTrilha[]> | null
  /** A família tem criança (as abas mostram Bibliotecas). */
  temCrianca: boolean
  /** O relógio da leitura (ISO): "sexta-feira" no dia da anotação, igual no servidor e no navegador. */
  convite?: boolean
  agora: string
}

/** A anotação de um tipo para um curso, pelo id (o slug como reserva, para o members antigo). */
export function notaDoCurso(
  entries: readonly CourseNextStepEntry[],
  course: { courseId?: string | null; courseSlug: string },
  kind: CourseNextStepEntry['kind'] = 'onde_parei',
): CourseNextStepEntry | null {
  return (
    entries.find(
      (entry) =>
        entry.kind === kind &&
        (course.courseId
          ? entry.courseId === course.courseId
          : entry.courseSlug === course.courseSlug),
    ) ?? null
  )
}

/**
 * "Continue assistindo": os começados e não concluídos, com acesso (`continueWatching`), na ordem
 * da anotação mais recente; os sem anotação vêm depois, na ordem do catálogo.
 */
export function ordemDeContinuar(
  watching: readonly LearnCourse[],
  entries: readonly CourseNextStepEntry[] | null,
): LearnCourse[] {
  const quando = (course: LearnCourse) =>
    (entries ? notaDoCurso(entries, course)?.updatedAt : null) ?? ''
  return watching
    .map((course, index) => ({ course, index, at: quando(course) }))
    .sort((a, b) => (a.at === b.at ? a.index - b.index : b.at.localeCompare(a.at)))
    .map((item) => item.course)
}

/** "Sua anotação na aula 4, sexta-feira" (sem aula: "Sua anotação, sexta-feira"). */
export function linhaDaNota(nota: NotaDoCurso, agora: Date): string {
  const dia = diaDaAnotacao(nota.updatedAt, agora)
  return [nota.lessonNumber ? `Sua anotação na aula ${nota.lessonNumber}` : 'Sua anotação', dia]
    .filter(Boolean)
    .join(', ')
}

/** O total de aulas que se sabe: Meus cursos ou, nos cursos para responsáveis, o catálogo. */
export function aulasDoCurso(course: LearnCourse): number | null {
  return course.progress?.totalLessons || course.lessonsCount || null
}

/** "1 aula", "7 aulas". */
export function aulasRotulo(total: number): string {
  return `${total} ${total === 1 ? 'aula' : 'aulas'}`
}

/**
 * "Meus cursos" (capas): só os que a conta tem, até `limite`, alternando um curso para
 * responsáveis e um do adulto (cada lado na ordem do catálogo), como na prancha. O catálogo põe os
 * cursos para responsáveis no fim: sem a alternância, eles nunca chegariam às capas.
 */
export function cursosParaVoce(courses: readonly LearnCourse[], limite = 4): LearnCourse[] {
  const abertos = courses.filter((course) => course.hasAccess)
  const pais = abertos.filter((course) => course.forParents)
  const adulto = abertos.filter((course) => !course.forParents)
  const capas: LearnCourse[] = []
  for (let i = 0; capas.length < limite && (i < pais.length || i < adulto.length); i++) {
    const deResponsavel = pais[i]
    const doAdulto = adulto[i]
    if (deResponsavel) capas.push(deResponsavel)
    if (doAdulto && capas.length < limite) capas.push(doAdulto)
  }
  return capas
}

/** O filtro de acesso de "Todos os cursos": Todos, Meus cursos e Na minha lista. */
export type FiltroDeAcesso = 'todos' | 'liberados' | 'lista'

/** O valor de `?acesso=` (o `?aba=minha-lista` de antes também abre a lista). */
export function filtroDeAcesso(acesso: string | null, aba: string | null): FiltroDeAcesso {
  if (acesso === 'liberados' || acesso === 'lista') return acesso
  return aba === 'minha-lista' ? 'lista' : 'todos'
}

export function filtrarPorAcesso<T extends { courseId: string; hasAccess: boolean }>(
  courses: readonly T[],
  filtro: FiltroDeAcesso,
  salvos: ReadonlySet<string>,
): T[] {
  if (filtro === 'liberados') return courses.filter((course) => course.hasAccess)
  if (filtro === 'lista') return courses.filter((course) => salvos.has(course.courseId))
  return [...courses]
}

function paraBusca(texto: string) {
  return texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

export function filtrarPorBusca(cursos: LearnCourse[], busca: string): LearnCourse[] {
  const termo = paraBusca(busca.trim())
  if (!termo) return cursos
  return cursos.filter((curso) => {
    const entrada = entradaCurso(curso.courseSlug)
    const texto = paraBusca(
      [
        curso.title,
        curso.subtitle,
        curso.presenterName,
        entrada?.name,
        entrada?.intro,
        entrada?.question,
        entrada?.temas,
      ]
        .filter(Boolean)
        .join(' '),
    )
    return termo.split(/\s+/).every((palavra) => texto.includes(palavra))
  })
}

/** A ordem de "Todos os cursos": Mais recentes (o padrão da prancha) ou A a Z. */
export type OrdemDosCursos = 'recentes' | 'az'

export function ordemDosCursos(ordem: string | null): OrdemDosCursos {
  return ordem === 'az' ? 'az' : 'recentes'
}

/** A linha "Seu andamento" de "Todos os cursos". */
export type AndamentoDoCurso =
  | { kind: 'travado' }
  | { kind: 'concluido' }
  | { kind: 'andamento'; feitas: number; total: number; percent: number }
  | { kind: 'comecar' }

export function andamentoDoCurso(course: LearnCourse): AndamentoDoCurso {
  if (!course.hasAccess) return { kind: 'travado' }
  if (isCourseDone(course)) return { kind: 'concluido' }
  const feitas = course.progress?.completedLessons ?? 0
  const total = course.progress?.totalLessons ?? 0
  if (feitas > 0 || course.continueLessonId)
    return {
      kind: 'andamento',
      feitas,
      total,
      percent: total > 0 ? Math.round((feitas / total) * 100) : 0,
    }
  return { kind: 'comecar' }
}

/** "Você já fez 2 de 5" ou "Ainda não começou". */
export function andamentoDaTrilha(track: { done: number; total: number }): string {
  return track.done > 0 ? `Você já fez ${track.done} de ${track.total}` : 'Ainda não começou'
}

export function percentual(done: number, total: number): number {
  return total > 0 ? Math.max(0, Math.min(100, Math.round((done / total) * 100))) : 0
}

// ── Trilha ──────────────────────────────────────────────────────────────────────────────────────

/** O estado de um passo do caminho, por extenso (nunca só cor). */
export type EstadoDoPasso = 'feito' | 'em-andamento' | 'a-seguir' | 'a-fazer'

export const ESTADO_DO_PASSO: Record<EstadoDoPasso, string> = {
  feito: 'Feito',
  'em-andamento': 'Em andamento',
  'a-seguir': 'A seguir',
  'a-fazer': 'A fazer',
}

/** O primeiro passo não feito: é o que "Continuar a trilha" abre. `-1` com tudo feito. */
export function passoAtual(items: readonly Pick<LearnerTrackItemView, 'done'>[]): number {
  return items.findIndex((item) => !item.done)
}

/**
 * Feito; o curso começado é "Em andamento"; o primeiro passo não feito e não começado é "A seguir";
 * o resto, "A fazer".
 */
export function estadoDoPasso(
  item: Pick<LearnerTrackItemView, 'done' | 'lessons'>,
  index: number,
  atual: number,
): EstadoDoPasso {
  if (item.done) return 'feito'
  if ((item.lessons?.done ?? 0) > 0) return 'em-andamento'
  return index === atual ? 'a-seguir' : 'a-fazer'
}

/** O sobretítulo e a linha de baixo de um passo ("Curso · 7 aulas", "com Helena · 1 de 8 aulas"). */
export function linhasDoPasso(item: LearnerTrackItemView): {
  kicker: string
  linha: string | null
} {
  if (item.kind === 'activity') {
    const library = item.library
    return {
      kicker: library
        ? `Biblioteca · ${library.total} ${library.total === 1 ? 'atividade' : 'atividades'}`
        : 'Atividade da Biblioteca',
      linha: 'Para fazer junto com a criança',
    }
  }
  const lessons = item.lessons
  const kicker = lessons && lessons.total > 0 ? `Curso · ${aulasRotulo(lessons.total)}` : 'Curso'
  const partes = [
    item.presenterName ? `com ${item.presenterName}` : null,
    !item.done && lessons && lessons.done > 0
      ? `${lessons.done} de ${aulasRotulo(lessons.total)}`
      : null,
  ].filter(Boolean)
  return { kicker, linha: partes.length ? partes.join(' · ') : null }
}

/** "Outras trilhas": as do adulto menos a aberta, uma vez cada, com a cor da área. */
export function outrasTrilhas(
  view: { official: readonly LearnerTrackView[]; free: readonly LearnerTrackView[] } | null,
  atual: string,
): { id: string; name: string; tom: PartTone }[] {
  if (!view) return []
  const seen = new Set<string>([atual])
  return [...view.official, ...view.free].flatMap((track, index) => {
    if (seen.has(track.id) || track.total === 0) return []
    seen.add(track.id)
    return [{ id: track.id, name: track.name, tom: tomDaTrilha(track.areaSlug, index) }]
  })
}

// ── Curso ───────────────────────────────────────────────────────────────────────────────────────

export interface CursoData {
  course: StudyCourseDetailView
  /** O curso é um curso para responsáveis (o rótulo "Curso para você"). */
  parents: boolean
  /** Está na Minha lista; `null` quando a lista não pôde ser lida. */
  saved: boolean | null
  /** "Onde você parou": a anotação do curso; `null` (lida) = sem anotação. */
  nota: Read<{ text: string; lessonId: string | null } | null>
  /** Quem avalia (o agradecimento da avaliação mostra a foto e o nome). */
  viewer: {
    firstName: string | null
    lastName: string | null
    email: string | null
    avatarUrl: string | null
  }
  /** A página de venda do curso, para o "Compartilhar" da avaliação. */
  shareUrl: string | null
  /** O período de acesso por extenso ("Acesso até 02/01/2027"), quando há. */
  accessPeriod: string | null
}

/** O estado de cada aula na lista do curso. */
export type EstadoDaAula = 'feita' | 'aqui' | 'aberta' | 'travada'

/**
 * As aulas do curso, por módulo, com o número contado no curso e o estado: feita, "Continue aqui"
 * (a próxima aula a fazer: a de continuar ou a primeira não feita), aberta ou travada.
 */
export function aulasDoCursoComEstado(
  course: Pick<StudyCourseDetailView, 'modules' | 'continueLessonId'>,
  aqui: string | null,
): {
  moduleId: string
  title: string
  aulas: { lesson: LessonOutlineView; number: number; estado: EstadoDaAula }[]
}[] {
  let number = 0
  return course.modules.map((module) => ({
    moduleId: module.id,
    title: module.title,
    aulas: module.lessons.map((lesson) => {
      number += 1
      const estado: EstadoDaAula = lesson.completed
        ? 'feita'
        : lesson.id === aqui
          ? 'aqui'
          : lesson.locked
            ? 'travada'
            : 'aberta'
      return { lesson, number, estado }
    }),
  }))
}

// ── Aula ────────────────────────────────────────────────────────────────────────────────────────

/** As anotações do curso que a aula mostra nos dois cartões ("onde parei" e a ideia para casa). */
export interface AnotacoesDaAula {
  ondeParei: string | null
  ideia: string | null
}

export function anotacoesDoCurso(
  entries: readonly CourseNextStepEntry[],
  course: { courseId?: string | null; courseSlug: string },
): AnotacoesDaAula {
  return {
    ondeParei: notaDoCurso(entries, course, 'onde_parei')?.text ?? null,
    ideia: notaDoCurso(entries, course, 'ideia')?.text ?? null,
  }
}

/** Os blocos de uma parte da aula (todos, quando a aula não tem partes). */
function blocosDaParte(
  lesson: Pick<LessonDetailView, 'blocks' | 'sections'>,
  index: number,
): LessonDetailView['blocks'] {
  const section = lesson.sections?.[index]
  if (!section) return lesson.blocks
  const ids = new Set(section.blockIds)
  return lesson.blocks.filter((block) => ids.has(block.id))
}

const TAG = /<[^>]*>/g
const ENTIDADES: Record<string, string> = { '&nbsp;': ' ', '&amp;': '&', '&lt;': '<', '&gt;': '>' }

/** O markdown como se lê em voz alta: sem `**`, `_`, citação, título, lista, código e link. */
function semMarcacao(markdown: string): string {
  return markdown
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}(?:>\s?|#{1,6}\s+|[-*+]\s+|\d+[.)]\s+)/gm, '')
    .replace(/(\*\*|__|\*|_|`)/g, '')
}

/** O texto corrido de um bloco de texto (markdown ou html), sem marcação. */
function textoDoBloco(content: unknown): string | null {
  if (typeof content !== 'object' || content === null) return null
  const value = content as { kind?: unknown; markdown?: unknown; html?: unknown; text?: unknown }
  if (value.kind === 'dialogue' && typeof value.text === 'string') return value.text
  if (value.kind !== 'rich_text') return null
  const raw =
    typeof value.markdown === 'string'
      ? semMarcacao(value.markdown)
      : typeof value.html === 'string'
        ? value.html.replace(TAG, ' ').replace(/&[a-z]+;/gi, (entity) => ENTIDADES[entity] ?? ' ')
        : null
  return raw
}

/**
 * O que o "Ouvir" lê na parte aberta: o título da parte e os textos dela (o texto corrido e as
 * falas), limpos para a voz do Zappy (`textoFalado`). Sem texto, lista vazia (o botão some).
 */
export function textosDaParte(
  lesson: Pick<LessonDetailView, 'blocks' | 'sections' | 'title'>,
  index: number,
): string[] {
  const titulo = lesson.sections?.[index]?.title ?? lesson.title
  const textos = blocosDaParte(lesson, index).flatMap((block) => {
    const texto = textoDoBloco(block.content)
    return texto ? [texto] : []
  })
  if (!textos.length) return []
  return [titulo, ...textos].map((texto) => textoFalado(texto)).filter(Boolean)
}

/**
 * A parte aberta tem vídeo com legenda: só então aparece "Ler a transcrição" (o texto em si é lido
 * quando a pessoa abre).
 */
export function temLegenda(lesson: Pick<LessonDetailView, 'blocks' | 'sections'>, index: number) {
  return blocosDaParte(lesson, index).some((block) => {
    const content = block.content as { kind?: unknown; captions?: unknown } | null
    return (
      content?.kind === 'video' && Array.isArray(content.captions) && content.captions.length > 0
    )
  })
}

/** O estado de cada gomo das partes: feita, a aberta ou por fazer. */
export type EstadoDaParte = 'feita' | 'aqui' | 'depois'

export function gomosDaAula(
  sections: readonly { id: string; status?: 'locked' | 'available' | 'completed' }[],
  aberta: number,
): EstadoDaParte[] {
  return sections.map((section, index) =>
    index === aberta ? 'aqui' : section.status === 'completed' ? 'feita' : 'depois',
  )
}
