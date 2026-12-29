'use client'

import { FRASES_DO_CLUBE } from '@sistemazero/core/mural/frases'
import {
  AvisoDeFalha,
  Botao,
  Cartao,
  Escolhas,
  quandoFoi,
  Recado,
  TituloDaParte,
} from '@sistemazero/member-shell/components/kids'
import { CircleHelp, Gamepad2, Heart, MessagesSquare, Send, Shield, ThumbsUp } from 'lucide-react'
import { useState } from 'react'
import type { HubThreadView } from '@/lib/types'
import { CampoComFala } from '../convivio/campo-com-fala'
import { Escrever } from '../convivio/escrever'
import { JogoJunto } from '../convivio/jogo-junto'
import { MensagemDaConversa, MensagensDaConversa, semMarcas } from '../convivio/mensagem'
import type { Enviado, EstadoDoEspaco, MensagemNova } from '../convivio/tipos'
import { AltoDaPagina } from '../moldura/alto-da-pagina'
import { useCrianca } from '../moldura/faixa'
import { authorText } from '../space-author'

const FIGURAS = [
  { icone: Heart, cor: 'rosa' },
  { icone: CircleHelp, cor: 'azul' },
  { icone: ThumbsUp, cor: 'verde' },
] as const

/** "hoje", "há 3 dias" ou "em 6 de agosto". */
function quandoComecou(createdAt: string) {
  const dito = quandoFoi(createdAt)
  return /^\d/.test(dito) ? `em ${dito}` : dito
}

/** Uma conversa do Clube: as mensagens e, embaixo, como responder. */
export function ConversaDoClube({
  estado,
  thread,
  voz,
  onResponder,
}: {
  estado: EstadoDoEspaco
  thread: HubThreadView
  voz: boolean
  onResponder: (mensagem: MensagemNova) => Promise<Enviado>
}) {
  const { context, discussion } = estado
  const { viewerId } = context
  const crianca = useCrianca()
  const corpoIgualAoTitulo = semMarcas(thread.body) === semMarcas(thread.title)
  return (
    <>
      <AltoDaPagina
        titulo={thread.title}
        frase={`${authorText(thread, viewerId)} começou esta conversa ${quandoComecou(thread.createdAt)}.`}
        fala={['Uma conversa do Clube.', 'Toque no Ouvir de cada mensagem para escutar.']}
        voltar={{ label: 'Voltar para o Clube', onClick: discussion.onBackFromThread }}
        levaOFoco
      />
      <Cartao className="flex flex-col gap-(--fx-vao) p-[calc(var(--fx-vao)*.8)]">
        <MensagensDaConversa discussion={discussion} viewerId={viewerId}>
          {thread.body.trim() || thread.jogo ? (
            <MensagemDaConversa
              mensagem={thread}
              texto={corpoIgualAoTitulo ? thread.title : thread.body}
              viewerId={viewerId}
              alvo="threads"
              onReagir={discussion.onReact}
              onIncomodou={() => discussion.onReport('threads', thread.id)}
            />
          ) : null}
        </MensagensDaConversa>
      </Cartao>
      {thread.isLocked ? (
        <Terminou onVoltar={discussion.onBackFromThread} />
      ) : discussion.canReply ? (
        <Cartao
          como="section"
          aria-labelledby="clube-responder"
          className="flex flex-col gap-[calc(var(--fx-vao)*.6)] p-[calc(var(--fx-vao)*.8)]"
        >
          <TituloDaParte
            id="clube-responder"
            ouvir={crianca ? ['Responder.', ...FRASES_DO_CLUBE] : null}
          >
            Responder
          </TituloDaParte>
          {crianca ? (
            <RespostaDaCrianca estado={estado} voz={voz} onResponder={onResponder} />
          ) : (
            <Escrever
              rotulo="Sua resposta"
              soLeitor
              exemplo="Escreva a sua resposta"
              enviar="Responder"
              onEnviar={onResponder}
            />
          )}
        </Cartao>
      ) : (
        <Cartao className="text-center font-extrabold">
          {!context.space.canInteract
            ? 'Aqui você pode ler as conversas.'
            : crianca
              ? 'Aqui só a equipe escreve.'
              : 'Aqui só a equipe escreve. Você pode reagir!'}
        </Cartao>
      )}
      {thread.authorId === viewerId ? null : (
        <Botao
          papel="outro"
          icone={Shield}
          className="self-center"
          onClick={() => discussion.onReport('threads', thread.id)}
        >
          Algo me incomodou
        </Botao>
      )}
    </>
  )
}

function Terminou({ onVoltar }: { onVoltar: () => void }) {
  const crianca = useCrianca()
  const titulo = crianca
    ? 'Esta conversa já terminou'
    : 'Esta conversa está fechada para novas respostas'
  const frase = 'Você ainda pode ler tudo.'
  return (
    <Recado
      titulo={titulo}
      pose="happy"
      ouvir={[`${titulo}.`, frase]}
      acoes={
        <Botao papel="seguir" icone={MessagesSquare} onClick={onVoltar}>
          Ver outras conversas
        </Botao>
      }
    >
      {frase}
    </Recado>
  )
}

/** Sem precisar digitar: uma frase pronta já vai, e dá para falar ou mostrar um jogo. */
function RespostaDaCrianca({
  estado,
  voz,
  onResponder,
}: {
  estado: EstadoDoEspaco
  voz: boolean
  onResponder: (mensagem: MensagemNova) => Promise<Enviado>
}) {
  const { context, composer } = estado
  const [texto, setTexto] = useState('')
  const [playId, setPlayId] = useState<string | null>(null)
  const [escolhendo, setEscolhendo] = useState(false)
  const [falando, setFalando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)

  async function enviar(mensagem: MensagemNova, pronta = false) {
    if (enviando) return
    setEnviando(true)
    setErro(null)
    const fim = await onResponder(mensagem)
    setEnviando(false)
    if (fim.erro !== null) {
      setErro(fim.erro)
      return
    }
    // A frase pronta não apaga o que a criança estava escrevendo.
    if (pronta) return
    setTexto('')
    setPlayId(null)
    setEscolhendo(false)
  }

  return (
    <>
      <Escolhas
        rotulo="Frases prontas"
        emLinha
        className="sm:grid-cols-3"
        desligada={enviando}
        opcoes={FRASES_DO_CLUBE.map((frase, i) => ({
          id: frase,
          texto: frase,
          figura: FIGURAS[i],
        }))}
        escolhidas={[]}
        onEscolher={(frase) => void enviar({ texto: frase }, true)}
      />
      <CampoComFala
        rotulo="Sua mensagem"
        exemplo="Escreva aqui"
        linhas={2}
        maximo={2000}
        valor={texto}
        onMudar={setTexto}
        onOcupado={setFalando}
        viewerId={context.viewerId}
        voz={voz}
      />
      {escolhendo ? (
        <JogoJunto jogos={composer.myGames} escolhido={playId} onEscolher={setPlayId} />
      ) : null}
      {erro ? <AvisoDeFalha>{erro}</AvisoDeFalha> : null}
      <div className="flex flex-wrap items-center gap-3">
        <Botao
          papel="outro"
          icone={Gamepad2}
          aria-expanded={escolhendo}
          onClick={() => {
            composer.onLoadMyGames()
            setEscolhendo((atual) => !atual)
          }}
        >
          Mostrar um jogo
        </Botao>
        <Botao
          papel="terminar"
          icone={Send}
          className="ms-auto"
          disabled={!texto.trim() || falando}
          ocupado={enviando && 'Enviando'}
          onClick={() => void enviar({ texto: texto.trim(), playId })}
        >
          Enviar
        </Botao>
      </div>
    </>
  )
}
