'use client'

import { libraryLearnerName } from '@sistemazero/core/activity-library/learner-names'
import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import type { Materia } from '@sistemazero/ui/kids/mapa'
import { useContext, useEffect, useMemo, useState } from 'react'
import Link from '@/components/kids/learning-link'
import { MATERIAS } from './dados'
import { type Desenho, lerDesenho } from './desenho'
import { EstadoDoMapa } from './estado-do-mapa'
import { type EstrelasDaBiblioteca, useEstrelas } from './estrelas'
import { comLaboratorio, Laboratorios, paradasDoLaboratorio } from './ilha-do-laboratorio'
import { MapaDasBibliotecas, type PropsDoMapaDasBibliotecas } from './mapa-das-bibliotecas'
import type { NivelDoMapa } from './mapas'
import { useVizinhas } from './vizinhas'

const NO_ENDERECO: Record<Materia, string> = {
  matematica: 'matematica',
  financas: 'educacao-financeira',
  digitacao: 'digitacao',
  empreendedorismo: 'empreendedorismo',
  computacao: 'computacao',
}

const SEM_LABORATORIO: EstrelasDaBiblioteca = { jogos: [], ultimo: null }

/** O nome da biblioteca para quem aprende: "Oficina dos Quebra-Cabeças". */
export const nomeDoMapa = (materia: Materia, faixa: AgeBand, nivel: NivelDoMapa) =>
  libraryLearnerName(`${NO_ENDERECO[materia]}-${faixa}-${nivel}`)?.title ?? MATERIAS[materia].nome

/**
 * O mapa de uma biblioteca com o que ele precisa buscar: o desenho da faixa, os outros níveis que a
 * pessoa tem e a prova do fim. As estrelas e os simulados vêm de quem chama; até chegarem, a espera da faixa.
 * As missões do computador entram aqui, depois dos jogos: elas são paradas como as outras, nos mapas de todas
 * as matérias.
 */
export function BibliotecaComMapa({
  libraryId,
  niveisDaTrilha,
  jogos,
  ultimo = null,
  terminou,
  abrir,
  ...resto
}: Omit<PropsDoMapaDasBibliotecas, 'titulo' | 'desenho' | 'cena' | 'niveis' | 'jogos'> & {
  libraryId: string
  niveisDaTrilha?: PropsDoMapaDasBibliotecas['niveis']
  jogos: PropsDoMapaDasBibliotecas['jogos'] | null
}) {
  const { faixa, materia, nivel, voltar, final } = resto
  const [vez, tentar] = useState(0)
  const [desenho, setDesenho] = useState<Desenho | 'falhou' | null>(null)
  // O quadro pode desmontar a espera antes de enviar os jogos. Só a montagem
  // com paradas deve consumir a cópia do histórico reservada para a ilha.
  const bibliotecaPronta = jogos ? libraryId : null
  const vizinhas = useVizinhas(niveisDaTrilha ? null : bibliotecaPronta)
  const missoes = useContext(Laboratorios)
  const doLaboratorio = useEstrelas(
    missoes.length ? bibliotecaPronta : null,
    missoes,
    undefined,
    'daIlha',
  )
  const laboratorio = missoes.length ? doLaboratorio : SEM_LABORATORIO
  const quantos = jogos?.length ?? 0
  const lugares = desenho && desenho !== 'falhou' ? desenho.desenho : null
  const comIlha = useMemo(
    () =>
      lugares &&
      comLaboratorio(lugares, { faixa, materia, jogos: quantos, missoes: missoes.length }),
    [lugares, faixa, materia, quantos, missoes.length],
  )
  // biome-ignore lint/correctness/useExhaustiveDependencies: `vez` é o "Tentar de novo"
  useEffect(() => {
    let vale = true
    setDesenho(null)
    void lerDesenho({ faixa, materia, nivel })
      .catch(() => 'falhou' as const)
      .then((lido) => {
        if (vale) setDesenho(lido)
      })
    return () => {
      vale = false
    }
  }, [faixa, materia, nivel, vez])
  const titulo = nomeDoMapa(materia, faixa, nivel)
  if (desenho === 'falhou' || !desenho || !comIlha || !jogos || !laboratorio)
    return (
      <EstadoDoMapa
        titulo={titulo}
        faixa={faixa}
        materia={materia}
        nivel={nivel}
        voltar={voltar}
        falha={desenho === 'falhou' ? () => tentar((n) => n + 1) : undefined}
      />
    )
  return (
    <MapaDasBibliotecas
      {...resto}
      {...desenho}
      desenho={comIlha}
      titulo={titulo}
      jogos={[...jogos, ...paradasDoLaboratorio(laboratorio.jogos, { faixa, materia })]}
      ultimo={laboratorio.recente && laboratorio.ultimo ? quantos + laboratorio.ultimo : ultimo}
      terminou={terminou && laboratorio.jogos.every(({ estrelas }) => estrelas === 3)}
      abrir={(jogo) => {
        const missao = missoes[jogo - quantos - 1]
        return missao ? { como: Link, prefetch: false, href: missao.href } : abrir(jogo)
      }}
      niveis={niveisDaTrilha ?? vizinhas.niveis}
      final={
        final ??
        ((materia === 'digitacao' || materia === 'empreendedorismo') && vizinhas.final
          ? { ...vizinhas.final, nome: MATERIAS[materia].final }
          : vizinhas.final)
      }
    />
  )
}
