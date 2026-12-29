'use client'

import type { ActivityCataloguePage } from '@sistemazero/core/activity-attempts'
import { carregarEdicao } from '@sistemazero/core/activity-games/edicoes-financas'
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
import { Placa, Voltar } from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { BarraDoJogo, LugarDoJogo, ParaOAdulto, TelaDoJogo } from '@sistemazero/ui/kids/jogo'
import { useRouter } from 'next/navigation'
import { use, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { openGame } from '../construtor/abrir-jogo'
import { chaveDoProjeto, financeEdition, financeNumber } from '../construtor/financeira-progress'
import { enderecoDaAtividade } from '../explorador/volta-ao-mapa'
import { EsperaKids } from '../moldura/esperas'
import { adultoDasFinancas, paraQueServe } from './adulto-das-financas'
import { AdultoDoMapa } from './adulto-do-mapa'
import { artesDaTela } from './artes-da-tela'
import { BibliotecaComMapa, nomeDoMapa } from './biblioteca-com-mapa'
import { CadernoDePalavras, DiarioDeTestes } from './caderno-das-financas'
import { MATERIAS } from './dados'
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
  const { faixa, nivel } = financeEdition(tier)
  const textos = use(carregarEdicao(tier))
  const realizador = faixa === 'realizador'
  const projectKey = chaveDoProjeto(subjectKey, libraryId)
  const router = useRouter()
  const missoes = useMemo(
    () => [...items].sort((a, b) => (financeNumber(a.title) ?? 0) - (financeNumber(b.title) ?? 0)),
    [items],
  )
  const estrelas = useEstrelas(libraryId, missoes, mesmaMissao)
  const [aberta, setAberta] = useState<'adulto' | 'caderno' | { acao: string } | null>(null)

  const [espera, setEspera] = useState(jogo !== null && missoes[jogo - 1] ? jogo : null)
  const pedido = useRef<{
    controle: AbortController
    operationId: string
    como: 'push' | 'replace'
  } | null>(null)
  const [tentativa, setTentativa] = useState(0)
  const cancelado = useRef<number | null>(null)
  const voltarAoMapa = () => {
    cancelado.current = jogo
    setTentativa(0)
    pedido.current?.controle.abort()
    pedido.current = null
    setEspera(null)
    setAberta(null)
  }
  useEffect(
    () => () => {
      pedido.current?.controle.abort()
      pedido.current = null
    },
    [],
  )
  const abrir = useCallback(
    async (
      numero: number,
      como: 'push' | 'replace' = 'push',
      operationId: string = crypto.randomUUID(),
    ) => {
      const item = missoes[numero - 1]
      if (!item || pedido.current) return
      const controle = new AbortController()
      pedido.current = { controle, operationId, como }
      setEspera(numero)
      const destino = await openGame(libraryId, item, origin, {
        signal: controle.signal,
        operationId,
      }).catch(() => enderecoDaAtividade(libraryId, item, origin))
      if (!controle.signal.aborted) router[como](destino)
    },
    [missoes, libraryId, origin, router],
  )
  // O jogo pedido no endereço troca de lugar com o mapa: o "Voltar ao mapa" dele não o reabre.
  useEffect(() => {
    if (jogo !== null && jogo !== cancelado.current) void abrir(jogo, 'replace')
    if (jogo !== cancelado.current) cancelado.current = null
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

  const tentarDeNovo = () => {
    const atual = pedido.current
    if (!atual || !espera) return
    // A resposta pode ter se perdido depois que o servidor já criou a tentativa.
    atual.controle.abort()
    pedido.current = null
    setTentativa((n) => n + 1)
    void abrir(espera, atual.como, atual.operationId)
  }

  const { caderno, registro, extras } = ferramentasDoMapa(tier)
  const janela = (acao: string) => () => setAberta({ acao })
  const fechar = () => setAberta(null)
  const ultimo = estrelas?.ultimo ?? null
  const adulto = registro ? janela(registro) : () => setAberta('adulto')
  const numeroDoNivel = { basico: 1, intermediario: 2, avancado: 3 }[nivel]
  const materia = MATERIAS.financas
  return (
    <>
      {espera ? (
        <TelaDoJogo
          className="kz-jogo-pendente kz-abrindo-financas"
          barra={
            <BarraDoJogo
              voltar={
                <Voltar
                  como="button"
                  type="button"
                  rotulo="Voltar ao mapa"
                  onClick={voltarAoMapa}
                />
              }
              placa={
                <Placa
                  cor={materia.cor}
                  nome={textos[espera - 1]?.title ?? missoes[espera - 1]?.title ?? materia.nome}
                  lugar={<LugarDoJogo materia={materia.nome} nivel={`nível ${numeroDoNivel}`} />}
                />
              }
            >
              {!registro || estrelas ? (
                <ParaOAdulto registro={realizador} onClick={adulto} />
              ) : null}
              {faixa === 'inventor' || faixa === 'construtor' ? (
                <ZappyOuvirButton textos={['Abrindo o jogo.']} compacto />
              ) : null}
            </BarraDoJogo>
          }
        >
          <EsperaKids
            novaTentativa={tentativa > 0}
            key={tentativa}
            ferramenta="jogo"
            cor={materia.cor}
            capa="/ilustra/fin-feira.webp"
            tentarDeNovo={tentarDeNovo}
            aoVoltar={voltarAoMapa}
          />
        </TelaDoJogo>
      ) : (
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
          adulto={adulto}
          caderno={
            caderno && {
              nome: caderno.nome,
              abrir: caderno.acao ? janela(caderno.acao) : () => setAberta('caderno'),
            }
          }
          extras={extras.map(({ acao, ...botao }) => ({ ...botao, abrir: janela(acao) }))}
        />
      )}
      {aberta === 'adulto' ? (
        <AdultoDoMapa
          materia="financas"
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
