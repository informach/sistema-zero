'use client'

import type { PedidoMural } from '@sistemazero/core/mural/pedidos'
import { EsqueletoDeCriacoes } from '@sistemazero/member-shell/components/estados/esqueletos-de-lista'
import {
  Abas,
  Balao,
  Botao,
  Cartao,
  Figura,
  Grade,
  Recado,
  TituloDaParte,
  Zappy,
} from '@sistemazero/member-shell/components/kids'
import { ChevronDown, Image, MessagesSquare } from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, useEffect, useState } from 'react'
import type { HubThreadView } from '@/lib/types'
import { useEnvioDireto } from '@/lib/use-envio-direto'
import { JanelaIncomodou } from '../convivio/incomodou'
import type { ConvivioDoMural } from '../convivio/tipos'
import type { KidsSpaceContentProps } from '../kids-space-content'
import { AltoDaPagina } from '../moldura/alto-da-pagina'
import { useFaixa } from '../moldura/faixa'
import { Familia } from '../moldura/familia'
import { NaoAbriu } from '../moldura/nao-abriu'
import { AvisosDaEquipe } from './avisos'
import { CartaoDoMural } from './cartao'
import { conviteDeMostrar } from './enderecos'
import { JanelaJaLiberado, JanelaNoAr } from './janelas'
import { JogoDoMural } from './jogo'
import { MostrarNoMural } from './mostrar'
import { MeusPedidos, pedidoPublicado, usePorNoMural } from './pedidos'

/**
 * O Mural da Faísca e do Explorador: jogar o que outras crianças fizeram, dizer o que achou com uma
 * frase pronta e mostrar um jogo com o sim de um adulto. A Faísca vê só os jogos; no Explorador
 * entram a ordem, o tema do mês, o Clube e o número de "Gostei".
 */
export function Mural({
  conteudo,
  convivio,
  onRecarregar,
  onAbrirJogo,
}: {
  conteudo: KidsSpaceContentProps
  convivio: ConvivioDoMural
  /** Busca a lista de novo, depois de um jogo entrar no Mural. */
  onRecarregar: () => void
  onAbrirJogo: (playId: string) => void
}) {
  const { context, discussion, feed, report } = conteudo
  const { viewerId } = context
  const podeMostrar = context.space.canInteract && discussion.onRemix !== null
  const direto = useEnvioDireto()
  const [mostrando, setMostrando] = useState(false)
  const [liberado, setLiberado] = useState(false)
  const [pedidos, setPedidos] = useState(convivio.pedidos)
  useEffect(() => setPedidos(convivio.pedidos), [convivio.pedidos])
  const mural = usePorNoMural({
    viewerId,
    fonte: convivio.fonte,
    comAEquipe: convivio.comAEquipe,
    onPublicado: (pedido, jogo) => {
      setPedidos(
        (atual) =>
          atual?.map((item) => (item.id === pedido.id ? pedidoPublicado(item, jogo) : item)) ??
          atual,
      )
      onRecarregar()
    },
  })

  if (mostrando)
    return (
      <MostrarNoMural
        viewerId={viewerId}
        fonte={convivio.fonte}
        criacoes={convivio.criacoes}
        onVoltar={() => setMostrando(false)}
        onPedido={(pedido: PedidoMural) => {
          setPedidos((atual) => [pedido, ...(atual ?? []).filter((item) => item.id !== pedido.id)])
          if (pedido.estado !== 'aprovado') return
          setMostrando(false)
          setLiberado(true)
        }}
      />
    )

  return (
    <>
      {discussion.thread ? (
        <JogoDoMural
          key={discussion.thread.id}
          conteudo={conteudo}
          thread={discussion.thread}
          autor={convivio.autor}
        />
      ) : (
        <TodosOsJogos
          conteudo={conteudo}
          clube={convivio.clube}
          onMostrar={podeMostrar ? () => setMostrando(true) : null}
        >
          {podeMostrar && !direto ? (
            <MeusPedidos
              pedidos={pedidos}
              comAEquipe={mural.comAEquipe}
              pondo={mural.pondo}
              erro={mural.erro}
              onPor={(pedido) => void mural.por(pedido)}
            />
          ) : null}
        </TodosOsJogos>
      )}
      {liberado ? <JanelaJaLiberado onFechar={() => setLiberado(false)} /> : null}
      {mural.noAr ? (
        <JanelaNoAr
          jogo={mural.noAr}
          autor={convivio.autor}
          onFechar={mural.fecharNoAr}
          onVer={() => {
            const playId = mural.noAr?.playId
            mural.fecharNoAr()
            if (playId) onAbrirJogo(playId)
          }}
        />
      ) : null}
      {report.reportOpen ? (
        <JanelaIncomodou
          lugar="jogo"
          foi={report.reportFoi === true}
          ocupado={report.reportBusy}
          travado={report.reportReasonLocked === true}
          falhou={report.reportFalhou === true}
          viewerId={viewerId}
          voz={convivio.voz}
          onEnviar={(motivo) => report.onSubmitReason?.(motivo)}
          onFechar={report.onCloseReport}
        />
      ) : null}
    </>
  )
}

function TodosOsJogos({
  conteudo,
  clube,
  onMostrar,
  children,
}: {
  conteudo: KidsSpaceContentProps
  clube: boolean
  /** `null` = a criança ainda não pode pôr jogo no Mural. */
  onMostrar: (() => void) | null
  /** Os pedidos dela, entre o convite e os jogos. */
  children: ReactNode
}) {
  const { feed } = conteudo
  const explorador = useFaixa() !== 'faisca'
  const vazio = (feed.state === undefined || feed.state === 'ready') && feed.threads.length === 0
  const falhou = feed.state === 'unavailable'
  return (
    <>
      <AltoDaPagina
        titulo="Mural"
        fala={[
          'Mural.',
          'Aqui você joga os jogos de outras crianças.',
          ...(onMostrar ? ['Você também pode mostrar um jogo seu.'] : []),
        ]}
      >
        {explorador && clube ? (
          <Botao
            como={Link}
            papel="outro"
            icone={MessagesSquare}
            href="/clube-dos-criadores"
            prefetch={false}
          >
            Clube
          </Botao>
        ) : null}
        <AvisosDaEquipe />
      </AltoDaPagina>
      {vazio ? null : explorador ? (
        onMostrar && <ConviteDoExplorador onMostrar={onMostrar} />
      ) : falhou ? null : (
        <ConviteDaFaisca onMostrar={onMostrar} />
      )}
      {children}
      {vazio ? (
        <SemJogos explorador={explorador} onMostrar={onMostrar} />
      ) : (
        <JogosParaJogar conteudo={conteudo} explorador={explorador} />
      )}
    </>
  )
}

const TOQUE = 'Toque num jogo para brincar!'

function ConviteDaFaisca({ onMostrar }: { onMostrar: (() => void) | null }) {
  return (
    <div className="flex flex-wrap items-center gap-(--fx-vao)">
      <Balao pose="happy" ouvir={[TOQUE]} largo className="min-w-0 flex-[1_1_24rem]">
        {TOQUE}
      </Balao>
      {onMostrar ? (
        <Botao papel="outro" icone={Image} grande onClick={onMostrar}>
          {conviteDeMostrar('faisca')}
        </Botao>
      ) : null}
    </div>
  )
}

const MOSTRE = 'Mostre um jogo seu!'

function ConviteDoExplorador({ onMostrar }: { onMostrar: () => void }) {
  const convite = conviteDeMostrar(useFaixa())
  const frase = useEnvioDireto()
    ? 'Com a permissão da família, seu jogo aparece depois da checagem.'
    : 'Um adulto da sua família olha antes de aparecer aqui.'
  return (
    <Cartao
      como="section"
      aria-labelledby="mural-mostrar"
      className="flex flex-wrap items-center gap-(--fx-vao)"
    >
      <Figura>
        <Zappy pose="happy" />
      </Figura>
      <div className="flex min-w-0 flex-[1_1_16rem] flex-col gap-1">
        <TituloDaParte id="mural-mostrar" ouvir={[MOSTRE, frase]}>
          {MOSTRE}
        </TituloDaParte>
        <p className="kz-apoio m-0">{frase}</p>
      </div>
      <Botao papel="seguir" icone={Image} grande onClick={onMostrar}>
        {convite}
      </Botao>
    </Cartao>
  )
}

/** Ninguém mostrou um jogo ainda. Quem pode mostrar é convidado a ser a primeira pessoa. */
function SemJogos({
  explorador,
  onMostrar,
}: {
  explorador: boolean
  onMostrar: (() => void) | null
}) {
  const faixa = useFaixa()
  const direto = useEnvioDireto()
  const titulo = explorador
    ? 'O Mural está esperando o primeiro jogo'
    : 'Os jogos vão aparecer aqui'
  const frase = !onMostrar
    ? 'Quando alguém mostrar um jogo, ele aparece aqui.'
    : !explorador
      ? null
      : direto
        ? 'Pode ser o seu! Escolha um jogo para a gente conferir.'
        : 'Pode ser o seu! Um adulto da sua família olha antes.'
  return (
    <Recado
      daPagina
      titulo={titulo}
      figura={<Familia arte="brincar" faixa={faixa} />}
      ouvir={[`${titulo}.`, ...(frase ? [frase] : [])]}
      acoes={
        !explorador ? (
          <Botao como={Link} papel="seguir" grande href="/estudio" prefetch={false}>
            Fazer um jogo
          </Botao>
        ) : onMostrar ? (
          <Botao papel="seguir" icone={Image} grande onClick={onMostrar}>
            {conviteDeMostrar(faixa)}
          </Botao>
        ) : null
      }
    >
      {frase}
    </Recado>
  )
}

const ORDENS = [
  { id: 'recent', nome: 'Novos' },
  { id: 'plays', nome: 'Mais jogados' },
] as const

const PARA_JOGAR = 'Jogos para jogar'

function JogosParaJogar({
  conteudo,
  explorador,
}: {
  conteudo: KidsSpaceContentProps
  explorador: boolean
}) {
  const { context, discussion, feed } = conteudo
  // O tema do mês é do Explorador: na Faísca os jogos ficam numa fila só.
  const tema = explorador ? feed.challenge : null
  const doTema = tema
    ? feed.challengeThreads.length > 0
      ? feed.challengeThreads
      : feed.threads.filter((item) => item.challengeKey === tema.key)
    : []
  const outros = tema ? feed.threads.filter((item) => item.challengeKey !== tema.key) : feed.threads
  const cartoes = (jogos: readonly HubThreadView[]) => (
    <Grade>
      {jogos.map((thread) => (
        <li key={thread.id}>
          <CartaoDoMural
            thread={thread}
            viewerId={context.viewerId}
            completo={explorador}
            onAbrir={() => feed.onOpenThread(thread)}
            onReagir={discussion.onReact}
          />
        </li>
      ))}
    </Grade>
  )

  if (feed.state === 'unavailable')
    return (
      <NaoAbriu
        daPagina={!explorador}
        titulo={explorador ? 'Os jogos não vieram agora' : 'O Mural não veio agora'}
        frase="Seus jogos continuam guardados."
        saida="jogos"
        tentarDeNovo={feed.onRetry}
      />
    )

  const lista =
    feed.state === 'loading' ? (
      <EsqueletoDeCriacoes frase="Buscando os jogos" />
    ) : (
      <>
        {cartoes(outros)}
        {feed.threadsHasMore ? (
          <Botao
            papel="outro"
            icone={ChevronDown}
            ocupado={feed.loadingMoreThreads && 'Buscando'}
            onClick={feed.onLoadMoreThreads}
            className="self-center"
          >
            Ver mais
          </Botao>
        ) : null}
      </>
    )
  if (!explorador)
    return (
      <section aria-label={PARA_JOGAR} className="flex flex-col gap-(--fx-vao)">
        {lista}
      </section>
    )
  return (
    <>
      {tema && doTema.length > 0 && feed.state !== 'loading' ? (
        <section
          aria-labelledby="mural-tema"
          className="flex flex-col gap-[calc(var(--fx-vao)*.6)]"
        >
          <TituloDaParte id="mural-tema" ouvir={[`Tema do mês: ${tema.title}.`]}>
            Tema do mês: {tema.title}
          </TituloDaParte>
          {cartoes(doTema)}
        </section>
      ) : null}
      <section aria-labelledby="mural-jogos" className="flex flex-col gap-[calc(var(--fx-vao)*.6)]">
        <TituloDaParte id="mural-jogos" ouvir={[`${PARA_JOGAR}.`, 'Toque num jogo para abrir.']}>
          {PARA_JOGAR}
        </TituloDaParte>
        <Abas
          rotulo="Ordem dos jogos"
          abas={ORDENS}
          aberta={feed.sort === 'plays' ? 'plays' : 'recent'}
          onAbrir={feed.onSortChange}
          className="self-start"
        />
        {lista}
      </section>
    </>
  )
}
