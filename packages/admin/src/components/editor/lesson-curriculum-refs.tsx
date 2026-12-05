'use client'

import {
  LESSON_CURRICULUM_REF_MAX,
  LESSON_CURRICULUM_REF_TEXT_MAX,
  type LessonCurriculumRef,
  type LessonCurriculumRefView,
  parseLessonCurriculumRefs,
} from '@sistemazero/core/learning/curriculum-refs'
import { Button } from '@sistemazero/ui/button'
import { Input } from '@sistemazero/ui/input'
import { Field } from '@sistemazero/ui/label'
import { Textarea } from '@sistemazero/ui/textarea'
import { Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import { type ApiError, apiGet, apiSend } from '@/lib/api'

type Row = LessonCurriculumRef & { key: number }

let nextKey = 1
const rowOf = (ref: LessonCurriculumRef): Row => ({ ...ref, key: nextKey++ })

/**
 * E6 (Sistema Zero Escola): as referências da BNCC da aula, no painel Dados do editor. Cada linha é
 * o código da habilidade e o texto; gravar troca a lista inteira. A régua é a do core (a mesma do
 * Members): o código segue a BNCC, o texto tem de 3 a 600 caracteres e cabem até 20 por aula. Os
 * relatórios da escola e o mapa do currículo do professor leem daqui.
 */
export function LessonCurriculumRefs({
  lessonId,
  canWrite,
}: {
  lessonId: string
  canWrite: boolean
}) {
  const [rows, setRows] = useState<Row[] | null>(null)
  const [saved, setSaved] = useState<string>('[]')
  const [loadError, setLoadError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const url = `/api/members/lessons/${encodeURIComponent(lessonId)}/curriculum-refs`

  useEffect(() => {
    const controller = new AbortController()
    apiGet<{ refs: LessonCurriculumRefView[] }>(url, { signal: controller.signal })
      .then((body) => {
        const list = body.refs.map(({ code, text }) => ({ code, text }))
        setRows(list.map(rowOf))
        setSaved(JSON.stringify(list))
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return
        setLoadError(
          (cause as ApiError)?.message ?? 'Não deu para abrir as referências da BNCC agora.',
        )
      })
    return () => controller.abort()
  }, [url])

  const current = (rows ?? []).map(({ code, text }) => ({ code, text }))
  const dirty = rows !== null && JSON.stringify(current) !== saved

  function change(key: number, patch: Partial<LessonCurriculumRef>) {
    setNotice(null)
    setRows((list) => (list ?? []).map((row) => (row.key === key ? { ...row, ...patch } : row)))
  }

  async function save() {
    const parsed = parseLessonCurriculumRefs(current)
    if ('error' in parsed) {
      setError(parsed.error)
      return
    }
    setError(null)
    setSaving(true)
    try {
      const body = await apiSend<{ refs: LessonCurriculumRefView[] }>(url, 'PUT', {
        refs: parsed.refs,
      })
      const list = body.refs.map(({ code, text }) => ({ code, text }))
      setRows(list.map(rowOf))
      setSaved(JSON.stringify(list))
      setNotice('Referências salvas.')
    } catch (cause) {
      setError((cause as ApiError)?.message ?? 'Não deu para salvar agora. Tente de novo.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <details className="rounded-2xl border border-border bg-card p-5" open={rows?.length !== 0}>
      <summary className="cursor-pointer font-semibold">
        Referências da BNCC
        {rows && rows.length > 0 ? ` (${rows.length})` : ''}
      </summary>
      <div className="mt-4 space-y-4">
        <p className="text-sm text-muted-foreground">
          As habilidades da BNCC que esta aula trabalha. Aparecem nos relatórios da escola e no mapa
          do currículo do professor.
        </p>
        {loadError ? (
          <p role="alert" className="text-sm text-destructive">
            {loadError}
          </p>
        ) : rows === null ? (
          <p className="text-sm text-muted-foreground">Carregando as referências...</p>
        ) : (
          <>
            {rows.length === 0 && (
              <p className="text-sm text-muted-foreground">Nenhuma referência ainda.</p>
            )}
            <ol className="space-y-3">
              {rows.map((row, index) => (
                <li key={row.key} className="rounded-xl border border-border p-3">
                  <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
                    <Field label={`Código ${index + 1}`}>
                      <Input
                        value={row.code}
                        maxLength={16}
                        placeholder="EF05MA01"
                        disabled={!canWrite || saving}
                        onChange={(event) => change(row.key, { code: event.target.value })}
                      />
                    </Field>
                    <Field label="Texto da habilidade">
                      <Textarea
                        value={row.text}
                        maxLength={LESSON_CURRICULUM_REF_TEXT_MAX}
                        rows={2}
                        disabled={!canWrite || saving}
                        onChange={(event) => change(row.key, { text: event.target.value })}
                      />
                    </Field>
                  </div>
                  {canWrite && (
                    <div className="mt-2 flex justify-end">
                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={saving}
                        onClick={() => {
                          setNotice(null)
                          setRows((list) => (list ?? []).filter((item) => item.key !== row.key))
                        }}
                      >
                        Tirar
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ol>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            {notice && !dirty && (
              <p role="status" className="text-sm text-muted-foreground">
                {notice}
              </p>
            )}
            {canWrite && (
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={saving || rows.length >= LESSON_CURRICULUM_REF_MAX}
                  onClick={() => {
                    setNotice(null)
                    setRows((list) => [...(list ?? []), rowOf({ code: '', text: '' })])
                  }}
                >
                  <Plus className="mr-1 h-4 w-4" aria-hidden />
                  Adicionar referência
                </Button>
                <Button size="sm" disabled={saving || !dirty} onClick={() => void save()}>
                  {saving ? 'Salvando...' : 'Salvar referências'}
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </details>
  )
}
