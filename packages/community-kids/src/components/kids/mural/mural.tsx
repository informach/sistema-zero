'use client'

import type { PedidoMural } from '@sistemazero/core/mural/pedidos'
import { Botao } from '@sistemazero/member-shell/components/kids'
import { MessagesSquare, Plus } from 'lucide-react'
import Link from 'next/link'
import { type ReactNode, useEffect, useState } from 'react'
import { useEnvioDireto } from '@/lib/use-envio-direto'
import { JanelaDaConversaNova } from '../convivio/conversa-nova'
import { JanelaIncomodou } from '../convivio/incomodou'
import type {
  ConversaNova,
  ConvivioDoMural,
  Enviado,
  EstadoDoEspaco,
  MensagemNova,
} from '../convivio/tipos'
import { AltoDaPagina } from '../moldura/alto-da-pagina'
import { useCrianca, useFaixa } from '../moldura/faixa'
import { FRASE_DO_MURAL } from '../nav'
import { AvisosDaEquipe } from './avisos'
import { Convite, type Mostrar, SemJogos } from './convite'
import { JanelaJaLiberado, JanelaNoAr } from './janelas'
import { JogoDoMural } from './jogo'
import { JogosParaJogar } from './lista'
import { MostrarNoMural } from './mostrar'
import { MeusPedidos, pedidoPublicado, usePorNoMural } from './pedidos'

/**
 * O Mural, nas sete faixas: jogar o que outras pessoas fizeram, dizer o que achou e mostrar um jogo.
 * Quem precisa do sim de um adulto escolhe a criação aqui e acompanha os pedidos; quem põe direto
 * vai pelo Estúdio.
 */
export function Mural({
  estado,
  convivio,
  onAbrirJogo,
  onResponder,
  onComecar,
}: {
  estado: EstadoDoEspaco
  convivio: ConvivioDoMural
  onAbrirJogo: (playId: string) => void
  onResponder: (mensagem: MensagemNova) => Promise<Enviado>
  onComecar: (conversa: ConversaNova) => Promise<Enviado>
}) {
  const { context, discussion, feed, report } = estado
  const { viewerId } = context
  const { criacoes } = convivio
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
      // O jogo novo entra na lista.
      feed.onRetry()
    },
  })

  if (mostrando && criacoes)
    return (
      <MostrarNoMural
        viewerId={viewerId}
        fonte={convivio.fonte}
        criacoes={criacoes}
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
          estado={estado}
          thread={discussion.thread}
          autor={convivio.autor}
          onResponder={onResponder}
        />
      ) : (
        <TodosOsJogos
          estado={estado}
          clube={convivio.clube}
          mostrar={!podeMostrar ? null : criacoes ? () => setMostrando(true) : 'estudio'}
          onComecar={onComecar}
        >
          {podeMostrar && criacoes && !direto ? (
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
      <JanelaIncomodou lugar="jogo" report={report} viewerId={viewerId} voz={convivio.voz} />
    </>
  )
}

function TodosOsJogos({
  estado,
  clube,
  mostrar,
  onComecar,
  children,
}: {
  estado: EstadoDoEspaco
  clube: boolean
  mostrar: Mostrar
  onComecar: (conversa: ConversaNova) => Promise<Enviado>
  /** Os pedidos dela, entre o convite e os jogos. */
  children: ReactNode
}) {
  const { context, feed } = estado
  const faixa = useFaixa()
  const crianca = useCrianca()
  const titulo = crianca ? 'Mural' : 'Mural dos Criadores'
  // Uma lista filtrada sem jogos não é um Mural vazio: a ordem e "Quem criou" continuam na tela.
  const vazio =
    feed.state === 'ready' &&
    feed.threads.length === 0 &&
    !feed.threadsHasMore &&
    feed.origin === 'all' &&
    feed.sort !== 'turma'
  // Na Faísca a falha ocupa a página: o convite sairia de cima dela.
  const semConvite = vazio || (faixa === 'faisca' && feed.state === 'unavailable')
  return (
    <>
      <AltoDaPagina
        titulo={titulo}
        frase={context.space.description || FRASE_DO_MURAL}
        fala={[
          `${titulo}.`,
          'Aqui você joga os jogos de outras crianças.',
          ...(mostrar ? ['Você também pode mostrar um jogo seu.'] : []),
        ]}
        ladoDesce
      >
        {faixa === 'explorador' && clube ? (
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
        {context.isStaff ? <PublicarDaEquipe estado={estado} onComecar={onComecar} /> : null}
      </AltoDaPagina>
      {semConvite ? null : <Convite mostrar={mostrar} />}
      {children}
      {vazio ? <SemJogos mostrar={mostrar} /> : <JogosParaJogar estado={estado} />}
    </>
  )
}

/** A equipe publica uma seleção no Mural e escolhe para qual faixa ela vai. */
function PublicarDaEquipe({
  estado,
  onComecar,
}: {
  estado: EstadoDoEspaco
  onComecar: (conversa: ConversaNova) => Promise<Enviado>
}) {
  const [aberta, setAberta] = useState(false)
  const { channel } = estado.navigation
  if (!channel || !estado.composer.canComposeInChannel) return null
  return (
    <>
      <Botao papel="outro" icone={Plus} onClick={() => setAberta(true)}>
        Publicar seleção da equipe
      </Botao>
      {aberta ? (
        <JanelaDaConversaNova
          estado={estado}
          canais={[channel]}
          voz={false}
          onFechar={() => setAberta(false)}
          onComecar={async (conversa) => {
            const fim = await onComecar(conversa)
            if (fim.erro === null) setAberta(false)
            return fim
          }}
        />
      ) : null}
    </>
  )
}
