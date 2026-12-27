'use client'

import {
  type ActivityAssessmentCandidate,
  ActivityAssessmentCandidatesSchema,
  type AssessmentNovelty,
} from '@sistemazero/core/activity-learning'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { useCataloguePage } from '@sistemazero/member-shell/components/activity-library/catalogue-page'
import { EsqueletoDeLinhas } from '@sistemazero/member-shell/components/estados/esqueletos-de-lista'
import {
  Balao,
  Botao,
  Cartao,
  Ladrilho,
  Linha,
  Lista,
  passo,
  Recado,
} from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { ArrowRight, Blocks, Coins, Map as Mapa, Play, Trophy } from 'lucide-react'
import { useCallback } from 'react'
import Link from '@/components/kids/learning-link'
import { FimDaLista } from '../convivio/fim-da-lista'
import { enderecoDaAtividade } from '../explorador/volta-ao-mapa'
import { AltoDaPagina } from '../moldura/alto-da-pagina'
import { useCrianca, useFaixa } from '../moldura/faixa'
import { NaoAbriu } from '../moldura/nao-abriu'
import { desenhoDaProva } from './desenho-da-prova'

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

/** O nome sem o começo que só interessa à equipe. */
export const nomeDaAvaliacao = (titulo: string) => titulo.replace(/^Avaliação reservada · /, '')

const chave = (item: ActivityAssessmentCandidate) => item.activityId

export function CabecalhoDeAvaliacoes({ libraryId }: { libraryId: string }) {
  const pequena = useFaixa() === 'faisca'
  const titulo = pequena ? 'Mostre o que você sabe' : 'Simulados'
  const frase = pequena ? '' : 'Responda no seu ritmo. O resultado aparece quando você entregar.'
  return (
    <AltoDaPagina
      titulo={titulo}
      frase={frase}
      fala={frase ? [`${titulo}.`, frase] : [titulo]}
      voltar={{ href: `/bibliotecas/${libraryId}`, label: 'Voltar para a biblioteca' }}
    />
  )
}

const incentivo = 'Sem pressa. Pode errar, eu ajudo!'

/** Só as avaliações que a biblioteca retornou. A matéria muda a capa, nunca o destino. */
function AvaliacoesDaFaisca({ itens }: { itens: readonly ActivityAssessmentCandidate[] }) {
  return (
    <>
      <Balao pose="happy" largo className="max-w-[50rem]" ouvir={[incentivo]}>
        {incentivo}
      </Balao>
      <ul className="kz-avaliacoes-faisca">
        {itens.map((item, index) => {
          const nome = nomeDaAvaliacao(item.title)
          const materia = /finan[cç]/i.test(nome)
            ? 'financas'
            : /matem[aá]tica/i.test(nome)
              ? 'matematica'
              : null
          const dados = `${item.items} ${item.items === 1 ? 'questão' : 'questões'}, ${item.estimatedMinutes} minutos previstos. ${fraseDaNovidade(item.novelty, 'faisca')}`
          return (
            <Cartao como="li" key={item.activityId}>
              {materia && (
                <img width={972} height={486} src={`/ilustra/avaliacao-${materia}.webp`} alt="" />
              )}
              <div className="flex items-center gap-3">
                <Ladrilho
                  icone={materia === 'financas' ? Coins : materia ? Blocks : Trophy}
                  cor={materia === 'financas' ? 'verde' : 'azul'}
                />
                <h2 className="kz-nome min-w-0 flex-1 wrap-anywhere">{nome}</h2>
                <ZappyOuvirButton compacto textos={[nome, dados]} rotulo={`Ouvir ${nome}`} />
              </div>
              <span className="sr-only" id={`detalhes-${item.activityId}`}>
                {dados}
              </span>
              <Botao
                como={Link}
                papel={index === 0 ? 'seguir' : 'outro'}
                grande
                cheio
                icone={Play}
                prefetch={false}
                href={enderecoDaAtividade(item.libraryId, item)}
                aria-label={`Começar: ${nome}`}
                aria-describedby={`detalhes-${item.activityId}`}
              >
                Começar
              </Botao>
            </Cartao>
          )
        })}
      </ul>
    </>
  )
}

/** Os simulados de uma biblioteca: quantas questões, quanto tempo e se é novidade. */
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
    <section aria-label="Simulados" className="flex flex-col gap-(--fx-vao)">
      {faixa === 'faisca' ? (
        <AvaliacoesDaFaisca itens={page.items} />
      ) : (
        <Lista>
          {page.items.map((item) => {
            const nome = nomeDaAvaliacao(item.title)
            const quanto = `${item.items} ${item.items === 1 ? 'questão' : 'questões'}, ${item.estimatedMinutes} minutos previstos.`
            const frase = `${quanto} ${fraseDaNovidade(item.novelty, faixa)}`
            return (
              <Linha
                key={item.activityId}
                {...(desenhoDaProva(item.title) ?? { icone: Trophy, cor: 'roxo' })}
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
      )}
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
