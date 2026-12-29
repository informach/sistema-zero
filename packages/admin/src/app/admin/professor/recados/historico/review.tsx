'use client'

import { Button } from '@sistemazero/ui/button'
import { useRef, useState } from 'react'
import {
  type Candidate,
  caseReference,
  type Operation,
  type Plan,
  type Report,
  reconciled,
  type Source,
} from '@/lib/recados-historico'

type Overview = { source: Source; plans: { id: string; itemCount: number; createdAt: string }[] }
type Inspection = {
  state: string
  planId: string
  conversationId: string
  currentSourceHash: string
  done: boolean
  identity: { record: unknown; hash: string }
  thread: { subjectId: string }
  messages: {
    id: string
    authorRole: string
    body: string
    createdAt: string
    helpContext: unknown
  }[]
  staffReadCount: number
  currentReview: null | {
    classification: { id: string; planId: string; decision: { state: string } }
    reason: string
  }
}
type Receipt = {
  id: string
  planId: string
  conversationId: string
  sourceHash: string
  messageCount: number
  staffReadCount: number
  availability?: string
}
const endpoint = '/api/admin/recados-historico'
async function read<T>(operation?: Operation, body?: unknown, id?: string): Promise<T> {
  const response = await fetch(id ? `${endpoint}?plan=${encodeURIComponent(id)}` : endpoint, {
    cache: 'no-store',
    ...(operation
      ? {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ operation, body }),
        }
      : {}),
  })
  if (!response.ok)
    throw new Error(
      'A operação não foi confirmada. Confira a sessão e releia o estado antes de tentar de novo. Código ' +
        response.status,
    )
  return response.json()
}
const freezeReason = 'Pausa das escritas antigas para a conferência e a migração dos recados.'
const reason =
  'Transferência de recado revisado com preservação do conteúdo e das leituras da equipe.'
function verifyReceipt(row: Receipt, plan: Plan, item: Candidate) {
  if (
    !row.id ||
    row.planId !== plan.id ||
    row.conversationId !== item.id ||
    row.sourceHash !== item.sourceHash ||
    row.messageCount !== item.messageCount ||
    row.staffReadCount !== item.staffReadCount
  )
    throw new Error('O recibo diverge da captura. Verifique a origem.')
}

export function Review() {
  const [overview, setOverview] = useState<Overview>()
  const [plan, setPlan] = useState<Plan>()
  const [review, setReview] = useState<{ item: Candidate; detail: Inspection }>()
  const [why, setWhy] = useState('')
  const [report, setReport] = useState<Report>()
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const lock = useRef(false)
  const source = overview?.source
  const frozen = source?.mode === 'frozen'
  function run(task: () => Promise<void>) {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    setNotice('')
    void task()
      .catch((e: unknown) =>
        setNotice(e instanceof Error ? e.message : 'Falha ao consultar o estado.'),
      )
      .finally(() => {
        lock.current = false
        setBusy(false)
      })
  }
  async function refresh() {
    setReport(undefined)
    setPlan(undefined)
    setReview(undefined)
    setOverview(undefined)
    setOverview(await read<Overview>())
  }
  async function inspect(batch: Plan, item: Candidate) {
    setReview(undefined)
    setWhy('')
    const detail = await read<Inspection>('cases/inspect', {
      ...caseReference(batch, item),
      limit: 100,
    })
    if (
      detail.state !== 'current' ||
      !detail.done ||
      detail.conversationId !== item.id ||
      detail.thread.subjectId !== item.subjectId ||
      detail.currentSourceHash !== item.sourceHash ||
      detail.planId !== batch.id ||
      detail.messages.length !== item.messageCount ||
      detail.staffReadCount !== item.staffReadCount
    )
      throw new Error('Caso incompleto ou alterado. A classificação está bloqueada.')
    setReview({ detail, item })
  }
  async function decide(kind: 'learner_profile' | 'adult_account' | 'needs_review') {
    if (!plan || !review || !frozen || why.trim().length < 20) return
    const { item, detail } = review
    setReport(undefined)
    await read('decisions', {
      ...caseReference(plan, item),
      id: crypto.randomUUID(),
      expectedIdentityHash: detail.identity.hash,
      replaces: detail.currentReview?.classification.id ?? null,
      reason: why.trim(),
      decision:
        kind === 'needs_review'
          ? { state: kind }
          : { state: 'classified', basis: 'reviewed_personal_history', subjectKind: kind },
    })
    await inspect(plan, item)
    setNotice('Revisão registrada. Confira a decisão antes da cópia.')
  }
  async function transfer() {
    const choice = review?.detail.currentReview?.classification
    if (
      !frozen ||
      !plan ||
      !review ||
      choice?.decision.state !== 'classified' ||
      choice.planId !== plan.id
    )
      return
    setReport(undefined)
    const { item } = review
    // O id da decisão é estável nas duas tabelas de recibos independentes.
    // Uma resposta perdida permite repetir o mesmo comando com o mesmo operador.
    const command = {
      ...caseReference(plan, item),
      id: choice.id,
      classificationId: choice.id,
      expectedFreezeVersion: source.version,
      reason,
    }
    const backup = await read<Receipt>('backups', { ...command, retentionDays: 7 })
    verifyReceipt(backup, plan, item)
    if (backup.availability !== 'retained' || backup.id !== choice.id)
      throw new Error('A cópia de segurança está indisponível.')
    const result = await read<Receipt>('imports', { ...command, backupId: backup.id })
    verifyReceipt(result, plan, item)
    setReview(undefined)
    setNotice(
      'Cópia conferida. Mensagens preservadas — ' +
        result.messageCount +
        '. Leituras preservadas — ' +
        result.staffReadCount +
        '.',
    )
  }
  const proof = report && plan && source && reconciled(plan, source, report)
  return (
    <main className="mx-auto max-w-4xl space-y-5 p-6">
      <h1 className="text-2xl font-semibold">Migração dos Recados</h1>
      <p>
        Uso exclusivo da administração. Confira o backup da base e interrompa as gravações antigas
        antes da pausa. A pausa bloqueia os envios até a ativação.
      </p>
      <p role="status">{busy ? 'Conferindo…' : notice}</p>
      <fieldset disabled={busy} className="space-y-4">
        <Button onClick={() => run(refresh)}>Consultar estado atual</Button>
        {overview && source && (
          <section className="space-y-3">
            <p>
              Origem {source.mode} · versão {source.version}
            </p>
            {source.mode === 'legacy' && (
              <Button
                variant="outline"
                onClick={() =>
                  run(async () => {
                    if (
                      !window.confirm(
                        'O backup foi conferido e os gravadores antigos foram interrompidos? Pausar os Recados até concluir a migração?',
                      )
                    )
                      return
                    await read('source/freeze', {
                      id: crypto.randomUUID(),
                      action: 'freeze',
                      expectedVersion: source.version,
                      reason: freezeReason,
                    })
                    await refresh()
                  })
                }
              >
                Pausar gravações antigas
              </Button>
            )}
            {frozen && (
              <>
                <Button
                  onClick={() =>
                    run(async () => {
                      const { plan: captured } = await read<{ plan: Plan }>('plans', {
                        id: crypto.randomUUID(),
                        after: null,
                        limit: 200,
                        reason: freezeReason,
                      })
                      await refresh()
                      setPlan(captured)
                    })
                  }
                >
                  Capturar histórico
                </Button>
                {overview.plans.map((row) => (
                  <div key={row.id}>
                    <Button
                      variant="outline"
                      onClick={() =>
                        run(async () => {
                          setReport(undefined)
                          setReview(undefined)
                          setPlan(undefined)
                          setPlan(await read<Plan>(undefined, undefined, row.id))
                        })
                      }
                    >
                      Abrir captura de {new Date(row.createdAt).toLocaleString('pt-BR')} ·{' '}
                      {row.itemCount} conversas
                    </Button>
                  </div>
                ))}
              </>
            )}
          </section>
        )}
        {plan && frozen && (
          <section className="space-y-4">
            <h2 className="font-semibold">Conversas da captura</h2>
            <div className="flex flex-wrap gap-2">
              {plan.candidates.map((item, i) => (
                <Button
                  key={item.id}
                  variant="outline"
                  onClick={() => run(() => inspect(plan, item))}
                >
                  {i + 1} · {item.messageCount} msg · {item.staffReadCount} leituras
                </Button>
              ))}
            </div>
            {review && (
              <article className="space-y-3 rounded-lg border p-4">
                <h3 className="font-semibold">Conferência individual</h3>
                <p>
                  Confira o contexto, o responsável de origem e as datas. Em caso de dúvida,
                  mantenha em revisão. Um identificador igual em duas contas não comprova a
                  titularidade.
                </p>
                <pre className="whitespace-pre-wrap break-all text-sm">
                  {JSON.stringify(
                    {
                      origem: review.detail.thread,
                      identidade: review.detail.identity.record,
                      revisao: review.detail.currentReview,
                    },
                    null,
                    2,
                  )}
                </pre>
                {review.detail.messages.map((msg) => (
                  <div key={msg.id} className="border-l-2 pl-3">
                    <p>
                      {msg.authorRole} · {msg.createdAt}
                    </p>
                    <p className="whitespace-pre-wrap break-words">{msg.body}</p>
                    {msg.helpContext != null && (
                      <pre className="whitespace-pre-wrap break-all text-sm">
                        {JSON.stringify(msg.helpContext, null, 2)}
                      </pre>
                    )}
                  </div>
                ))}
                <label className="block">
                  Justificativa da decisão, com ao menos 20 caracteres e sem copiar dados pessoais
                  <textarea
                    className="block w-full rounded border p-2"
                    value={why}
                    maxLength={2000}
                    onChange={(e) => setWhy(e.target.value)}
                  />
                </label>
                <div className="flex flex-wrap gap-2">
                  <Button
                    disabled={why.trim().length < 20}
                    onClick={() => run(() => decide('learner_profile'))}
                  >
                    Histórico pessoal infantil
                  </Button>
                  <Button
                    disabled={why.trim().length < 20}
                    onClick={() => run(() => decide('adult_account'))}
                  >
                    Histórico pessoal adulto
                  </Button>
                  <Button
                    variant="outline"
                    disabled={why.trim().length < 20}
                    onClick={() => run(() => decide('needs_review'))}
                  >
                    Manter em revisão
                  </Button>
                </div>
                {review.detail.currentReview?.classification.decision.state === 'classified' &&
                  review.detail.currentReview.classification.planId === plan.id && (
                    <Button onClick={() => run(transfer)}>
                      Guardar backup por 7 dias e importar esta conversa
                    </Button>
                  )}
              </article>
            )}
            <Button
              variant="outline"
              onClick={() =>
                run(async () => {
                  setReport(undefined)
                  setReport(
                    await read<Report>('reconciliations', {
                      planId: plan.id,
                      expectedPlanHash: plan.sourceHash,
                      expectedFreezeVersion: source.version,
                    }),
                  )
                })
              }
            >
              Conferir toda a captura
            </Button>
            {report && (
              <p>
                {proof
                  ? 'Toda a origem foi conferida.'
                  : 'Há pendências. Confira as conversas e o alcance da captura.'}
              </p>
            )}
            {report?.items.map((row, i) => (
              <div key={row.conversationId}>
                {i + 1} · {row.messageCount} mensagens · {row.staffReadCount} leituras ·{' '}
                {row.issues.join(', ') || 'sem divergências'}
              </div>
            ))}
            {proof && (
              <Button
                onClick={() =>
                  run(async () => {
                    if (
                      !window.confirm(
                        'Confirmar a ativação dos Recados após a conferência integral desta captura?',
                      )
                    )
                      return
                    setReport(undefined)
                    await read('source/activate', {
                      action: 'activate',
                      id: crypto.randomUUID(),
                      expectedVersion: source.version,
                      plans: [{ planId: plan.id, expectedPlanHash: plan.sourceHash }],
                      reason:
                        'Ativação após conferência da origem completa e das mensagens e leituras importadas.',
                    })
                    await refresh()
                  })
                }
              >
                Ativar os Recados migrados
              </Button>
            )}
          </section>
        )}
      </fieldset>
    </main>
  )
}
