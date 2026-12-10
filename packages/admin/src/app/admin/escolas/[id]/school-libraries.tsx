'use client'

import {
  SCHOOL_MODULE_LABELS,
  SCHOOL_YEAR_STATUS_LABELS,
  type SchoolAdminClassView,
} from '@sistemazero/core/institutions'
import { Badge } from '@sistemazero/ui/badge'
import { Button } from '@sistemazero/ui/button'
import { Card, CardContent } from '@sistemazero/ui/card'
import { Spinner } from '@sistemazero/ui/spinner'
import { useState } from 'react'
import { toast } from 'sonner'
import { apiSend } from '@/lib/api'
import {
  coveredClasses,
  currentContract,
  libraryOf,
  librarySentence,
  otherModulesPayload,
  type SchoolTabProps,
  schoolErrorMessage,
} from '@/lib/schools'

type Choice = 'none' | 'all' | 'some'

/** As turmas que dá para cobrir: as ativas de anos que não foram encerrados, por ano. */
function selectableByYear(classes: readonly SchoolAdminClassView[]) {
  const groups = new Map<string, { label: string; classes: SchoolAdminClassView[] }>()
  for (const c of classes) {
    if (c.status !== 'ativa' || c.schoolYearStatus === 'encerrado') continue
    const group = groups.get(c.schoolYearId) ?? {
      label: `${c.schoolYearLabel} (${SCHOOL_YEAR_STATUS_LABELS[c.schoolYearStatus]})`,
      classes: [],
    }
    group.classes.push(c)
    groups.set(c.schoolYearId, group)
  }
  return [...groups.entries()]
}

/**
 * Aba Bibliotecas (G5, "Bibliotecas contratadas"): a Biblioteca Escolar do contrato com as turmas
 * cobertas e quantos alunos ela alcança. Só os alunos das turmas cobertas recebem a biblioteca no
 * Kids (E6). O valor da biblioteca no contrato ainda não existe (limite registrado).
 */
export function SchoolLibraries({ schoolId, detail, canWrite, onChanged }: SchoolTabProps) {
  const { school } = detail
  const contract = currentContract(school.contracts)
  const library = libraryOf(contract)
  const [editing, setEditing] = useState(false)
  const [choice, setChoice] = useState<Choice>('none')
  const [picked, setPicked] = useState<string[]>([])
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const groups = selectableByYear(school.classes)
  // Só as turmas que aparecem para marcar contam: a turma encerrada ou de ano encerrado que estava
  // na biblioteca não fica escondida na escolha (não daria para desmarcar e seria mandada de novo).
  const selectable = new Set(groups.flatMap(([, group]) => group.classes.map((c) => c.id)))

  /** Abre o formulário com o que está salvo agora (o Cancelar de antes não deixa sobra). */
  function startEditing() {
    setChoice(library ? (library.allClasses ? 'all' : 'some') : 'none')
    setPicked((library?.classIds ?? []).filter((id) => selectable.has(id)))
    setError(null)
    setEditing(true)
  }

  if (!contract) {
    return (
      <Card>
        <CardContent className="p-5 text-sm">
          Crie o contrato antes. A Biblioteca Escolar entra no contrato da escola.
        </CardContent>
      </Card>
    )
  }

  const editable = contract.status !== 'encerrado'

  async function save(event: React.FormEvent) {
    event.preventDefault()
    if (!contract || !canWrite) return
    const chosen = picked.filter((id) => selectable.has(id))
    if (choice === 'some' && chosen.length === 0)
      return setError('Escolha pelo menos uma turma, ou marque todas as turmas.')
    setError(null)
    setSaving(true)
    try {
      await apiSend(`/api/admin/schools/${schoolId}/contracts/${contract.id}/modules`, 'PUT', {
        modules: [
          ...(choice === 'none'
            ? []
            : [
                {
                  module: 'biblioteca_escolar',
                  allClasses: choice === 'all',
                  classIds: choice === 'all' ? [] : chosen,
                },
              ]),
          // As Oficinas do contrato seguem como estão.
          ...otherModulesPayload(contract, 'biblioteca_escolar'),
        ],
      })
      toast.success('Bibliotecas salvas.')
      setEditing(false)
      await onChanged()
    } catch (err) {
      setError(schoolErrorMessage(err, 'Não foi possível salvar as bibliotecas.'))
    } finally {
      setSaving(false)
    }
  }

  const covered = library ? coveredClasses(library, school.classes) : []

  return (
    <div className="space-y-6">
      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-semibold text-lg">{SCHOOL_MODULE_LABELS.biblioteca_escolar}</h3>
            <Badge variant={library ? 'success' : 'muted'}>
              {library ? 'Contratada' : 'Não contratada'}
            </Badge>
          </div>
          {library ? (
            <>
              <p className="text-sm">{librarySentence(library, school.classes)}</p>
              {!library.allClasses && covered.length > 0 ? (
                <ul className="flex flex-wrap gap-2 text-sm" aria-label="Turmas cobertas">
                  {covered.map((c) => (
                    <li key={c.id} className="rounded-full border px-3 py-1">
                      {c.name} · {c.students} {c.students === 1 ? 'aluno' : 'alunos'}
                    </li>
                  ))}
                </ul>
              ) : null}
            </>
          ) : (
            <p className="text-sm">
              A escola ainda não contratou a Biblioteca Escolar. Os professores veem os títulos, mas
              só atribuem depois da contratação.
            </p>
          )}
          <p className="text-muted-foreground text-sm">
            Só os alunos das turmas cobertas recebem a Biblioteca Escolar no Kids. Tirar uma turma
            solta a biblioteca dos alunos dela, e os professores dela atribuem só as aulas dos
            cursos das trilhas.
          </p>
          {editable && !editing ? (
            <Button variant="outline" disabled={!canWrite} onClick={startEditing}>
              Mudar as bibliotecas
            </Button>
          ) : null}
        </CardContent>
      </Card>

      {editing ? (
        <Card>
          <CardContent className="p-5">
            <form
              noValidate
              onSubmit={save}
              aria-label="Bibliotecas do contrato"
              className="space-y-4"
            >
              <fieldset className="min-w-0 space-y-2">
                <legend className="font-medium text-sm">Biblioteca Escolar</legend>
                {(
                  [
                    ['none', 'Não contratada'],
                    ['all', 'Todas as turmas, também as que a escola criar depois'],
                    ['some', 'Só as turmas escolhidas'],
                  ] as const
                ).map(([value, label]) => (
                  <label key={value} className="flex items-center gap-2 text-sm">
                    <input
                      type="radio"
                      name="biblioteca"
                      value={value}
                      checked={choice === value}
                      onChange={() => setChoice(value)}
                      className="size-4"
                    />
                    {label}
                  </label>
                ))}
              </fieldset>
              {choice === 'some' ? (
                groups.length === 0 ? (
                  <p className="text-muted-foreground text-sm">
                    A escola ainda não criou turmas. Marque todas as turmas, ou volte depois que a
                    gestão montar o ano letivo.
                  </p>
                ) : (
                  groups.map(([yearId, group]) => (
                    <fieldset key={yearId} className="min-w-0 space-y-2">
                      <legend className="font-medium text-sm">Turmas de {group.label}</legend>
                      <div className="flex flex-wrap gap-x-5 gap-y-2">
                        {group.classes.map((c) => (
                          <label key={c.id} className="inline-flex items-center gap-2 text-sm">
                            <input
                              type="checkbox"
                              checked={picked.includes(c.id)}
                              onChange={(e) =>
                                setPicked((current) =>
                                  e.target.checked
                                    ? [...current, c.id]
                                    : current.filter((id) => id !== c.id),
                                )
                              }
                              className="size-4"
                            />
                            {c.name} ({c.students} {c.students === 1 ? 'aluno' : 'alunos'})
                          </label>
                        ))}
                      </div>
                    </fieldset>
                  ))
                )
              ) : null}
              {error ? (
                <p role="alert" className="text-destructive text-sm">
                  {error}
                </p>
              ) : null}
              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={saving} aria-busy={saving || undefined}>
                  {saving ? <Spinner /> : null}
                  Salvar as bibliotecas
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={saving}
                  onClick={() => setEditing(false)}
                >
                  Cancelar
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <p className="text-muted-foreground text-sm">
        O valor da Biblioteca Escolar ainda não tem campo no contrato: a cobrança do mês leva só as
        vagas.
      </p>
    </div>
  )
}
