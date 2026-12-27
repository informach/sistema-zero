'use client'

import { textoDaOrigem } from '@sistemazero/core/mural/origem'
import { AttachmentList } from '@sistemazero/member-shell/components/attachment-list'
import { Cartao, Ladrilho, TituloDaParte } from '@sistemazero/member-shell/components/kids'
import { renderUgcMarkdown } from '@sistemazero/member-shell/lib/markdown'
import { Gift, Sparkles } from 'lucide-react'
import { type ReactNode, useMemo } from 'react'
import type { HubThreadView } from '@/lib/types'
import { Escrever } from '../convivio/escrever'
import { MensagensDaConversa } from '../convivio/mensagem'
import { Reacoes } from '../convivio/reacoes'
import type { Enviado, EstadoDoEspaco, MensagemNova } from '../convivio/tipos'
import { useFaixa } from '../moldura/faixa'

/** A conversa de um jogo e o que quem fez contou sobre ele, do Construtor em diante. */

/** Por que a caixa de escrever não aparece; `null` = ela aparece. */
function porQueNaoEscreve(
  thread: HubThreadView,
  canInteract: boolean,
  canReply: boolean,
): string | null {
  if (!canInteract)
    return 'Seu presente permite ver e jogar os projetos. Comentários e reações ficam disponíveis com a Comunidade dos Criadores.'
  if (thread.isLocked) return 'Esta conversa está fechada para novas respostas.'
  return canReply ? null : 'Aqui só a equipe escreve. Você pode reagir!'
}

export function Comentarios({
  estado,
  thread,
  onResponder,
}: {
  estado: EstadoDoEspaco
  thread: HubThreadView
  onResponder: (mensagem: MensagemNova) => Promise<Enviado>
}) {
  const { context, discussion } = estado
  const { canInteract } = context.space
  const arquiteto = useFaixa() === 'arquiteto'
  const nao = porQueNaoEscreve(thread, canInteract, discussion.canReply)
  return (
    <Cartao
      como="section"
      aria-labelledby="mural-comentarios"
      className="flex min-w-0 flex-col gap-[calc(var(--fx-vao)*.6)] p-[calc(var(--fx-vao)*.8)]"
    >
      <TituloDaParte id="mural-comentarios" ouvir={null}>
        Comentários
      </TituloDaParte>
      {canInteract ? (
        <Reacoes
          alvo="threads"
          id={thread.id}
          reacoes={thread.reactions}
          onReagir={discussion.onReact}
        />
      ) : null}
      {nao ? (
        <p className="m-0 flex items-center gap-3 rounded-(--fx-raio) bg-(--sz-ground-alt) p-3 font-extrabold">
          {canInteract ? null : <Ladrilho icone={Gift} cor="laranja" />}
          <span className="min-w-0 flex-1">{nao}</span>
        </p>
      ) : (
        <Escrever
          rotulo="Seu comentário"
          soLeitor
          exemplo={arquiteto ? 'Comente uma decisão do projeto' : 'Escreva o seu comentário'}
          enviar="Comentar"
          onEnviar={onResponder}
        />
      )}
      {discussion.comments.length > 0 ? (
        <MensagensDaConversa discussion={discussion} viewerId={context.viewerId} />
      ) : null}
    </Cartao>
  )
}

const AJUDA_DO_ZAPPY = {
  nenhuma: 'Sem ajuda do Zappy',
  ideias: 'Teve ajuda do Zappy com ideias e perguntas',
  codigo: 'Teve ajuda do Zappy com um trecho de código, adaptado por quem fez',
} as const

const maiuscula = (frase: string) => frase.charAt(0).toLocaleUpperCase('pt-BR') + frase.slice(1)

/** Uma parte do "Sobre o jogo". O texto é da pessoa, sem marcação: o React escapa. */
function Parte({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <h3 className="kz-nome m-0">{titulo}</h3>
      <p className="m-0 [overflow-wrap:anywhere]">{children}</p>
    </div>
  )
}

/** A descrição, as decisões do projeto e de onde veio cada recurso. Vazio não vira cartão. */
export function SobreOJogo({ thread }: { thread: HubThreadView }) {
  const descricao = useMemo(() => renderUgcMarkdown(thread.body), [thread.body])
  const { authorship, origem, attachments } = thread
  if (!thread.body.trim() && !authorship && !origem && attachments.length === 0) return null
  const partes = authorship
    ? ([
        ['O que decidiu e por quê', authorship.decision],
        ['O que ainda quer testar', authorship.nextTest],
        ['Créditos e referências', authorship.credits],
      ] as const)
    : []
  return (
    <Cartao
      como="section"
      aria-labelledby="mural-sobre"
      className="flex min-w-0 flex-col gap-[calc(var(--fx-vao)*.6)] p-[calc(var(--fx-vao)*.8)]"
    >
      <TituloDaParte id="mural-sobre" ouvir={null}>
        Sobre o jogo
      </TituloDaParte>
      {thread.body.trim() ? <div className="lesson-prose kz-fala">{descricao}</div> : null}
      {partes.map(([titulo, texto]) =>
        texto ? (
          <Parte key={titulo} titulo={titulo}>
            {texto}
          </Parte>
        ) : null,
      )}
      {authorship?.zappy ? (
        <p className="kz-apoio m-0 flex items-center gap-2">
          <Sparkles className="size-5 flex-none" aria-hidden />
          {AJUDA_DO_ZAPPY[authorship.zappy]}
        </p>
      ) : null}
      {origem ? <Parte titulo="De onde veio">{maiuscula(textoDaOrigem(origem))}</Parte> : null}
      <AttachmentList attachments={attachments} />
    </Cartao>
  )
}
