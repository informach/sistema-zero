'use client'

import type { ActivityCataloguePage } from '@sistemazero/core/activity-attempts'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { DEFAULT_LEARNING_AREAS } from '@sistemazero/core/band-authoring'
import type { useCataloguePage } from '@sistemazero/member-shell/components/activity-library/catalogue-page'
import { EsperaDaFaixa } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import { Balao, Botao, passo, Recado } from '@sistemazero/member-shell/components/kids'
import { ClipboardList, Route } from 'lucide-react'
import Link from 'next/link'
import { useMemo } from 'react'
import { FimDaLista } from '../convivio/fim-da-lista'
import { enderecoDaAtividade } from '../explorador/volta-ao-mapa'
import { KidsBand } from '../kids-band'
import { AltoDaPagina, type Volta } from '../moldura/alto-da-pagina'
import { useFaixa } from '../moldura/faixa'
import { Familia } from '../moldura/familia'
import { NaoAbriu } from '../moldura/nao-abriu'
import { useAvaliacoes } from './avaliacoes'
import { ListaDeAtividades } from './lista-de-atividades'

type Atividade = ActivityCataloguePage['items'][number]
type Acervo = ReturnType<typeof useCataloguePage<Atividade>>

/** O nome da matéria, quando a biblioteca é de uma só. */
function nomeDaBiblioteca(itens: readonly Atividade[]): string {
  const areas = new Set(itens.map((item) => item.learningArea ?? null))
  const [unica] = areas
  const area = areas.size === 1 && DEFAULT_LEARNING_AREAS.find(({ slug }) => slug === unica)
  return area ? area.name : 'Atividades'
}

/** A biblioteca que não tem mapa, como a de simulados: as atividades em cartões. */
export function BibliotecaSemMapa({
  libraryId,
  acervo,
  voltar,
  comAvaliacoes = false,
}: {
  libraryId: string
  acervo: Acervo
  voltar: Volta & { href: string }
  /** O botão "Diagnósticos e simulados", quando a biblioteca tem algum. */
  comAvaliacoes?: boolean
}) {
  const faixa = useFaixa() ?? 'construtor'
  const avaliacoes = useAvaliacoes(libraryId, comAvaliacoes)
  const { page, error, loading } = acervo
  const itens = page?.items
  const atividades = useMemo(
    () =>
      (itens ?? []).map((item) => ({
        activityId: item.activityId,
        title: item.title,
        href: enderecoDaAtividade(libraryId, item),
        area: item.learningArea,
        classificacoes: item.pedagogicalClassifications,
        ageBand: item.ageBand,
      })),
    [itens, libraryId],
  )
  const faisca = faixa === 'faisca'
  const abrindo = !page && !error
  const nome = faisca ? 'Vamos brincar?' : nomeDaBiblioteca(itens ?? [])
  const vazia = page && !atividades.length && !page.hasMore
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      <AltoDaPagina
        titulo={abrindo && !faisca ? null : nome}
        frase={atividades.length ? 'Cada atividade abre em uma página própria.' : undefined}
        fala={abrindo && !faisca ? null : [nome]}
        voltar={voltar}
        ladoDesce
      >
        {avaliacoes ? (
          <Botao como={Link} papel="outro" icone={ClipboardList} href={avaliacoes}>
            Diagnósticos e simulados
          </Botao>
        ) : null}
      </AltoDaPagina>
      {error && !page ? (
        <NaoAbriu
          daPagina
          titulo={passo(faixa, {
            faisca: 'As brincadeiras não vieram agora',
            explorador: 'A biblioteca não veio agora',
          })}
          frase="Suas estrelas estão guardadas."
          saida={{ nome: voltar.label, href: voltar.href, icone: Route, de: 'construtor' }}
          tentarDeNovo={() => void acervo.reload()}
        />
      ) : !page ? (
        <EsperaDaFaixa ferramenta="atividade" frase="Abrindo as atividades" />
      ) : vazia ? (
        <Vazia faixa={faixa} />
      ) : (
        <>
          {faisca ? (
            <Balao pose="happy" ouvir={['Escolha uma brincadeira.']}>
              Escolha uma brincadeira.
            </Balao>
          ) : null}
          <ListaDeAtividades libraryId={libraryId} atividades={atividades} />
          {error ? (
            <NaoAbriu
              titulo={passo(faixa, {
                faisca: 'As outras brincadeiras não vieram agora',
                explorador: 'O resto da lista não veio agora',
              })}
              frase="Suas estrelas estão guardadas."
              tentarDeNovo={() => void acervo.more()}
            />
          ) : (
            <FimDaLista ha={page.hasMore} buscando={loading} onMais={() => void acervo.more()} />
          )}
        </>
      )}
    </KidsBand>
  )
}

const DEPOIS = 'Volte depois: a biblioteca recebe atividades novas.'

function Vazia({ faixa }: { faixa: AgeBand }) {
  const titulo = passo(faixa, {
    faisca: 'As brincadeiras estão chegando',
    explorador: 'Ainda não tem atividade aqui',
    construtor: 'Nenhuma atividade publicada ainda',
  })
  const faisca = faixa === 'faisca'
  return (
    <Recado
      daPagina
      titulo={titulo}
      ouvir={faisca ? [titulo] : [`${titulo}.`, DEPOIS]}
      pose="sleeping"
      figura={faisca ? <Familia arte="brincar" faixa={faixa} /> : undefined}
      acoes={
        <Botao como={Link} papel="seguir" icone={Route} href="/trilhas" grande>
          Ver minha trilha
        </Botao>
      }
    >
      {faisca ? null : DEPOIS}
    </Recado>
  )
}
