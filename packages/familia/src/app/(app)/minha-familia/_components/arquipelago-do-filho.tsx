'use client'

import { LearningLink as Link } from '@sistemazero/member-shell/components/learning-link'
import {
  type SemanaDaFamiliaParaOsPais,
  SemanaDaFamiliaParaOsPaisSchema,
} from '@sistemazero/member-shell/lib/arquipelago-contracts'
import { TreePalm } from 'lucide-react'
import { useEffect, useState } from 'react'
import { SemanaDasCriancas } from './arquipelago-familia'
import { ler, ROTA_DA_SEMANA } from './arquipelago-limit-card'
import { MinijogosDaCrianca } from './arquipelago-minijogos'

/** Só a criança pedida: a semana da família inteira vira a semana de um filho. */
export function semanaDoFilho(
  semana: SemanaDaFamiliaParaOsPais,
  perfilId: string,
): SemanaDaFamiliaParaOsPais {
  return {
    ...semana,
    criancas: semana.criancas.filter((c) => c.perfilId === perfilId),
    aindaSemJogo: semana.aindaSemJogo.filter((c) => c.perfilId === perfilId),
  }
}

/**
 * A aba "No jogo" da página de um filho (redesenho de 14/11/2026): a semana dele no Arquipélago
 * Vagalume e os minijogos que ele fez. As regras (tempo e visitas) valem para a família toda e
 * ficam na página Família. Jogo fechado para a família: só um recado curto, sem minijogos.
 * Falha na leitura: um recado de erro, e os minijogos (leitura própria) seguem.
 */
export function ArquipelagoDoFilho({ perfilId, nome }: { perfilId: string; nome: string }) {
  const [semana, setSemana] = useState<SemanaDaFamiliaParaOsPais | null | 'fechado' | 'erro'>(null)
  useEffect(() => {
    const controller = new AbortController()
    void (async () => {
      const lida = await ler(ROTA_DA_SEMANA, SemanaDaFamiliaParaOsPaisSchema, controller.signal)
      if (controller.signal.aborted) return
      setSemana(
        lida === null ? 'erro' : lida.algumaCriancaVe ? semanaDoFilho(lida, perfilId) : 'fechado',
      )
    })()
    return () => controller.abort()
  }, [perfilId])
  return (
    <section className="sz-card flex min-w-0 flex-col gap-6 p-5 sm:p-6">
      <div className="flex items-start gap-3">
        <span className="bg-primary text-primary-foreground inline-flex size-10 shrink-0 items-center justify-center rounded-full">
          <TreePalm className="size-5" aria-hidden="true" />
        </span>
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="sz-display text-[1.25rem]">{nome} no Arquipélago Vagalume</h2>
          <p className="max-w-2xl text-muted-foreground text-sm">
            O que {nome} fez no jogo da plataforma nos últimos dias. O tempo de jogo e as visitas
            são regras da família:{' '}
            <Link
              href="/minha-familia/criancas"
              className="font-bold text-primary underline-offset-4 hover:underline"
            >
              mudar na página Família
            </Link>
            .
          </p>
        </div>
      </div>
      {semana === 'fechado' ? (
        <p className="text-muted-foreground text-sm">
          O Arquipélago Vagalume ainda não abriu para a sua família. Quando abrir, o que {nome}{' '}
          fizer no jogo aparece aqui.
        </p>
      ) : semana === 'erro' ? (
        <p role="status" className="text-muted-foreground text-sm">
          Não conseguimos ler o jogo agora. Tente de novo daqui a pouco.
        </p>
      ) : semana ? (
        <SemanaDasCriancas semana={semana} limiteDiarioMinutos={semana.limiteDiarioMinutos} />
      ) : null}
      {/* Depois da leitura da semana: com o jogo fechado, nem pede os minijogos. */}
      {semana === null || semana === 'fechado' ? null : (
        <MinijogosDaCrianca perfilId={perfilId} nome={nome} />
      )}
    </section>
  )
}
