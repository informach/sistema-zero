'use client'

import {
  STUDY_DURATIONS,
  type StudyDuration,
  type StudyGrantView,
  studyDurationSchema,
  studyGrantSchema,
} from '@sistemazero/member-shell/lib/study-access'
import {
  CONNECTION_MESSAGE,
  StudyRequestError,
  studyErrorMessage,
  studyRequest,
} from '@sistemazero/member-shell/lib/study-request'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import {
  Ban,
  CalendarX,
  ChevronRight,
  Clock,
  Monitor,
  Pencil,
  Plus,
  ShieldCheck,
  Smartphone,
} from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useRef, useState } from 'react'
import { z } from 'zod'
import {
  OptionsMenu,
  PRIMARY_ACTION,
  SECONDARY_ACTION,
  StatusChip,
} from '@/app/(app)/minha-familia/_components/parent-ui'
import { cn } from '@/lib/cn'
import {
  accessEndPreviewPhrase,
  formatAccessDate,
  formatAccessEnd,
  GRANT_STATE_LABEL,
  type GrantState,
  grantIsLive,
  grantState,
} from '@/lib/study-access-view'
import {
  DurationChips,
  RenameAccessDialog,
  RenewAccessDialog,
  RevokeAccessDialog,
} from './study-access-dialogs'
import { AccessCodeResult, ChildJoinedNotice } from './study-access-result'
import { StudyPin } from './study-pin'

type CodeView = { code: string; codeExpiresAt: string }

const STATE_STYLE: Record<
  GrantState,
  { tone: 'ok' | 'attention' | 'neutral'; icon: typeof ShieldCheck }
> = {
  active: { tone: 'ok', icon: ShieldCheck },
  expiring: { tone: 'attention', icon: Clock },
  expired: { tone: 'neutral', icon: CalendarX },
  revoked: { tone: 'neutral', icon: Ban },
}

/**
 * No Família o aparelho da criança é autorizado só por código: este navegador é o do responsável, e
 * a criança entra no Sistema Zero Kids, que tem os próprios cookies de aparelho. A entrega deste
 * aparelho à criança (encerrando a sessão adulta) é do 1.7.
 */
const GRANT_MODE = 'code'

export function GrantStateChip({ state }: { state: GrantState }) {
  const { tone, icon } = STATE_STYLE[state]
  return (
    <StatusChip tone={tone} icon={icon}>
      {GRANT_STATE_LABEL[state]}
    </StatusChip>
  )
}

/** O que muda quando um código é usado (o último uso fica de fora: muda a cada entrada). */
function grantSignature(grant: StudyGrantView): string {
  return `${grant.continuous ? 'continuous' : grant.expiresAt}|${grant.revokedAt ?? ''}`
}

function grantLine(grant: StudyGrantView, state: GrantState): string {
  if (state === 'revoked') return 'Para usar de novo, clique em Autorizar aparelho outra vez.'
  if (state === 'expired') return `O acesso terminou em ${formatAccessEnd(grant.expiresAt)}.`
  if (grant.continuous) return 'Até você remover o acesso ou após 365 dias sem entrar.'
  if (state === 'expiring')
    return `Pode entrar até ${formatAccessEnd(grant.expiresAt)}. Renove para não interromper.`
  return `Pode entrar até ${formatAccessEnd(grant.expiresAt)}.`
}

export function StudyDeviceManager({
  profileId,
  name,
  accountId,
  onGrants,
}: {
  profileId: string
  name: string
  accountId: string
  /** A lista real a cada leitura: o cartão da criança e o guia dos pais seguem ela. */
  onGrants?: (profileId: string, grants: StudyGrantView[]) => void
}) {
  const [grants, setGrants] = useState<StudyGrantView[] | null>(null)
  const [adding, setAdding] = useState(false)
  const [pinRequired, setPinRequired] = useState<boolean | null>(null)
  const [label, setLabel] = useState('Computador de casa')
  const [duration, setDuration] = useState<StudyDuration>(90)
  const [prepared, setPrepared] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [reauth, setReauth] = useState(false)
  const [code, setCode] = useState<CodeView | null>(null)
  const [codeExpired, setCodeExpired] = useState(false)
  const [checkedWithoutEntry, setCheckedWithoutEntry] = useState(false)
  const [joined, setJoined] = useState<StudyGrantView | null>(null)
  const [revoking, setRevoking] = useState<StudyGrantView | null>(null)
  const [renewing, setRenewing] = useState<StudyGrantView | null>(null)
  const [renaming, setRenaming] = useState<StudyGrantView | null>(null)
  /**
   * Como estavam as autorizações quando o código foi gerado. A da criança é a que aparece OU
   * muda de prazo: reautorizar o mesmo perfil no mesmo navegador conserva o id no Auth.
   */
  const codeBaseline = useRef<Map<string, string> | null>(null)
  const draftKey = `sz:access-draft:${accountId}:${profileId}`
  const clearDraft = useCallback(() => {
    try {
      sessionStorage.removeItem(draftKey)
    } catch {
      /* Não contém segredos. */
    }
  }, [draftKey])
  const load = useCallback(async () => {
    const result = await studyRequest<unknown>(
      `/api/study/grants?profileId=${profileId}`,
      undefined,
      'GET',
    )
    const view = z
      .object({ grants: z.array(studyGrantSchema), pinRequired: z.boolean().optional() })
      .safeParse(result)
    if (!view.success) throw new StudyRequestError('INVALID_RESPONSE', CONNECTION_MESSAGE)
    setPinRequired(view.data.pinRequired ?? null)
    setGrants(view.data.grants)
    onGrants?.(profileId, view.data.grants)
    const baseline = codeBaseline.current
    if (!baseline) return false
    const entered = view.data.grants.find(
      (grant) => grantIsLive(grant) && baseline.get(grant.id) !== grantSignature(grant),
    )
    if (!entered) return false
    // A criança entrou: o código já foi usado e sai da tela.
    codeBaseline.current = null
    setCode(null)
    setCheckedWithoutEntry(false)
    setJoined(entered)
    return true
  }, [profileId, onGrants])
  useEffect(() => {
    let cancelled = false
    void load()
      .then(() => {
        if (!cancelled) setPrepared(true)
      })
      .catch(() => {
        if (!cancelled) setError('Não conseguimos buscar os aparelhos. Tente novamente.')
      })
    try {
      // O rascunho existe para sobreviver ao "entre novamente como responsável".
      const draft = z
        .object({
          // Só o código: um rascunho antigo do "Neste aparelho" é ignorado.
          mode: z.literal(GRANT_MODE),
          label: z.string(),
          duration: studyDurationSchema,
        })
        .safeParse(JSON.parse(sessionStorage.getItem(draftKey) ?? 'null'))
      if (draft.success) {
        setLabel(draft.data.label)
        setDuration(draft.data.duration)
        setAdding(true)
      }
    } catch {
      /* Rascunho opcional, sem códigos nem credenciais. */
    }
    return () => {
      cancelled = true
    }
  }, [draftKey, load])
  useEffect(() => {
    if (!code) return
    const check = () => setCodeExpired(Date.now() >= new Date(code.codeExpiresAt).getTime())
    check()
    const timer = window.setInterval(check, 1_000)
    return () => window.clearInterval(timer)
  }, [code])
  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError('')
    setReauth(false)
    try {
      await action()
      return true
    } catch (err) {
      setRevoking(null)
      setRenewing(null)
      setRenaming(null)
      setError(studyErrorMessage(err))
      setReauth(err instanceof StudyRequestError && err.code === 'PARENT_REAUTH_REQUIRED')
      return false
    } finally {
      setBusy(false)
    }
  }
  async function create() {
    try {
      sessionStorage.setItem(draftKey, JSON.stringify({ mode: GRANT_MODE, label, duration }))
    } catch {
      /* Sem storage, o formulário atual continua disponível. */
    }
    await run(async () => {
      const result = await studyRequest<{
        code?: string
        codeExpiresAt?: string
        grant?: StudyGrantView
      }>('/api/study/grants', { profileId, label, durationDays: duration, mode: GRANT_MODE })
      setJoined(null)
      setCheckedWithoutEntry(false)
      if (result.code && result.codeExpiresAt) {
        codeBaseline.current = new Map(
          (grants ?? []).map((grant) => [grant.id, grantSignature(grant)]),
        )
        setCode({ code: result.code, codeExpiresAt: result.codeExpiresAt })
      }
      clearDraft()
      await load()
    })
  }
  function change(grant: StudyGrantView, body: Record<string, unknown>, after: () => void) {
    void run(async () => {
      await studyRequest(`/api/study/grants/${grant.id}`, body, 'PATCH')
      after()
      await load()
    })
  }
  const durationLabel = STUDY_DURATIONS.find((option) => option.value === duration)?.label ?? ''
  const endPhrase = accessEndPreviewPhrase(duration)
  const liveCount = grants?.filter((grant) => grantIsLive(grant)).length ?? 0
  return (
    <section
      className="grid w-full gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]"
      aria-labelledby="device-title"
    >
      <div className="flex min-w-0 flex-col gap-4">
        <div>
          <h2 id="device-title" tabIndex={-1} className="sz-display text-[1.375rem] outline-none">
            Acesso de {name} nos aparelhos
          </h2>
          <p className="mt-1 text-muted-foreground text-sm">
            Escolha onde e por quanto tempo {name} pode entrar sem pedir sua senha ou o código do
            seu e-mail.
          </p>
        </div>
        {grants === null && !error ? (
          <p role="status" className="text-muted-foreground text-sm">
            Buscando aparelhos…
          </p>
        ) : null}
        {grants?.length === 0 ? (
          <div className="flex flex-col items-start gap-2 rounded-2xl border-2 border-(--border) border-dashed p-6">
            <Monitor className="size-7 text-muted-foreground" aria-hidden="true" />
            <p className="font-extrabold">Ainda não há aparelho autorizado para {name}.</p>
            <p className="text-muted-foreground text-sm">
              O perfil já está pronto. Falta preparar onde {name} vai criar.
            </p>
          </div>
        ) : null}
        {grants?.length ? (
          <ul className="flex flex-col gap-3">
            {grants.map((grant) => {
              const state = grantState(grant)
              const used = [
                grant.isCurrentDevice ? 'Este navegador' : null,
                grant.lastUsedAt ? `Último uso: ${formatAccessDate(grant.lastUsedAt)}` : null,
              ].filter(Boolean)
              return (
                <li key={grant.id} className="sz-card flex flex-col gap-3 p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                    <div className="flex min-w-0 flex-1 items-center gap-4">
                      <span
                        className={cn(
                          'flex size-12 shrink-0 items-center justify-center rounded-2xl',
                          state === 'revoked' || state === 'expired'
                            ? 'bg-muted text-muted-foreground'
                            : 'bg-(--acao-tint) text-primary',
                        )}
                      >
                        <Monitor className="size-6" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <h3 className="break-words font-extrabold">{grant.label}</h3>
                        <p className="text-muted-foreground text-xs">
                          {used.length ? used.join(' · ') : 'Ainda não usado'}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <GrantStateChip state={state} />
                      {state !== 'revoked' ? (
                        <div className="ml-auto flex items-center gap-1">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => setRenewing(grant)}
                            className={SECONDARY_ACTION}
                          >
                            Renovar prazo
                          </button>
                          <OptionsMenu
                            label={`Mais opções de ${grant.label}`}
                            items={[
                              {
                                label: 'Mudar nome',
                                icon: Pencil,
                                disabled: busy,
                                onSelect: () => setRenaming(grant),
                              },
                              {
                                label: 'Encerrar acesso',
                                icon: Ban,
                                tone: 'danger',
                                disabled: busy,
                                onSelect: () => setRevoking(grant),
                              },
                            ]}
                          />
                        </div>
                      ) : null}
                    </div>
                  </div>
                  <p className="text-sm">{grantLine(grant, state)}</p>
                  <button
                    className="min-h-11 self-start font-bold text-sm text-primary underline"
                    type="button"
                    disabled={!prepared || busy}
                    onClick={() => {
                      setLabel(grant.label)
                      setDuration(0)
                      setAdding(true)
                      setCode(null)
                      setJoined(null)
                      codeBaseline.current = null
                      requestAnimationFrame(() => document.getElementById('device-label')?.focus())
                    }}
                  >
                    Gerar novo código
                  </button>
                </li>
              )
            })}
          </ul>
        ) : null}
        {joined ? <ChildJoinedNotice name={name} label={joined.label} /> : null}
        {!adding ? (
          <button
            type="button"
            className={`${PRIMARY_ACTION} self-start`}
            disabled={!prepared || busy}
            onClick={() => {
              setAdding(true)
              setCode(null)
              setJoined(null)
            }}
          >
            <Plus className="size-4" aria-hidden="true" />
            Autorizar aparelho
          </button>
        ) : (
          <form
            className="sz-card flex flex-col gap-5 border-2 border-primary p-6"
            onSubmit={(event) => {
              event.preventDefault()
              void create()
            }}
          >
            <h3 className="sz-display text-xl">Autorizar um aparelho</h3>
            <p className="flex items-start gap-3 rounded-2xl bg-(--acao-tint) p-4 text-sm">
              <Smartphone className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
              <span>
                Você gera um código e {name} digita no Sistema Zero Kids, no aparelho em que vai
                criar. O código libera o navegador em que for usado. Se perdeu um aparelho, encerre
                o acesso dele também.
              </span>
            </p>
            <Field label="Nome do aparelho" htmlFor="device-label">
              <Input
                id="device-label"
                value={label}
                maxLength={60}
                onChange={(event) => setLabel(event.target.value)}
                placeholder="Ex.: notebook da sala"
                disabled={busy}
                className="min-h-11 rounded-full px-4"
              />
            </Field>
            <DurationChips
              legend="Por quanto tempo?"
              value={duration}
              onChange={setDuration}
              disabled={busy}
              describedBy="device-end"
            />
            <p id="device-end" className="font-bold text-sm">
              {duration === 365
                ? 'O acesso expira após 365 dias sem entrar.'
                : `Se o código for usado hoje, termina ${endPhrase}.`}
            </p>
            <p className="text-muted-foreground text-sm">
              Em casa, você pode escolher o acesso contínuo. Em um aparelho emprestado, prefira
              somente hoje. Você pode encerrar antes.
            </p>
            <div className="rounded-2xl bg-(--band-creme) p-4 text-sm" aria-live="polite">
              <p className="font-bold">Resumo</p>
              <dl className="mt-2 grid gap-1 sm:grid-cols-[auto_1fr] sm:gap-x-4">
                <dt className="text-muted-foreground">Criança</dt>
                <dd>{name}</dd>
                <dt className="text-muted-foreground">Aparelho</dt>
                <dd className="break-words">{label.trim() || 'Sem nome ainda'}</dd>
                <dt className="text-muted-foreground">Prazo</dt>
                <dd>
                  {durationLabel}
                  {duration === 365
                    ? ' ou após 365 dias sem entrar'
                    : `, termina ${endPhrase} (contando a partir do uso do código)`}
                </dd>
              </dl>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                className={PRIMARY_ACTION}
                disabled={busy || !prepared || label.trim().length < 2}
              >
                {busy ? 'Preparando…' : code ? 'Gerar outro código' : 'Gerar código'}
              </button>
              <button
                type="button"
                className={SECONDARY_ACTION}
                disabled={busy}
                onClick={() => {
                  // Cancelar descarta o rascunho: ele não pode reabrir o formulário depois.
                  clearDraft()
                  codeBaseline.current = null
                  setAdding(false)
                  setCode(null)
                  setCheckedWithoutEntry(false)
                }}
              >
                Cancelar
              </button>
            </div>
          </form>
        )}
        {code ? (
          <AccessCodeResult
            name={name}
            code={code.code}
            expired={codeExpired}
            busy={busy}
            checkedWithoutEntry={checkedWithoutEntry}
            onCopyFailed={() => setError('Não deu para copiar sozinho. Selecione o texto e copie.')}
            onCheck={() =>
              void run(async () => {
                setCheckedWithoutEntry(!(await load()))
              })
            }
          />
        ) : null}
        {error ? (
          <div role="alert" className="rounded-2xl bg-destructive/10 p-4 text-sm">
            <p>{error}</p>
            {reauth ? (
              <Link
                href={`/minha-familia/confirmar?next=${encodeURIComponent(`/minha-familia/crianca/${profileId}?aba=aparelhos`)}`}
                className="mt-2 inline-flex min-h-11 items-center font-bold underline"
              >
                Entrar novamente como responsável
              </Link>
            ) : !prepared || grants === null ? (
              <button
                type="button"
                className={`${SECONDARY_ACTION} mt-2`}
                disabled={busy}
                onClick={() =>
                  void run(async () => {
                    await load()
                    setPrepared(true)
                  })
                }
              >
                Tentar novamente
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
      <aside className="flex flex-col gap-4">
        {liveCount > 0 ? (
          <section className="flex gap-3 rounded-2xl bg-(--sucesso-tint) p-5 text-sm">
            <ShieldCheck
              className="mt-0.5 size-5 shrink-0 text-(--success-foreground)"
              aria-hidden="true"
            />
            <p>
              <strong>Acesso preparado.</strong> No aparelho autorizado, {name} escolhe Eu sou
              criador(a) e clica no próprio perfil para continuar até o prazo terminar.
            </p>
          </section>
        ) : null}
        {pinRequired !== null ? (
          <StudyPin
            key={profileId}
            name={name}
            enabled={pinRequired}
            busy={busy}
            save={(pin) =>
              run(async () => {
                await studyRequest('/api/study/grants', { profileId, pin }, 'PATCH')
                setPinRequired(pin !== null)
              })
            }
          />
        ) : null}
        <section className="sz-card flex flex-col gap-2 p-5 text-sm">
          <h3 className="font-extrabold">Bom saber</h3>
          <p className="text-muted-foreground">
            Cada navegador conta como um aparelho. Limpar os cookies ou usar uma janela anônima pode
            exigir outro código. A autorização deste filho não libera os irmãos.
          </p>
          <p className="text-muted-foreground">
            Este prazo permite entrar sem pedir um código. Ele não altera a validade dos cursos ou
            da assinatura.
          </p>
          <Link
            href="/ajuda"
            className="mt-1 inline-flex min-h-11 items-center gap-1 self-start font-bold text-primary"
          >
            Precisa de ajuda? <ChevronRight className="size-4" aria-hidden="true" />
          </Link>
        </section>
      </aside>
      <RevokeAccessDialog
        grant={revoking}
        name={name}
        busy={busy}
        onCancel={() => setRevoking(null)}
        onConfirm={() => {
          if (revoking) change(revoking, { action: 'revoke' }, () => setRevoking(null))
        }}
      />
      <RenewAccessDialog
        key={`renew-${renewing?.id ?? 'none'}`}
        grant={renewing}
        name={name}
        busy={busy}
        onCancel={() => setRenewing(null)}
        onConfirm={(durationDays) => {
          if (renewing) change(renewing, { action: 'renew', durationDays }, () => setRenewing(null))
        }}
      />
      <RenameAccessDialog
        key={`rename-${renaming?.id ?? 'none'}`}
        grant={renaming}
        busy={busy}
        onCancel={() => setRenaming(null)}
        onConfirm={(newLabel) => {
          if (renaming)
            change(renaming, { action: 'rename', label: newLabel }, () => setRenaming(null))
        }}
      />
    </section>
  )
}
