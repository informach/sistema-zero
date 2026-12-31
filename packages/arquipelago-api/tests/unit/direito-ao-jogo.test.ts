import { describe, expect, test } from 'bun:test'
import type { AccessDecision } from '@sistemazero/core/access-rights'
import { DireitoAoJogo, type LeitorDoDireito } from '../../src/application/direito-ao-jogo'
import type { Jogador, Responsavel } from '../../src/domain/jogador'

const PERFIL = '11111111-1111-4111-8111-111111111111'
const CONTA = '22222222-2222-4222-8222-222222222222'
const SESSAO = '33333333-3333-4333-8333-333333333333'
const OUTRO = '44444444-4444-4444-8444-444444444444'
const crianca: Jogador = {
  id: PERFIL,
  publico: 'kids',
  contaId: CONTA,
  equipe: false,
  somenteLeitura: false,
  sessaoId: SESSAO,
}
const responsavel: Responsavel = {
  contaId: CONTA,
  equipe: false,
  somenteLeitura: false,
  sessaoId: SESSAO,
}

function liberado(ate: number): AccessDecision {
  return {
    status: 'allowed',
    authority: 'license',
    sourceGrantIds: ['55555555-5555-4555-8555-555555555555'],
    actions: ['execute'],
    validUntil: new Date(ate).toISOString(),
    authorizationVersion: 1,
  }
}

function leitor(
  responder: () => Promise<AccessDecision>,
  chamadas: unknown[] = [],
): LeitorDoDireito {
  return {
    lerDireito: async (ator) => {
      chamadas.push(ator)
      return responder()
    },
    lerCobertura: async (_responsavel, perfis) => ({
      profiles: perfis.map((profileId) =>
        profileId === PERFIL
          ? { state: 'covered', profileId, sourceGrantIds: [profileId], validUntil: null }
          : { state: 'not_authorized', profileId },
      ),
    }),
    lerCasasCobertas: async (perfis) => perfis.filter((id) => id === PERFIL),
  }
}

describe('direito positivo ao jogo (P1-03)', () => {
  test('cobertura indisponível de um perfil não vira ausência de licença nem lista parcial', async () => {
    const source: LeitorDoDireito = {
      ...leitor(async () => liberado(0)),
      lerCobertura: async () => ({
        profiles: [
          { state: 'covered', profileId: PERFIL, sourceGrantIds: [PERFIL], validUntil: null },
          { state: 'unavailable', profileId: OUTRO },
        ],
      }),
    }
    expect(
      await new DireitoAoJogo({ leitor: source }).daFamilia(responsavel, [PERFIL, OUTRO]),
    ).toBeNull()
  })
  test('a sessão da criança vai ao Members com conta, perfil e sessão; liberado só com fonte', async () => {
    let agora = 1_000_000
    const chamadas: unknown[] = []
    const direito = new DireitoAoJogo({
      leitor: leitor(async () => liberado(agora + 2_000), chamadas),
      agora: () => agora,
    })
    expect((await direito.comDireito(crianca)).direito).toBe('liberado')
    expect(chamadas).toEqual([{ userId: CONTA, profileId: PERFIL, sessionId: SESSAO }])
    agora += 1_000
    await direito.comDireito(crianca)
    expect(chamadas).toHaveLength(1)
    agora += 1_500
    await direito.comDireito(crianca)
    expect(chamadas).toHaveLength(2)
  })

  for (const [prazo, latencia] of [
    [100, 100],
    [10_000, 2_000],
  ] as const) {
    test(`resposta perde a validade durante o transporte (${prazo}/${latencia}) e não entra no cache`, async () => {
      let agora = 1_000_000
      let chamadas = 0
      const direito = new DireitoAoJogo({
        leitor: leitor(async () => {
          chamadas += 1
          const decisao = liberado(agora + prazo)
          agora += latencia
          return decisao
        }),
        agora: () => agora,
      })
      expect((await direito.comDireito(crianca)).direito).toBe('indisponivel')
      expect((await direito.comDireito(crianca)).direito).toBe('indisponivel')
      expect(chamadas).toBe(2)
    })
  }

  test('um relógio que recua durante a retomada não ressuscita a autorização anterior do cache', async () => {
    let agora = 1_000
    let chamadas = 0
    const direito = new DireitoAoJogo({
      leitor: leitor(async () => {
        chamadas += 1
        if (chamadas === 1) return liberado(3_000)
        if (chamadas === 2) {
          agora = 2_000
          return liberado(5_000)
        }
        return { status: 'denied', reason: 'not_covered' }
      }),
      agora: () => agora,
    })
    expect((await direito.comDireito(crianca)).direito).toBe('liberado')
    agora = 3_100
    expect((await direito.comDireito(crianca)).direito).toBe('indisponivel')
    expect((await direito.comDireito(crianca)).direito).toBe('negado')
    expect(chamadas).toBe(3)
  })

  test('negado fecha; indisponível, sem Members ou sem sessão nunca libera', async () => {
    const negado = new DireitoAoJogo({
      leitor: leitor(async () => ({ status: 'denied', reason: 'not_covered' })),
    })
    expect((await negado.comDireito(crianca)).direito).toBe('negado')
    const fora = new DireitoAoJogo({
      leitor: leitor(async () => {
        throw new Error('fora do ar')
      }),
    })
    expect((await fora.comDireito(crianca)).direito).toBe('indisponivel')
    const temporario = new DireitoAoJogo({
      leitor: leitor(async () => ({
        status: 'temporarily_unavailable',
        reason: 'identity_unavailable',
        retryAfterSeconds: 2,
      })),
    })
    expect((await temporario.comDireito(crianca)).direito).toBe('indisponivel')
    expect((await new DireitoAoJogo({ leitor: null }).comDireito(crianca)).direito).toBe(
      'indisponivel',
    )
    // Sem sessão do Kids não há como provar de novo: indisponível (entrar de novo), sem chamar o Members.
    expect((await negado.comDireito({ ...crianca, sessaoId: null })).direito).toBe('indisponivel')
  })

  test('equipe e público adulto não são consultados', async () => {
    const chamadas: unknown[] = []
    const direito = new DireitoAoJogo({ leitor: leitor(async () => liberado(0), chamadas) })
    expect((await direito.comDireito({ ...crianca, equipe: true })).direito).toBeUndefined()
    expect(
      (await direito.comDireito({ ...crianca, publico: 'adulto', contaId: null })).direito,
    ).toBeUndefined()
    expect(chamadas).toEqual([])
  })

  test('cobertura do responsável por perfil e casas cobertas; falha não mostra nada', async () => {
    const direito = new DireitoAoJogo({ leitor: leitor(async () => liberado(0)) })
    expect([...((await direito.daFamilia(responsavel, [PERFIL, OUTRO])) ?? [])]).toEqual([PERFIL])
    expect(await direito.daFamilia({ ...responsavel, sessaoId: null }, [PERFIL])).toBeNull()
    expect([...((await direito.casasCobertas([PERFIL, OUTRO])) ?? [])]).toEqual([PERFIL])
    const semMembers = new DireitoAoJogo({ leitor: null })
    expect(await semMembers.daFamilia(responsavel, [PERFIL])).toBeNull()
    expect(await semMembers.casasCobertas([PERFIL])).toBeNull()
    expect([
      ...((await semMembers.daFamilia({ ...responsavel, equipe: true }, [PERFIL])) ?? []),
    ]).toEqual([PERFIL])
  })
})

describe('o perfil é da família do responsável (16/12/2026, permissões por criança)', () => {
  test('coberto ou não é da família; not_authorized não é; indisponível nunca vale como sim', async () => {
    const direito = new DireitoAoJogo({ leitor: leitor(async () => liberado(0)) })
    expect(await direito.daConta(responsavel, PERFIL)).toBe(true)
    expect(await direito.daConta(responsavel, OUTRO)).toBe(false)
    const naoCoberto = new DireitoAoJogo({
      leitor: {
        ...leitor(async () => liberado(0)),
        lerCobertura: async () => ({ profiles: [{ state: 'not_covered', profileId: OUTRO }] }),
      },
    })
    expect(await naoCoberto.daConta(responsavel, OUTRO)).toBe(true)
    const fora = new DireitoAoJogo({
      leitor: {
        ...leitor(async () => liberado(0)),
        lerCobertura: async () => {
          throw new Error('fora do ar')
        },
      },
    })
    expect(await fora.daConta(responsavel, PERFIL)).toBeNull()
    expect(await direito.daConta({ ...responsavel, sessaoId: null }, PERFIL)).toBeNull()
    expect(await new DireitoAoJogo({ leitor: null }).daConta(responsavel, PERFIL)).toBeNull()
  })
})

test('abertura simultânea compartilha só a consulta da mesma conta, perfil e sessão', async () => {
  const chamadas: unknown[] = []
  const direito = new DireitoAoJogo({
    agora: () => 1000,
    leitor: leitor(async () => liberado(3000), chamadas),
  })
  const respostas = await Promise.all([
    direito.comDireito(crianca),
    direito.comDireito({ ...crianca, somenteLeitura: true }),
    direito.comDireito({ ...crianca, contaId: OUTRO }),
    direito.comDireito({ ...crianca, id: OUTRO }),
    direito.comDireito({ ...crianca, sessaoId: OUTRO }),
  ])
  expect(chamadas).toHaveLength(4)
  expect(respostas.every((r) => r.direito === 'liberado')).toBe(true)
  expect(respostas[1]?.somenteLeitura).toBe(true)
})

test('consulta compartilhada que falha não deixa permissão nem prende nova tentativa', async () => {
  let chamadas = 0
  const direito = new DireitoAoJogo({
    agora: () => 1000,
    leitor: leitor(async () => {
      if (++chamadas === 1) throw Error('indisponível')
      return { status: 'denied', reason: 'not_covered' }
    }),
  })
  const lote = await Promise.all([direito.comDireito(crianca), direito.comDireito(crianca)])
  expect(lote.map((r) => r.direito)).toEqual(['indisponivel', 'indisponivel'])
  expect((await direito.comDireito(crianca)).direito).toBe('negado')
  expect(chamadas).toBe(2)
})
