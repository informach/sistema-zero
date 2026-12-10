'use client'

import {
  isSchoolChargeKind,
  isSchoolDay,
  isSchoolMonth,
  SCHOOL_CHARGE_DUE_DAY,
  SCHOOL_CHARGE_KIND_LABELS,
  SCHOOL_CHARGE_KINDS,
  SCHOOL_PIX_TEXT_MAX,
  type SchoolChargeKind,
  type SchoolChargeView,
  type SchoolContractView,
} from '@sistemazero/core/institutions'
import { formatSchoolCents, schoolMonthlyPrice } from '@sistemazero/core/school-pricing'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card, CardContent } from '@sistemazero/ui/card'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { Spinner } from '@sistemazero/ui/spinner'
import { Textarea } from '@sistemazero/ui/textarea'
import { useState } from 'react'
import { toast } from 'sonner'
import { useConfirm } from '@/components/admin/use-confirm'
import { FileUploader, type UploadedFile } from '@/components/media/file-uploader'
import { apiSend } from '@/lib/api'
import {
  billableContract,
  CHARGE_STATUS_TONE,
  chargeStateText,
  currentContract,
  INVOICE_FILE_TYPE,
  invoiceKeyFromReference,
  monthLabel,
  type SchoolTabProps,
  schoolErrorMessage,
  seatsLabel,
} from '@/lib/schools'

/** O mês que o formulário sugere: o de hoje, puxado para dentro da vigência do contrato. */
function suggestedMonth(contract: SchoolContractView, today: string): string {
  const month = today.slice(0, 7)
  const first = contract.startsOn.slice(0, 7)
  const last = contract.endsOn?.slice(0, 7) ?? null
  if (month < first) return first
  if (last && month > last) return last
  return month
}

/** O valor que a cobrança vai ter: o serviço calcula de novo na hora de gravar. */
function amountFor(contract: SchoolContractView, kind: SchoolChargeKind): number {
  return kind === 'mensal'
    ? schoolMonthlyPrice(contract.seats, contract.priceBands).totalCents
    : contract.implantationCents
}

function NewChargeForm({
  schoolId,
  contract,
  readOnly,
  onSaved,
}: {
  schoolId: string
  contract: SchoolContractView
  /** Só leitura: o formulário aparece apagado (quem registra é Admin). */
  readOnly: boolean
  onSaved: () => void | Promise<void>
}) {
  const today = saoPauloDayKey()
  const [kind, setKind] = useState<SchoolChargeKind>('mensal')
  const [month, setMonth] = useState(suggestedMonth(contract, today))
  const [dueOn, setDueOn] = useState('')
  const [pixText, setPixText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const amount = amountFor(contract, kind)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (readOnly) return
    if (kind === 'mensal' && !isSchoolMonth(month)) return setError('Escolha o mês da cobrança.')
    if (dueOn && !isSchoolDay(dueOn))
      return setError('Escolha um dia de verdade para o vencimento.')
    setError(null)
    setSaving(true)
    try {
      await apiSend(`/api/admin/schools/${schoolId}/contracts/${contract.id}/charges`, 'POST', {
        kind,
        ...(kind === 'mensal' ? { month } : {}),
        ...(dueOn ? { dueOn } : {}),
        ...(pixText.trim() ? { pixText: pixText.trim() } : {}),
      })
      toast.success(
        kind === 'mensal'
          ? `Cobrança de ${monthLabel(month)} registrada.`
          : 'Cobrança da implantação registrada.',
      )
      setPixText('')
      setDueOn('')
      await onSaved()
    } catch (err) {
      setError(schoolErrorMessage(err, 'Não foi possível registrar a cobrança.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card>
      <CardContent className="p-5">
        <form noValidate onSubmit={submit} aria-label="Nova cobrança">
          <fieldset disabled={readOnly} className="min-w-0 space-y-4">
            <h3 className="font-semibold text-lg">Nova cobrança</h3>
            <div className="grid gap-4 md:grid-cols-3">
              <Field label="Tipo" htmlFor="cobranca-tipo">
                <Select
                  id="cobranca-tipo"
                  value={kind}
                  onChange={(e) => {
                    if (isSchoolChargeKind(e.target.value)) setKind(e.target.value)
                  }}
                >
                  {SCHOOL_CHARGE_KINDS.map((k) => (
                    <option key={k} value={k}>
                      {SCHOOL_CHARGE_KIND_LABELS[k]}
                    </option>
                  ))}
                </Select>
              </Field>
              {kind === 'mensal' ? (
                <Field label="Mês" htmlFor="cobranca-mes" hint="Dentro da vigência do contrato.">
                  <Input
                    id="cobranca-mes"
                    type="month"
                    value={month}
                    onChange={(e) => setMonth(e.target.value)}
                  />
                </Field>
              ) : null}
              <Field
                label="Vencimento"
                htmlFor="cobranca-vencimento"
                hint={`Sem data, vence no dia ${SCHOOL_CHARGE_DUE_DAY} (ou hoje, se o dia ${SCHOOL_CHARGE_DUE_DAY} já passou).`}
              >
                <Input
                  id="cobranca-vencimento"
                  type="date"
                  value={dueOn}
                  onChange={(e) => setDueOn(e.target.value)}
                />
              </Field>
            </div>
            <Field
              label="Texto do Pix (copia e cola)"
              htmlFor="cobranca-pix"
              hint="Opcional agora. Dá para colar depois, enquanto a cobrança estiver em aberto."
            >
              <Textarea
                id="cobranca-pix"
                value={pixText}
                onChange={(e) => setPixText(e.target.value)}
                maxLength={SCHOOL_PIX_TEXT_MAX}
                rows={3}
              />
            </Field>
            <p className="rounded-xl bg-muted/40 p-3 text-sm">
              Valor: <b data-testid="valor-da-cobranca">{formatSchoolCents(amount)}</b>
              {kind === 'mensal'
                ? ` (${seatsLabel(contract.seats)}, pelas faixas do contrato)`
                : ' (a implantação do contrato, cobrada uma vez)'}
              . O valor sai do contrato na hora de registrar.
            </p>
            {error ? (
              <p role="alert" className="text-destructive text-sm">
                {error}
              </p>
            ) : null}
            <Button type="submit" disabled={saving || readOnly} aria-busy={saving || undefined}>
              {saving ? <Spinner /> : null}
              Registrar a cobrança
            </Button>
          </fieldset>
        </form>
      </CardContent>
    </Card>
  )
}

/** O Pix colado numa cobrança em aberto. */
function PixForm({
  schoolId,
  charge,
  onDone,
}: {
  schoolId: string
  charge: SchoolChargeView
  onDone: (changed: boolean) => void
}) {
  const [text, setText] = useState(charge.pixText ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save(event: React.FormEvent) {
    event.preventDefault()
    setSaving(true)
    setError(null)
    try {
      await apiSend(`/api/admin/schools/${schoolId}/charges/${charge.id}`, 'PATCH', {
        pixText: text.trim() || null,
      })
      toast.success(text.trim() ? 'Pix salvo.' : 'Pix apagado.')
      onDone(true)
    } catch (err) {
      setError(schoolErrorMessage(err, 'Não foi possível salvar o Pix.'))
      setSaving(false)
    }
  }

  return (
    <form noValidate onSubmit={save} aria-label="Texto do Pix" className="space-y-2">
      <Field label="Texto do Pix (copia e cola)" htmlFor={`pix-${charge.id}`}>
        <Textarea
          id={`pix-${charge.id}`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={SCHOOL_PIX_TEXT_MAX}
          rows={3}
        />
      </Field>
      {error ? (
        <p role="alert" className="text-destructive text-sm">
          {error}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={saving}>
          {saving ? <Spinner /> : null}
          Salvar o Pix
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={saving}
          onClick={() => onDone(false)}
        >
          Cancelar
        </Button>
      </div>
    </form>
  )
}

/**
 * Aba Cobranças (G5, "Cobranças"): registrar a cobrança do mês (o valor sai das faixas e das vagas
 * do contrato) ou a implantação, colar o texto do Pix, enviar o arquivo da nota fiscal (o upload
 * privado do Admin; o serviço guarda a chave), marcar como paga e cancelar.
 */
export function SchoolCharges({ schoolId, detail, canWrite, onChanged }: SchoolTabProps) {
  const { school } = detail
  const today = saoPauloDayKey()
  const billable = billableContract(school.contracts)
  const current = currentContract(school.contracts)
  const [editingPix, setEditingPix] = useState<string | null>(null)
  const [uploadingFor, setUploadingFor] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const { confirm, confirmDialog } = useConfirm()

  async function send(
    charge: SchoolChargeView,
    suffix: string,
    body: unknown,
    success: string,
    fallback: string,
  ): Promise<void> {
    setBusy(charge.id)
    try {
      await apiSend(
        `/api/admin/schools/${schoolId}/charges/${charge.id}${suffix}`,
        suffix ? 'POST' : 'PATCH',
        body,
      )
      toast.success(success)
      await onChanged()
    } catch (error) {
      toast.error(schoolErrorMessage(error, fallback))
    } finally {
      setBusy(null)
    }
  }

  async function invoiceUploaded(charge: SchoolChargeView, file: UploadedFile) {
    setUploadingFor(null)
    // A nota é um PDF: o seletor só sugere; aqui a escolha é conferida (e o serviço confere a chave).
    if (file.fileType !== INVOICE_FILE_TYPE) {
      toast.error(
        'A nota fiscal precisa ser um arquivo PDF. Escolha o PDF da nota e envie de novo.',
      )
      return
    }
    const key = invoiceKeyFromReference(file.url)
    if (!key) {
      toast.error(
        'O arquivo subiu, mas a chave dele não vale para a nota. Envie o PDF de novo, com o nome terminando em .pdf.',
      )
      return
    }
    await send(
      charge,
      '',
      { invoiceStorageKey: key },
      'Nota fiscal guardada.',
      'A nota subiu, mas não foi guardada na cobrança. Envie de novo.',
    )
  }

  const title = (charge: SchoolChargeView) =>
    charge.kind === 'mensal' ? monthLabel(charge.month) : SCHOOL_CHARGE_KIND_LABELS.implantacao

  return (
    <div className="space-y-6">
      {billable ? (
        <NewChargeForm
          schoolId={schoolId}
          contract={billable}
          readOnly={!canWrite}
          onSaved={onChanged}
        />
      ) : null}
      {!billable ? (
        <Card>
          <CardContent className="p-5 text-sm">
            {current?.status === 'rascunho'
              ? 'O contrato ainda é um rascunho. Ative o contrato antes de cobrar.'
              : 'Esta escola ainda não tem contrato para cobrar.'}
          </CardContent>
        </Card>
      ) : null}

      <section aria-labelledby="cobrancas-lista" className="space-y-3">
        <h3 id="cobrancas-lista" className="font-semibold text-lg">
          Cobranças
        </h3>
        {school.charges.length === 0 ? (
          <p className="text-muted-foreground text-sm">Nenhuma cobrança registrada ainda.</p>
        ) : (
          <Card className="overflow-x-auto p-0">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left">
                <tr>
                  <th scope="col" className="p-3 font-medium">
                    Mês
                  </th>
                  <th scope="col" className="p-3 font-medium">
                    Vagas
                  </th>
                  <th scope="col" className="p-3 font-medium">
                    Valor
                  </th>
                  <th scope="col" className="p-3 font-medium">
                    Situação
                  </th>
                  <th scope="col" className="p-3 font-medium">
                    Pix
                  </th>
                  <th scope="col" className="p-3 font-medium">
                    Nota fiscal
                  </th>
                  <th scope="col" className="p-3 font-medium">
                    <span className="sr-only">Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {school.charges.map((charge) => (
                  <tr key={charge.id} className="border-t align-top">
                    <th scope="row" className="p-3 text-left font-semibold">
                      {title(charge)}
                    </th>
                    <td className="p-3">
                      {charge.seats === null ? '1 unidade' : seatsLabel(charge.seats)}
                    </td>
                    <td className="p-3">{formatSchoolCents(charge.amountCents)}</td>
                    <td className="p-3">
                      <Badge variant={CHARGE_STATUS_TONE[charge.status]}>
                        {chargeStateText(charge, today)}
                      </Badge>
                    </td>
                    <td className="p-3">
                      {editingPix === charge.id ? (
                        <PixForm
                          schoolId={schoolId}
                          charge={charge}
                          onDone={(changed) => {
                            setEditingPix(null)
                            if (changed) void onChanged()
                          }}
                        />
                      ) : charge.pixText ? (
                        'Pix colado'
                      ) : (
                        'Sem Pix'
                      )}
                    </td>
                    <td className="p-3">
                      {uploadingFor === charge.id ? (
                        <div className="min-w-56 space-y-2">
                          <FileUploader
                            accept="application/pdf,.pdf"
                            label="Escolher o PDF da nota"
                            onUploaded={(file) => void invoiceUploaded(charge, file)}
                          />
                          <Button size="sm" variant="outline" onClick={() => setUploadingFor(null)}>
                            Cancelar
                          </Button>
                        </div>
                      ) : charge.invoiceStorageKey ? (
                        'Nota enviada'
                      ) : (
                        'Sem nota'
                      )}
                    </td>
                    <td className="p-3">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        {charge.status === 'aberta' && editingPix !== charge.id ? (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={!canWrite || busy === charge.id}
                            onClick={() => setEditingPix(charge.id)}
                          >
                            {charge.pixText ? 'Trocar o Pix' : 'Colar o Pix'}
                          </Button>
                        ) : null}
                        {charge.status !== 'cancelada' && uploadingFor !== charge.id ? (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={!canWrite || busy === charge.id}
                            onClick={() => setUploadingFor(charge.id)}
                          >
                            {charge.invoiceStorageKey ? 'Trocar a nota' : 'Enviar a nota'}
                          </Button>
                        ) : null}
                        {charge.status === 'aberta' ? (
                          <>
                            <Button
                              size="sm"
                              disabled={!canWrite || busy === charge.id}
                              onClick={() =>
                                confirm({
                                  title: 'Marcar como paga?',
                                  message: `${title(charge)}: ${formatSchoolCents(charge.amountCents)}. A data do pagamento fica a de agora.`,
                                  confirmText: 'Marcar como paga',
                                  cancelText: 'Voltar',
                                  onConfirm: () =>
                                    send(
                                      charge,
                                      '/paid',
                                      {},
                                      'Cobrança marcada como paga.',
                                      'Não foi possível marcar como paga.',
                                    ),
                                })
                              }
                            >
                              Marcar como paga
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              disabled={!canWrite || busy === charge.id}
                              onClick={() =>
                                confirm({
                                  title: 'Cancelar a cobrança?',
                                  message: `${title(charge)} deixa de valer. Dá para registrar a do mesmo mês de novo.`,
                                  confirmText: 'Cancelar a cobrança',
                                  cancelText: 'Voltar',
                                  confirmVariant: 'destructive',
                                  onConfirm: () =>
                                    send(
                                      charge,
                                      '/cancel',
                                      {},
                                      'Cobrança cancelada.',
                                      'Não foi possível cancelar.',
                                    ),
                                })
                              }
                            >
                              Cancelar
                            </Button>
                          </>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}
        <p className="text-muted-foreground text-xs">
          A gestão vê o Pix só enquanto a cobrança está em aberto. O link para baixar a nota chega
          com o app Escola.
        </p>
      </section>
      {confirmDialog}
    </div>
  )
}
