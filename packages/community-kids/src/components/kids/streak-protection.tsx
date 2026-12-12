'use client'

import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { Dias, diaPorExtenso, type PeriodoDosDias } from '@sistemazero/ui/band-controls'
import { Palmtree, Shield, ShieldCheck } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import { bandVisual, tamanhoFx } from '@/lib/band-visual'
import { cn } from '@/lib/cn'
import { corDa } from './faisca/faisca-parts'
import { usePlatformBand } from './platform-supports'

/** A pílula miúda da fileira de baixo (protetores, férias). */
const CHIP =
  'inline-flex min-h-8 items-center gap-1.5 rounded-full px-3 font-bold text-[0.8125rem] any-pointer-coarse:min-h-11'

/** "13 de março": a data curta do resumo do período. */
function diaCurto(iso: string): string {
  return diaPorExtenso(iso).split(', ')[1] ?? iso
}

/**
 * Proteção da sequência (ético/guilt-free): o protetor grátis do mês e o modo férias. Copy
 * GENTIL, nunca culpa a criança por faltar. Recebe o estado atual da gamificação; as mutações
 * chamam o BFF e dão `router.refresh()`.
 *
 * Sem compra desde o lote 3 de Famílias e Escolas (28/11/2026): o ECA Digital veda mecanismo
 * pago que force o retorno, e o members recusa a compra (410). Os protetores já guardados seguem
 * valendo. Os pais podem esconder a sequência inteira (a página nem monta este cartão).
 *
 * Desde 12/12/2026 (pranchas XX-5-Perfil) o período das férias é a fila dos próximos 14 dias
 * (`Dias`), tocando no primeiro e no último, no lugar das duas datas nativas; o cartão e os botões
 * são os da faixa.
 */
export function StreakProtection({
  freezesAvailable,
  onVacation,
  vacationUntil,
  className,
}: {
  freezesAvailable: number
  onVacation: boolean
  vacationUntil: string | null
  className?: string
}) {
  const router = useRouter()
  const band = usePlatformBand()
  const visual = bandVisual(band)
  const tam = tamanhoFx(visual) ? ` fx-botao--${tamanhoFx(visual)}` : ''
  const [busy, setBusy] = useState(false)
  const [planning, setPlanning] = useState(false)
  // O primeiro dia da fila: hoje, no aparelho (a fila só aparece depois do toque, no cliente).
  const [hoje] = useState(() => new Date())
  const [periodo, setPeriodo] = useState<PeriodoDosDias>({ inicio: null, fim: null })
  const from = periodo.inicio ?? ''
  const to = periodo.fim ?? periodo.inicio ?? ''

  async function saveVacation(clear: boolean) {
    if (busy) return
    setBusy(true)
    try {
      const res = await fetch('/api/members/gamification/vacation', {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(clear ? { from: null, to: null } : { from, to }),
      })
      if (!res.ok) {
        toast.error(clear ? 'Não consegui cancelar.' : 'Datas inválidas. Confira o período.')
        return
      }
      toast.success(clear ? 'Férias canceladas.' : 'Modo férias ativado! Bom descanso 🌴')
      setPlanning(false)
      setPeriodo({ inicio: null, fim: null })
      router.refresh()
    } catch {
      toast.error('Não consegui agora. Tente de novo!')
    } finally {
      setBusy(false)
    }
  }

  const principal = visual ? `fx-botao${tam}` : 'sz-btn-gradient px-5'
  const secundario = visual
    ? `fx-botao fx-botao--branco${tam}`
    : 'sz-btn-gradient sz-btn-contorno px-5'

  return (
    <section
      aria-labelledby="proteja-sua-sequencia"
      className={cn(visual ? 'fx-carta' : 'kids-carta', 'p-5 md:p-7', className)}
    >
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:gap-5">
        {/* O escudo em coral sobre o creme: o creme é da faixa (troca de tom no escuro) e o
            coral é cor de fundo das oficinas, que não segue o tema. */}
        <span
          aria-hidden="true"
          className={cn(
            'grid size-14 shrink-0 place-items-center rounded-2xl bg-(--band-creme)',
            visual && 'hidden',
          )}
        >
          <Shield className="size-7 text-(--tool-pinta)" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-3">
            <h3 id="proteja-sua-sequencia" className="sz-display flex-1 text-xl md:text-[1.375rem]">
              Proteja sua sequência
            </h3>
            <span className={cn(CHIP, 'bg-[#fff3c4] text-[#7a5400]')}>
              <ShieldCheck className="size-4" aria-hidden />
              {freezesAvailable} {freezesAvailable === 1 ? 'protetor' : 'protetores'}
            </span>
          </div>
          <p className="mt-1 font-medium text-[0.9375rem] text-muted-foreground">
            Faltar um dia acontece. A contagem recomeça, e nada do que você ganhou sai. Todo mês
            chega um protetor de presente, e o modo férias pausa a contagem enquanto você viaja.
          </p>
          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            {onVacation ? (
              <>
                <span className={cn(CHIP, 'bg-(--band-menta)')}>
                  <Palmtree className="size-4" aria-hidden /> De férias{' '}
                  {vacationUntil ? `até ${vacationUntil}` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => saveVacation(true)}
                  disabled={busy}
                  className={cn(secundario, 'disabled:opacity-60')}
                >
                  Cancelar
                </button>
              </>
            ) : planning ? null : (
              <button
                type="button"
                onClick={() => setPlanning(true)}
                className={cn(
                  CHIP,
                  'bg-(--band-menta) transition-colors hover:bg-[color-mix(in_oklab,var(--band-menta)_88%,var(--foreground))]',
                )}
              >
                <Palmtree className="size-4" aria-hidden /> Vou viajar, ativar o modo férias
              </button>
            )}
          </div>
          {planning && !onVacation ? (
            <div className="mt-4 flex flex-col gap-3">
              <p className="flex items-center gap-2 font-bold" aria-live="polite">
                <Palmtree className="size-5 shrink-0 text-(--sz-action)" aria-hidden />
                {periodo.inicio
                  ? `Modo férias: de ${diaCurto(from)} a ${diaCurto(to)}`
                  : 'Toque no primeiro e no último dia da viagem.'}
              </p>
              <Dias
                rotulo="Os próximos 14 dias"
                hoje={hoje}
                periodo={periodo}
                onMudar={setPeriodo}
                faixa={band}
                desligado={busy}
              />
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => saveVacation(false)}
                  disabled={busy || !from}
                  className={cn(principal, (busy || !from) && 'opacity-60')}
                  style={visual ? corDa('inicio') : undefined}
                >
                  <Palmtree className="size-5" aria-hidden />
                  Ativar férias
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPlanning(false)
                    setPeriodo({ inicio: null, fim: null })
                  }}
                  className={secundario}
                >
                  Cancelar
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  )
}
