'use client'

import type { ActivityInteractionView } from '@sistemazero/core/activity-attempts'
import type { FaiscaGameConfig } from '@sistemazero/core/activity-games'
import {
  type ApoioDoJogo,
  type LugarDoPalco,
  Palco,
  PeDoJogo,
  RespostaAVista,
  TelaDoJogo,
} from '@sistemazero/ui/kids/jogo'
import { ArrowLeft, ArrowRight, Eye, Pause, Play, RotateCcw } from 'lucide-react'
import { type ComponentProps, type ReactNode, useEffect, useState } from 'react'
import { AvisoCurto, Balao, Botao, BotaoComFigura } from '../../kids'

/** O exemplo de uma rodada: o que o Zappy diz em cada passo e a cena que faz o passo no palco. */
export type ExemploDaRodada = Readonly<{
  falas: readonly string[]
  /**
   * As peças no passo pedido. `seguir` avisa que o passo acabou; sem ele, cada passo dura `tempo`.
   */
  cena: (vez: Readonly<{ passo: number; seguir: () => void }>) => ReactNode
  tempo?: number
}>

/**
 * O que o player dá ao palco para ele montar a tela inteira (barra, fala, palco e pé). Sem isto o
 * palco está dentro de uma aula, e fica como nos vídeos gravados.
 */
export type TelaDoPlayer = Readonly<{
  barra: (apoio?: ApoioDoJogo) => ReactNode
  /** O lugar desenhado atrás das peças. */
  lugar?: LugarDoPalco
  /** Com a rodada pronta, a ação do pé leva adiante: "Próxima rodada" ou "Ver as estrelas". */
  adiante?: ReactNode
  /** A resposta está no servidor sendo conferida. */
  conferindo: boolean
  /** A resposta não foi guardada: o que o Zappy diz e o que tenta de novo. */
  falha?: Readonly<{ texto: string; tentar?: () => void; reconferir?: boolean }> | null
  /** Por cima do palco, e some sozinho: a versão nova. */
  aviso?: ReactNode
  /** Onde há "Ver como". `null`: esta rodada não tem exemplo. */
  exemplo?: (config: FaiscaGameConfig) => ExemploDaRodada | null
  /** Do Explorador em diante, Recomeçar oferece a volta. */
  comDesfazer: boolean
  /** No desafio final, escolher uma carta e confirmar são gestos separados. */
  desafio?: boolean
}>

/** Na barra do computador e no pé das telas menores. A Faísca o tem sempre no pé, com a figura. */
export const VerComo = ({
  comFigura = false,
  onClick,
  disabled,
}: {
  comFigura?: boolean
  onClick: () => void
  disabled?: boolean
}) =>
  comFigura ? (
    <BotaoComFigura icone={Eye} cor="azul" disabled={disabled} onClick={onClick}>
      Ver como
    </BotaoComFigura>
  ) : (
    <Botao papel="outro" icone={Eye} disabled={disabled} onClick={onClick}>
      Ver como
    </Botao>
  )

/**
 * "Tentar de novo" tira a devolutiva do balão até a próxima conferência. As marcas nas peças ficam,
 * para a criança olhar de novo onde estava.
 */
export function useLargar(result: ActivityInteractionView | undefined) {
  const [largada, setLargada] = useState<string | null>(null)
  const quando = result?.recordedAt ?? null
  return [quando !== null && largada === quando, () => setLargada(quando)] as const
}

/** Resposta rápida não pisca na tela: a espera só aparece quando passa disto. */
const ESPERA_MS = 500

/** A fala do Zappy na rodada. Enquanto a resposta não volta, ele diz que está conferindo. */
export function BalaoDaRodada({
  tela,
  ...balao
}: Readonly<{ tela: TelaDoPlayer }> & ComponentProps<typeof Balao>) {
  const [demorou, setDemorou] = useState(false)
  useEffect(() => {
    if (!tela.conferindo) return
    const relogio = setTimeout(() => setDemorou(true), ESPERA_MS)
    return () => {
      clearTimeout(relogio)
      setDemorou(false)
    }
  }, [tela.conferindo])
  const espera = 'Estou conferindo.'
  const dita = demorou ? espera : balao.resposta?.texto
  return (
    <>
      <Balao
        {...balao}
        {...(demorou && { pose: 'thinking', ouvir: [espera], resposta: { texto: espera } })}
      />
      <RespostaAVista texto={typeof dita === 'string' ? dita : null} />
    </>
  )
}

const menosMovimento = () =>
  typeof window !== 'undefined' &&
  Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

/** "Ver como": o exemplo toma o palco, e "Minha vez" devolve a rodada como estava. */
export function TelaDoExemplo({
  tela,
  exemplo: { falas, cena, tempo },
  onMinhaVez,
}: Readonly<{ tela: TelaDoPlayer; exemplo: ExemploDaRodada; onMinhaVez: () => void }>) {
  const [passo, setPasso] = useState(0)
  const [rodando, setRodando] = useState(() => !menosMovimento())
  /** "Ver de novo" monta a cena outra vez, do primeiro passo. */
  const [vez, setVez] = useState(0)
  /** O passo acabou. Com o exemplo pausado, o próximo espera o "Continuar". */
  const [pronto, setPronto] = useState(false)
  const ultimo = passo >= falas.length - 1
  // biome-ignore lint/correctness/useExhaustiveDependencies: um relógio por passo
  useEffect(() => {
    if (!tempo || !rodando) return
    const relogio = setTimeout(() => setPronto(true), tempo)
    return () => clearTimeout(relogio)
  }, [tempo, rodando, passo, vez])
  useEffect(() => {
    if (!pronto || !rodando) return
    if (ultimo) return setRodando(false)
    setPronto(false)
    setPasso(passo + 1)
  }, [pronto, rodando, ultimo, passo])
  const ir = (para: number) => {
    setRodando(false)
    setPronto(false)
    setPasso(para)
  }
  const fala = falas[passo] ?? ''
  return (
    <TelaDoJogo
      aria-label="Ver como"
      barra={tela.barra()}
      fala={
        <Balao largo pose="speaking" ouvir={[fala]}>
          {fala}
        </Balao>
      }
      pe={
        <PeDoJogo
          acao={
            <Botao papel="seguir" icone={ArrowRight} iconeNoFim onClick={onMinhaVez}>
              Minha vez
            </Botao>
          }
        >
          <Botao papel="outro" icone={ArrowLeft} disabled={!passo} onClick={() => ir(passo - 1)}>
            Passo anterior
          </Botao>
          <Botao
            papel="outro"
            icone={rodando ? Pause : Play}
            disabled={ultimo && !rodando}
            onClick={() => setRodando(!rodando)}
          >
            {rodando ? 'Pausar' : 'Continuar'}
          </Botao>
          <Botao papel="outro" icone={ArrowRight} disabled={ultimo} onClick={() => ir(passo + 1)}>
            Próximo passo
          </Botao>
          <Botao
            papel="outro"
            icone={RotateCcw}
            onClick={() => {
              setVez(vez + 1)
              ir(0)
              setRodando(true)
            }}
          >
            Ver de novo
          </Botao>
        </PeDoJogo>
      }
    >
      <Palco
        lugar={tela.lugar}
        aviso={
          <AvisoCurto icone={Eye}>
            Exemplo, passo {passo + 1} de {falas.length}
          </AvisoCurto>
        }
      >
        <div key={vez} inert className="contents">
          {cena({ passo, seguir: () => setPronto(true) })}
        </div>
      </Palco>
    </TelaDoJogo>
  )
}

/** O pé das rodadas, igual nas três matérias: Dica, Recomeçar, "Ver como" e uma ação só. */
export function PeDaRodada({
  dica,
  recomecar,
  deNovo,
  verComo,
  desligado,
  acao,
  children,
}: Readonly<{
  /** Tocar de novo com a dica à vista traz a pergunta de volta. */
  dica?: { aberta: boolean; onClick: () => void } | null
  recomecar: () => void
  /** A rodada certa pode ser feita outra vez, no lugar do Recomeçar. Não vale outra estrela. */
  deNovo?: () => void
  verComo?: ApoioDoJogo
  desligado: boolean
  acao?: ReactNode
  /** O que só um tipo de jogo tem: "Testar no brinquedo". */
  children?: ReactNode
}>) {
  return (
    <PeDoJogo
      dica={
        dica ? (
          <BotaoComFigura
            acao="dica"
            aria-pressed={dica.aberta}
            disabled={desligado}
            onClick={dica.onClick}
          />
        ) : null
      }
      apoio={verComo}
      acao={acao}
    >
      {deNovo ? (
        <Botao papel="outro" icone={RotateCcw} onClick={deNovo}>
          Fazer de novo
        </Botao>
      ) : (
        <BotaoComFigura acao="recomecar" disabled={desligado} onClick={recomecar} />
      )}
      {children}
    </PeDoJogo>
  )
}

/** A ação da rodada: Conferir, a espera da resposta, "Tentar de novo" e, no fim, o que vem depois. */
export function AcaoDaRodada({
  tela,
  passou,
  quase,
  onTentar,
  desligado = false,
  onConferir,
  continuar = false,
}: Readonly<{
  tela: TelaDoPlayer
  passou: boolean
  /** A última resposta não deu certo e ainda está no balão. */
  quase: boolean
  onTentar: () => void
  desligado?: boolean
  /** Sem ele a jogada responde sozinha, e o pé só fala depois dela. */
  onConferir?: () => void
  /** Ainda falta uma parte da rodada: conferir esta leva à próxima. */
  continuar?: boolean
}>) {
  // A rodada pronta de uma partida reaberta também leva adiante, mesmo sem a devolutiva dela.
  if (passou || tela.adiante) return tela.adiante
  if (tela.falha?.tentar)
    return (
      <Botao papel={tela.falha.reconferir ? 'terminar' : 'denovo'} onClick={tela.falha.tentar}>
        {tela.falha.reconferir ? 'Conferir' : 'Tentar de novo'}
      </Botao>
    )
  if (!onConferir) return null
  if (quase)
    return (
      <Botao papel="denovo" onClick={onTentar}>
        Tentar de novo
      </Botao>
    )
  return (
    <Botao
      papel={continuar ? 'seguir' : 'terminar'}
      icone={continuar ? ArrowRight : undefined}
      iconeNoFim={continuar}
      ocupado={tela.conferindo && 'Conferindo'}
      disabled={desligado}
      onClick={onConferir}
    >
      {continuar ? 'Continuar' : 'Conferir'}
    </Botao>
  )
}
