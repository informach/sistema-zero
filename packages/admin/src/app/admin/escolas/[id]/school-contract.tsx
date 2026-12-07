'use client'

import {
  isSchoolContractInForce,
  isSchoolDay,
  SCHOOL_CONTRACT_NOTICE_DAYS,
  SCHOOL_CONTRACT_STATUS_LABELS,
  type SchoolContractView,
} from '@sistemazero/core/institutions'
import {
  formatSchoolCents,
  SCHOOL_IMPLANTATION_CENTS,
  SCHOOL_MAX_SEATS,
  SCHOOL_MAX_TEACHERS,
  SCHOOL_MIN_SEATS,
  SCHOOL_PRICE_BANDS,
  type SchoolMonthlyPrice,
  type SchoolPriceBand,
  schoolMonthlyPrice,
} from '@sistemazero/core/school-pricing'
import { saoPauloDayKey } from '@sistemazero/core/time'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card, CardContent } from '@sistemazero/ui/card'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Select } from '@sistemazero/ui/select'
import { Spinner } from '@sistemazero/ui/spinner'
import { useState } from 'react'
import { toast } from 'sonner'
import { useConfirm } from '@/components/admin/use-confirm'
import { apiSend } from '@/lib/api'
import {
  bandRangeLabel,
  CONTRACT_STATUS_TONE,
  centsToReaisInput,
  currentContract,
  formatCnpj,
  formatDay,
  parseReais,
  parseSeats,
  type SchoolTabProps,
  schoolErrorMessage,
  seatsLabel,
} from '@/lib/schools'

/** As linhas do preço do mês, faixa por faixa, como no G5. */
export function PriceLines({
  monthly,
  bands,
}: {
  monthly: SchoolMonthlyPrice
  bands: readonly SchoolPriceBand[]
}) {
  const next = bands.find((band) => band.from > monthly.seats)
  return (
    <div className="space-y-2">
      <ul className="space-y-1 text-sm" aria-label="Preço por faixa">
        {monthly.lines.map((line) => (
          <li key={line.from} className="flex flex-wrap justify-between gap-2">
            <span>
              {seatsLabel(line.seats)} × {formatSchoolCents(line.unitCents)} (
              {bandRangeLabel(bands.find((band) => band.from === line.from) ?? line)})
            </span>
            <span className="font-medium">{formatSchoolCents(line.subtotalCents)}</span>
          </li>
        ))}
      </ul>
      <p className="flex flex-wrap justify-between gap-2 border-t pt-2 font-semibold">
        <span>Por mês</span>
        <span data-testid="valor-do-mes">{formatSchoolCents(monthly.totalCents)}</span>
      </p>
      <p className="text-muted-foreground text-xs">
        {formatSchoolCents(monthly.averageCents)} por vaga em média.
        {next
          ? ` A partir da ${next.from}ª vaga, cada vaga nova sai por ${formatSchoolCents(next.unitCents)}.`
          : ''}
      </p>
    </div>
  )
}

/** As faixas que o contrato guarda (as do dia, congeladas na criação). */
function BandsTable({ bands }: { bands: readonly SchoolPriceBand[] }) {
  return (
    <ul className="grid gap-1 text-sm sm:grid-cols-2" aria-label="Faixas de preço">
      {bands.map((band) => (
        <li key={band.from}>
          {bandRangeLabel(band)}: {formatSchoolCents(band.unitCents)} por vaga
        </li>
      ))}
    </ul>
  )
}

type FormErrors = Partial<Record<'seats' | 'startsOn' | 'endsOn' | 'implantation', string>>

/**
 * O formulário do contrato: novo (o rascunho), mudar o rascunho (tudo) e mudar o que está em vigor
 * (as vagas, os professores e o fim; em aviso, só as vagas e os professores). O preço do mês sai de
 * `schoolMonthlyPrice` com as faixas do contrato (ou as do dia, no novo), enquanto se digita.
 */
function ContractForm({
  schoolId,
  contract,
  readOnly = false,
  onCancel,
  onSaved,
}: {
  schoolId: string
  /** `null` = contrato novo. */
  contract: SchoolContractView | null
  /** Só leitura: o formulário aparece apagado (quem cria o contrato é Admin). */
  readOnly?: boolean
  onCancel: (() => void) | null
  onSaved: () => void
}) {
  const draft = contract === null || contract.status === 'rascunho'
  const noticeGiven = contract?.status === 'em_aviso'
  const bands = contract?.priceBands ?? SCHOOL_PRICE_BANDS
  const [seats, setSeats] = useState(String(contract?.seats ?? SCHOOL_MIN_SEATS))
  const [maxTeachers, setMaxTeachers] = useState(
    String(contract?.maxTeachers ?? SCHOOL_MAX_TEACHERS),
  )
  const [startsOn, setStartsOn] = useState(contract?.startsOn ?? saoPauloDayKey())
  const [endsOn, setEndsOn] = useState(contract?.endsOn ?? '')
  const [implantation, setImplantation] = useState(
    centsToReaisInput(contract?.implantationCents ?? SCHOOL_IMPLANTATION_CENTS),
  )
  const [errors, setErrors] = useState<FormErrors>({})
  const [serverError, setServerError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const parsedSeats = parseSeats(seats)
  const monthly = parsedSeats === null ? null : schoolMonthlyPrice(parsedSeats, bands)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (readOnly) return
    const next: FormErrors = {}
    if (parsedSeats === null)
      next.seats = `O plano vai de ${SCHOOL_MIN_SEATS} a ${SCHOOL_MAX_SEATS.toLocaleString('pt-BR')} vagas.`
    if (draft && !isSchoolDay(startsOn)) next.startsOn = 'Escolha o dia do começo.'
    if (endsOn && !isSchoolDay(endsOn)) next.endsOn = 'Escolha um dia de verdade.'
    else if (endsOn && endsOn < startsOn) next.endsOn = 'O fim não pode vir antes do começo.'
    const implantationCents = parseReais(implantation)
    if (draft && implantationCents === null)
      next.implantation = 'Escreva o valor em reais, como 1.490,00 (zero se não houver).'
    setErrors(next)
    setServerError(null)
    if (Object.keys(next).length > 0 || parsedSeats === null) return
    const fields: Record<string, unknown> = { seats: parsedSeats, maxTeachers: Number(maxTeachers) }
    if (draft) {
      fields.startsOn = startsOn
      fields.implantationCents = implantationCents
    }
    if (!noticeGiven) fields.endsOn = endsOn || null
    setSaving(true)
    try {
      if (contract)
        await apiSend(`/api/admin/schools/${schoolId}/contracts/${contract.id}`, 'PATCH', fields)
      else await apiSend(`/api/admin/schools/${schoolId}/contracts`, 'POST', fields)
      toast.success(contract ? 'Contrato salvo.' : 'Rascunho do contrato criado.')
      onSaved()
    } catch (error) {
      setServerError(schoolErrorMessage(error, 'Não foi possível salvar o contrato.'))
      setSaving(false)
    }
  }

  const title = contract
    ? draft
      ? 'Mudar o rascunho'
      : noticeGiven
        ? 'Mudar as vagas e os professores'
        : 'Mudar as vagas, os professores e o fim'
    : 'Novo contrato'

  return (
    <Card>
      <CardContent className="p-5">
        <form noValidate onSubmit={submit} aria-label={title}>
          <fieldset disabled={readOnly} className="min-w-0 space-y-5">
            <h3 className="font-semibold text-lg">{title}</h3>
            <div className="grid gap-4 md:grid-cols-2">
              <Field
                label="Vagas de alunos"
                htmlFor="contrato-vagas"
                error={errors.seats}
                hint={`Mínimo de ${SCHOOL_MIN_SEATS} vagas. As vagas nunca ficam abaixo dos alunos já nas turmas.`}
              >
                <Input
                  id="contrato-vagas"
                  inputMode="numeric"
                  value={seats}
                  onChange={(e) => setSeats(e.target.value)}
                />
              </Field>
              <Field label="Professores no plano" htmlFor="contrato-professores">
                <Select
                  id="contrato-professores"
                  value={maxTeachers}
                  onChange={(e) => setMaxTeachers(e.target.value)}
                >
                  {Array.from({ length: SCHOOL_MAX_TEACHERS }, (_, i) => String(i + 1)).map((n) => (
                    <option key={n} value={n}>
                      {n === '1' ? 'Até 1 professor' : `Até ${n} professores`}
                    </option>
                  ))}
                </Select>
              </Field>
              {draft ? (
                <Field label="Começo" htmlFor="contrato-comeco" error={errors.startsOn}>
                  <Input
                    id="contrato-comeco"
                    type="date"
                    value={startsOn}
                    onChange={(e) => setStartsOn(e.target.value)}
                  />
                </Field>
              ) : null}
              {noticeGiven ? null : (
                <Field
                  label="Fim combinado"
                  htmlFor="contrato-fim"
                  error={errors.endsOn}
                  hint="Opcional. Sem fim, o contrato segue até o aviso."
                >
                  <Input
                    id="contrato-fim"
                    type="date"
                    value={endsOn}
                    onChange={(e) => setEndsOn(e.target.value)}
                  />
                </Field>
              )}
              {draft ? (
                <Field
                  label="Implantação (R$)"
                  htmlFor="contrato-implantacao"
                  error={errors.implantation}
                  hint="Cobrada uma vez. O padrão é R$ 1.490,00 por unidade."
                >
                  <Input
                    id="contrato-implantacao"
                    inputMode="decimal"
                    value={implantation}
                    onChange={(e) => setImplantation(e.target.value)}
                  />
                </Field>
              ) : null}
            </div>

            <div className="space-y-2 rounded-xl bg-muted/40 p-4">
              <p className="font-medium text-sm">
                {contract ? 'Faixas do contrato' : 'Faixas de hoje (ficam congeladas no contrato)'}
              </p>
              <BandsTable bands={bands} />
              {monthly ? (
                <PriceLines monthly={monthly} bands={bands} />
              ) : (
                <p className="text-muted-foreground text-sm">
                  Digite as vagas para ver o preço do mês.
                </p>
              )}
            </div>

            {serverError ? (
              <p
                role="alert"
                className="rounded-xl bg-destructive/10 px-4 py-3 text-destructive text-sm"
              >
                {serverError}
              </p>
            ) : null}

            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={saving || readOnly} aria-busy={saving || undefined}>
                {saving ? <Spinner /> : null}
                {contract ? 'Salvar o contrato' : 'Criar o rascunho'}
              </Button>
              {onCancel ? (
                <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
                  Cancelar
                </Button>
              ) : null}
            </div>
          </fieldset>
        </form>
      </CardContent>
    </Card>
  )
}

/** O que o contrato faz no Kids e nos cursos da equipe da escola (E6), conforme a situação. */
function effectNote(contract: SchoolContractView): string {
  if (contract.status === 'rascunho')
    return 'O rascunho ainda não dá acesso a ninguém. Ao ativar, cada aluno com matrícula ativa ocupa uma vaga e estuda as trilhas no Kids, e a equipe da escola ganha os cursos das trilhas e da formação.'
  if (contract.status === 'encerrado')
    return 'Encerrado: as vagas dos alunos e a Biblioteca Escolar saíram do Kids, e os cursos das trilhas e da formação fecharam para a equipe.'
  return 'Em vigor: cada aluno com matrícula ativa numa turma ocupa uma vaga e estuda as trilhas no Kids. A equipe da escola tem os cursos das trilhas e da formação enquanto o contrato vale.'
}

function termText(contract: SchoolContractView): string {
  if (contract.endsOn) return `${formatDay(contract.startsOn)} a ${formatDay(contract.endsOn)}`
  return `Desde ${formatDay(contract.startsOn)}, sem fim combinado`
}

/**
 * Aba Contrato (G5, a parte da equipe): o contrato que vale agora (em vigor, o rascunho ou o último
 * encerrado) com as vagas usadas e contratadas, os professores, as faixas e o preço do mês, a
 * vigência e o aviso de 90 dias; criar o rascunho, mudar, ativar e descartar.
 */
export function SchoolContract({ schoolId, detail, canWrite, onChanged }: SchoolTabProps) {
  const { school } = detail
  const contract = currentContract(school.contracts)
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const { confirm, confirmDialog } = useConfirm()
  const others = school.contracts.filter((c) => c.id !== contract?.id)
  const canCreate = contract === null || contract.status === 'encerrado'

  async function act(
    method: 'POST' | 'DELETE',
    suffix: string,
    success: string,
    fallback: string,
  ): Promise<void> {
    if (!contract || !canWrite) return
    setBusy(true)
    try {
      await apiSend(
        `/api/admin/schools/${schoolId}/contracts/${contract.id}${suffix}`,
        method,
        method === 'POST' ? {} : undefined,
      )
      toast.success(success)
      await onChanged()
    } catch (error) {
      toast.error(schoolErrorMessage(error, fallback))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      {contract ? (
        <Card>
          <CardContent className="space-y-5 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-semibold text-lg">O contrato</h3>
              <Badge variant={CONTRACT_STATUS_TONE[contract.status]}>
                {SCHOOL_CONTRACT_STATUS_LABELS[contract.status]}
              </Badge>
            </div>
            <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-muted-foreground">Plano</dt>
                <dd>
                  {seatsLabel(contract.seats)} e até {contract.maxTeachers}{' '}
                  {contract.maxTeachers === 1 ? 'professor' : 'professores'}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Vagas em uso</dt>
                <dd>
                  {isSchoolContractInForce(contract.status)
                    ? `${school.seatsUsed} de ${contract.seats}`
                    : 'Só conta com o contrato em vigor'}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Professores</dt>
                <dd>
                  {school.teachers.active} de {contract.maxTeachers}
                  {school.teachers.invited > 0
                    ? `, mais ${school.teachers.invited} ${school.teachers.invited === 1 ? 'convite' : 'convites'} em aberto`
                    : ''}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Vigência</dt>
                <dd>{termText(contract)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Aviso para sair</dt>
                <dd>
                  {contract.noticeOn
                    ? `Aviso dado em ${formatDay(contract.noticeOn)}. O contrato termina em ${formatDay(contract.endsOn)}.`
                    : `${SCHOOL_CONTRACT_NOTICE_DAYS} dias`}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Implantação</dt>
                <dd>{formatSchoolCents(contract.implantationCents)}, uma vez</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Mínimo</dt>
                <dd>{SCHOOL_MIN_SEATS} vagas</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">CNPJ na nota</dt>
                <dd>
                  {detail.institution.document
                    ? formatCnpj(detail.institution.document)
                    : 'Sem CNPJ cadastrado'}
                </dd>
              </div>
            </dl>
            <div className="space-y-3 rounded-xl bg-muted/40 p-4">
              <p className="font-medium text-sm">Faixas do contrato (congeladas)</p>
              <BandsTable bands={contract.priceBands} />
              <PriceLines monthly={contract.monthly} bands={contract.priceBands} />
              <p className="text-muted-foreground text-xs">No Pix, com nota fiscal.</p>
            </div>
            <p className="text-sm">{effectNote(contract)}</p>
            {contract.status !== 'encerrado' && !editing ? (
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  disabled={busy || !canWrite}
                  onClick={() => setEditing(true)}
                >
                  {contract.status === 'rascunho'
                    ? 'Mudar o rascunho'
                    : contract.status === 'em_aviso'
                      ? 'Mudar vagas e professores'
                      : 'Mudar vagas, professores e fim'}
                </Button>
                {contract.status === 'rascunho' ? (
                  <>
                    <Button
                      disabled={busy || !canWrite}
                      onClick={() =>
                        confirm({
                          title: 'Ativar o contrato?',
                          message: `O contrato de ${seatsLabel(contract.seats)} entra em vigor. As vagas viram o acesso dos alunos no Kids e a equipe da escola ganha os cursos das trilhas e da formação.`,
                          confirmText: 'Ativar',
                          cancelText: 'Voltar',
                          onConfirm: () =>
                            act(
                              'POST',
                              '/activate',
                              'Contrato em vigor.',
                              'Não foi possível ativar.',
                            ),
                        })
                      }
                    >
                      Ativar o contrato
                    </Button>
                    <Button
                      variant="destructive"
                      disabled={busy || !canWrite}
                      onClick={() =>
                        confirm({
                          title: 'Descartar o rascunho?',
                          message:
                            'O rascunho some, com as bibliotecas e os passos dele. Nada foi cobrado.',
                          confirmText: 'Descartar',
                          cancelText: 'Voltar',
                          confirmVariant: 'destructive',
                          onConfirm: () =>
                            act(
                              'DELETE',
                              '',
                              'Rascunho descartado.',
                              'Não foi possível descartar.',
                            ),
                        })
                      }
                    >
                      Descartar o rascunho
                    </Button>
                  </>
                ) : null}
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-5 text-sm">
            Esta escola ainda não tem contrato.{' '}
            {canWrite ? 'Crie o rascunho abaixo.' : 'Quem cria o contrato é Admin.'}
          </CardContent>
        </Card>
      )}

      {editing && contract ? (
        <ContractForm
          schoolId={schoolId}
          contract={contract}
          onCancel={() => setEditing(false)}
          onSaved={() => {
            setEditing(false)
            void onChanged()
          }}
        />
      ) : null}

      {canCreate ? (
        <ContractForm
          schoolId={schoolId}
          contract={null}
          readOnly={!canWrite}
          onCancel={null}
          onSaved={() => void onChanged()}
        />
      ) : null}

      {others.length > 0 ? (
        <section aria-labelledby="contratos-anteriores" className="space-y-2">
          <h3 id="contratos-anteriores" className="font-semibold">
            Outros contratos
          </h3>
          <ul className="space-y-1 text-sm">
            {others.map((other) => (
              <li key={other.id}>
                {SCHOOL_CONTRACT_STATUS_LABELS[other.status]}: {seatsLabel(other.seats)},{' '}
                {termText(other)}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {confirmDialog}
    </div>
  )
}
