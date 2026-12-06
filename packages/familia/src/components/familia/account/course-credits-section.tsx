'use client'

import type { FamilyAccountCourseCreditsView } from '@sistemazero/core/commerce/family-order'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { apiGet, apiSend } from '@/lib/api'
import { cn } from '@/lib/cn'
import { courseCreditErrorMessage, courseCreditLine } from '@/lib/family-course-credits'

const BASE = '/api/familia/conta/creditos-de-curso'
const CONFIRM_PATH = '/minha-familia/confirmar?next=%2Fconta%2Fcompras'

type Course = FamilyAccountCourseCreditsView['courses'][number]
type Loaded =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'ready'; view: FamilyAccountCourseCreditsView }

/**
 * "Crédito dos seus cursos avulsos" (Conta › Compras): o titular de um curso avulso autoriza o
 * outro adulto da família a usar o crédito dele na assinatura (proposta Família, passo 7). Some
 * enquanto carrega e quando a conta não tem curso avulso. Mexe no que a família paga: o servidor
 * pede login recente e a tela leva ao "Confirme que é você".
 */
export function CourseCreditsSection({ viewerId }: { viewerId: string }) {
  const [state, setState] = useState<Loaded>({ kind: 'loading' })
  const [confirming, setConfirming] = useState<Course | null>(null)
  const [sending, setSending] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      setState({ kind: 'ready', view: await apiGet<FamilyAccountCourseCreditsView>(BASE) })
    } catch {
      setState({ kind: 'error' })
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  async function change(course: Course, action: 'authorize' | 'revoke') {
    setSending(course.sourcePaymentId)
    try {
      const view = await apiSend<FamilyAccountCourseCreditsView>(
        `${BASE}/${action === 'authorize' ? 'autorizar' : 'deixar-de-autorizar'}`,
        'POST',
        { sourcePaymentId: course.sourcePaymentId },
        { 'x-sz-viewer': viewerId },
      )
      setState({ kind: 'ready', view })
      toast.success(
        action === 'authorize'
          ? 'Pronto. O outro adulto da família pode usar o crédito deste curso.'
          : 'Você deixou de autorizar novos pedidos. Pedidos já aceitos com o crédito mantêm a autorização.',
      )
    } catch (error) {
      const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : null
      const message =
        error && typeof error === 'object' && 'message' in error ? String(error.message) : null
      if (code === 'PARENT_REAUTH_REQUIRED')
        toast.error(courseCreditErrorMessage(code, message), {
          action: { label: 'Confirmar', onClick: () => window.location.assign(CONFIRM_PATH) },
        })
      else toast.error(courseCreditErrorMessage(code, message))
      await load()
    } finally {
      setConfirming(null)
      setSending(null)
    }
  }

  if (state.kind === 'loading') return null
  if (state.kind === 'error')
    return (
      <section aria-labelledby="creditos-titulo" className="sz-card flex flex-col gap-3 p-6">
        <h2 id="creditos-titulo" className="sz-h3">
          Crédito dos seus cursos avulsos
        </h2>
        <p role="alert">Não conseguimos conferir os seus cursos agora.</p>
        <Button variant="outline" className="self-start" onClick={() => void load()}>
          Tentar de novo
        </Button>
      </section>
    )
  const { view } = state
  if (view.courses.length === 0) return null

  return (
    <section aria-labelledby="creditos-titulo" className="sz-card flex flex-col gap-4 p-6 md:p-8">
      <div className="flex flex-col gap-1.5">
        <h2 id="creditos-titulo" className="sz-h3">
          Crédito dos seus cursos avulsos
        </h2>
        <p className="text-muted-foreground">
          O valor de um curso avulso pode abater a primeira cobrança da assinatura da família,
          dentro do limite e do prazo do curso. Se quem for assinar for o outro adulto da família,
          você autoriza aqui o uso do crédito.
        </p>
        {view.otherAdult ? null : (
          <p className="text-muted-foreground">
            Quando o outro adulto estiver confirmado em Minha família, você poderá autorizar.
          </p>
        )}
      </div>
      <ul className="flex flex-col divide-y divide-border">
        {view.courses.map((course) => {
          const line = courseCreditLine(course, view.otherAdult)
          const busy = sending === course.sourcePaymentId
          return (
            <li
              key={course.sourcePaymentId}
              className="flex flex-wrap items-center gap-3 py-4 first:pt-0 last:pb-0"
            >
              <div className="flex min-w-0 flex-1 basis-[16rem] flex-col gap-1">
                <p className="font-bold">{course.name}</p>
                {line.note ? <p className="text-muted-foreground">{line.note}</p> : null}
              </div>
              <span
                className={cn(
                  line.tone === 'ok' ? 'sz-chip sz-chip-ok' : 'sz-chip',
                  'h-auto whitespace-normal',
                )}
              >
                {line.status}
              </span>
              {line.action === 'authorize' ? (
                <Button
                  variant="outline"
                  disabled={sending !== null}
                  onClick={() => setConfirming(course)}
                >
                  Autorizar
                </Button>
              ) : null}
              {line.action === 'revoke' ? (
                <Button
                  variant="outline"
                  disabled={sending !== null}
                  onClick={() => void change(course, 'revoke')}
                >
                  {busy ? 'Salvando…' : 'Deixar de autorizar'}
                </Button>
              ) : null}
            </li>
          )
        })}
      </ul>
      {confirming ? (
        <Dialog
          open
          onClose={() => (sending ? null : setConfirming(null))}
          title="Autorizar o outro adulto?"
          footer={
            <div className="flex w-full flex-wrap justify-end gap-3">
              <Button
                variant="outline"
                disabled={sending !== null}
                onClick={() => setConfirming(null)}
                className="max-sm:w-full"
              >
                Agora não
              </Button>
              <Button
                disabled={sending !== null}
                onClick={() => void change(confirming, 'authorize')}
                className="max-sm:w-full"
              >
                {sending ? 'Autorizando…' : 'Autorizar'}
              </Button>
            </div>
          }
        >
          <p className="text-muted-foreground">
            O outro adulto da família poderá usar o valor de “{confirming.name}” para abater a
            primeira cobrança da assinatura. Você pode deixar de autorizar novos pedidos; pedidos já
            aceitos com o crédito mantêm a autorização.
          </p>
        </Dialog>
      ) : null}
    </section>
  )
}
