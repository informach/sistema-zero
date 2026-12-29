'use client'

import type { FamilyAccountCourseCreditsView } from '@sistemazero/core/commerce/family-order'
import { Button } from '@sistemazero/ui/button'
import { Dialog } from '@sistemazero/ui/dialog'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'sonner'
import { useConfirmarQueEVoce } from '@/components/familia/confirmar/confirmar-dialogo'
import { NaoDeuParaLer } from '@/components/familia/crianca/partes'
import { apiGet, apiSend } from '@/lib/api'
import { cn } from '@/lib/cn'
import { courseCreditErrorMessage, courseCreditLine } from '@/lib/family-course-credits'

const BASE = '/api/familia/conta/creditos-de-curso'

type Course = FamilyAccountCourseCreditsView['courses'][number]
type Loaded =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'ready'; view: FamilyAccountCourseCreditsView }

/**
 * "Crédito de curso" (Conta › Compras): o titular de um curso avulso autoriza o
 * outro adulto da família a usar o crédito dele na assinatura (proposta Família, passo 7). Some
 * enquanto carrega e quando a conta não tem curso avulso. Mexe no que a família paga: o servidor
 * pede login recente e a tela leva ao "Confirme que é você".
 */
export function CourseCreditsSection({ viewerId }: { viewerId: string }) {
  // O diálogo fica fora da seção: ela some sem curso e enquanto relê.
  const confirmar = useConfirmarQueEVoce()
  return (
    <>
      <SecaoDosCreditos viewerId={viewerId} pedirConfirmacao={confirmar.pedir} />
      {confirmar.dialogo}
    </>
  )
}

function SecaoDosCreditos({
  viewerId,
  pedirConfirmacao,
}: {
  viewerId: string
  pedirConfirmacao: ReturnType<typeof useConfirmarQueEVoce>['pedir']
}) {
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
          // Mesa da família, lote 7: o "Confirme que é você" abre aqui mesmo; depois, pede de novo.
          action: {
            label: 'Confirmar que é você',
            onClick: () => pedirConfirmacao({ tipo: 'credito-curso' }),
          },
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
          Crédito de curso
        </h2>
        <div role="alert">
          <NaoDeuParaLer onRetry={() => void load()}>
            Os seus cursos avulsos e as autorizações continuam guardados.
          </NaoDeuParaLer>
        </div>
      </section>
    )
  const { view } = state
  if (view.courses.length === 0) return null

  return (
    <section
      aria-labelledby="creditos-titulo"
      className="sz-card flex flex-col gap-3.5 p-6 max-md:p-5"
    >
      <div className="flex flex-col gap-1.5">
        <h2 id="creditos-titulo" className="sz-h3">
          Crédito de curso
        </h2>
        <p className="text-[0.85rem] text-muted-foreground">
          A compra de um curso avulso pode dar desconto na primeira cobrança da assinatura. O valor
          depende do prazo e do limite do crédito e aparece antes da confirmação da compra. O
          desconto não se aplica às renovações.
        </p>
        {view.otherAdult ? (
          <p className="text-[0.9rem]">
            Você escolhe se o outro adulto da família pode usar o crédito. Seu acesso ao curso
            continua o mesmo.
          </p>
        ) : null}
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
                {line.note ? (
                  <p className="text-[0.85rem] text-muted-foreground">{line.note}</p>
                ) : null}
              </div>
              {line.action ? (
                <span
                  className={cn(
                    line.tone === 'ok' ? 'sz-tag sz-tag-ok' : 'sz-tag sz-tag-azul',
                    'h-auto whitespace-normal',
                  )}
                >
                  {line.status}
                </span>
              ) : null}
              {line.action === 'authorize' ? (
                <button
                  type="button"
                  className="sz-btn-outline min-h-11 text-[0.85rem]"
                  disabled={sending !== null}
                  onClick={() => setConfirming(course)}
                >
                  Autorizar
                </button>
              ) : null}
              {line.action === 'revoke' ? (
                <button
                  type="button"
                  className="sz-btn-outline min-h-11 text-[0.85rem]"
                  disabled={sending !== null}
                  onClick={() => void change(course, 'revoke')}
                >
                  {busy ? 'Salvando…' : 'Deixar de autorizar'}
                </button>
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
            Você autoriza o outro adulto da família a usar o crédito disponível de “
            {confirming.name}” na primeira cobrança da assinatura. Seu acesso ao curso continua o
            mesmo. Você pode retirar a autorização para pedidos futuros. Pedidos já aceitos mantêm o
            desconto.
          </p>
        </Dialog>
      ) : null}
    </section>
  )
}
