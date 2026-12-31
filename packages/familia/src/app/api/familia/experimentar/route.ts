import { studyCourseOf, studyCoursesOf } from '@sistemazero/member-shell/lib/course-view'
import { isSameOriginRequest } from '@sistemazero/member-shell/lib/csrf'
import { NextResponse } from 'next/server'
import { titulosCurtos } from '@/lib/entrada-curso'
import { prazoDoCurso } from '@/lib/inicio-adulto'
import { marcoDaSemana, type Semana } from '@/lib/semana-em-familia'
import { listMyCourses, listParentCourses } from '@/server/members'
import { requireParentGateAccountOnly } from '@/server/parent-gate'
import { readPublicIdentityReadonly } from '@/server/public-identity'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'

const headers = { 'cache-control': 'private, no-store' }
async function trial(request: Request) {
  if (
    request.method === 'POST' &&
    (!isSameOriginRequest({
      secFetchSite: request.headers.get('sec-fetch-site'),
      origin: request.headers.get('origin'),
      host:
        request.headers.get('x-forwarded-host') ??
        request.headers.get('host') ??
        new URL(request.url).host,
    }) ||
      request.headers.get('x-sz-viewer') !== (await getSession())?.id)
  )
    return new Response(null, { status: 403, headers })
  const action =
    request.method === 'POST' ? (await request.json().catch(() => null))?.action : undefined
  if (
    request.method === 'POST' &&
    (!request.headers.get('content-type')?.startsWith('application/json') ||
      !['show', 'activate', 'dismiss', 'mute', 'resume', 'remind'].includes(action))
  )
    return new Response(null, { status: 400, headers })
  const session = await getSession()
  const hidden = () => NextResponse.json({ state: 'hidden' }, { headers })
  if (!session?.regularSessionId || session.act || session.activeProfile || session.kids)
    return hidden()
  const page = request.headers.get('x-sz-session')
  if (page !== null && page !== session.regularSessionId)
    return Response.json({ error: { code: 'SESSION_CHANGED' } }, { status: 409, headers })
  const query = new URL(request.url).searchParams
  async function read(operation?: string) {
    const response = await shell.gateway.gatewayFetch<Semana>('/members/parents/family-trial', {
      method: operation ? 'POST' : 'GET',
      ...(operation ? { body: { action: operation } } : {}),
      signal: request.signal,
    })
    if (response.status !== 200 || !response.body) throw new Error('Semana indisponível')
    return response.body
  }
  try {
    // O Members valida a autorização e a elegibilidade dentro da própria ação.
    // A preferência não precisa de uma leitura anterior nem do catálogo de ofertas.
    if (['mute', 'resume', 'dismiss'].includes(action))
      return NextResponse.json(await read(action), { headers })
    const state = await read()
    if (state.state === 'hidden')
      return !action && state.convertedUntil ? NextResponse.json(state, { headers }) : hidden()
    if (!action && query.has('status')) return NextResponse.json(state, { headers })
    const kids = query.get('kids') === '1'
    const home = query.get('inicio') === '1'
    const [identity, own, parent] = await Promise.all([
      readPublicIdentityReadonly(),
      listMyCourses(),
      listParentCourses(),
    ])
    const courses = own.status === 200 && parent.status === 200 ? studyCoursesOf(own.body) : null
    const parents = parent.status === 200 ? studyCoursesOf(parent.body) : null
    const direct = [...(courses ?? []), ...(parents ?? [])].filter(
      (c) => c.accessReason === 'direct-purchase' && marcoDaSemana(c.courseSlug),
    )
    const publico = kids ? 'me_and_child_now' : (identity?.welcomeAudience ?? 'just_me')
    const cursos = direct.map((c) => {
      const prazo = prazoDoCurso(c)
      return (
        (marcoDaSemana(c.courseSlug)?.ideia === 'chave'
          ? titulosCurtos.helena
          : titulosCurtos.vivi) + (prazo ? ` até ${prazo} (Brasília)` : '')
      )
    })
    const base = { publico, cursos, ideia: marcoDaSemana(direct[0]?.courseSlug ?? '')?.ideia }
    const reply = (data: Semana, more: Partial<Semana> = {}) =>
      NextResponse.json({ ...data, ...base, ...more }, { headers })
    if (state.state === 'expired') return reply(state)
    if (
      state.state === 'active' &&
      (!home || state.muted || Date.parse(state.endsAt) - Date.now() > 48 * 3600000)
    )
      return reply(state)
    if (
      state.state === 'available' &&
      (!courses || !parents || !identity || (!direct.length && publico !== 'me_and_child_now'))
    )
      return hidden()
    const [plan, subscriptions, payments, directory] = await Promise.all([
      shell.familyPlans.readFamilyPlan(),
      state.prepare ? null : shell.payments.listFamilySubscriptions(),
      shell.payments.listMyPayments({ limit: 20 }),
      state.prepare
        ? shell.gateway.gatewayFetch<{ families: unknown[]; nextCursor: string | null }>(
            '/auth/families',
            { query: { limit: 100 } },
          )
        : null,
    ])
    const eligible =
      plan.state === 'none' &&
      payments.status === 200 &&
      payments.body.items.every((p) => p.status !== 'PENDING') &&
      (state.prepare
        ? directory?.status === 200 &&
          directory.body.families.length === 0 &&
          !directory.body.nextCursor
        : subscriptions?.status === 200 &&
          subscriptions.body.callerCanManageBilling &&
          subscriptions.body.items.length === 0)
    if (state.state === 'active') {
      if (!eligible) return reply(state)
      return reply(action === 'remind' ? await read('remind') : state, { podeLembrar: true })
    }
    if (!eligible) return hidden()
    if (action === 'activate') return state.prepare ? hidden() : reply(await read(action))
    // Conferir a aula exata no índice. Uma contagem não prova qual aula foi concluída.
    const milestones =
      home && state.state === 'available' && state.invite
        ? await Promise.all(
            direct
              .filter((c) => c.progress.completedLessons > 0)
              .map(async (c) => {
                const marco = marcoDaSemana(c.courseSlug)
                const detail = await shell.members.getMyCourseReadonly(
                  c.courseSlug,
                  parents?.includes(c) ? { parents: true } : undefined,
                )
                const course = detail.status === 200 ? studyCourseOf(detail.body) : null
                if (!marco || !course?.modules.flatMap((m) => m.lessons)[marco.aula - 1]?.completed)
                  return null
                return {
                  ideia: marco.ideia,
                  at: Date.parse(course.progress.lastCompletedAt ?? '') || 0,
                }
              }),
          )
        : []
    const latest = milestones.filter((m) => m !== null).sort((a, b) => b.at - a.at)[0]
    const marco = !!latest || publico === 'me_and_child_now'
    if (action === 'show' && !marco) return hidden()
    return reply(action === 'show' ? await read('show') : state, {
      marco,
      ideia: latest?.ideia ?? base.ideia,
    })
  } catch {
    return new Response(null, { status: 503, headers })
  }
}
export const GET = requireParentGateAccountOnly(trial)
export const POST = requireParentGateAccountOnly(trial)
