import type { LiveCatalogView, LiveCohort, LiveSessionSummary } from '@sistemazero/core/live'
import {
  durationLabel,
  type LiveScheduleState,
  liveScheduleState,
} from '@sistemazero/member-shell/lib/live/schedule'
import { diaPorExtenso, FUSO_PADRAO } from './aprender-datas'

/**
 * Oficinas ao vivo em Aprender (Mesa da família, lote 4, prancha Oficinas): a agenda do PRÓPRIO
 * adulto (`GET /members/live/catalog`, as vagas dele), em regras puras. A tela só monta.
 */

/**
 * A sala abre 15 minutos antes do encontro: o valor real do members (`LIVE_LOBBY_EARLY_MS` em
 * `members/src/application/live/live.service.ts`, conferido por `tests/aprender-oficinas.test.ts`).
 */
export const SALA_ABRE_MINUTOS_ANTES = 15

/** A sala de cada encontro (endereço de sempre; entra por navegação completa, `<a>`). */
export const salaHref = (sessionId: string) => `/oficinas/aulas/${encodeURIComponent(sessionId)}`

export interface EncontroDaAgenda {
  id: string
  /** O título do encontro (a aula ao vivo). */
  titulo: string
  /** A oficina: o curso ao vivo da turma, ou a turma quando o curso não veio. */
  oficina: string
  professor: string | null
  inicio: string
  fim: string | null
  fuso: string
  estado: LiveScheduleState
  /** "encontro N de M": só com os dois números do members. */
  numero: number | null
  total: number | null
  /** "Você esteve": `null` = não se sabe (a tela não diz nada). */
  esteve: boolean | null
  gravacao: boolean
  /** O prazo de acesso já passou (sem sala nem gravação). */
  encerrado: boolean
}

export interface AgendaDoAdulto {
  proximo: EncontroDaAgenda | null
  /** Os outros encontros que ainda vão acontecer, em ordem. */
  depois: EncontroDaAgenda[]
  /** Os que já aconteceram, do mais novo ao mais antigo. */
  anteriores: EncontroDaAgenda[]
  /** Algum encontro anterior diz se a pessoa esteve (sem isso, a coluna some). */
  temPresenca: boolean
}

const ADIANTE: readonly LiveScheduleState[] = ['live', 'soon', 'today', 'upcoming']

function professorDa(cohort: LiveCohort | undefined): string | null {
  if (!cohort?.teacherNames) return null
  for (const id of cohort.teacherIds) {
    const name = cohort.teacherNames[id]
    if (name) return name
  }
  return null
}

const inicioDe = (session: LiveSessionSummary) => session.occurrenceStartsAt ?? session.startsAt

/** A agenda das vagas do adulto: o próximo encontro, os seguintes e os anteriores. */
export function agendaDoAdulto(view: LiveCatalogView, now = new Date()): AgendaDoAdulto {
  const cohorts = new Map(view.cohorts.map((cohort) => [cohort.id, cohort]))
  const courses = new Map((view.courses ?? []).map((course) => [course.id, course]))
  const encontros = [...view.sessions]
    .sort((a, b) => Date.parse(inicioDe(a)) - Date.parse(inicioDe(b)))
    .map((session): EncontroDaAgenda => {
      const cohort = cohorts.get(session.cohortId)
      const fuso = cohort?.timeZone ?? FUSO_PADRAO
      const curso = cohort?.courseId ? courses.get(cohort.courseId) : undefined
      const numero = session.encounterNumber ?? null
      const total = session.encounterCount ?? null
      const estado = liveScheduleState(session, fuso, now)
      return {
        id: session.id,
        titulo: session.title,
        oficina: curso?.title ?? cohort?.course?.title ?? cohort?.title ?? session.title,
        professor: professorDa(cohort),
        inicio: inicioDe(session),
        fim: session.occurrenceEndsAt ?? session.endsAt ?? null,
        fuso,
        estado,
        numero: numero !== null && total !== null && numero <= total ? numero : null,
        total: numero !== null && total !== null && numero <= total ? total : null,
        esteve: typeof session.attended === 'boolean' ? session.attended : null,
        gravacao: session.recordingPublished === true,
        encerrado: estado === 'expired',
      }
    })
  const adiante = encontros.filter((encontro) => ADIANTE.includes(encontro.estado))
  const anteriores = encontros.filter((encontro) => !ADIANTE.includes(encontro.estado)).reverse()
  const [proximo = null, ...depois] = adiante
  return {
    proximo,
    depois,
    anteriores,
    temPresenca: anteriores.some((encontro) => encontro.esteve !== null),
  }
}

/** "encontro 2 de 4", ou `null` sem os números. */
export function encontroNDeM(encontro: Pick<EncontroDaAgenda, 'numero' | 'total'>): string | null {
  return encontro.numero !== null && encontro.total !== null
    ? `encontro ${encontro.numero} de ${encontro.total}`
    : null
}

/** A sala já abriu (15 minutos antes ou ao vivo): só então "Entrar na sala" vira link. */
export const salaAberta = (encontro: Pick<EncontroDaAgenda, 'estado'>) =>
  encontro.estado === 'live' || encontro.estado === 'soon'

function partes(iso: string, timeZone: string) {
  const value = new Date(iso)
  const get = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('pt-BR', { timeZone, ...options }).format(value)
  const hora = new Intl.DateTimeFormat('pt-BR', {
    timeZone,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
    .formatToParts(value)
    .reduce<Record<string, string>>((acc, part) => {
      acc[part.type] = part.value
      return acc
    }, {})
  const semana = get({ weekday: 'long' }).replace(/-feira$/, '')
  return {
    diaDaSemana: semana.charAt(0).toUpperCase() + semana.slice(1),
    dia: get({ day: 'numeric' }),
    mes: get({ month: 'long' }),
    hora: `${hora.hour ?? '00'}h${hora.minute ?? '00'}`,
  }
}

/** O bloco da data do próximo encontro: "Quinta", "18", "dezembro", "19h00" (no fuso da turma). */
export function blocoDaData(encontro: Pick<EncontroDaAgenda, 'inicio' | 'fuso'>) {
  return partes(encontro.inicio, encontro.fuso)
}

/** "11 de dezembro" (no fuso da turma). */
export const dataDoEncontro = (encontro: Pick<EncontroDaAgenda, 'inicio' | 'fuso'>, now?: Date) =>
  diaPorExtenso(encontro.inicio, now, encontro.fuso)

/** A linha de apoio do próximo encontro: o título do encontro, quem conduz e a duração. */
export function apoioDoEncontro(encontro: EncontroDaAgenda): string | null {
  const duracao = durationLabel(encontro.inicio, encontro.fim)
  const partesDaLinha = [
    encontro.titulo !== encontro.oficina ? encontro.titulo : null,
    encontro.professor ? `com ${encontro.professor}` : null,
    duracao,
  ].filter(Boolean)
  return partesDaLinha.length ? partesDaLinha.join(' · ') : null
}
