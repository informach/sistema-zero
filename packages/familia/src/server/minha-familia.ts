import { lerVagasDoPacote } from '@/server/vagas-do-pacote'
import 'server-only'
import {
  type GuardianManagementView,
  GuardianManagementViewSchema,
} from '@sistemazero/core/family-identity/guardian-management'
import {
  type ParentDashboard,
  ParentDashboardSchema,
} from '@sistemazero/core/family-identity/parent-dashboard'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { isParentDailyLimit } from '@sistemazero/core/parent-controls'
import { resolveProfileAllowance } from '@sistemazero/member-shell/lib/profile-allowance'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import { z } from 'zod'
import {
  parentDirectoryEnrichmentTargets,
  parentDirectoryGroups,
} from '@/app/(app)/minha-familia/parent-directory-presentation'
import { mainEnrollment } from '@/lib/child-school'
import { permissoesDaGuarda, TODAS_AS_PERMISSOES } from '@/lib/crianca-data'
import { FALHOU, lido, type Read } from '@/lib/home-data'
import type { AdultoDaCasa, VisaoCrianca, VisaoGeral } from '@/lib/minha-familia'
import type { PendingDecision } from '@/lib/pending-decisions'
import { readChildBands } from '@/server/child-bands'
import { listFamilyGrantsReadonly } from '@/server/family-access'
import { guardianManagement } from '@/server/guardian-management'
import { getProfileAllowanceReadonly, listChildAvatarsReadonly } from '@/server/members'
import { multiplayerControlsOffered } from '@/server/multiplayer-controls'
import { requireParentGateAccountOnly } from '@/server/parent-gate'
import { readParentLearnerDirectory } from '@/server/parent-learner-directory'
import { lerRota, readPendingDecisions } from '@/server/pending-decisions'
import { readChildrenSchoolsReadonly } from '@/server/school-routes'

/**
 * A visão geral de Minha família (Mesa da família, lote 3, 16/12/2026), lida no servidor e em
 * paralelo, no padrão do Início (`server/home.ts`). Só o diretório das crianças é obrigatório (sem
 * ele, a página diz que não deu para ler, como antes); o resto é melhor esforço e diz se deu certo
 * (`Read<T>`). As leituras da criança chamam as rotas BFF de sempre aqui mesmo (`lerRota`), com a
 * sessão do documento (`homeRequest`): a guarda e a recusa são as das rotas.
 */

type Rotas = typeof import('@/server/parent-reads')['parentReads']

export type VisaoGeralLida =
  | { kind: 'login' }
  | { kind: 'indisponivel'; reason?: 'allowance' }
  | { kind: 'ok'; visao: VisaoGeral }

const ChildrenStatsSchema = z
  .object({
    children: z.array(ParentDashboardSchema),
    pendingProfileIds: z.array(IdentityUuidSchema).optional(),
  })
  .strict()

/** O corpo JSON de uma resposta 2xx de rota BFF; `null` no resto. */
async function corpoDaRota(call: () => Response | Promise<Response>): Promise<unknown> {
  const response = await Promise.resolve()
    .then(call)
    .catch(() => null)
  if (!response?.ok) return null
  return response.json().catch(() => null)
}

async function readStats(
  request: Request,
  routes: Rotas,
): Promise<Read<ReadonlyMap<string, ParentDashboard>>> {
  const body = await corpoDaRota(() =>
    requireParentGateAccountOnly(routes.childrenStats.GET)(request, undefined),
  )
  const parsed = ChildrenStatsSchema.safeParse(body)
  if (!parsed.success) return FALHOU
  return lido(new Map(parsed.data.children.map((child) => [child.profileId.toLowerCase(), child])))
}

async function readLimit(
  request: Request,
  routes: Rotas,
  id: string,
): Promise<Read<number | null>> {
  const body = await lerRota(
    request,
    requireParentGateAccountOnly(routes.parentChildControls.GET),
    { id },
    'controls',
  )
  const controls = (body as { controls?: { dailyLimitMinutes?: unknown } } | null)?.controls
  return controls && isParentDailyLimit(controls.dailyLimitMinutes)
    ? lido(controls.dailyLimitMinutes)
    : FALHOU
}

async function readGuardians(request: Request, id: string): Promise<GuardianManagementView | null> {
  const body = await lerRota(
    request,
    guardianManagement.management.GET,
    { id },
    'guardians?limit=50',
  )
  const parsed = GuardianManagementViewSchema.safeParse(body)
  return parsed.success && parsed.data.profileId.toLowerCase() === id.toLowerCase()
    ? parsed.data
    : null
}

/**
 * Os adultos de cada criança em que a pessoa decide (principal com `manage_consents`), agrupados
 * por pessoa. O perfil de antes não tem outro adulto: a dona dele aparece como principal.
 */
export function adultosDaCasa(
  session: Pick<SessionUser, 'id' | 'firstName'>,
  legacy: readonly { id: string; name: string }[],
  views: readonly { name: string; view: GuardianManagementView }[],
): AdultoDaCasa[] {
  const porPessoa = new Map<string, AdultoDaCasa>()
  const linha = (userId: string, label: string, aceitouEm: string | null) => {
    const atual = porPessoa.get(userId)
    if (atual) {
      if (aceitouEm && (!atual.aceitouEm || aceitouEm < atual.aceitouEm))
        porPessoa.set(userId, { ...atual, aceitouEm })
      return porPessoa.get(userId) as AdultoDaCasa
    }
    const novo: AdultoDaCasa = {
      userId,
      label,
      voce: userId === session.id,
      aceitouEm,
      criancas: [],
    }
    porPessoa.set(userId, novo)
    return novo
  }
  for (const child of legacy) {
    const adulto = linha(session.id, session.firstName || 'Você', null)
    porPessoa.set(adulto.userId, {
      ...adulto,
      criancas: [
        ...adulto.criancas,
        {
          profileId: child.id,
          name: child.name,
          role: 'principal',
          state: 'active',
          current: true,
          permissions: TODAS_AS_PERMISSOES.lista,
        },
      ],
    })
  }
  for (const { name, view } of views)
    for (const guardian of view.guardians) {
      const adulto = linha(guardian.userId, guardian.label, guardian.acceptedAt ?? null)
      porPessoa.set(guardian.userId, {
        ...(porPessoa.get(guardian.userId) ?? adulto),
        criancas: [
          ...(porPessoa.get(guardian.userId) ?? adulto).criancas,
          {
            profileId: view.profileId,
            name,
            role: guardian.role,
            state: guardian.state,
            current: guardian.current,
            permissions: guardian.permissions,
          },
        ],
      })
    }
  // Você primeiro; depois quem está ativo; quem saiu de todas, por último.
  const peso = (adulto: AdultoDaCasa) =>
    adulto.voce ? 0 : adulto.criancas.some((item) => item.state !== 'revoked') ? 1 : 2
  return [...porPessoa.values()].sort((a, b) => peso(a) - peso(b))
}

/**
 * A visão geral. `request` é o pedido das rotas da criança (`homeRequest` de `server/home.ts`).
 */
export async function readFamilyOverview(
  request: Request,
  session: SessionUser,
  aluno?: string,
): Promise<VisaoGeralLida> {
  // A capacidade de cadastro depende do plano. Os dados das crianças dependem
  // apenas do diretório autorizado e podem ser lidos enquanto as vagas chegam.
  const [familia, allowanceRes, vagas] = await Promise.all([
    lerPessoasDaFamilia(request, session),
    getProfileAllowanceReadonly().catch(() => ({ status: 503, body: null })),
    lerVagasDoPacote(session),
  ])
  if (familia.kind !== 'ok') return familia
  const { criancas, decisoes, adultos, comGuarda } = familia
  const antigo = resolveProfileAllowance({
    status: allowanceRes.status,
    maxProfiles: allowanceRes.body?.maxProfiles,
  })
  const allowance =
    vagas?.kind === 'indisponivel' && antigo.kind === 'none'
      ? ({ kind: 'unavailable' } as const)
      : antigo
  const cadastro = vagas?.kind === 'pacote' || vagas?.kind === 'cadastro' ? vagas : null
  // A entrada adulta não depende de criança: sem filhos, a página mostra o lugar do primeiro com o
  // limite do plano. Só sem saber o limite (e sem criança) é que pede para tentar de novo.
  if (!cadastro && !criancas.length && allowance.kind === 'unavailable')
    return { kind: 'indisponivel', reason: 'allowance' }

  return {
    kind: 'ok',
    visao: {
      criancas,
      decisoes,
      // A família da guarda nova escolhe a vaga no cadastro; o plano de antes tem o limite.
      vaga:
        cadastro ??
        (comGuarda ? { kind: 'cadastro' } : { kind: 'plano', allowance, usados: criancas.length }),
      adultos,
      arquipelago: !comGuarda,
      multiplayer: multiplayerControlsOffered(),
      ...(aluno ? { aluno } : {}),
    },
  }
}

async function lerPessoasDaFamilia(request: Request, session: SessionUser) {
  const directory = await readParentLearnerDirectory()
  if (directory.kind === 'unauthorized') return { kind: 'login' } as const
  if (directory.kind !== 'ok') return { kind: 'indisponivel' } as const
  const { legacy, guarded } = parentDirectoryGroups(directory.value)
  const ids = [...legacy.map((profile) => profile.id), ...guarded.map((p) => p.profileId)]
  const { photoIds, grantIds } = parentDirectoryEnrichmentTargets(legacy, guarded)
  const principais = guarded.filter(
    (profile) =>
      profile.guardian.role === 'principal' &&
      profile.guardian.permissions.includes('manage_consents'),
  )
  const decidem = [
    ...legacy.map((profile) => profile.id),
    ...guarded
      .filter((profile) => profile.guardian.permissions.includes('manage_consents'))
      .map((profile) => profile.profileId),
  ]
  const routes: Rotas = (await import('@/server/parent-reads')).parentReads
  const [avatars, grants, schools, bands, stats, limits, decisoes, guardians] = await Promise.all([
    photoIds.length ? listChildAvatarsReadonly(photoIds).catch(() => null) : null,
    grantIds.length ? listFamilyGrantsReadonly(grantIds).catch(() => null) : Promise.resolve(null),
    ids.length ? readChildrenSchoolsReadonly(ids).catch(() => ({})) : Promise.resolve({}),
    ids.length ? readChildBands(...ids) : Promise.resolve(new Map()),
    ids.length ? readStats(request, routes).catch(() => FALHOU) : Promise.resolve(FALHOU),
    Promise.all(
      decidem.map(async (id) => [id, await readLimit(request, routes, id)] as const),
    ).then((entries) => new Map(entries)),
    ids.length
      ? readPendingDecisions(request)
          .then((read): Read<readonly PendingDecision[]> => (read ? lido(read.items) : FALHOU))
          .catch(() => FALHOU)
      : Promise.resolve(lido([])),
    Promise.all(
      principais.map(async (profile) => ({
        name: profile.label,
        view: await readGuardians(request, profile.profileId),
      })),
    ),
  ])
  const photos: Record<string, string | null> = Object.fromEntries(
    Object.entries(avatars?.status === 200 ? (avatars.body?.avatars ?? {}) : {}).map(
      ([id, view]) => [id, view.photoUrl ?? null],
    ),
  )
  const statsOf = (id: string, segue: boolean, pendente: boolean): Read<ParentDashboard> | null => {
    if (!segue || pendente) return null
    if (stats.state !== 'ok') return FALHOU
    const dashboard = stats.value.get(id.toLowerCase())
    return dashboard ? lido(dashboard) : FALHOU
  }
  const grantsOf = (id: string) => {
    if (!grantIds.includes(id)) return null
    const list = grants?.[id]
    return list ? lido(list) : FALHOU
  }
  const schoolOf = (id: string) =>
    mainEnrollment((schools as Record<string, Parameters<typeof mainEnrollment>[0]>)[id])

  const criancas: VisaoCrianca[] = [
    ...legacy.map(
      (profile): VisaoCrianca => ({
        id: profile.id,
        name: profile.name,
        photoUrl: photos[profile.id] ?? profile.avatarUrl ?? null,
        band:
          bands.get(profile.id.toLowerCase()) ??
          (stats.state === 'ok'
            ? (stats.value.get(profile.id.toLowerCase())?.band.band ?? null)
            : null),
        formato: 'perfil',
        permissoes: TODAS_AS_PERMISSOES,
        pendente: profile.admissionState === 'pending',
        identidadePendente: profile.identityConfirmed !== true,
        stats: statsOf(profile.id, true, profile.admissionState === 'pending'),
        aparelhos: grantsOf(profile.id),
        limite: limits.get(profile.id) ?? null,
        escola: schoolOf(profile.id),
      }),
    ),
    ...guarded.map((profile): VisaoCrianca => {
      const permissoes = permissoesDaGuarda(profile)
      return {
        id: profile.profileId,
        name: profile.label,
        photoUrl: photos[profile.profileId] ?? profile.avatarUrl ?? null,
        band:
          bands.get(profile.profileId.toLowerCase()) ??
          (stats.state === 'ok'
            ? (stats.value.get(profile.profileId.toLowerCase())?.band.band ?? null)
            : null),
        formato: 'guarda',
        permissoes,
        pendente: profile.admission === 'pending',
        identidadePendente: false,
        stats: statsOf(profile.profileId, permissoes.semana, profile.admission === 'pending'),
        aparelhos: grantsOf(profile.profileId),
        limite: limits.get(profile.profileId) ?? null,
        escola: schoolOf(profile.profileId),
      }
    }),
  ]

  const adultos: Read<readonly AdultoDaCasa[]> | null =
    !legacy.length && !principais.length
      ? null
      : guardians.some((item) => item.view === null)
        ? FALHOU
        : lido(
            adultosDaCasa(
              session,
              legacy,
              guardians.flatMap((item) =>
                item.view ? [{ name: item.name, view: item.view }] : [],
              ),
            ),
          )

  return { kind: 'ok' as const, criancas, decisoes, adultos, comGuarda: guarded.length > 0 }
}
