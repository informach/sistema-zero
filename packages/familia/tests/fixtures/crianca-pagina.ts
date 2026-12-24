import type { ParentConsentOverview, ParentConsentReview } from '@sistemazero/core/consents'
import type { GuardedProfileSummary } from '@sistemazero/core/family-identity'
import type { ParentDashboard } from '@sistemazero/core/family-identity/parent-dashboard'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import type { ChildUsageView } from '@sistemazero/core/usage-time'
import type { StudyGrantView } from '@sistemazero/member-shell/lib/study-access'
import { parentDashboardFixture } from '../../../core/tests/fixtures/parent-dashboard'
import type { ChildTab } from '../../src/app/(app)/minha-familia/parent-routes'
import {
  abasPermitidas,
  type CriancaPagina,
  type CriancaPermissoes,
  permissoesDaGuarda,
  TODAS_AS_PERMISSOES,
} from '../../src/lib/crianca-data'
import { lido } from '../../src/lib/home-data'
import type { ProfileView } from '../../src/lib/types'

/**
 * A página da criança como `readChildPage` entrega (Mesa da família, lote 3), com os nomes e os
 * números das pranchas CriancaSemana, CriancaLimites, CriancaAutorizacoes e CriancaPerfil. Serve
 * aos testes de componente e à prova de navegador (`mesa-crianca-browser`). Só exemplo.
 */
export const THEO = '44444444-aaaa-4444-8444-444444444444'
export const CONTA = '66666666-aaaa-4666-8666-666666666666'
export const PEDIDO = '88888888-aaaa-4888-8888-888888888888'
export const HOJE = '2026-12-15'
// Terça, 15 de dezembro, 14h30 em São Paulo.
export const AGORA = new Date('2026-12-15T17:30:00.000Z')
const DIA = 86_400_000
export const antes = (dias: number, horas = 0) =>
  new Date(AGORA.getTime() - dias * DIA - horas * 3_600_000).toISOString()
const depois = (dias: number) => new Date(AGORA.getTime() + dias * DIA).toISOString()

const POLITICA = 'a1a1a1a1-0000-4000-8000-00000000000a'
const POLITICA_ANTIGA = 'a1a1a1a1-0000-4000-8000-00000000000b'
const OFICINA = 'b2b2b2b2-0000-4000-8000-000000000001'
const SHA = 'a'.repeat(64)

export const theoPerfil: ProfileView = {
  id: THEO,
  name: 'Theo',
  fullName: 'Theo Almeida Prado',
  publicNickname: 'Theo Veloz',
  avatarUrl: null,
  whatsapp: null,
  birthDate: '2018-05-20',
  publicProfileEnabled: false,
  identityConfirmed: true,
  sortOrder: 0,
} as ProfileView

export function painelDoTheo(): ParentDashboard {
  const base = parentDashboardFixture(THEO)
  return {
    ...base,
    tracks: {
      state: 'read',
      items: [
        {
          id: '7d1f0c2a-5b3e-4c8d-9a6f-2e4b8c1d3f50',
          name: 'Criação de Jogos · Explorador',
          areaSlug: 'criacao-de-jogos',
          ageBand: 'explorador',
          done: 3,
          total: 10,
          next: 'Cadê Todo Mundo?',
        },
      ],
      challenges: { band: 'explorador', done: 0, total: 2 },
    },
    counts: { badges: 4, coursesInProgress: 1, coursesCompleted: 2, submissions: 5 },
    week: {
      xpEarned: 90,
      lessonsCompleted: 3,
      quizzesPassed: 1,
      badgesUnlocked: 1,
      submissionsSubmitted: 1,
    },
    skills: {
      week: [
        { skill: 'testar', count: 3 },
        { skill: 'planejar', count: 1 },
        { skill: 'passos', count: 2 },
      ],
      month: [],
      highlight: null,
    },
  } as unknown as ParentDashboard
}

/** 54 min hoje, em 4 dos 7 dias. */
export function usoDoTheo(): ChildUsageView {
  const minutos = [0, 35, 0, 48, 0, 62, 54]
  const days = minutos.map((m, i) => ({
    day: new Date(AGORA.getTime() - (6 - i) * DIA).toISOString().slice(0, 10),
    seconds: m * 60,
  }))
  return {
    todaySeconds: 54 * 60,
    days,
    weekSeconds: minutos.reduce((a, b) => a + b, 0) * 60,
    activeDays: minutos.filter((m) => m > 0).length,
  }
}

function nota(
  kind: string,
  text: string | null,
  lessonTitle: string,
  dias: number,
  extra: Record<string, unknown> = {},
) {
  return {
    lessonId: `99999999-aaaa-4999-8999-99999999999${dias}`,
    lessonTitle,
    courseTitle: 'Cadê Todo Mundo?',
    sectionTitle: null,
    kind,
    text,
    spoken: false,
    updatedAt: antes(dias),
    drawing: null,
    ...extra,
  } as never
}

export function aparelhosDoTheo(): StudyGrantView[] {
  return [
    {
      id: 'c3c3c3c3-0000-4000-8000-000000000001',
      profileId: THEO,
      label: 'Notebook da sala',
      createdAt: antes(40),
      expiresAt: depois(50),
      revokedAt: null,
      lastUsedAt: antes(0, 3),
    } as StudyGrantView,
    {
      id: 'c3c3c3c3-0000-4000-8000-000000000002',
      profileId: THEO,
      label: 'Tablet da vó',
      createdAt: antes(120),
      expiresAt: antes(6),
      revokedAt: null,
      lastUsedAt: antes(9),
    } as StudyGrantView,
  ]
}

function linha(
  purpose: ParentConsentOverview['items'][number]['purpose'],
  purposeLabel: string,
  state: 'allowed' | 'denied' | 'pending',
  extra: Partial<ParentConsentOverview['items'][number]> = {},
): ParentConsentOverview['items'][number] {
  const reason = {
    allowed: 'current_consent',
    denied: 'negative_decision',
    pending: 'missing_consent',
  }[state] as 'current_consent'
  const decision = state === 'allowed' ? 'allow' : state === 'denied' ? 'deny' : null
  return {
    purpose,
    purposeLabel,
    context: { kind: 'platform' },
    contextName: null,
    state,
    effective: { state, reason },
    policy: { id: POLITICA, policyVersion: '2', textVersion: '2', publishedAt: antes(3) },
    lastDecision: decision
      ? {
          decision,
          decidedAt: antes(30),
          decidedBy: 'you',
          policyVersion: '2',
          textVersion: '2',
        }
      : null,
    ownDecision: decision
      ? {
          id: 'd4d4d4d4-0000-4000-8000-000000000001',
          decision,
          sequence: 1,
          policyId: POLITICA,
          policyVersion: '2',
          textVersion: '2',
          createdAt: antes(30),
        }
      : null,
    versionChanged: false,
    blockedByGeneralDecision: false,
    ...extra,
  } as ParentConsentOverview['items'][number]
}

export function autorizacoesDoTheo(): ParentConsentOverview {
  return {
    profileId: THEO,
    items: [
      linha('social_publication', 'Publicar no Mural dos Criadores', 'pending', {
        lastDecision: {
          decision: 'allow',
          decidedAt: antes(60),
          decidedBy: 'you',
          policyVersion: '1',
          textVersion: '1',
        },
        ownDecision: {
          id: 'd4d4d4d4-0000-4000-8000-000000000002',
          decision: 'allow',
          sequence: 1,
          policyId: POLITICA_ANTIGA,
          policyVersion: '1',
          textVersion: '1',
          createdAt: antes(60),
        },
        versionChanged: true,
      }),
      linha('conversational_ai', 'Conversar com o Zappy', 'allowed'),
      linha('voice_messages', 'Mandar recados de voz', 'denied'),
      linha('live_camera', 'Câmera nas oficinas ao vivo', 'allowed', {
        context: { kind: 'workshop_session', sessionId: OFICINA },
        lastDecision: {
          decision: 'allow',
          decidedAt: antes(12),
          decidedBy: 'other_guardian',
          policyVersion: '2',
          textVersion: '2',
        },
      }),
      linha('support_access', 'Ajuda do suporte na área da criança', 'denied'),
    ],
  }
}

export function revisaoDoTheo(): ParentConsentReview {
  return {
    selection: { profileId: THEO, purpose: 'social_publication', context: { kind: 'platform' } },
    policy: {
      id: POLITICA,
      purpose: 'social_publication',
      contextKind: 'platform',
      policyVersion: '2',
      textVersion: '2',
      textSha256: SHA,
      textBody:
        'Theo pode mostrar jogos no Mural dos Criadores, com o apelido público.\n\nOutras crianças podem jogar e reagir com figurinhas.\n\nCada jogo passa antes pelo seu pedido de aprovação.',
      changeSummary: 'Cada jogo agora passa pelo seu pedido de aprovação.',
    },
    versionChange: {
      previousPolicyVersion: '1',
      previousTextVersion: '1',
      changeSummary: 'Cada jogo agora passa pelo seu pedido de aprovação.',
      previousTextBody:
        'Theo pode mostrar jogos no Mural dos Criadores, com o apelido público.\n\nOutras crianças podem jogar e reagir com figurinhas.',
      previousPublishedAt: antes(200),
      publishedAt: antes(3),
    },
    ownDecision: null,
    effective: { state: 'pending', reason: 'missing_consent' },
    custody: 'family_account',
    blockedByGeneralDecision: false,
    reauthenticationRequired: false,
    canAllow: true,
  } as unknown as ParentConsentReview
}

/** Quem acompanha sem todas as permissões (a guarda nova). */
export function guardaDoTheo(
  role: 'principal' | 'companion',
  permissions: GuardedProfileSummary['guardian']['permissions'],
): GuardedProfileSummary {
  return {
    profileId: THEO,
    label: 'Theo',
    avatarUrl: null,
    admission: 'ready',
    custodyKind: 'family_account',
    guardian: { role, permissions, authorizationVersion: 1 },
  }
}

const CAPA =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 100"><rect width="160" height="100" fill="#cfe8d6"/><circle cx="120" cy="30" r="14" fill="#fdb002"/><rect y="70" width="160" height="30" fill="#4f9d69"/></svg>',
  )

/**
 * A página inteira do Theo, na aba pedida. `permissoes` muda quem vê (a guarda nova com as
 * permissões dadas); `escola` liga a matrícula. As abas fechadas não são lidas, como no servidor.
 */
export function paginaDoTheo({
  aba = 'semana',
  permissoes = TODAS_AS_PERMISSOES,
  guarda,
  escola = null,
  onde = 'casa',
  pedido,
}: {
  aba?: ChildTab
  permissoes?: CriancaPermissoes
  guarda?: GuardedProfileSummary
  escola?: CriancaPagina['escola']
  onde?: CriancaPagina['onde']
  pedido?: string
} = {}): CriancaPagina {
  const perms = guarda ? permissoesDaGuarda(guarda) : permissoes
  const abas = abasPermitidas(perms, escola !== null)
  const aberta = abas.includes(aba) ? aba : (abas[0] ?? 'perfil')
  return {
    aba: aberta,
    onde,
    hoje: HOJE,
    contaId: CONTA,
    crianca: {
      id: THEO,
      name: 'Theo',
      photoUrl: null,
      band: 'explorador',
      birthDate: guarda ? null : '2018-05-20',
      pendente: false,
    },
    origem: guarda ? { kind: 'guarda', profile: guarda } : { kind: 'legado', profile: theoPerfil },
    permissoes: perms,
    abas,
    escola,
    autorizacoesPendentes: perms.decide ? 1 : null,
    ...(pedido ? { pedido } : {}),
    voiceAvailable: true,
    multiplayerControls: false,
    semana:
      aberta === 'semana'
        ? {
            painel: perms.semana ? lido(painelDoTheo()) : { state: 'falhou' },
            notas: lido([
              nota(
                'reflexao',
                'Troquei a cor da chave porque ninguém achava ela.',
                'A chave muda o curso',
                5,
                { spoken: true },
              ),
              nota(
                'previsao',
                'Acho que o coelho vai aparecer quando eu clicar duas vezes.',
                'Antes de testar',
                6,
              ),
              nota('aprendi', null, 'O primeiro achado', 1, {
                drawing: { url: CAPA, width: 160, height: 100, kind: 'aprendi' },
              }),
            ]),
            jogos: lido({
              profileId: THEO,
              state: 'available',
              games: [
                {
                  id: 'e5e5e5e5-0000-4000-8000-000000000001',
                  title: 'Esconde-esconde no jardim',
                  playId: 'esconde-esconde',
                  publishedAt: antes(4),
                },
              ],
              nextCursor: null,
            } as never),
            testes: lido([
              {
                lessonId: '99999999-aaaa-4999-8999-999999999995',
                caso: 'A porta não abria com a chave',
                hipotese: 'faltava o bloco “quando tocar”',
                rotulo: 'suponho',
                estado: 'confirmada',
                updatedAt: antes(5),
              },
              {
                lessonId: '99999999-aaaa-4999-8999-999999999996',
                caso: 'O contador passava de três',
                hipotese: 'a conta começa em um',
                rotulo: 'vou-verificar',
                estado: 'aberta',
                updatedAt: antes(2),
              },
            ] as never),
            uso: lido(usoDoTheo()),
            limite: perms.decide ? lido(90) : null,
            resumo: perms.semana ? lido({ disabled: false, nextSendAt: depois(6) }) : null,
            pedidos: perms.decide
              ? lido({
                  profileId: THEO,
                  apelidoPublico: 'Theo Veloz',
                  pedidos: [
                    {
                      id: PEDIDO,
                      titulo: 'Esconde-esconde no jardim',
                      descricao: 'Ache os bichos escondidos antes do sol se pôr.',
                      capa: CAPA,
                      criadoEm: antes(0, 2),
                    },
                  ],
                })
              : null,
          }
        : null,
    limites:
      aberta === 'limites' || aberta === 'autorizacoes'
        ? {
            controles: perms.decide
              ? lido({
                  controls: { ...DEFAULT_PARENT_CONTROLS, dailyLimitMinutes: 90, ranking: false },
                  rankingDefault: true,
                  zappyInTools: true,
                  school: null,
                })
              : null,
            uso: perms.semana ? lido(usoDoTheo()) : null,
            aparelhos: perms.organiza
              ? lido({ grants: aparelhosDoTheo(), pinRequired: false })
              : null,
            arquipelago: perms.decide
              ? lido({
                  limiteDiarioMinutos: 60,
                  permissoes: {
                    visitasDeIrmaos: true,
                    visitasDeOutrasCriancas: false,
                    fotosNoClube: false,
                  },
                  porCrianca: true,
                })
              : null,
            irmaos: ['Sofia'],
          }
        : null,
    autorizacoes:
      perms.decide && (aberta === 'autorizacoes' || aberta === 'limites')
        ? {
            visao: lido(autorizacoesDoTheo()),
            revisao: lido(revisaoDoTheo()),
            responsaveis: lido([
              { label: 'Rafael', role: 'companion', permissions: ['read_progress', 'communicate'] },
            ]),
          }
        : null,
    perfil: aberta === 'perfil' ? { painel: perms.semana ? lido(painelDoTheo()) : null } : null,
    criacoes: aberta === 'criacoes' ? criacoesDoTheo(perms.decide) : null,
  }
}

/** A aba Criações do Theo (16/12/2026): um desenho, um modelo e um arquivo esperando. */
export function criacoesDoTheo(decide = true): CriancaPagina['criacoes'] {
  return {
    pinta: lido({
      profileId: THEO,
      tool: 'pinta',
      items: [
        {
          id: 'gato-1',
          name: 'gato',
          kind: 'vector',
          updatedAt: '2026-12-15T12:00:00.000Z',
          bytes: 1200,
          formatVersion: 1,
          thumb: null,
        },
      ],
    }),
    molda: lido({
      profileId: THEO,
      tool: 'molda',
      items: [
        {
          id: 'casa-1',
          name: 'casa',
          kind: 'model',
          updatedAt: '2026-12-14T12:00:00.000Z',
          bytes: 3400,
          formatVersion: 1,
          thumb: null,
        },
      ],
    }),
    estudio: lido({
      profileId: THEO,
      items: [
        {
          id: 'nave-1',
          name: 'Nave',
          updatedAt: '2026-12-17T12:00:00.000Z',
          thumb: null,
          pendingName: 'Nave do Theo',
        },
      ],
      removed: [
        {
          id: 'praia-1',
          name: 'Zappy na praia',
          thumb: null,
          removedAt: '2026-12-18T12:00:00.000Z',
          expiresAt: '2027-01-17T12:00:00.000Z',
        },
      ],
    }),
    envios: decide
      ? {
          pinta: lido({
            profileId: THEO,
            tool: 'pinta',
            drops: [
              {
                id: '20000000-0000-4000-8000-000000000001',
                tool: 'pinta',
                fileName: 'nave.pinta.json',
                sizeBytes: 2048,
                createdAt: '2026-12-16T10:00:00.000Z',
              },
            ],
            remaining: 9,
          }),
          molda: lido({ profileId: THEO, tool: 'molda', drops: [], remaining: 9 }),
        }
      : null,
    folha: decide ? lido('media') : null,
  }
}
