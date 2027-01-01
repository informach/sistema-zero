'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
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
import { Ban, Check, Info, Pencil, Plus, Tablet } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { z } from 'zod'
import { OptionsMenu } from '@/app/(app)/minha-familia/_components/parent-ui'
import { childHref } from '@/app/(app)/minha-familia/parent-routes'
import { BotaoDeAbertura } from '@/components/familia/botao-de-abertura'
import { ChildAvatar, useChildTone } from '@/components/familia/child-tone'
import {
  ConfirmarLink,
  useConfirmarQueEVoce,
} from '@/components/familia/confirmar/confirmar-dialogo'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import { SalvoComDesfazer, SucessoCalmo, useSalvoComDesfazer } from '@/components/familia/estados'
import { MesaDialogo } from '@/components/familia/mesa-dialogo'
import { cn } from '@/lib/cn'
import { type AcaoDeConfirmar, confirmarHref } from '@/lib/confirmar'
import { fraseDoAcessoPreparado } from '@/lib/estados'
import type { Read } from '@/lib/home-data'
import {
  accessEndPreviewPhrase,
  formatAccessEnd,
  formatAccessShortDate,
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
type Aparelhos = { grants: StudyGrantView[]; pinRequired: boolean | null }

/**
 * No Família o aparelho da criança é autorizado só por código: este navegador é o do responsável, e
 * a criança entra no Sistema Zero Kids, que tem os próprios cookies de aparelho. A entrega deste
 * aparelho à criança (encerrando a sessão adulta) é do 1.7.
 */
const GRANT_MODE = 'code'

/** O que muda quando um código é usado (o último uso fica de fora: muda a cada entrada). */
function grantSignature(grant: StudyGrantView): string {
  return `${grant.continuous ? 'continuous' : grant.expiresAt}|${grant.revokedAt ?? ''}`
}

/** O prazo na tabela: a etiqueta com o estado escrito (nunca só cor). */
function Prazo({ grant, state }: { grant: StudyGrantView; state: GrantState }) {
  if (state === 'revoked') return <span className="sz-tag">Acesso encerrado</span>
  if (state === 'expired') return <span className="sz-tag sz-tag-erro">Acesso terminou</span>
  if (grant.continuous) return <span className="sz-tag sz-tag-ok">Contínuo</span>
  return (
    <span className={cn('sz-tag', state === 'expiring' ? 'sz-tag-atencao' : 'sz-tag-ok')}>
      {state === 'expiring' ? 'Vence' : 'Até'} {formatAccessEnd(grant.expiresAt)}
    </span>
  )
}

const PASSOS = ['Dar um nome', 'Digitar o código', 'Pronto'] as const

/**
 * Os aparelhos de casa da criança (Mesa da família, lote 3, 16/12/2026; pranchas CriancaLimites e
 * CriancaAparelhos): o cartão "Aparelhos" com a tabela (aparelho, desde, último uso, prazo e
 * ações; no celular, cada linha vira um bloco) e "Autorizar aparelho", que abre o diálogo em três
 * passos (dar um nome, digitar o código, pronto). Os tablets da escola entram na tabela como uma
 * linha que a família só vê (`escola`). O PIN do perfil fica no cartão de baixo.
 *
 * Com `inicial`, a lista veio do servidor; sem ele, a tela lê sozinha ao abrir.
 */
export function StudyDeviceManager({
  profileId,
  name,
  accountId,
  onGrants,
  inicial,
  escola = false,
  band = null,
  photoUrl = null,
}: {
  profileId: string
  name: string
  accountId: string
  /** A lista real a cada leitura: o cartão da criança e o guia dos pais seguem ela. */
  onGrants?: (profileId: string, grants: StudyGrantView[]) => void
  inicial?: Read<Aparelhos>
  /** A criança tem matrícula ativa: os tablets da escola aparecem na tabela. */
  escola?: boolean
  band?: AgeBand | null
  photoUrl?: string | null
}) {
  const tone = useChildTone(band)
  const [grants, setGrants] = useState<StudyGrantView[] | null>(
    inicial?.state === 'ok' ? inicial.value.grants : null,
  )
  const [pinRequired, setPinRequired] = useState<boolean | null>(
    inicial?.state === 'ok' ? inicial.value.pinRequired : null,
  )
  const [readFailed, setReadFailed] = useState(inicial?.state === 'falhou')
  const [prepared, setPrepared] = useState(inicial?.state === 'ok')
  const [adding, setAdding] = useState(false)
  const [label, setLabel] = useState('Computador de casa')
  const [duration, setDuration] = useState<StudyDuration>(90)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  // A ação que pediu o login recente (o "Você pediu" do diálogo); `null` sem esse pedido.
  const [reauth, setReauth] = useState<AcaoDeConfirmar | null>(null)
  const confirmar = useConfirmarQueEVoce()
  const [code, setCode] = useState<CodeView | null>(null)
  const [codeExpired, setCodeExpired] = useState(false)
  const [checkedWithoutEntry, setCheckedWithoutEntry] = useState(false)
  const [joined, setJoined] = useState<StudyGrantView | null>(null)
  const [revoking, setRevoking] = useState<StudyGrantView | null>(null)
  const [renewing, setRenewing] = useState<StudyGrantView | null>(null)
  const [renaming, setRenaming] = useState<StudyGrantView | null>(null)
  // Mesa da família, lote 7: o "salvo" com o Desfazer de 8 s. Encerrar o acesso não se desfaz no
  // servidor (o acesso encerrado fica fechado): o aviso oferece "Autorizar de novo", que abre o
  // código com o mesmo nome. Mudar o nome se desfaz de verdade; renovar só avisa.
  const salvo = useSalvoComDesfazer()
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
    setReadFailed(false)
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
  const readOnOpen = useRef(inicial === undefined)
  useEffect(() => {
    let cancelled = false
    if (readOnOpen.current)
      void load()
        .then(() => {
          if (!cancelled) setPrepared(true)
        })
        .catch(() => {
          if (!cancelled) setReadFailed(true)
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
  async function run(action: () => Promise<void>, pedido: AcaoDeConfirmar = 'mudar-aparelho') {
    setBusy(true)
    setError('')
    setReauth(null)
    try {
      await action()
      return true
    } catch (err) {
      setRevoking(null)
      setRenewing(null)
      setRenaming(null)
      setError(studyErrorMessage(err))
      setReauth(
        err instanceof StudyRequestError && err.code === 'PARENT_REAUTH_REQUIRED' ? pedido : null,
      )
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
    }, 'autorizar-aparelho')
  }
  function change(
    grant: StudyGrantView,
    body: Record<string, unknown>,
    after: () => void,
    aviso?: Parameters<typeof salvo.mostrar>[0],
  ) {
    return run(async () => {
      await studyRequest(`/api/study/grants/${grant.id}`, body, 'PATCH')
      after()
      if (aviso) salvo.mostrar(aviso)
      await load()
    })
  }
  function open(withLabel?: string) {
    if (withLabel !== undefined) {
      setLabel(withLabel)
      setDuration(0)
    }
    setAdding(true)
    setCode(null)
    setJoined(null)
    setError('')
    setCheckedWithoutEntry(false)
    codeBaseline.current = null
  }
  function close() {
    // Fechar descarta o rascunho: ele não pode reabrir o formulário depois.
    clearDraft()
    codeBaseline.current = null
    setAdding(false)
    setCode(null)
    setCheckedWithoutEntry(false)
  }
  const durationLabel = STUDY_DURATIONS.find((option) => option.value === duration)?.label ?? ''
  const endPhrase = accessEndPreviewPhrase(duration)
  const liveCount = grants?.filter((grant) => grantIsLive(grant)).length ?? 0
  const step = joined && adding ? 2 : code ? 1 : 0
  const errorBox = error ? (
    <div role="alert" className="rounded-[14px] bg-(--erro-suave) p-4 text-[0.9rem]">
      <p>{error}</p>
      {reauth ? (
        // Mesa da família, lote 7: o diálogo abre no lugar; o link fica como reserva sem JS.
        // Confirmado, o aviso sai e a pessoa repete o pedido (o formulário continua como estava).
        <ConfirmarLink
          href={confirmarHref(childHref(profileId, 'limites'), reauth)}
          onAbrir={() =>
            confirmar.pedir({ tipo: reauth, crianca: name }, () => {
              setError('')
              setReauth(null)
            })
          }
          className="mt-1 inline-flex min-h-11 items-center font-bold underline"
        />
      ) : null}
    </div>
  ) : null
  return (
    <>
      <section
        aria-labelledby="device-title"
        // A tabela vira blocos pela largura do CARTÃO (na coluna de Limites ele é estreito mesmo
        // no computador): as ações do aparelho não passam da borda.
        className="@container sz-card flex min-w-0 flex-col gap-3 p-5 max-md:p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <h2 id="device-title" tabIndex={-1} className="sz-h2 outline-none">
            Aparelhos
          </h2>
          <BotaoDeAbertura
            aviso="Abrindo a configuração do aparelho…"
            className="sz-btn sz-btn-sm min-h-11 text-[0.85rem] gap-2"
            disabled={!prepared || busy}
            onAbrir={() => open()}
          >
            <Plus aria-hidden="true" />
            Autorizar aparelho
          </BotaoDeAbertura>
        </div>
        {grants === null && !readFailed ? (
          <p role="status" className="text-[0.85rem] text-muted-foreground">
            Buscando aparelhos…
          </p>
        ) : null}
        {readFailed && grants === null ? (
          <NaoDeuParaLer
            retrying={busy}
            onRetry={() =>
              void run(async () => {
                await load()
                setPrepared(true)
              }).then((ok) => {
                if (!ok) setReadFailed(true)
              })
            }
          >
            Os aparelhos autorizados continuam entrando.
          </NaoDeuParaLer>
        ) : null}
        {grants !== null && liveCount === 0 ? (
          <p className="sz-cartao-parte flex items-start gap-2.5 rounded-[12px] px-3.5 py-3 text-[0.9rem]">
            <Tablet className="mt-0.5 size-5 shrink-0 text-(--parte)" aria-hidden="true" />
            <span>
              <b>{name} ainda não tem aparelho de casa autorizado.</b> Gere um código e digite no
              aparelho em que {name} vai criar.
            </span>
          </p>
        ) : null}
        {joined && !adding ? <ChildJoinedNotice name={name} label={joined.label} /> : null}
        <SalvoComDesfazer controle={salvo} />
        {grants?.length || (escola && grants !== null) ? (
          <table className="sz-tabela @max-2xl:block">
            <thead className="@max-2xl:sr-only">
              <tr>
                <th scope="col">Aparelho</th>
                <th scope="col">Desde</th>
                <th scope="col">Último uso</th>
                <th scope="col">Prazo</th>
                <th scope="col">
                  <span className="sr-only">Ações</span>
                </th>
              </tr>
            </thead>
            <tbody className="@max-2xl:flex @max-2xl:flex-col">
              {grants?.map((grant) => {
                const state = grantState(grant)
                const live = state === 'active' || state === 'expiring'
                return (
                  <tr key={grant.id} className={LINHA}>
                    <td className={cn(CELULA, '@max-2xl:col-span-2')}>
                      <b className="[overflow-wrap:anywhere]">{grant.label}</b>
                      {grant.isCurrentDevice ? (
                        <span className="block text-[0.85rem] text-muted-foreground">
                          Este navegador
                        </span>
                      ) : null}
                    </td>
                    <td className={CELULA} data-rotulo="Desde">
                      {grant.createdAt ? formatAccessShortDate(grant.createdAt) : ''}
                    </td>
                    <td className={CELULA} data-rotulo="Último uso">
                      {grant.lastUsedAt
                        ? formatAccessShortDate(grant.lastUsedAt)
                        : 'Ainda não usado'}
                    </td>
                    <td className={cn(CELULA, '@max-2xl:col-span-2')} data-rotulo="Prazo">
                      <Prazo grant={grant} state={state} />
                    </td>
                    <td className={cn(CELULA, '@max-2xl:col-span-2')}>
                      {live ? (
                        <div className="flex items-center justify-end gap-1 @max-2xl:justify-start">
                          <BotaoDeAbertura
                            aviso="Abrindo as opções de prazo…"
                            disabled={busy}
                            onAbrir={() => setRenewing(grant)}
                            className="sz-btn-outline sz-btn-sm min-h-11 text-[0.85rem]"
                          >
                            Renovar prazo
                          </BotaoDeAbertura>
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
                      ) : (
                        <BotaoDeAbertura
                          aviso="Abrindo a configuração do aparelho…"
                          className="sz-btn-outline sz-btn-sm min-h-11 text-[0.85rem]"
                          disabled={!prepared || busy}
                          aria-label={`Autorizar de novo: ${grant.label}`}
                          onAbrir={() => open(grant.label)}
                        >
                          Autorizar de novo
                        </BotaoDeAbertura>
                      )}
                    </td>
                  </tr>
                )
              })}
              {escola ? (
                <tr className={LINHA}>
                  <td className={cn(CELULA, '@max-2xl:col-span-2')}>
                    <b>Tablets da escola</b>
                    <span className="block text-[0.85rem] text-muted-foreground">
                      Cuidados pela escola. {name} entra com o crachá, só na escola, e o tempo neles
                      não entra no limite de casa.
                    </span>
                  </td>
                  <td className={cn(CELULA, '@max-2xl:hidden')} />
                  <td className={cn(CELULA, '@max-2xl:hidden')} />
                  <td
                    className={cn(CELULA, '@max-2xl:col-span-2 text-muted-foreground')}
                    data-rotulo="Prazo"
                  >
                    A escola decide
                  </td>
                  <td className={cn(CELULA, '@max-2xl:hidden')} />
                </tr>
              ) : null}
            </tbody>
          </table>
        ) : null}
        {grants !== null ? (
          <p className="text-[0.85rem] text-muted-foreground">
            Cada navegador conta como um aparelho: limpar os cookies ou usar uma janela anônima pode
            pedir outro código. A autorização de {name} não libera os irmãos, e o prazo não muda a
            validade dos cursos.
          </p>
        ) : null}
        {!adding ? errorBox : null}
      </section>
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
      <MesaDialogo
        open={adding}
        onClose={close}
        tinted
        wide
        style={tone}
        title={`Autorizar um aparelho para ${name}`}
        icon={<ChildAvatar name={name} band={band} photoUrl={photoUrl} />}
        footer={
          step === 0 ? (
            <>
              <button type="button" className="sz-btn-quiet" disabled={busy} onClick={close}>
                Cancelar
              </button>
              <button
                type="submit"
                form="device-form"
                className="sz-btn"
                disabled={busy || !prepared || label.trim().length < 2}
              >
                {busy ? 'Preparando…' : 'Gerar código'}
              </button>
            </>
          ) : step === 1 ? (
            <div className="flex w-full flex-wrap justify-between gap-3">
              <button
                type="button"
                className="sz-btn-quiet"
                disabled={busy}
                onClick={() => void create()}
              >
                Gerar outro código
              </button>
              <button
                type="button"
                className="sz-btn"
                disabled={busy || codeExpired}
                onClick={() =>
                  void run(async () => {
                    setCheckedWithoutEntry(!(await load()))
                  })
                }
              >
                Pronto, já digitei
              </button>
            </div>
          ) : (
            <button type="button" className="sz-btn" onClick={close}>
              Voltar
            </button>
          )
        }
      >
        <div className="flex flex-col gap-5">
          <ol aria-label="Passos" className="flex flex-wrap gap-x-4.5 gap-y-2">
            {PASSOS.map((passo, index) => (
              <li
                key={passo}
                aria-current={index === step ? 'step' : undefined}
                className={cn(
                  'flex items-center gap-2 font-extrabold text-[0.85rem]',
                  index <= step ? 'text-foreground' : 'text-muted-foreground',
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'grid size-7 place-items-center rounded-full border-2 text-[0.85rem]',
                    index < step
                      ? 'border-(--ok) bg-(--ok) text-(--pen-cartao)'
                      : index === step
                        ? 'border-(--parte) bg-(--parte) text-(--pen-cartao)'
                        : 'border-(--linha-forte)',
                  )}
                >
                  {index < step ? <Check className="size-4" /> : index + 1}
                </span>
                {passo}
                {index < step ? <span className="sr-only"> (feito)</span> : null}
              </li>
            ))}
          </ol>
          {step === 0 ? (
            <form
              id="device-form"
              className="flex flex-col gap-4"
              onSubmit={(event) => {
                event.preventDefault()
                void create()
              }}
            >
              <Field label="Nome do aparelho" htmlFor="device-label">
                <Input
                  id="device-label"
                  value={label}
                  maxLength={60}
                  onChange={(event) => setLabel(event.target.value)}
                  placeholder="Ex.: notebook da sala"
                  disabled={busy}
                  className="min-h-11 rounded-[12px] px-4"
                />
              </Field>
              <DurationChips
                legend="Por quanto tempo?"
                value={duration}
                onChange={setDuration}
                disabled={busy}
                describedBy="device-end"
              />
              <p id="device-end" className="font-bold text-[0.9rem]">
                {duration === 365
                  ? `${durationLabel}: o acesso expira após 365 dias sem entrar.`
                  : `Se o código for usado hoje, termina ${endPhrase}.`}
              </p>
              <p className="text-[0.85rem] text-muted-foreground">
                Em casa, você pode escolher o acesso contínuo. Em um aparelho emprestado, prefira
                somente hoje. Você pode encerrar antes.
              </p>
            </form>
          ) : step === 1 && code ? (
            <>
              <p className="text-[0.9rem]">
                <span className="text-muted-foreground">Nome do aparelho: </span>
                <b className="[overflow-wrap:anywhere]">{label}</b>
              </p>
              <AccessCodeResult
                name={name}
                code={code.code}
                expired={codeExpired}
                onCopyFailed={() =>
                  setError('Não deu para copiar sozinho. Selecione o texto e copie.')
                }
              />
              {checkedWithoutEntry ? (
                <p role="status" className="text-[0.9rem]">
                  Ainda não. Quando {name} digitar o código, o aparelho aparece na lista.
                </p>
              ) : null}
            </>
          ) : joined ? (
            <SucessoCalmo
              cartao={false}
              titulo="Acesso preparado"
              texto={fraseDoAcessoPreparado({
                aparelho: joined.label,
                nome: name,
                ate: joined.expiresAt,
                continuo: joined.continuous,
              })}
            />
          ) : null}
          {step < 2 ? (
            <div className="sz-flat flex items-start gap-2.5 text-[0.85rem]">
              <Info className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <p>
                O aparelho fica ligado só a {name}. O prazo aparece em Limites e aparelhos, onde
                você renova ou encerra o acesso quando quiser.
              </p>
            </div>
          ) : null}
          {errorBox}
        </div>
      </MesaDialogo>
      <RevokeAccessDialog
        grant={revoking}
        name={name}
        busy={busy}
        onCancel={() => setRevoking(null)}
        onConfirm={() => {
          if (revoking) {
            const encerrado = revoking
            void change(encerrado, { action: 'revoke' }, () => setRevoking(null), {
              mensagem: `Acesso encerrado: ${encerrado.label}.`,
              rotulo: 'Autorizar de novo',
              desfazer: () => {
                open(encerrado.label)
                return true
              },
            })
          }
        }}
      />
      <RenewAccessDialog
        key={`renew-${renewing?.id ?? 'none'}`}
        grant={renewing}
        name={name}
        busy={busy}
        onCancel={() => setRenewing(null)}
        onConfirm={(durationDays) => {
          if (renewing)
            void change(renewing, { action: 'renew', durationDays }, () => setRenewing(null), {
              mensagem: `Prazo renovado: ${renewing.label}.`,
            })
        }}
      />
      <RenameAccessDialog
        key={`rename-${renaming?.id ?? 'none'}`}
        grant={renaming}
        busy={busy}
        onCancel={() => setRenaming(null)}
        onConfirm={(newLabel) => {
          if (renaming) {
            const antes = renaming
            void change(antes, { action: 'rename', label: newLabel }, () => setRenaming(null), {
              mensagem: `Nome mudado para ${newLabel}.`,
              desfazer: () =>
                change(antes, { action: 'rename', label: antes.label }, () => undefined),
            })
          }
        }}
      />
      {confirmar.dialogo}
    </>
  )
}

/** No celular, a linha da tabela vira um bloco de duas colunas com o rótulo de cada dado. */
const LINHA =
  '@max-2xl:grid @max-2xl:grid-cols-2 @max-2xl:gap-x-3 @max-2xl:gap-y-1.5 @max-2xl:border-border @max-2xl:border-b @max-2xl:py-3'
const CELULA =
  '@max-2xl:block @max-2xl:border-0 @max-2xl:p-0 @max-2xl:before:block @max-2xl:before:font-extrabold @max-2xl:before:text-[0.85rem] @max-2xl:before:text-muted-foreground @max-2xl:before:uppercase @max-2xl:before:content-[attr(data-rotulo)]'
