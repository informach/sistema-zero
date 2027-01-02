import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import type { Child } from '@sistemazero/core/course-tools'
import { planHint } from '@sistemazero/core/course-tools/plan'
import type { PlanDay, PlanSettings } from '@sistemazero/core/course-tools/plan-commands'
import { CourseNotFoundError } from '../../domain/course/course.errors'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import { localDay, plusDays, weekday } from './plan'
export type Owner = { accountId: string; courseId: string; childId: string }
export const zoneMinutes = (at: Date) => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    hourCycle: 'h23',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Sao_Paulo',
  })
    .format(at)
    .split(':')
  return Number(parts[0]) * 60 + Number(parts[1])
}
function scheduledAt(day: string, minute: number) {
  const probe = new Date(day + 'T12:00:00Z')
  return new Date(probe.getTime() + (minute - zoneMinutes(probe)) * 60000)
}
export function nextReminder(
  settings: PlanSettings,
  at: Date,
  last: Date | null,
  days: readonly PlanDay[] = [],
): Date | null {
  if (
    !settings.saved ||
    settings.reminder === undefined ||
    !settings.consent ||
    !settings.days.length
  )
    return null
  const today = localDay(at)
  for (let i = 0; i <= 7; i++) {
    const date = plusDays(today, i)
    if (
      (last && localDay(last) === date) ||
      !settings.days.some((d) => d.weekday === weekday(date))
    )
      continue
    const entry = days.find((d) => d.date === date)
    if (entry?.result) continue
    const time = scheduledAt(date, settings.reminder)
    if (time.getTime() + 7_200_000 >= at.getTime()) return time
  }
  return null
}
export function shouldSend(
  due: Date,
  last: Date | null,
  settings: PlanSettings,
  entry: PlanDay | undefined,
  at: Date,
) {
  const elapsed = at.getTime() - due.getTime()
  const day = localDay(at)
  return Boolean(
    settings.saved &&
      settings.consent &&
      settings.reminder !== undefined &&
      settings.days.some((d) => d.weekday === weekday(day)) &&
      entry &&
      entry.date === day &&
      !entry.result &&
      localDay(due) === day &&
      (!last || localDay(last) !== day) &&
      elapsed >= 0 &&
      elapsed <= 7_200_000 &&
      scheduledAt(day, settings.reminder).getTime() === due.getTime(),
  )
}
export function dedupe(owner: Owner, date: string) {
  return (
    'plan:' +
    createHash('sha256')
      .update([owner.accountId, owner.courseId, owner.childId, date].join(':'))
      .digest('hex')
  )
}
type Grant = Owner & { consent: string }
function signature(raw: string, secret: string) {
  return createHmac('sha256', secret)
    .update('plan:stop:v1:' + raw)
    .digest()
}
export function signStop(
  { accountId, courseId, childId, consent }: Grant,
  secret: string,
  at: Date,
) {
  const value = Buffer.from(
    [accountId, courseId, childId, consent, at.getTime() + 86400000 * 90].join(':'),
  ).toString('base64url')
  return value + '.' + signature(value, secret).toString('base64url')
}
export function checkStop(token: string, secret: string, at: Date): Grant | null {
  if (!/^[\w-]{1,360}\.[\w-]{43}$/.test(token)) return null
  const [value, mac] = token.split('.')
  if (
    !value ||
    !mac ||
    signature(value, secret).toString('base64url').length !== mac.length ||
    !timingSafeEqual(Buffer.from(mac), Buffer.from(signature(value, secret).toString('base64url')))
  )
    return null
  const [accountId, courseId, childId, consent, expires] = Buffer.from(value, 'base64url')
    .toString()
    .split(':')
  if (
    !accountId ||
    !courseId ||
    !childId ||
    !consent ||
    !Number.isSafeInteger(Number(expires)) ||
    Number(expires) <= at.getTime()
  )
    return null
  return { accountId, courseId, childId, consent }
}

export function weekEligible(due: Date, at: Date) {
  const age = at.getTime() - due.getTime()
  return age >= 0 && age <= 3 * 86400000
}
export type Pending = Owner & { due: Date; weekly?: boolean }
export interface ReminderQueue {
  attemptWeek?: (
    candidate: Pending,
    clock: () => Date,
    deliver: (consent: string, profile: Child['answers']) => Promise<void>,
  ) => Promise<void>
  due: (at: Date) => Promise<Pending[]>
  attempt: (
    row: Pending,
    now: () => Date,
    deliver: (day: PlanDay, consent: string, profile: Child['answers']) => Promise<void>,
  ) => Promise<void>
  unsubscribe: (token: Grant) => Promise<void>
}
type Options = { root: string; secret: string; production: boolean; test?: string }
type Recipients = Pick<
  import('../../domain/ports/auth-gateway.port').AuthGateway,
  'getAccountIdentities'
>
type Messages = Pick<
  import('../../domain/ports/messaging-gateway.port').MessagingGateway,
  'sendEmail'
>
type Access = Pick<import('../access/check-access.service').CheckAccessService, 'requireById'>
export class SkipReminder extends Error {}
export function reminderText(day: PlanDay, profile: Child['answers'], recipient?: string | null) {
  const first = recipient?.trim().split(/\s+/)[0]
  const { nome, idade } = profile
  const article = nome?.pronoun === 'ela' ? 'a ' : nome?.pronoun === 'ele' ? 'o ' : ''
  const name = nome?.first || 'seu filho'
  const action = {
    Assistir: 'ver um vídeo',
    Jogar: 'jogar',
    Comunicar: 'conversar com alguém pela tela',
    Pesquisar: 'pesquisar',
    Criar: 'criar',
  }[day.use]
  const verb = day.kind === 'corrido' && (idade ?? 0) >= 12 ? 'manda' : 'fala'
  return {
    saudacao: first ? 'Oi, ' + first + '!' : 'Oi!',
    convite:
      day.kind === 'parar'
        ? 'Hoje, deixe isto pronto ' +
          (article === 'o ' ? 'pro ' : article === 'a ' ? 'pra ' : 'para ') +
          name +
          ':'
        : 'Quando ' + article + name + ' for ' + action + ', ' + verb + ' assim:',
    frase: day.kind === 'parar' ? day.frase : '“' + day.frase + '”',
    noite:
      day.kind === 'parar' && day.pergunta ? 'No fim do dia, pergunte: “' + day.pergunta + '”' : '',
    ...planHint(day),
  }
}
export function planReminders(
  queue: ReminderQueue,
  auth: Recipients,
  messages: Messages,
  access: Access,
  clock: () => Date,
  opts: Options,
) {
  return async () => {
    const due = await queue.due(clock())
    let failures = 0
    const waiting = [...due]
    async function worker() {
      for (let owner = waiting.shift(); owner; owner = waiting.shift()) {
        try {
          const { accountId, courseId, childId } = owner
          const [identity] = await auth.getAccountIdentities([accountId])
          const allowed =
            identity &&
            identity.id === accountId &&
            (opts.production || identity.email.toLowerCase() === opts.test?.toLowerCase())
          let slug = ''
          if (allowed) {
            try {
              const check = await access.requireById(
                accountId,
                courseId,
                false,
                undefined,
                'course',
                { app: 'familia', subjectKind: 'adult_account', schoolStaff: false },
              )
              if (
                check.course.courseTools?.enabled.includes('plano') &&
                (check.course.audience === 'adult' || check.course.learner === 'parents')
              )
                slug = check.course.slug
            } catch (e) {
              if (!(e instanceof AccessDeniedError || e instanceof CourseNotFoundError)) throw e
            }
          }
          const selected = owner
          if (selected.weekly) {
            await queue.attemptWeek?.(selected, clock, async (consent, profile) => {
              if (!allowed || !identity || !slug) throw new SkipReminder()
              const link = new URL(
                '/cursos/' + encodeURIComponent(slug) + '/ferramentas/plano-telas-aliadas',
                opts.root,
              )
              link.searchParams.set('filho', childId)
              link.hash = 'semana'
              const stop = new URL('/lembrete-do-plano', opts.root)
              stop.hash = signStop({ accountId, courseId, childId, consent }, opts.secret, clock())
              const who = profile.nome
              await messages.sendEmail({
                templateKey: 'plano-pergunta-semana',
                recipient: { name: identity.firstName || 'Família', email: identity.email },
                variables: {
                  filho: who ? (who.pronoun === 'ela' ? 'da ' : 'do ') + who.first : 'do seu filho',
                  pronome: who?.pronoun ?? 'ele',
                  link: link.href,
                  parar: stop.href,
                },
                idempotencyKey: dedupe(selected, 'semana-' + selected.due.toISOString()),
              })
            })
            continue
          }
          await queue.attempt(selected, clock, async (day, consent, profile) => {
            if (!allowed || !identity || !slug) throw new SkipReminder()
            const link = new URL(
              '/cursos/' + encodeURIComponent(slug) + '/ferramentas/plano-telas-aliadas',
              opts.root,
            )
            link.searchParams.set('filho', childId)
            const stop = new URL('/lembrete-do-plano', opts.root)
            stop.hash = signStop({ ...selected, consent }, opts.secret, clock())
            await messages.sendEmail({
              templateKey: 'plano-telas-aliadas',
              recipient: { name: identity.firstName || 'Família', email: identity.email },
              variables: {
                ...reminderText(day, profile, identity.firstName),
                link: link.href,
                parar: stop.href,
              },
              idempotencyKey: dedupe(selected, day.date),
            })
          })
        } catch {
          failures++
        }
      }
    }
    await Promise.all(Array.from({ length: Math.min(5, waiting.length) }, () => worker()))
    return failures
  }
}
