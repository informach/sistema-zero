'use client'

import {
  KidsPlatformPreferencesSchema,
  LeagueVisibilitySchema,
} from '@sistemazero/core/kids-platform'
import { sessionFetch as fetch } from '@sistemazero/member-shell/lib/session-fetch'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { z } from 'zod'
import { FalhaParcial, SalvoComDesfazer, useSalvoComDesfazer } from '@/components/familia/estados'
import { cn } from '@/lib/cn'

const Resposta = z.object({
  platform: KidsPlatformPreferencesSchema.nullable().optional(),
  leagueVisibility: LeagueVisibilitySchema.optional(),
})

type Escolha = { aparece: boolean; escolheu: boolean | null }

/**
 * A escolha lida da conta: o `leagueVisibility` do members (16/12/2026: quem nunca escolheu não
 * aparece para os outros). Com o members anterior, sem ele, vale o `leagueSelfOnly` gravado, e sem
 * ele o adulto também não aparece. `null` = não deu para ler.
 */
export async function lerEscolhaDoRanking(viewerId: string): Promise<Escolha | null> {
  const response = await fetch('/api/members/preferences', {
    headers: { 'x-sz-viewer': viewerId },
    cache: 'no-store',
  }).catch(() => null)
  if (!response?.ok) return null
  const parsed = Resposta.safeParse(await response.json().catch(() => null))
  if (!parsed.success) return null
  const { leagueVisibility, platform } = parsed.data
  if (leagueVisibility)
    return { aparece: !leagueVisibility.selfOnly, escolheu: leagueVisibility.chosen }
  return { aparece: platform?.leagueSelfOnly === false, escolheu: null }
}

/** A frase do estado, que diz o padrão a quem nunca escolheu. */
export function fraseDoRanking(escolha: Escolha): string {
  if (escolha.aparece) return 'Ligado: os outros veem você no ranking do mês e na liga.'
  if (escolha.escolheu === false)
    return 'Desligado: você ainda não escolheu, e quem não escolhe não aparece para os outros.'
  return 'Desligado: você não aparece para os outros. Você continua vendo a sua posição.'
}

/**
 * "Aparecer no ranking e na liga" (Mesa da família, lote 4; guia: não exigir competição). Desligado
 * de saída: quem nunca escolheu não aparece para os outros, e a tela diz isso. Desligado, a pessoa
 * continua vendo a própria posição. Volta atrás com um toque. `variante="linha"` é a linha da
 * prancha Percurso (dentro do cartão "Ranking e liga"); a de sempre é o cartão do ranking.
 */
export function SairDoRanking({
  viewerId,
  variante = 'cartao',
  readOnly = false,
}: {
  viewerId: string
  variante?: 'cartao' | 'linha'
  readOnly?: boolean
}) {
  const ids = useId()
  const [escolha, setEscolha] = useState<Escolha | null>(null)
  const [estado, setEstado] = useState<'lendo' | 'pronto' | 'falhou'>('lendo')
  const [erro, setErro] = useState(false)
  const aviso = useSalvoComDesfazer()
  // O Desfazer chama a versão de agora (a escolha atual), não a do momento do aviso.
  const trocarAgora = useRef<typeof trocar>(async () => false)
  trocarAgora.current = trocar
  const ler = useCallback(
    (vivo: () => boolean) => {
      setEstado('lendo')
      void lerEscolhaDoRanking(viewerId).then((lida) => {
        if (!vivo()) return
        setEscolha(lida)
        setEstado(lida ? 'pronto' : 'falhou')
      })
    },
    [viewerId],
  )
  useEffect(() => {
    let vivo = true
    ler(() => vivo)
    return () => {
      vivo = false
    }
  }, [ler])

  /** Grava a escolha; `desfazendo` grava a volta sem outro aviso. */
  async function trocar(desfazendo = false): Promise<boolean> {
    if (!escolha) return false
    const anterior = escolha
    const proximo = { aparece: !escolha.aparece, escolheu: true }
    setEscolha(proximo)
    setErro(false)
    const response = await fetch('/api/members/preferences', {
      method: 'PUT',
      headers: { 'content-type': 'application/json', 'x-sz-viewer': viewerId },
      body: JSON.stringify({ platform: { version: 1, leagueSelfOnly: !proximo.aparece } }),
    }).catch(() => null)
    if (!response?.ok) {
      setEscolha(anterior)
      setErro(true)
      return false
    }
    if (!desfazendo) {
      aviso.mostrar({
        mensagem: proximo.aparece
          ? 'Você aparece no ranking e na liga.'
          : 'Você não aparece mais no ranking.',
        desfazer: () => trocarAgora.current(true),
      })
    }
    return true
  }

  const titulo =
    variante === 'linha'
      ? 'Aparecer no ranking e na liga'
      : 'Aparecer no ranking e na liga para os outros'
  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-3',
        variante === 'linha'
          ? 'rounded-[14px] border border-border bg-card px-4 py-3'
          : 'sz-card px-5 py-4',
      )}
    >
      <div className="flex min-w-0 flex-1 basis-[14rem] flex-col gap-0.5">
        <strong id={`${ids}-titulo`}>{titulo}</strong>
        <span id={`${ids}-estado`} className="text-[0.85rem] text-muted-foreground">
          {estado === 'lendo'
            ? 'Lendo a sua escolha…'
            : escolha
              ? fraseDoRanking(escolha)
              : 'A escolha de antes continua valendo.'}
        </span>
      </div>
      {estado === 'falhou' ? (
        <FalhaParcial
          parte="a sua escolha"
          compacta
          onTentar={() => ler(() => true)}
          className="w-full"
        />
      ) : (
        <button
          type="button"
          role="switch"
          aria-checked={escolha?.aparece ?? false}
          aria-labelledby={`${ids}-titulo`}
          aria-describedby={`${ids}-estado`}
          disabled={!escolha || readOnly}
          onClick={() => void trocar()}
          // O alvo de toque tem 44 px; o desenho do interruptor fica no meio.
          className="group relative grid min-h-11 min-w-11 shrink-0 place-items-center rounded-full disabled:opacity-50"
        >
          <span
            aria-hidden
            className="sz-switch group-aria-checked:bg-(--ok) group-aria-checked:after:translate-x-[1rem]"
          />
        </button>
      )}
      <SalvoComDesfazer controle={aviso} className="w-full" />
      {erro ? (
        <p role="alert" className="w-full text-[0.85rem] text-destructive">
          Não deu para guardar agora. Tente de novo.
        </p>
      ) : null}
    </div>
  )
}
