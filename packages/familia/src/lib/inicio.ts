import type { AgeBand } from '@sistemazero/core/age-bands'
import type { ParentDashboard } from '@sistemazero/core/family-identity/parent-dashboard'
import type {
  SchoolFamilyActivityView,
  SchoolFamilyChildView,
} from '@sistemazero/core/institutions'
import type { LiveCatalogView } from '@sistemazero/core/live'
import type { ParentControls } from '@sistemazero/core/parent-controls'
import { type ChildUsageView, formatUsageDuration } from '@sistemazero/core/usage-time'
import { lockedCourseLink } from '@/lib/continuity'
import { cursoHref } from '@/lib/familia-routes'
import type { HomeData, Read, StudyCourseItem } from '@/lib/home-data'
import { nextTrackCourse } from '@/lib/learn-shelves'
import type { ParentReportPrefsView } from '@/lib/types'

/**
 * As regras do Início (Mesa da família, lote 2), puras: qual variação montar, as datas por
 * extenso, a linha do tempo da criança, "Nos próximos dias" e as capas de "Para você" e do
 * próximo curso. A leitura que falhou nunca vira zero nem "nada": quem chama mostra a falha.
 */

const ZONA = 'America/Sao_Paulo'
const DIA = 24 * 60 * 60 * 1000
const SETE_DIAS = 7 * DIA

// ── Datas ───────────────────────────────────────────────────────────────────────────────────────

/** O dia civil ("2026-12-15") numa zona. */
function diaCivil(date: Date, zone: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}

/** Quantos dias civis de `from` até `to` (positivo quando `to` é depois). */
export function diasCivisEntre(from: Date, to: Date, zone = ZONA): number {
  return Math.round((Date.parse(diaCivil(to, zone)) - Date.parse(diaCivil(from, zone))) / DIA)
}

/** "sexta-feira", "sábado" (minúsculo). */
function semanaLonga(date: Date, zone: string): string {
  return new Intl.DateTimeFormat('pt-BR', { weekday: 'long', timeZone: zone }).format(date)
}

/** "sexta", "sábado": sem o "-feira". */
export function diaDaSemana(date: Date, zone = ZONA): string {
  return semanaLonga(date, zone).replace(/-feira$/, '')
}

const FIM_DE_SEMANA = new Set(['sábado', 'domingo'])

/** "9 de dezembro". */
function diaDoMes(date: Date, zone: string): string {
  return new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', timeZone: zone }).format(
    date,
  )
}

/**
 * Quando, com o artigo, para "Publicado …" e "O último foi …": "hoje", "ontem", "na sexta", "no
 * sábado" (até 6 dias), "em 9 de dezembro" (antes).
 */
export function naDia(iso: string, now: Date, zone = ZONA): string | null {
  const date = new Date(iso)
  if (!Number.isFinite(date.getTime())) return null
  const diff = diasCivisEntre(date, now, zone)
  if (diff <= 0) return 'hoje'
  if (diff === 1) return 'ontem'
  if (diff < 7) {
    const dia = diaDaSemana(date, zone)
    return `${FIM_DE_SEMANA.has(dia) ? 'no' : 'na'} ${dia}`
  }
  return `em ${diaDoMes(date, zone)}`
}

/** O dia da anotação, como a prancha escreve: "hoje", "ontem", "sexta-feira", "9 de dezembro". */
export function diaDaAnotacao(iso: string, now: Date, zone = ZONA): string | null {
  const date = new Date(iso)
  if (!Number.isFinite(date.getTime())) return null
  const diff = diasCivisEntre(date, now, zone)
  if (diff <= 0) return 'hoje'
  if (diff === 1) return 'ontem'
  return diff < 7 ? semanaLonga(date, zone) : diaDoMes(date, zone)
}

/** "desde terça passada": o começo da janela de 7 dias da comunidade. */
export function desdeDia(iso: string, now: Date, zone = ZONA): string | null {
  const date = new Date(iso)
  if (!Number.isFinite(date.getTime())) return null
  const diff = diasCivisEntre(date, now, zone)
  if (diff <= 0) return 'desde hoje'
  if (diff === 1) return 'desde ontem'
  const dia = diaDaSemana(date, zone)
  if (diff < 7) return `desde ${dia}`
  if (diff === 7) return `desde ${dia} ${FIM_DE_SEMANA.has(dia) ? 'passado' : 'passada'}`
  return `desde ${diaDoMes(date, zone)}`
}

/** "15h", "15h30". */
export function horaCurta(date: Date, zone = ZONA): string {
  const parts = new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: zone,
  }).formatToParts(date)
  const hour = Number(parts.find((part) => part.type === 'hour')?.value ?? '0')
  const minute = parts.find((part) => part.type === 'minute')?.value ?? '00'
  return minute === '00' ? `${hour}h` : `${hour}h${minute}`
}

const maiuscula = (text: string) => `${text.charAt(0).toLocaleUpperCase('pt-BR')}${text.slice(1)}`

// ── A variação ──────────────────────────────────────────────────────────────────────────────────

/** Há decisão esperando: só com a leitura delas e pelo menos uma. */
export function temDecisoes(home: Pick<HomeData, 'decisions'>): boolean {
  return home.decisions.state === 'ok' && home.decisions.value.items.length > 0
}

/** A leitura das decisões deu certo e não há nenhuma (só então a linha verde aparece). */
export function nenhumaDecisao(home: Pick<HomeData, 'decisions'>): boolean {
  return home.decisions.state === 'ok' && home.decisions.value.items.length === 0
}

/**
 * O curso do adulto está em andamento (o "Continue de onde parou"): o próximo curso tem aula feita
 * ou um lugar para voltar, como no "continuar" das trilhas. Sem isso, o Início mostra "Escolha o
 * seu próximo curso".
 */
export function cursoEmAndamento(home: Pick<HomeData, 'nextCourse' | 'next' | 'course'>): boolean {
  const item = home.nextCourse
  if (!item) return false
  const { completedLessons, totalLessons } = item.progress
  if (totalLessons === 0 || completedLessons >= totalLessons) return false
  // O detalhe veio e não há aula para continuar (todas feitas): o cartão sai.
  if (home.course && !home.next) return false
  return completedLessons > 0 || item.continueLessonId !== null
}

// ── A criança ───────────────────────────────────────────────────────────────────────────────────

/** A linha do tempo no pé do cartão da criança. `falhou` = o tempo de hoje não carregou. */
export type TempoDaCrianca =
  | { kind: 'falhou' }
  | { kind: 'com-limite'; texto: string }
  /** "Hoje 1 h 47 min · sem limite diário · " + o link "Definir". */
  | { kind: 'sem-limite'; texto: string }
  /** O limite não carregou: só o uso. */
  | { kind: 'so-uso'; texto: string }

function hoje(usage: ChildUsageView): string {
  return usage.todaySeconds < 60
    ? 'Hoje ainda sem uso'
    : `Hoje ${formatUsageDuration(usage.todaySeconds)}`
}

export function tempoDaCrianca(
  usage: Read<ChildUsageView>,
  controls: Read<Pick<ParentControls, 'dailyLimitMinutes'>>,
): TempoDaCrianca {
  if (usage.state !== 'ok') return { kind: 'falhou' }
  const base = hoje(usage.value)
  if (controls.state !== 'ok') return { kind: 'so-uso', texto: base }
  const limit = controls.value.dailyLimitMinutes
  if (!limit) return { kind: 'sem-limite', texto: `${base} · sem limite diário · ` }
  const days = Math.min(7, usage.value.activeDays)
  return {
    kind: 'com-limite',
    texto: `${base} de ${formatUsageDuration(limit * 60)} · ${days} de 7 dias na semana`,
  }
}

/** O curso da criança no cartão: o atual (o mais recente) e quantos em andamento. */
export interface CursoDaCrianca {
  atual: { title: string; aula: number; total: number; percent: number } | null
  emAndamento: number
}

export function cursoDaCrianca(stats: Pick<ParentDashboard, 'courses' | 'counts'>): CursoDaCrianca {
  const first = stats.courses?.[0]
  const emAndamento = Math.max(stats.counts.coursesInProgress, stats.courses?.length ?? 0)
  return {
    atual: first
      ? {
          title: first.title,
          aula: first.currentLesson,
          total: first.totalLessons,
          percent: Math.round((first.completedLessons / first.totalLessons) * 100),
        }
      : null,
    emAndamento,
  }
}

/** "Publicou 1 jogo" / "Publicou 3 jogos"; `null` sem a leitura ou sem jogo. */
export function publicouFrase(games: { games: readonly unknown[] | null } | null): string | null {
  const count = games?.games?.length ?? 0
  if (!count) return null
  return `Publicou ${count} ${count === 1 ? 'jogo' : 'jogos'}`
}

// ── Nos próximos dias ───────────────────────────────────────────────────────────────────────────

export type ProximoDia =
  | {
      kind: 'oficina'
      key: string
      at: string
      dia: number
      semana: string
      childId: string
      name: string
      band: AgeBand | null
      titulo: string
      detalhe: string
    }
  | {
      kind: 'resumo'
      key: string
      at: string
      dia: number
      semana: string
      /** A criança da página onde o resumo se desliga ("mudar"). */
      childId: string
      nomes: string
      detalhe: string
    }

/** "18" e "qui" do ladrilho da data. */
function ladrilho(date: Date, zone: string) {
  const dia = Number(
    new Intl.DateTimeFormat('en-CA', { day: 'numeric', timeZone: zone }).format(date),
  )
  const semana = new Intl.DateTimeFormat('pt-BR', { weekday: 'short', timeZone: zone })
    .format(date)
    .replace(/\.$/, '')
  return { dia, semana }
}

/**
 * Até `limite` linhas, pela data: os encontros das oficinas das crianças nos próximos 7 dias (da
 * vaga ativa de cada uma) e o próximo resumo por e-mail (com o dia real do envio).
 */
export function proximosDias(input: {
  workshops: Read<LiveCatalogView> | null
  reportPrefs: Read<ParentReportPrefsView> | null
  children: readonly { id: string; name: string; band: AgeBand | null }[]
  now: Date
  limite?: number
}): ProximoDia[] {
  const { now, children } = input
  const until = now.getTime() + SETE_DIAS
  const byChild = new Map(children.map((child) => [child.id.toLowerCase(), child]))
  const items: ProximoDia[] = []

  if (input.workshops?.state === 'ok') {
    const view = input.workshops.value
    const cohorts = new Map(view.cohorts.map((cohort) => [cohort.id, cohort]))
    for (const enrollment of view.enrollments) {
      if (enrollment.status !== 'active') continue
      const child = enrollment.learnerId ? byChild.get(enrollment.learnerId.toLowerCase()) : null
      const cohort = cohorts.get(enrollment.cohortId)
      if (!child || !cohort) continue
      const sessions = view.sessions
        .filter((session) => session.cohortId === cohort.id)
        .sort((a, b) => a.order - b.order)
      sessions.forEach((session, index) => {
        if (session.occurrenceState === 'cancelled' || session.occurrenceState === 'ended') return
        const start = new Date(session.occurrenceStartsAt ?? session.startsAt)
        const time = start.getTime()
        if (!Number.isFinite(time) || time < now.getTime() || time >= until) return
        const zone = cohort.timeZone || ZONA
        const onsite = cohort.deliveryMode === 'onsite'
        const gravacao =
          cohort.recordingPolicy && !onsite && enrollment.recordingConsent?.granted
            ? ' · gravação autorizada'
            : ''
        items.push({
          kind: 'oficina',
          key: `${enrollment.id}:${session.id}`,
          at: start.toISOString(),
          ...ladrilho(start, zone),
          childId: child.id,
          name: child.name,
          band: child.band,
          titulo: `${cohort.course?.title ?? cohort.title}${cohort.group ? ', turma exclusiva' : onsite ? ', presencial' : ' ao vivo'}`,
          detalhe: `${maiuscula(diaDaSemana(start, zone))}, ${horaCurta(start, zone)} · encontro ${index + 1} de ${sessions.length}${gravacao}`,
        })
      })
    }
  }

  const prefs = input.reportPrefs?.state === 'ok' ? input.reportPrefs.value : null
  const first = children[0]
  if (prefs && !prefs.disabled && prefs.nextSendAt && first) {
    const at = new Date(prefs.nextSendAt)
    if (Number.isFinite(at.getTime()) && at.getTime() >= now.getTime() && at.getTime() < until)
      items.push({
        kind: 'resumo',
        key: 'resumo',
        at: at.toISOString(),
        ...ladrilho(at, ZONA),
        childId: first.id,
        nomes: juntar(children.map((child) => child.name)),
        detalhe: `${maiuscula(diaDaSemana(at, ZONA))}, ${horaCurta(at, ZONA)}`,
      })
  }

  return items.sort((a, b) => a.at.localeCompare(b.at)).slice(0, input.limite ?? 3)
}

function juntar(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? ''
  return `${names.slice(0, -1).join(', ')} e ${names.at(-1)}`
}

// ── As capas ────────────────────────────────────────────────────────────────────────────────────

export interface CapaDeCurso {
  courseId: string
  /** O slug do curso (o marcador da "Minha lista" grava por ele). */
  courseSlug: string
  title: string
  coverImageUrl: string | null
  /** O número de aulas, quando se sabe (Meus cursos ou o catálogo). */
  aulas: number | null
  /** Está na "Minha lista". */
  salvo: boolean
  href: string
}

type Capas = Pick<HomeData, 'catalog' | 'myCourses' | 'savedCourses' | 'nextCourse'>

const feito = (item: Pick<StudyCourseItem, 'progress'>) =>
  item.progress.totalLessons > 0 && item.progress.completedLessons >= item.progress.totalLessons

function capasDe(home: Capas) {
  const saved = new Set(
    home.savedCourses.state === 'ok' ? home.savedCourses.value.map((item) => item.courseId) : [],
  )
  const mine = new Map(home.myCourses.map((item) => [item.courseId, item]))
  return {
    mine,
    capa(course: {
      courseId: string
      courseSlug: string
      title: string
      coverImageUrl: string | null
      hasAccess?: boolean
      lessonsCount?: number
    }): CapaDeCurso {
      const total = mine.get(course.courseId)?.progress.totalLessons
      return {
        courseId: course.courseId,
        courseSlug: course.courseSlug,
        title: course.title,
        coverImageUrl: course.coverImageUrl,
        aulas: total || course.lessonsCount || null,
        salvo: saved.has(course.courseId),
        href:
          course.hasAccess === false ? lockedCourseLink(course).href : cursoHref(course.courseSlug),
      }
    },
  }
}

/**
 * "Para você": até `limite` cursos com acesso, fora o que está em andamento e os concluídos, na
 * ordem do catálogo; a "Minha lista" completa o que faltar. Sem o catálogo, os cursos da pessoa.
 */
export function paraVoce(home: Capas, limite = 3, excluir: readonly string[] = []): CapaDeCurso[] {
  const { mine, capa } = capasDe(home)
  const skip = new Set([...(home.nextCourse ? [home.nextCourse.courseId] : []), ...excluir])
  const out: CapaDeCurso[] = []
  const push = (item: CapaDeCurso) => {
    if (out.length < limite && !skip.has(item.courseId)) {
      skip.add(item.courseId)
      out.push(item)
    }
  }
  const catalog = home.catalog.state === 'ok' ? home.catalog.value : null
  if (catalog) {
    for (const course of catalog) {
      const own = mine.get(course.courseId)
      if (!course.hasAccess || (own && feito(own))) continue
      push(capa(course))
    }
  } else {
    for (const item of home.myCourses) if (!feito(item)) push(capa(item))
  }
  if (home.savedCourses.state === 'ok')
    for (const course of home.savedCourses.value) {
      const own = mine.get(course.courseId)
      if (course.hasAccess && (!own || !feito(own))) push(capa(course))
    }
  return out
}

/**
 * "Escolha o seu próximo curso": os cursos da pessoa ainda por fazer, na ordem das trilhas
 * (`nextTrackCourse` repetido), completados pelo "Para você".
 */
export function proximosCursos(home: Capas & Pick<HomeData, 'tracks'>, limite = 3): CapaDeCurso[] {
  const { capa } = capasDe(home)
  const tracks = home.tracks.state === 'ok' ? home.tracks.value : null
  let rest = home.myCourses.filter((item) => !feito(item))
  const out: CapaDeCurso[] = []
  while (out.length < limite) {
    const next = nextTrackCourse(tracks, rest)
    if (!next) break
    out.push(capa(next))
    rest = rest.filter((item) => item.courseId !== next.courseId)
  }
  if (out.length < limite)
    out.push(
      ...paraVoce(
        { ...home, nextCourse: null },
        limite - out.length,
        out.map((item) => item.courseId),
      ),
    )
  return out
}

/**
 * "Minha lista" no Início sem criança (prancha InicioSemCrianca): as capas dos cursos guardados, na
 * ordem da lista. A leitura que falhou não vira lista vazia: quem chama mostra a falha.
 */
export function minhaLista(home: Capas, limite = 3): CapaDeCurso[] {
  if (home.savedCourses.state !== 'ok') return []
  const { capa } = capasDe(home)
  return home.savedCourses.value.slice(0, limite).map(capa)
}

// ── Sem criança ─────────────────────────────────────────────────────────────────────────────────

/** "salvo ontem às 21h10", "salvo hoje às 9h", "salvo na sexta às 18h", "salvo em 9 de dezembro". */
export function salvoEm(iso: string, now: Date, zone = ZONA): string | null {
  const quando = naDia(iso, now, zone)
  if (!quando) return null
  if (quando.startsWith('em ')) return `salvo ${quando}`
  return `salvo ${quando} às ${horaCurta(new Date(iso), zone)}`
}

// ── Só pela escola ──────────────────────────────────────────────────────────────────────────────

type AtividadeDaEscola = SchoolFamilyActivityView

/**
 * As atividades da escola do bloco "Atividades da escola nesta semana": as recebidas nos últimos 7
 * dias, as mais novas primeiro. Sem nenhuma nesta semana, as que ainda estão abertas (o título diz
 * isso). Nada do que a criança fez: o serviço da escola não conta à família.
 */
export function atividadesDaEscola(
  school: SchoolFamilyChildView,
  now: Date,
  limite = 4,
): { titulo: string; atividades: AtividadeDaEscola[] } | null {
  const all = school.enrollments
    .flatMap((enrollment) => enrollment.activities)
    .sort((a, b) => b.receivedAt.localeCompare(a.receivedAt))
  const semana = all.filter((activity) => {
    const at = Date.parse(activity.receivedAt)
    return Number.isFinite(at) && at >= now.getTime() - SETE_DIAS && at <= now.getTime() + DIA
  })
  if (semana.length)
    return { titulo: 'Atividades da escola nesta semana', atividades: semana.slice(0, limite) }
  const abertas = all.filter((activity) => activity.status === 'ativa')
  if (abertas.length)
    return { titulo: 'Atividades abertas da escola', atividades: abertas.slice(0, limite) }
  return null
}

/** "O Jardim Secreto · aula 2" ou "Biblioteca Escolar · Pizzaria das frações". */
export function atividadeTitulo(activity: AtividadeDaEscola): string {
  if (activity.kind === 'jornada_aula' && activity.number)
    return `${activity.parentTitle} · aula ${activity.number}`
  return `${activity.parentTitle} · ${activity.title}`
}

/** "Pedida hoje", "Pedida na segunda", "Pedida em 9 de dezembro". */
export function atividadePedida(activity: AtividadeDaEscola, now: Date): string | null {
  const quando = naDia(activity.receivedAt, now)
  return quando ? `Pedida ${quando}` : null
}

/** Mantém as compras acessíveis mesmo ao terminar o último curso ou quando há mais de um avulso. */
export function cursosDaConta(home: Capas, ignorar?: string): CapaDeCurso[] {
  const { capa } = capasDe(home)
  return home.myCourses
    .filter((c) => c.courseId !== ignorar)
    .sort((a, b) => Number(feito(a)) - Number(feito(b)))
    .map((c) => capa(c))
}
