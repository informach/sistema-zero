'use client'
import {
  Abas,
  Balao,
  Botao,
  BotaoDeAbertura,
  Cartao,
  Recado,
} from '@sistemazero/member-shell/components/kids'
import { readScoreboard } from '@sistemazero/member-shell/lib/scoreboard'
import { ChevronDown, House, Medal, Route } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState, useTransition } from 'react'
import { useRankingDoMes } from '@/components/kids/use-ranking-do-mes'
import { type ApiError, apiGet } from '@/lib/api'
import { SITUACAO, type SituacaoDoPlacar } from '@/lib/situacao-do-placar'
import type { LeagueMeView, RankingEntryView, RankingLeaderboardView } from '@/lib/types'
import { xpSources } from '@/lib/xp-sources'
import { KidsBand } from '../kids-band'
import { AltoDaPagina } from '../moldura/alto-da-pagina'
import { ChamarAdulto } from '../moldura/chamar-adulto'
import { useCrianca, useFaixa } from '../moldura/faixa'
import { NaoAbriu } from '../moldura/nao-abriu'
import { voltarPara } from '../nav'
import { MinhaLiga } from './liga'
import { Lugar, NomeNoPlacar, PersonagemNoPlacar, Pulo } from './lugar'

type Aba = 'liga' | 'mes'
const ABAS = [
  { id: 'liga', nome: 'Minha liga' },
  { id: 'mes', nome: 'Ranking do mês' },
] as const

export interface Placar<T> {
  situacao: SituacaoDoPlacar
  /** `null` com a situação `ok`: não veio agora. */
  dados: T | null
}

/** "Tentar de novo" recarrega a página (o placar vem do servidor), e a aba viaja no endereço. */
function recarregar(aba: Aba) {
  window.history.replaceState(null, '', `#${aba}`)
  window.location.reload()
}

type Mes = Placar<RankingLeaderboardView>
type Liga = Placar<LeagueMeView>

async function lerMes(faixa: LeagueMeView['band'], signal: AbortSignal): Promise<Mes> {
  try {
    const dados = await apiGet<RankingLeaderboardView>(
      '/api/members/gamification/ranking?limit=20',
      undefined,
      { signal },
    )
    return {
      situacao: 'ok',
      dados:
        Array.isArray(dados?.items) && (faixa === undefined || dados.band === faixa) ? dados : null,
    }
  } catch (error) {
    const falha = error as ApiError | null
    const motivo = readScoreboard({ status: falha?.status ?? 0, body: { error: falha } })
    return { situacao: SITUACAO[motivo.state], dados: null }
  }
}

/** O mês só é pedido ao abrir a aba. Ao trocar de perfil ou atualizar a liga,
 * a resposta da tela antiga deixa de valer, mesmo se chegar depois. */
function useMesAoAbrir(
  aba: Aba,
  liga: Liga,
  inicial: Mes | undefined,
  faixa: LeagueMeView['band'],
) {
  const [leitura, guardar] = useState<{ origem: Liga; mes: Mes } | null>(null)
  const mes = inicial ?? (leitura?.origem === liga ? leitura.mes : undefined)
  const fechado = liga.situacao === 'desligado' || liga.situacao === 'fora'
  useEffect(() => {
    if (aba !== 'mes' || mes || fechado) return
    const pedido = new AbortController()
    void lerMes(faixa, pedido.signal).then((resultado) => {
      if (!pedido.signal.aborted) guardar({ origem: liga, mes: resultado })
    })
    return () => pedido.abort()
  }, [aba, liga, mes, faixa, fechado])
  return fechado ? { situacao: liga.situacao, dados: null } : mes
}

// Só a tela do placar pode repetir uma indisponibilidade temporária do servidor.
// A nova leitura passa pelas mesmas verificações. O mês continua acessível.
function useRecuperarLiga(ativa: boolean) {
  const router = useRouter()
  const [tentou, marcar] = useState(false)
  const [pendente, iniciar] = useTransition()
  useEffect(() => {
    if (!ativa || tentou) return
    const timer = setTimeout(
      () => {
        marcar(true)
        if (document.visibilityState !== 'hidden') iniciar(() => router.refresh())
      },
      900 + Math.random() * 1200,
    )
    return () => clearTimeout(timer)
  }, [ativa, tentou, router])
  return ativa && (!tentou || pendente)
}

/**
 * Ranking e liga, nas sete faixas. Abre em "Minha liga", que é o grupo menor e recomeça toda
 * semana; o ranking do mês fica na outra aba.
 */
export function RankingELiga({
  liga,
  mes: inicial,
  tentarLiga = false,
  faixaEsperada,
  podePublicar,
}: {
  liga: Placar<LeagueMeView>
  mes?: Mes
  tentarLiga?: boolean
  faixaEsperada?: LeagueMeView['band']
  /** Pode pôr jogo no Mural: só assim ele é dito como fonte de XP. */
  podePublicar: boolean
}) {
  const [aba, setAba] = useState<Aba>('liga')
  // Lido depois da montagem: no estado inicial divergiria do HTML do servidor.
  useEffect(() => {
    if (window.location.hash === '#mes') setAba('mes')
  }, [])
  const mes = useMesAoAbrir(
    aba,
    liga,
    inicial,
    faixaEsperada === undefined ? liga.dados?.band : faixaEsperada,
  )
  const bloqueio = mes?.situacao === 'desligado' || mes?.situacao === 'fora' ? mes.situacao : null
  const nenhum = !!bloqueio || (liga.situacao !== 'ok' && !!mes && mes.situacao !== 'ok')
  const situacao = bloqueio ?? (aba === 'liga' ? liga.situacao : mes?.situacao)
  const buscandoLiga = useRecuperarLiga(
    tentarLiga && aba === 'liga' && situacao === 'ok' && !liga.dados,
  )
  const naFaisca = useFaixa() === 'faisca'
  const abas = nenhum ? null : (
    <Abas
      rotulo="Qual placar mostrar"
      abas={ABAS}
      aberta={aba}
      onAbrir={(proxima) => {
        if (tentarLiga || window.location.hash === '#mes')
          window.history.replaceState(window.history.state, '', `#${proxima}`)
        setAba(proxima)
      }}
      className="self-start"
    />
  )
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      <AltoDaPagina
        titulo="Ranking e liga"
        frase={nenhum ? undefined : 'Só entram pessoas da sua faixa.'}
        fala={
          nenhum
            ? ['Ranking e liga']
            : ['Ranking e liga', 'Veja quem está na sua liga e no ranking do mês.']
        }
        voltar={voltarPara('/perfil')}
      >
        {naFaisca ? null : abas}
      </AltoDaPagina>
      {/* Com as letras da Faísca, o título e as abas não cabem na mesma linha. */}
      {naFaisca ? abas : null}
      {!situacao ? (
        <p className="kz-apoio" role="status">
          Buscando o ranking do mês…
        </p>
      ) : situacao !== 'ok' ? (
        <SemPlacar situacao={situacao} />
      ) : aba === 'liga' ? (
        buscandoLiga ? (
          <p className="kz-apoio" role="status">
            Sua liga está demorando um pouco. Vou buscar de novo.
          </p>
        ) : !liga.dados ? (
          <NaoVeio aba="liga" />
        ) : liga.dados.entries.length ? (
          <MinhaLiga liga={liga.dados} podePublicar={podePublicar} />
        ) : (
          <SoComecando />
        )
      ) : mes?.dados ? (
        <RankingDoMes ranking={mes.dados} podePublicar={podePublicar} />
      ) : (
        <NaoVeio aba="mes" />
      )}
    </KidsBand>
  )
}

function NaoVeio({ aba, titulo = 'O ranking não veio agora' }: { aba: Aba; titulo?: string }) {
  return (
    <NaoAbriu
      titulo={titulo}
      frase="O seu XP está guardado."
      tentarDeNovo={() => recarregar(aba)}
    />
  )
}

function SoComecando() {
  const titulo = 'O ranking está só começando'
  const frase = 'Termine uma aula para ganhar XP e aparecer aqui.'
  return (
    <Recado
      pose="happy"
      titulo={titulo}
      ouvir={[`${titulo}.`, frase]}
      acoes={
        <Botao como={Link} href="/trilhas" prefetch={false} papel="seguir" icone={Route}>
          Ir para Aprender
        </Botao>
      }
    >
      {frase}
    </Recado>
  )
}

const SEM_PLACAR = {
  desligado: [
    'O ranking está desligado agora',
    'Foi uma escolha da sua família. Seu XP continua contando.',
    'O seu XP continua contando em cada aula e atividade.',
  ],
  fora: [
    'O ranking não faz parte deste espaço',
    'Seu XP continua contando em cada aula e atividade.',
    'Seu XP continua contando em cada aula e atividade.',
  ],
  conferir: [
    'O seu ranking precisa de uma conferência',
    'Peça para um adulto da sua família falar com a equipe. Seu XP continua contando.',
    'Avise a equipe do Sistema Zero. O seu XP continua contando.',
  ],
} as const

function SemPlacar({ situacao }: { situacao: keyof typeof SEM_PLACAR }) {
  const faixa = useFaixa()
  const [titulo, paraACrianca, paraOAdulto] = SEM_PLACAR[situacao]
  // Na Faísca o ranking nasce desligado: o recado não fala em perder nada.
  if (faixa === 'faisca' && situacao !== 'conferir')
    return (
      <Recado
        daPagina
        pose="happy"
        className="kz-ranking-desligado"
        titulo="Aqui você brinca no seu ritmo"
        ouvir={['Aqui você brinca no seu ritmo.', 'O ranking está desligado.']}
        acoes={
          <Botao como={Link} href="/" prefetch={false} papel="seguir" icone={House}>
            Ir para o Início
          </Botao>
        }
      >
        O ranking está desligado.
      </Recado>
    )
  const frase = faixa === 'realizador' ? paraOAdulto : paraACrianca
  return (
    <Recado
      pose="happy"
      titulo={titulo}
      ouvir={[`${titulo}.`, frase]}
      acoes={
        faixa === 'faisca' ? (
          <ChamarAdulto />
        ) : (
          <Botao
            como={Link}
            href="/perfil/conquistas"
            prefetch={false}
            papel="seguir"
            icone={Medal}
          >
            Ver minhas conquistas
          </Botao>
        )
      }
    >
      {frase}
    </Recado>
  )
}

/** Quantas pessoas depois do pódio aparecem antes de "Ver mais". */
const DEPOIS_DO_PODIO = 3
const RECOMECA = 'O ranking começa de novo todo mês. Todo mundo sai do zero!'

function RankingDoMes({
  ranking,
  podePublicar,
}: {
  ranking: RankingLeaderboardView
  podePublicar: boolean
}) {
  const crianca = useCrianca()
  const { items, total, hasMore, loadingMore, restarting, loadMore } = useRankingDoMes(
    ranking,
    () => recarregar('mes'),
  )
  const [aberto, setAberto] = useState(false)
  if (restarting) return <NaoVeio aba="mes" titulo="O ranking mudou agora" />
  if (!items.length) return <SoComecando />
  const depois = items.slice(3, aberto ? undefined : 3 + DEPOIS_DO_PODIO)
  const visiveis = 3 + depois.length
  const eu = ranking.me
  const euNaTela = items.slice(0, visiveis).some(({ isMe }) => isMe)
  const temMais = items.length > visiveis || hasMore
  return (
    <>
      <Podio primeiros={items.slice(0, 3)} />
      {depois.length || (eu && !euNaTela) || temMais ? (
        <Cartao como="section" aria-label="Os outros lugares" className="kz-placar">
          <ol>
            {depois.map((pessoa, i) => (
              // A lista só cresce no fim e não tem id público.
              // biome-ignore lint/suspicious/noArrayIndexKey: ver acima
              <Lugar key={i} pessoa={pessoa} xp={pessoa.xp} liga={pessoa.division} />
            ))}
            {eu && !euNaTela ? (
              <>
                {eu.position > visiveis + 1 ? <Pulo /> : null}
                <Lugar pessoa={eu} xp={eu.xp} liga={eu.division} />
              </>
            ) : null}
          </ol>
          {temMais ? (
            <div className="kz-acoes">
              <Botao
                papel="outro"
                icone={ChevronDown}
                ocupado={loadingMore ? 'Buscando' : false}
                como={BotaoDeAbertura}
                onAbrir={() => (aberto ? void loadMore() : setAberto(true))}
              >
                Ver mais
              </Botao>
            </div>
          ) : (
            <p className="kz-apoio text-center">
              Fim do ranking: {total === 1 ? '1 pessoa' : `${total} pessoas`} com XP.
            </p>
          )}
        </Cartao>
      ) : null}
      {eu ? null : (
        <Cartao como="p" solto>
          Ganhe o seu primeiro XP do mês para entrar no ranking.
        </Cartao>
      )}
      {crianca ? (
        <Balao pose="happy" ouvir={[RECOMECA]}>
          {RECOMECA}
        </Balao>
      ) : (
        <OQueDaXp podePublicar={podePublicar} />
      )}
    </>
  )
}

/** A altura e a cor do degrau saem do LUGAR, e não da ordem: dois primeiros levam o mesmo degrau. */
function Podio({ primeiros }: { primeiros: readonly RankingEntryView[] }) {
  return (
    <Cartao como="section" aria-label="Os três primeiros" className="kz-podio">
      <ol>
        {primeiros.map((pessoa, i) => (
          // Só os três primeiros, na ordem do servidor.
          // biome-ignore lint/suspicious/noArrayIndexKey: ver acima
          <li key={i} data-lugar={pessoa.position}>
            <PersonagemNoPlacar pessoa={pessoa} liga={pessoa.division} grande />
            <b className="kz-nome">
              <NomeNoPlacar pessoa={pessoa} />
            </b>
            <span className="kz-apoio">{pessoa.xp.toLocaleString('pt-BR')} XP</span>
            <span className="kz-podio__degrau">{pessoa.position}º</span>
          </li>
        ))}
      </ol>
    </Cartao>
  )
}

/** Quanto vale cada coisa, do Construtor em diante. Os números são os do servidor. */
function OQueDaXp({ podePublicar }: { podePublicar: boolean }) {
  return (
    <section aria-labelledby="o-que-da-xp" className="kz-fontes">
      <h2 id="o-que-da-xp" className="kz-secao">
        XP é o que move o placar
      </h2>
      <ul>
        {xpSources({ canPublish: podePublicar }).map(({ id, value, label }) => (
          <Cartao key={id} como="li">
            <b className="kz-secao">{value}</b>
            <span>{label}</span>
          </Cartao>
        ))}
      </ul>
      <p className="kz-apoio">Moedas não contam aqui: gastar moedas nunca tira você do lugar.</p>
    </section>
  )
}
