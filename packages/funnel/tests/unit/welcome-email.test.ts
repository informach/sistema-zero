import { describe, expect, test } from 'bun:test'
import type { Lead } from '../../src/db/repo'
import type { SendMessageInput } from '../../src/lib/gateway-client'
import {
  LEGACY_TEMPLATE_KEYS,
  makeSendWelcome,
  toWhatsAppPhone,
} from '../../src/server/welcome-email'
import { createFakeRepo } from '../fakes/fake-db'
import { createFakeGateway } from '../fakes/fake-gateway'

const COMMUNITY_URL = 'http://localhost:3007'

/** Lead pago + registrado (comprador NOVO por padrão) pronto p/ receber o welcome. */
async function registeredLead(
  repo: ReturnType<typeof createFakeRepo>['repo'],
  over: {
    isNew?: boolean
    userId?: string
    telefone?: string | null
    challengeFixedDays?: number
  } = {},
): Promise<Lead> {
  const { id } = await repo.createLead()
  await repo.updateLead(id, {
    nome: 'Ana Souza',
    email: 'ana@example.com',
    telefone: over.telefone === undefined ? '11999998888' : over.telefone,
  })
  await repo.setPayment(
    id,
    'pay-1',
    null,
    over.challengeFixedDays
      ? {
          offerSnapshot: {
            version: 1,
            offerId: 'offer-1',
            offerSlug: 'desafio-primeiro-jogo-30-dias',
            pricingMode: 'one_time',
            billingIntervalMonths: null,
            accessMode: 'fixed',
            accessDurationValue: over.challengeFixedDays,
            accessDurationUnit: 'days',
            listPriceCents: 6700,
            couponCode: null,
            discountCents: 0,
            chargedPriceCents: 6700,
            currency: 'BRL',
            guaranteeDays: 7,
            termsVersion: 'kids-2026-09-16',
          },
        }
      : undefined,
  )
  await repo.markPaid(id, new Date('2026-09-16T15:30:00.000Z'))
  await repo.setBuyerRegistration(id, over.userId ?? 'user-1', over.isNew ?? true, new Date())
  const lead = await repo.getLead(id)
  if (!lead) throw new Error('lead não encontrado')
  return lead
}

describe('makeSendWelcome (boas-vindas de 1º acesso: e-mail + WhatsApp)', () => {
  test('comprador novo → cria token e envia welcome por e-mail E WhatsApp com o mesmo link', async () => {
    const { repo } = createFakeRepo()
    const gw = createFakeGateway()
    const lead = await registeredLead(repo)

    await makeSendWelcome({ gateway: gw.gateway, communityUrl: COMMUNITY_URL, repo })(lead)

    expect(gw.calls.passwordTokens).toEqual(['ana@example.com'])
    expect(gw.calls.messages).toHaveLength(2)
    const link = `${COMMUNITY_URL}/redefinir-senha?token=fake-pw-token`

    const email = gw.calls.messages[0]
    expect(email?.input.templateKey).toBe('welcome')
    expect(email?.input.channel).toBe('email')
    expect(email?.input.recipient).toEqual({ name: 'Ana', email: 'ana@example.com' })
    expect(email?.input.variables?.link).toBe(link)
    // Idempotente no replay do webhook (o messaging deduplica por consumer+chave).
    expect(email?.idempotencyKey).toBe(`welcome-${lead.id}`)

    const wa = gw.calls.messages[1]
    expect(wa?.input.templateKey).toBe('welcome')
    expect(wa?.input.channel).toBe('whatsapp')
    // Telefone BR (DDD+número) ganha o DDI 55 (formato da Evolution).
    expect(wa?.input.recipient).toEqual({ name: 'Ana', phone: '5511999998888' })
    expect(wa?.input.variables?.link).toBe(link)
    // Chave DISTINTA por canal — a mesma chave deduplicaria contra o e-mail.
    expect(wa?.idempotencyKey).toBe(`welcome-wa-${lead.id}`)
  })

  test('funil kids → link de senha aponta para o Família (corte da área dos pais)', async () => {
    const { repo } = createFakeRepo()
    const gw = createFakeGateway()
    const base = await registeredLead(repo)
    // Lead de funil kids (a chave é `audience/produto`).
    const lead = { ...base, funnel: 'kids/desafio-primeiro-jogo' }

    await makeSendWelcome({
      gateway: gw.gateway,
      communityUrl: COMMUNITY_URL,
      kidsCommunityUrl: 'http://localhost:3008',
      repo,
    })(lead)

    const link = `${COMMUNITY_URL}/redefinir-senha?token=fake-pw-token`
    expect(gw.calls.messages[0]?.input.variables?.link).toBe(link)
    expect(gw.calls.messages[1]?.input.variables?.link).toBe(link)
  })

  test('Desafio fixed/days usa confirmação própria e informa o vencimento exato', async () => {
    const { repo } = createFakeRepo()
    const gw = createFakeGateway()
    const base = await registeredLead(repo, { challengeFixedDays: 30 })
    const lead = { ...base, funnel: 'kids/desafio-primeiro-jogo' }

    await makeSendWelcome({
      gateway: gw.gateway,
      communityUrl: COMMUNITY_URL,
      kidsCommunityUrl: 'http://localhost:3008',
      repo,
    })(lead)

    expect(gw.calls.messages).toHaveLength(2)
    for (const message of gw.calls.messages) {
      expect(message.input.templateKey).toBe('challenge-access-approved')
      expect(message.input.variables?.expira_em).toBe('16/10/2026, 12:30')
      expect(message.input.variables?.acao).toBe('Criar senha e entrar')
      expect(message.idempotencyKey).toStartWith('challenge-access-approved')
    }
  })

  test('Desafio adulto: confirmação própria com a data, o link do app adulto e sem orientação Kids', async () => {
    const { repo } = createFakeRepo()
    const gw = createFakeGateway()
    const base = await registeredLead(repo, { challengeFixedDays: 30 })
    const lead = { ...base, funnel: 'pro/desafio-primeiro-jogo' }

    await makeSendWelcome({
      gateway: gw.gateway,
      communityUrl: COMMUNITY_URL,
      kidsCommunityUrl: 'http://localhost:3008',
      repo,
    })(lead)

    expect(gw.calls.messages).toHaveLength(2)
    for (const message of gw.calls.messages) {
      expect(message.input.templateKey).toBe('challenge-access-approved-adult')
      expect(message.input.variables).toEqual({
        nome: 'Ana',
        link: `${COMMUNITY_URL}/redefinir-senha?token=fake-pw-token`,
        expira_em: '16/10/2026, 12:30',
        acao: 'Criar senha e entrar',
      })
      expect(message.idempotencyKey).toStartWith('challenge-access-approved')
    }
  })

  test('Desafio adulto, comprador recorrente: entra pelos Cursos do app adulto', async () => {
    const { repo } = createFakeRepo()
    const gw = createFakeGateway()
    const base = await registeredLead(repo, { challengeFixedDays: 30, isNew: false })
    const lead = { ...base, funnel: 'pro/desafio-primeiro-jogo' }

    await makeSendWelcome({ gateway: gw.gateway, communityUrl: COMMUNITY_URL, repo })(lead)

    expect(gw.calls.messages[0]?.input.templateKey).toBe('challenge-access-approved-adult')
    expect(gw.calls.messages[0]?.input.variables?.link).toBe(
      `${COMMUNITY_URL}/login?next=%2Faprender`,
    )
    expect(gw.calls.messages[0]?.input.variables?.acao).toBe('Entrar e abrir o Desafio')
  })

  test('Desafio adulto sem o template no Messaging cai na chave genérica do mesmo comprador', async () => {
    for (const [isNew, generic] of [
      [true, 'welcome'],
      [false, 'new-access'],
    ] as const) {
      const { repo } = createFakeRepo()
      const gw = createFakeGateway()
      const sent: Array<{ templateKey: string; key: string; link?: string }> = []
      const gateway = {
        ...gw.gateway,
        sendMessage: async (input: SendMessageInput, idempotencyKey: string) => {
          sent.push({
            templateKey: input.templateKey,
            key: idempotencyKey,
            link: input.variables?.link,
          })
          if (input.templateKey === 'challenge-access-approved-adult')
            return { status: 404, body: { error: { code: 'TEMPLATE_NOT_FOUND', message: 'não' } } }
          return { status: 202, body: { messageId: 'msg-1', status: 'QUEUED' } }
        },
      }
      const base = await registeredLead(repo, { challengeFixedDays: 30, isNew })
      await makeSendWelcome({ gateway, communityUrl: COMMUNITY_URL, repo })({
        ...base,
        funnel: 'pro/desafio-primeiro-jogo',
      })
      expect(sent.map((m) => m.templateKey)).toEqual([
        'challenge-access-approved-adult',
        generic,
        'challenge-access-approved-adult',
        generic,
      ])
      // A mesma chave de idempotência e o mesmo link (o token de senha não é reemitido).
      expect(sent[1]?.key).toBe(sent[0]?.key)
      expect(sent[1]?.link).toBe(sent[0]?.link)
    }
  })

  test('falha ao ler o snapshot não prende o claim: envia o welcome genérico', async () => {
    const { repo } = createFakeRepo()
    const gw = createFakeGateway()
    const base = await registeredLead(repo)
    const lead = { ...base, funnel: 'kids/desafio-primeiro-jogo' }

    await makeSendWelcome({
      gateway: gw.gateway,
      communityUrl: COMMUNITY_URL,
      kidsCommunityUrl: 'http://localhost:3008',
      repo: {
        ...repo,
        async paymentContext() {
          throw new Error('banco indisponível')
        },
      },
    })(lead)

    expect(gw.calls.messages).toHaveLength(2)
    expect(gw.calls.messages[0]?.input.templateKey).toBe('kids-welcome')
  })

  test('lead sem telefone → só o e-mail sai (WhatsApp é pulado)', async () => {
    const { repo } = createFakeRepo()
    const gw = createFakeGateway()
    const lead = await registeredLead(repo, { telefone: null })

    await makeSendWelcome({ gateway: gw.gateway, communityUrl: COMMUNITY_URL, repo })(lead)

    expect(gw.calls.messages).toHaveLength(1)
    expect(gw.calls.messages[0]?.input.channel).toBe('email')
  })

  test('comprador RECORRENTE (is_new=false) → new-access SEM token, volta para Aprender (e-mail + WhatsApp)', async () => {
    const { repo } = createFakeRepo()
    const gw = createFakeGateway()
    const lead = await registeredLead(repo, { isNew: false, userId: 'user-existing' })

    await makeSendWelcome({ gateway: gw.gateway, communityUrl: COMMUNITY_URL, repo })(lead)

    // Já tem credenciais → NÃO pede token de senha.
    expect(gw.calls.passwordTokens).toHaveLength(0)
    expect(gw.calls.messages).toHaveLength(2)
    const link = `${COMMUNITY_URL}/login?next=%2Faprender`

    const email = gw.calls.messages[0]
    expect(email?.input.templateKey).toBe('new-access')
    expect(email?.input.channel).toBe('email')
    expect(email?.input.recipient).toEqual({ name: 'Ana', email: 'ana@example.com' })
    expect(email?.input.variables?.link).toBe(link)
    expect(email?.idempotencyKey).toBe(`new-access-${lead.id}`)

    const wa = gw.calls.messages[1]
    expect(wa?.input.templateKey).toBe('new-access')
    expect(wa?.input.channel).toBe('whatsapp')
    expect(wa?.input.recipient).toEqual({ name: 'Ana', phone: '5511999998888' })
    expect(wa?.input.variables?.link).toBe(link)
    expect(wa?.idempotencyKey).toBe(`new-access-wa-${lead.id}`)
  })

  test('RECORRENTE em funil kids → kids-new-access leva à família no Família', async () => {
    const { repo } = createFakeRepo()
    const gw = createFakeGateway()
    const base = await registeredLead(repo, { isNew: false, userId: 'user-existing' })
    const lead = { ...base, funnel: 'kids/desafio-primeiro-jogo' }

    await makeSendWelcome({
      gateway: gw.gateway,
      communityUrl: COMMUNITY_URL,
      kidsCommunityUrl: 'http://localhost:3008',
      repo,
    })(lead)

    expect(gw.calls.passwordTokens).toHaveLength(0)
    expect(gw.calls.messages[0]?.input.templateKey).toBe('kids-new-access')
    expect(gw.calls.messages[0]?.input.variables?.link).toBe(
      `${COMMUNITY_URL}/login?next=%2Fminha-familia`,
    )
  })

  describe('curso para pais (a pessoa assiste, sem criança nem aparelho)', () => {
    // A área dos pais mora no Família (corte, fase 2): o Kids passado é ignorado e o link é a
    // entrada do Família com a volta ao curso.
    const KIDS_URL = 'http://localhost:3008'
    const familyCourse = (slug: string) =>
      `${COMMUNITY_URL}/login?next=${encodeURIComponent(`/cursos/${slug}`)}`
    const courseLink = familyCourse('como-ajudar-seu-filho-autista-nas-frustracoes')

    for (const isNew of [true, false]) {
      test(`comprador ${isNew ? 'NOVO' : 'RECORRENTE'} → parents-course-access com o curso, sem token de senha`, async () => {
        const { repo } = createFakeRepo()
        const gw = createFakeGateway()
        const base = await registeredLead(repo, { isNew })
        const lead = { ...base, funnel: 'kids/como-ajudar-seu-filho-autista-nas-frustracoes' }

        await makeSendWelcome({
          gateway: gw.gateway,
          communityUrl: COMMUNITY_URL,
          kidsCommunityUrl: KIDS_URL,
          repo,
        })(lead)

        // A entrada é pelo código do e-mail: nenhum link de senha é emitido.
        expect(gw.calls.passwordTokens).toHaveLength(0)
        expect(gw.calls.messages).toHaveLength(2)
        const [email, wa] = gw.calls.messages
        for (const message of [email, wa]) {
          expect(message?.input.templateKey).toBe('parents-course-access')
          expect(message?.input.variables).toEqual({
            nome: 'Ana',
            curso: 'Como ajudar seu filho autista a lidar com frustrações e evitar crises',
            link: courseLink,
          })
        }
        expect(email?.input.channel).toBe('email')
        expect(email?.idempotencyKey).toBe(`parents-course-access-${lead.id}`)
        expect(wa?.input.channel).toBe('whatsapp')
        expect(wa?.idempotencyKey).toBe(`parents-course-access-wa-${lead.id}`)
      })
    }

    test('o guia do vilão em aliado também leva ao próprio curso', async () => {
      const { repo } = createFakeRepo()
      const gw = createFakeGateway()
      const base = await registeredLead(repo)
      const lead = { ...base, funnel: 'kids/vilao-em-aliado' }

      await makeSendWelcome({
        gateway: gw.gateway,
        communityUrl: COMMUNITY_URL,
        kidsCommunityUrl: KIDS_URL,
        repo,
      })(lead)

      expect(gw.calls.messages[0]?.input.templateKey).toBe('parents-course-access')
      expect(gw.calls.messages[0]?.input.variables?.curso).toBe('Transformando o vilão em aliado')
      expect(gw.calls.messages[0]?.input.variables?.link).toBe(
        familyCourse('transformando-o-vilao-em-aliado'),
      )
    })

    test('Messaging sem a chave nova → new-access adulto com o mesmo link do curso', async () => {
      const { repo } = createFakeRepo()
      const gw = createFakeGateway()
      const sent: Array<{ templateKey: string; link?: string; key: string }> = []
      const gateway = {
        ...gw.gateway,
        sendMessage: async (input: SendMessageInput, idempotencyKey: string) => {
          sent.push({
            templateKey: input.templateKey,
            link: input.variables?.link,
            key: idempotencyKey,
          })
          if (input.templateKey === 'parents-course-access')
            return { status: 404, body: { error: { code: 'TEMPLATE_NOT_FOUND', message: 'x' } } }
          return { status: 202, body: { messageId: 'msg-1', status: 'QUEUED' } }
        },
      }
      const base = await registeredLead(repo)
      const lead = { ...base, funnel: 'kids/como-ajudar-seu-filho-autista-nas-frustracoes' }

      await makeSendWelcome({
        gateway,
        communityUrl: COMMUNITY_URL,
        kidsCommunityUrl: KIDS_URL,
        repo,
      })(lead)

      expect(sent.map((s) => s.templateKey)).toEqual([
        'parents-course-access',
        'new-access',
        'parents-course-access',
        'new-access',
      ])
      expect(new Set(sent.map((s) => s.link))).toEqual(new Set([courseLink]))
    })
  })

  describe('Messaging ainda sem a chave Kids (publicação fora de ordem)', () => {
    /** Gateway cujo Messaging só conhece as chaves antigas. */
    function legacyMessaging(
      gw: ReturnType<typeof createFakeGateway>,
      code = 'TEMPLATE_NOT_FOUND',
    ) {
      const sent: Array<{ templateKey: string; channel: string; link?: string; key: string }> = []
      const gateway = {
        ...gw.gateway,
        sendMessage: async (input: SendMessageInput, idempotencyKey: string) => {
          sent.push({
            templateKey: input.templateKey,
            channel: input.channel,
            link: input.variables?.link,
            key: idempotencyKey,
          })
          if (input.templateKey.startsWith('kids-'))
            return { status: 404, body: { error: { code, message: 'não encontrado' } } }
          return { status: 202, body: { messageId: 'msg-1', status: 'QUEUED' } }
        },
      }
      return { gateway, sent }
    }

    test('comprador NOVO cai em welcome com o MESMO link de senha e a mesma chave', async () => {
      const { repo } = createFakeRepo()
      const gw = createFakeGateway()
      const messaging = legacyMessaging(gw)
      const lead = { ...(await registeredLead(repo)), funnel: 'kids/comunidade-dos-criadores' }

      await makeSendWelcome({
        gateway: messaging.gateway,
        communityUrl: COMMUNITY_URL,
        kidsCommunityUrl: 'http://localhost:3008',
        repo,
      })(lead)

      const link = `${COMMUNITY_URL}/redefinir-senha?token=fake-pw-token`
      expect(gw.calls.passwordTokens).toHaveLength(1) // um token só, nos dois canais
      expect(messaging.sent).toEqual([
        { templateKey: 'kids-welcome', channel: 'email', link, key: `welcome-${lead.id}` },
        { templateKey: 'welcome', channel: 'email', link, key: `welcome-${lead.id}` },
        { templateKey: 'kids-welcome', channel: 'whatsapp', link, key: `welcome-wa-${lead.id}` },
        { templateKey: 'welcome', channel: 'whatsapp', link, key: `welcome-wa-${lead.id}` },
      ])
    })

    test('comprador RECORRENTE cai em new-access, ainda levando à família no Família', async () => {
      const { repo } = createFakeRepo()
      const gw = createFakeGateway()
      const messaging = legacyMessaging(gw)
      const base = await registeredLead(repo, { isNew: false, userId: 'user-existing' })
      const lead = { ...base, funnel: 'kids/comunidade-dos-criadores' }

      await makeSendWelcome({
        gateway: messaging.gateway,
        communityUrl: COMMUNITY_URL,
        kidsCommunityUrl: 'http://localhost:3008',
        repo,
      })(lead)

      expect(messaging.sent.map((m) => m.templateKey)).toEqual([
        'kids-new-access',
        'new-access',
        'kids-new-access',
        'new-access',
      ])
      expect(new Set(messaging.sent.map((m) => m.link))).toEqual(
        new Set([`${COMMUNITY_URL}/login?next=%2Fminha-familia`]),
      )
    })

    test('404 que não é TEMPLATE_NOT_FOUND não troca a chave', async () => {
      const { repo } = createFakeRepo()
      const gw = createFakeGateway()
      const messaging = legacyMessaging(gw, 'NOT_FOUND')
      const lead = { ...(await registeredLead(repo)), funnel: 'kids/comunidade-dos-criadores' }

      await makeSendWelcome({
        gateway: messaging.gateway,
        communityUrl: COMMUNITY_URL,
        kidsCommunityUrl: 'http://localhost:3008',
        repo,
      })(lead)

      expect(messaging.sent.map((m) => m.templateKey)).toEqual(['kids-welcome', 'kids-welcome'])
    })

    test('as chaves de reserva são as que existiam antes do acesso por aparelho', () => {
      expect(LEGACY_TEMPLATE_KEYS).toEqual({
        'kids-welcome': 'welcome',
        'kids-new-access': 'new-access',
      })
    })
  })

  test('RECORRENTE one-shot: 2ª execução não reenvia (claim por lead cobre os dois tipos)', async () => {
    const { repo, leads } = createFakeRepo()
    const gw = createFakeGateway()
    const lead = await registeredLead(repo, { isNew: false, userId: 'user-existing' })
    const send = makeSendWelcome({ gateway: gw.gateway, communityUrl: COMMUNITY_URL, repo })

    await send(lead)
    expect(gw.calls.messages).toHaveLength(2)
    expect(leads.get(lead.id)?.welcomeSentAt).not.toBeNull()

    const fresh = await repo.getLead(lead.id)
    if (fresh) await send(fresh)
    await send({ ...lead, welcomeSentAt: null }) // snapshot velho → claim atômico barra
    expect(gw.calls.messages).toHaveLength(2)
  })

  test('sem registro no IdP (buyer_is_new nulo) → não envia nada', async () => {
    const { repo } = createFakeRepo()
    const gw = createFakeGateway()
    const { id } = await repo.createLead()
    await repo.updateLead(id, { nome: 'Ana', email: 'ana@example.com' })
    await repo.setPayment(id, 'pay-x')
    await repo.markPaid(id, new Date())
    const lead = await repo.getLead(id)
    if (!lead) throw new Error('lead')

    await makeSendWelcome({ gateway: gw.gateway, communityUrl: COMMUNITY_URL, repo })(lead)
    expect(gw.calls.messages).toHaveLength(0)
    expect(gw.calls.passwordTokens).toHaveLength(0)
  })

  test('falha ao emitir o token → não envia e NÃO lança (best-effort)', async () => {
    const { repo } = createFakeRepo()
    const gw = createFakeGateway()
    gw.setPasswordTokenStatus(404)
    const lead = await registeredLead(repo)

    await makeSendWelcome({ gateway: gw.gateway, communityUrl: COMMUNITY_URL, repo })(lead)
    expect(gw.calls.messages).toHaveLength(0)
  })

  test('falha no messaging → NÃO lança e os DOIS canais são tentados (independentes)', async () => {
    const { repo } = createFakeRepo()
    const gw = createFakeGateway()
    gw.setSendMessageStatus(502)
    const lead = await registeredLead(repo)

    // Não deve lançar; a falha do e-mail NÃO impede a tentativa do WhatsApp.
    await makeSendWelcome({ gateway: gw.gateway, communityUrl: COMMUNITY_URL, repo })(lead)
    expect(gw.calls.messages).toHaveLength(2)
    expect(gw.calls.messages.map((m) => m.input.channel)).toEqual(['email', 'whatsapp'])
  })

  test('gateway lançando exceção → NÃO propaga', async () => {
    const { repo } = createFakeRepo()
    const gw = createFakeGateway()
    const lead = await registeredLead(repo)
    const broken = {
      ...gw.gateway,
      createPasswordToken: async () => {
        throw new Error('rede caiu')
      },
    }
    await makeSendWelcome({ gateway: broken, communityUrl: COMMUNITY_URL, repo })(lead)
    expect(gw.calls.messages).toHaveLength(0)
  })

  test('ONE-SHOT: 2ª execução (webhook × polling) NÃO re-emite token nem reenvia', async () => {
    // O auth CONSOME os tokens pendentes ao emitir um novo (1 vivo/usuário) e o
    // messaging deduplica o reenvio → sem o claim, a 2ª execução invalidava o
    // token do e-mail JÁ entregue (link morto). Regressão do full review 06/2026.
    const { repo, leads } = createFakeRepo()
    const gw = createFakeGateway()
    const lead = await registeredLead(repo)
    const send = makeSendWelcome({ gateway: gw.gateway, communityUrl: COMMUNITY_URL, repo })

    await send(lead)
    expect(gw.calls.passwordTokens).toHaveLength(1)
    expect(leads.get(lead.id)?.welcomeSentAt).not.toBeNull()

    // 2ª execução com o lead FRESCO (welcome_sent_at já gravado — guard barato)
    // e com um SNAPSHOT VELHO sem o marcador (corrida: o claim atômico barra).
    const fresh = await repo.getLead(lead.id)
    if (fresh) await send(fresh)
    await send({ ...lead, welcomeSentAt: null })
    expect(gw.calls.passwordTokens).toHaveLength(1)
    expect(gw.calls.messages).toHaveLength(2) // só os 2 canais da 1ª execução
  })

  test('falha na emissão do token LIBERA o claim → retry futuro consegue enviar', async () => {
    const { repo, leads } = createFakeRepo()
    const gw = createFakeGateway()
    gw.setPasswordTokenStatus(404)
    const lead = await registeredLead(repo)
    const send = makeSendWelcome({ gateway: gw.gateway, communityUrl: COMMUNITY_URL, repo })

    await send(lead)
    expect(gw.calls.messages).toHaveLength(0)
    // NADA foi emitido → claim liberado p/ o próximo caminho (reentrega/poll).
    expect(leads.get(lead.id)?.welcomeSentAt).toBeNull()

    gw.setPasswordTokenStatus(201)
    const fresh = await repo.getLead(lead.id)
    if (fresh) await send(fresh)
    expect(gw.calls.messages).toHaveLength(2)
    expect(leads.get(lead.id)?.welcomeSentAt).not.toBeNull()
  })

  test('falha no ENVIO não libera o claim (token já emitido — re-emitir mataria o link)', async () => {
    const { repo, leads } = createFakeRepo()
    const gw = createFakeGateway()
    gw.setSendMessageStatus(502)
    const lead = await registeredLead(repo)
    const send = makeSendWelcome({ gateway: gw.gateway, communityUrl: COMMUNITY_URL, repo })

    await send(lead)
    expect(gw.calls.passwordTokens).toHaveLength(1)
    expect(leads.get(lead.id)?.welcomeSentAt).not.toBeNull()

    const fresh = await repo.getLead(lead.id)
    if (fresh) await send(fresh)
    expect(gw.calls.passwordTokens).toHaveLength(1) // nenhum token novo
  })

  test('sendMessage lançando exceção no e-mail → WhatsApp ainda é tentado', async () => {
    const { repo } = createFakeRepo()
    const gw = createFakeGateway()
    const lead = await registeredLead(repo)
    let calls = 0
    const channels: string[] = []
    const flaky = {
      ...gw.gateway,
      sendMessage: async (input: { channel: string }) => {
        calls += 1
        channels.push(input.channel)
        if (input.channel === 'email') throw new Error('rede caiu')
        return { status: 202 as const, body: { messageId: 'msg-1', status: 'QUEUED' } }
      },
    }
    await makeSendWelcome({ gateway: flaky, communityUrl: COMMUNITY_URL, repo })(lead)
    expect(calls).toBe(2)
    expect(channels).toEqual(['email', 'whatsapp'])
  })
})

describe('toWhatsAppPhone (BR → formato internacional da Evolution)', () => {
  test('celular com máscara (11 dígitos) → 55 + dígitos', () => {
    expect(toWhatsAppPhone('(11) 99999-8888')).toBe('5511999998888')
  })

  test('fixo (10 dígitos) → 55 + dígitos', () => {
    expect(toWhatsAppPhone('1133334444')).toBe('551133334444')
  })

  test('já com DDI 55 → mantém', () => {
    expect(toWhatsAppPhone('+55 11 99999-8888')).toBe('5511999998888')
    expect(toWhatsAppPhone('551133334444')).toBe('551133334444')
  })

  test('vazio/curto/estranho → null (não envia)', () => {
    expect(toWhatsAppPhone(null)).toBeNull()
    expect(toWhatsAppPhone('')).toBeNull()
    expect(toWhatsAppPhone('99999')).toBeNull()
    expect(toWhatsAppPhone('123456789012345')).toBeNull() // 15 dígitos, não-BR
  })
})

test('staging só envia após a matrícula e preserva aula no e-mail e grade no WhatsApp', async () => {
  const old = process.env.RAILWAY_ENVIRONMENT_NAME
  process.env.RAILWAY_ENVIRONMENT_NAME = 'staging'
  try {
    for (const [path, slug] of [
      ['vilao-em-aliado', 'transformando-o-vilao-em-aliado'],
      [
        'como-ajudar-seu-filho-autista-nas-frustracoes',
        'como-ajudar-seu-filho-autista-nas-frustracoes',
      ],
    ] as const) {
      const { repo } = createFakeRepo()
      const gw = createFakeGateway()
      const lead = { ...(await registeredLead(repo)), funnel: 'kids/' + path }
      const notify = makeSendWelcome({ gateway: gw.gateway, communityUrl: COMMUNITY_URL, repo })
      await notify(lead)
      expect(gw.calls.messages).toHaveLength(0)
      await repo.setMembersGranted(lead.id, new Date())
      await notify(lead)
      await notify(lead)
      expect(gw.calls.messages).toHaveLength(2)
      const [email, wa] = gw.calls.messages
      expect(email?.input.templateKey).toBe('parents-course-start')
      expect(email?.input.variables?.link).toEndWith(
        encodeURIComponent('/cursos/' + slug + '/comecar'),
      )
      expect(wa?.input.variables?.link).toEndWith(encodeURIComponent('/cursos/' + slug))
    }
  } finally {
    if (old === undefined) delete process.env.RAILWAY_ENVIRONMENT_NAME
    else process.env.RAILWAY_ENVIRONMENT_NAME = old
  }
})
