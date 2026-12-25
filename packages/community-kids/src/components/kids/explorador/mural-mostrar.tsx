'use client'

import {
  COMBINADOS_DO_MURAL,
  type PedidoMural,
  type PedidoMuralEstado,
  RECADO_PADRAO_DA_RECUSA,
} from '@sistemazero/core/mural/pedidos'
import type { CreationSource } from '@sistemazero/member-shell/lib/canonical-creations-cloud'
import { useModalA11y } from '@sistemazero/ui/use-modal-a11y'
import {
  ArrowRight,
  Blocks,
  Camera,
  Check,
  Clock,
  ImageIcon,
  Link2,
  type LucideIcon,
  MapPin,
  MessagesSquare,
  Pencil,
  Pointer,
  Printer,
  RotateCw,
  Send,
  UserRound,
  UsersRound,
} from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { toDataURL } from 'qrcode'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { KidsMascot } from '@/components/kids/mascot'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import { voltarPara } from '@/components/kids/nav'
import { type ApiError, apiSend } from '@/lib/api'
import { cn } from '@/lib/cn'
import type { CriacaoParaMostrar } from '@/lib/mural-criacoes'
import { type JogoNoAr, publicarPedido } from '@/lib/publicar-pedido'
import { useEnvioDireto } from '@/lib/use-envio-direto'
import {
  CapaDoJogo,
  ErroDaPeca,
  EstadoDaLista,
  JanelaConvivio,
  OuvirTexto,
  type Selo,
  SeloDeEstado,
} from './convivio-pecas'
import { Ladrilho, OuvirRedondo, tom } from './pagina'

/**
 * "Mostrar uma criação" no Mural do Explorador (proposta de 24/12/2026): escolher um jogo do
 * Estúdio, ler os três combinados e pedir para um adulto. Nada é publicado aqui: o adulto decide no
 * Sistema Zero Família. Com o sim dele, a criança toca em "Pôr no Mural", o servidor confere o
 * pedido e a equipe olha o jogo antes de ele aparecer.
 */

const MURAL = '/mural-dos-criadores'

/** Como cada estado do pedido aparece para a criança. */
export const ESTADO_DO_PEDIDO: Record<PedidoMuralEstado, Selo> = {
  pendente: { rotulo: 'Esperando um adulto', icone: Clock, fundo: '#eff3f9', tinta: '#0f1a33' },
  aprovado: { rotulo: 'Um adulto liberou!', icone: Check, fundo: '#dcf0e4', tinta: '#005639' },
  publicado: {
    rotulo: 'Está no Mural',
    icone: MessagesSquare,
    fundo: '#fbe6ef',
    tinta: '#8f1a50',
  },
  recusado: { rotulo: 'Não foi desta vez', icone: RotateCw, fundo: '#fff3c4', tinta: '#5b3a00' },
}

const COM_A_EQUIPE: Selo = {
  rotulo: 'A equipe está olhando',
  icone: Clock,
  fundo: '#eff3f9',
  tinta: '#0f1a33',
}

/** O jogo enviado já aparece no Mural? */
const estaNoAr = (pedido: PedidoMural, comAEquipe: readonly string[]) =>
  pedido.estado === 'publicado' && !comAEquipe.includes(pedido.id)

const seloDoPedido = (pedido: PedidoMural, comAEquipe: readonly string[]) =>
  pedido.estado === 'publicado' && comAEquipe.includes(pedido.id)
    ? COM_A_EQUIPE
    : ESTADO_DO_PEDIDO[pedido.estado]

/** O projeto feito dentro de uma aula ou de uma oficina: mora lá, não na galeria do Estúdio. */
const lugarDaAtividade = (projetoId: string) =>
  projetoId.startsWith('sz_aula_') ? 'aula' : projetoId.startsWith('sz_oficina_') ? 'oficina' : null

/** O endereço do jogo no Estúdio (o mesmo do Início e do Criar). */
export const estudioDoProjeto = (projetoId: string) =>
  `/estudio?projeto=${encodeURIComponent(projetoId)}`

/** O endereço que abre um jogo dentro do Mural. */
export const jogoNoMural = (playId: string) => `${MURAL}?jogo=${encodeURIComponent(playId)}`

const ICONES_DOS_COMBINADOS: readonly LucideIcon[] = [UserRound, Camera, MapPin]
const ETAPAS = ['Escolher', 'Combinar', 'Pedir'] as const

function Etapas({ atual }: { atual: number }) {
  const direto = useEnvioDireto()
  return (
    <ol className="m-0 flex list-none flex-wrap gap-2.5 p-0" aria-label="Etapas">
      {ETAPAS.map((nome, i) => (
        <li
          key={nome}
          aria-current={i === atual ? 'step' : undefined}
          className={cn(
            'inline-flex min-h-11 items-center gap-2 rounded-full px-4 font-black text-lg',
            i === atual
              ? 'bg-[#c8246f] text-white'
              : i < atual
                ? 'bg-[#dcf0e4] text-[#005639]'
                : 'bg-[#dbe3ef] text-(--sz-ink)',
          )}
        >
          {i < atual ? (
            <Check className="size-5" strokeWidth={3} aria-hidden />
          ) : (
            <span aria-hidden>{i + 1}.</span>
          )}
          {direto && i === 2 ? 'Mostrar' : nome}
        </li>
      ))}
    </ol>
  )
}

/** As telas de escolher e combinar. O pedido feito volta para quem abriu. */
export function MostrarNoMural({
  viewerId,
  fonte,
  criacoes,
  onVoltar,
  onPedido,
}: {
  viewerId?: string
  fonte?: import('@sistemazero/member-shell/lib/canonical-creations-cloud').CreationSource

  criacoes: readonly CriacaoParaMostrar[]
  onVoltar: () => void
  onPedido: (pedido: PedidoMural) => void
}) {
  const direto = useEnvioDireto()
  const [escolhida, setEscolhida] = useState<CriacaoParaMostrar | null>(null)
  const [combinando, setCombinando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function pedir() {
    if (!escolhida || enviando) return
    setEnviando(true)
    setErro(null)
    try {
      if (direto) {
        if (!viewerId || !fonte)
          throw new Error('Não deu para abrir seus jogos agora. Tente de novo.')
        const { publicarPedido } = await import('@/lib/publicar-pedido')
        const jogo = await publicarPedido({
          pedido: escolhida,
          viewerId,
          fonte,
          chave: crypto.randomUUID(),
        })
        if (!jogo.playUrl)
          throw new Error('Seu jogo continua na sua conta. Confira o Mural em instantes.')
        if (!jogo.playId) throw new Error('Abra o Mural para ver seu jogo.')
        window.location.assign(jogoNoMural(jogo.playId))
        return
      }
      const { pedido } = await apiSend<{ pedido: PedidoMural }>('/api/mural/pedidos', 'POST', {
        projetoId: escolhida.projetoId,
        combinados: true,
      })
      onPedido(pedido)
    } catch (causa) {
      setErro((causa as ApiError).message ?? 'Não deu para pedir agora. Tente de novo.')
      setEnviando(false)
    }
  }

  if (combinando && escolhida)
    return (
      <div className="flex flex-col gap-6" data-mural-mostrar="combinar">
        <AltoDaPagina
          key="combinar"
          titulo="Três combinados do Mural"
          fala={['Três combinados do Mural.', ...COMBINADOS_DO_MURAL.map((item) => item.titulo)]}
          voltar={{ label: 'Voltar', onClick: () => setCombinando(false) }}
          levaOFoco
        />
        <Etapas atual={1} />
        <div className="grid items-start gap-6 lg:grid-cols-[20rem_minmax(0,1fr)]">
          <div className="fx-carta-plana flex items-center gap-4 p-3 lg:flex-col lg:items-stretch">
            <CapaDoJogo
              capa={escolhida.capa}
              className="aspect-[4/3] w-32 rounded-[1.25rem] lg:w-full"
            />
            <p className="sz-display m-0 min-w-0 px-1 pb-1 text-2xl [overflow-wrap:anywhere]">
              {escolhida.titulo}
            </p>
          </div>
          <ul className="m-0 flex list-none flex-col gap-4 p-0">
            {COMBINADOS_DO_MURAL.map((item, i) => (
              <li key={item.titulo} className="fx-carta-plana flex items-center gap-4 p-4 md:px-5">
                <Ladrilho
                  icone={ICONES_DOS_COMBINADOS[i] ?? Check}
                  cor="rosa"
                  className="size-14 rounded-[1.125rem]"
                />
                <span className="min-w-0 flex-1">
                  <b className="sz-display block text-2xl leading-tight">{item.titulo}</b>
                  <span className="font-bold text-(--sz-ink-muted) text-lg">{item.texto}</span>
                </span>
                <OuvirRedondo textos={[item.titulo, item.texto]} rotulo={`Ouvir: ${item.titulo}`} />
              </li>
            ))}
          </ul>
        </div>
        {erro ? <ErroDaPeca>{erro}</ErroDaPeca> : null}
        <div className="flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={onVoltar}
            disabled={enviando}
            className="fx-botao fx-botao--ex fx-botao--branco"
          >
            Agora não
          </button>
          <button
            type="button"
            onClick={() => void pedir()}
            disabled={enviando}
            className="fx-botao fx-botao--ex disabled:opacity-60"
            style={tom('rosa')}
          >
            <Check className="size-6" strokeWidth={3} aria-hidden />
            {direto
              ? enviando
                ? 'Conferindo…'
                : 'Mostrar no Mural'
              : enviando
                ? 'Pedindo'
                : 'Está combinado'}
          </button>
        </div>
      </div>
    )

  return (
    <div className="flex flex-col gap-6" data-mural-mostrar="escolher">
      <AltoDaPagina
        key="escolher"
        titulo="Qual jogo você quer mostrar?"
        fala={['Qual jogo você quer mostrar?', 'Toque em um jogo. Depois, toque em Continuar.']}
        voltar={{ label: 'Voltar para o Mural', onClick: onVoltar }}
        levaOFoco
      />
      {criacoes.length === 0 ? (
        <EstadoDaLista
          pose="speaking"
          grande
          titulo="Você ainda não tem um jogo guardado."
          texto="Faça um jogo no Estúdio e volte aqui para mostrar."
        >
          <Link
            href="/estudio"
            prefetch={false}
            className="fx-botao fx-botao--ex text-(--sz-ink)"
            style={tom('ajuda')}
          >
            <Blocks className="size-6" strokeWidth={2.4} aria-hidden />
            Abrir o Estúdio
          </Link>
        </EstadoDaLista>
      ) : (
        <>
          <Etapas atual={0} />
          <ul className="m-0 grid list-none grid-cols-1 gap-5 p-0 sm:grid-cols-2 lg:grid-cols-3">
            {criacoes.map((criacao) => {
              const marcada = escolhida?.projetoId === criacao.projetoId
              return (
                <li key={criacao.projetoId}>
                  <button
                    type="button"
                    aria-pressed={marcada}
                    onClick={() => setEscolhida(criacao)}
                    className={cn(
                      'fx-carta relative flex w-full flex-col gap-2 p-3 text-left focus-visible:outline-4 focus-visible:outline-(--sz-ink) focus-visible:outline-offset-4',
                      marcada && 'bg-[#fbe6ef] shadow-[0_0_0_4px_#c8246f,0_5px_0_4px_#8f1a50]',
                    )}
                  >
                    <CapaDoJogo
                      capa={criacao.capa}
                      className="aspect-[4/3] w-full rounded-[1.25rem]"
                    />
                    <span className="sz-display line-clamp-2 px-1 pb-1 text-2xl leading-tight [overflow-wrap:anywhere]">
                      {criacao.titulo}
                    </span>
                    {marcada ? (
                      <span
                        aria-hidden
                        className="absolute top-5 right-5 grid size-11 place-items-center rounded-full bg-[#c8246f] text-white shadow-[0_0_0_4px_#fff]"
                      >
                        <Check className="size-6" strokeWidth={3.4} />
                      </span>
                    ) : null}
                  </button>
                </li>
              )
            })}
          </ul>
          <div className="flex justify-end">
            <button
              type="button"
              disabled={!escolhida}
              onClick={() => setCombinando(true)}
              className="fx-botao fx-botao--ex disabled:opacity-50"
              style={tom('rosa')}
            >
              Continuar
              <ArrowRight className="size-6" strokeWidth={3} aria-hidden />
            </button>
          </div>
        </>
      )}
    </div>
  )
}

const ENVIADO = 'Pedido enviado!'
const ENVIADO_TEXTO =
  'Um adulto da sua família vai olhar o seu jogo. Quando responder, você vê no Mural.'
const JA_LIBERADO = 'Um adulto já liberou este jogo!'
const JA_LIBERADO_TEXTO = 'Agora é só tocar em Pôr no Mural.'

/** A resposta do pedido (a etapa 3). */
export function JanelaDoPedido({
  pedido,
  onFechar,
}: {
  pedido: PedidoMural
  onFechar: () => void
}) {
  const id = useId()
  const cartao = useModalA11y<HTMLDivElement>({ open: true, onClose: onFechar })
  const liberado = pedido.estado === 'aprovado'
  const titulo = liberado ? JA_LIBERADO : ENVIADO
  const texto = liberado ? JA_LIBERADO_TEXTO : ENVIADO_TEXTO
  return (
    <div
      className="sz-overlay fixed inset-0 z-50 flex overflow-y-auto bg-[rgb(15_26_51/0.62)] p-3 md:p-6"
      onClick={onFechar}
      role="presentation"
    >
      <div
        ref={cartao}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        data-convivio-janela
        onClick={(event) => event.stopPropagation()}
        className="sz-modal m-auto flex w-full max-w-[45rem] flex-col items-center gap-5 rounded-[2rem] bg-white p-6 text-center text-(--sz-ink) shadow-[0_8px_0_#0f1a33] outline-none md:p-10"
      >
        <div className="flex items-center gap-3">
          <CapaDoJogo capa={pedido.capa} className="aspect-[4/3] w-32 rounded-3xl md:w-52" />
          <ArrowRight
            className="size-9 text-(--sz-ink-muted) md:size-11"
            strokeWidth={3}
            aria-hidden
          />
          <span
            aria-hidden
            className="grid size-24 shrink-0 place-items-center rounded-full bg-[#f7deea] text-[#8f1a50] md:size-32"
          >
            {liberado ? (
              <Check className="size-1/2" strokeWidth={2.6} />
            ) : (
              <UsersRound className="size-1/2" strokeWidth={2.2} />
            )}
          </span>
        </div>
        <h2 id={id} className="sz-display m-0 text-3xl leading-tight md:text-[2.6rem]">
          {titulo}
        </h2>
        <p className="m-0 max-w-[32rem] font-extrabold text-xl leading-snug">{texto}</p>
        <div className="flex w-full items-center gap-3">
          <button
            type="button"
            onClick={onFechar}
            className="fx-botao fx-botao--ex min-w-0 flex-1"
            style={tom('rosa')}
          >
            <MessagesSquare className="size-6" strokeWidth={2.4} aria-hidden />
            Voltar para o Mural
          </button>
          <OuvirRedondo textos={[titulo, texto]} />
        </div>
      </div>
    </div>
  )
}

/** O "Pôr no Mural": um pedido por vez, com a mesma chave em cada nova tentativa. */
export function usePorNoMural({
  viewerId,
  fonte,
  comAEquipe: jaComAEquipe,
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
    comAEquipe: [...jaComAEquipe, ...enviados],
  }
}

/** O pedido depois de o jogo entrar no Mural. */
export const pedidoPublicado = (pedido: PedidoMural, jogo: JogoNoAr): PedidoMural => ({
  ...pedido,
  estado: 'publicado',
  playId: jogo.playId,
})

function BotaoPor({
  pedido,
  pondo,
  onPor,
}: {
  pedido: PedidoMural
  pondo: string | null
  onPor: (pedido: PedidoMural) => void
}) {
  return (
    <button
      type="button"
      onClick={() => onPor(pedido)}
      disabled={pondo !== null}
      aria-label={`Pôr no Mural: ${pedido.titulo}`}
      className="fx-botao fx-botao--ex min-h-13 px-5 text-lg disabled:opacity-60"
      style={tom('rosa')}
    >
      <Send className="size-5" strokeWidth={2.6} aria-hidden />
      {pondo === pedido.id ? 'Pondo no Mural' : 'Pôr no Mural'}
    </button>
  )
}

/** Os dois pedidos que mais importam agora (os liberados primeiro), no alto do Mural. */
export function MeusPedidos({
  pedidos,
  comAEquipe,
  pondo,
  erro,
  onPor,
}: {
  pedidos: readonly PedidoMural[] | null
  comAEquipe: readonly string[]
  pondo: string | null
  erro: { pedidoId: string; texto: string } | null
  onPor: (pedido: PedidoMural) => void
}) {
  if (pedidos !== null && pedidos.length === 0) return null
  const doisDeCima = pedidos
    ? [
        ...pedidos.filter((pedido) => pedido.estado === 'aprovado'),
        ...pedidos.filter((pedido) => pedido.estado !== 'aprovado'),
      ].slice(0, 2)
    : []
  return (
    <section aria-labelledby="meus-pedidos-mural" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="meus-pedidos-mural" className="sz-display text-3xl">
          Meus pedidos
        </h2>
        {pedidos ? (
          <Link
            href={`${MURAL}/pedidos`}
            prefetch={false}
            className="ml-auto inline-flex min-h-11 items-center gap-1 font-black text-(--sz-action-step) text-lg"
          >
            Ver todos
            <ArrowRight className="size-5" strokeWidth={3} aria-hidden />
          </Link>
        ) : null}
      </div>
      {pedidos === null ? (
        <PedidosNaoVieram />
      ) : (
        <ul className="m-0 grid list-none grid-cols-1 gap-5 p-0 md:grid-cols-2">
          {doisDeCima.map((pedido) => (
            <li key={pedido.id} className="fx-carta-plana flex flex-col gap-3 p-3 pr-4">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                <CapaDoJogo capa={pedido.capa} className="aspect-[4/3] w-28" />
                <div className="flex min-w-0 flex-[1_1_9rem] flex-col gap-2">
                  <p className="sz-display m-0 line-clamp-2 text-xl leading-tight [overflow-wrap:anywhere]">
                    {pedido.titulo}
                  </p>
                  <SeloDeEstado
                    selo={
                      pedido.estado === 'aprovado'
                        ? { ...ESTADO_DO_PEDIDO.aprovado, rotulo: 'Liberado!' }
                        : seloDoPedido(pedido, comAEquipe)
                    }
                  />
                </div>
                {pedido.estado !== 'aprovado' ? null : lugarDaAtividade(pedido.projetoId) ? (
                  <VolteAAtividade projetoId={pedido.projetoId} />
                ) : (
                  <BotaoPor pedido={pedido} pondo={pondo} onPor={onPor} />
                )}
              </div>
              {erro?.pedidoId === pedido.id ? <ErroDaPeca>{erro.texto}</ErroDaPeca> : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** O projeto de uma aula ou oficina sai de dentro dela, pelo Compartilhar. */
function VolteAAtividade({ projetoId }: { projetoId: string }) {
  const onde = lugarDaAtividade(projetoId) ?? 'aula'
  return (
    <p className="m-0 flex-[1_1_12rem] font-extrabold text-lg leading-snug">
      Volte para a {onde} e toque em Compartilhar.
    </p>
  )
}

function PedidosNaoVieram() {
  const router = useRouter()
  return (
    <EstadoDaLista
      pose="thinking"
      titulo="Os seus pedidos não vieram agora."
      texto="Eles continuam guardados."
    >
      <button
        type="button"
        onClick={() => router.refresh()}
        className="fx-botao fx-botao--ex"
        style={tom('rosa')}
      >
        <RotateCw className="size-6" strokeWidth={2.6} aria-hidden />
        Tentar de novo
      </button>
    </EstadoDaLista>
  )
}

/** A página "Meus pedidos": todos os estados, com o que fazer em cada um. */
export function ExploradorPedidosDoMural({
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
  return (
    <>
      <AltoDaPagina
        titulo="Meus pedidos"
        fala={['Meus pedidos.', 'Aqui você vê o que um adulto respondeu sobre cada jogo.']}
        voltar={voltarPara(MURAL)}
      />
      {pedidos === null ? (
        <PedidosNaoVieram />
      ) : pedidos.length === 0 ? (
        <EstadoDaLista
          pose="speaking"
          grande
          titulo="Você ainda não fez um pedido."
          texto="No Mural, toque em Mostrar uma criação."
        >
          <Link
            href={MURAL}
            prefetch={false}
            className="fx-botao fx-botao--ex text-(--sz-ink)"
            style={tom('ajuda')}
          >
            <MessagesSquare className="size-6" strokeWidth={2.4} aria-hidden />
            Ir para o Mural
          </Link>
        </EstadoDaLista>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-4 p-0">
          {pedidos.map((pedido) => (
            <LinhaDoPedido
              key={pedido.id}
              pedido={pedido}
              comAEquipe={mural.comAEquipe}
              pondo={mural.pondo}
              erro={mural.erro?.pedidoId === pedido.id ? mural.erro.texto : null}
              onPor={(item) => void mural.por(item)}
            />
          ))}
        </ul>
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

function LinhaDoPedido({
  pedido,
  comAEquipe,
  pondo,
  erro,
  onPor,
}: {
  pedido: PedidoMural
  comAEquipe: readonly string[]
  pondo: string | null
  erro: string | null
  onPor: (pedido: PedidoMural) => void
}) {
  const selo = seloDoPedido(pedido, comAEquipe)
  const atividade = lugarDaAtividade(pedido.projetoId)
  const recado = pedido.recado ?? (pedido.estado === 'recusado' ? RECADO_PADRAO_DA_RECUSA : null)
  return (
    <li className="fx-carta-plana flex flex-col gap-3 p-3 md:pr-5" data-pedido={pedido.estado}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <CapaDoJogo capa={pedido.capa} className="aspect-[4/3] w-28" />
        <div className="flex min-w-0 flex-[1_1_10rem] flex-col gap-2">
          <h2 className="sz-display m-0 text-2xl leading-tight [overflow-wrap:anywhere]">
            {pedido.titulo}
          </h2>
          <SeloDeEstado selo={selo} />
        </div>
        <OuvirRedondo textos={[selo.rotulo]} />
        {pedido.estado === 'aprovado' && atividade ? (
          <VolteAAtividade projetoId={pedido.projetoId} />
        ) : pedido.estado === 'aprovado' ? (
          <BotaoPor pedido={pedido} pondo={pondo} onPor={onPor} />
        ) : estaNoAr(pedido, comAEquipe) ? (
          <Link
            href={pedido.playId ? jogoNoMural(pedido.playId) : MURAL}
            prefetch={false}
            className="fx-botao fx-botao--ex fx-botao--branco min-h-13 px-5 text-lg"
          >
            <Pointer className="size-5" strokeWidth={2.6} aria-hidden />
            Ver no Mural
          </Link>
        ) : pedido.estado === 'recusado' && !atividade ? (
          <Link
            href={estudioDoProjeto(pedido.projetoId)}
            prefetch={false}
            className="fx-botao fx-botao--ex min-h-13 px-5 text-lg"
            style={tom('estudio')}
          >
            <Pencil className="size-5" strokeWidth={2.6} aria-hidden />
            Mudar o jogo
          </Link>
        ) : null}
      </div>
      {recado ? (
        <div className="flex items-center gap-3 rounded-[1.125rem] bg-[#eff3f9] px-4 py-3 md:ml-32">
          <p className="m-0 min-w-0 flex-1 font-extrabold text-lg [overflow-wrap:anywhere]">
            {pedido.recado ? (
              <span className="block text-(--sz-ink-muted) text-base">
                Recado de um adulto da sua família
              </span>
            ) : null}
            {recado}
          </p>
          {pedido.recado ? (
            <OuvirTexto texto={pedido.recado} rotulo="Ouvir o recado" />
          ) : (
            <OuvirRedondo textos={[recado]} rotulo="Ouvir o recado" />
          )}
        </div>
      ) : null}
      {erro ? <ErroDaPeca>{erro}</ErroDaPeca> : null}
    </li>
  )
}

const NO_AR = 'Seu jogo está no Mural!'
const NA_EQUIPE = 'Seu jogo foi para a equipe!'
const NA_EQUIPE_TEXTO =
  'Ela olha cada jogo antes de ele aparecer no Mural. Não precisa mandar de novo.'

/**
 * A festa: o jogo entrou no Mural, com o cartão e o endereço dele. Enquanto a equipe confere, ainda
 * não há o que abrir: a janela conta o que vem depois.
 */
export function JanelaNoAr({
  jogo,
  autor,
  onFechar,
  onVer,
}: {
  jogo: JogoNoAr
  autor: string | null
  onFechar: () => void
  onVer: () => void
}) {
  const id = useId()
  const [cartaoAberto, setCartaoAberto] = useState(false)
  const cartao = useModalA11y<HTMLDivElement>({ open: !cartaoAberto, onClose: onFechar })
  const { playUrl } = jogo
  const titulo = playUrl ? NO_AR : NA_EQUIPE
  if (cartaoAberto && playUrl)
    return (
      <CartaoDoJogo
        titulo={jogo.titulo}
        capa={jogo.capa}
        playUrl={playUrl}
        autor={autor}
        onFechar={() => setCartaoAberto(false)}
      />
    )
  return (
    <div
      className="sz-overlay fixed inset-0 z-50 flex overflow-y-auto bg-[rgb(15_26_51/0.62)] p-3 md:p-6"
      onClick={onFechar}
      role="presentation"
    >
      <div
        ref={cartao}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
        data-convivio-janela
        onClick={(event) => event.stopPropagation()}
        className="sz-modal m-auto flex w-full max-w-[47.5rem] flex-col items-center gap-5 rounded-[2rem] bg-white p-6 text-center text-(--sz-ink) shadow-[0_8px_0_#0f1a33] outline-none md:p-10"
      >
        <div className="relative mb-3">
          <CapaDoJogo
            capa={jogo.capa}
            className="aspect-[7/5] w-56 rounded-[1.75rem] shadow-[0_0_0_8px_#ffc02e] md:w-96"
          />
          <KidsMascot
            expression="celebrating"
            className="absolute -right-12 -bottom-7 size-24 md:-right-24 md:size-40"
          />
        </div>
        <h2 id={id} className="sz-display m-0 text-3xl leading-tight md:text-[2.75rem]">
          {titulo}
        </h2>
        <p className="m-0 max-w-[34rem] font-extrabold text-xl leading-snug [overflow-wrap:anywhere]">
          {playUrl ? `Agora outras crianças podem jogar “${jogo.titulo}”.` : NA_EQUIPE_TEXTO}
        </p>
        <div className="flex w-full flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={playUrl ? onVer : onFechar}
            className="fx-botao fx-botao--ex flex-[1_1_12rem]"
            style={tom('rosa')}
          >
            <MessagesSquare className="size-6" strokeWidth={2.4} aria-hidden />
            {playUrl ? 'Ver no Mural' : 'Certo'}
          </button>
          {playUrl ? (
            <button
              type="button"
              onClick={() => setCartaoAberto(true)}
              className="fx-botao fx-botao--ex fx-botao--branco"
            >
              <ImageIcon className="size-6" strokeWidth={2.4} aria-hidden />
              Fazer o cartão
            </button>
          ) : null}
          <OuvirRedondo
            textos={[titulo, playUrl ? 'Agora outras crianças podem jogar.' : NA_EQUIPE_TEXTO]}
          />
        </div>
        {playUrl ? <CopiarEndereco playUrl={playUrl} /> : null}
      </div>
    </div>
  )
}

export function CopiarEndereco({ playUrl }: { playUrl: string }) {
  const [estado, setEstado] = useState<'parado' | 'copiado' | 'falhou'>('parado')
  const copiar = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(new URL(playUrl, window.location.origin).href)
      setEstado('copiado')
    } catch {
      setEstado('falhou')
    }
  }, [playUrl])
  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        onClick={() => void copiar()}
        className="fx-botao fx-botao--ex fx-botao--branco min-h-13 px-5 text-lg"
      >
        {estado === 'copiado' ? (
          <Check className="size-5" strokeWidth={3} aria-hidden />
        ) : (
          <Link2 className="size-5" strokeWidth={2.8} aria-hidden />
        )}
        {estado === 'copiado' ? 'Endereço copiado' : 'Copiar o endereço'}
      </button>
      <span
        role="status"
        className={estado === 'falhou' ? 'font-extrabold text-[#8e1650]' : 'sr-only'}
      >
        {estado === 'falhou'
          ? 'Não deu para copiar agora.'
          : estado === 'copiado'
            ? 'Endereço copiado.'
            : ''}
      </span>
    </div>
  )
}

const CARTAO = 'O cartão do seu jogo'

/** O cartão com o código para outra pessoa jogar; "Imprimir" imprime só ele. */
export function CartaoDoJogo({
  titulo,
  capa,
  playUrl,
  autor,
  onFechar,
}: {
  titulo: string
  capa: string | null
  playUrl: string
  autor: string | null
  onFechar: () => void
}) {
  const [qr, setQr] = useState<string | null>(null)
  const [falhou, setFalhou] = useState(false)
  useEffect(() => {
    let vivo = true
    toDataURL(new URL(playUrl, window.location.origin).href, {
      errorCorrectionLevel: 'M',
      margin: 1,
      width: 480,
    })
      .then((url) => {
        if (vivo) setQr(url)
      })
      .catch(() => {
        if (vivo) setFalhou(true)
      })
    return () => {
      vivo = false
    }
  }, [playUrl])
  useEffect(() => {
    const limpar = () => {
      delete document.body.dataset.print
    }
    window.addEventListener('afterprint', limpar)
    return () => {
      window.removeEventListener('afterprint', limpar)
      limpar()
    }
  }, [])
  return (
    <JanelaConvivio
      titulo={CARTAO}
      ouvir={[CARTAO, 'Aponte a câmera para jogar.']}
      onFechar={onFechar}
      largura="max-w-[45rem]"
    >
      <div className="game-card-print cv-cartao grid items-center gap-5 rounded-[1.875rem] bg-[#c8246f] p-5 text-white sm:grid-cols-[minmax(0,1fr)_13rem]">
        <CapaDoJogo capa={capa} className="aspect-[4/3] w-full rounded-[1.25rem]" />
        <span className="flex flex-col items-center gap-2.5 text-center">
          {qr ? (
            <img
              src={qr}
              alt="Código para abrir o jogo"
              width={208}
              height={208}
              className="size-52 rounded-2xl bg-white"
            />
          ) : (
            <span className="grid size-52 place-items-center rounded-2xl bg-white p-4 font-extrabold text-(--sz-ink)">
              {falhou ? 'O código não apareceu agora.' : 'Desenhando o código'}
            </span>
          )}
          <span className="font-black text-lg">Aponte a câmera para jogar</span>
        </span>
        <div className="sm:col-span-2">
          <p className="sz-display m-0 text-3xl leading-tight [overflow-wrap:anywhere]">{titulo}</p>
          {autor ? <p className="m-0 mt-1 font-extrabold text-lg">Um jogo de {autor}</p> : null}
        </div>
      </div>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={!qr}
          onClick={() => {
            document.body.dataset.print = 'game-card'
            window.print()
          }}
          className="fx-botao fx-botao--ex flex-[1_1_12rem] disabled:opacity-50"
          style={tom('rosa')}
        >
          <Printer className="size-6" strokeWidth={2.4} aria-hidden />
          Imprimir
        </button>
        <button type="button" onClick={onFechar} className="fx-botao fx-botao--ex fx-botao--branco">
          <Check className="size-6" strokeWidth={3} aria-hidden />
          Pronto
        </button>
      </div>
    </JanelaConvivio>
  )
}
