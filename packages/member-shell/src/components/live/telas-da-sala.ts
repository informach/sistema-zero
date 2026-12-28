import type { LiveRoomView } from '@sistemazero/core/live'
import type { ComponentType, ReactNode } from 'react'
import type { LiveLessonOutline } from '../../lib/live/lesson-slot'
import type { LiveMedia } from './live-media-panel'
import type { StageModel } from './live-stage'

export type PainelDaSala = 'chat' | 'materials' | null

export interface PropsDoAlto {
  room: LiveRoomView
  teacherName: string | null
  /** A pessoa entrou e o encontro não terminou. */
  naChamada: boolean
  stale: boolean
  outline: LiveLessonOutline | null
  currentSection: string | null
}

export interface PropsDoErro {
  /** Uma ação que não deu certo. */
  erro: string | null
  /** A consulta da sala que se perdeu. */
  conexao: string | null
  /** A pessoa está vendo a transmissão, que também conta quando a internet oscila. */
  naTransmissao: boolean
  onEntendi(): void
}

/** Antes de entrar, quando a porta ocupa a página: a recepção, 15 minutos antes. */
export interface PropsDaPorta {
  room: LiveRoomView
  teacherName: string | null
  takeover: boolean
  busy: boolean
  onJoin(): void
}

export interface PropsDosControles {
  room: LiveRoomView
  /** Presencial: sem microfone, câmera, "Quero falar" nem tela (a turma está junta). */
  onsite: boolean
  media: LiveMedia
  busy: boolean
  stale: boolean
  perform(path: string, body: unknown): Promise<boolean>
  deviceId: string
  panel: PainelDaSala
  unread: number
  onPanel(panel: PainelDaSala): void
}

export interface PropsDoPainel {
  /** A conversa que abriu com a sala não deve tomar o foco. */
  quieto?: boolean
  room: LiveRoomView
  panel: PainelDaSala
  onPanel(panel: PainelDaSala): void
  canSendChat: boolean
  busy: boolean
  perform(path: string, body: unknown): Promise<boolean>
  deviceId: string
  admitted: boolean
  outline: LiveLessonOutline | null
}

export interface PropsDasGravacoes {
  /** "current" é o encontro mais recente. */
  escolhida: string
  opcoes: readonly { id: string; nome: string }[]
  onEscolher(id: string): void
}

/**
 * As telas da sala de quem participa. Quem manda no que acontece é a `LiveLearnerRoom`; cada
 * comunidade só desenha: `./kids` (as peças do design system, nas sete faixas) e `./adulto`.
 */
export interface TelasDaSala {
  /** O alto e o que vem embaixo dele, com a largura da sala. */
  Moldura: ComponentType<{
    alto: ReactNode
    children: ReactNode
    revisao?: 'fim' | 'gravacao'
  }>
  /** Enquanto a sala chega. */
  Abrindo: ComponentType
  /** A sala que não veio, ou o computador que não ficou pronto. */
  NaoAbriu: ComponentType<{ erro: string; acao: string; onAcao(): void }>
  Alto: ComponentType<PropsDoAlto>
  Erro: ComponentType<PropsDoErro>
  Marcado: ComponentType<{ room: LiveRoomView; teacherName: string | null }>
  Porta: ComponentType<PropsDaPorta>
  /**
   * A porta que ocupa a página inteira, com o teste do computador, também na hora do encontro. Sem
   * ela, a porta mora no lugar da transmissão.
   */
  Preparar?: ComponentType<PropsDaPorta & { erro: string | null }>
  Recepcao: ComponentType<{ room: LiveRoomView; admitted: boolean }>
  Encerrado: ComponentType<{ room: LiveRoomView }>
  Fim: ComponentType<{ room: LiveRoomView; teacherName: string | null }>
  /** Com a gravação pronta, a aula e o vídeo vêm antes do `Fim`. */
  gravacaoPrimeiro: boolean
  Gravacoes: ComponentType<PropsDasGravacoes>
  Palco: ComponentType<{ model: StageModel }>
  Controles: ComponentType<PropsDosControles>
  Painel: ComponentType<PropsDoPainel>
}
