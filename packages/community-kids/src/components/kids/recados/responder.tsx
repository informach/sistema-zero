'use client'

import { RESPOSTAS_DO_RECADO } from '@sistemazero/core/mural/frases'
import {
  AvisoDeFalha,
  Botao,
  Campo,
  Cartao,
  Escolhas,
  TituloDaParte,
} from '@sistemazero/member-shell/components/kids'
import { VoiceInputButton } from '@sistemazero/member-shell/components/voice-input/voice-input-button'
import { PendingLearningOperation } from '@sistemazero/member-shell/lib/pending-learning-operation'
import { refreshTeacherUnread } from '@sistemazero/member-shell/lib/teacher-unread'
import { Check, CircleHelp, Heart, Pencil, Play, Send, Smile } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { apiSend } from '@/lib/api'
import type { TeacherThreadView } from '@/lib/types'
import { comoOpcoes, type RespostaComFigura } from '../convivio/respostas'
import { useFaixa } from '../moldura/faixa'

const MAXIMO = 1000
const NAO_FOI = 'Não foi agora. A sua resposta continua aqui.'

/** O texto da resposta, a voz e o envio, iguais nas sete faixas. */
function useResposta(threadId: string, onRespondeu: (conversa: TeacherThreadView) => void) {
  const [texto, setTexto] = useState('')
  const [falado, setFalado] = useState(false)
  const [falando, setFalando] = useState(false)
  const [enviando, setEnviando] = useState<string | null>(null)
  const [falhou, setFalhou] = useState(false)
  const pendente = useRef(new PendingLearningOperation())

  /** Responde a verdade de ter ido: quem chama limpa o que é seu. */
  async function enviar(corpo: string, spoken = false): Promise<boolean> {
    const body = corpo.trim()
    if (!body || enviando !== null || falando) return false
    setEnviando(body)
    setFalhou(false)
    // A mesma resposta repete a mesma operação: o servidor não duplica a mensagem.
    const operacao = pendente.current.capture(`conversation:${threadId}`, { body, spoken })
    try {
      const nova = await apiSend<TeacherThreadView>(
        `/api/members/teacher-threads/${threadId}/messages`,
        'POST',
        { id: operacao.operationId, body, spoken },
      )
      pendente.current.confirmed(operacao.operationId)
      onRespondeu(nova)
      refreshTeacherUnread()
      return true
    } catch {
      setFalhou(true)
      return false
    } finally {
      setEnviando(null)
    }
  }

  return {
    texto,
    falado,
    falando,
    enviando,
    falhou,
    enviar,
    setFalando,
    falou: () => setFalado(true),
    escrever(novo: string) {
      setTexto(novo)
      if (!novo.trim()) setFalado(false)
    },
    limpar() {
      setTexto('')
      setFalado(false)
    },
  }
}
type Resposta = ReturnType<typeof useResposta>

interface DaResposta {
  resposta: Resposta
  viewerId: string
  voz: boolean
}

export function Responder({
  threadId,
  viewerId,
  voz,
  onRespondeu,
}: {
  threadId: string
  viewerId: string
  voz: boolean
  onRespondeu: (conversa: TeacherThreadView) => void
}) {
  const id = useId()
  const faixa = useFaixa()
  const resposta = useResposta(threadId, onRespondeu)
  const faisca = faixa === 'faisca'
  const titulo = faisca ? 'Quer responder?' : 'Responder'
  const partes = { resposta, viewerId, voz }
  return (
    <Cartao
      como="section"
      aria-labelledby={id}
      className="flex flex-col gap-[calc(var(--fx-vao)*.6)]"
    >
      <TituloDaParte
        id={id}
        ouvir={
          faisca
            ? [titulo, ...DA_FAISCA.map(({ texto }) => texto)]
            : faixa === 'explorador'
              ? [`${titulo}.`, ...RESPOSTAS_DO_RECADO]
              : null
        }
      >
        {titulo}
      </TituloDaParte>
      {faisca ? (
        <ComFiguras {...partes} />
      ) : faixa === 'explorador' ? (
        <ComFrases {...partes} />
      ) : (
        <Aberta {...partes} />
      )}
    </Cartao>
  )
}

const DA_FAISCA: readonly RespostaComFigura[] = [
  { id: 'obrigado', texto: 'Obrigado!', icone: Heart, cor: 'rosa' },
  { id: 'legal', texto: 'Que legal!', icone: Smile, cor: 'laranja' },
  { id: 'duvida', texto: 'Tenho uma dúvida', icone: CircleHelp, cor: 'azul' },
]

/** A Faísca: uma figura, a própria voz ou as duas. Nada precisa ser escrito. */
function ComFiguras({ resposta, viewerId, voz }: DaResposta) {
  const id = useId()
  const [figura, setFigura] = useState<string | null>(null)
  const { texto, enviando, falando } = resposta
  const tocada = DA_FAISCA.find((item) => item.id === figura)?.texto
  const corpo = [tocada, texto.trim()].filter(Boolean).join(' ')
  return (
    <>
      <Escolhas
        rotulo="Respostas prontas"
        className="kz-ajuda__figuras"
        opcoes={comoOpcoes(DA_FAISCA)}
        escolhidas={figura ? [figura] : []}
        onEscolher={(nova) => setFigura((atual) => (atual === nova ? null : nova))}
        desligada={enviando !== null}
      />
      {/* O que ela falou aparece escrito, para um adulto conferir. */}
      {texto ? <CaixaDaResposta id={id} resposta={resposta} /> : null}
      {resposta.falhou && !texto ? (
        <AvisoDeFalha>Não foi agora. A sua resposta continua aqui.</AvisoDeFalha>
      ) : null}
      <div className="flex flex-wrap items-start justify-center gap-3">
        {voz ? (
          <Microfone
            id={id}
            resposta={resposta}
            viewerId={viewerId}
            label="Responder falando"
            destaque
          />
        ) : null}
        <BotaoEnviar
          resposta={resposta}
          desligado={!corpo || falando}
          onEnviar={async () => {
            if (!(await resposta.enviar(corpo, resposta.falado))) return
            resposta.limpar()
            setFigura(null)
          }}
        />
      </div>
    </>
  )
}

const DESENHO_DA_FRASE = [Play, Check, CircleHelp] as const

/** O Explorador: uma frase pronta já vai no toque; falar e escrever ficam embaixo. */
function ComFrases({ resposta, viewerId, voz }: DaResposta) {
  const id = useId()
  const [escrevendo, setEscrevendo] = useState(false)
  const { texto, enviando, falando } = resposta
  const aberta = escrevendo || texto.trim() !== ''
  function escrever() {
    setEscrevendo(true)
    requestAnimationFrame(() => document.getElementById(id)?.focus())
  }
  return (
    <>
      <fieldset
        aria-label="Respostas prontas"
        className="m-0 grid gap-3 border-0 p-0 sm:grid-cols-3"
      >
        {RESPOSTAS_DO_RECADO.map((frase, i) => (
          <Botao
            key={frase}
            papel="outro"
            icone={DESENHO_DA_FRASE[i]}
            disabled={enviando !== null || falando}
            ocupado={enviando === frase && 'Enviando'}
            onClick={() => void resposta.enviar(frase)}
          >
            {frase}
          </Botao>
        ))}
      </fieldset>
      {aberta ? <CaixaDaResposta id={id} resposta={resposta} exemplo="Escreva aqui" /> : null}
      {resposta.falhou && !aberta ? (
        <AvisoDeFalha>Não foi agora. Toque de novo.</AvisoDeFalha>
      ) : null}
      <div className="flex flex-wrap items-start gap-3">
        {voz ? <Microfone id={id} resposta={resposta} viewerId={viewerId} /> : null}
        {aberta ? (
          <BotaoEnviar
            resposta={resposta}
            desligado={!texto.trim() || falando}
            onEnviar={async () => {
              if (!(await resposta.enviar(texto, resposta.falado))) return
              resposta.limpar()
              setEscrevendo(false)
            }}
          />
        ) : (
          <Botao papel="outro" icone={Pencil} onClick={escrever}>
            Escrever
          </Botao>
        )}
      </div>
    </>
  )
}

/** Do Construtor em diante: o lugar de escrever já aberto, com o microfone ao lado. */
function Aberta({ resposta, viewerId, voz }: DaResposta) {
  const id = useId()
  const { texto, falando } = resposta
  return (
    <>
      <CaixaDaResposta
        id={id}
        resposta={resposta}
        exemplo={voz ? 'Escreva ou fale uma resposta' : 'Escreva uma resposta'}
      />
      <div className="flex flex-wrap items-start justify-between gap-3">
        {voz ? <Microfone id={id} resposta={resposta} viewerId={viewerId} /> : null}
        <BotaoEnviar
          resposta={resposta}
          desligado={!texto.trim() || falando}
          onEnviar={async () => {
            if (await resposta.enviar(texto, resposta.falado)) resposta.limpar()
          }}
        />
      </div>
    </>
  )
}

function CaixaDaResposta({
  id,
  resposta,
  exemplo,
}: {
  id: string
  resposta: Resposta
  exemplo?: string
}) {
  return (
    <>
      {resposta.falhou ? <AvisoDeFalha>{NAO_FOI}</AvisoDeFalha> : null}
      <Campo
        className="w-full"
        id={id}
        rotulo={<span className="sr-only">Resposta para a equipe</span>}
        placeholder={exemplo}
        linhas={3}
        maxLength={MAXIMO}
        value={resposta.texto}
        readOnly={resposta.enviando !== null}
        onChange={(evento) => resposta.escrever(evento.currentTarget.value)}
      />
    </>
  )
}

function Microfone({
  id,
  resposta,
  viewerId,
  ...aparencia
}: {
  id: string
  resposta: Resposta
  viewerId: string
  label?: string
  destaque?: boolean
}) {
  return (
    <VoiceInputButton
      teamMessage
      viewerId={viewerId}
      value={resposta.texto}
      maxLength={MAXIMO}
      onChange={resposta.escrever}
      onSpoken={resposta.falou}
      onBusyChange={resposta.setFalando}
      textareaId={id}
      disabled={resposta.enviando !== null}
      {...aparencia}
    />
  )
}

function BotaoEnviar({
  resposta,
  desligado,
  onEnviar,
}: {
  resposta: Resposta
  desligado: boolean
  onEnviar: () => Promise<void>
}) {
  const { falhou, enviando } = resposta
  return (
    <Botao
      papel={falhou ? 'denovo' : 'terminar'}
      icone={falhou ? undefined : Send}
      className="ms-auto"
      disabled={desligado}
      ocupado={enviando !== null && 'Enviando'}
      onClick={() => void onEnviar()}
    >
      {falhou ? 'Tentar de novo' : 'Enviar'}
    </Botao>
  )
}
