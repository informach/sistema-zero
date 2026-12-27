'use client'

import type {
  ActivityAttemptCard,
  ActivityCataloguePage,
} from '@sistemazero/core/activity-attempts'
import type { VilaTier } from '@sistemazero/core/activity-games/vila'
import {
  guardarSilencioDaVila,
  vilaEmSilencio,
} from '@sistemazero/member-shell/components/activity-library/games/vila/preferencias'
import { EsperaDaFaixa } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import { useLearningEntry } from '@sistemazero/member-shell/components/learning-entry'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import Link from '@/components/kids/learning-link'
import { vilaNumber } from '../explorador/vila-progress'
import { enderecoDaAtividade } from '../explorador/volta-ao-mapa'
import { adultoDaVila } from './adulto-das-financas'
import { AdultoDoMapa } from './adulto-do-mapa'
import { BibliotecaComMapa, nomeDoMapa } from './biblioteca-com-mapa'
import { type Missao, useEstrelas } from './estrelas'
import type { DaBiblioteca } from './mapa-das-missoes'

const mesma = (tentativa: ActivityAttemptCard, missao: Missao) =>
  vilaNumber(tentativa.activityTitle) === vilaNumber(missao.title)

/** Educação financeira do Explorador. Os sons ligados aqui valem também dentro dos jogos. */
export function MapaDaVila({
  tier,
  items,
  origin,
  jogo = null,
  ...biblioteca
}: DaBiblioteca & {
  tier: VilaTier
  items: ActivityCataloguePage['items']
  /** O `?de=` das missões, no mapa aberto por dentro de uma trilha. */
  origin?: string
  /** Abrir direto nesta missão, vindo do "Treinar" do simulado. */
  jogo?: number | null
}) {
  const { libraryId } = biblioteca
  const router = useRouter()
  const entry = useLearningEntry()
  const missoes = useMemo(
    () => [...items].sort((a, b) => (vilaNumber(a.title) ?? 0) - (vilaNumber(b.title) ?? 0)),
    [items],
  )
  const estrelas = useEstrelas(libraryId, missoes, mesma)
  const [adulto, setAdulto] = useState(false)
  // A preferência mora na aba, que o servidor não conhece.
  const [ligados, setLigados] = useState(true)
  useEffect(() => setLigados(!vilaEmSilencio()), [])
  const endereco = (missao: number) => {
    const item = missoes[missao - 1]
    return item ? enderecoDaAtividade(libraryId, item, origin) : ''
  }
  // A missão pedida no endereço troca de lugar com o mapa: o voltar dela não a reabre.
  const pedida = jogo === null ? '' : endereco(jogo)
  useEffect(() => {
    if (pedida) {
      entry?.navigate(pedida)
      router.replace(pedida)
    }
  }, [pedida, router, entry])
  if (pedida) return <EsperaDaFaixa ferramenta="jogo" />
  return (
    <>
      <BibliotecaComMapa
        {...biblioteca}
        faixa="explorador"
        materia="financas"
        nivel={tier}
        jogos={estrelas?.jogos ?? null}
        ultimo={estrelas?.ultimo ?? null}
        abrir={(parada) => ({ como: Link, prefetch: false, href: endereco(parada) })}
        adulto={() => setAdulto(true)}
        sons={{
          ligados,
          mudar: () => {
            guardarSilencioDaVila(ligados)
            setLigados(!ligados)
          },
        }}
      />
      {adulto ? (
        <AdultoDoMapa
          biblioteca={nomeDoMapa('financas', 'explorador', tier)}
          texto={adultoDaVila(tier)}
          onFechar={() => setAdulto(false)}
        />
      ) : null}
    </>
  )
}
