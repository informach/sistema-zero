'use client'

import {
  INSTITUTION_STATUS_LABELS,
  INSTITUTION_STATUSES,
  type InstitutionStatus,
  isInstitutionStatus,
  isSchoolDay,
  SCHOOL_CONTRACT_NOTICE_DAYS,
  SCHOOL_CONTRACT_STATUS_LABELS,
  schoolContractEndAfterNotice,
} from '@sistemazero/core/institutions'
import { saoPauloDayKey } from '@sistemazero/core/time'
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
import { contractInForce, formatDay, type SchoolTabProps, schoolErrorMessage } from '@/lib/schools'

/**
 * Aba Encerramento: o aviso para sair (o contrato termina 90 dias depois, sem passar do fim
 * combinado), encerrar o contrato em vigor e a situação da escola (pausada ou encerrada, a escola
 * lê, mas não muda as turmas). Os efeitos no Kids e na Jornada do professor seguem o E6.
 */
export function SchoolClosing({ schoolId, detail, canWrite, onChanged }: SchoolTabProps) {
  const { institution, school } = detail
  const contract = contractInForce(school.contracts)
  const today = saoPauloDayKey()
  const [noticeOn, setNoticeOn] = useState(today)
  const [status, setStatus] = useState<InstitutionStatus>(institution.status)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { confirm, confirmDialog } = useConfirm()
  const noticeValid = isSchoolDay(noticeOn)
  const endPreview =
    contract && noticeValid ? schoolContractEndAfterNotice(noticeOn, contract) : null

  async function run(path: string, method: 'POST' | 'PATCH', body: unknown, success: string) {
    setBusy(true)
    setError(null)
    try {
      await apiSend(path, method, body)
      toast.success(success)
      await onChanged()
    } catch (err) {
      setError(schoolErrorMessage(err, 'Não deu certo agora. Tente de novo.'))
    } finally {
      setBusy(false)
    }
  }

  const contractPath = contract ? `/api/admin/schools/${schoolId}/contracts/${contract.id}` : ''

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="space-y-4 p-5">
          <h3 className="font-semibold text-lg">O contrato</h3>
          {!contract ? (
            <p className="text-sm">Esta escola não tem contrato em vigor agora.</p>
          ) : contract.status === 'em_aviso' ? (
            <p className="text-sm">
              {SCHOOL_CONTRACT_STATUS_LABELS.em_aviso}: aviso dado em {formatDay(contract.noticeOn)}
              . O contrato termina em {formatDay(contract.endsOn)}.
            </p>
          ) : (
            <div className="space-y-3">
              <p className="text-sm">
                O aviso para sair é de {SCHOOL_CONTRACT_NOTICE_DAYS} dias: o contrato termina 90
                dias depois do aviso, ou no fim combinado, se vier antes.
              </p>
              {canWrite ? (
                <div className="flex flex-wrap items-end gap-3">
                  <Field label="Dia do aviso" htmlFor="aviso-dia">
                    <Input
                      id="aviso-dia"
                      type="date"
                      value={noticeOn}
                      onChange={(e) => setNoticeOn(e.target.value)}
                    />
                  </Field>
                  <Button
                    variant="outline"
                    disabled={busy || !noticeValid}
                    onClick={() =>
                      confirm({
                        title: 'Dar o aviso para sair?',
                        message: `O contrato fica em aviso e termina em ${formatDay(endPreview)}. Até lá, a escola segue usando tudo.`,
                        confirmText: 'Dar o aviso',
                        cancelText: 'Voltar',
                        onConfirm: () =>
                          run(`${contractPath}/notice`, 'POST', { noticeOn }, 'Aviso registrado.'),
                      })
                    }
                  >
                    Dar o aviso
                  </Button>
                </div>
              ) : null}
              {endPreview ? (
                <p className="text-muted-foreground text-sm">
                  Com o aviso em {formatDay(noticeOn)}, o contrato termina em{' '}
                  {formatDay(endPreview)}.
                </p>
              ) : null}
            </div>
          )}

          {contract && canWrite ? (
            <div className="space-y-2 border-t pt-4">
              <p className="text-sm">
                Encerrar agora tira as vagas dos alunos e a Biblioteca Escolar do Kids no mesmo dia,
                e fecha a Jornada do professor para a equipe da escola. Encerrado não volta: para
                seguir, faça um contrato novo.
              </p>
              <Button
                variant="destructive"
                disabled={busy}
                onClick={() =>
                  confirm({
                    title: 'Encerrar o contrato agora?',
                    message:
                      'As vagas e a Biblioteca Escolar saem do Kids hoje, e a Jornada do professor fecha. Os meses da vigência e a implantação ainda podem ser cobrados.',
                    confirmText: 'Encerrar o contrato',
                    cancelText: 'Voltar',
                    confirmVariant: 'destructive',
                    onConfirm: () => run(`${contractPath}/end`, 'POST', {}, 'Contrato encerrado.'),
                  })
                }
              >
                Encerrar o contrato
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-3 p-5">
          <h3 className="font-semibold text-lg">Situação da escola</h3>
          <p className="text-sm">
            Hoje: {INSTITUTION_STATUS_LABELS[institution.status]}. Pausada ou encerrada, a escola lê
            o que tem, mas não muda as turmas nem recebe convites novos.
          </p>
          {canWrite ? (
            <div className="flex flex-wrap items-end gap-3">
              <Field label="Trocar a situação" htmlFor="escola-situacao">
                <Select
                  id="escola-situacao"
                  value={status}
                  onChange={(e) => {
                    if (isInstitutionStatus(e.target.value)) setStatus(e.target.value)
                  }}
                  className="w-48"
                >
                  {INSTITUTION_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {INSTITUTION_STATUS_LABELS[s]}
                    </option>
                  ))}
                </Select>
              </Field>
              <Button
                variant="outline"
                disabled={busy || status === institution.status}
                onClick={() =>
                  void run(
                    `/api/admin/schools/${schoolId}`,
                    'PATCH',
                    { status },
                    `Situação: ${INSTITUTION_STATUS_LABELS[status]}.`,
                  )
                }
              >
                Salvar a situação
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {error ? (
        <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-destructive text-sm">
          {error}
        </p>
      ) : null}
      {busy ? <Spinner /> : null}

      <Card>
        <CardContent className="space-y-2 p-5 text-sm">
          <h3 className="font-semibold text-lg">Depois do fim</h3>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              A escola baixa a planilha das turmas do ano por 90 dias depois de encerrar o ano
              letivo.
            </li>
            <li>O que cada aluno criou continua com a família.</li>
            <li>Os registros das turmas encerradas ficam marcados para apagar em 90 dias.</li>
          </ul>
        </CardContent>
      </Card>
      {confirmDialog}
    </div>
  )
}
