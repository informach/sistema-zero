'use client'

import type {
  FamilyRenewalCancelRequest,
  FamilyRenewalPage,
  FamilyRenewalReceipt,
} from '@sistemazero/core/commerce/family-renewal'
import { useLearningRequestInstance } from '@sistemazero/member-shell/lib/learning-request-instance'
import { Button } from '@sistemazero/ui/button'
import { useCallback, useId, useRef, useState } from 'react'
import {
  type CaptureRenewalInstance,
  RENEWAL_STATUS,
  readOwnedRenewalContracts,
  readRenewalContracts,
  readRenewalFamilies,
  renewalDate,
  renewalFamilyKey,
  renewalFamilyLabel,
  renewalKey,
  type ScopedRenewalContract,
} from '@/lib/family-renewal'
import { FamilyRenewalDialog } from './family-renewal-dialog'
import { useFamilyRenewalPage } from './use-family-renewal-page'

export function FamilyRenewalSection({ viewerId }: { viewerId: string }) {
  return <FamilyRenewalView key={viewerId} viewerId={viewerId} />
}

type RenewalContext = {
  viewerId: string
  capture: CaptureRenewalInstance
  onSessionEnd: () => void
}

function FamilyRenewalView({ viewerId }: { viewerId: string }) {
  const [mode, setMode] = useState<'family' | 'owned'>('family')
  const [ended, setEnded] = useState(false)
  const endedRef = useRef(false)
  const onSessionEnd = useCallback(() => {
    endedRef.current = true
    setEnded(true)
  }, [])
  const captureInstance = useLearningRequestInstance('family-renewal', onSessionEnd)
  const capture = useCallback(() => {
    const current = captureInstance()
    return () => !endedRef.current && current()
  }, [captureInstance])
  if (ended)
    return (
      <p role="alert">
        A sessão ou a permissão mudou. Reabra Compras e assinatura para conferir seus contratos.
      </p>
    )
  return (
    <section
      aria-labelledby="renovacao-titulo"
      className="sz-card flex min-w-0 flex-col gap-4 p-6 md:p-8"
    >
      <div className="flex flex-col gap-1.5">
        <h2 id="renovacao-titulo" className="sz-h3">
          Renovação do pacote familiar
        </h2>
        <p className="text-muted-foreground">
          Os dois adultos que administram a cobrança podem conferir e interromper a renovação. O
          período já pago continua. Você também pode conferir os contratos que comprou, mesmo se já
          tiver saído da família.
        </p>
      </div>
      <div role="group" aria-label="Contratos a conferir" className="flex flex-wrap gap-3">
        <Button
          className="max-w-full whitespace-normal"
          variant="outline"
          aria-pressed={mode === 'family'}
          onClick={() => setMode('family')}
        >
          Famílias que administro
        </Button>
        <Button
          className="max-w-full whitespace-normal"
          variant="outline"
          aria-pressed={mode === 'owned'}
          onClick={() => setMode('owned')}
        >
          Contratos que comprei
        </Button>
      </div>
      {mode === 'owned' ? (
        <FamilyRenewalContracts
          key="owned"
          viewerId={viewerId}
          capture={capture}
          onSessionEnd={onSessionEnd}
        />
      ) : (
        <FamilyRenewalDirectory viewerId={viewerId} capture={capture} onSessionEnd={onSessionEnd} />
      )}
    </section>
  )
}

function FamilyRenewalDirectory({ viewerId, capture, onSessionEnd }: RenewalContext) {
  const familySelectId = useId()
  const read = useCallback(
    (cursor: string | null, signal: AbortSignal) => readRenewalFamilies(viewerId, cursor, signal),
    [viewerId],
  )
  const page = useFamilyRenewalPage({ read, identity: renewalFamilyKey, capture, onSessionEnd })
  const [selected, setSelected] = useState('')
  const familyId =
    selected || (page.items.length === 1 && !page.nextCursor ? page.items[0]?.familyId : '')
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {page.loading ? <p role="status">Conferindo suas famílias…</p> : null}
      {page.error ? <p role="alert">Não conseguimos conferir suas famílias agora.</p> : null}
      {page.loaded && !page.items.length && !page.error ? (
        <p>
          Você não administra a cobrança de nenhuma família. Em Contratos que comprei, pode conferir
          suas próprias compras.
        </p>
      ) : null}
      {page.items.length ? (
        <div className="flex min-w-0 flex-col gap-2">
          <label htmlFor={familySelectId} className="font-semibold">
            Família
          </label>
          <select
            id={familySelectId}
            className="w-full min-w-0 rounded-lg border border-border bg-background p-3 text-foreground"
            value={familyId}
            onChange={(event) => setSelected(event.target.value)}
          >
            <option value="">Escolha a família</option>
            {page.items.map((family) => (
              <option key={family.familyId} value={family.familyId}>
                {renewalFamilyLabel(family)}
              </option>
            ))}
          </select>
        </div>
      ) : null}
      {page.nextCursor || page.error ? (
        <Button
          variant="outline"
          className="self-start whitespace-normal"
          disabled={page.loading}
          onClick={() => void page.load(page.nextCursor)}
        >
          {page.error ? 'Conferir famílias de novo' : 'Ver mais famílias'}
        </Button>
      ) : null}
      {familyId ? (
        <FamilyRenewalContracts
          key={familyId}
          viewerId={viewerId}
          familyId={familyId}
          capture={capture}
          onSessionEnd={onSessionEnd}
        />
      ) : null}
    </div>
  )
}

function FamilyRenewalContracts({
  viewerId,
  familyId,
  capture,
  onSessionEnd,
}: RenewalContext & { familyId?: string }) {
  const read = useCallback(
    (cursor: FamilyRenewalPage['nextCursor'], signal: AbortSignal) =>
      familyId
        ? readRenewalContracts(viewerId, familyId, cursor, signal)
        : readOwnedRenewalContracts(viewerId, cursor, signal),
    [viewerId, familyId],
  )
  const page = useFamilyRenewalPage({ read, identity: renewalKey, capture, onSessionEnd })
  const [confirming, setConfirming] = useState<{
    contract: ScopedRenewalContract
    command: FamilyRenewalCancelRequest
  } | null>(null)
  const [notice, setNotice] = useState('')
  const [reminders, setReminders] = useState<Record<string, 30 | 60 | undefined>>({})
  const reminderSelectId = useId()
  // A resposta pode se perder. Fechar e reabrir o diálogo conserva o mesmo pedido.
  const commands = useRef(new Map<string, FamilyRenewalCancelRequest>())
  function open(contract: ScopedRenewalContract) {
    const key = renewalKey(contract)
    const command: FamilyRenewalCancelRequest = commands.current.get(key) ?? {
      operationId: crypto.randomUUID(),
      familyId: contract.familyId,
      target: contract.target,
      confirmed: true,
      ...(reminders[key] ? { reminderDays: reminders[key] } : {}),
    }
    setConfirming({ contract, command })
  }
  function received(receipt: FamilyRenewalReceipt) {
    commands.current.delete(receipt.target.subscriptionId)
    setConfirming(null)
    setNotice(
      receipt.state === 'canceled'
        ? 'Renovação interrompida. O período já pago continua.'
        : receipt.state === 'needs_review'
          ? 'Pedido registrado. Precisamos conferir a interrupção; procure o Atendimento.'
          : 'Pedido registrado. Acompanhe aqui a confirmação da interrupção.',
    )
    const status = receipt.state === 'requested' ? 'cancellation_pending' : receipt.state
    page.setState((previous) => ({
      ...previous,
      items: previous.items.map((item) =>
        item.target.subscriptionId === receipt.target.subscriptionId ? { ...item, status } : item,
      ),
    }))
  }
  return (
    <div className="flex min-w-0 flex-col gap-4">
      {notice ? <p role="status">{notice}</p> : null}
      {page.loading ? <p role="status">Conferindo os contratos…</p> : null}
      {page.error ? (
        <p role="alert">
          Não conseguimos conferir os contratos agora. Tente de novo antes de alterar a renovação.
        </p>
      ) : null}
      {page.loaded && !page.loading && !page.items.length && !page.error ? (
        <p>
          {familyId
            ? 'Não há assinatura com renovação para conferir nesta família.'
            : 'Não há assinatura familiar comprada por você para conferir.'}
        </p>
      ) : null}
      <ul className="flex min-w-0 flex-col divide-y divide-border">
        {page.items.map((contract) => (
          <li
            key={renewalKey(contract)}
            className="flex min-w-0 flex-wrap items-center gap-3 py-4 first:pt-0 last:pb-0"
          >
            <div className="flex min-w-0 flex-1 basis-[16rem] flex-col gap-1 [overflow-wrap:anywhere]">
              <p className="font-bold">{contract.label}</p>
              <p>{RENEWAL_STATUS[contract.status]}</p>
              {contract.paidUntil ? (
                <p className="text-muted-foreground">
                  Período pago até {renewalDate(contract.paidUntil)}.
                </p>
              ) : null}
              {contract.status === 'needs_review' ? (
                <p>Procure o Atendimento para conferir este pedido.</p>
              ) : null}
              {contract.pauseAvailable &&
              (contract.status === 'renewing' || contract.status === 'pending') ? (
                <div className="flex flex-col gap-2">
                  <label htmlFor={`${reminderSelectId}-${renewalKey(contract)}`}>
                    Ao interromper a renovação
                  </label>
                  <select
                    id={`${reminderSelectId}-${renewalKey(contract)}`}
                    className="w-full min-w-0 rounded-lg border border-border bg-background p-3 text-foreground"
                    value={reminders[renewalKey(contract)] ?? ''}
                    disabled={
                      page.loading || page.error || commands.current.has(renewalKey(contract))
                    }
                    onChange={(event) => {
                      const value = event.target.value
                      setReminders((previous) => ({
                        ...previous,
                        [renewalKey(contract)]:
                          value === '30' ? 30 : value === '60' ? 60 : undefined,
                      }))
                    }}
                  >
                    <option value="">Sem lembrete de retorno</option>
                    <option value="30">Lembrar o titular em 30 dias</option>
                    <option value="60">Lembrar o titular em 60 dias</option>
                  </select>
                </div>
              ) : null}
            </div>
            {contract.status === 'renewing' || contract.status === 'pending' ? (
              <Button
                variant="outline"
                className="max-w-full whitespace-normal"
                disabled={page.loading || page.error}
                onClick={() => open(contract)}
              >
                Interromper renovação
              </Button>
            ) : null}
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-3">
        <Button variant="outline" disabled={page.loading} onClick={() => void page.load(null)}>
          Atualizar contratos
        </Button>
        {page.nextCursor ? (
          <Button
            variant="outline"
            disabled={page.loading}
            onClick={() => void page.load(page.nextCursor)}
          >
            Ver mais contratos
          </Button>
        ) : null}
      </div>
      {confirming ? (
        <FamilyRenewalDialog
          viewerId={viewerId}
          {...confirming}
          capture={capture}
          onSessionEnd={onSessionEnd}
          onClose={() => setConfirming(null)}
          onReceipt={received}
          onAttempt={() =>
            commands.current.set(renewalKey(confirming.contract), confirming.command)
          }
        />
      ) : null}
    </div>
  )
}
