'use client'

import type { ActivityStage } from '@sistemazero/core/activity-attempts'
import type { LearnerActivityContent } from '@sistemazero/core/activity-library'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { desde } from '@sistemazero/ui/kids'
import {
  BarraDoJogo,
  type Etapa,
  type EtapaNaBarra,
  Etapas,
  PeDoJogo,
  RespostaAVista,
  TelaDoJogo,
} from '@sistemazero/ui/kids/jogo'
import {
  ArrowLeft,
  Blocks,
  Eye,
  ListChecks,
  Map as Mapa,
  MessageCircle,
  Play,
  Puzzle,
} from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { Balao, Botao, Placa, Voltar } from '../../kids'

/** De onde a atividade foi aberta e para quem ela é. Quem dá é a página do Kids. */
export type AtividadeNaTela = Readonly<{
  faixa: AgeBand | null
  /** "Voltar ao mapa", "Voltar para Para fazer". */
  voltar: Readonly<{ label: string }>
  sair: () => void
  /** O "Falar" do Contar, para quem ainda escreve devagar. */
  falar?: Readonly<{ viewerId: string | null }>
}>

export const ehJovem = (faixa: AgeBand | null) => faixa !== null && desde(faixa, 'arquiteto')

type PassoDoConteudo = LearnerActivityContent['steps'][number]
type TipoDaEtapa = 'exemplo' | 'montar' | 'conferir' | 'jogar' | 'resolver' | 'contar'

/** Do Arquiteto em diante, montar e jogar passam a ser construir e testar. */
const ETAPA = {
  exemplo: { nome: 'Ver', jovem: 'Ver', icone: Eye, cor: 'laranja' },
  montar: { nome: 'Montar', jovem: 'Construir', icone: Blocks, cor: 'azul' },
  conferir: { nome: 'Conferir', jovem: 'Conferir', icone: ListChecks, cor: 'laranja' },
  jogar: { nome: 'Jogar', jovem: 'Testar', icone: Play, cor: 'verde' },
  resolver: { nome: 'Parte', jovem: 'Parte', icone: Puzzle, cor: 'azul' },
  contar: { nome: 'Contar', jovem: 'Contar', icone: MessageCircle, cor: 'roxo' },
} as const satisfies Record<TipoDaEtapa, Omit<Etapa, 'id'> & { jovem: string }>

function tipoDaEtapa({ workspace }: PassoDoConteudo, momento?: ActivityStage): TipoDaEtapa {
  if (workspace.kind === 'interactive') return 'resolver'
  if (momento === 'explore') return 'exemplo'
  if (momento === 'test') return 'conferir'
  if (workspace.kind === 'project') return 'montar'
  return workspace.kind === 'playtest' ? 'jogar' : 'contar'
}

/** As etapas com nome, desenho e cor. As que se repetem ganham número: "Parte 1", "Parte 2". */
export function etapasDaAtividade(
  steps: readonly PassoDoConteudo[],
  faixa: AgeBand | null,
  momentoDe?: (stepId: string) => ActivityStage | undefined,
): Etapa[] {
  const tipos = steps.map((step) => tipoDaEtapa(step, momentoDe?.(step.id)))
  const jovem = ehJovem(faixa)
  return steps.map(({ id }, i) => {
    const tipo = tipos[i] as TipoDaEtapa
    const { icone, cor, ...palavra } = ETAPA[tipo]
    const nome = jovem ? palavra.jovem : palavra.nome
    const repete = tipo === 'resolver' || tipos.filter((outro) => outro === tipo).length > 1
    const vez = tipos.slice(0, i + 1).filter((outro) => outro === tipo).length
    return { id, icone, cor, nome: repete ? `${nome} ${vez}` : nome }
  })
}

export function BarraDaAtividade({
  nome,
  lugar,
  etapas,
  agora,
  abrir,
  desligadas,
  onSair,
  children,
}: Readonly<{
  nome: string
  lugar?: string
  etapas: readonly EtapaNaBarra[]
  agora: string
  abrir: (id: string) => void
  /** Com uma resposta por guardar, a etapa não troca. */
  desligadas: boolean
  onSair: () => void
  children?: ReactNode
}>) {
  return (
    <BarraDoJogo
      rotulo="Esta atividade"
      voltar={<Voltar como="button" rotulo="Sair da atividade" onClick={onSair} />}
      placa={<Placa cor="azul" nome={nome} lugar={lugar} />}
      rodadas={
        etapas.length > 1 ? (
          <Etapas
            etapas={etapas}
            agora={agora}
            abrir={(id) => ({ onClick: () => abrir(id), disabled: desligadas })}
          />
        ) : null
      }
    >
      {children}
    </BarraDoJogo>
  )
}

type Resposta = NonNullable<ComponentProps<typeof Balao>['resposta']>
/** A resposta que entra no balão, em texto puro: o Ouvir a lê. */
export type RespostaFalada = Omit<Resposta, 'texto'> & { texto: string }

/** O que é igual em todas as etapas. Quem monta a tela é a etapa aberta. */
export type MolduraDaAtividade = Readonly<{
  barra: ReactNode
  /** O nome da etapa, em cima da fala, quando a atividade tem mais de uma. */
  antes?: string
  /** O que o player tem a dizer: uma falha, "Partida registrada.", a pausa. Vence a da etapa. */
  recado?: RespostaFalada | null
  /** O botão que segue: Próxima etapa, Concluir, Continuar ou o Voltar. Sem ele, vale o da etapa. */
  adiante?: ReactNode
  /** No pé: as instruções e o Recomeçar. */
  apoios?: ReactNode
  /** Em cima da área de trabalho: a versão nova, o resultado do simulado. */
  avisos?: ReactNode
  /** Embaixo dela: o que a pessoa ainda pode contar que conseguiu. */
  depois?: ReactNode
}>

export function TelaDaAtividade({
  moldura,
  fala,
  lida = [fala],
  resposta,
  pose = 'speaking',
  dica,
  pe,
  acao,
  children,
}: Readonly<{
  moldura: MolduraDaAtividade
  fala: string
  /** O que o Ouvir lê, quando há mais que a fala: as alternativas, a figura. */
  lida?: readonly string[]
  resposta?: RespostaFalada | null
  pose?: ComponentProps<typeof Balao>['pose']
  dica?: ReactNode
  pe?: ReactNode
  acao?: ReactNode
  children: ReactNode
}>) {
  const { antes, avisos, depois } = moldura
  const dita = moldura.recado ?? resposta
  return (
    <TelaDoJogo
      aria-label={antes ?? 'Atividade'}
      barra={moldura.barra}
      fala={
        <>
          <Balao
            largo
            pose={dita?.tipo === 'certa' ? 'happy' : pose}
            antes={antes}
            ouvir={[...(dita ? [dita.texto] : []), ...lida]}
            resposta={dita}
          >
            <span className="whitespace-pre-line" data-activity-guidance>
              {fala}
            </span>
          </Balao>
          <RespostaAVista texto={dita?.texto ?? null} />
        </>
      }
      pe={
        <PeDoJogo dica={dica} acao={moldura.adiante ?? acao}>
          {pe}
          {moldura.apoios}
        </PeDoJogo>
      }
    >
      {avisos}
      {children}
      {depois}
    </TelaDoJogo>
  )
}

/** A volta de quem abriu a atividade: o mapa, a lista do que fazer, a biblioteca. */
export function VoltarDaAtividade({
  naTela,
  grande = false,
}: Readonly<{ naTela: AtividadeNaTela; grande?: boolean }>) {
  const { label } = naTela.voltar
  return (
    <Botao
      papel="seguir"
      grande={grande}
      icone={/mapa/i.test(label) ? Mapa : ArrowLeft}
      onClick={naTela.sair}
    >
      {label}
    </Botao>
  )
}
