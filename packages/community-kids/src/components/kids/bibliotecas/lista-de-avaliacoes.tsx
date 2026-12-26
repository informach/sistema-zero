'use client'

import {
  type ActivityAssessmentCandidate,
  ActivityAssessmentCandidatesSchema,
  type AssessmentNovelty,
} from '@sistemazero/core/activity-learning'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { useCataloguePage } from '@sistemazero/member-shell/components/activity-library/catalogue-page'
import { EsqueletoDeLinhas } from '@sistemazero/member-shell/components/estados/esqueletos-de-lista'
import { Botao, Linha, Lista, passo, Recado } from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { ArrowRight, Compass, Map as Mapa, Puzzle, Shapes, Trophy } from 'lucide-react'
import Link from 'next/link'
import { useCallback } from 'react'
import { FimDaLista } from '../convivio/fim-da-lista'
import { enderecoDaAtividade } from '../explorador/volta-ao-mapa'
import { useCrianca, useFaixa } from '../moldura/faixa'
import { NaoAbriu } from '../moldura/nao-abriu'

/** Se os problemas são novos para a pessoa, na fala de cada faixa. */
const NOVIDADE: Readonly<
  Record<AssessmentNovelty, Partial<Record<AgeBand, string>> & { faisca: string }>
> = {
  fresh: {
    faisca: 'Você ainda não viu estas perguntas.',
    explorador: 'Problemas que você ainda não viu.',
  },
  mixed: {
    faisca: 'Algumas perguntas você já viu.',
    explorador: 'Alguns problemas você já viu.',
    arquiteto: 'Parte dos problemas você já viu. Compare os resultados com cuidado.',
  },
  practice: {
    faisca: 'Você já viu estas perguntas. Pode fazer de novo.',
    explorador: 'Você já viu estes problemas. Vale como treino.',
  },
}
export const fraseDaNovidade = (novidade: AssessmentNovelty, faixa: AgeBand) =>
  passo(faixa, NOVIDADE[novidade])

/** O desenho de cada prova: o Canguru, a Mirim, a OBMEP. O diagnóstico é a bússola. */
function desenhoDaProva(titulo: string) {
  if (/diagn[óo]stico/i.test(titulo)) return { icone: Compass, cor: 'teal' } as const
  if (/canguru/i.test(titulo)) return { icone: Puzzle, cor: 'azul' } as const
  if (/mirim/i.test(titulo)) return { icone: Shapes, cor: 'verde' } as const
  return { icone: Trophy, cor: 'roxo' } as const
}

/** O nome sem o começo que só interessa à equipe. */
export const nomeDaAvaliacao = (titulo: string) => titulo.replace(/^Avaliação reservada · /, '')

const chave = (item: ActivityAssessmentCandidate) => item.activityId

/** "Diagnósticos e simulados" de uma biblioteca: quantas questões, quanto tempo e se é novidade. */
export function ListaDeAvaliacoes({
  libraryId,
  subjectKey,
}: {
  libraryId: string
  subjectKey: string
}) {
  const faixa = useFaixa() ?? 'construtor'
  const crianca = useCrianca()
  const buscar = useCallback(
    async (after: string | null, signal: AbortSignal) => {
      const query = new URLSearchParams({ libraryId, ...(after ? { after } : {}) })
      const resposta = await sessionFetch(`/api/bibliotecas/avaliacoes?${query}`, {
        cache: 'no-store',
        signal,
      })
      if (!resposta.ok) throw new Error('Não deu para consultar os diagnósticos e simulados.')
      const { items, next } = ActivityAssessmentCandidatesSchema.parse(await resposta.json())
      return { items, hasMore: next !== null, nextCursor: next }
    },
    [libraryId],
  )
  const { page, error, loading, reload, more } = useCataloguePage<
    ActivityAssessmentCandidate,
    undefined,
    string
  >(`${subjectKey}:${libraryId}`, buscar, chave)
  if (error && !page)
    return (
      <NaoAbriu
        daPagina
        titulo="A lista não veio agora"
        frase="O que você já fez está guardado."
        tentarDeNovo={() => void reload()}
      />
    )
  if (!page) return <EsqueletoDeLinhas frase="Buscando os diagnósticos e simulados" quantas={3} />
  if (!page.items.length && !page.hasMore)
    return (
      <Recado
        daPagina
        pose="sleeping"
        titulo="Ainda não tem diagnóstico nem simulado aqui"
        ouvir={['Ainda não tem diagnóstico nem simulado aqui.', 'Volte depois.']}
        acoes={
          <Botao como={Link} papel="seguir" icone={Mapa} href={`/bibliotecas/${libraryId}`}>
            Voltar para a biblioteca
          </Botao>
        }
      >
        Volte depois.
      </Recado>
    )
  return (
    <section aria-label="Diagnósticos e simulados" className="flex flex-col gap-(--fx-vao)">
      <Lista>
        {page.items.map((item) => {
          const nome = nomeDaAvaliacao(item.title)
          const quanto = `${item.items} ${item.items === 1 ? 'questão' : 'questões'}, ${item.estimatedMinutes} minutos previstos.`
          const frase = `${quanto} ${fraseDaNovidade(item.novelty, faixa)}`
          return (
            <Linha
              key={item.activityId}
              {...desenhoDaProva(item.title)}
              nome={nome}
              frase={frase}
              lado={
                <>
                  {crianca ? <ZappyOuvirButton textos={[nome, frase]} compacto /> : null}
                  <Botao
                    como={Link}
                    papel="outro"
                    icone={ArrowRight}
                    iconeNoFim
                    prefetch={false}
                    href={enderecoDaAtividade(item.libraryId, item)}
                    aria-label={`Ver a atividade: ${nome}`}
                  >
                    Ver a atividade
                  </Botao>
                </>
              }
            />
          )
        })}
      </Lista>
      {error ? (
        <NaoAbriu
          titulo="O resto da lista não veio agora"
          frase="O que você já fez está guardado."
          tentarDeNovo={() => void more()}
        />
      ) : (
        <FimDaLista ha={page.hasMore} buscando={loading} onMais={() => void more()} />
      )}
    </section>
  )
}
