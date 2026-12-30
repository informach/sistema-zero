import { describe, expect, test } from 'bun:test'
import { GUARDIAN_INVITATION_MAX_PROFILES } from '@sistemazero/core/family-identity/guardian-management'
import {
  comandoDoConvite,
  diaPorExtenso,
  PERMISSOES_DA_GRADE,
  permissoesEmComum,
} from '../src/lib/convite-de-adulto'
import { permissoesDaGuarda } from '../src/lib/crianca-data'
import { FALHOU, lido } from '../src/lib/home-data'
import {
  autoriaDaSugestao,
  etiquetasDaCrianca,
  fraseDoAdulto,
  ladrilhosDaCrianca,
  linhaDaVaga,
  lugaresDosAdultos,
  minutosCurtos,
  tituloDaFamilia,
} from '../src/lib/minha-familia'
import {
  ADULTOS,
  aparelho,
  DECISOES,
  LUA_GUARDADA,
  SOFIA,
  sofia,
  THEO,
  theo,
} from './fixtures/minha-familia-exemplo'

// As regras puras da visão geral de Minha família e do convite (Mesa da família, lote 3).

const NOW = Date.parse('2026-12-15T17:30:00.000Z')

describe('as etiquetas do cartão da criança', () => {
  test('sem aparelho, limite, pedido do Mural e escola, cada um com o seu tom', () => {
    const etiquetas = etiquetasDaCrianca(
      theo({ escola: { institutionName: 'Escola Azul' } as never }),
      lido(DECISOES),
      NOW,
    )
    expect(etiquetas).toEqual([
      { texto: 'Sem aparelho autorizado', tom: 'atencao' },
      { texto: 'Limite de 1 h 30 por dia', tom: 'marinho' },
      { texto: 'Pedido no Mural', tom: 'estrela' },
      { texto: 'Também na escola', tom: 'ok' },
    ])
  })

  test('acesso vencendo, vencido e aparelhos valendo', () => {
    const vencendo = etiquetasDaCrianca(
      sofia({ aparelhos: lido([aparelho(SOFIA, 'Tablet da sala', 3, NOW)]) }),
      lido(DECISOES),
      NOW,
    )
    expect(vencendo[0]?.texto).toMatch(/^Autorização do aparelho termina em 18 de dez/)
    expect(vencendo[0]?.tom).toBe('atencao')
    expect(vencendo.some((item) => item.texto === 'Autorização para rever')).toBe(true)
    const vencido = etiquetasDaCrianca(
      sofia({ aparelhos: lido([aparelho(SOFIA, 'Tablet', -2, NOW)]) }),
      lido([]),
      NOW,
    )
    expect(vencido[0]).toEqual({ texto: 'Autorização do aparelho vencida', tom: 'erro' })
    const dois = etiquetasDaCrianca(
      theo({
        aparelhos: lido([aparelho(THEO, 'A', 40, NOW), aparelho(THEO, 'B', 50, NOW)]),
        limite: lido(null),
      }),
      lido([]),
      NOW,
    )
    expect(dois.map((item) => item.texto)).toEqual(['2 aparelhos autorizados', 'Sem limite diário'])
  })

  test('o cartão de uma autorização antiga muda no início da última semana e no vencimento', () => {
    const tablet = aparelho(SOFIA, 'Tablet da sala', 7, NOW)
    const perfil = sofia({ aparelhos: lido([tablet]) })
    const etiqueta = (agora: number) => etiquetasDaCrianca(perfil, lido([]), agora)[0]
    expect(etiqueta(NOW - 1)).toEqual({ texto: '1 aparelho autorizado', tom: 'ok' })
    expect(etiqueta(NOW)?.tom).toBe('atencao')
    const fim = Date.parse(tablet.expiresAt)
    expect(etiqueta(fim - 1)?.tom).toBe('atencao')
    expect(etiqueta(fim)).toEqual({ texto: 'Autorização do aparelho vencida', tom: 'erro' })
  })

  test('a leitura que falhou não vira etiqueta, e a entrada em preparação aparece', () => {
    const etiquetas = etiquetasDaCrianca(
      theo({ aparelhos: FALHOU, limite: FALHOU, pendente: true }),
      FALHOU,
      NOW,
    )
    expect(etiquetas).toEqual([{ texto: 'Entrada em preparação', tom: 'azul' }])
  })
})

describe('os ladrilhos das abas', () => {
  test('quem tem tudo vê as quatro abas e Permissões diz quantas mudaram', () => {
    expect(ladrilhosDaCrianca(sofia(), lido(DECISOES))).toEqual([
      { aba: 'semana', titulo: 'Semana', apoio: 'Atividades e descobertas' },
      { aba: 'criacoes', titulo: 'Criações', apoio: 'Desenhos, jogos, ideias, modelos e músicas' },
      { aba: 'autorizacoes', titulo: 'Permissões', apoio: '1 autorização para rever' },
      { aba: 'perfil', titulo: 'Perfil', apoio: 'Nome, apelido, faixa' },
    ])
    const emDia = ladrilhosDaCrianca(theo(), lido([]))
    expect(emDia.find((item) => item.aba === 'autorizacoes')?.apoio).toBe(
      'Tempo, aparelhos e autorizações',
    )
    // Sem ler as decisões, a tela não diz "em dia".
    const falhou = ladrilhosDaCrianca(theo(), FALHOU)
    expect(falhou.find((item) => item.aba === 'autorizacoes')?.apoio).toBe(
      'Tempo, aparelhos e autorizações',
    )
  })

  test('quem só acompanha a semana não ganha ladrilho que daria numa aba recusada', () => {
    const ladrilhos = ladrilhosDaCrianca(
      theo({ permissoes: permissoesDaGuarda(LUA_GUARDADA), formato: 'guarda' }),
      lido([]),
    )
    expect(ladrilhos.map((item) => item.aba).includes('limites')).toBe(false)
    expect(ladrilhos.map((item) => item.aba).includes('autorizacoes')).toBe(false)
    expect(ladrilhos[0]?.aba).toBe('semana')
  })
})

describe('a linha "Adicionar uma criança"', () => {
  test('o preço é o real da criança extra, e a falha pede para tentar de novo', () => {
    const cheia = linhaDaVaga({
      kind: 'plano',
      allowance: { kind: 'limited', maxProfiles: 2 },
      usados: 2,
    })
    expect(cheia.texto).toBe(
      'Seu plano tem 2 perfis. Você usa 2. Uma criança a mais custa R$ 49,90 por mês ou R$ 539 por 12 meses.',
    )
    expect(cheia.temVaga).toBe(false)
    const cabe = linhaDaVaga({
      kind: 'plano',
      allowance: { kind: 'limited', maxProfiles: 2 },
      usados: 1,
    })
    expect(
      linhaDaVaga({ kind: 'plano', allowance: { kind: 'limited', maxProfiles: 4 }, usados: 1 })
        .texto,
    ).toContain('Ainda cabem mais 3 crianças.')
    expect(cabe.texto).toBe('Seu plano tem 2 perfis. Você usa 1. Ainda cabe mais uma criança.')
    expect(
      linhaDaVaga({ kind: 'plano', allowance: { kind: 'unavailable' }, usados: 0 }).falhou,
    ).toBe(true)
    expect(linhaDaVaga({ kind: 'plano', allowance: { kind: 'unlimited' }, usados: 4 }).texto).toBe(
      'Seu acesso tem perfis ilimitados.',
    )
    expect(linhaDaVaga({ kind: 'cadastro' }).texto.startsWith('Confira no cadastro')).toBe(true)
  })
})

describe('os adultos da casa', () => {
  test('a frase de cada adulto e o lugar do segundo adulto', () => {
    const [voce, rafael] = ADULTOS
    if (!voce || !rafael) throw new Error('Exemplo incompleto.')
    expect(fraseDoAdulto(voce)).toBe(
      'Responsável principal de Theo e Sofia. Gerencia o perfil e as permissões.',
    )
    expect(fraseDoAdulto(rafael)).toBe(
      'Acompanha Theo e Sofia. Pode ver a semana e organizar atividades e aparelhos. Não decide autorizações.',
    )
    expect(
      fraseDoAdulto({
        ...rafael,
        criancas: rafael.criancas.map((item, indice) =>
          indice ? { ...item, permissions: ['read_progress'] as const } : item,
        ),
      }),
    ).toBe('Acompanha Theo e Sofia, com permissões diferentes para cada criança.')
    expect(
      fraseDoAdulto({
        ...rafael,
        criancas: rafael.criancas.map((item) => ({ ...item, state: 'revoked' as const })),
      }),
    ).toBe('O acesso foi encerrado.')
    expect(lugaresDosAdultos(ADULTOS)).toBe(
      'O plano tem lugar para dois adultos. Os dois estão ocupados.',
    )
    expect(lugaresDosAdultos([voce])).toBe(
      'O plano tem lugar para dois adultos. Ainda dá para convidar mais um.',
    )
  })
})

test('o título, os minutos e a autoria da sugestão', () => {
  expect(tituloDaFamilia([{ name: 'Theo' }, { name: 'Sofia' }])).toBe(
    'Theo, Sofia e os adultos da casa',
  )
  expect(tituloDaFamilia([{ name: 'Theo' }])).toBe('Theo e os adultos da casa')
  expect(tituloDaFamilia([])).toBe('Minha família')
  expect([45, 60, 90].map(minutosCurtos)).toEqual(['45 min', '1 h', '1 h 30'])
  expect(autoriaDaSugestao({ mine: true })).toBe('Sugerida por você')
  expect(autoriaDaSugestao({ mine: false, suggestedByName: 'Rafael' })).toBe('Sugerida por Rafael')
  expect(autoriaDaSugestao({ mine: false, suggestedByName: null })).toBe(
    'Sugerida por outro adulto',
  )
})

describe('o convite de outro adulto', () => {
  const base = {
    recipientEmail: ' Rafael@Exemplo.com ',
    permissions: ['read_progress'] as const,
    requestId: '99999999-aaaa-4999-8999-999999999999',
  }
  test('uma criança vai como profileId, e pode trocar o link', () => {
    const replaces = { invitationId: '88888888-aaaa-4888-8888-888888888888', expectedVersion: 2 }
    expect(comandoDoConvite({ ...base, profileIds: [THEO], replaces })).toEqual({
      profileId: THEO,
      recipientEmail: 'rafael@exemplo.com',
      permissions: ['read_progress'],
      requestId: base.requestId,
      replaces,
    })
  })

  test('várias crianças vão num link só (profileIds), sem trocar link', () => {
    const comando = comandoDoConvite({
      ...base,
      profileIds: [THEO, SOFIA],
      replaces: { invitationId: '88888888-aaaa-4888-8888-888888888888', expectedVersion: 2 },
    })
    expect(comando?.profileIds).toEqual([THEO, SOFIA])
    expect(comando?.profileId).toBeUndefined()
    expect(comando?.replaces).toBeNull()
  })

  test('o pedido fora do contrato não sai da tela', () => {
    expect(comandoDoConvite({ ...base, profileIds: [], replaces: null })).toBeNull()
    expect(
      comandoDoConvite({
        ...base,
        recipientEmail: 'sem-arroba',
        profileIds: [THEO],
        replaces: null,
      }),
    ).toBeNull()
    const muitas = Array.from(
      { length: GUARDIAN_INVITATION_MAX_PROFILES + 1 },
      (_, indice) => `99999999-aaaa-4999-8999-${String(indice).padStart(12, '0')}`,
    )
    expect(comandoDoConvite({ ...base, profileIds: muitas, replaces: null })).toBeNull()
  })

  test('só oferece as permissões que quem convida tem em todas as crianças', () => {
    expect(
      permissoesEmComum([
        ['read_progress', 'communicate', 'manage_consents'],
        ['read_progress', 'manage_consents'],
      ]),
    ).toEqual(['read_progress', 'manage_consents'])
    expect(permissoesEmComum([])).toEqual([])
    expect(PERMISSOES_DA_GRADE.map((item) => item.rotulo)).toEqual([
      'Ver o que aprende e cria',
      'Conversar sobre as atividades',
      'Organizar atividades e aparelhos',
      'Decidir autorizações',
    ])
    const agora = new Date('2026-12-15T17:30:00.000Z')
    expect(diaPorExtenso('2026-12-10T15:00:00.000Z', agora)).toBe('10 de dezembro')
    expect(diaPorExtenso('2025-12-10T15:00:00.000Z', agora)).toBe('10 de dezembro de 2025')
  })
})
