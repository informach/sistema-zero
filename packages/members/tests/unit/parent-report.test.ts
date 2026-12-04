import { beforeEach, describe, expect, it } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { AccessCheckService } from '../../src/application/access-check/access-check.service'
import { GetChildrenStatsService } from '../../src/application/children-stats/get-children-stats.service'
import { AwardGamificationService } from '../../src/application/gamification/award-gamification.service'
import { KidsJourneyProfilesService } from '../../src/application/kids-journey/kids-journey-profiles.service'
import { KidsJourneyQueryService } from '../../src/application/kids-journey/kids-journey-query.service'
import { SendParentReportsService } from '../../src/application/parent-report/send-parent-reports.service'
import type { AccountIdentity, AuthGateway } from '../../src/domain/ports/auth-gateway.port'
import type { HubGateway } from '../../src/domain/ports/hub-gateway.port'
import type {
  MessagingGateway,
  SendEmailInput,
} from '../../src/domain/ports/messaging-gateway.port'
import {
  InMemoryAvatarRepository,
  InMemoryCourseRepository,
  InMemoryEntitlementRepository,
  InMemoryGamificationRepository,
  InMemoryParentReportRepository,
  InMemoryProgressRepository,
  InMemoryRoomRepository,
  InMemoryStudioSubmissionRepository,
  silentLogger,
} from '../fakes/in-memory'
import { InMemoryKidsJourneySnapshots } from '../fakes/kids-journey-in-memory'
import { InMemoryLearningRepository } from '../fakes/learning-in-memory'

const ACCOUNT = '11111111-1111-1111-1111-111111111111'
const CHILD = '22222222-2222-2222-2222-222222222222'

// 2026-07-03 é SEXTA. SP = UTC-3 fixo → sexta 17h SP = sexta 20:00Z.
const FRIDAY_17H_SP = new Date('2026-07-03T20:00:00.000Z')

function buildSender(now: Date) {
  const clockRef = { now }
  const clock = () => clockRef.now
  const learning = new InMemoryLearningRepository()
  const courses = new InMemoryCourseRepository()
  const progress = new InMemoryProgressRepository(courses)
  const studio = new InMemoryStudioSubmissionRepository(courses)
  const gamification = new InMemoryGamificationRepository({
    entitlements: new InMemoryEntitlementRepository(),
    courses,
    avatar: new InMemoryAvatarRepository(),
    room: new InMemoryRoomRepository(),
  })
  const award = new AwardGamificationService(gamification, clock, silentLogger)
  const hub: HubGateway = {
    async notifyAccessChanged() {},
    async listShowcaseByAuthor() {
      return null
    },
    async checkPlay() {
      return null
    },
  }
  const kidsSnapshots = new InMemoryKidsJourneySnapshots(courses, gamification)
  kidsSnapshots.owners.set(CHILD, ACCOUNT)
  const kidsProfiles = new KidsJourneyProfilesService(
    kidsSnapshots,
    new KidsJourneyQueryService(kidsSnapshots),
  )
  const childrenStats = new GetChildrenStatsService(
    gamification,
    courses,
    progress,
    studio,
    new AccessCheckService(new InMemoryEntitlementRepository(), clock),
    learning,
    clock,
    kidsProfiles,
    hub,
  )
  const reports = new InMemoryParentReportRepository()

  const identities: AccountIdentity[] = [
    { id: ACCOUNT, email: 'pai@example.com', firstName: 'Marcos', activated: true },
  ]
  const authCalls = { failAlways: false }
  const auth: AuthGateway = {
    async getAccountIdentities(ids) {
      if (authCalls.failAlways) throw new Error('auth fora')
      return identities.filter((i) => ids.includes(i.id))
    },
    async getProfileNames(ids) {
      if (authCalls.failAlways) throw new Error('auth fora')
      return new Map(ids.filter((id) => id === CHILD).map((id) => [id, 'Lia']))
    },
    async getProfileIdentities(ids) {
      if (authCalls.failAlways) throw new Error('auth fora')
      return new Map(
        ids.filter((id) => id === CHILD).map((id) => [id, { firstName: 'Lia', public: false }]),
      )
    },
  }

  const sentEmails: SendEmailInput[] = []
  const messaging: MessagingGateway = {
    async sendEmail(input) {
      sentEmails.push(input)
    },
  }

  const sender = new SendParentReportsService(
    gamification,
    studio,
    learning,
    childrenStats,
    reports,
    auth,
    messaging,
    clock,
    silentLogger,
    { dow: 5, hour: 17, kidsUrl: 'https://kids.example.com' },
  )
  return { sender, award, gamification, reports, sentEmails, clockRef, authCalls, learning }
}

/** Semeia atividade da semana (aula concluída na quinta) para a criança da conta. */
async function seedWeekActivity(ctx: ReturnType<typeof buildSender>) {
  const before = ctx.clockRef.now
  ctx.clockRef.now = new Date('2026-07-02T15:00:00.000Z') // quinta da MESMA semana
  await ctx.award.awardLessonCompletion({
    userId: CHILD,
    accountId: ACCOUNT,
    lessonId: randomUUID(),
    moduleId: randomUUID(),
    courseId: randomUUID(),
    audience: 'kids',
    unitCompleted: false,
    courseCompleted: false,
    privileged: false,
  })
  ctx.clockRef.now = before
}

describe('SendParentReportsService.isDue (gatilho sexta 17h SP)', () => {
  const { sender } = buildSender(FRIDAY_17H_SP)

  it('antes do gatilho (quinta / sexta 16h) → false', () => {
    expect(sender.isDue(new Date('2026-07-02T20:00:00.000Z'))).toBe(false) // quinta 17h SP
    expect(sender.isDue(new Date('2026-07-03T19:59:00.000Z'))).toBe(false) // sexta 16:59 SP
  })

  it('sexta 17h SP em diante → true (incl. sábado e DOMINGO — último dia da semana)', () => {
    expect(sender.isDue(new Date('2026-07-03T20:00:00.000Z'))).toBe(true) // sexta 17h SP
    expect(sender.isDue(new Date('2026-07-04T12:00:00.000Z'))).toBe(true) // sábado (catch-up)
    expect(sender.isDue(new Date('2026-07-05T12:00:00.000Z'))).toBe(true) // domingo (dow 0!)
  })

  it('segunda-feira = semana NOVA → false até a próxima sexta', () => {
    expect(sender.isDue(new Date('2026-07-06T12:00:00.000Z'))).toBe(false)
  })
})

describe('SendParentReportsService.runCycle', () => {
  let ctx: ReturnType<typeof buildSender>
  beforeEach(async () => {
    ctx = buildSender(FRIDAY_17H_SP)
    await seedWeekActivity(ctx)
  })

  it('inclui a primeira descoberta antes de qualquer XP e preserva a audiência', async () => {
    const fresh = buildSender(FRIDAY_17H_SP)
    fresh.learning.weeklyTopicRows.push(
      {
        accountId: ACCOUNT,
        userId: CHILD,
        subjectKind: 'learner_profile' as const,
        audience: 'kids',
        updatedAt: new Date('2026-07-02T12:00:00Z'),
        summary: {
          lessonId: randomUUID(),
          lessonTitle: 'O salto do Dino',
          topics: ['Comparar valores de gravidade'],
        },
      },
      {
        accountId: randomUUID(),
        userId: randomUUID(),
        subjectKind: 'adult_account' as const,
        audience: 'adult',
        updatedAt: new Date('2026-07-02T12:00:00Z'),
        summary: { lessonId: randomUUID(), lessonTitle: 'Outra criança', topics: ['Tema privado'] },
      },
    )
    expect(await fresh.sender.runCycle()).toEqual({ sent: 1, skipped: 0, failed: 0 })
    expect(fresh.sentEmails[0]?.variables.resumo).toContain('Comparar valores de gravidade')
    expect(fresh.sentEmails[0]?.variables.resumo).not.toContain('Tema privado')
    expect(fresh.sentEmails[0]?.variables.resumo).not.toContain('aula concluída')
  })

  it('envia 1 e-mail por conta com atividade e marca APÓS o envio (2º ciclo dedupa)', async () => {
    const first = await ctx.sender.runCycle()
    expect(first.sent).toBe(1)
    expect(ctx.sentEmails.length).toBe(1)
    const email = ctx.sentEmails[0]
    expect(email?.templateKey).toBe('weekly-report')
    expect(email?.recipient.email).toBe('pai@example.com')
    expect(email?.variables.criancas).toBe('Lia')
    expect(email?.variables.resumo).toContain('Lia')
    expect(email?.variables.resumo).toContain('aula concluída')
    expect(email?.variables.resumo).toContain(
      'Os jogos desta semana não estão disponíveis neste resumo.',
    )
    expect(email?.idempotencyKey).toBe(`weekly-report:${ACCOUNT}:w:2026-06-29`)
    // O resumo é do responsável: o botão abre a Família da Área dos pais, não a grade da criança.
    expect(email?.variables.link).toBe('https://kids.example.com/pais/familia')

    const second = await ctx.sender.runCycle()
    expect(second.sent).toBe(0)
    expect(ctx.sentEmails.length).toBe(1)
  })

  it('fora do gatilho → no-op', async () => {
    ctx.clockRef.now = new Date('2026-07-02T20:00:00.000Z') // quinta
    expect(await ctx.sender.runCycle()).toEqual({ sent: 0, skipped: 0, failed: 0 })
    expect(ctx.sentEmails.length).toBe(0)
  })

  it('opt-out da conta → pula sem enviar', async () => {
    await ctx.reports.setDisabled(ACCOUNT, true, ctx.clockRef.now)
    const result = await ctx.sender.runCycle()
    expect(result.sent).toBe(0)
    expect(ctx.sentEmails.length).toBe(0)
  })

  it('auth fora → conta NÃO é marcada (re-tenta no próximo ciclo)', async () => {
    ctx.authCalls.failAlways = true
    const result = await ctx.sender.runCycle()
    expect(result.failed).toBe(1)
    expect(ctx.sentEmails.length).toBe(0)
    // Recuperou → o próximo ciclo envia.
    ctx.authCalls.failAlways = false
    const retry = await ctx.sender.runCycle()
    expect(retry.sent).toBe(1)
  })
})

describe('Mapa de habilidades no resumo da semana (lote 6)', () => {
  it('diz o que a criança praticou, a habilidade da semana e como apoiar', async () => {
    const ctx = buildSender(FRIDAY_17H_SP)
    await seedWeekActivity(ctx)
    const lessonId = randomUUID()
    ctx.learning.lessonTitles.set(lessonId, 'Nave Contra Asteroides, aula 5')
    ctx.learning.structures.set(lessonId, {
      revision: 'r1',
      sections: [
        {
          id: 's-nave',
          completion: {
            version: 1,
            blockIds: [],
            projectChecks: [{ id: 'nave', label: 'Faça a nave atirar', skills: ['testar'] }],
          },
        },
      ] as never,
    })
    ctx.learning.evidence.set(
      `${ACCOUNT}:${CHILD}:${lessonId}`,
      [false, false, true].map((passed, n) => ({
        id: randomUUID(),
        kind: 'section_project' as const,
        blockId: null,
        sectionId: 's-nave',
        revision: 'x',
        createdAt: `2026-07-02T10:0${n}:00.000Z`,
        payload: { results: [{ checkId: 'nave', passed }] },
      })),
    )
    expect((await ctx.sender.runCycle()).sent).toBe(1)
    const resumo = String(ctx.sentEmails[0]?.variables.resumo)
    expect(resumo).toContain('• Praticou testar e corrigir.')
    expect(resumo).toContain(
      'Habilidade da semana: Testar e corrigir. Lia verificou o projeto 3 vezes até cumprir “Faça a nave atirar”, e conseguiu.',
    )
    expect(resumo).toContain('Como apoiar: Pergunte o que mudou entre uma tentativa e a outra.')
  })
})
