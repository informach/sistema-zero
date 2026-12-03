'use client'

import { formatWorkloadHours } from '@sistemazero/core/course/certificate'
import type { SubjectToolUsage } from '@sistemazero/core/learning-identity/tool-usage'
import { Button } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { Dialog } from '@sistemazero/ui/dialog'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { Spinner } from '@sistemazero/ui/spinner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@sistemazero/ui/table'
import { Textarea } from '@sistemazero/ui/textarea'
import {
  ArrowLeft,
  Copy,
  CreditCard,
  Inbox,
  LogIn,
  Mail,
  MailOpen,
  Megaphone,
  Pencil,
  Plus,
} from 'lucide-react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { copyToClipboard } from '@/app/admin/notas-fiscais/copy-to-clipboard'
import { AgeAssessmentEntry } from '@/app/admin/verificacao-de-idade/age-assessment-entry'
import { AdminHeader } from '@/components/admin/admin-header'
import { GrantAccessDialog } from '@/components/admin/grant-access-dialog'
import { usePlatform } from '@/components/admin/platform-provider'
import { ReadOnlyNotice } from '@/components/admin/read-only-notice'
import { SpokenChip } from '@/components/admin/spoken-chip'
import { StatusBadge } from '@/components/admin/status-badge'
import { useConfirm } from '@/components/admin/use-confirm'
import { LearnerSwitcher } from '@/components/members/learner-switcher'
import { CourseProgressCard, ToolUsageGrid } from '@/components/members/usage-cards'
import { useAdminLearningHistory } from '@/components/members/use-admin-learning-history'
import { MoreMenu, type MoreMenuItem } from '@/components/professor/more-menu'
import {
  AdminCertificateHistorySchema,
  AdminRatingHistorySchema,
  completeAdminHistoryQuery,
} from '@/lib/admin-learning-history'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import { dateInputToSaoPauloEndOfDayIso } from '@/lib/dates'
import { entitlementBadge } from '@/lib/entitlement-status'
import { formatCentsStr, formatDate } from '@/lib/format'
import { canImpersonate, impersonationUrl } from '@/lib/impersonation'
import { createLatestAppendGuard } from '@/lib/latest-wins'
import {
  type LearnerSelection,
  learnerSelectionKey,
  learnerSubjectKind,
  resolveMemberLearner,
} from '@/lib/learner-selection'
import {
  coursesForLearner,
  type MemberLearner as Learner,
  memberActivityScope,
  memberHistoryQuery,
  memberLearners,
} from '@/lib/member-learners'
import { COMMUNITY_NAMES } from '@/lib/platform'
import { STUDENT_RANK_LABELS } from '@/lib/student-rank'
import { subjectToolUsageCards } from '@/lib/tool-usage'
import type {
  AdminEntitlementView,
  MemberActivityItemView,
  MemberActivityPage,
  MemberCertificateView,
  MemberDetail,
  MemberGamificationView,
  MemberRatingView,
  Paginated,
  PaymentRow,
} from '@/lib/types'
import { PAYMENT_METHOD_LABELS, PRODUCT_KIND_LABELS, roleLabel } from '@/lib/types'
import { PurchasesOriginTab } from './purchases-origin-tab'

const SOURCE_LABELS: Record<string, string> = {
  payment: 'Pagamento',
  subscription: 'Assinatura',
  manual: 'Manual',
}

/** Por que os botões de acesso estão apagados para quem só lê. */
const READ_ONLY_ACCESS = 'Só Admin muda os acessos.'

const ACCESS_LABELS: Record<string, string> = {
  course: 'Curso',
  all_courses: 'Todos os cursos',
  all_kids_courses: `Todos os cursos da ${COMMUNITY_NAMES.kids}`,
  community: 'Comunidade',
}

type Tab = 'overview' | 'gamification' | 'activity' | 'certificates' | 'ratings' | 'payments'

const TABS: { id: Tab; label: string }[] = [
  { id: 'overview', label: 'Visão geral' },
  { id: 'gamification', label: 'Jornada e conquistas' },
  { id: 'activity', label: 'Atividade' },
  { id: 'certificates', label: 'Certificados' },
  { id: 'ratings', label: 'Avaliações' },
  // A aba Pagamentos virou Compras e origem (25/11/2026), com os pagamentos embaixo.
  { id: 'payments', label: 'Compras e origem' },
]

/** Abas em que o aprendiz importa (dados por perfil no kids) — inclui a Visão geral. */
const LEARNER_SCOPED: Tab[] = ['overview', 'gamification', 'activity', 'certificates', 'ratings']

export function MemberDetailClient({
  userId,
  currentUser,
}: {
  userId: string
  currentUser: { id: string; role: string }
}) {
  const canWrite = currentUser.role === 'superadmin' || currentUser.role === 'admin'
  const canMessage = canWrite || currentUser.role === 'staff'

  const [detail, setDetail] = useState<MemberDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [tab, setTab] = useState<Tab>('overview')
  const platform = usePlatform()
  const searchParams = useSearchParams()
  // Deep-link vale na carga inicial; a seleção registra a plataforma em que foi
  // feita para não sobreviver silenciosamente a uma troca Kids ↔ Adultos.
  const [learnerSelection, setLearnerSelection] = useState<LearnerSelection>(() => ({
    platform,
    learnerId: searchParams.get('learner'),
    subjectKind:
      searchParams.get('subjectKind') === 'adult_account'
        ? 'adult_account'
        : searchParams.get('subjectKind') === 'learner_profile'
          ? 'learner_profile'
          : null,
  }))
  useEffect(() => {
    setLearnerSelection((current) =>
      current.platform === platform ? current : { platform, learnerId: null },
    )
  }, [platform])
  const [impersonating, setImpersonating] = useState(false)
  // "Entrar como": escolher a plataforma (comunidade adulta ou Kids) antes do handoff.
  const [impersonateOpen, setImpersonateOpen] = useState(false)
  const [impersonatePlatform, setImpersonatePlatform] = useState('main')

  const [grantOpen, setGrantOpen] = useState(false)
  const [recadoOpen, setRecadoOpen] = useState(false)
  const [recadoTargetId, setRecadoTargetId] = useState(`adult_account:${userId}`)
  const [recadoTitle, setRecadoTitle] = useState('')
  const [recadoBody, setRecadoBody] = useState('')
  const [sendingRecado, setSendingRecado] = useState(false)

  const [extendOpen, setExtendOpen] = useState(false)
  const [extendTarget, setExtendTarget] = useState<AdminEntitlementView | null>(null)
  const [extendDate, setExtendDate] = useState('')

  const [busyId, setBusyId] = useState<string | null>(null)
  const { confirm, confirmDialog } = useConfirm()

  const load = useCallback(async () => {
    setLoading(true)
    try {
      setDetail(await apiGet<MemberDetail>(`/api/members/${userId}`))
    } catch (err) {
      toast.error((err as ApiError).message ?? 'Não conseguimos abrir a ficha.')
    } finally {
      setLoading(false)
    }
  }, [userId])

  useEffect(() => {
    load()
  }, [load])

  async function manage(id: string, action: 'revoke' | 'expire' | 'extend', expiresAt?: string) {
    setBusyId(id)
    try {
      await apiSend(`/api/members/entitlements/${id}`, 'PATCH', {
        action,
        ...(expiresAt ? { expiresAt } : {}),
      })
      toast.success(
        action === 'revoke'
          ? 'Acesso tirado.'
          : action === 'expire'
            ? 'Acesso encerrado.'
            : 'Validade atualizada.',
      )
      await load()
    } catch (err) {
      const e = err as ApiError
      if (e.status === 409) {
        toast.error('Alguém mudou este acesso agora há pouco. Atualizando a ficha…')
        await load()
      } else {
        toast.error(e.message ?? 'Não conseguimos mudar o acesso. Tente de novo.')
      }
    } finally {
      setBusyId(null)
    }
  }

  function confirmRevoke(e: AdminEntitlementView) {
    const course = accessName(e)
    confirm({
      title: `Tirar o acesso de ${title}?`,
      message: (
        <>
          <strong className="text-foreground">{title}</strong> perde o acesso a{' '}
          <strong className="text-foreground">{course}</strong> agora. O acesso fica marcado como
          tirado e não volta sozinho.
        </>
      ),
      confirmText: 'Tirar acesso',
      confirmVariant: 'destructive',
      onConfirm: () => manage(e.id, 'revoke'),
    })
  }
  function confirmExpire(e: AdminEntitlementView) {
    const course = accessName(e)
    confirm({
      title: `Encerrar agora o acesso de ${title}?`,
      message: (
        <>
          O acesso de <strong className="text-foreground">{title}</strong> a{' '}
          <strong className="text-foreground">{course}</strong> termina hoje, como se a validade
          tivesse chegado. Dá para estender de novo depois.
        </>
      ),
      confirmText: 'Encerrar agora',
      confirmVariant: 'destructive',
      onConfirm: () => manage(e.id, 'expire'),
    })
  }
  function openExtend(e: AdminEntitlementView) {
    setExtendTarget(e)
    setExtendDate('')
    setExtendOpen(true)
  }
  async function submitExtend() {
    if (!extendTarget) return
    const iso = dateInputToSaoPauloEndOfDayIso(extendDate)
    if (!iso) {
      toast.error('Escolha uma data válida.')
      return
    }
    setExtendOpen(false)
    await manage(extendTarget.id, 'extend', iso)
  }

  async function sendGeneralRecado() {
    const body = recadoBody.trim()
    const target =
      learners.find((item) => learnerSelectionKey(item) === recadoTargetId) ?? learners[0]
    if (!body || !target || sendingRecado) return
    setSendingRecado(true)
    try {
      await apiSend('/api/members/teacher-threads', 'POST', {
        userId: target.id,
        accountId: target.audience === 'kids' ? userId : undefined,
        audience: target.audience,
        contextType: 'general',
        title: recadoTitle.trim() || undefined,
        body,
      })
      toast.success('Recado enviado.')
      setRecadoOpen(false)
      setRecadoTitle('')
      setRecadoBody('')
    } catch (err) {
      toast.error((err as ApiError).message ?? 'O recado não foi enviado. Tente de novo.')
    } finally {
      setSendingRecado(false)
    }
  }

  // "Entrar como" (suporte): pede o handoff e abre a community já logada como o aluno.
  // `platform` escolhe o app: 'main' = comunidade adulta; 'kids' = Community Kids (grade
  // de perfis das crianças). O BFF repassa `?platform=kids`; o auth resolve a `communityUrl`.
  async function impersonate(platform: string) {
    setImpersonating(true)
    setImpersonateOpen(false)
    try {
      const suffix = platform === 'kids' ? '?platform=kids' : ''
      const res = await apiSend<{ token: string; communityUrl: string }>(
        `/api/admin/users/${userId}/impersonate${suffix}`,
        'POST',
        {},
      )
      window.open(impersonationUrl(res.communityUrl, res.token), '_blank', 'noopener,noreferrer')
      toast.success('Sessão de suporte aberta.')
    } catch (err) {
      toast.error((err as ApiError).message ?? 'Não conseguimos abrir a sessão de suporte.')
    } finally {
      setImpersonating(false)
    }
  }

  const user = detail?.user ?? null
  const title = user ? `${user.firstName} ${user.lastName}`.trim() || 'Aluno' : 'Aluno'
  const email = user?.email ?? userId

  // Aprendizes: a conta + cada perfil de criança (kids).
  const learners = memberLearners(userId, platform, detail?.profiles ?? [])
  const learner = resolveMemberLearner({ learners, platform, selection: learnerSelection })
  const showLearnerSwitcher = learners.length > 1 && LEARNER_SCOPED.includes(tab)

  const canImpersonateUser =
    user != null &&
    canImpersonate(currentUser, { id: user.id, role: user.role, status: user.status })

  // O "Mais" do cabeçalho: as ações de segunda linha, com as MESMAS regras de antes
  // (conceder = quem escreve; entrar como = `canImpersonate`). Quem só lê vê o "Conceder
  // acesso" apagado, com o motivo, e a faixa de só leitura explica.
  const groupRecadoFor = platform === 'kids' && learner?.kind === 'child' ? learner : null
  const moreItems: MoreMenuItem[] = [
    {
      label: 'Ver recados',
      icon: <MailOpen className="size-4" aria-hidden />,
      href: `/admin/professor/recados?userId=${encodeURIComponent(learner?.id ?? userId)}`,
    },
    // Criança escolhida na ficha: abre o recado em grupo (Recados lê `compose=1`) já com ela.
    ...(groupRecadoFor
      ? [
          {
            label: 'Mandar recado em grupo',
            icon: <Megaphone className="size-4" aria-hidden />,
            href: `/admin/professor/recados?userId=${encodeURIComponent(groupRecadoFor.id)}&compose=1`,
            disabled: !canMessage,
            disabledReason: 'Seu papel não manda recados.',
          },
        ]
      : []),
    {
      label: 'Conceder acesso',
      icon: <Plus className="size-4" aria-hidden />,
      onSelect: () => setGrantOpen(true),
      disabled: !canWrite,
      disabledReason: 'Só Admin concede acesso.',
    },
    {
      label: 'Editar conta',
      icon: <Pencil className="size-4" aria-hidden />,
      href: '/admin/usuarios',
    },
    ...(canImpersonateUser
      ? [
          {
            label: `Entrar como ${user?.firstName?.trim() || title}`,
            icon: impersonating ? <Spinner /> : <LogIn className="size-4" aria-hidden />,
            disabled: impersonating,
            onSelect: () => {
              setImpersonatePlatform('main')
              setImpersonateOpen(true)
            },
          },
        ]
      : []),
  ]

  return (
    <div className="space-y-6">
      {confirmDialog}
      <Link
        href="/admin/membros"
        className="inline-flex min-h-11 items-center gap-1 text-[15px] font-bold text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Voltar aos alunos
      </Link>

      {/* A conta pode ter a criança na Comunidade dos Criadores e o responsável na outra: o selo
          da lente diria só uma das duas, então a ficha não mostra selo. */}
      <AdminHeader
        title={title}
        description={email}
        community={false}
        action={
          <div className="flex flex-wrap items-center gap-2">
            {canMessage ? (
              <Button className="min-h-11 px-4" onClick={() => setRecadoOpen(true)}>
                <Mail className="size-4" /> Mandar recado
              </Button>
            ) : null}
            {/* Filas da Turma JÁ filtradas por esta pessoa (conta = família toda;
                perfil selecionado = só a criança). */}
            <Link
              href={`/admin/professor/entregas?userId=${encodeURIComponent(learner?.id ?? userId)}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-bold hover:bg-muted"
            >
              <Inbox className="size-4" /> Ver projetos
            </Link>
            <MoreMenu items={moreItems} />
          </div>
        }
      />

      {canWrite ? null : (
        <ReadOnlyNotice>
          Mandar recado e ver os projetos continuam liberados para você.
        </ReadOnlyNotice>
      )}

      {loading ? (
        <Card className="py-10 text-center text-muted-foreground">
          <Spinner className="mx-auto" />
        </Card>
      ) : !detail ? (
        <Card className="py-10 text-center text-muted-foreground">
          Não encontramos esta conta. Ela pode ter sido apagada.
        </Card>
      ) : (
        <>
          <IdentityCard detail={detail} />

          {/* Barra de abas */}
          <div className="flex flex-wrap gap-1 border-border border-b">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`-mb-px border-b-2 px-3 py-2 text-sm transition-colors ${
                  tab === t.id
                    ? 'border-[color:var(--primary)] font-medium text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {showLearnerSwitcher ? (
            <LearnerSwitcher
              learners={learners}
              selected={learner}
              onSelect={(selected) =>
                setLearnerSelection({
                  platform,
                  learnerId: selected.id,
                  subjectKind: learnerSubjectKind(selected),
                })
              }
            />
          ) : null}
          {!learner && LEARNER_SCOPED.includes(tab) ? (
            <Card role="status" className="p-4 text-muted-foreground text-sm">
              Selecione a conta ou a criança para consultar o histórico.
            </Card>
          ) : null}

          {canWrite && platform === 'kids' && learner ? (
            <div className="flex justify-end">
              <AgeAssessmentEntry
                key={currentUser.id}
                operatorId={currentUser.id}
                subject={
                  learner.kind === 'child'
                    ? { kind: 'profile', profileId: learner.id }
                    : { kind: 'account', accountId: userId }
                }
              />
            </div>
          ) : null}
          {tab === 'overview' && learner ? (
            <OverviewTab
              detail={detail}
              userId={userId}
              learner={learner}
              canWrite={canWrite}
              busyId={busyId}
              onRevoke={confirmRevoke}
              onExpire={confirmExpire}
              onExtend={openExtend}
            />
          ) : null}
          {tab === 'gamification' && learner ? (
            learner.kind === 'parents' ? (
              <p className="text-muted-foreground text-sm">
                Os cursos para pais guardam o progresso das aulas e não usam XP, moedas ou Jornada
                do Criador.
              </p>
            ) : (
              <GamificationTab learnerId={learner.id} audience={learner.audience} />
            )
          ) : null}
          {tab === 'activity' && learner ? <ActivityTab learner={learner} /> : null}
          {tab === 'certificates' && learner ? (
            <CertificatesTab
              key={`${learner.kind}:${learner.id}`}
              learnerId={learner.id}
              historyQuery={memberHistoryQuery(learner)}
              canWrite={canWrite}
            />
          ) : null}
          {tab === 'ratings' && learner ? (
            <RatingsTab
              key={`${learner.kind}:${learner.id}`}
              learnerId={learner.id}
              historyQuery={memberHistoryQuery(learner)}
            />
          ) : null}
          {tab === 'payments' ? (
            <PurchasesOriginTab
              email={user?.email ?? null}
              platform={platform}
              canReadOrigin={canWrite}
              payments={<PaymentsTab email={user?.email ?? null} />}
            />
          ) : null}
        </>
      )}

      <GrantAccessDialog
        open={grantOpen}
        userId={userId}
        onClose={() => setGrantOpen(false)}
        onGranted={load}
      />

      <Dialog
        open={recadoOpen}
        onClose={() => setRecadoOpen(false)}
        title="Mandar recado"
        description="Abre um recado novo, que só a equipe e quem você escolher vão ver."
        footer={
          <>
            <Button variant="outline" onClick={() => setRecadoOpen(false)}>
              Cancelar
            </Button>
            <Button
              onClick={() => void sendGeneralRecado()}
              disabled={!recadoBody.trim() || sendingRecado}
            >
              <Mail className="size-4" /> {sendingRecado ? 'Enviando…' : 'Enviar'}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Para quem" htmlFor="recado-target">
            <Select
              id="recado-target"
              value={recadoTargetId}
              onChange={(event) => setRecadoTargetId(event.target.value)}
            >
              {learners.map((item) => (
                <option key={learnerSelectionKey(item)} value={learnerSelectionKey(item)}>
                  {item.label} · {COMMUNITY_NAMES[item.audience]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Assunto, se quiser" htmlFor="recado-title">
            <Input
              id="recado-title"
              value={recadoTitle}
              maxLength={200}
              onChange={(event) => setRecadoTitle(event.target.value)}
            />
          </Field>
          <Field label="Mensagem" htmlFor="recado-body">
            <Textarea
              id="recado-body"
              value={recadoBody}
              maxLength={8000}
              rows={6}
              onChange={(event) => setRecadoBody(event.target.value)}
            />
          </Field>
        </div>
      </Dialog>

      <Dialog
        open={impersonateOpen}
        onClose={() => setImpersonateOpen(false)}
        title={`Entrar como ${title}`}
        footer={
          <>
            <Button variant="outline" onClick={() => setImpersonateOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={() => void impersonate(impersonatePlatform)}>
              <LogIn className="size-4" /> Entrar
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-3">
          <p className="text-muted-foreground text-sm">
            Abre uma sessão de suporte em outra aba, já entrando como esta pessoa. Na{' '}
            {COMMUNITY_NAMES.kids}, escolha a área dos pais ou o perfil de uma criança para
            conferir.
          </p>
          <Field label="Comunidade" htmlFor="impersonate-platform">
            <Select
              id="impersonate-platform"
              value={impersonatePlatform}
              onChange={(e) => setImpersonatePlatform(e.target.value)}
            >
              <option value="main">{COMMUNITY_NAMES.adult}</option>
              <option value="kids">{COMMUNITY_NAMES.kids}</option>
            </Select>
          </Field>
        </div>
      </Dialog>

      <Dialog
        open={extendOpen}
        onClose={() => setExtendOpen(false)}
        title="Estender a validade"
        description={extendTarget ? `${accessName(extendTarget)} de ${title}` : undefined}
        footer={
          <>
            <Button variant="outline" onClick={() => setExtendOpen(false)}>
              Cancelar
            </Button>
            <Button onClick={submitExtend}>Salvar</Button>
          </>
        }
      >
        <Field
          label="Nova validade"
          htmlFor="extdate"
          hint="A validade só pode ir para a frente. Um acesso encerrado volta a valer."
        >
          <Input
            id="extdate"
            type="date"
            value={extendDate}
            onChange={(e) => setExtendDate(e.target.value)}
          />
        </Field>
      </Dialog>
    </div>
  )
}

/** O nome de um acesso: o do produto, ou o endereço do curso quando não há nome. */
function accessName(e: AdminEntitlementView): string {
  return e.name || e.courseRef || e.productId
}

/** Cartão de identidade (situação/papel/telefone/cadastro). */
function IdentityCard({ detail }: { detail: MemberDetail }) {
  const u = detail.user
  if (!u) return null
  return (
    <Card className="flex flex-wrap items-center gap-x-8 gap-y-3 p-4">
      <Info label="Situação da conta">
        <StatusBadge status={u.status} kind="account" />
      </Info>
      <Info label="Papel">
        <span className="text-sm">{roleLabel(u.role)}</span>
      </Info>
      <Info label="Telefone">
        <span className="text-sm">{u.phone || '—'}</span>
      </Info>
      <Info label="Conta criada em">
        <span className="text-sm">{formatDate(u.createdAt)}</span>
      </Info>
      {detail.profiles && detail.profiles.length > 0 ? (
        <Info label="Perfis de criança">
          <span className="text-sm">{detail.profiles.length}</span>
        </Info>
      ) : null}
      {/* O ID da conta é o que a Moderação pede para silenciar alguém: fica aqui, fechado. */}
      <details className="basis-full text-muted-foreground text-xs">
        <summary className="inline-flex min-h-11 cursor-pointer items-center">
          Detalhes técnicos
        </summary>
        <div className="flex flex-wrap items-center gap-2">
          <span>ID da conta</span>
          <code className="break-all font-mono text-foreground">{u.id}</code>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => void copyToClipboard(u.id, 'ID da conta')}
          >
            <Copy className="size-4" aria-hidden /> Copiar o ID
          </Button>
        </div>
      </details>
    </Card>
  )
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-0.5">
      <div className="text-muted-foreground text-xs">{label}</div>
      {children}
    </div>
  )
}

/**
 * Visão geral FOCADA no aprendiz selecionado (a conta ou UMA criança): cursos com
 * barra de progresso + cartões de USO das ferramentas/comunidades que a família
 * possui + a tabela de matrículas (sempre da FAMÍLIA inteira).
 */
function OverviewTab({
  detail,
  userId,
  learner,
  canWrite,
  busyId,
  onRevoke,
  onExpire,
  onExtend,
}: {
  detail: MemberDetail
  userId: string
  learner: Learner
  canWrite: boolean
  busyId: string | null
  onRevoke: (e: AdminEntitlementView) => void
  onExpire: (e: AdminEntitlementView) => void
  onExtend: (e: AdminEntitlementView) => void
}) {
  // Uso histórico do sujeito selecionado, separado das compras da conta consultada.
  const owned = subjectToolUsageCards(detail.entitlements)
  const subjectKind = learner.kind === 'child' ? 'learner_profile' : 'adult_account'
  const usage = useSection<SubjectToolUsage>(
    owned.length > 0 ? `/api/members/${learner.id}/tool-usage?subjectKind=${subjectKind}` : null,
  )
  const returned = usage.data?.subject
  const learnerUsage =
    returned?.kind === subjectKind &&
    (returned.kind === 'adult_account' ? returned.accountId : returned.profileId) === learner.id
      ? usage.data
      : null

  const profile =
    learner.kind === 'child' ? (detail.profiles?.find((p) => p.id === learner.id) ?? null) : null
  const progress = coursesForLearner(
    learner.id === userId ? detail.progress : (profile?.progress ?? []),
    learner,
  )
  const who = profile ? profile.name : 'da conta'

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          {profile ? <ProfileAvatar name={profile.name} avatarUrl={profile.avatarUrl} /> : null}
          <h2 className="font-semibold text-muted-foreground text-sm">
            {profile
              ? `Cursos de ${who}`
              : learner.kind === 'parents'
                ? 'Cursos para pais'
                : 'Cursos da conta'}
          </h2>
        </div>
        {progress.length > 0 ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {progress.map((p) => (
              <CourseProgressCard key={p.courseRef} course={p} />
            ))}
          </div>
        ) : (
          <p className="text-muted-foreground text-xs">Nenhum curso começado ainda.</p>
        )}
      </section>

      {owned.length > 0 ? (
        <section className="space-y-3">
          <h2 className="font-semibold text-muted-foreground text-sm">
            {profile ? `Ferramentas e comunidades de ${who}` : 'Ferramentas e comunidades'}
          </h2>
          <p className="text-muted-foreground text-xs">
            O uso registrado não indica acesso atual. Veja as matrículas abaixo.
          </p>
          {usage.loading || usage.error ? (
            <SectionState loading={usage.loading} error={usage.error} />
          ) : learnerUsage ? (
            <ToolUsageGrid usage={learnerUsage} owned={owned} />
          ) : null}
        </section>
      ) : null}

      <Card>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Acesso</TableHead>
              <TableHead>Situação</TableHead>
              <TableHead>Origem</TableHead>
              <TableHead>Liberado em</TableHead>
              <TableHead>Validade do registro</TableHead>
              <TableHead className="text-right">Ações</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {detail.entitlements.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                  Nenhum acesso ainda.
                </TableCell>
              </TableRow>
            ) : (
              detail.entitlements.map((e) => (
                <TableRow key={e.id}>
                  <TableCell>
                    <div className="font-medium">{accessName(e)}</div>
                    <div className="text-muted-foreground text-xs">
                      {/* Entrega `community` cobre ferramenta E comunidade — o TIPO
                          (kind do catálogo) é o rótulo honesto; o resto preserva as
                          distinções de chave-mestra do ACCESS_LABELS. */}
                      {e.accessType === 'community'
                        ? (PRODUCT_KIND_LABELS[e.productKind] ?? 'Comunidade')
                        : (ACCESS_LABELS[e.accessType] ?? e.accessType)}
                    </div>
                  </TableCell>
                  <TableCell>
                    {/* Não é `e.status` cru: a coluna diz 'active' mesmo com a
                        validade vencida (ver lib/entitlement-status.ts). */}
                    <StatusBadge status={entitlementBadge(e)} />
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {SOURCE_LABELS[e.sourceKind] ?? e.sourceKind}
                  </TableCell>
                  <TableCell className="text-muted-foreground">{formatDate(e.grantedAt)}</TableCell>
                  <TableCell className="text-muted-foreground">
                    <div className="space-y-1">
                      <div>{e.expiresAt ? formatDate(e.expiresAt) : 'Sem prazo'}</div>
                      {e.accessStatus === 'active' &&
                      e.accessWindow &&
                      e.accessWindow.endsAt !== e.expiresAt ? (
                        <div className="text-foreground text-xs">
                          {e.accessWindow.endsAt
                            ? `Acesso atual até ${formatDate(e.accessWindow.endsAt)}`
                            : 'Acesso atual sem prazo'}
                        </div>
                      ) : e.accessStatus === 'review' ? (
                        <div className="text-xs">Acesso aguardando conferência</div>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    {busyId === e.id ? (
                      <Spinner className="ml-auto" />
                    ) : e.status === 'revoked' ? (
                      <span className="text-muted-foreground text-xs">—</span>
                    ) : (
                      <div className="flex justify-end gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={!canWrite}
                          title={canWrite ? undefined : READ_ONLY_ACCESS}
                          onClick={() => onExtend(e)}
                        >
                          Estender
                        </Button>
                        {e.status === 'active' ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={!canWrite}
                            title={canWrite ? undefined : READ_ONLY_ACCESS}
                            onClick={() => onExpire(e)}
                          >
                            Encerrar agora
                          </Button>
                        ) : null}
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={!canWrite}
                          title={canWrite ? undefined : READ_ONLY_ACCESS}
                          onClick={() => onRevoke(e)}
                        >
                          Tirar acesso
                        </Button>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>
    </div>
  )
}

/** Carregador genérico de seção (loading/erro/vazio). */
function useSection<T>(path: string | null): {
  data: T | null
  loading: boolean
  error: string | null
  reload: () => void
} {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [nonce, setNonce] = useState(0)

  // `nonce` não é lido no corpo — é só o gatilho de `reload()` (re-roda o fetch).
  // biome-ignore lint/correctness/useExhaustiveDependencies: nonce força o refetch
  useEffect(() => {
    if (!path) return
    let alive = true
    setLoading(true)
    setError(null)
    apiGet<T>(path)
      .then((d) => alive && setData(d))
      .catch((e) => alive && setError((e as ApiError).message ?? 'Não conseguimos carregar.'))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
    }
  }, [path, nonce])

  return { data, loading, error, reload: () => setNonce((n) => n + 1) }
}

function SectionState({ loading, error }: { loading: boolean; error: string | null }) {
  if (loading)
    return (
      <Card className="py-10 text-center text-muted-foreground">
        <Spinner className="mx-auto" />
      </Card>
    )
  if (error) return <Card className="py-8 text-center text-destructive text-sm">{error}</Card>
  return null
}

function GamificationTab({
  learnerId,
  audience,
}: {
  learnerId: string
  audience: 'adult' | 'kids'
}) {
  const { data, loading, error } = useSection<MemberGamificationView>(
    `/api/members/${learnerId}/gamification?audience=${audience}`,
  )
  if (loading || error) return <SectionState loading={loading} error={error} />
  if (!data) return null
  const unlocked = data.badges.filter((b) => b.unlockedAt)
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Nível"
          value={STUDENT_RANK_LABELS[data.level.slug] ?? data.level.slug}
          hint={
            data.level.next
              ? `Próximo: ${STUDENT_RANK_LABELS[data.level.next] ?? data.level.next}`
              : undefined
          }
        />
        <Stat label="XP" value={String(data.xp)} />
        <Stat
          label="Sequência de dias"
          value={`${data.streak.current} ${data.streak.current === 1 ? 'dia' : 'dias'}`}
          hint={`Recorde: ${data.streak.best} ${data.streak.best === 1 ? 'dia' : 'dias'}`}
        />
        <Stat label="Moedas Zappy" value={String(data.coins.balance)} />
      </div>
      <Card className="space-y-2 p-4">
        <div className="font-medium text-sm">
          Conquistas {unlocked.length}/{data.badges.length}
        </div>
        {unlocked.length === 0 ? (
          <p className="text-muted-foreground text-xs">Nenhuma conquista ainda.</p>
        ) : (
          <div className="flex flex-wrap gap-1.5">
            {unlocked.map((b) => (
              <span
                key={b.slug}
                className="rounded-full bg-[color:var(--primary)]/10 px-2 py-0.5 text-xs"
                title={b.unlockedAt ? formatDate(b.unlockedAt) : undefined}
              >
                {BADGE_LABELS[b.slug] ?? b.slug}
              </span>
            ))}
          </div>
        )}
      </Card>
    </div>
  )
}

function Stat({
  label,
  value,
  hint,
  caps,
}: {
  label: string
  value: string
  hint?: string
  caps?: boolean
}) {
  return (
    <Card className="space-y-1 p-4">
      <div className="text-muted-foreground text-xs">{label}</div>
      <div className={`font-semibold text-lg ${caps ? 'capitalize' : ''}`}>{value}</div>
      {hint ? <div className="text-muted-foreground text-xs">{hint}</div> : null}
    </Card>
  )
}

// Rótulos de apresentação da gamificação — ESPELHAM o community-kids
// (lib/level-info.ts LEVEL_INFO + components/kids/badges.ts BADGE_INFO).
// Mudou o rótulo lá? Atualize aqui (o admin não importa do app kids).
const BADGE_LABELS: Record<string, string> = {
  'first-lesson': 'Primeiro passo',
  'first-showcase': 'Meu primeiro jogo',
  'streak-7': 'Semana em chamas',
  'streak-30': 'Mês lendário',
  'streak-60': '60 dias de fogo',
  'streak-180': 'Meio ano em chamas',
  'streak-365': 'Um ano lendário',
  'course-complete': 'Curso completo',
  'course-complete-2': 'Dupla de cursos',
  'course-complete-3': 'Trio de cursos',
  'quiz-perfect': 'Nota mil',
  'quiz-perfect-10': '10 notas mil',
  'quiz-perfect-30': '30 notas mil',
  'studio-first': 'Criador de jogos',
  'studio-master-3': 'Oficina de jogos',
  'studio-master-10': 'Mestre do Estúdio',
  'coins-saver-300': 'Cofrinho cheio',
  'coins-saver-1000': 'Magnata Zappy',
  'pensa-first-idea': 'Ideia brilhante',
  'pensa-first-launch': 'Grande lançamento',
  'pensa-creator-3': 'Cabeça de criador',
  'challenge-first': 'Desafiante do mês',
  'clube-primeiro-post': 'Voz da turma',
}

const ACTIVITY_LABELS: Record<MemberActivityItemView['kind'], string> = {
  lesson_accessed: 'Acessou a aula',
  lesson_completed: 'Concluiu a aula',
  quiz_attempt: 'Respondeu o quiz',
  studio_submission: 'Enviou um projeto do Estúdio',
  pinta_submission: 'Enviou um desenho do Pinta',
  molda_submission: 'Enviou um modelo 3D do Molda',
}

function ActivityTab({ learner }: { learner: Learner }) {
  const scope = memberActivityScope(learner)
  return (
    <div className="space-y-3">
      {scope ? <p className="text-muted-foreground text-sm">{scope}</p> : null}
      <ActivityHistory learnerId={learner.id} />
    </div>
  )
}

function ActivityHistory({ learnerId }: { learnerId: string }) {
  const [items, setItems] = useState<MemberActivityItemView[]>([])
  const [offset, setOffset] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const appendGuard = useRef(createLatestAppendGuard()).current
  const LIMIT = 20

  // Reinicia ao trocar de aprendiz.
  useEffect(() => {
    let alive = true
    appendGuard.invalidate()
    setLoadingMore(false)
    setLoading(true)
    setError(null)
    setItems([])
    setOffset(0)
    apiGet<MemberActivityPage>(`/api/members/${learnerId}/activity?limit=${LIMIT}&offset=0`)
      .then((d) => {
        if (!alive) return
        setItems(d.items)
        setHasMore(d.hasMore)
      })
      .catch((e) => alive && setError((e as ApiError).message ?? 'Não conseguimos carregar.'))
      .finally(() => alive && setLoading(false))
    return () => {
      alive = false
      appendGuard.invalidate()
    }
  }, [learnerId, appendGuard])

  async function loadMore() {
    const ticket = appendGuard.begin()
    if (!ticket) return
    const next = offset + LIMIT
    setLoadingMore(true)
    try {
      const d = await apiGet<MemberActivityPage>(
        `/api/members/${learnerId}/activity?limit=${LIMIT}&offset=${next}`,
      )
      if (appendGuard.canPublish(ticket)) {
        setItems((prev) => [...prev, ...d.items])
        setOffset(next)
        setHasMore(d.hasMore)
      }
    } catch (e) {
      if (appendGuard.canPublish(ticket)) {
        toast.error((e as ApiError).message ?? 'Não conseguimos carregar mais.')
      }
    } finally {
      if (appendGuard.canPublish(ticket)) setLoadingMore(false)
      appendGuard.finish(ticket)
    }
  }

  if (loading || error) return <SectionState loading={loading} error={error} />
  if (items.length === 0)
    return (
      <Card className="py-8 text-center text-muted-foreground text-sm">
        Nenhuma atividade ainda.
      </Card>
    )

  return (
    <Card className="divide-y divide-border p-0">
      {items.map((it) => (
        <div
          key={`${it.kind}:${it.at}:${it.lessonId ?? ''}`}
          className="flex items-start justify-between gap-3 p-3"
        >
          <div className="min-w-0">
            <div className="text-sm">
              {ACTIVITY_LABELS[it.kind]}
              {it.lessonTitle ? <span className="font-medium"> · {it.lessonTitle}</span> : null}
            </div>
            <div className="text-muted-foreground text-xs">
              {it.courseTitle ?? '—'}
              {it.score != null ? ` · nota ${it.score}` : ''}
              {it.passed != null ? (it.passed ? ' · aprovado' : ' · não aprovado') : ''}
            </div>
            {it.message ? (
              <div className="mt-1 text-muted-foreground text-xs italic">
                “{it.message}”{it.messageSpoken ? <SpokenChip /> : null}
              </div>
            ) : null}
          </div>
          <div className="shrink-0 text-muted-foreground text-xs">{formatDate(it.at)}</div>
        </div>
      ))}
      {hasMore ? (
        <div className="p-3 text-center">
          <Button variant="outline" size="sm" disabled={loadingMore} onClick={loadMore}>
            {loadingMore ? 'Carregando…' : 'Carregar mais'}
          </Button>
        </div>
      ) : null}
    </Card>
  )
}

interface CertificatesTabProps {
  learnerId: string
  historyQuery: string
  canWrite: boolean
}

function CertificatesTab(props: CertificatesTabProps) {
  const [fullHistory, setFullHistory] = useState(false)
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground text-sm">
          {fullHistory
            ? 'Histórico completo desta pessoa, incluindo cursos que saíram do catálogo.'
            : 'Certificados dos cursos do público selecionado.'}
        </p>
        <Button
          variant="outline"
          aria-pressed={fullHistory}
          onClick={() => setFullHistory((value) => !value)}
        >
          {fullHistory ? 'Ver público selecionado' : 'Ver histórico completo'}
        </Button>
      </div>
      <CertificateRecords
        key={fullHistory ? 'all' : 'scoped'}
        {...props}
        historyQuery={
          fullHistory ? completeAdminHistoryQuery(props.historyQuery) : props.historyQuery
        }
      />
    </div>
  )
}

function CertificateRecords({ learnerId, historyQuery, canWrite }: CertificatesTabProps) {
  const history = useAdminLearningHistory<MemberCertificateView>(
    `/api/members/${learnerId}/certificates${historyQuery}`,
    learnerId,
    AdminCertificateHistorySchema,
  )
  const { records: certs, loading, error, reload } = history
  const [busyId, setBusyId] = useState<string | null>(null)
  const { confirm, confirmDialog } = useConfirm()

  function revoke(c: MemberCertificateView) {
    confirm({
      title: 'Invalidar o certificado?',
      message: (
        <>
          O certificado de <strong className="text-foreground">{c.courseTitle}</strong> ({c.serial})
          deixa de valer. Quem conferir o código vai ver que ele foi invalidado.
        </>
      ),
      confirmText: 'Invalidar',
      confirmVariant: 'destructive',
      onConfirm: async () => {
        setBusyId(c.id)
        try {
          await apiSend(`/api/members/certificates/${c.id}/revoke`, 'POST', {})
          toast.success('Certificado invalidado.')
          reload()
        } catch (e) {
          toast.error((e as ApiError).message ?? 'Não conseguimos invalidar o certificado.')
        } finally {
          setBusyId(null)
        }
      },
    })
  }

  if (certs.length === 0 && (loading || error))
    return <SectionState loading={loading} error={error} />
  if (certs.length === 0)
    return (
      <Card className="py-8 text-center text-muted-foreground text-sm">
        <HistoryClassificationNotice state={history.legacyState} />
        Nenhum certificado emitido.
      </Card>
    )

  return (
    <Card>
      {confirmDialog}
      <HistoryClassificationNotice state={history.legacyState} />
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Curso</TableHead>
            <TableHead>Série</TableHead>
            <TableHead>Carga horária</TableHead>
            <TableHead>Emitido</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {certs.map((c) => (
            <TableRow key={c.id}>
              <TableCell className="font-medium">{c.courseTitle}</TableCell>
              <TableCell className="text-muted-foreground text-xs">{c.serial}</TableCell>
              <TableCell className="text-muted-foreground">
                {formatWorkloadHours(c.workloadHours) || '—'}
              </TableCell>
              <TableCell className="text-muted-foreground">{formatDate(c.issuedAt)}</TableCell>
              <TableCell>
                <StatusBadge status={c.revokedAt ? 'revoked' : 'active'} />
              </TableCell>
              <TableCell className="text-right">
                {c.revokedAt ? (
                  <span className="text-muted-foreground text-xs">—</span>
                ) : busyId === c.id ? (
                  <Spinner className="ml-auto" />
                ) : (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={!canWrite}
                    title={canWrite ? undefined : 'Só Admin invalida certificados.'}
                    onClick={() => revoke(c)}
                  >
                    Invalidar
                  </Button>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <HistoryPagination
        loading={loading}
        error={error}
        hasMore={Boolean(history.nextCursor)}
        onMore={history.loadMore}
      />
    </Card>
  )
}

function RatingsTab({ learnerId, historyQuery }: { learnerId: string; historyQuery: string }) {
  const history = useAdminLearningHistory<MemberRatingView>(
    `/api/members/${learnerId}/ratings${historyQuery}`,
    learnerId,
    AdminRatingHistorySchema,
  )
  const { records: ratings, loading, error } = history
  if (ratings.length === 0 && (loading || error))
    return <SectionState loading={loading} error={error} />
  if (ratings.length === 0)
    return (
      <Card className="py-8 text-center text-muted-foreground text-sm">
        <HistoryClassificationNotice state={history.legacyState} />
        Nenhuma avaliação de curso ainda.
      </Card>
    )
  return (
    <div className="space-y-3">
      <HistoryClassificationNotice state={history.legacyState} />
      {ratings.map((r) => (
        <Card key={r.courseId} className="space-y-1 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium">{r.courseTitle ?? r.courseRef ?? r.courseId}</span>
            <span className="font-semibold text-sm">★ {r.rating.toFixed(1)}</span>
          </div>
          {r.comment ? <p className="text-muted-foreground text-sm">{r.comment}</p> : null}
          <div className="text-muted-foreground text-xs">{formatDate(r.updatedAt)}</div>
        </Card>
      ))}
      <HistoryPagination
        loading={loading}
        error={error}
        hasMore={Boolean(history.nextCursor)}
        onMore={history.loadMore}
      />
    </div>
  )
}

function HistoryClassificationNotice({ state }: { state: 'known' | 'classification_pending' }) {
  return state === 'classification_pending' ? (
    <p role="status" className="p-3 text-muted-foreground text-sm">
      Há registros antigos aguardando conferência de titularidade. Eles ainda não aparecem neste
      histórico.
    </p>
  ) : null
}

function HistoryPagination({
  loading,
  error,
  hasMore,
  onMore,
}: {
  loading: boolean
  error: string | null
  hasMore: boolean
  onMore: () => void
}) {
  return (
    <div className="space-y-2 p-3 text-center">
      {error ? (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      ) : null}
      {hasMore ? (
        <Button variant="outline" size="sm" disabled={loading} onClick={onMore}>
          {loading ? 'Carregando…' : error ? 'Tentar novamente' : 'Carregar mais'}
        </Button>
      ) : null}
    </div>
  )
}

function PaymentsTab({ email }: { email: string | null }) {
  const { data, loading, error } = useSection<Paginated<PaymentRow>>(
    email ? `/api/payments/transactions?q=${encodeURIComponent(email)}&limit=10` : null,
  )
  if (!email)
    return (
      <Card className="py-8 text-center text-muted-foreground text-sm">
        Esta conta não tem e-mail, então não dá para achar os pagamentos.
      </Card>
    )
  if (loading || error) return <SectionState loading={loading} error={error} />
  const items = data?.items ?? []
  if (items.length === 0)
    return (
      <Card className="py-8 text-center text-muted-foreground text-sm">
        Nenhum pagamento com este e-mail.
      </Card>
    )
  return (
    <Card>
      <div className="flex items-center justify-between gap-2 border-border border-b p-3">
        <span className="flex items-center gap-1.5 text-muted-foreground text-xs">
          <CreditCard className="size-4" /> Pagamentos com este e-mail
        </span>
        <Link
          href={`/admin/pagamentos/transacoes?q=${encodeURIComponent(email)}`}
          className="text-[color:var(--primary)] text-xs hover:underline"
        >
          Ver todos
        </Link>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Valor</TableHead>
            <TableHead>Método</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Data</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((p) => (
            <TableRow key={p.id}>
              <TableCell className="font-medium">{formatCentsStr(p.amountInCents)}</TableCell>
              <TableCell className="text-muted-foreground">
                {PAYMENT_METHOD_LABELS[p.method] ?? p.method}
              </TableCell>
              <TableCell>
                <StatusBadge status={p.status} />
              </TableCell>
              <TableCell className="text-muted-foreground">{formatDate(p.createdAt)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Card>
  )
}

/** Foto do perfil (estilo Netflix) ou a inicial do nome num círculo. */
function ProfileAvatar({ name, avatarUrl }: { name: string; avatarUrl: string | null }) {
  if (avatarUrl) {
    return (
      // biome-ignore lint/performance/noImgElement: avatar de R2 (URL externa arbitrária)
      <img
        src={avatarUrl}
        alt=""
        className="size-7 rounded-full border border-border object-cover"
      />
    )
  }
  return (
    <span className="flex size-7 items-center justify-center rounded-full bg-[color:var(--primary)]/15 font-semibold text-xs">
      {name.trim().charAt(0).toUpperCase() || '?'}
    </span>
  )
}
