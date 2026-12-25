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
  TituloDaParte,
} from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import type { CreationSource } from '@sistemazero/member-shell/lib/canonical-creations-cloud'
import {
  ArrowRight,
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
import { useFaixa } from '../moldura/faixa'
import { Familia } from '../moldura/familia'
import { NaoAbriu } from '../moldura/nao-abriu'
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

/** Os pedidos que a criança fez a um adulto, no alto do Mural e na página "Meus pedidos". */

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
  if (comAEquipeAgora(pedido, comAEquipe)) return <SeloDaEquipe />
  const { texto, icone, tipo } = ESTADO[pedido.estado]
  return (
    <Selo tipo={tipo} icone={icone}>
      {curto && pedido.estado === 'aprovado' ? 'Liberado!' : texto}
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

/** Os dois pedidos que mais importam agora, os liberados primeiro, no alto do Mural. */
export function MeusPedidos({
  pedidos,
  comAEquipe,
  pondo,
  erro,
  onPor,
}: DosPedidos & { pedidos: readonly PedidoMural[] | null }) {
  if (pedidos === null) return <PedidosNaoVieram />
  if (pedidos.length === 0) return null
  const liberado = (pedido: PedidoMural) => pedido.estado === 'aprovado'
  const doisDeCima = [
    ...pedidos.filter(liberado),
    ...pedidos.filter((pedido) => !liberado(pedido)),
  ].slice(0, 2)
  return (
    <section aria-labelledby="mural-pedidos" className="flex flex-col gap-[calc(var(--fx-vao)*.6)]">
      <TituloDaParte
        id="mural-pedidos"
        ouvir={['Meus pedidos.', 'Aqui você vê o que um adulto respondeu.']}
        lado={
          <Botao
            como={Link}
            papel="outro"
            icone={ArrowRight}
            href={`${MURAL}/pedidos`}
            prefetch={false}
          >
            Ver tudo
          </Botao>
        }
      >
        Meus pedidos
      </TituloDaParte>
      <ul className="m-0 grid list-none grid-cols-1 gap-[calc(var(--fx-vao)*.7)] p-0 md:grid-cols-2">
        {doisDeCima.map((pedido) => (
          <Cartao
            como="li"
            key={pedido.id}
            className="flex flex-wrap items-center gap-[calc(var(--fx-vao)*.5)]"
          >
            <Foto src={pedido.capa} icone={Gamepad2} className="w-[7.25rem] flex-none" />
            <span className="flex min-w-0 flex-[1_1_9rem] flex-col items-start gap-1.5">
              <SeloDoPedido pedido={pedido} comAEquipe={comAEquipe} curto />
              <b className="kz-nome line-clamp-2">{pedido.titulo}</b>
            </span>
            {liberado(pedido) ? (
              <PorNoMural pedido={pedido} pondo={pondo} onPor={onPor} papel="outro" />
            ) : null}
            {erro?.pedidoId === pedido.id ? <AvisoDeFalha>{erro.texto}</AvisoDeFalha> : null}
          </Cartao>
        ))}
      </ul>
    </section>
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
  const recado = doAdulto ?? (estado === 'recusado' ? RECADO_PADRAO_DA_RECUSA : null)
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
