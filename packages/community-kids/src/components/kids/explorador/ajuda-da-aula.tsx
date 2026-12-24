'use client'

import type { LessonHelpFormView } from '@sistemazero/member-shell/components/lesson-player-context'
import { VoiceInputButton } from '@sistemazero/member-shell/components/voice-input/voice-input-button'
import {
  Blocks,
  CircleHelp,
  LifeBuoy,
  type LucideIcon,
  Mail,
  MessageCircle,
  Play,
  RefreshCw,
  Send,
} from 'lucide-react'
import { useId, useState } from 'react'
import { ChameUmAdulto } from '../faisca/chame-um-adulto'
import { corDa, FaiscaBotao, type FaiscaParte } from '../faisca/faisca-parts'
import { KidsMascot } from '../mascot'
import { EscolhasComFigura, JanelaDoExplorador } from './janela'
import { Ladrilho } from './pagina'

type Motivo = 'entendi' | 'jogo' | 'abre' | 'outra'

/** As respostas de tocar. A frase vai no começo do pedido, e a equipe lê o que aconteceu. */
export const MOTIVOS_DA_AJUDA: readonly {
  id: Motivo
  texto: string
  icone: LucideIcon
  cor: FaiscaParte
}[] = [
  { id: 'entendi', texto: 'Não entendi', icone: CircleHelp, cor: 'inicio' },
  { id: 'jogo', texto: 'Meu jogo não faz o que eu quero', icone: Blocks, cor: 'criar' },
  { id: 'abre', texto: 'Alguma coisa não abre', icone: RefreshCw, cor: 'espaco' },
  { id: 'outra', texto: 'É outra coisa', icone: MessageCircle, cor: 'aprender' },
]

/** O pedido que chega à equipe: a resposta tocada e, se houver, o que a criança contou. */
export function textoDoPedido(motivo: string | null, contado: string): string {
  const livre = contado.trim()
  if (!motivo) return livre
  return livre ? `${motivo}. ${livre}` : `${motivo}.`
}

/**
 * O pedido de ajuda da aula do Explorador (24/12/2026, pranchas AulaAjuda e AulaAjudaEnviada): o
 * mesmo "Preciso de ajuda" de sempre, numa janela com quatro respostas de tocar. Escrever ou falar
 * é opcional. Quem manda é o `LessonSections`, com a parte da aula junto.
 */
export function AjudaDaAula({ form, curso }: { form: LessonHelpFormView; curso: string }) {
  const id = useId()
  const [motivo, setMotivo] = useState<Motivo | null>(null)
  const [ocupado, setOcupado] = useState(false)
  const escolhido = MOTIVOS_DA_AJUDA.find((item) => item.id === motivo)?.texto ?? null
  const pedido = textoDoPedido(escolhido, form.text)

  if (form.result)
    return (
      <JanelaDoExplorador
        titulo={form.result.pending ? 'Seu pedido está guardado.' : 'Seu pedido foi!'}
        texto={
          form.result.pending
            ? 'Ele ainda não foi para ninguém. Um adulto da sua família consegue ver.'
            : 'A resposta chega nos seus Recados. Você pode continuar a aula enquanto espera.'
        }
        arte={
          <KidsMascot
            expression={form.result.pending ? 'happy' : 'celebrating'}
            className="size-24"
          />
        }
        onClose={form.close}
        acoes={(fechar) => (
          <>
            <button
              type="button"
              onClick={fechar}
              className="fx-botao fx-botao--ex flex-1"
              style={corDa('inicio')}
            >
              <Play className="size-6" fill="currentColor" aria-hidden />
              Continuar a aula
            </button>
            {form.result?.href ? (
              <FaiscaBotao
                href={form.result.href}
                branco
                className="fx-botao--ex text-(--sz-ink)!"
                icone={<Mail className="size-6" strokeWidth={2.4} aria-hidden />}
              >
                Ver a conversa
              </FaiscaBotao>
            ) : null}
          </>
        )}
      />
    )

  const onde = `Você está na parte ${form.part} de ${form.parts} do curso ${curso}.`
  return (
    <JanelaDoExplorador
      titulo="O que aconteceu?"
      texto={onde}
      arte={<Ladrilho icone={LifeBuoy} cor="ajuda" className="size-20" />}
      ouvir={['O que aconteceu?', ...MOTIVOS_DA_AJUDA.map(({ texto }) => texto)]}
      onClose={form.close}
      className="w-[min(50rem,calc(100vw-1.5rem))]"
      acoes={
        <>
          <button
            type="button"
            disabled={form.sending || ocupado || !pedido}
            onClick={() => form.send(pedido)}
            className="fx-botao fx-botao--ex flex-1 disabled:opacity-55"
            style={corDa('inicio')}
          >
            <Send className="size-6" strokeWidth={2.4} aria-hidden />
            {form.sending ? 'Enviando…' : 'Pedir ajuda'}
          </button>
          <ChameUmAdulto grande={false} branco className="fx-botao--ex text-(--sz-ink)!" />
        </>
      }
    >
      <EscolhasComFigura
        rotulo="O que aconteceu"
        opcoes={MOTIVOS_DA_AJUDA}
        escolhidas={motivo ? [motivo] : []}
        onEscolher={(novo) => setMotivo((atual) => (atual === novo ? null : novo))}
        desligado={form.sending}
      />
      <div className="flex flex-wrap items-stretch gap-3">
        <label htmlFor={`${id}-texto`} className="sr-only">
          Conte do seu jeito, se quiser
        </label>
        <textarea
          id={`${id}-texto`}
          value={form.text}
          // Sobra espaço para a resposta tocada, que vai junto no mesmo pedido.
          maxLength={7900}
          rows={3}
          placeholder="Conte do seu jeito, se quiser"
          disabled={form.sending}
          onChange={(event) => form.setText(event.target.value)}
          className="min-h-28 min-w-0 flex-[1_1_16rem] resize-none rounded-[1.25rem] bg-white px-5 py-4 font-extrabold text-xl shadow-[inset_0_0_0_3px_#b9c6d9] outline-none focus-visible:shadow-[inset_0_0_0_4px_var(--sz-action)]"
        />
        {form.voice ? (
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
          />
        ) : null}
      </div>
      {form.failed ? (
        <p role="alert" className="m-0 font-black text-(--sz-ink) text-lg">
          Não deu para enviar agora. O que você contou continua aqui.
        </p>
      ) : null}
    </JanelaDoExplorador>
  )
}
