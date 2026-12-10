'use client'

import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card } from '@sistemazero/ui/card'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Spinner } from '@sistemazero/ui/spinner'
import { useCallback, useEffect, useRef, useState } from 'react'
import { AdminHeader } from '@/components/admin/admin-header'
import { LoadError } from '@/components/admin/empty-state'
import { TransicaoTabs } from '@/components/admin/section-tabs'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import {
  CREATION_CUT_FLOW,
  CREATION_CUT_ROLLBACK,
  type CreationCutApplyResult,
  type CreationCutInventorySummary,
  type CreationCutPreview,
  type CreationCutStatus,
  type CreationCutStepInfo,
  type CreationCutSummary,
  creationCutDrainText,
  creationCutErrorMessage,
  creationCutProgressText,
  creationCutSourceText,
  creationCutStateText,
  creationCutSummaryLabel,
  newCreationCutOperation,
} from '@/lib/creation-cut'
import { STEP_UP_PROOF_REFUSAL_CODES } from '@/lib/session-step-up'

const OPERATION_KEY = 'virada-das-criacoes-operacao'

/** A rodada (a operação do CLI): a mesma em toda a página, guardada só neste navegador. */
function storedOperation() {
  try {
    const value = window.sessionStorage.getItem(OPERATION_KEY)
    if (value && /^[0-9a-f-]{36}$/.test(value)) return value
  } catch {}
  return newCreationCutOperation()
}
function saveOperation(value: string) {
  try {
    window.sessionStorage.setItem(OPERATION_KEY, value)
  } catch {}
}

/**
 * Virada das criações (lote V7b-admin). O estado, o inventário e um cartão por passo: "Ver prévia",
 * depois a palavra e "Aplicar". O Members confere tudo de novo; a página só explica e pede.
 */
export function CreationCutClient() {
  const [operation, setOperation] = useState<string>(''),
    [status, setStatus] = useState<CreationCutStatus | null>(null),
    [statusFailed, setStatusFailed] = useState<string | null>(null),
    [inventory, setInventory] = useState<CreationCutInventorySummary | null>(null),
    [inventoryFailed, setInventoryFailed] = useState<string | null>(null),
    [stepUp, setStepUp] = useState(false)
  const mounted = useRef(true)
  useEffect(() => {
    mounted.current = true
    const value = storedOperation()
    saveOperation(value)
    setOperation(value)
    return () => {
      mounted.current = false
    }
  }, [])

  const loadStatus = useCallback(async () => {
    setStatusFailed(null)
    try {
      const value = await apiGet<CreationCutStatus>('/api/creation-cut/status')
      if (mounted.current) setStatus(value)
    } catch (cause) {
      if (mounted.current) setStatusFailed(creationCutErrorMessage(cause as ApiError))
    }
  }, [])
  const loadInventory = useCallback(async () => {
    setInventoryFailed(null)
    try {
      const value = await apiGet<CreationCutInventorySummary>('/api/creation-cut/inventory')
      if (mounted.current) setInventory(value)
    } catch (cause) {
      if (mounted.current) setInventoryFailed(creationCutErrorMessage(cause as ApiError))
    }
  }, [])
  useEffect(() => {
    void loadStatus()
    void loadInventory()
  }, [loadStatus, loadInventory])

  function newRound() {
    const value = newCreationCutOperation()
    saveOperation(value)
    setOperation(value)
  }

  const afterApply = () => {
    void loadStatus()
    void loadInventory()
  }

  return (
    <div className="space-y-6">
      <AdminHeader
        title="Virada das criações"
        description="Passa as criações do armazenamento antigo para o novo, um passo por vez. Cada passo mostra uma prévia antes de gravar."
        community={false}
      />
      <TransicaoTabs />

      <Card className="space-y-3 p-4 sm:p-6" data-status>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Como está agora</h2>
          <Button variant="outline" size="sm" onClick={() => void loadStatus()}>
            Atualizar
          </Button>
        </div>
        {statusFailed ? (
          <p role="alert" className="text-sm">
            {statusFailed}
          </p>
        ) : !status ? (
          <Spinner />
        ) : (
          <dl className="grid gap-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="font-medium">Ambiente</dt>
              <dd>{status.environment === 'staging' ? 'Staging' : 'Banco local'}</dd>
            </div>
            <div>
              <dt className="font-medium">Fonte das criações</dt>
              <dd data-source>{creationCutSourceText(status.sourceMode)}</dd>
            </div>
            <div>
              <dt className="font-medium">Sujeitos com criações antigas</dt>
              <dd>
                {status.subjects.importable} de {status.subjects.total} importáveis
              </dd>
            </div>
            <div>
              <dt className="font-medium">Corte</dt>
              <dd data-cut>{creationCutStateText(status.cut?.state ?? null)}</dd>
            </div>
            <div>
              <dt className="font-medium">Pré-cópia dos arquivos</dt>
              <dd data-precopies>{creationCutProgressText(status.precopies)}</dd>
            </div>
            {status.cut ? (
              <div>
                <dt className="font-medium">Importação</dt>
                <dd>
                  {status.cut.commits} de {status.cut.items} chaves importadas.{' '}
                  {creationCutProgressText(status.cut.objects)}
                </dd>
              </div>
            ) : null}
          </dl>
        )}
      </Card>

      <Card className="space-y-3 p-4 sm:p-6" data-inventory>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">Inventário</h2>
          <Button variant="outline" size="sm" onClick={() => void loadInventory()}>
            Ler de novo
          </Button>
        </div>
        {inventoryFailed ? (
          <LoadError what="o inventário" onRetry={() => void loadInventory()} />
        ) : !inventory ? (
          <Spinner />
        ) : (
          <div className="space-y-2 text-sm">
            <p data-blocked>
              {inventory.blocked
                ? 'Há bloqueios: resolva antes de seguir.'
                : 'Nenhum bloqueio no inventário.'}
            </p>
            {inventory.blockers.length ? (
              <ul className="list-disc pl-5">
                {inventory.blockers.map((entry) => (
                  <li key={entry.code}>
                    Bloqueio: {entry.label} ({entry.count})
                  </li>
                ))}
              </ul>
            ) : null}
            {inventory.notices.length ? (
              <ul className="list-disc pl-5">
                {inventory.notices.map((entry) => (
                  <li key={entry.code}>
                    Aviso: {entry.label} ({entry.count})
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        )}
      </Card>

      <Card className="space-y-2 p-4 sm:p-6">
        <h2 className="text-lg font-semibold">Rodada</h2>
        <p className="text-sm">
          Todos os passos desta página usam a mesma rodada ({operation.slice(0, 8)}). Aplicar de
          novo um passo da mesma rodada continua de onde parou. Depois de uma desativação, comece
          uma rodada nova antes de ativar de novo.
        </p>
        <Button variant="outline" size="sm" onClick={newRound}>
          Começar uma rodada nova
        </Button>
      </Card>

      {stepUp ? <StepUpPanel onDone={() => setStepUp(false)} /> : null}

      <h2 className="text-lg font-semibold">Os passos</h2>
      {CREATION_CUT_FLOW.map((info, index) => (
        <div key={info.card} className="space-y-4">
          <StepCard
            info={info}
            index={index + 1}
            operation={operation}
            sourceMode={status?.sourceMode ?? null}
            onApplied={afterApply}
            onStepUp={() => setStepUp(true)}
          />
          {info.card === 'precopy' || info.card === 'precopy-delta' ? (
            <BytesWorkerCard status={status} />
          ) : null}
        </div>
      ))}

      <h2 className="text-lg font-semibold">Voltar atrás</h2>
      <p className="text-sm">
        Só antes de qualquer escrita nova no armazenamento novo. Depois disso, a virada só segue
        para frente.
      </p>
      {CREATION_CUT_ROLLBACK.map((info) => (
        <StepCard
          key={info.card}
          info={info}
          operation={operation}
          onApplied={afterApply}
          onStepUp={() => setStepUp(true)}
        />
      ))}
    </div>
  )
}

/** O trabalhador dos bytes roda fora da página (no community-kids, pelo operador). */
function BytesWorkerCard({ status }: { status: CreationCutStatus | null }) {
  return (
    <Card className="space-y-2 p-4 sm:p-6" data-bytes-worker>
      <h3 className="font-semibold">Copiar os bytes</h3>
      <p className="text-sm">
        A cópia dos arquivos roda no serviço community-kids, pelo trabalhador dos bytes. No
        computador da operação, com a CLI do Railway logada:
      </p>
      <pre className="overflow-x-auto rounded bg-muted p-2 text-xs">
        bun scripts/criacoes/copiar-bytes.ts --ambiente staging --confirmar COPIAR-BYTES
      </pre>
      <p className="text-sm">
        Repita até a pré-cópia mostrar todos os arquivos medidos.{' '}
        {status ? creationCutProgressText(status.precopies) : null}
      </p>
    </Card>
  )
}

function SummaryList({ summary }: { summary: CreationCutSummary }) {
  const entries = Object.entries(summary)
  if (!entries.length) return <p className="text-sm">Sem contagens.</p>
  return (
    <ul className="grid gap-1 text-sm sm:grid-cols-2">
      {entries.map(([key, value]) => (
        <li key={key}>
          <span className="font-medium">{creationCutSummaryLabel(key)}:</span>{' '}
          {typeof value === 'number'
            ? value
            : Object.entries(value).length
              ? Object.entries(value)
                  .map(([name, count]) => `${name} ${count}`)
                  .join(', ')
              : 'nenhum'}
        </li>
      ))}
    </ul>
  )
}

function StepCard({
  info,
  index,
  operation,
  sourceMode = null,
  onApplied,
  onStepUp,
}: {
  info: CreationCutStepInfo
  index?: number
  operation: string
  /** A fonte de agora: com ela virada, a ancoragem mostra os textos de depois da virada. */
  sourceMode?: string | null
  onApplied: () => void
  onStepUp: () => void
}) {
  const [preview, setPreview] = useState<CreationCutPreview | null>(null),
    [result, setResult] = useState<CreationCutApplyResult | null>(null),
    [word, setWord] = useState(''),
    [skipsWord, setSkipsWord] = useState(''),
    [forceWord, setForceWord] = useState(''),
    [busy, setBusy] = useState<'preview' | 'apply' | null>(null),
    [error, setError] = useState<string | null>(null)
  const title = index ? `${index}. ${info.title}` : info.title
  const texts = sourceMode === 'canonical' && info.afterVirada ? info.afterVirada : info

  async function loadPreview() {
    setBusy('preview')
    setError(null)
    setResult(null)
    try {
      const value = await apiSend<CreationCutPreview>(
        `/api/creation-cut/steps/${info.step}/preview`,
        'POST',
        { operation },
      )
      setPreview(value)
      setWord('')
      setSkipsWord('')
      setForceWord('')
    } catch (cause) {
      setError(creationCutErrorMessage(cause as ApiError))
    } finally {
      setBusy(null)
    }
  }

  async function apply() {
    if (!preview) return
    setBusy('apply')
    setError(null)
    try {
      const value = await apiSend<CreationCutApplyResult>(
        `/api/creation-cut/steps/${info.step}/apply`,
        'POST',
        {
          token: preview.token,
          confirmation: word.trim(),
          ...(preview.requires.acceptSkips && skipsWord.trim()
            ? { acceptSkipsConfirmation: skipsWord.trim() }
            : {}),
          ...(preview.requires.force && forceWord.trim()
            ? { forceConfirmation: forceWord.trim() }
            : {}),
        },
      )
      setResult(value)
      // A ancoragem parcial devolve o selo com a retomada.
      if (value.partial && value.token) setPreview({ ...preview, token: value.token })
      if (!value.partial) setWord('')
      onApplied()
    } catch (cause) {
      const failure = cause as ApiError
      if (failure?.code === 'CREATION_CUT_RECENT_LOGIN_REQUIRED') onStepUp()
      setError(creationCutErrorMessage(failure))
    } finally {
      setBusy(null)
    }
  }

  const drain = preview ? creationCutDrainText(preview.drainReadyAt, Date.now()) : null
  const ready = Boolean(preview && word.trim() === preview.requires.confirmation)
  return (
    <Card className="space-y-3 p-4 sm:p-6" data-step={info.card}>
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-semibold">{title}</h3>
        {preview?.requires.recentLogin ? <Badge variant="outline">Pede login recente</Badge> : null}
      </div>
      <p className="text-sm" data-step-what>
        {texts.what}
      </p>
      <Button variant="outline" onClick={() => void loadPreview()} disabled={busy !== null}>
        {busy === 'preview' ? 'Lendo a prévia...' : 'Ver prévia'}
      </Button>
      {error ? (
        <p role="alert" className="text-sm" data-error>
          {error}
        </p>
      ) : null}
      {preview ? (
        <div className="space-y-3" data-preview>
          <p className="text-sm font-medium">Prévia (nada foi gravado):</p>
          <SummaryList summary={preview.summary} />
          {drain ? <p className="text-sm">{drain}</p> : null}
          {preview.requires.recentLogin ? (
            <p className="text-sm">
              Este passo muda a fonte das criações: ele pede que você tenha entrado ou confirmado a
              sua identidade nos últimos 15 minutos.
            </p>
          ) : null}
          <Field
            label={`Para aplicar, digite ${preview.requires.confirmation}`}
            htmlFor={`virada-${info.card}-word`}
          >
            <Input
              id={`virada-${info.card}-word`}
              value={word}
              autoComplete="off"
              onChange={(event) => setWord(event.target.value)}
            />
          </Field>
          {preview.requires.acceptSkips ? (
            <Field
              label={`Há sujeitos pulados com histórico antigo. Só na staging, para aceitar a lista desta prévia, digite também ${preview.requires.acceptSkips}. Em produção, resolva cada um antes.`}
              htmlFor={`virada-${info.card}-skips`}
            >
              <Input
                id={`virada-${info.card}-skips`}
                value={skipsWord}
                autoComplete="off"
                onChange={(event) => setSkipsWord(event.target.value)}
              />
            </Field>
          ) : null}
          {preview.requires.force ? (
            <Field
              label={`Algumas linhas importadas mudaram. Para apagar também essas, digite ${preview.requires.force}.`}
              htmlFor={`virada-${info.card}-force`}
            >
              <Input
                id={`virada-${info.card}-force`}
                value={forceWord}
                autoComplete="off"
                onChange={(event) => setForceWord(event.target.value)}
              />
            </Field>
          ) : null}
          <Button onClick={() => void apply()} disabled={busy !== null || !ready}>
            {busy === 'apply' ? 'Aplicando...' : 'Aplicar'}
          </Button>
        </div>
      ) : null}
      {result ? (
        <div className="space-y-2" data-result>
          <p className="text-sm font-medium">
            {result.partial
              ? 'Ainda não terminou: o tempo desta chamada acabou. Aplique de novo para continuar de onde parou.'
              : 'Aplicado.'}
          </p>
          <SummaryList summary={result.summary} />
          {result.partial ? null : <p className="text-sm">{texts.next}</p>}
        </div>
      ) : null}
    </Card>
  )
}

/** Confirmar a identidade (senha ou código) antes dos passos que mudam a fonte. */
function StepUpPanel({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState(''),
    [code, setCode] = useState(''),
    [message, setMessage] = useState<string | null>(null),
    [busy, setBusy] = useState(false)

  async function confirm() {
    setBusy(true)
    setMessage(null)
    try {
      // A senha ou o código errado volta 401 com o código da recusa: fica no painel, sem ir ao
      // login. O 401 da sessão que caiu segue para o login.
      await apiSend(
        '/api/session/step-up',
        'POST',
        code.trim() ? { code: code.trim() } : { password },
        { refusalCodesOn401: STEP_UP_PROOF_REFUSAL_CODES },
      )
      setPassword('')
      setCode('')
      onDone()
    } catch (cause) {
      setMessage(creationCutErrorMessage(cause as ApiError))
    } finally {
      setBusy(false)
    }
  }
  async function requestCode() {
    setBusy(true)
    setMessage(null)
    try {
      await apiSend('/api/session/step-up/request', 'POST')
      setMessage('Mandamos um código para o e-mail da sua conta.')
    } catch (cause) {
      setMessage(creationCutErrorMessage(cause as ApiError))
    } finally {
      setBusy(false)
    }
  }

  // O painel abre acima dos passos: rola até ele, senão quem aplicou um passo lá embaixo não o vê.
  const anchor = useRef<HTMLDivElement>(null)
  useEffect(() => {
    anchor.current?.scrollIntoView?.({ behavior: 'smooth', block: 'center' })
  }, [])

  return (
    <div ref={anchor}>
      <StepUpCard
        password={password}
        code={code}
        message={message}
        busy={busy}
        onPassword={setPassword}
        onCode={setCode}
        onConfirm={() => void confirm()}
        onRequestCode={() => void requestCode()}
        onDone={onDone}
      />
    </div>
  )
}

function StepUpCard({
  password,
  code,
  message,
  busy,
  onPassword,
  onCode,
  onConfirm,
  onRequestCode,
  onDone,
}: {
  password: string
  code: string
  message: string | null
  busy: boolean
  onPassword: (value: string) => void
  onCode: (value: string) => void
  onConfirm: () => void
  onRequestCode: () => void
  onDone: () => void
}) {
  return (
    <Card className="space-y-3 p-4 sm:p-6" data-step-up>
      <h2 className="text-lg font-semibold">Confirme a sua identidade</h2>
      <p className="text-sm">
        Os passos que mudam a fonte das criações pedem um login recente. Digite a senha da sua conta
        ou peça um código por e-mail. Depois, aplique o passo de novo.
      </p>
      <Field label="Senha da sua conta" htmlFor="virada-step-up-password">
        <Input
          id="virada-step-up-password"
          type="password"
          value={password}
          autoComplete="current-password"
          onChange={(event) => onPassword(event.target.value)}
        />
      </Field>
      <Field label="Ou o código do e-mail" htmlFor="virada-step-up-code">
        <Input
          id="virada-step-up-code"
          value={code}
          autoComplete="one-time-code"
          onChange={(event) => onCode(event.target.value)}
        />
      </Field>
      {message ? (
        <p role="status" className="text-sm">
          {message}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button onClick={onConfirm} disabled={busy || (!password && !code.trim())}>
          Confirmar
        </Button>
        <Button variant="outline" onClick={onRequestCode} disabled={busy}>
          Pedir um código por e-mail
        </Button>
        <Button variant="ghost" onClick={onDone} disabled={busy}>
          Fechar
        </Button>
      </div>
    </Card>
  )
}
