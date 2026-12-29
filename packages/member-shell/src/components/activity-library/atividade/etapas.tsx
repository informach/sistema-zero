'use client'

import {
  type ActivityPlayerView,
  PARTICIPATION_STATEMENT_MAX,
} from '@sistemazero/core/activity-attempts'
import {
  ACTIVITY_REFLECTION_STATEMENT_MAX,
  ACTIVITY_REFLECTION_STATEMENTS_MAX,
} from '@sistemazero/core/activity-library'
import { AvisoNoPalco, Pergunta } from '@sistemazero/ui/kids'
import { Folha, JogoAoLado, OQueJaFunciona, Palco } from '@sistemazero/ui/kids/jogo'
import { ArrowRight, Blocks, ListChecks, Square } from 'lucide-react'
import { type ReactNode, useId, useState } from 'react'
import { Botao, Caixinha, Campo, Escolhas } from '../../kids'
import { VoiceInputButton } from '../../voice-input/voice-input-button'
import { type AtividadeNaTela, type MolduraDaAtividade, TelaDaAtividade } from './tela'

/** O texto livre do Contar com frases escolhidas: as frases e o texto cabem num relato só. */
const TETO_DO_TEXTO_COM_FRASES =
  PARTICIPATION_STATEMENT_MAX -
  ACTIVITY_REFLECTION_STATEMENTS_MAX * (ACTIVITY_REFLECTION_STATEMENT_MAX + 1)

const CONFERENCIA = {
  passed: 'funciona',
  not_yet: 'ainda',
  technical_unavailable: 'semResposta',
} as const

/** Montar (Construir): a oficina e, embaixo, o que a conferência já disse. */
export function EtapaDeMontar({
  moldura,
  fala,
  conferidos,
  criterios,
  ocupado,
  aberta,
  onConferir,
  children,
}: Readonly<{
  moldura: MolduraDaAtividade
  fala: string
  conferidos: ActivityPlayerView['checks']
  criterios: ActivityPlayerView['content']['criteria']
  ocupado: boolean
  aberta: boolean
  onConferir: () => void
  /** O Estúdio. */
  children: ReactNode
}>) {
  return (
    <TelaDaAtividade
      moldura={moldura}
      fala={fala}
      pe={
        // Pronta a etapa, seguir é o botão grande, e dá para conferir quando quiser.
        aberta && moldura.adiante ? (
          <Botao papel="outro" icone={ListChecks} disabled={ocupado} onClick={onConferir}>
            Conferir
          </Botao>
        ) : null
      }
      acao={
        aberta ? (
          <Botao papel="terminar" ocupado={ocupado && 'Conferindo'} onClick={onConferir}>
            Conferir
          </Botao>
        ) : null
      }
    >
      <Palco solto className="kz-palco--da-oficina">
        {children}
      </Palco>
      {conferidos.length ? (
        <OQueJaFunciona
          itens={conferidos.map(({ criterionId, revision, result }) => ({
            id: `${criterionId}:${revision}`,
            texto: criterios.find(({ id }) => id === criterionId)?.statement,
            estado: CONFERENCIA[result],
          }))}
        />
      ) : null}
    </TelaDaAtividade>
  )
}

/** A ajuda que a pessoa recebeu, em Jogar e em Contar. */
const TiveAjuda = ({
  sim,
  onMudar,
}: Readonly<{ sim: boolean; onMudar: (sim: boolean) => void }>) => (
  <Caixinha checked={sim} onChange={(evento) => onMudar(evento.target.checked)}>
    Tive ajuda de alguém
  </Caixinha>
)

/** Jogar (Testar) a versão guardada. */
export function EtapaDeJogar({
  moldura,
  fala,
  jovem,
  jogo,
  semVersao,
  comAjuda,
  onAjuda,
  ocupado,
  aberta,
  onMudarOsBlocos,
  onJoguei,
}: Readonly<{
  moldura: MolduraDaAtividade
  fala: string
  jovem: boolean
  jogo: ReactNode
  /** Por que não há jogo para mostrar: ainda não foi montado, ou não abriu. */
  semVersao: 'abrindo' | 'montar' | { tentar: () => void } | null
  comAjuda: boolean
  onAjuda: (sim: boolean) => void
  ocupado: boolean
  aberta: boolean
  onMudarOsBlocos?: () => void
  onJoguei: () => void
}>) {
  return (
    <TelaDaAtividade
      moldura={moldura}
      fala={fala}
      pose="happy"
      pe={
        onMudarOsBlocos ? (
          <Botao papel="outro" icone={Blocks} onClick={onMudarOsBlocos}>
            Mudar os blocos
          </Botao>
        ) : null
      }
      acao={
        aberta && !semVersao ? (
          <Botao papel="terminar" ocupado={ocupado && 'Guardando'} onClick={onJoguei}>
            {jovem ? 'Testei esta versão' : 'Joguei esta versão'}
          </Botao>
        ) : null
      }
    >
      <Palco>
        {semVersao === null ? (
          <JogoAoLado jogo={jogo}>
            {aberta ? (
              <>
                <p>
                  Se o jogo conta as rodadas, a partida fica registrada sozinha quando você joga.
                </p>
                <TiveAjuda sim={comAjuda} onMudar={onAjuda} />
              </>
            ) : null}
          </JogoAoLado>
        ) : semVersao === 'abrindo' ? null : semVersao === 'montar' ? (
          <AvisoNoPalco
            titulo={jovem ? 'Primeiro, construa o projeto' : 'Primeiro, monte o jogo'}
            acoes={
              onMudarOsBlocos ? (
                <Botao papel="seguir" icone={ArrowRight} iconeNoFim onClick={onMudarOsBlocos}>
                  {jovem ? 'Construir' : 'Montar'}
                </Botao>
              ) : null
            }
          >
            Depois ele aparece aqui.
          </AvisoNoPalco>
        ) : (
          <AvisoNoPalco
            urgente
            titulo={jovem ? 'O projeto não abriu' : 'O jogo não abriu'}
            acoes={
              <Botao papel="denovo" onClick={semVersao.tentar}>
                Tentar de novo
              </Botao>
            }
          >
            O que você já fez está guardado.
          </AvisoNoPalco>
        )}
      </Palco>
    </TelaDaAtividade>
  )
}

/** Contar: as frases que valem para a pessoa e as palavras dela, num relato só. */
export function EtapaDeContar({
  moldura,
  fala,
  frases,
  soRespostas,
  jaContou,
  falar,
  comAjuda,
  onAjuda,
  ocupado,
  aberta,
  onContar,
}: Readonly<{
  moldura: MolduraDaAtividade
  fala: string
  /** As frases prontas da autoria. */
  frases: readonly string[]
  /** A atividade é só de responder: não há projeto para contar. */
  soRespostas: boolean
  /** O relato já foi guardado: o botão que segue é o da moldura, até a pessoa mudar algo aqui. */
  jaContou: boolean
  falar?: AtividadeNaTela['falar']
  comAjuda: boolean
  onAjuda: (sim: boolean) => void
  ocupado: boolean
  aberta: boolean
  onContar: (relato: string) => Promise<boolean>
}>) {
  const id = useId()
  const [escolhidas, setEscolhidas] = useState<readonly string[]>([])
  const [texto, setTexto] = useState('')
  const [mudou, setMudou] = useState(false)
  const teto = frases.length ? TETO_DO_TEXTO_COM_FRASES : PARTICIPATION_STATEMENT_MAX
  const escrever = (novo: string) => {
    setTexto(novo)
    setMudou(true)
  }
  const contar = async () => {
    // A ordem é a da autoria, não a dos toques.
    const relato = [...frases.filter((frase) => escolhidas.includes(frase)), texto.trim()]
    if (await onContar(relato.filter(Boolean).join('\n'))) setMudou(false)
  }
  return (
    <TelaDaAtividade
      moldura={jaContou && mudou ? { ...moldura, adiante: undefined } : moldura}
      fala={fala}
      pose="happy"
      acao={
        aberta ? (
          <Botao papel="terminar" ocupado={ocupado && 'Guardando'} onClick={contar}>
            Terminei de contar
          </Botao>
        ) : null
      }
    >
      {aberta ? (
        <Palco>
          {frases.length ? (
            <Pergunta titulo="Escolha o que vale para você">
              <Escolhas
                rotulo="Escolha o que vale para você"
                ladoALado
                opcoes={frases.map((frase) => ({ id: frase, texto: <b>{frase}</b> }))}
                escolhidas={escolhidas}
                onEscolher={(frase) => {
                  setMudou(true)
                  setEscolhidas((todas) =>
                    todas.includes(frase) ? todas.filter((f) => f !== frase) : [...todas, frase],
                  )
                }}
              />
            </Pergunta>
          ) : null}
          <Campo
            id={id}
            rotulo={
              frases.length
                ? 'Ou conte com as suas palavras (pode ser curto)'
                : soRespostas
                  ? 'Conte como você pensou (pode ser curto)'
                  : 'Conte o que você criou e o que mudou (pode ser curto)'
            }
            placeholder={falar ? 'Escreva ou fale.' : 'O que você criou e o que mudou.'}
            linhas={4}
            maxLength={teto}
            value={texto}
            onChange={(evento) => escrever(evento.target.value)}
            lado={
              falar ? (
                <VoiceInputButton
                  viewerId={falar.viewerId}
                  context="Contar como foi a atividade"
                  value={texto}
                  maxLength={teto}
                  textareaId={id}
                  onChange={escrever}
                  onSpoken={() => undefined}
                />
              ) : null
            }
          />
          <TiveAjuda sim={comAjuda} onMudar={onAjuda} />
        </Palco>
      ) : null}
    </TelaDaAtividade>
  )
}

/** O que a pessoa pode dizer que conseguiu nesta etapa, um critério por botão. */
export function OQueVoceConseguiu({
  itens,
  desligados,
  onConsegui,
}: Readonly<{
  itens: readonly { criterionId: string; texto: string }[]
  desligados: boolean
  onConsegui: (criterionId: string) => void
}>) {
  if (!itens.length) return null
  return (
    <Folha titulo="O que você conseguiu">
      {itens.map(({ criterionId, texto }) => (
        <Botao
          key={criterionId}
          papel="outro"
          icone={Square}
          disabled={desligados}
          onClick={() => onConsegui(criterionId)}
        >
          {texto}
        </Botao>
      ))}
    </Folha>
  )
}
