'use client'

import { wallRemovedByPhrase } from '@sistemazero/core/institutions'
import {
  Archive,
  Bell,
  Check,
  CircleHelp,
  Clock,
  Eye,
  MessageCircle,
  Pencil,
  Pointer,
  RotateCw,
  Send,
} from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
import { voltarPara } from '@/components/kids/nav'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import type { HubMyModerationView } from '@/lib/types'
import {
  CaixaComFala,
  CapaDoJogo,
  ErroDaPeca,
  EstadoDaLista,
  JanelaConvivio,
  OpcoesComFigura,
  OuvirTexto,
  type Selo,
  SeloDeEstado,
} from './convivio-pecas'
import { estudioDoProjeto, jogoNoMural } from './mural-mostrar'
import { Ladrilho, OuvirRedondo, tom } from './pagina'

/**
 * "Avisos da equipe" do Explorador (24/12/2026): o que saiu do Mural ou do Clube, o motivo, o que
 * fazer e o pedido para olhar de novo, uma vez por aviso. As mesmas leituras e rotas da janela das
 * outras faixas (`ModerationNotices`), numa página. Um relato que a criança fez nunca aparece aqui.
 */

type Aviso = HubMyModerationView['removed'][number]
const AVISOS = '/api/hub/my-moderation'

function lerAvisos(corpo: unknown): HubMyModerationView | null {
  const vista = corpo as Partial<HubMyModerationView> | null
  return vista?.reportsState === 'protected_hold' && Array.isArray(vista.removed)
    ? (vista as HubMyModerationView)
    : null
}

/** O caminho para a página dos avisos: só aparece quando há aviso, e diz quando há um novo. */
export function AvisosDaEquipe() {
  const [vista, setVista] = useState<HubMyModerationView | null>(null)
  useEffect(() => {
    let vivo = true
    apiGet<unknown>(AVISOS)
      .then((corpo) => {
        if (vivo) setVista(lerAvisos(corpo))
      })
      // Sem os avisos, o botão só não aparece.
      .catch(() => {})
    return () => {
      vivo = false
    }
  }, [])
  if (!vista || vista.removed.length === 0) return null
  return (
    <Link
      href="/mural-dos-criadores/avisos"
      prefetch={false}
      className="fx-botao fx-botao--ex fx-botao--branco relative min-h-13 px-5 text-lg"
    >
      <Bell className="size-5" strokeWidth={2.4} aria-hidden />
      Avisos da equipe
      {vista.unseen > 0 ? (
        <span className="rounded-full bg-(--sz-yellow) px-2.5 py-0.5 font-black text-(--sz-ink) text-base">
          {vista.unseen} {vista.unseen === 1 ? 'novo' : 'novos'}
        </span>
      ) : null}
    </Link>
  )
}

const VOLTOU = { icone: Check, fundo: '#dcf0e4', tinta: '#005639' } as const
const SAIU = { icone: Archive, fundo: '#fff3c4', tinta: '#5b3a00' } as const

export function seloDoAviso(aviso: Pick<Aviso, 'status' | 'jogo'>): Selo {
  if (aviso.status === 'visible')
    return { ...VOLTOU, rotulo: aviso.jogo ? 'Voltou ao Mural' : 'Voltou para a conversa' }
  return { ...SAIU, rotulo: aviso.jogo ? 'Saiu do Mural' : 'Saiu da conversa' }
}

/** O que a criança lê: a decisão da revisão vem antes do motivo de quando saiu. */
export function textoDoAviso(aviso: Aviso): { frase: string; recado: string | null } {
  if (aviso.appeal?.status === 'accepted' || aviso.status === 'visible')
    return {
      frase: 'A equipe olhou de novo e está tudo certo. Obrigado por esperar!',
      recado: aviso.appeal?.note ?? null,
    }
  if (aviso.appeal?.status === 'denied')
    return {
      frase: 'A equipe olhou de novo e decidiu deixar fora por enquanto.',
      recado: aviso.appeal.note ?? aviso.reason,
    }
  const quem = aviso.removedBy ? wallRemovedByPhrase(aviso.removedBy) : null
  return {
    frase: quem ?? (aviso.reason ? 'O recado da equipe:' : 'A equipe não escreveu o motivo.'),
    recado: aviso.reason,
  }
}

export function ExploradorAvisos({
  viewerId,
  voz,
  projetos,
}: {
  viewerId: string
  voz: boolean
  /** O projeto do Estúdio de cada jogo publicado (pelos pedidos), para o "Mudar o jogo". */
  projetos: Readonly<Record<string, string>>
}) {
  const [estado, setEstado] = useState<HubMyModerationView | 'lendo' | 'falhou'>('lendo')
  const [revendo, setRevendo] = useState<Aviso | null>(null)
  const ler = useCallback(async () => {
    try {
      const vista = lerAvisos(await apiGet<unknown>(AVISOS))
      setEstado(vista ?? 'falhou')
      if (vista?.unseen) apiSend(`${AVISOS}/seen`, 'POST').catch(() => {})
    } catch {
      setEstado('falhou')
    }
  }, [])
  useEffect(() => {
    void ler()
  }, [ler])

  return (
    <>
      <AltoDaPagina
        titulo="Avisos da equipe"
        fala={['Avisos da equipe.', 'Aqui a equipe conta o que mudou nos seus jogos e conversas.']}
        voltar={voltarPara('/mural-dos-criadores')}
      />
      {estado === 'lendo' ? (
        <p role="status" className="sr-only">
          Buscando os avisos
        </p>
      ) : estado === 'falhou' ? (
        <EstadoDaLista pose="thinking" titulo="Os avisos não vieram agora.">
          <button
            type="button"
            onClick={() => {
              setEstado('lendo')
              void ler()
            }}
            className="fx-botao fx-botao--ex"
            style={tom('rosa')}
          >
            <RotateCw className="size-6" strokeWidth={2.6} aria-hidden />
            Tentar de novo
          </button>
        </EstadoDaLista>
      ) : estado.removed.length === 0 ? (
        <EstadoDaLista
          pose="happy"
          titulo="Nenhum aviso por aqui."
          texto="Quando a equipe tiver um aviso, ele aparece nesta página."
        />
      ) : (
        <ul className="m-0 flex list-none flex-col gap-5 p-0">
          {estado.removed.map((aviso) => (
            <CartaoDoAviso
              key={`${aviso.targetType}:${aviso.targetId}`}
              aviso={aviso}
              projetoId={aviso.jogo ? (projetos[aviso.jogo.playId] ?? null) : null}
              onRever={() => setRevendo(aviso)}
            />
          ))}
        </ul>
      )}
      {revendo ? (
        <JanelaDaRevisao
          aviso={revendo}
          viewerId={viewerId}
          voz={voz}
          onFechar={() => setRevendo(null)}
          onPedido={() => {
            setRevendo(null)
            void ler()
          }}
        />
      ) : null}
    </>
  )
}

function CartaoDoAviso({
  aviso,
  projetoId,
  onRever,
}: {
  aviso: Aviso
  projetoId: string | null
  onRever: () => void
}) {
  const selo = seloDoAviso(aviso)
  const { frase, recado } = textoDoAviso(aviso)
  const olhando = aviso.appeal?.status === 'open'
  const fora = aviso.status !== 'visible'
  return (
    <li className="fx-carta-plana flex flex-col gap-3.5 p-3.5 md:pr-5" data-aviso={aviso.status}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        {aviso.jogo ? (
          <CapaDoJogo capa={aviso.jogo.capa} className="aspect-[7/5] w-36" />
        ) : (
          <Ladrilho icone={MessageCircle} cor="criar" className="size-16 rounded-[1.25rem]" />
        )}
        <div className="flex min-w-0 flex-[1_1_12rem] flex-col items-start gap-2">
          <h2 className="sz-display m-0 line-clamp-3 text-2xl leading-tight [overflow-wrap:anywhere]">
            {aviso.excerpt}
          </h2>
          <SeloDeEstado selo={selo} />
        </div>
        <OuvirRedondo textos={[selo.rotulo, frase]} />
        {fora && aviso.jogo && projetoId ? (
          <Link
            href={estudioDoProjeto(projetoId)}
            prefetch={false}
            className="fx-botao fx-botao--ex min-h-13 px-5 text-lg"
            style={tom('estudio')}
          >
            <Pencil className="size-5" strokeWidth={2.6} aria-hidden />
            Mudar o jogo
          </Link>
        ) : null}
        {fora && aviso.canAppeal ? (
          <button
            type="button"
            onClick={onRever}
            className="fx-botao fx-botao--ex fx-botao--branco min-h-13 px-5 text-lg"
          >
            <Eye className="size-5" strokeWidth={2.6} aria-hidden />
            Pedir para olhar de novo
          </button>
        ) : null}
        {!fora && aviso.jogo ? (
          <Link
            href={jogoNoMural(aviso.jogo.playId)}
            prefetch={false}
            className="fx-botao fx-botao--ex fx-botao--branco min-h-13 px-5 text-lg"
          >
            <Pointer className="size-5" strokeWidth={2.6} aria-hidden />
            Ver no Mural
          </Link>
        ) : null}
      </div>
      <div className="flex items-center gap-3 rounded-[1.125rem] bg-[#eff3f9] px-4 py-3.5">
        <p className="m-0 min-w-0 flex-1 font-extrabold text-xl leading-snug [overflow-wrap:anywhere]">
          {recado ? (
            <>
              <span className="block text-(--sz-ink-muted) text-base">{frase}</span>
              {recado}
            </>
          ) : (
            frase
          )}
        </p>
        {recado ? <OuvirTexto texto={recado} rotulo="Ouvir o recado" /> : null}
      </div>
      {olhando ? (
        <SeloDeEstado
          selo={{
            rotulo: 'A equipe está olhando',
            icone: Clock,
            fundo: '#e2ebff',
            tinta: '#1343b8',
          }}
        />
      ) : null}
    </li>
  )
}

const RAZOES = [
  { valor: 'mudei', rotulo: 'Já mudei o que pediram', icone: Pencil, cor: 'estudio' },
  { valor: 'duvida', rotulo: 'Não entendi o motivo', icone: CircleHelp, cor: 'criar' },
] as const
type Razao = (typeof RAZOES)[number]['valor']

const REVER = 'Pedir para a equipe olhar de novo?'

function JanelaDaRevisao({
  aviso,
  viewerId,
  voz,
  onFechar,
  onPedido,
}: {
  aviso: Aviso
  viewerId: string
  voz: boolean
  onFechar: () => void
  onPedido: () => void
}) {
  const [razao, setRazao] = useState<Razao | null>(null)
  const [conto, setConto] = useState('')
  const [falando, setFalando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const texto = aviso.jogo
    ? 'Conte por que você acha que o jogo pode voltar.'
    : 'Conte por que você acha que a mensagem pode voltar.'
  async function pedir() {
    if (!razao || enviando || falando) return
    setEnviando(true)
    setErro(null)
    const rotulo = RAZOES.find((item) => item.valor === razao)?.rotulo ?? ''
    try {
      await apiSend(
        `/api/hub/${aviso.targetType === 'thread' ? 'threads' : 'comments'}/${encodeURIComponent(aviso.targetId)}/appeal`,
        'POST',
        { message: conto.trim() ? `${rotulo}. ${conto.trim()}` : rotulo },
      )
      onPedido()
    } catch (causa) {
      if ((causa as ApiError).code === 'APPEAL_EXISTS') {
        onPedido()
        return
      }
      setErro('Não deu para pedir agora. Tente de novo.')
      setEnviando(false)
    }
  }
  return (
    <JanelaConvivio
      titulo={REVER}
      texto={texto}
      ouvir={[REVER, texto, ...RAZOES.map((item) => item.rotulo)]}
      onFechar={onFechar}
      largura="max-w-[45rem]"
      {...(aviso.jogo
        ? {
            figura: (
              <CapaDoJogo
                capa={aviso.jogo.capa}
                className="aspect-[4/3] w-28 rounded-3xl md:w-40"
              />
            ),
          }
        : { icone: Eye, cor: 'criar' as const })}
    >
      <div className="cv-rosa">
        <OpcoesComFigura legenda={REVER} opcoes={RAZOES} valor={razao} onEscolher={setRazao} />
      </div>
      <CaixaComFala
        id="convivio-revisao"
        rotulo="Conte do seu jeito, se quiser"
        rotuloVisivel
        valor={conto}
        onMudar={setConto}
        onOcupado={setFalando}
        viewerId={viewerId}
        voz={voz}
        paraEquipe
        maximo={900}
      />
      {erro ? <ErroDaPeca>{erro}</ErroDaPeca> : null}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => void pedir()}
          disabled={!razao || enviando || falando}
          className="fx-botao fx-botao--ex flex-[1_1_12rem] disabled:opacity-50"
          style={tom('rosa')}
        >
          <Send className="size-6" strokeWidth={2.4} aria-hidden />
          {enviando ? 'Pedindo' : 'Pedir'}
        </button>
        <button
          type="button"
          onClick={onFechar}
          disabled={enviando}
          className="fx-botao fx-botao--ex fx-botao--branco"
        >
          Agora não
        </button>
      </div>
    </JanelaConvivio>
  )
}
