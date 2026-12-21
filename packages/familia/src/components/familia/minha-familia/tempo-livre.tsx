'use client'

import {
  LeituraDoLimiteDaFamiliaSchema,
  LIMITE_DIARIO_MAXIMO_MINUTOS,
  LIMITE_DIARIO_MINIMO_MINUTOS,
  LIMITE_DIARIO_PASSO_MINUTOS,
  LimiteDaFamiliaSchema,
  type PermissoesDaFamilia,
  PermissoesDaFamiliaSchema,
} from '@sistemazero/member-shell/lib/arquipelago-contracts'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { Minus, Plus } from 'lucide-react'
import { useEffect, useId, useState } from 'react'
import {
  duracaoPorExtenso,
  PermissoesDeVisita,
} from '@/app/(app)/minha-familia/_components/arquipelago-familia'
import { ler, ROTA_DO_LIMITE } from '@/app/(app)/minha-familia/_components/arquipelago-limit-card'

const ROTA_DAS_PERMISSOES = '/api/familia/arquipelago/permissoes'

/**
 * "Arquipélago: tempo livre por dia" na visão geral (Mesa da família, lote 3): o − e o + gravam na
 * hora, pela mesma rota do cartão de antes (`ROTA_DO_LIMITE`, PUT `{limiteDiarioMinutos}`). O
 * cartão só aparece quando o serviço do jogo diz que alguma criança da conta vê o jogo; serviço
 * fora ou resposta estranha, ele fica escondido, como antes. Com quem as crianças podem interagir
 * no jogo segue aqui, aberto pelo botão.
 */
export function TempoLivreDoArquipelago({ nomes }: { nomes: string }) {
  const titulo = useId()
  const [limite, setLimite] = useState<number | null>(null)
  const [permissoes, setPermissoes] = useState<PermissoesDaFamilia | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState('')
  const [aviso, setAviso] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    void (async () => {
      try {
        const response = await sessionFetch(ROTA_DO_LIMITE, { signal: controller.signal })
        const data = LeituraDoLimiteDaFamiliaSchema.safeParse(await response.json())
        if (!response.ok || !data.success || controller.signal.aborted) return
        if (!data.data.algumaCriancaVe) return
        setLimite(data.data.limiteDiarioMinutos)
        const lidas = await ler(ROTA_DAS_PERMISSOES, PermissoesDaFamiliaSchema, controller.signal)
        if (!controller.signal.aborted) setPermissoes(lidas)
      } catch {
        // Sem o serviço do jogo o cartão continua escondido.
      }
    })()
    return () => controller.abort()
  }, [])

  if (limite === null) return null

  async function mudar(minutos: number) {
    if (ocupado || limite === null) return
    const valor = Math.min(
      LIMITE_DIARIO_MAXIMO_MINUTOS,
      Math.max(LIMITE_DIARIO_MINIMO_MINUTOS, minutos),
    )
    if (valor === limite) return
    setOcupado(true)
    setErro('')
    setAviso('')
    try {
      const response = await sessionFetch(ROTA_DO_LIMITE, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ limiteDiarioMinutos: valor }),
      })
      const data = LimiteDaFamiliaSchema.safeParse(await response.json())
      if (!response.ok || !data.success) throw new Error('limite não salvo')
      setLimite(data.data.limiteDiarioMinutos)
      setAviso(`Salvo: ${duracaoPorExtenso(data.data.limiteDiarioMinutos)} por dia.`)
    } catch {
      setErro('Não consegui salvar agora. Tente de novo daqui a pouco.')
    } finally {
      setOcupado(false)
    }
  }

  return (
    <section aria-labelledby={titulo} className="sz-card flex flex-col gap-3 p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 flex-1 basis-56 flex-col gap-0.5">
          <h3 id={titulo} className="sz-h3">
            Arquipélago: tempo livre por dia
          </h3>
          <span className="text-[0.85rem] text-muted-foreground">
            Vale para {nomes}. Criar no Estúdio, no Pinta ou no Molda não conta.
          </span>
        </div>
        <div className="flex items-center gap-2" aria-busy={ocupado}>
          <button
            type="button"
            className="sz-btn-outline min-h-11 min-w-11 px-0"
            aria-label={`Menos ${LIMITE_DIARIO_PASSO_MINUTOS} minutos`}
            disabled={ocupado || limite <= LIMITE_DIARIO_MINIMO_MINUTOS}
            onClick={() => void mudar(limite - LIMITE_DIARIO_PASSO_MINUTOS)}
          >
            <Minus className="size-4" aria-hidden />
          </button>
          <output aria-live="polite" className="min-w-[4.5rem] text-center font-black tabular-nums">
            {duracaoPorExtenso(limite)}
          </output>
          <button
            type="button"
            className="sz-btn-outline min-h-11 min-w-11 px-0"
            aria-label={`Mais ${LIMITE_DIARIO_PASSO_MINUTOS} minutos`}
            disabled={ocupado || limite >= LIMITE_DIARIO_MAXIMO_MINUTOS}
            onClick={() => void mudar(limite + LIMITE_DIARIO_PASSO_MINUTOS)}
          >
            <Plus className="size-4" aria-hidden />
          </button>
        </div>
      </div>
      {erro ? (
        <p role="alert" className="font-semibold text-(--erro) text-[0.85rem]">
          {erro}
        </p>
      ) : null}
      {aviso ? (
        <p role="status" className="text-[0.85rem] text-muted-foreground">
          {aviso}
        </p>
      ) : null}
      {permissoes ? (
        <details className="group">
          <summary className="inline-flex min-h-11 cursor-pointer items-center font-bold text-(--link)">
            Com quem podem interagir no jogo
          </summary>
          <div className="pt-2">
            <PermissoesDeVisita inicial={permissoes} />
          </div>
        </details>
      ) : null}
    </section>
  )
}
