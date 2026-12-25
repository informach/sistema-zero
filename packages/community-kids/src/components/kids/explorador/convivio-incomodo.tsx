'use client'

import {
  Copy,
  Eye,
  Frown,
  Heart,
  Lock,
  MessageCircle,
  Play,
  Send,
  Shield,
  Undo2,
  UserRound,
} from 'lucide-react'
import { type ReactNode, useState } from 'react'
import { KidsMascot } from '@/components/kids/mascot'
import type { RemixLock } from '@/lib/remix-lock'
import { ChamarAdulto } from '../moldura/chamar-adulto'
import {
  CaixaComFala,
  CapaDoJogo,
  ErroDaPeca,
  JanelaConvivio,
  OpcoesComFigura,
} from './convivio-pecas'
import { Ladrilho, tom } from './pagina'

/** As janelas que saem de um jogo ou de uma mensagem: avisar a equipe e fazer a minha versão. */

const MOTIVOS = [
  { valor: 'ruim', rotulo: 'Falou de um jeito ruim', icone: Frown, cor: 'espaco' },
  { valor: 'dados', rotulo: 'Mostra dados de alguém', icone: UserRound, cor: 'estudio' },
  { valor: 'medo', rotulo: 'Me deu medo', icone: Eye, cor: 'criar' },
  { valor: 'outra', rotulo: 'É outra coisa', icone: MessageCircle, cor: 'aprender' },
] as const
type Motivo = (typeof MOTIVOS)[number]['valor']

/** O motivo que a equipe lê: a opção tocada e, se houver, o que a criança contou. */
export function motivoDoAviso(motivo: Motivo, conto: string): string {
  const rotulo = MOTIVOS.find((item) => item.valor === motivo)?.rotulo ?? ''
  const texto = conto.trim()
  return (texto ? `${rotulo}. ${texto}` : rotulo).slice(0, 1000)
}

const PERGUNTA = 'O que incomodou você?'
const OBRIGADO = 'Obrigado por avisar.'
const OBRIGADO_TEXTO =
  'Um adulto da equipe vai olhar. Se você ficou triste ou com medo, conte para alguém da sua família também.'

export function JanelaIncomodou({
  lugar,
  foi,
  ocupado,
  travado,
  erro,
  viewerId,
  voz,
  onEnviar,
  onFechar,
}: {
  lugar: 'jogo' | 'conversa'
  /** O aviso já chegou: a tela de obrigado. */
  foi: boolean
  ocupado: boolean
  /** Depois da primeira tentativa o motivo não muda mais (a nova tentativa é o mesmo aviso). */
  travado: boolean
  erro: string | null
  viewerId: string
  voz: boolean
  onEnviar: (motivo: string) => void
  onFechar: () => void
}) {
  const [motivo, setMotivo] = useState<Motivo | null>(null)
  const [conto, setConto] = useState('')
  const [falando, setFalando] = useState(false)
  if (foi)
    return (
      <JanelaConvivio
        key="foi"
        titulo={OBRIGADO}
        texto={<span role="status">{OBRIGADO_TEXTO}</span>}
        ouvir={[OBRIGADO, OBRIGADO_TEXTO]}
        onFechar={onFechar}
        largura="max-w-[45rem]"
        figura={<KidsMascot expression="speaking" className="size-24 md:size-32" />}
      >
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onFechar}
            className="fx-botao fx-botao--ex flex-[1_1_14rem]"
            style={tom('rosa')}
          >
            <Undo2 className="size-6" strokeWidth={2.6} aria-hidden />
            {lugar === 'jogo' ? 'Voltar para o Mural' : 'Voltar para o Clube'}
          </button>
          <ChamarAdulto />
        </div>
      </JanelaConvivio>
    )
  const explicacao =
    lugar === 'jogo'
      ? 'Só a equipe de proteção lê. Quem fez o jogo não fica sabendo que foi você.'
      : 'Só a equipe de proteção lê. Quem escreveu não fica sabendo que foi você.'
  return (
    <JanelaConvivio
      key="contar"
      titulo={PERGUNTA}
      texto={explicacao}
      ouvir={[PERGUNTA, explicacao, ...MOTIVOS.map((item) => item.rotulo)]}
      icone={Shield}
      cor="rosa"
      onFechar={onFechar}
    >
      <div className="cv-rosa">
        <OpcoesComFigura
          legenda={PERGUNTA}
          opcoes={MOTIVOS}
          valor={motivo}
          onEscolher={setMotivo}
          disabled={travado}
        />
      </div>
      <CaixaComFala
        id="convivio-incomodo"
        rotulo="Conte do seu jeito, se quiser"
        rotuloVisivel
        valor={conto}
        onMudar={setConto}
        onOcupado={setFalando}
        viewerId={viewerId}
        voz={voz}
        maximo={900}
        disabled={travado}
      />
      {erro ? <ErroDaPeca>{erro}</ErroDaPeca> : null}
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          disabled={!motivo || ocupado || falando}
          onClick={() => motivo && onEnviar(motivoDoAviso(motivo, conto))}
          className="fx-botao fx-botao--ex flex-[1_1_14rem] disabled:opacity-50"
          style={tom('rosa')}
        >
          <Send className="size-6" strokeWidth={2.4} aria-hidden />
          {ocupado ? 'Avisando' : erro ? 'Tentar de novo' : 'Avisar a equipe'}
        </button>
        <ChamarAdulto />
      </div>
    </JanelaConvivio>
  )
}

function Arte({ capa }: { capa: string | null }) {
  return <CapaDoJogo capa={capa} className="aspect-[4/3] w-32 rounded-3xl md:w-52" />
}

/** "Fazer a sua versão?": a cópia vai para o Estúdio e o nome de quem fez continua junto. */
export function JanelaDaVersao({
  titulo,
  autor,
  capa,
  fazendo,
  onFazer,
  onFechar,
}: {
  titulo: string
  autor: string | null
  capa: string | null
  fazendo: boolean
  onFazer: () => void
  onFechar: () => void
}) {
  const quem = autor ?? 'quem fez'
  return (
    <JanelaConvivio
      titulo="Fazer a sua versão?"
      texto={
        <>
          Você ganha uma cópia de “{titulo}” para mudar. O jogo de {quem} continua igual.
        </>
      }
      ouvir={[
        'Fazer a sua versão?',
        'Você ganha uma cópia para mudar. O jogo de quem fez continua igual.',
      ]}
      onFechar={onFechar}
      largura="max-w-[45rem]"
      figura={<Arte capa={capa} />}
    >
      <div className="flex items-center gap-4 rounded-3xl bg-[#eff3f9] p-4">
        <Ladrilho icone={Heart} cor="rosa" className="size-14 rounded-[1.125rem]" />
        <p className="m-0 min-w-0">
          <b className="block font-black text-xl">
            {autor ? `O nome de ${autor} aparece junto` : 'O nome de quem fez aparece junto'}
          </b>
          <span className="font-bold text-(--sz-ink-muted) text-lg">
            Assim todo mundo sabe de onde veio a ideia
          </span>
        </p>
      </div>
      <Botoes>
        <button
          type="button"
          disabled={fazendo}
          onClick={onFazer}
          className="fx-botao fx-botao--ex flex-[1_1_14rem] disabled:opacity-60"
          style={tom('estudio')}
        >
          <Copy className="size-6" strokeWidth={2.4} aria-hidden />
          {fazendo ? 'Fazendo a cópia' : 'Fazer a minha versão'}
        </button>
        <button
          type="button"
          onClick={onFechar}
          disabled={fazendo}
          className="fx-botao fx-botao--ex fx-botao--branco"
        >
          Agora não
        </button>
      </Botoes>
    </JanelaConvivio>
  )
}

/** O jogo usa algo que ainda não chegou para a criança: ela pode jogar, a cópia espera. */
export function JanelaDaVersaoFechada({
  lock,
  playUrl,
  onFechar,
}: {
  lock: RemixLock
  playUrl: string
  onFechar: () => void
}) {
  const titulo = lock.bandName ? 'Este jogo usa código.' : 'Este jogo usa blocos novos.'
  const texto = lock.bandName
    ? `Mudar jogos com código chega na faixa ${lock.bandName}. Jogar, você já pode!`
    : 'Eles chegam nas suas trilhas. Jogar, você já pode!'
  return (
    <JanelaConvivio
      titulo={titulo}
      texto={texto}
      ouvir={[titulo, texto]}
      icone={Lock}
      cor="#2a3656"
      onFechar={onFechar}
      largura="max-w-[45rem]"
    >
      <Botoes>
        <a
          href={playUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="fx-botao fx-botao--ex flex-[1_1_12rem] text-(--sz-ink)"
          style={tom('ajuda')}
        >
          <Play className="size-6" strokeWidth={2.8} aria-hidden />
          Jogar
        </a>
        <button type="button" onClick={onFechar} className="fx-botao fx-botao--ex fx-botao--branco">
          Ver outros jogos
        </button>
      </Botoes>
    </JanelaConvivio>
  )
}

function Botoes({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap gap-3">{children}</div>
}
