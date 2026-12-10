import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { SCHOOL_AI_CHAT_REASON_LABELS } from '@sistemazero/core/institutions'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { AI_CHAT_OFF_MESSAGE } from '../../src/application/parent-controls/parent-controls.service'
import { buildApp, grantCommunity } from '../helpers'

// Chaves dos pais por criança (frente Famílias e Escolas, lote 2): a conta lê e grava; a criança
// nunca; a conversa desligada some das capacidades e é recusada nas portas de IA.

const TOKEN = 'internal-token-16-chars!!'

function ids() {
  return { accountId: randomUUID(), profileId: randomUUID() }
}

function parentHeaders(accountId: string, extra: Record<string, string> = {}) {
  return {
    'content-type': 'application/json',
    'x-internal-token': TOKEN,
    'x-auth-user-id': accountId,
    'x-auth-regular-session-id': '11111111-1111-4111-8111-111111111111',
    ...extra,
  }
}

function childHeaders(profileId: string, accountId: string) {
  return {
    'content-type': 'application/json',
    'x-internal-token': TOKEN,
    'x-auth-user-id': profileId,
    'x-auth-account-id': accountId,
    'x-auth-kids-context': 'student',
  }
}

function controlsUrl(profileId: string) {
  return `http://local/members/parents/children/${profileId}/controls`
}

describe('chaves dos pais: leitura e gravação', () => {
  test('sem nada gravado, vale o padrão; a conta grava e lê de volta', async () => {
    const ctx = buildApp({ internalToken: TOKEN })
    const { accountId, profileId } = ids()
    ctx.parentControlsRepo.admitKidsProfile(profileId, accountId)

    const first = await ctx.app.handle(
      new Request(controlsUrl(profileId), { headers: parentHeaders(accountId) }),
    )
    expect(first.status).toBe(200)
    expect(await first.json()).toEqual({
      controls: DEFAULT_PARENT_CONTROLS,
      rankingDefault: true,
      // Proteção do menor (07/12): o Zappy ainda não está nas ferramentas (a Faísca do teste).
      zappyInTools: false,
    })

    const saved = await ctx.app.handle(
      new Request(controlsUrl(profileId), {
        method: 'PUT',
        headers: parentHeaders(accountId),
        body: JSON.stringify({ aiChat: false, dailyLimitMinutes: 60 }),
      }),
    )
    expect(saved.status).toBe(200)
    expect(await saved.json()).toEqual({
      controls: { ...DEFAULT_PARENT_CONTROLS, aiChat: false, dailyLimitMinutes: 60 },
      rankingDefault: true,
    })
    expect(ctx.parentControlsRepo.rows.get(profileId)?.updatedBy).toBe(accountId)

    // Com o Zappy nas ferramentas da criança, a aba Limites recebe o booleano pronto.
    ctx.kidsTools.push('ai', 'pensa')
    const again = await ctx.app.handle(
      new Request(controlsUrl(profileId), { headers: parentHeaders(accountId) }),
    )
    const body = await again.json()
    expect([body.controls.aiChat, body.zappyInTools]).toEqual([false, true])
  })

  test('o perfil-padrão das contas antigas (id igual ao da conta) também tem chaves', async () => {
    const ctx = buildApp({ internalToken: TOKEN })
    const accountId = randomUUID()
    ctx.parentControlsRepo.admitKidsProfile(accountId, accountId)
    const res = await ctx.app.handle(
      new Request(controlsUrl(accountId), {
        method: 'PUT',
        headers: parentHeaders(accountId),
        body: JSON.stringify({ aiChat: false }),
      }),
    )
    expect(res.status).toBe(200)
  })

  test('perfil de outra família responde 404 e não grava nada', async () => {
    const ctx = buildApp({ internalToken: TOKEN })
    const { accountId, profileId } = ids()
    ctx.parentControlsRepo.admitKidsProfile(profileId, randomUUID())
    for (const method of ['GET', 'PUT'] as const) {
      const res = await ctx.app.handle(
        new Request(controlsUrl(profileId), {
          method,
          headers: parentHeaders(accountId),
          ...(method === 'PUT' ? { body: JSON.stringify({ aiChat: false }) } : {}),
        }),
      )
      expect(res.status).toBe(404)
    }
    expect(ctx.parentControlsRepo.rows.size).toBe(0)
  })

  test('a criança e a sessão de suporte não exercem autoridade parental', async () => {
    const ctx = buildApp({ internalToken: TOKEN })
    const { accountId, profileId } = ids()
    ctx.parentControlsRepo.admitKidsProfile(profileId, accountId)
    const asChild = await ctx.app.handle(
      new Request(controlsUrl(profileId), {
        method: 'PUT',
        headers: childHeaders(profileId, accountId),
        body: JSON.stringify({ aiChat: true }),
      }),
    )
    expect(asChild.status).toBe(403)
    const childRead = await ctx.app.handle(
      new Request(controlsUrl(profileId), { headers: childHeaders(profileId, accountId) }),
    )
    expect(childRead.status).toBe(403)
    const support = await ctx.app.handle(
      new Request(controlsUrl(profileId), {
        method: 'PUT',
        headers: parentHeaders(accountId, { 'x-auth-impersonator-id': randomUUID() }),
        body: JSON.stringify({ aiChat: false }),
      }),
    )
    expect(support.status).toBe(403)
    const supportRead = await ctx.app.handle(
      new Request(controlsUrl(profileId), {
        headers: parentHeaders(accountId, { 'x-auth-impersonator-id': randomUUID() }),
      }),
    )
    expect(supportRead.status).toBe(403)
    expect(ctx.parentControlsRepo.rows.size).toBe(0)
  })

  test('lote F: com vaga numa escola, a leitura dos pais traz a vaga e a regra do Zappy da escola', async () => {
    const asked: string[] = []
    const ctx = buildApp({
      internalToken: TOKEN,
      schoolZappy: {
        control: async () => null,
        parentView: async (profileId: string) => {
          asked.push(profileId)
          return { aiChat: false, reason: 'faixa' as const }
        },
      },
    })
    const { accountId, profileId } = ids()
    ctx.parentControlsRepo.admitKidsProfile(profileId, accountId)
    const res = await ctx.app.handle(
      new Request(controlsUrl(profileId), { headers: parentHeaders(accountId) }),
    )
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      controls: DEFAULT_PARENT_CONTROLS,
      rankingDefault: true,
      zappyInTools: false,
      school: { aiChat: false, reason: 'faixa' },
    })
    expect(asked).toEqual([profileId])

    // Perfil de outra família: 404 antes de qualquer leitura da vaga.
    const other = randomUUID()
    ctx.parentControlsRepo.admitKidsProfile(other, randomUUID())
    const refused = await ctx.app.handle(
      new Request(controlsUrl(other), { headers: parentHeaders(accountId) }),
    )
    expect(refused.status).toBe(404)
    expect(asked).toEqual([profileId])
  })

  test('lote F: sem vaga, a resposta fica só com as chaves', async () => {
    const ctx = buildApp({
      internalToken: TOKEN,
      schoolZappy: { control: async () => null, parentView: async () => null },
    })
    const { accountId, profileId } = ids()
    ctx.parentControlsRepo.admitKidsProfile(profileId, accountId)
    const res = await ctx.app.handle(
      new Request(controlsUrl(profileId), { headers: parentHeaders(accountId) }),
    )
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      controls: DEFAULT_PARENT_CONTROLS,
      rankingDefault: true,
      zappyInTools: false,
    })
  })

  test('revisão do lote F: a leitura da vaga que falha vira o estado indisponível, nunca "sem escola"', async () => {
    const ctx = buildApp({
      internalToken: TOKEN,
      schoolZappy: {
        control: async () => null,
        parentView: async () => Promise.reject(new Error('fora')),
      },
    })
    const { accountId, profileId } = ids()
    ctx.parentControlsRepo.admitKidsProfile(profileId, accountId)
    const res = await ctx.app.handle(
      new Request(controlsUrl(profileId), { headers: parentHeaders(accountId) }),
    )
    expect(res.status).toBe(200)
    // As chaves continuam; a parte da escola diz que não deu para conferir (desligada, como a porta).
    expect(await res.json()).toEqual({
      controls: DEFAULT_PARENT_CONTROLS,
      rankingDefault: true,
      zappyInTools: false,
      school: { aiChat: false, reason: 'indisponivel', seatUnavailable: true },
    })
  })

  test('pedido vazio, chave desconhecida ou limite fora da régua é recusado', async () => {
    const ctx = buildApp({ internalToken: TOKEN })
    const { accountId, profileId } = ids()
    ctx.parentControlsRepo.admitKidsProfile(profileId, accountId)
    for (const body of [{}, { outra: true }, { dailyLimitMinutes: 61 }, { aiChat: 'nao' }]) {
      const res = await ctx.app.handle(
        new Request(controlsUrl(profileId), {
          method: 'PUT',
          headers: parentHeaders(accountId),
          body: JSON.stringify(body),
        }),
      )
      expect(res.status === 400 || res.status === 422).toBe(true)
    }
    expect(ctx.parentControlsRepo.rows.size).toBe(0)
  })
})

describe('chaves dos pais: a conversa com IA desligada', () => {
  test('a gamificação traz a chave dos pais e não mexe nas ferramentas da faixa', async () => {
    const ctx = buildApp({ internalToken: TOKEN })
    const { accountId, profileId } = ids()
    ctx.kidsJourneySnapshots.owners.set(profileId, accountId)
    const read = async () =>
      (await (
        await ctx.app.handle(
          new Request('http://local/members/gamification/me?audience=kids', {
            headers: childHeaders(profileId, accountId),
          }),
        )
      ).json()) as {
        tools: { capabilities: string[] }
        parentControls?: { aiChat: boolean }
      }

    const before = (await read()).tools.capabilities
    expect(before.length).toBeGreaterThan(0)
    ctx.parentControlsRepo.admitKidsProfile(profileId, accountId)
    await ctx.app.handle(
      new Request(controlsUrl(profileId), {
        method: 'PUT',
        headers: parentHeaders(accountId),
        body: JSON.stringify({ aiChat: false }),
      }),
    )
    // O Zappy da faixa continua na faixa: quem usa IA confere a chave.
    expect((await read()).tools.capabilities).toEqual(before)
    // A tela recebe o motivo: desligado pelos pais, não uma faixa que falta.
    expect((await read()).parentControls?.aiChat).toBe(false)
  })

  test('falha ao ler as chaves derruba a leitura em vez de liberar a IA', async () => {
    const ctx = buildApp({ internalToken: TOKEN })
    const { accountId, profileId } = ids()
    ctx.kidsJourneySnapshots.owners.set(profileId, accountId)
    ctx.parentControlsRepo.failReads = true
    const res = await ctx.app.handle(
      new Request('http://local/members/gamification/me?audience=kids', {
        headers: childHeaders(profileId, accountId),
      }),
    )
    expect(res.status).toBeGreaterThanOrEqual(500)
  })

  test('o consumo de IA recusa com o escopo dos pais e não gasta crédito', async () => {
    const ctx = buildApp({ internalToken: TOKEN, aiLimits: { daily: 5, monthly: 50 } })
    const { accountId, profileId } = ids()
    ctx.parentControlsRepo.admitKidsProfile(profileId, accountId)
    await ctx.app.handle(
      new Request(controlsUrl(profileId), {
        method: 'PUT',
        headers: parentHeaders(accountId),
        body: JSON.stringify({ aiChat: false }),
      }),
    )
    const res = await ctx.app.handle(
      new Request('http://local/members/ai-usage/consume', {
        method: 'POST',
        headers: childHeaders(profileId, accountId),
        body: JSON.stringify({ feature: 'studio-describe' }),
      }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      allowed: boolean
      scope: string
      usedDay: number
      credits: { dayRemaining: number }
    }
    expect(body).toMatchObject({ allowed: false, scope: 'parent', usedDay: 0 })
    expect(body.credits.dayRemaining).toBe(5)

    // O irmão sem a chave desligada continua usando normalmente.
    const sibling = randomUUID()
    const siblingRes = await ctx.app.handle(
      new Request('http://local/members/ai-usage/consume', {
        method: 'POST',
        headers: childHeaders(sibling, accountId),
        body: JSON.stringify({ feature: 'studio-describe' }),
      }),
    )
    expect(((await siblingRes.json()) as { allowed: boolean }).allowed).toBe(true)
  })

  test('revisão da E6: o consumo recusado pela escola diz que foi a escola, e não gasta crédito', async () => {
    const ctx = buildApp({
      internalToken: TOKEN,
      aiLimits: { daily: 5, monthly: 50 },
      schoolZappy: { control: async () => ({ aiChat: false, rule: 'desligado', reason: 'faixa' }) },
    })
    const { accountId, profileId } = ids()
    ctx.parentControlsRepo.admitKidsProfile(profileId, accountId)
    const res = await ctx.app.handle(
      new Request('http://local/members/ai-usage/consume', {
        method: 'POST',
        headers: childHeaders(profileId, accountId),
        body: JSON.stringify({ feature: 'studio-describe' }),
      }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      allowed: boolean
      scope: string
      message?: string
      credits: { dayRemaining: number }
    }
    expect(body).toMatchObject({
      allowed: false,
      scope: 'school',
      message: SCHOOL_AI_CHAT_REASON_LABELS.faixa,
    })
    expect(body.credits.dayRemaining).toBe(5)
  })

  test('a pergunta nova ao Zappy é recusada com o recado dos pais', async () => {
    const ctx = buildApp({ internalToken: TOKEN })
    const { accountId, profileId } = ids()
    grantCommunity(ctx.entitlements, { userId: accountId, communityKey: 'estudio-completo' })
    ctx.parentControlsRepo.admitKidsProfile(profileId, accountId)
    await ctx.app.handle(
      new Request(controlsUrl(profileId), {
        method: 'PUT',
        headers: parentHeaders(accountId),
        body: JSON.stringify({ aiChat: false }),
      }),
    )
    const res = await ctx.app.handle(
      new Request('http://local/members/internal/zappy/questions', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-internal-token': TOKEN,
          'x-consumer-id': 'member-shell',
        },
        body: JSON.stringify({
          actor: { userId: profileId, accountId, privileged: false },
          projectId: 'meu-jogo',
          clientMessageId: randomUUID(),
          question: 'Como faço o personagem pular?',
          programmingLanguage: 'javascript',
        }),
      }),
    )
    expect(res.status).toBe(403)
    expect(JSON.stringify(await res.json())).toContain(AI_CHAT_OFF_MESSAGE)
  })
})

describe('controles parentais: autoridade atual na porta HTTP', () => {
  test('marcação isolada de suporte não autoriza consultar ou alterar controles parentais', async () => {
    let calls = 0
    const ctx = buildApp({
        internalToken: TOKEN,
        guardianAuthority: {
          authorize: async () => {
            calls++
            throw new Error('Suporte não é sessão parental própria')
          },
        },
      }),
      { accountId, profileId } = ids()
    for (const mode of ['', 'read', 'write'])
      for (const method of ['GET', 'PUT']) {
        const response = await ctx.app.handle(
          new Request(controlsUrl(profileId), {
            method,
            headers: parentHeaders(accountId, { 'x-auth-impersonation-mode': mode }),
            ...(method === 'PUT' ? { body: JSON.stringify({ clube: false }) } : {}),
          }),
        )
        expect(response.status).toBe(403)
      }
    expect(calls).toBe(0)
    expect(ctx.parentControlsRepo.rows.size).toBe(0)
  })
  test('papel de equipe ou dono antigo sem SID não substitui a sessão parental', async () => {
    let calls = 0
    const ctx = buildApp({
      internalToken: TOKEN,
      guardianAuthority: {
        authorize: async () => {
          calls++
          throw new Error('Não deve consultar sem SID')
        },
      },
    })
    const { accountId, profileId } = ids()
    ctx.parentControlsRepo.admitKidsProfile(profileId, accountId)
    const headers = new Headers(parentHeaders(accountId, { 'x-auth-user-role': 'superadmin' }))
    // The legacy fixture completes omitted gateway headers; an explicit empty SID reaches the real guard.
    headers.set('x-auth-kids-session-id', '')
    for (const method of ['GET', 'PUT']) {
      const response = await ctx.app.handle(
        new Request(controlsUrl(profileId), {
          method,
          headers,
          ...(method === 'PUT' ? { body: JSON.stringify({ clube: false }) } : {}),
        }),
      )
      expect(response.status).toBe(403)
    }
    expect(calls).toBe(0)
    expect(ctx.parentControlsRepo.rows.size).toBe(0)
  })
  test('Auth indisponível responde503 e não usa a matrícula como reserva', async () => {
    const ctx = buildApp({
      internalToken: TOKEN,
      guardianAuthority: {
        authorize: async () => {
          throw new Error('Auth indisponível')
        },
      },
    })
    const { accountId, profileId } = ids()
    ctx.parentControlsRepo.admitKidsProfile(profileId, accountId)
    const response = await ctx.app.handle(
      new Request(controlsUrl(profileId), {
        method: 'PUT',
        headers: parentHeaders(accountId),
        body: JSON.stringify({ clube: false }),
      }),
    )
    expect(response.status).toBe(503)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(ctx.parentControlsRepo.rows.size).toBe(0)
  })
  test('a resposta atual de retirada impede o dono antigo de mudar os limites', async () => {
    const now = new Date('2026-11-30T12:00:00Z')
    const ctx = buildApp({
      internalToken: TOKEN,
      now,
      guardianAuthority: {
        authorize: async (request) => ({
          ...request,
          allowed: false,
          authorizationVersion: null,
          validUntil: new Date(now.getTime() + 2_000).toISOString(),
        }),
      },
    })
    const { accountId, profileId } = ids()
    ctx.parentControlsRepo.admitKidsProfile(profileId, accountId)
    const response = await ctx.app.handle(
      new Request(controlsUrl(profileId), {
        method: 'PUT',
        headers: parentHeaders(accountId),
        body: JSON.stringify({ clube: false }),
      }),
    )
    expect(response.status).toBe(404)
    expect(ctx.parentControlsRepo.rows.size).toBe(0)
  })
})
