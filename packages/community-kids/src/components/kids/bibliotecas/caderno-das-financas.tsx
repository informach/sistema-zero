'use client'

import type { ActivityPlayerView } from '@sistemazero/core/activity-attempts'
import { regraDaRodada } from '@sistemazero/core/activity-games/regras-financas'
import { activityLearnerTitle } from '@sistemazero/core/activity-library/activity-title'
import { anotacoesDaAba } from '@sistemazero/member-shell/components/activity-library/games/construtor-financeira/guardado'
import type { FinanceEdition } from '@sistemazero/member-shell/components/activity-library/games/construtor-financeira/screen'
import {
  AvisoDeFalha,
  Botao,
  Cartao,
  EsperaCurta,
  Grade,
  Janela,
  Linha,
  Lista,
  TituloDaParte,
} from '@sistemazero/member-shell/components/kids'
import { sessionFetch } from '@sistemazero/member-shell/lib/session-fetch'
import { NotebookPen } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { financeProgress } from '../construtor/financeira-progress'
import { enderecoDaTentativa } from '../explorador/volta-ao-mapa'
import { type Missao, tentativas } from './estrelas'
import { mesmaMissao } from './financas-do-mapa'

/** As palavras das paradas que já têm estrela: `[palavra, o que é, exemplo]`. */
export function CadernoDePalavras({
  palavras,
  onFechar,
}: {
  palavras: readonly (readonly string[])[]
  onFechar: () => void
}) {
  // A mesma palavra volta em mais de uma parada: vale a primeira explicação.
  const lista = palavras.filter((p, i) => palavras.findIndex((q) => q[0] === p[0]) === i)
  const frase = lista.length
    ? 'As palavras que já apareceram no seu caminho.'
    : 'Cada parada tem uma palavra nova. Ela aparece aqui com a primeira estrela.'
  return (
    <Janela
      titulo="Caderno de palavras"
      frase={frase}
      largura="larga"
      ouvir={['Caderno de palavras.', frase]}
      onFechar={onFechar}
    >
      {lista.length ? (
        <Grade colunas={2}>
          {lista.map(([palavra = '', oQueE = '', exemplo = '']) => (
            <li key={palavra}>
              <Cartao>
                <TituloDaParte ouvir={[`${palavra}.`, oQueE, exemplo]}>{palavra}</TituloDaParte>
                <p>{oQueE}</p>
                <p className="kz-apoio">{exemplo}</p>
              </Cartao>
            </li>
          ))}
        </Grade>
      ) : null}
    </Janela>
  )
}

/** O que uma parada tem no diário, e a tentativa que abre nele. */
interface PaginaDoDiario {
  jogo: number
  nome: string
  tentativa: string
  linhas: readonly string[]
}

const AO_MESMO_TEMPO = 6
async function aosPoucos<T, R>(itens: readonly T[], ler: (item: T) => Promise<R>): Promise<R[]> {
  const lidos: R[] = []
  for (let i = 0; i < itens.length; i += AO_MESMO_TEMPO)
    lidos.push(...(await Promise.all(itens.slice(i, i + AO_MESMO_TEMPO).map(ler))))
  return lidos
}

/** A previsão e os testes que a conta guarda com a tentativa. */
export function anotacoesDaConta(tier: FinanceEdition, jogo: number, view: ActivityPlayerView) {
  const { draft } = financeProgress(view)
  let testes = 0
  const linhas = view.content.steps.flatMap((_, rodada) => {
    const play = draft[`${jogo}-${rodada}`]?.play
    // Só o Construtor não tem caderno de testes.
    if (!play || play.mechanic === 'fin_construtor') return []
    testes += play.trials?.length ?? 0
    const previsao = play.guess && regraDaRodada(tier, jogo, rodada + 1).forecast?.[play.guess]
    return previsao ? [`Minha previsão: ${previsao}`] : []
  })
  if (testes) linhas.push(testes === 1 ? '1 teste guardado' : `${testes} testes guardados`)
  return linhas
}

async function lerDiario(
  tier: FinanceEdition,
  libraryId: string,
  missoes: readonly Missao[],
  sinal: AbortSignal,
): Promise<readonly PaginaDoDiario[]> {
  const cartoes = await tentativas(libraryId, sinal)
  const paginas = await aosPoucos(
    missoes.map((missao, i) => ({ missao, jogo: i + 1 })),
    async ({ missao, jogo }): Promise<PaginaDoDiario | null> => {
      const minhas = cartoes
        .filter((t) => t.activityId === missao.activityId && mesmaMissao(t, missao))
        .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))
      // Jogar de novo abre outra tentativa: o que foi escrito fica na anterior.
      const tentativa =
        minhas.find((t) => anotacoesDaAba(tier, t.attemptId, jogo).length) ?? minhas[0]
      if (!tentativa) return null
      const escritas = anotacoesDaAba(tier, tentativa.attemptId, jogo).map((a) => a.texto)
      const resposta = await sessionFetch(`/api/bibliotecas/tentativas/${tentativa.attemptId}`, {
        cache: 'no-store',
        signal: sinal,
      }).catch(() => null)
      const daConta = resposta?.ok
        ? anotacoesDaConta(tier, jogo, (await resposta.json()) as ActivityPlayerView)
        : []
      const linhas = [...new Set([...escritas, ...daConta])]
      return linhas.length
        ? {
            jogo,
            nome: activityLearnerTitle(missao.title),
            tentativa: tentativa.attemptId,
            linhas,
          }
        : null
    },
  )
  return paginas.filter((p) => p !== null)
}

/** As paradas com alguma anotação. O texto se escreve dentro do jogo, e o toque abre o jogo nele. */
export function DiarioDeTestes({
  tier,
  libraryId,
  missoes,
  origin,
  onFechar,
}: {
  tier: FinanceEdition
  libraryId: string
  missoes: readonly Missao[]
  origin?: string
  onFechar: () => void
}) {
  const [paginas, setPaginas] = useState<readonly PaginaDoDiario[] | 'falhou' | null>(null)
  const [vez, tentar] = useState(0)
  // biome-ignore lint/correctness/useExhaustiveDependencies: `vez` é o "Tentar de novo"
  useEffect(() => {
    const pedido = new AbortController()
    setPaginas(null)
    void lerDiario(tier, libraryId, missoes, pedido.signal)
      .catch(() => 'falhou' as const)
      .then((lidas) => {
        if (!pedido.signal.aborted) setPaginas(lidas)
      })
    return () => pedido.abort()
  }, [tier, libraryId, missoes, vez])
  const vazio = Array.isArray(paginas) && !paginas.length
  const frase = vazio
    ? 'Ainda não há anotações. Abra o diário dentro de uma parada para escrever uma hipótese ou guardar um teste.'
    : 'Suas hipóteses e seus testes, por parada. Toque em uma para abrir o jogo.'
  return (
    <Janela
      titulo="Diário de testes"
      frase={frase}
      largura="larga"
      ouvir={['Diário de testes.', frase]}
      onFechar={onFechar}
      acoes={
        paginas === 'falhou' ? (
          <Botao papel="denovo" onClick={() => tentar((n) => n + 1)}>
            Tentar de novo
          </Botao>
        ) : undefined
      }
    >
      {paginas === null ? (
        <EsperaCurta>Abrindo o diário</EsperaCurta>
      ) : paginas === 'falhou' ? (
        <AvisoDeFalha>O diário não veio agora. Suas anotações continuam guardadas.</AvisoDeFalha>
      ) : (
        <Lista>
          {paginas.map(({ jogo, nome, tentativa, linhas }) => (
            <Linha
              key={jogo}
              como={Link}
              prefetch={false}
              href={enderecoDaTentativa(tentativa, origin)}
              icone={NotebookPen}
              cor="roxo"
              nome={`${jogo}. ${nome}`}
              frase={linhas.map((linha) => (
                <span key={linha} className="block">
                  {linha}
                </span>
              ))}
            />
          ))}
        </Lista>
      )}
    </Janela>
  )
}
