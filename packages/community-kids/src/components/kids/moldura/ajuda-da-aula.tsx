'use client'

import {
  Botao,
  Campo,
  type CorDeFuncao,
  desde,
  Escolhas,
  Janela,
  Zappy,
} from '@sistemazero/member-shell/components/kids'
import type { LessonHelpFormView } from '@sistemazero/member-shell/components/lesson-player-context'
import {
  VistaDaGravacao,
  VoiceInputButton,
} from '@sistemazero/member-shell/components/voice-input/voice-input-button'
import {
  Blocks,
  CircleHelp,
  Hand,
  type LucideIcon,
  MessageCircle,
  MessagesSquare,
  Monitor,
  Play,
  Puzzle,
  Send,
} from 'lucide-react'
import Link from 'next/link'
import { useId, useState } from 'react'
import { ChamarAdulto } from './chamar-adulto'
import { useFaixa } from './faixa'
import { Familia } from './familia'
import { GravandoNaAula } from './gravando'

interface Motivo {
  readonly id: string
  readonly texto: string
  readonly icone: LucideIcon
  readonly cor: CorDeFuncao
}

/** As respostas de tocar. A frase vai no começo do pedido, e a equipe lê o que aconteceu. */
const DO_EXPLORADOR: readonly Motivo[] = [
  { id: 'entendi', texto: 'Não entendi', icone: CircleHelp, cor: 'azul' },
  { id: 'jogo', texto: 'Meu jogo não faz o que eu quero', icone: Blocks, cor: 'roxo' },
  { id: 'abre', texto: 'Alguma coisa não abre', icone: Monitor, cor: 'laranja' },
  { id: 'outra', texto: 'É outra coisa', icone: MessageCircle, cor: 'teal' },
]
const daFaisca = (temBlocos: boolean): readonly Motivo[] => [
  { id: 'video', texto: 'No vídeo', icone: Play, cor: 'azul' },
  temBlocos
    ? { id: 'blocos', texto: 'Nos blocos', icone: Blocks, cor: 'roxo' }
    : { id: 'atividade', texto: 'Na atividade', icone: Puzzle, cor: 'roxo' },
  { id: 'outra', texto: 'Em outra coisa', icone: CircleHelp, cor: 'laranja' },
]

/** O pedido que chega à equipe: a resposta tocada e, se houver, o que a pessoa contou. */
export function textoDoPedido(motivo: string | null, contado: string): string {
  const livre = contado.trim()
  if (!motivo) return livre
  return livre ? `${motivo}. ${livre}` : `${motivo}.`
}

/** O pedido que saiu ou que ficou esperando a família. */
function Recebido({ form }: { form: LessonHelpFormView }) {
  const faixa = useFaixa()
  const resultado = form.result
  if (!resultado) return null
  const adulta = faixa === 'realizador'
  const titulo = resultado.pending ? 'Seu pedido está guardado' : 'Seu pedido foi!'
  const frase = resultado.pending
    ? [
        'Ele ainda não foi para ninguém.',
        adulta ? null : 'Um adulto da sua família consegue ver.',
        faixa && desde(faixa, 'construtor') ? 'Ele aparece nos seus Recados.' : null,
      ]
        .filter(Boolean)
        .join(' ')
    : 'A resposta chega nos seus Recados. Você pode continuar a aula enquanto espera.'
  return (
    <Janela
      titulo={titulo}
      frase={frase}
      figura={
        <Familia
          arte={resultado.pending && !adulta ? 'adulto' : 'recado'}
          faixa={faixa}
          className="kz-ajuda__cena"
        />
      }
      ouvir={[`${titulo}.`, frase]}
      onFechar={form.close}
      acoes={(fechar) => (
        <>
          <Botao papel="seguir" onClick={fechar}>
            Continuar a aula
          </Botao>
          {resultado.href && !resultado.pending && faixa !== 'faisca' ? (
            <Botao como={Link} papel="outro" icone={MessagesSquare} href={resultado.href}>
              Ver a conversa
            </Botao>
          ) : null}
        </>
      )}
    />
  )
}

/**
 * O "Preciso de ajuda" dentro da aula, nas sete faixas. Faísca e Explorador tocam numa resposta, e
 * escrever ou falar é opcional; do Construtor em diante é uma pergunta, com escrever ou falar. Quem
 * envia é o `LessonSections`, com a parte da aula junto.
 */
export function AjudaDaAula({
  form,
  temBlocos = false,
}: {
  form: LessonHelpFormView
  /** A aula tem o Estúdio: a Faísca pode dizer que a dúvida é nos blocos. */
  temBlocos?: boolean
}) {
  const id = useId()
  const faixa = useFaixa()
  const [motivo, setMotivo] = useState<string | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const [tentando, setTentando] = useState(false)
  const faisca = faixa === 'faisca'
  const comMotivos = faisca || faixa === 'explorador'
  const motivos = faisca ? daFaisca(temBlocos) : comMotivos ? DO_EXPLORADOR : []
  const pedido = textoDoPedido(motivos.find((item) => item.id === motivo)?.texto ?? null, form.text)

  if (form.result) return <Recebido form={form} />

  if (form.failed || (tentando && form.sending)) {
    const titulo = comMotivos ? 'Não deu para enviar agora' : 'Não foi possível enviar'
    const frase = comMotivos
      ? 'O que você contou continua aqui.'
      : 'Seu texto continua aqui para tentar de novo.'
    return (
      <Janela
        key="falhou"
        alerta
        titulo={titulo}
        frase={frase}
        pose="thinking"
        ouvir={[`${titulo}.`, frase]}
        onFechar={form.close}
        acoes={(fechar) => (
          <>
            <Botao
              papel="denovo"
              ocupado={form.sending && 'Enviando'}
              onClick={() => {
                setTentando(true)
                form.send(pedido)
              }}
            >
              Tentar de novo
            </Botao>
            {comMotivos ? (
              <ChamarAdulto />
            ) : (
              <Botao papel="outro" onClick={fechar}>
                Agora não
              </Botao>
            )}
          </>
        )}
      />
    )
  }

  const titulo = faisca
    ? 'Onde você precisa de ajuda?'
    : comMotivos
      ? 'O que aconteceu?'
      : 'Preciso de ajuda'
  const pergunta = comMotivos
    ? 'Conte do seu jeito, se quiser'
    : 'Em que ponto desta parte você ficou com dúvida?'
  const falar = form.voice ? (
    <VoiceInputButton
      teamMessage
      viewerId={form.viewerId}
      context={form.context}
      value={form.text}
      maxLength={7900}
      onChange={form.setText}
      onSpoken={form.markSpoken}
      onBusyChange={setOcupado}
      textareaId={`${id}-texto`}
      disabled={form.sending}
      {...(faisca ? { label: 'Quero contar falando', destaque: true } : {})}
    />
  ) : null
  return (
    <Janela
      key="pedir"
      aEsquerda
      titulo={titulo}
      subtitulo={
        faixa === 'explorador'
          ? `Você está na parte ${form.part} de ${form.parts} da aula.`
          : undefined
      }
      simbolo={
        faisca ? (
          <Familia arte="rosto-helena" faixa={faixa} className="kz-ajuda__rosto" />
        ) : (
          <span className="kz-ajuda__rosto">
            <Zappy pose="speaking" />
          </span>
        )
      }
      ouvir={comMotivos ? [titulo, ...motivos.map(({ texto }) => texto)] : [`${titulo}.`, pergunta]}
      onFechar={form.close}
      className="kz-ajuda kz-ajuda--aula"
      acoes={
        <>
          {comMotivos ? <ChamarAdulto grande /> : null}
          <Botao
            grande
            papel="seguir"
            icone={Send}
            disabled={form.sending || ocupado || !pedido}
            ocupado={form.sending && 'Enviando'}
            onClick={() => form.send(pedido)}
          >
            {comMotivos ? 'Pedir ajuda' : 'Enviar para a equipe'}
          </Botao>
        </>
      }
    >
      {comMotivos ? (
        <Escolhas
          emLinha={!faisca}
          rotulo={titulo.replace('?', '')}
          opcoes={motivos.map(({ id, texto, icone, cor }) => ({
            id,
            texto,
            figura: { icone, cor },
          }))}
          escolhidas={motivo ? [motivo] : []}
          onEscolher={(novo) => setMotivo((atual) => (atual === novo ? null : novo))}
          desligada={form.sending}
          className={faisca ? 'kz-ajuda__figuras' : undefined}
        />
      ) : null}
      {faisca && !falar ? (
        <p className="kz-ajuda__orientacao" role="status">
          <Hand aria-hidden="true" />
          {motivo ? 'Agora toque em Pedir ajuda.' : 'Toque em uma figura.'}
        </p>
      ) : null}
      {/* A Faísca ainda não escreve: o que ela falou aparece escrito, para um adulto conferir. */}
      {faisca && !form.text ? null : (
        <Campo
          linhas={comMotivos ? 1 : 2}
          id={`${id}-texto`}
          rotulo={pergunta}
          value={form.text}
          // Sobra espaço para a resposta tocada, que vai junto no mesmo pedido.
          maxLength={7900}
          placeholder={comMotivos && falar ? 'Escreva aqui ou toque em Falar' : undefined}
          disabled={form.sending}
          onChange={(evento: React.ChangeEvent<HTMLTextAreaElement>) =>
            form.setText(evento.target.value)
          }
        />
      )}
      <VistaDaGravacao.Provider value={GravandoNaAula}>{falar}</VistaDaGravacao.Provider>
    </Janela>
  )
}
