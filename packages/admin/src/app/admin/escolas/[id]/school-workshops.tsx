'use client'

import {
  SCHOOL_MODULE_LABELS,
  SCHOOL_WORKSHOP_FORMAT_LABELS,
  SCHOOL_WORKSHOP_FORMAT_MAX_STUDENTS,
  SCHOOL_WORKSHOP_FORMATS,
  SCHOOL_WORKSHOP_MAX_EDUCATORS,
  type SchoolWorkshopFormat,
  schoolWorkshopLimitsIssue,
} from '@sistemazero/core/institutions'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card, CardContent } from '@sistemazero/ui/card'
import { Spinner } from '@sistemazero/ui/spinner'
import { useId, useState } from 'react'
import { toast } from 'sonner'
import { apiSend } from '@/lib/api'
import {
  currentContract,
  otherModulesPayload,
  type SchoolTabProps,
  schoolErrorMessage,
  workshopsOf,
} from '@/lib/schools'

/**
 * Aba Oficinas (proposta Família, oficinas da escola): o módulo do contrato com os limites que a
 * equipe combinou com a escola. Até 4 pessoas da escola conduzem por unidade (monitores incluídos),
 * uma sala por vez, os formatos permitidos e quantos alunos por encontro. O preço é o do contrato
 * (sem tabela à parte). O módulo não empresta licença: cada aluno precisa da própria vaga.
 */
export function SchoolWorkshops({ schoolId, detail, canWrite, onChanged }: SchoolTabProps) {
  const id = useId()
  const contract = currentContract(detail.school.contracts)
  const current = workshopsOf(contract)
  const limits = current?.workshopLimits ?? null
  const [editing, setEditing] = useState(false)
  const [enabled, setEnabled] = useState(false)
  const [educators, setEducators] = useState('2')
  const [formats, setFormats] = useState<SchoolWorkshopFormat[]>(['onsite'])
  const [students, setStudents] = useState('30')
  const [endsOn, setEndsOn] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  if (!contract)
    return (
      <Card>
        <CardContent className="p-5 text-sm">
          Crie o contrato antes. As Oficinas entram no contrato da escola.
        </CardContent>
      </Card>
    )
  const editable = contract.status !== 'encerrado'

  function startEditing() {
    setEnabled(Boolean(current))
    setEducators(String(limits?.educatorsPerUnit ?? 2))
    setFormats(limits?.formats ?? ['onsite'])
    setStudents(String(limits?.studentsPerEncounter ?? 30))
    setEndsOn(limits?.endsOn ?? '')
    setError(null)
    setEditing(true)
  }

  async function save(event: React.FormEvent) {
    event.preventDefault()
    if (!contract || !canWrite) return
    const workshopLimits = {
      educatorsPerUnit: Number(educators),
      simultaneousRooms: 1,
      formats,
      studentsPerEncounter: Number(students),
      endsOn: endsOn || null,
    }
    if (enabled) {
      const issue = schoolWorkshopLimitsIssue(workshopLimits, contract)
      if (issue) return setError(issue)
    }
    setError(null)
    setSaving(true)
    try {
      await apiSend(`/api/admin/schools/${schoolId}/contracts/${contract.id}/modules`, 'PUT', {
        modules: [
          ...otherModulesPayload(contract, 'oficinas'),
          ...(enabled
            ? [{ module: 'oficinas', allClasses: true, classIds: [], workshopLimits }]
            : []),
        ],
      })
      toast.success('Oficinas salvas.')
      setEditing(false)
      await onChanged()
    } catch (err) {
      setError(schoolErrorMessage(err, 'Não foi possível salvar as oficinas.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-semibold text-lg">{SCHOOL_MODULE_LABELS.oficinas}</h3>
          <Badge variant={current ? 'success' : 'muted'}>
            {current ? 'Contratadas' : 'Não contratadas'}
          </Badge>
        </div>
        {limits && !editing ? (
          <ul className="space-y-1 text-sm">
            <li>
              Até {limits.educatorsPerUnit}{' '}
              {limits.educatorsPerUnit === 1 ? 'pessoa conduz' : 'pessoas conduzem'} por unidade
              (monitores incluídos), uma sala por vez.
            </li>
            <li>
              Formatos: {limits.formats.map((f) => SCHOOL_WORKSHOP_FORMAT_LABELS[f]).join(', ')}.
            </li>
            <li>Até {limits.studentsPerEncounter} alunos por encontro.</li>
            <li>
              {limits.endsOn ? `Valem até ${limits.endsOn}.` : 'Valem enquanto o contrato valer.'}
            </li>
          </ul>
        ) : null}
        {!current && !editing ? (
          <p className="text-muted-foreground text-sm">
            A escola não contratou as oficinas. Cada aluno precisa da própria vaga para participar.
          </p>
        ) : null}
        {editing ? (
          <form className="space-y-4" onSubmit={(event) => void save(event)}>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(event) => setEnabled(event.target.checked)}
              />
              Incluir as Oficinas no contrato
            </label>
            {enabled ? (
              <fieldset className="space-y-3">
                <label
                  htmlFor={`${id}-educadores`}
                  className="flex flex-wrap items-center gap-2 text-sm"
                >
                  Educadores por unidade (monitores incluídos)
                  <input
                    id={`${id}-educadores`}
                    type="number"
                    min={1}
                    max={SCHOOL_WORKSHOP_MAX_EDUCATORS}
                    className="min-h-10 w-20 rounded-lg border bg-background p-2"
                    value={educators}
                    onChange={(event) => setEducators(event.target.value)}
                  />
                </label>
                <div className="space-y-1 text-sm">
                  <span>Formatos</span>
                  {SCHOOL_WORKSHOP_FORMATS.map((format) => (
                    <label key={format} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={formats.includes(format)}
                        onChange={(event) =>
                          setFormats((list) =>
                            event.target.checked
                              ? [...list, format]
                              : list.filter((item) => item !== format),
                          )
                        }
                      />
                      {SCHOOL_WORKSHOP_FORMAT_LABELS[format]} (até{' '}
                      {SCHOOL_WORKSHOP_FORMAT_MAX_STUDENTS[format]} alunos)
                    </label>
                  ))}
                </div>
                <label
                  htmlFor={`${id}-alunos`}
                  className="flex flex-wrap items-center gap-2 text-sm"
                >
                  Alunos por encontro
                  <input
                    id={`${id}-alunos`}
                    type="number"
                    min={1}
                    max={40}
                    className="min-h-10 w-20 rounded-lg border bg-background p-2"
                    value={students}
                    onChange={(event) => setStudents(event.target.value)}
                  />
                </label>
                <label htmlFor={`${id}-fim`} className="flex flex-wrap items-center gap-2 text-sm">
                  Fim das oficinas (opcional, dentro do contrato)
                  <input
                    id={`${id}-fim`}
                    type="date"
                    className="min-h-10 rounded-lg border bg-background p-2"
                    value={endsOn}
                    onChange={(event) => setEndsOn(event.target.value)}
                  />
                </label>
              </fieldset>
            ) : null}
            {error ? (
              <p role="alert" className="text-destructive text-sm">
                {error}
              </p>
            ) : null}
            <div className="flex gap-2">
              <Button type="submit" disabled={saving}>
                {saving ? <Spinner className="size-4" /> : null}
                Salvar
              </Button>
              <Button type="button" variant="outline" onClick={() => setEditing(false)}>
                Cancelar
              </Button>
            </div>
          </form>
        ) : canWrite && editable ? (
          <Button variant="outline" onClick={startEditing}>
            {current ? 'Mudar as oficinas' : 'Incluir as oficinas'}
          </Button>
        ) : null}
      </CardContent>
    </Card>
  )
}
