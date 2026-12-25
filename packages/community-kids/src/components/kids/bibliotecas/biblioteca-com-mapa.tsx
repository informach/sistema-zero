'use client'

import { libraryLearnerName } from '@sistemazero/core/activity-library/learner-names'
import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import { EsperaDaFaixa } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import type { Materia } from '@sistemazero/ui/kids/mapa'
import { useEffect, useState } from 'react'
import { MapaNaoAbriu } from '../moldura/nao-abriu'
import { useAvaliacoes } from './avaliacoes'
import { MATERIAS } from './dados'
import { MapaDasBibliotecas, type PropsDoMapaDasBibliotecas } from './mapa-das-bibliotecas'
import { MAPAS, type MapaDesenhado, type NivelDoMapa } from './mapas'
import { useVizinhas } from './vizinhas'

const NO_ENDERECO: Record<Materia, string> = {
  matematica: 'matematica',
  financas: 'educacao-financeira',
  computacao: 'computacao',
}

/** O nome da biblioteca para quem aprende: "Oficina dos Quebra-Cabeças". */
export const nomeDoMapa = (materia: Materia, faixa: AgeBand, nivel: NivelDoMapa) =>
  libraryLearnerName(`${NO_ENDERECO[materia]}-${faixa}-${nivel}`)?.title ?? MATERIAS[materia].nome

type Desenho = { desenho: MapaDesenhado; cena?: string }

async function lerDesenho(faixa: AgeBand, materia: Materia, nivel: NivelDoMapa): Promise<Desenho> {
  const desenho = (await MAPAS[faixa][materia]()).default[nivel]
  if (!desenho.cena) return { desenho }
  const resposta = await fetch(`/mapas/${desenho.cena}.svg`)
  if (!resposta.ok) throw new Error('O mar do mapa não veio.')
  return { desenho, cena: await resposta.text() }
}

/**
 * O mapa de uma biblioteca com o que ele precisa buscar: o desenho da faixa, os outros níveis que a
 * pessoa tem e a prova do fim. As estrelas vêm de quem chama; até chegarem, a espera da faixa.
 */
export function BibliotecaComMapa({
  libraryId,
  jogos,
  comAvaliacoes = false,
  ...resto
}: Omit<
  PropsDoMapaDasBibliotecas,
  'titulo' | 'desenho' | 'cena' | 'niveis' | 'jogos' | 'avaliacoes'
> & {
  libraryId: string
  /** Procurar os diagnósticos e simulados desta biblioteca. */
  comAvaliacoes?: boolean
  jogos: PropsDoMapaDasBibliotecas['jogos'] | null
}) {
  const { faixa, materia, nivel, voltar, final } = resto
  const [vez, tentar] = useState(0)
  const [desenho, setDesenho] = useState<Desenho | 'falhou' | null>(null)
  const vizinhas = useVizinhas(libraryId)
  const avaliacoes = useAvaliacoes(libraryId, comAvaliacoes)
  // biome-ignore lint/correctness/useExhaustiveDependencies: `vez` é o "Tentar de novo"
  useEffect(() => {
    let vale = true
    setDesenho(null)
    void lerDesenho(faixa, materia, nivel)
      .catch(() => 'falhou' as const)
      .then((lido) => {
        if (vale) setDesenho(lido)
      })
    return () => {
      vale = false
    }
  }, [faixa, materia, nivel, vez])
  if (desenho === 'falhou')
    return <MapaNaoAbriu voltar={voltar.href} tentarDeNovo={() => tentar((n) => n + 1)} />
  if (!desenho || !jogos) return <EsperaDaFaixa ferramenta="mapa" />
  return (
    <MapaDasBibliotecas
      {...resto}
      {...desenho}
      titulo={nomeDoMapa(materia, faixa, nivel)}
      jogos={jogos}
      niveis={vizinhas.niveis}
      final={final ?? vizinhas.final}
      avaliacoes={avaliacoes}
    />
  )
}
