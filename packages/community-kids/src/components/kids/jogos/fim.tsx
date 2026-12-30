'use client'

import type { FaiscaGameMechanic } from '@sistemazero/core/activity-games'
import type { LearnerActivityContent } from '@sistemazero/core/activity-library'
import { AdultoDoJogo as JanelaDoAdulto } from '@sistemazero/member-shell/components/activity-library/games/faisca-game-chrome'
import {
  AvisoCurto,
  Botao,
  desde,
  Festa,
  Voltar,
  Zappy,
} from '@sistemazero/member-shell/components/kids'
import { paraTreinarMais } from '@sistemazero/member-shell/components/simulador/rodada'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { enterDaDigitacao } from '@sistemazero/ui/kids/computador/avanco'
import {
  BarraDoJogo,
  FimDoJogo,
  Palco,
  ParaOAdulto,
  PeDoJogo,
  Rodadas,
  TelaDoJogo,
} from '@sistemazero/ui/kids/jogo'
import { ArrowLeft, Info, Map as Mapa, RotateCcw } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { useProximaParada } from '../bibliotecas/proxima-parada'
import { enderecoDaAtividade } from '../explorador/volta-ao-mapa'
import { useFaixa } from '../moldura/faixa'
import { cenaDaVitoria, VitoriaDaFaixa } from '../moldura/vitoria-da-faixa'
import { AdultoDoJogo } from './adulto-do-jogo'
import { jogoNaTrilha, nomeDoJogo } from './na-trilha'

const FEZ_TUDO = 'Você fez o jogo todo!'
const FEZ_AS_RODADAS = 'Você fez as três rodadas!'
const VENCEU_O_DESAFIO = 'Você venceu o desafio final!'
const FIM_DO_CAMINHO = 'Você terminou todas as paradas deste mapa.'

/** As rodadas de Digitação da atividade, pelo nome interno de cada uma. */
const digitacoesDe = (content: LearnerActivityContent) =>
  content.steps.flatMap(({ workspace }) =>
    workspace.kind === 'interactive' &&
    workspace.interaction.kind === 'faisca_game' &&
    workspace.interaction.config.mechanic === 'simulador' &&
    workspace.interaction.config.typing
      ? [workspace.interaction.config.id]
      : [],
  )

function focarParada(link: HTMLAnchorElement | null) {
  if (link && document.activeElement === document.body && !document.querySelector('dialog[open]'))
    link.focus()
}

/** O fim do jogo: a festa no palco, o mapa, jogar de novo e a próxima parada em amarelo. */
export function FimDoJogoDaTrilha({
  content,
  mecanica,
  libraryId,
  de,
  voltar,
  ocupado,
  erro,
  acabouDeJogar,
  onJogarDeNovo,
}: {
  content: LearnerActivityContent
  mecanica: FaiscaGameMechanic
  libraryId: string
  /** De onde a criança veio: a próxima parada volta para o mesmo lugar. */
  de?: string
  voltar: { href: string; label: string }
  ocupado: boolean
  erro?: string | null
  acabouDeJogar?: boolean
  /** Recomeça e abre direto a rodada 1. */
  onJogarDeNovo: () => void
}) {
  const [adulto, setAdulto] = useState(false)
  const faixa = useFaixa()
  const jogo = jogoNaTrilha(content.title, mecanica, content)
  const proxima = useProximaParada(libraryId, content.title, mecanica)
  const abre = proxima !== null && typeof proxima === 'object' ? proxima : null
  const digitou = digitacoesDe(content)
  // Até o Explorador a criança não vê conta de acerto e erro.
  const treinar = desde(jogo.faixa, 'construtor') ? paraTreinarMais(digitou) : null
  const frase =
    [treinar, proxima === 'fim' && FIM_DO_CAMINHO].filter(Boolean).join(' ') || undefined
  const mapa = { como: Link, href: voltar.href, prefetch: false, icone: Mapa } as const
  const titulo = jogo.final ? VENCEU_O_DESAFIO : digitou.length === 3 ? FEZ_AS_RODADAS : FEZ_TUDO
  if (jogo.final)
    return (
      <Festa
        cor="azul"
        className="kz-fim-desafio"
        figura={<VitoriaDaFaixa faixa={faixa} />}
        titulo={titulo}
        ouvir={[titulo, ...(treinar ? [treinar] : [])]}
        acoes={
          <>
            <Botao {...mapa} papel="seguir" icone={ArrowLeft}>
              {voltar.label}
            </Botao>
            <Botao
              papel="outro"
              icone={RotateCcw}
              ocupado={ocupado && 'Abrindo'}
              onClick={onJogarDeNovo}
            >
              Jogar de novo
            </Botao>
          </>
        }
        resumo={
          erro ? (
            <AvisoCurto icone={Info} acao={{ nome: 'Tentar de novo', onClick: onJogarDeNovo }}>
              {erro}
            </AvisoCurto>
          ) : undefined
        }
      >
        {treinar}
      </Festa>
    )
  return (
    <>
      <TelaDoJogo
        data-fim-do-jogo=""
        barra={
          <BarraDoJogo
            voltar={
              <Voltar como={Link} href={voltar.href} prefetch={false} rotulo={voltar.label} />
            }
            placa={jogo.placa}
            rodadas={<Rodadas feitas={content.steps.map(() => true)} />}
          >
            <ParaOAdulto onClick={() => setAdulto(true)} />
          </BarraDoJogo>
        }
        pe={
          <PeDoJogo
            acao={
              abre ? (
                <Botao
                  {...(acabouDeJogar &&
                  digitou.length > 0 &&
                  digitou.length === content.steps.length
                    ? { ...enterDaDigitacao, ref: focarParada }
                    : {})}
                  como={Link}
                  href={enderecoDaAtividade(libraryId, abre.item, de)}
                  prefetch={false}
                  papel="seguir"
                >
                  Próxima parada
                </Botao>
              ) : proxima ? (
                <Botao {...mapa} papel="seguir">
                  Voltar ao mapa
                </Botao>
              ) : null
            }
          >
            {abre || !proxima ? (
              <Botao {...mapa} papel="outro" emPeNoCelular="Mapa">
                Voltar ao mapa
              </Botao>
            ) : null}
            <Botao
              papel="outro"
              icone={RotateCcw}
              emPeNoCelular="De novo"
              ocupado={ocupado && 'Abrindo'}
              onClick={onJogarDeNovo}
            >
              Jogar de novo
            </Botao>
          </PeDoJogo>
        }
      >
        <Palco
          lugar="festival"
          aviso={
            erro ? (
              <AvisoCurto icone={Info} acao={{ nome: 'Tentar de novo', onClick: onJogarDeNovo }}>
                {erro}
              </AvisoCurto>
            ) : null
          }
        >
          <FimDoJogo
            cena={cenaDaVitoria(faixa, <Zappy pose="celebrating" />)}
            titulo={titulo}
            frase={frase}
            ouvir={
              <ZappyOuvirButton
                compacto
                textos={[
                  titulo,
                  ...(frase ? [frase] : []),
                  ...(abre ? [`A próxima parada é ${nomeDoJogo(abre.nome)}.`] : []),
                ]}
              />
            }
          />
        </Palco>
      </TelaDoJogo>
      {adulto ? (
        <JanelaDoAdulto faixa={jogo.faixa} onFechar={() => setAdulto(false)}>
          <AdultoDoJogo content={content} mecanica={mecanica} feitas={content.steps.length} />
        </JanelaDoAdulto>
      ) : null}
    </>
  )
}
