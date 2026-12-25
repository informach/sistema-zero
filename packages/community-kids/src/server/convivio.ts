import 'server-only'
import { type AgeBand, ageInFullYears } from '@sistemazero/core/age-bands'
import { muralExigePedido } from '@sistemazero/core/mural/pedidos'
import { pilotoMural } from '@sistemazero/core/mural/triagem'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { creationSourceFromServer } from '@sistemazero/member-shell/lib/canonical-creations-cloud'
import { studyCoursesOf } from '@sistemazero/member-shell/lib/course-view'
import { isVoiceInputConfigured } from '@sistemazero/member-shell/server/voice-transcribe'
import type { ConvivioDoMural, FiguraDoRecado } from '@/components/kids/convivio/tipos'
import { jeitoPequeno } from '@/lib/band-visual'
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

const NENHUM_PEDIDO: Awaited<ReturnType<typeof pedidosComAEquipe>> = [[], []]

/** O tamanho da lista do hub: cheia, ela não prova que um jogo antigo saiu do ar. */
const LISTA_DO_HUB = 30

/**
 * Os pedidos e quais deles a equipe ainda confere: o jogo foi enviado e não está na lista do que a
 * criança tem no ar. Sem a lista, nenhum: vale o estado do pedido.
 */
async function pedidosComAEquipe(): Promise<
  [ConvivioDoMural['pedidos'], ConvivioDoMural['comAEquipe']]
> {
  const pedidos = await pedidosDoMural()
  const enviados = pedidos?.filter((pedido) => pedido.estado === 'publicado' && pedido.playId) ?? []
  if (!enviados.length) return [pedidos, []]
  const jogos = await shell.gateway
    .gatewayFetchReadonly<{ items: HubMyThreadView[] }>('/hub/my-threads', { timeoutMs: 1500 })
    .then((r) => (r.status === 200 ? (r.body?.items ?? null) : null))
    .catch(() => null)
  if (!jogos || jogos.length >= LISTA_DO_HUB) return [pedidos, []]
  const noAr = new Set(jogos.map((jogo) => jogo.playId))
  return [pedidos, enviados.filter(({ playId }) => !noAr.has(playId ?? null)).map(({ id }) => id)]
}

/**
 * Quem mostra um jogo escolhendo aqui, e não pelo Estúdio. A Faísca e o Explorador sempre; do
 * Construtor em diante, quem precisa do sim de um adulto ou, no envio direto, quem é menor de idade.
 */
async function escolheAqui(
  session: SessaoDoKids,
  faixa: AgeBand | null,
  direto: boolean,
): Promise<boolean> {
  if (jeitoPequeno(faixa)) return true
  if (session?.kids?.kind !== 'student' || session.act) return false
  const mine = await shell.auth.getMyProfileReadonly().catch(() => null)
  const profile = mine?.status === 200 ? mine.body?.profile : null
  const nascimento = profile?.id === session.id ? profile?.birthDate : null
  const hoje = saoPauloDayKey()
  if (!direto) return muralExigePedido(nascimento, hoje)
  const idade = ageInFullYears(nascimento ?? '', hoje)
  return idade !== null && idade >= 0 && idade <= 17
}

/**
 * O que o Mural lê no servidor. Cada leitura que falha tira só o pedaço dela. `criacoes: null` é
 * quem põe o jogo direto do Estúdio. A voz é até o Explorador; o Clube no alto, só no Explorador.
 */
export async function convivioDoMural(
  session: SessaoDoKids,
  faixa: AgeBand | null,
  abrir: ConvivioDoMural['abrir'],
): Promise<ConvivioDoMural> {
  const pequena = jeitoPequeno(faixa)
  const direto = pilotoMural(process.env)
  const aqui = await escolheAqui(session, faixa, direto)
  const [criacoes, [pedidos, comAEquipe], voz, ferramentas, clube] = await Promise.all([
    aqui ? criacoesParaMostrar() : null,
    aqui && (pequena || !direto) ? pedidosComAEquipe() : NENHUM_PEDIDO,
    pequena && vozDaCrianca(session),
    aqui ? checkCreativeToolsAccessReadonly().catch(() => null) : null,
    faixa === 'explorador' ? checkChallengeAccessReadonly().catch(() => null) : null,
  ])
  return {
    criacoes,
    pedidos,
    comAEquipe,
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
          .then((r) => (r?.status === 200 ? (studyCoursesOf(r.body) ?? []) : []))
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
