'use client'

import type { ActivityCataloguePage } from '@sistemazero/core/activity-attempts'
import {
  guardarEstrelas,
  objetivoMostrado,
  percursoEmUso,
  proximoDoPercurso,
  sairDoPercurso,
} from '@sistemazero/member-shell/components/activity-library/games/construtor-financeira/guardado'
import {
  type FinanceEdition,
  FinanceScreen,
} from '@sistemazero/member-shell/components/activity-library/games/construtor-financeira/screen'
import { EsperaDaFaixa } from '@sistemazero/member-shell/components/estados/estados-da-faixa'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { openGame } from '../construtor/abrir-jogo'
import { chaveDoProjeto, financeEdition, financeNumber } from '../construtor/financeira-progress'
import { enderecoDaAtividade } from '../explorador/volta-ao-mapa'
import { adultoDasFinancas, paraQueServe } from './adulto-das-financas'
import { AdultoDoMapa } from './adulto-do-mapa'
import { artesDaTela } from './artes-da-tela'
import { BibliotecaComMapa, nomeDoMapa } from './biblioteca-com-mapa'
import { CadernoDePalavras, DiarioDeTestes } from './caderno-das-financas'
import { useEstrelas } from './estrelas'
import { ferramentasDoMapa, mesmaMissao, progressoDasEstrelas } from './financas-do-mapa'
import type { DaBiblioteca } from './mapa-das-missoes'

/** Educação financeira do Construtor ao Realizador: o jogo abre direto, sem passar pela ficha. */
export function MapaDasFinancas({
  tier,
  subjectKey,
  items,
  origin,
  jogo = null,
  ...biblioteca
}: DaBiblioteca & {
  tier: FinanceEdition
  subjectKey: string
  items: ActivityCataloguePage['items']
  /** De onde o mapa abriu (`mapa-<trilha>`): cada jogo volta para ele. */
  origin?: string
  /** Abrir direto neste jogo, vindo do "Treinar" do simulado. */
  jogo?: number | null
}) {
  const { libraryId } = biblioteca
  const { faixa, nivel, jogos: textos } = financeEdition(tier)
  const realizador = faixa === 'realizador'
  const projectKey = chaveDoProjeto(subjectKey, libraryId)
  const router = useRouter()
  const missoes = useMemo(
    () => [...items].sort((a, b) => (financeNumber(a.title) ?? 0) - (financeNumber(b.title) ?? 0)),
    [items],
  )
  const estrelas = useEstrelas(libraryId, missoes, mesmaMissao)
  const [aberta, setAberta] = useState<'adulto' | 'caderno' | { acao: string } | null>(null)

  const abrindo = useRef(false)
  const [espera, setEspera] = useState(jogo !== null && !!missoes[jogo - 1])
  const abrir = useCallback(
    async (numero: number, como: 'push' | 'replace' = 'push') => {
      const item = missoes[numero - 1]
      if (!item || abrindo.current) return
      abrindo.current = true
      setEspera(true)
      router[como](
        await openGame(libraryId, item, origin).catch(() =>
          enderecoDaAtividade(libraryId, item, origin),
        ),
      )
    },
    [missoes, libraryId, origin, router],
  )
  // O jogo pedido no endereço troca de lugar com o mapa: o "Voltar ao mapa" dele não o reabre.
  useEffect(() => {
    if (jogo !== null) void abrir(jogo, 'replace')
  }, [jogo, abrir])

  // biome-ignore lint/correctness/useExhaustiveDependencies: fechar uma janela pode mudar o percurso
  const percurso = useMemo(
    () => (estrelas && realizador ? percursoEmUso(tier, projectKey) : null),
    [estrelas, realizador, tier, projectKey, aberta],
  )
  useEffect(() => {
    if (!estrelas || !realizador) return
    // Sem todas as estrelas, o que já estava guardado é mais certo.
    if (estrelas.jogos.every((j) => j.estrelas !== null))
      guardarEstrelas(tier, projectKey, Object.keys(progressoDasEstrelas(estrelas).done))
    const emUso = percursoEmUso(tier, projectKey)
    if (!emUso?.terminou) return
    objetivoMostrado(tier, projectKey)
    setAberta({ acao: `routeR:${emUso.numero}` })
  }, [estrelas, realizador, tier, projectKey])

  if (espera) return <EsperaDaFaixa ferramenta="jogo" />

  const { caderno, registro, extras } = ferramentasDoMapa(tier)
  const janela = (acao: string) => () => setAberta({ acao })
  const fechar = () => setAberta(null)
  const ultimo = estrelas?.ultimo ?? null
  return (
    <>
      <BibliotecaComMapa
        {...biblioteca}
        faixa={faixa}
        materia="financas"
        nivel={nivel}
        jogos={
          estrelas?.jogos.map((parada, i) => {
            const serve = realizador && textos[i]?.skill
            return serve ? { ...parada, serve: paraQueServe(serve) } : parada
          }) ?? null
        }
        ultimo={
          (percurso &&
            proximoDoPercurso(
              percurso.jogos,
              ultimo,
              (n) => (estrelas?.jogos[n - 1]?.estrelas ?? 0) < 3,
            )) ??
          ultimo
        }
        abrir={(numero) => ({
          onClick: () => {
            if (percurso && !percurso.jogos.includes(numero)) sairDoPercurso(tier, projectKey)
            void abrir(numero)
          },
        })}
        adulto={registro ? janela(registro) : () => setAberta('adulto')}
        caderno={
          caderno && {
            nome: caderno.nome,
            abrir: caderno.acao ? janela(caderno.acao) : () => setAberta('caderno'),
          }
        }
        extras={extras.map(({ acao, ...botao }) => ({ ...botao, abrir: janela(acao) }))}
      />
      {aberta === 'adulto' ? (
        <AdultoDoMapa
          biblioteca={nomeDoMapa('financas', faixa, nivel)}
          texto={adultoDasFinancas(faixa, textos)}
          onFechar={fechar}
        />
      ) : null}
      {aberta === 'caderno' && estrelas ? (
        faixa === 'construtor' ? (
          <CadernoDePalavras
            palavras={textos.flatMap(({ words }, i) =>
              estrelas.jogos[i]?.estrelas ? [words] : [],
            )}
            onFechar={fechar}
          />
        ) : (
          <DiarioDeTestes
            tier={tier}
            libraryId={libraryId}
            missoes={missoes}
            origin={origin}
            onFechar={fechar}
          />
        )
      ) : null}
      {aberta && typeof aberta === 'object' && estrelas ? (
        <FinanceScreen
          key={aberta.acao}
          screen="janela"
          acao={aberta.acao}
          artes={artesDaTela(faixa)}
          tier={tier}
          projectKey={projectKey}
          progress={progressoDasEstrelas(estrelas)}
          open={(numero) => abrir(numero)}
          onFechar={fechar}
        />
      ) : null}
    </>
  )
}
