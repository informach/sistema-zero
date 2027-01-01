'use client'
import { useEffect, useState } from 'react'
import { KidsHandoffButton } from '@/components/familia/parents/kids-handoff-button'
import type { CriancaDaFamilia } from '@/lib/compras'
import { type CursoComprado, cursosDaCompra, enderecoDaCompra } from '@/lib/compras-curso'

export interface HistoricoDeCursos {
  items: readonly CursoComprado[]
  filhos: readonly CriancaDaFamilia[]
}
export function CursosComprados({
  items,
  filhos,
  payment,
}: HistoricoDeCursos & { payment: { id: string; status: string; isMine?: boolean } }) {
  const [now, setNow] = useState(() => Date.now())
  const [opened, setOpened] = useState<string | null>(null)
  const courses = cursosDaCompra(items, payment, now)
  const end = Math.min(
    ...courses.map((course) => (course.expiresAt ? Date.parse(course.expiresAt) : Infinity)),
  )
  useEffect(() => {
    if (!Number.isFinite(end)) return
    const refresh = () => setNow(Math.max(Date.now(), end))
    let timer: ReturnType<typeof setTimeout>
    const schedule = () => {
      const remaining = end - Date.now()
      if (remaining <= 0) {
        refresh()
        return
      }
      timer = setTimeout(schedule, Math.min(2_147_483_647, remaining))
    }
    schedule()
    const focus = () => setNow(Date.now())
    window.addEventListener('focus', focus)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('focus', focus)
    }
  }, [end])
  if (!courses.length) return null
  return (
    <ul className="grid gap-3 px-3 pb-4">
      {courses.map((course) => {
        const path = enderecoDaCompra(course)
        const selected = opened === course.entry
        return (
          <li
            key={course.entry}
            className="flex min-w-0 flex-col gap-3 rounded-2xl border border-border bg-card p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1 basis-48">
                <h4 className="font-extrabold break-words">{course.title}</h4>
                <p className="text-sm text-muted-foreground">
                  Edição 2026 ·{' '}
                  {course.expiresAt
                    ? 'Acesso até ' +
                      new Date(course.expiresAt).toLocaleDateString('pt-BR', {
                        timeZone: 'America/Sao_Paulo',
                      })
                    : 'Acesso vitalício'}
                </p>
              </div>
              {course.app === 'familia' ? (
                <a href={path} className="sz-btn-outline min-h-11 px-4">
                  Abrir curso
                </a>
              ) : (
                <button
                  type="button"
                  className="sz-btn-outline min-h-11 px-4"
                  aria-expanded={selected}
                  onClick={() => setOpened(selected ? null : course.entry)}
                >
                  Abrir no Kids
                </button>
              )}
            </div>
            {selected ? (
              <div className="flex flex-wrap items-center gap-2 border-t border-border pt-3">
                <p className="w-full font-bold">
                  {filhos.length
                    ? 'Quem vai estudar?'
                    : 'Para abrir no Kids, confira os perfis em Minha família.'}
                </p>
                {filhos.map((child) => (
                  <KidsHandoffButton
                    key={child.profileId}
                    profileId={child.profileId}
                    childName={child.nome}
                    next={path}
                  />
                ))}
              </div>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}
