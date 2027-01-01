import 'server-only'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { parentShowsStreak } from '@sistemazero/core/parent-controls'
import { isLessonStudioProjectId } from '@sistemazero/core/studio/lesson-project-id'
import { desde } from '@sistemazero/member-shell/components/kids'
import { rankingShownFor } from '@/lib/gamification-label'
import {
  type AulaDeAgora,
  type DiaDoInicio,
  type ItemParaRetomar,
  SEM_AULA,
  SEM_DIA,
} from '@/lib/inicio'
import { knownTier } from '@/lib/league-info'
import { metaDoDia } from '@/lib/meta-do-dia'
import { partesDaAula } from '@/lib/partes-da-aula'
import { getGamificationReadonly, getLeagueReadonly, getMissionsReadonly } from './members'
import { getPensaOpenQuestions } from './pensa-open-questions'
import { shell } from './shell-context'

/** O que o Início lê além dos cursos e das criações. Tudo opcional: o que não vier fica de fora. */

/** O dia da semana em São Paulo: 0 = segunda, 6 = domingo (a semana dos dias seguidos). */
function hojeNaSemana(): number {
  const dia = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Sao_Paulo',
    weekday: 'short',
  }).format(new Date())
  return Math.max(0, ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(dia))
}

/** Os dias seguidos e as missões. A Faísca não tem o quadro; as maiores, também não. */
export async function lerDiaDoInicio(faixa: AgeBand): Promise<DiaDoInicio> {
  if (faixa === 'faisca' || desde(faixa, 'visionario')) return SEM_DIA
  const [gamificacao, missoes] = await Promise.all([
    getGamificationReadonly({ purpose: 'required' }).catch(() => null),
    getMissionsReadonly().catch(() => null),
  ])
  const g = gamificacao?.status === 200 ? (gamificacao.body ?? null) : null
  return {
    dias:
      g && parentShowsStreak(g)
        ? { seguidos: g.streak.current, semana: g.streak.weekDays, hoje: hojeNaSemana() }
        : null,
    meta: g ? metaDoDia(g.streak.xpToday) : null,
    xpNaSemana: null,
    missoes: missoes?.status === 200 ? (missoes.body?.daily ?? []).slice(0, 3) : [],
    liga: null,
  }
}

/** Só o quadro visível pede a liga. O perfil já foi lido nesta requisição. */
export async function completarDiaComLiga(dia: DiaDoInicio): Promise<DiaDoInicio> {
  const perfil = await getGamificationReadonly({ purpose: 'required' }).catch(() => null)
  if (perfil?.status !== 200 || !perfil.body || !rankingShownFor(perfil.body)) return dia
  const resposta = await getLeagueReadonly().catch(() => null)
  const liga = resposta?.status === 200 ? resposta.body : null
  if (!liga || !knownTier(liga.tier)) return dia
  return {
    ...dia,
    liga,
    xpNaSemana: liga.entries.find((entry) => entry.isMe)?.weeklyXp ?? null,
  }
}

/** A aula de onde a pessoa parou: o nome, as partes e o objetivo que a autora escreveu na próxima. */
export async function lerAulaDeAgora(href: string | undefined): Promise<AulaDeAgora> {
  const match = href?.match(/^\/cursos\/([^/?#]+)\/aulas\/([^/?#]+)/)
  if (!match) return SEM_AULA
  const lesson = await shell.gateway
    .gatewayFetchReadonly<{
      title?: string
      sections?: Array<{ id: string; title: string; objective?: string }>
      sectionProgress?: Parameters<typeof partesDaAula>[0]
    }>(`/members/courses/${match[1]}/lessons/${match[2]}`, {
      timeoutMs: 1500,
      query: { audience: 'kids' },
    })
    .catch(() => null)
  if (lesson?.status !== 200 || !lesson.body) return SEM_AULA
  const { title, sections, sectionProgress } = lesson.body
  const agora = sectionProgress?.sections.find((secao) => secao.status !== 'completed')
  return {
    aula: title ?? null,
    partes: partesDaAula(sectionProgress),
    proxima: agora
      ? {
          titulo: agora.title,
          objetivo: sections?.find((secao) => secao.id === agora.id)?.objective ?? null,
        }
      : null,
  }
}

const curto = (texto: string) => (texto.length > 90 ? `${texto.slice(0, 89)}…` : texto)

/** Do Arquiteto em diante: até dois testes que falharam no Estúdio livre e as dúvidas do Pensa. */
export async function lerParaRetomar(faixa: AgeBand): Promise<ItemParaRetomar[]> {
  if (!desde(faixa, 'arquiteto')) return []
  const [duvidas, testes] = await Promise.all([
    getPensaOpenQuestions(),
    shell.members
      .getFailingStudentTestRunsReadonly()
      .then((r) => (r.status === 200 && Array.isArray(r.body) ? r.body : []))
      .catch(() => []),
  ])
  // Os testes das aulas abrem pela própria aula.
  const falharam = testes.filter((run) => !isLessonStudioProjectId(run.projectId)).slice(0, 2)
  return [
    ...falharam.map(
      (run): ItemParaRetomar => ({
        tipo: 'teste',
        href: `/estudio?projeto=${encodeURIComponent(run.projectId)}`,
        titulo: `Caso "${run.firstFailed ?? 'um teste'}" falhou`,
        detalhe: `${run.projectName} · Estúdio · ${run.passed} de ${run.total} passaram`,
      }),
    ),
    ...duvidas.slice(0, 3 - falharam.length).map(
      (duvida): ItemParaRetomar => ({
        tipo: 'duvida',
        href: `/pensa?quadro=${encodeURIComponent(duvida.boardId)}`,
        titulo: curto(duvida.text),
        detalhe: `Dúvida aberta · ${duvida.boardTitle} · Pensa`,
      }),
    ),
  ]
}
