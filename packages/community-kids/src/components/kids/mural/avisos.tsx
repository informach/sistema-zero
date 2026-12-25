'use client'

import { wallRemovedByPhrase } from '@sistemazero/core/institutions'
import {
  AvisoDeFalha,
  Botao,
  Contagem,
  Escolhas,
  Janela,
  Lista,
  Recado,
  Selo,
} from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import {
  Archive,
  ArrowLeft,
  Check,
  CircleHelp,
  Gamepad2,
  Image,
  Megaphone,
  MessageCircle,
  Pencil,
  RefreshCw,
  Send,
} from 'lucide-react'
import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { type ApiError, apiGet, apiSend } from '@/lib/api'
import type { HubMyModerationView } from '@/lib/types'
import { CampoComFala } from '../convivio/campo-com-fala'
import { motivoDoAviso } from '../convivio/incomodou'
import { SeloDaEquipe } from '../convivio/mensagem'
import { OuvirTexto } from '../convivio/quem-fez'
import { AltoDaPagina } from '../moldura/alto-da-pagina'
import { Familia } from '../moldura/familia'
import { NaoAbriu } from '../moldura/nao-abriu'
import { voltarPara } from '../nav'
import { estudioDoProjeto, jogoNoMural, MURAL } from './enderecos'
import { LinhaDoJogo } from './linha'

/**
 * "Avisos da equipe" da Faísca e do Explorador: o que saiu do Mural ou do Clube, o motivo, o que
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

/** O caminho para a página dos avisos: só aparece quando há aviso, e conta os novos. */
export function AvisosDaEquipe() {
  const [vista, setVista] = useState<HubMyModerationView | null>(null)
  useEffect(() => {
    let vivo = true
    apiGet<unknown>(AVISOS)
      .then((corpo) => vivo && setVista(lerAvisos(corpo)))
      // Sem os avisos, o botão só não aparece.
      .catch(() => undefined)
    return () => {
      vivo = false
    }
  }, [])
  if (!vista || vista.removed.length === 0) return null
  const { unseen } = vista
  return (
    <Botao como={Link} papel="outro" icone={Megaphone} href={`${MURAL}/avisos`} prefetch={false}>
      Avisos da equipe
      <Contagem quantos={unseen} />
      {unseen > 0 ? (
        <span className="sr-only">, {unseen === 1 ? '1 novo' : `${unseen} novos`}</span>
      ) : null}
    </Botao>
  )
}

function dizerOEstado({ status, jogo, appeal }: Pick<Aviso, 'status' | 'jogo' | 'appeal'>) {
  if (status === 'visible') return jogo ? 'Voltou ao Mural' : 'Voltou para a conversa'
  if (appeal?.status === 'open') return 'A equipe está olhando'
  return jogo ? 'Saiu do Mural' : 'Saiu da conversa'
}

function SeloDoAviso({ aviso }: { aviso: Aviso }) {
  if (aviso.status !== 'visible' && aviso.appeal?.status === 'open') return <SeloDaEquipe />
  const voltou = aviso.status === 'visible'
  return (
    <Selo tipo={voltou ? 'feito' : 'premio'} icone={voltou ? Check : Archive}>
      {dizerOEstado(aviso)}
    </Selo>
  )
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

export function PaginaDosAvisos({
  viewerId,
  voz,
  projetos,
}: {
  viewerId: string
  voz: boolean
  /** O projeto do Estúdio de cada jogo publicado, pelos pedidos: é o que o "Mudar o jogo" abre. */
  projetos: Readonly<Record<string, string>>
}) {
  const [estado, setEstado] = useState<HubMyModerationView | 'lendo' | 'falhou'>('lendo')
  const [revendo, setRevendo] = useState<Aviso | null>(null)
  const ler = useCallback(async () => {
    try {
      const vista = lerAvisos(await apiGet<unknown>(AVISOS))
      setEstado(vista ?? 'falhou')
      if (vista?.unseen) apiSend(`${AVISOS}/seen`, 'POST').catch(() => undefined)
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
        voltar={voltarPara(MURAL)}
      />
      {estado === 'lendo' ? (
        <p role="status" className="sr-only">
          Buscando os avisos
        </p>
      ) : estado === 'falhou' ? (
        <NaoAbriu
          daPagina
          titulo="Os avisos não vieram agora"
          frase="Eles continuam guardados."
          tentarDeNovo={() => {
            setEstado('lendo')
            void ler()
          }}
        />
      ) : estado.removed.length === 0 ? (
        <SemAvisos />
      ) : (
        <Lista>
          {estado.removed.map((aviso) => (
            <LinhaDoAviso
              key={`${aviso.targetType}:${aviso.targetId}`}
              aviso={aviso}
              projetoId={aviso.jogo ? (projetos[aviso.jogo.playId] ?? null) : null}
              onRever={() => setRevendo(aviso)}
            />
          ))}
        </Lista>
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

function SemAvisos() {
  const titulo = 'Nenhum aviso por aqui'
  const frase = 'Quando a equipe tiver um aviso, ele aparece nesta página.'
  return (
    <Recado
      daPagina
      titulo={titulo}
      figura={<Familia arte="recado" faixa={null} />}
      ouvir={[`${titulo}.`, frase]}
      acoes={
        <Botao como={Link} papel="seguir" icone={ArrowLeft} grande href={MURAL} prefetch={false}>
          Voltar para o Mural
        </Botao>
      }
    >
      {frase}
    </Recado>
  )
}

function LinhaDoAviso({
  aviso,
  projetoId,
  onRever,
}: {
  aviso: Aviso
  projetoId: string | null
  onRever: () => void
}) {
  const { frase, recado } = textoDoAviso(aviso)
  const dito = `${dizerOEstado(aviso)}.`
  const fora = aviso.status !== 'visible'
  const { jogo } = aviso
  return (
    <LinhaDoJogo
      data-aviso={aviso.status}
      capa={jogo?.capa ?? null}
      icone={jogo ? Gamepad2 : MessageCircle}
      nome={aviso.excerpt}
      selo={<SeloDoAviso aviso={aviso} />}
      ouvir={
        recado ? (
          <OuvirTexto texto={`${dito} ${frase} ${recado}`} rotulo="Ouvir o aviso" />
        ) : (
          <ZappyOuvirButton textos={[dito, frase]} rotulo="Ouvir o aviso" compacto />
        )
      }
      recado={
        <p className="kz-apoio m-0 [overflow-wrap:anywhere]">
          {recado ? <b className="block text-(--sz-ink)">{frase}</b> : frase}
          {recado}
        </p>
      }
      acoes={
        fora ? (
          <>
            {jogo && projetoId ? (
              <Botao
                como={Link}
                papel="seguir"
                icone={Pencil}
                href={estudioDoProjeto(projetoId)}
                prefetch={false}
              >
                Mudar o jogo
              </Botao>
            ) : null}
            {aviso.canAppeal ? (
              <Botao papel="outro" icone={RefreshCw} onClick={onRever}>
                Pedir para olhar de novo
              </Botao>
            ) : null}
          </>
        ) : jogo ? (
          <Botao
            como={Link}
            papel="outro"
            icone={Image}
            href={jogoNoMural(jogo.playId)}
            prefetch={false}
          >
            Ver no Mural
          </Botao>
        ) : null
      }
    />
  )
}

const RAZOES = [
  { id: 'mudei', texto: 'Já mudei o que pediram', figura: { icone: Pencil, cor: 'azul' } },
  { id: 'duvida', texto: 'Não entendi o motivo', figura: { icone: CircleHelp, cor: 'roxo' } },
] as const
type Razao = (typeof RAZOES)[number]['id']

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
  const [falhou, setFalhou] = useState(false)
  const titulo = 'Pedir para a equipe olhar de novo?'
  const frase = `Conte por que você acha que ${aviso.jogo ? 'o jogo' : 'a mensagem'} pode voltar.`
  const escolhida = RAZOES.find(({ id }) => id === razao)

  async function pedir() {
    if (!escolhida || enviando || falando) return
    setEnviando(true)
    setFalhou(false)
    const alvo = aviso.targetType === 'thread' ? 'threads' : 'comments'
    try {
      await apiSend(`/api/hub/${alvo}/${encodeURIComponent(aviso.targetId)}/appeal`, 'POST', {
        message: motivoDoAviso(escolhida.texto, conto),
      })
    } catch (causa) {
      // O pedido de antes já chegou: para a criança, ele está feito.
      if ((causa as ApiError).code !== 'APPEAL_EXISTS') {
        setFalhou(true)
        setEnviando(false)
        return
      }
    }
    onPedido()
  }

  return (
    <Janela
      aEsquerda
      titulo={titulo}
      frase={frase}
      ouvir={[titulo, frase, ...RAZOES.map(({ texto }) => texto)]}
      onFechar={onFechar}
      presa={enviando}
      acoes={(fechar) => (
        <>
          <Botao
            papel={falhou ? 'denovo' : 'terminar'}
            icone={falhou ? undefined : Send}
            disabled={!escolhida || falando}
            ocupado={enviando && 'Pedindo'}
            onClick={() => void pedir()}
          >
            {falhou ? 'Tentar de novo' : 'Pedir'}
          </Botao>
          <Botao papel="outro" disabled={enviando} onClick={fechar}>
            Agora não
          </Botao>
        </>
      )}
    >
      {falhou ? (
        <AvisoDeFalha>Não deu para pedir agora. O que você contou continua aqui.</AvisoDeFalha>
      ) : null}
      <Escolhas
        rotulo={titulo}
        opcoes={RAZOES}
        escolhidas={razao ? [razao] : []}
        onEscolher={setRazao}
        emLinha
        className="w-full"
      />
      <CampoComFala
        rotulo="Conte do seu jeito, se quiser"
        linhas={2}
        valor={conto}
        onMudar={setConto}
        onOcupado={setFalando}
        viewerId={viewerId}
        voz={voz}
        paraEquipe
      />
    </Janela>
  )
}
