'use client'

import { Button } from '@sistemazero/ui/button'
import { Botao, usePecasDoKids } from '@sistemazero/ui/kids'
import { Spinner } from '@sistemazero/ui/spinner'
import { type LucideIcon, Maximize2, Minimize2, Send } from 'lucide-react'
import { EXPANDED_EXIT_ATTR, EXPANDED_EXIT_EDITOR, LessonVideoToggle } from '../lesson-video-float'
import { BotaoDaBarra } from './botao'

export interface AcaoDaAtividade {
  rotulo: string
  icone: LucideIcon
  parada?: boolean
  onClick: () => void
}

/**
 * Os botões da atividade de criar dentro da aula, iguais no Estúdio, no Pinta e no Molda: Vídeo (na
 * tela toda), o que a ferramenta tem de seu, Expandir ou Reduzir, e enviar para a equipe.
 */
export function AcoesDaAtividade({
  cheia,
  outras,
  ampliar,
  enviar,
}: {
  cheia: boolean
  /** Outra versão, Recomeçar, Baixar o desenho. */
  outras: readonly (AcaoDaAtividade | false)[]
  ampliar: { parada?: boolean; onClick: () => void }
  /** `null` quando esta parte não se envia. */
  enviar: { rotulo: string; enviando: boolean; parada: boolean; onClick: () => void } | null
}) {
  const kids = usePecasDoKids()
  const acoes = [
    ...outras.filter((acao) => acao !== false),
    {
      rotulo: cheia ? 'Reduzir' : 'Expandir',
      icone: cheia ? Minimize2 : Maximize2,
      // O vídeo flutuante da aula nunca cobre a saída; num editor ele nasce embaixo.
      saida: cheia
        ? { [EXPANDED_EXIT_ATTR]: EXPANDED_EXIT_EDITOR }
        : kids
          ? { 'data-sz-ampliar-editor': '', title: 'Expandir' }
          : {},
      ...ampliar,
    },
  ]
  return (
    <>
      <LessonVideoToggle expanded={cheia} size="sm" />
      {acoes.map(({ rotulo, icone, parada, onClick, ...resto }) => {
        const saida = 'saida' in resto ? resto.saida : {}
        return (
          <BotaoDaBarra
            key={rotulo}
            icone={icone}
            pequeno
            disabled={parada}
            onClick={onClick}
            {...saida}
          >
            {rotulo}
          </BotaoDaBarra>
        )
      })}
      {enviar === null ? null : kids ? (
        <Botao
          papel="projeto"
          icone={Send}
          disabled={enviar.parada}
          ocupado={enviar.enviando && 'Enviando'}
          onClick={enviar.onClick}
        >
          {enviar.rotulo}
        </Botao>
      ) : (
        <Button size="sm" disabled={enviar.parada || enviar.enviando} onClick={enviar.onClick}>
          {enviar.enviando ? <Spinner /> : <Send className="size-4" />}
          {enviar.rotulo}
        </Button>
      )}
    </>
  )
}
