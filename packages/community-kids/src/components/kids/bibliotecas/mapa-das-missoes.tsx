'use client'

import { activityLearnerTitle } from '@sistemazero/core/activity-library/activity-title'
import { Botao, Cartao, Janela } from '@sistemazero/member-shell/components/kids'
import { Play } from 'lucide-react'
import { type ComponentProps, useMemo, useState } from 'react'
import Link from '@/components/kids/learning-link'
import type { FaiscaParada, Item } from '@/lib/faisca-biblioteca'
import { enderecoDaAtividade } from '../explorador/volta-ao-mapa'
import { AdultoDoMapa, type TextoDoAdulto } from './adulto-do-mapa'
import { BibliotecaComMapa, nomeDoMapa } from './biblioteca-com-mapa'
import type { ParadaDoJogo } from './dados'
import { type EstrelasDaBiblioteca, useEstrelas } from './estrelas'
import type { DesenhoDaEtapa } from './etapa-com-mapa'
import { desenhoDasMissoes } from './etapa-com-mapa'

/** O que toda biblioteca passa ao mapa, sem mexer. */
export type DaBiblioteca = Pick<
  ComponentProps<typeof BibliotecaComMapa>,
  'libraryId' | 'voltar' | 'final' | 'avaliacoes' | 'niveisDaTrilha'
>

const ACOMPANHAR = [
  'Peça à criança que mostre o que mudou e conte como pensou.',
  'Ela pode escolher qualquer parada. O caminho é uma sugestão de ordem.',
  'A Dica ajuda sem dar a resposta.',
]
const GUARDADO =
  'As estrelas ficam na conta. Ao sair no meio de um jogo, ele volta na mesma rodada.'

/**
 * Nos dois últimos níveis de Educação financeira da Faísca cada parada tem dois jogos. O toque abre o
 * que falta, e as três estrelas enchem com os dois. O baú é a última, com um jogo só.
 */
const PARES = [
  'Mercadinho',
  'No parque',
  'Duas barracas',
  'Cofrinho',
  'Dois destinos',
  'Combinados',
  'Novas trocas',
  'Na bolsa',
  'Baú da Faísca',
] as const
const BAU = PARES.length

export function juntarPares({ jogos, ultimo }: EstrelasDaBiblioteca): EstrelasDaBiblioteca {
  return {
    ultimo: ultimo && Math.ceil(ultimo / 2),
    jogos: PARES.flatMap((nome, i): ParadaDoJogo[] => {
      const dois = jogos.slice(i * 2, i * 2 + 2)
      if (!dois.length) return []
      const juntas = dois.some((j) => j.estrelas === null)
        ? null
        : Math.floor(dois.reduce((n, j) => n + (j.estrelas ?? 0), 0) / dois.length)
      const aberta = dois.find((j) => j.rodada != null)
      return [{ nome, estrelas: juntas, rodada: aberta?.rodada ?? null }]
    }),
  }
}

/** Qual dos dois jogos abre: o que está no meio, o primeiro que falta ou, com tudo pronto, o primeiro. */
export function jogoDoPar(jogos: readonly ParadaDoJogo[], parada: number): number {
  const dois = [parada * 2 - 1, parada * 2].filter((n) => jogos[n - 1])
  return (
    dois.find((n) => jogos[n - 1]?.rodada != null) ??
    dois.find((n) => (jogos[n - 1]?.estrelas ?? 0) < 3) ??
    dois[0] ??
    1
  )
}

/** As paradas que ainda não têm nenhuma estrela: com elas o baú fica fechado. */
export const faltamParaOBau = (jogos: readonly ParadaDoJogo[]) =>
  jogos
    .slice(0, BAU - 1)
    .flatMap((j, i) => (j.estrelas === 0 && j.rodada == null ? [{ ...j, numero: i + 1 }] : []))

/** O mapa das bibliotecas em que cada jogo abre no endereço dele: Faísca e Matemática do Explorador. */
export function MapaDasMissoes({
  paradas,
  libraryId,
  href,
  ...comuns
}: DaBiblioteca & {
  paradas: readonly FaiscaParada[]
  href: (item: Item) => string
}) {
  const missoes = useMemo(() => paradas.map(({ item }) => item), [paradas])
  const lidas = useEstrelas(libraryId, missoes)
  const [adulto, setAdulto] = useState(false)
  const [bau, setBau] = useState(false)
  const { faixa: perfil, materia, nivel } = desenhoDasMissoes(paradas)
  const financas = materia === 'financas'
  const emPares = financas && nivel !== 'basico'
  const naTela = lidas && emPares ? juntarPares(lidas) : lidas
  const faltam = emPares && naTela ? faltamParaOBau(naTela.jogos) : []
  const biblioteca = nomeDoMapa(materia, perfil, nivel)
  const texto: TextoDoAdulto = {
    abertura: `Para ${perfil === 'explorador' ? '7 e 8' : '5 e 6'} anos. ${
      emPares
        ? 'São oito paradas com dois jogos em cada uma, e o baú no fim. Uma estrela em cada parada abre o baú.'
        : `São ${paradas.length} paradas, com três rodadas em cada uma.`
    }`,
    acompanhar: ACOMPANHAR,
    paradas: paradas.map(({ item, skill, home }) => ({
      nome: activityLearnerTitle(item.title),
      treina: skill,
      emCasa: home,
    })),
    guardado: GUARDADO,
  }
  const ligacao = (parada: number) => {
    const jogo = emPares ? jogoDoPar(lidas?.jogos ?? [], parada) : parada
    const item = missoes[jogo - 1]
    return { como: Link, prefetch: false, href: item ? href(item) : '' }
  }
  const primeiraQueFalta = faltam[0]
  const tituloDoBau =
    faltam.length === 1 ? 'Falta 1 parada para abrir' : `Faltam ${faltam.length} paradas para abrir`
  return (
    <>
      <BibliotecaComMapa
        {...comuns}
        faixa={perfil}
        materia={materia}
        nivel={nivel}
        libraryId={libraryId}
        jogos={naTela?.jogos ?? null}
        ultimo={naTela?.ultimo ?? null}
        adulto={() => setAdulto(true)}
        abrir={(parada) =>
          emPares && parada === BAU && faltam.length
            ? { onClick: () => setBau(true) }
            : ligacao(parada)
        }
      />
      {adulto ? (
        <AdultoDoMapa
          materia={materia}
          biblioteca={biblioteca}
          texto={texto}
          onFechar={() => setAdulto(false)}
        />
      ) : null}
      {bau && primeiraQueFalta ? (
        <Janela
          titulo={tituloDoBau}
          figura={
            <img
              src="/kids/bau-da-faisca.webp"
              alt=""
              className="size-[min(220px,23dvh)] object-contain"
            />
          }
          ouvir={[
            tituloDoBau,
            'Ganhe uma estrela em cada parada para abrir o baú.',
            ...faltam.map(({ numero, nome }) => `Parada ${numero}. ${nome}.`),
          ]}
          onFechar={() => setBau(false)}
          acoes={
            <Botao {...ligacao(primeiraQueFalta.numero)} grande papel="seguir" icone={Play}>
              Ir para a parada {primeiraQueFalta.numero}
            </Botao>
          }
        >
          <ul className="flex flex-wrap justify-center gap-3">
            {faltam.map(({ numero, nome }) => (
              <li key={numero}>
                <Cartao
                  solto
                  {...ligacao(numero)}
                  className="flex h-full w-36 max-w-full flex-col items-center justify-center gap-2 p-3 text-center"
                >
                  <span className="kz-titulo grid size-[min(76px,16vw)] place-items-center rounded-full bg-(--kz-verde) text-white">
                    {numero}
                  </span>
                  <span className="kz-apoio">{nome}</span>
                </Cartao>
              </li>
            ))}
          </ul>
        </Janela>
      ) : null}
    </>
  )
}

export function MapaDaPratica({
  items,
  desenho,
  origem,
  ...biblioteca
}: DaBiblioteca & { items: readonly Item[]; desenho: DesenhoDaEtapa; origem?: string }) {
  const andamento = useEstrelas(biblioteca.libraryId, items)
  return (
    <BibliotecaComMapa
      {...biblioteca}
      {...desenho}
      jogos={andamento?.jogos ?? null}
      ultimo={andamento?.ultimo ?? null}
      abrir={(jogo) => ({
        como: Link,
        prefetch: false,
        href: enderecoDaAtividade(biblioteca.libraryId, items[jogo - 1]!, origem),
      })}
    />
  )
}
