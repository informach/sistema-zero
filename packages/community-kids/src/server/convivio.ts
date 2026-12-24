import 'server-only'
import { creationSourceFromServer } from '@sistemazero/member-shell/lib/canonical-creations-cloud'
import { studyCoursesOf } from '@sistemazero/member-shell/lib/course-view'
import { isVoiceInputConfigured } from '@sistemazero/member-shell/server/voice-transcribe'
import type {
  ConvivioExplorador,
  FiguraDoRecado,
} from '@/components/kids/explorador/convivio-tipos'
import type { HubMyThreadView, TeacherThreadSummaryView } from '@/lib/types'
import { getHomeCourseCollection } from './home-data'
import { checkChallengeAccessReadonly, checkCreativeToolsAccessReadonly } from './members'
import { criacoesParaMostrar, pedidosDoMural } from './mural-pedidos'
import type { getSession } from './session'
import { shell } from './shell-context'

type SessaoDoKids = Awaited<ReturnType<typeof getSession>>

/** O apelido de reserva da claim `pfl` quando o perfil não tem apelido: não é autoria. */
const APELIDO_DE_RESERVA = 'Criador(a)'

/**
 * A criança pode falar em vez de escrever? A MESMA régua dos Recados, da aula e do Pensa: sessão de
 * criança (nunca a de suporte), a fala ligada no servidor e a escolha da família no próprio perfil.
 */
export async function vozDaCrianca(session: SessaoDoKids): Promise<boolean> {
  if (session?.kids?.kind !== 'student' || session.act || !isVoiceInputConfigured()) return false
  const mine = await shell.auth.getMyProfileReadonly().catch(() => null)
  const profile = mine?.status === 200 ? mine.body?.profile : null
  return profile?.id === session.id && profile.voiceInputEnabled === true
}

/** O apelido público da criança (o que o Mural mostra como autor), nunca o nome completo. */
export function apelidoDaCrianca(session: SessaoDoKids): string | null {
  const apelido = session?.activeProfile?.name?.trim() ?? ''
  return apelido && apelido !== APELIDO_DE_RESERVA ? apelido : null
}

/** O que o Mural do Explorador lê no servidor. Cada leitura que falha tira só o pedaço dela. */
export async function convivioDoMural(
  session: SessaoDoKids,
  abrir: ConvivioExplorador['abrir'],
): Promise<ConvivioExplorador> {
  const [criacoes, pedidos, voz, ferramentas, clube] = await Promise.all([
    criacoesParaMostrar(),
    pedidosDoMural(),
    vozDaCrianca(session),
    checkCreativeToolsAccessReadonly().catch(() => null),
    checkChallengeAccessReadonly().catch(() => null),
  ])
  return {
    criacoes,
    pedidos,
    voz,
    fonte: creationSourceFromServer(ferramentas?.body?.creationSource),
    autor: apelidoDaCrianca(session),
    clube: clube?.status === 200 && clube.body?.access?.['clube-dos-criadores'] === true,
    abrir,
  }
}

/**
 * A figura de cada recado: a capa do jogo do Mural (pelas publicações da própria criança) ou a do
 * curso da aula. Só busca o que a lista precisa; sem resposta, o recado fica com o ícone do assunto.
 */
export async function figurasDosRecados(
  recados: readonly Pick<
    TeacherThreadSummaryView,
    'id' | 'contextType' | 'contextRef' | 'courseId'
  >[],
): Promise<Record<string, FiguraDoRecado>> {
  const doMural = (recado: (typeof recados)[number]) => recado.contextType === 'mural_publication'
  const [jogos, cursos] = await Promise.all([
    recados.some(doMural)
      ? shell.gateway
          .gatewayFetchReadonly<{ items: HubMyThreadView[] }>('/hub/my-threads', {
            timeoutMs: 1500,
          })
          .then((r) => (r.status === 200 ? (r.body?.items ?? []) : []))
          .catch(() => [])
      : [],
    recados.some((recado) => recado.courseId && !doMural(recado))
      ? getHomeCourseCollection()
          .then((r) => (r.status === 200 ? (studyCoursesOf(r.body) ?? []) : []))
          .catch(() => [])
      : [],
  ])
  return Object.fromEntries(
    recados.map((recado) => {
      if (doMural(recado)) {
        const jogo = jogos.find((item) => item.id === recado.contextRef)
        return [
          recado.id,
          {
            capa: jogo?.coverImageUrl ?? null,
            jogar: jogo?.playId ? `/jogar/${encodeURIComponent(jogo.playId)}` : null,
          },
        ]
      }
      const curso = cursos.find((item) => item.courseId === recado.courseId)
      return [recado.id, { capa: curso?.coverImageUrl ?? null, jogar: null }]
    }),
  )
}
