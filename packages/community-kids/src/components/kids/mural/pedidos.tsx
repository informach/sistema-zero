'use client'

import {
  type PedidoMural,
  type PedidoMuralEstado,
  RECADO_PADRAO_DA_RECUSA,
} from '@sistemazero/core/mural/pedidos'
import {
  AvisoDeFalha,
  Botao,
  Cartao,
  Foto,
  Lista,
  Recado,
  Selo,
} from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import type { CreationSource } from '@sistemazero/member-shell/lib/canonical-creations-cloud'
import {
  Check,
  Clock,
  Gamepad2,
  Image,
  type LucideIcon,
  MessageCircle,
  Pencil,
  Send,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { type JogoNoAr, publicarPedido } from '@/lib/publicar-pedido'
import { SeloDaEquipe } from '../convivio/mensagem'
import { OuvirTexto } from '../convivio/quem-fez'
import { AltoDaPagina } from '../moldura/alto-da-pagina'
import { useCrianca, useFaixa } from '../moldura/faixa'
import { Familia } from '../moldura/familia'
import { NaoAbriu } from '../moldura/nao-abriu'
import { Parte } from '../moldura/parte'
import { voltarPara } from '../nav'
import {
  conviteDeMostrar,
  estudioDoProjeto,
  jogoNoMural,
  lugarDaAtividade,
  MURAL,
} from './enderecos'
import { JanelaNoAr } from './janelas'
import { LinhaDoJogo } from './linha'

/**
 * Os pedidos que a criança fez a um adulto. Faísca e Explorador veem no Mural os dois que mais
 * importam e têm a página "Meus pedidos"; do Construtor em diante todos ficam no próprio Mural.
 */

const ESTADO: Readonly<
  Record<
    PedidoMuralEstado,
    { texto: string; icone: LucideIcon; tipo: 'feito' | 'lembrete' | 'neutro' }
  >
> = {
  pendente: { texto: 'Esperando um adulto', icone: Clock, tipo: 'lembrete' },
  aprovado: { texto: 'Um adulto liberou!', icone: Check, tipo: 'feito' },
  publicado: { texto: 'Está no Mural', icone: Image, tipo: 'feito' },
  recusado: { texto: 'Não foi desta vez', icone: MessageCircle, tipo: 'neutro' },
}

/** Do Construtor em diante a frase já diz o que falta fazer. */
const ESTADO_POR_EXTENSO: Partial<Record<PedidoMuralEstado, string>> = {
  aprovado: 'Aprovado! Falta pôr no Mural',
  publicado: 'Aprovado pela família e enviado ao Mural',
}

/** O jogo foi enviado e a equipe ainda confere: ele não aparece no Mural. */
const comAEquipeAgora = (pedido: PedidoMural, comAEquipe: readonly string[]) =>
  pedido.estado === 'publicado' && comAEquipe.includes(pedido.id)

function SeloDoPedido({
  pedido,
  comAEquipe,
  curto = false,
}: {
  pedido: PedidoMural
  comAEquipe: readonly string[]
  curto?: boolean
}) {
  const crianca = useCrianca()
  if (comAEquipeAgora(pedido, comAEquipe)) return <SeloDaEquipe />
  const { texto, icone, tipo } = ESTADO[pedido.estado]
  return (
    <Selo tipo={tipo} icone={icone}>
      {!crianca
        ? (ESTADO_POR_EXTENSO[pedido.estado] ?? texto)
        : curto && pedido.estado === 'aprovado'
          ? 'Liberado!'
          : texto}
    </Selo>
  )
}

/** O "Pôr no Mural": um pedido por vez, com a mesma chave em cada nova tentativa. */
export function usePorNoMural({
  viewerId,
  fonte,
  comAEquipe,
  onPublicado,
}: {
  viewerId: string
  fonte: CreationSource
  comAEquipe: readonly string[]
  onPublicado: (pedido: PedidoMural, jogo: JogoNoAr) => void
}) {
  const [pondo, setPondo] = useState<string | null>(null)
  const [erro, setErro] = useState<{ pedidoId: string; texto: string } | null>(null)
  const [noAr, setNoAr] = useState<JogoNoAr | null>(null)
  const [enviados, setEnviados] = useState<readonly string[]>([])
  const chaves = useRef(new Map<string, string>())
  const ocupado = useRef(false)

  async function por(pedido: PedidoMural) {
    if (ocupado.current) return
    ocupado.current = true
    setPondo(pedido.id)
    setErro(null)
    const chave = chaves.current.get(pedido.id) ?? crypto.randomUUID()
    chaves.current.set(pedido.id, chave)
    try {
      const jogo = await publicarPedido({ pedido, viewerId, fonte, chave })
      setNoAr(jogo)
      if (!jogo.playUrl) setEnviados((atual) => [...atual, pedido.id])
      onPublicado(pedido, jogo)
    } catch (causa) {
      setErro({ pedidoId: pedido.id, texto: (causa as Error).message })
    } finally {
      ocupado.current = false
      setPondo(null)
    }
  }
  return {
    por,
    pondo,
    erro,
    noAr,
    fecharNoAr: () => setNoAr(null),
    /** Os pedidos que a equipe confere, com os que acabaram de sair daqui. */
    comAEquipe: [...comAEquipe, ...enviados],
  }
}

/** O pedido depois de o jogo entrar no Mural. */
export const pedidoPublicado = (pedido: PedidoMural, jogo: JogoNoAr): PedidoMural => ({
  ...pedido,
  estado: 'publicado',
  playId: jogo.playId,
})

interface DosPedidos {
  comAEquipe: readonly string[]
  /** O pedido que está entrando no Mural agora. */
  pondo: string | null
  erro: { pedidoId: string; texto: string } | null
  onPor: (pedido: PedidoMural) => void
}

/** Liberado: pôr no Mural. O projeto de uma aula ou oficina sai de dentro dela, pelo Compartilhar. */
function PorNoMural({
  pedido,
  pondo,
  onPor,
  papel,
}: Pick<DosPedidos, 'pondo' | 'onPor'> & { pedido: PedidoMural; papel: 'seguir' | 'outro' }) {
  const atividade = lugarDaAtividade(pedido.projetoId)
  if (atividade)
    return (
      <p className="m-0 min-w-0 flex-[1_1_12rem] font-extrabold">
        Volte para a {atividade} e toque em Compartilhar.
      </p>
    )
  return (
    <Botao
      papel={papel}
      icone={Send}
      disabled={pondo !== null}
      ocupado={pondo === pedido.id && 'Pondo no Mural'}
      aria-label={`Pôr no Mural: ${pedido.titulo}`}
      onClick={() => onPor(pedido)}
    >
      Pôr no Mural
    </Botao>
  )
}

/** O que um adulto escreveu sobre o pedido; a recusa sem recado leva o da plataforma. */
const recadoDoPedido = ({ recado, estado }: PedidoMural) =>
  recado ?? (estado === 'recusado' ? RECADO_PADRAO_DA_RECUSA : null)

/** Os pedidos no alto do Mural, os liberados primeiro. */
export function MeusPedidos({
  pedidos,
  comAEquipe,
  pondo,
  erro,
  onPor,
}: DosPedidos & { pedidos: readonly PedidoMural[] | null }) {
  const crianca = useCrianca()
  if (pedidos === null)
    return crianca ? (
      <PedidosNaoVieram />
    ) : (
      <AvisoDeFalha>
        Não deu para ver os seus pedidos agora. Abra esta página de novo para tentar.
      </AvisoDeFalha>
    )
  if (pedidos.length === 0) return null
  const liberado = (pedido: PedidoMural) => pedido.estado === 'aprovado'
  const emOrdem = [...pedidos.filter(liberado), ...pedidos.filter((pedido) => !liberado(pedido))]
  const titulo = crianca ? 'Meus pedidos' : 'Seus pedidos'
  return (
    <Parte
      id="mural-pedidos"
      titulo={titulo}
      ouvir={crianca ? [`${titulo}.`, 'Aqui você vê o que um adulto respondeu.'] : null}
      ver={crianca ? { href: `${MURAL}/pedidos`, nome: 'Ver tudo' } : null}
    >
      <ul className="m-0 grid list-none grid-cols-1 gap-[calc(var(--fx-vao)*.8)] p-0 md:grid-cols-2">
        {(crianca ? emOrdem.slice(0, 2) : emOrdem).map((pedido) => (
          <Cartao
            como="li"
            key={pedido.id}
            data-pedido={pedido.estado}
            className="kz-pedido-mural flex flex-wrap items-center"
          >
            <Foto src={pedido.capa} icone={Gamepad2} className="w-[7.25rem] flex-none" />
            <div className="flex min-w-0 flex-[1_1_9.375rem] flex-col items-start gap-[.35em]">
              <SeloDoPedido pedido={pedido} comAEquipe={comAEquipe} curto />
              <b className="kz-nome line-clamp-2">{pedido.titulo}</b>
              {crianca ? null : <RecadoDoAdulto pedido={pedido} />}
              {!crianca && liberado(pedido) ? (
                <PorNoMural pedido={pedido} pondo={pondo} onPor={onPor} papel="outro" />
              ) : null}
            </div>
            {crianca && liberado(pedido) ? (
              <PorNoMural pedido={pedido} pondo={pondo} onPor={onPor} papel="outro" />
            ) : null}
            {erro?.pedidoId === pedido.id ? <AvisoDeFalha>{erro.texto}</AvisoDeFalha> : null}
          </Cartao>
        ))}
      </ul>
    </Parte>
  )
}

/** Do Construtor em diante o recado vem inteiro no cartão. */
function RecadoDoAdulto({ pedido }: { pedido: PedidoMural }) {
  const recado = recadoDoPedido(pedido)
  if (!recado) return null
  return (
    <p className="kz-apoio m-0 [overflow-wrap:anywhere]">
      {pedido.recado ? `Recado de um adulto da sua família: “${recado}”` : recado}
    </p>
  )
}

function PedidosNaoVieram({ daPagina = false }: { daPagina?: boolean }) {
  return (
    <NaoAbriu
      daPagina={daPagina}
      titulo="Os seus pedidos não vieram agora"
      frase="Eles continuam guardados."
    />
  )
}

/** A página "Meus pedidos": todos os estados, com o que fazer em cada um. */
export function PedidosDoMural({
  viewerId,
  fonte,
  autor,
  pedidosIniciais,
  comAEquipe,
}: {
  viewerId: string
  fonte: CreationSource
  autor: string | null
  pedidosIniciais: readonly PedidoMural[] | null
  comAEquipe: readonly string[]
}) {
  const router = useRouter()
  const faixa = useFaixa()
  const [pedidos, setPedidos] = useState(pedidosIniciais)
  useEffect(() => setPedidos(pedidosIniciais), [pedidosIniciais])
  const mural = usePorNoMural({
    viewerId,
    fonte,
    comAEquipe,
    onPublicado: (pedido, jogo) =>
      setPedidos(
        (atual) =>
          atual?.map((item) => (item.id === pedido.id ? pedidoPublicado(item, jogo) : item)) ??
          atual,
      ),
  })
  const semPedido = 'Você ainda não fez um pedido'
  const comoFazer = `No Mural, toque em ${conviteDeMostrar(faixa)}.`
  return (
    <>
      <AltoDaPagina
        titulo="Meus pedidos"
        fala={['Meus pedidos.', 'Aqui você vê o que um adulto respondeu sobre cada jogo.']}
        voltar={voltarPara(MURAL)}
      />
      {pedidos === null ? (
        <PedidosNaoVieram daPagina />
      ) : pedidos.length === 0 ? (
        <Recado
          daPagina
          titulo={semPedido}
          figura={<Familia arte="brincar" faixa={faixa} />}
          ouvir={[`${semPedido}.`, comoFazer]}
          acoes={
            <Botao como={Link} papel="seguir" icone={Image} grande href={MURAL} prefetch={false}>
              Ir para o Mural
            </Botao>
          }
        >
          {comoFazer}
        </Recado>
      ) : (
        <Lista>
          {pedidos.map((pedido) => (
            <PedidoInteiro
              key={pedido.id}
              pedido={pedido}
              comAEquipe={mural.comAEquipe}
              pondo={mural.pondo}
              erro={mural.erro}
              onPor={(item) => void mural.por(item)}
            />
          ))}
        </Lista>
      )}
      {mural.noAr ? (
        <JanelaNoAr
          jogo={mural.noAr}
          autor={autor}
          onFechar={mural.fecharNoAr}
          onVer={() => {
            const playId = mural.noAr?.playId
            router.push(playId ? jogoNoMural(playId) : MURAL)
          }}
        />
      ) : null}
    </>
  )
}

function PedidoInteiro({
  pedido,
  comAEquipe,
  pondo,
  erro,
  onPor,
}: DosPedidos & { pedido: PedidoMural }) {
  const { estado, projetoId, playId } = pedido
  const naEquipe = comAEquipeAgora(pedido, comAEquipe)
  const doAdulto = pedido.recado
  const recado = recadoDoPedido(pedido)
  const dito = naEquipe ? 'A equipe está olhando' : ESTADO[estado].texto
  return (
    <LinhaDoJogo
      data-pedido={estado}
      capa={pedido.capa}
      nome={pedido.titulo}
      selo={<SeloDoPedido pedido={pedido} comAEquipe={comAEquipe} />}
      ouvir={
        doAdulto ? (
          <OuvirTexto texto={`${dito}. ${doAdulto}`} rotulo="Ouvir o recado" />
        ) : (
          <ZappyOuvirButton textos={recado ? [dito, recado] : [dito]} compacto />
        )
      }
      recado={
        recado ? (
          <p className="kz-apoio m-0 [overflow-wrap:anywhere]">
            {doAdulto ? (
              <b className="block text-(--sz-ink)">Recado de um adulto da sua família</b>
            ) : null}
            {recado}
          </p>
        ) : null
      }
      acoes={
        estado === 'aprovado' ? (
          <PorNoMural pedido={pedido} pondo={pondo} onPor={onPor} papel="seguir" />
        ) : estado === 'publicado' && !naEquipe ? (
          <Botao
            como={Link}
            papel="outro"
            icone={Image}
            href={playId ? jogoNoMural(playId) : MURAL}
            prefetch={false}
          >
            Ver no Mural
          </Botao>
        ) : estado === 'recusado' && !lugarDaAtividade(projetoId) ? (
          <Botao
            como={Link}
            papel="outro"
            icone={Pencil}
            href={estudioDoProjeto(projetoId)}
            prefetch={false}
          >
            Mudar o jogo
          </Botao>
        ) : null
      }
    >
      {erro?.pedidoId === pedido.id ? <AvisoDeFalha>{erro.texto}</AvisoDeFalha> : null}
    </LinhaDoJogo>
  )
}
