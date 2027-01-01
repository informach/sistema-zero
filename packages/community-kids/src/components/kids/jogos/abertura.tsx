'use client'

import type { FaiscaGameMechanic } from '@sistemazero/core/activity-games'
import type { LearnerActivityContent } from '@sistemazero/core/activity-library'

import { AdultoDoJogo as JanelaDoAdulto } from '@sistemazero/member-shell/components/activity-library/games/faisca-game-chrome'
import { MaoDaDemonstracao } from '@sistemazero/member-shell/components/activity-library/games/mao-da-demonstracao'
import {
  Balao,
  Botao,
  Espera,
  Janela,
  Recado,
  Voltar,
} from '@sistemazero/member-shell/components/kids'
import { useLearningEntry } from '@sistemazero/member-shell/components/learning-entry'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import {
  AberturaDoJogo,
  BarraDoJogo,
  Folha,
  NomesDasRodadas,
  ParaOAdulto,
  Rodadas,
  TelaDoJogo,
} from '@sistemazero/ui/kids/jogo'
import { Map as Mapa, Play, RotateCcw } from 'lucide-react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ChamarAdulto } from '../moldura/chamar-adulto'
import { AdultoDoJogo } from './adulto-do-jogo'

import { roteiroDaDemonstracao } from './demonstracoes'
import { lerRodadas, type RetomarPartida } from './leitura-da-partida'
import { ComAsCores, jogoNaTrilha } from './na-trilha'

const DemonstracaoDoJogo = dynamic(
  () => import('./demonstracao').then((m) => m.DemonstracaoDoJogo),
  {
    loading: () => (
      <Espera className="kz-abrindo-desafio" titulo="Abrindo o exemplo" ouvir={null} />
    ),
  },
)

/** O que o botão da abertura faz. */
export type AcaoDaAbertura =
  | { tipo: 'comecar'; ocupado: boolean; onClick: () => void }
  /** As três estrelas já vieram, e a criança quer jogar outra vez. */
  | { tipo: 'deNovo'; ocupado: boolean; onClick: () => void }
  | {
      tipo: 'continuar'
      tentativa: string
      onClick: (retomar?: RetomarPartida) => void
      aoRecomecar?: (id: string) => void
    }
  /** O jogo foi trocado por um novo, e quem não tinha começado encontra o novo no mapa. */
  | { tipo: 'mudou' }
  | { tipo: 'fechado' }

const BOTAO = {
  comecar: 'Vamos!',
  deNovo: 'Jogar de novo',
  continuar: 'Continuar o jogo',
} as const
const QUANTAS: Record<number, string> = { 4: 'quatro', 5: 'cinco', 6: 'seis', 7: 'sete', 8: 'oito' }
const chama = (tipo: keyof typeof BOTAO) =>
  `Agora é a sua vez! Toque em ${BOTAO[tipo].replace(/!$/, '')}!`

/** As rodadas prontas da partida aberta, para a criança ver onde parou. */
function useRodadasFeitas(tentativa: string | null) {
  const [registro, setRegistro] = useState<{
    id: string
    versao: number
    feitas: boolean[]
  } | null>(null)
  const entrada = useLearningEntry()
  const atual = useRef<{ entrada: typeof entrada; retomar: RetomarPartida } | null>(null)
  useEffect(() => {
    if (!tentativa) return
    const pedido = lerRodadas(tentativa)
    atual.current = { entrada, retomar: pedido.retomar }
    void pedido.leitura
      .then((view) => {
        if (atual.current?.retomar !== pedido.retomar) return
        setRegistro({
          id: tentativa,
          versao: view.attempt.version,
          feitas: view.content.steps.map(({ id }) =>
            view.steps.some((s) => s.stepId === id && s.done),
          ),
        })
      })
      // Sem o andamento, a abertura continua: só não diz a rodada.
      .catch(() => undefined)
    return () => {
      atual.current = null
      pedido.sair()
    }
  }, [tentativa, entrada])
  return {
    registro: registro?.id === tentativa ? registro : null,
    pendente: () => (atual.current?.entrada === entrada ? atual.current.retomar : undefined),
  }
}

function VoltaDoDesafio({
  feitas,
  parou,
  continuar,
  recomecar,
  fechar,
}: {
  feitas: readonly boolean[]
  parou: number
  continuar: () => void
  recomecar: () => Promise<void>
  fechar: () => void
}) {
  const [confirma, confirmar] = useState(false)
  const [ocupado, ocupar] = useState(false)
  const [erro, falhou] = useState(false)
  const titulo = confirma ? 'Começar de novo?' : `Você parou na história ${parou}`
  const frase = erro
    ? 'Não consegui abrir um novo desafio. Tente outra vez.'
    : confirma
      ? 'Você vai voltar à primeira história.'
      : undefined
  async function iniciar() {
    if (ocupado) return
    ocupar(true)
    falhou(false)
    try {
      await recomecar()
    } catch {
      falhou(true)
      ocupar(false)
    }
  }
  function cancelar() {
    confirmar(false)
    falhou(false)
  }
  return (
    <Janela
      titulo={titulo}
      pose="happy"
      ouvir={frase ? [titulo, frase] : [titulo]}
      frase={frase}
      alerta={erro}
      presa={ocupado}
      soPede
      onFechar={confirma ? cancelar : fechar}
      acoes={() =>
        confirma ? (
          <>
            <Botao papel="outro" disabled={ocupado} onClick={cancelar}>
              Voltar
            </Botao>
            <Botao
              papel="seguir"
              icone={RotateCcw}
              ocupado={ocupado && 'Abrindo'}
              onClick={() => void iniciar()}
            >
              Sim, começar de novo
            </Botao>
          </>
        ) : (
          <>
            <Botao papel="seguir" grande icone={Play} onClick={continuar}>
              Continuar
            </Botao>
            <Botao papel="outro" grande icone={RotateCcw} onClick={() => confirmar(true)}>
              Começar de novo
            </Botao>
          </>
        )
      }
    >
      {!confirma && <Rodadas feitas={feitas} agora={parou} historias />}
    </Janela>
  )
}

function NaoAbre({ mudou, faisca, mapa }: { mudou: boolean; faisca: boolean; mapa: string }) {
  const [titulo, frase] = mudou
    ? faisca
      ? ['Este jogo mudou de lugar', 'O novo está no mapa.']
      : ['Este jogo foi trocado por um novo', 'As suas estrelas continuam guardadas.']
    : ['Este jogo ainda não abre', 'Um adulto pode ver isso com você.']
  return (
    <Recado
      titulo={titulo}
      ouvir={[`${titulo}.`, frase]}
      acoes={
        <>
          {mudou ? null : <ChamarAdulto />}
          <Botao
            como={Link}
            href={mapa}
            prefetch={false}
            papel={mudou ? 'seguir' : 'outro'}
            icone={Mapa}
          >
            {mudou ? 'Ir para o mapa' : 'Voltar ao mapa'}
          </Botao>
        </>
      }
    >
      {frase}
    </Recado>
  )
}

/**
 * A abertura de um jogo (revista em 24/12/2026, porque a criança tentava jogar na prévia e não via o
 * "Vamos!"). O Zappy diz do que é o jogo, a telinha faz uma jogada de exemplo e o "Vamos!", logo
 * embaixo, é o único botão amarelo: quando a telinha acaba, ele pulsa, a mãozinha aponta para ele e o
 * Zappy chama.
 */
export function AberturaDoJogoDaTrilha({
  content,
  mecanica,
  recado,
  acao,
  voltar,
  voltarDuranteAbertura,
}: {
  voltarDuranteAbertura?: () => void
  content: LearnerActivityContent
  mecanica: FaiscaGameMechanic
  /** Não deu para começar: o que o serviço disse. */
  recado: string | null
  acao: AcaoDaAbertura
  voltar: { href: string; label: string }
}) {
  const [adulto, setAdulto] = useState(false)
  const jogo = jogoNaTrilha(content.title, mecanica, content)
  const faisca = jogo.faixa === 'faisca'
  const total = content.steps.length
  const [dispensada, dispensar] = useState<string | null>(null)
  // Fora do desafio, a Faísca só precisa da contagem ao abrir a gaveta do adulto.
  const { registro, pendente } = useRodadasFeitas(
    acao.tipo === 'continuar' && (!faisca || jogo.desafio || adulto) ? acao.tentativa : null,
  )
  const feitas =
    acao.tipo === 'deNovo'
      ? content.steps.map(() => true)
      : (registro?.feitas ?? content.steps.map(() => false))
  const primeira = content.steps[0]?.workspace
  const config =
    primeira?.kind === 'interactive' && primeira.interaction.kind === 'faisca_game'
      ? primeira.interaction.config
      : null
  const roteiro = useMemo(() => config && roteiroDaDemonstracao(config), [config])
  /** A telinha acabou (ou o jogo não tem uma): a hora de chamar para o botão. */
  const [suaVez, setSuaVez] = useState(!roteiro)
  const chamar = useCallback(() => setSuaVez(true), [])
  const rever = useCallback(() => {
    ouviu.current = true
    setSuaVez(false)
  }, [])
  const ouviu = useRef(false)
  const abre = acao.tipo !== 'fechado' && acao.tipo !== 'mudou'

  const convite = jogo.desafio
    ? `São ${QUANTAS[total] ?? total} histórias. Escute e mostre a sua escolha!`
    : roteiro?.exemplo.mechanic === 'simulador' && faisca
      ? 'Olhe a mãozinha. Depois é a sua vez!'
      : (jogo.pagina?.fala ?? content.startingInstructions)
  const parou = feitas.indexOf(false) + 1
  // Na Faísca a fala é sempre a do jogo: a volta aparece no nome do botão. No desafio, a história em
  // que a criança parou também é dita.
  const fala =
    jogo.desafio && acao.tipo === 'continuar' && parou > 1
      ? `Você parou na história ${parou}. Vamos seguir?`
      : faisca || !abre || acao.tipo === 'comecar'
        ? convite
        : acao.tipo === 'deNovo'
          ? 'Você já ganhou as três estrelas! Quer jogar mais uma vez?'
          : parou > 1
            ? `Você parou na rodada ${parou}. Vamos seguir?`
            : 'O seu jogo está guardado. Vamos seguir?'
  const dita = abre && suaVez && !recado ? (roteiro ? chama(acao.tipo) : fala) : fala

  const abrindoDesafio = jogo.desafio && voltarDuranteAbertura
  const comRodadas = abre && (!faisca || (jogo.desafio && acao.tipo === 'continuar'))
  const barra = (
    <BarraDoJogo
      voltar={
        abrindoDesafio ? (
          <Voltar como="button" rotulo={voltar.label} onClick={abrindoDesafio} />
        ) : (
          <Voltar como={Link} href={voltar.href} prefetch={false} rotulo={voltar.label} />
        )
      }
      placa={jogo.placa}
      rodadas={comRodadas ? <Rodadas feitas={feitas} historias={jogo.desafio} /> : null}
    >
      <ParaOAdulto
        comPalavra={!abrindoDesafio && !(faisca && comRodadas)}
        onClick={() => setAdulto(true)}
      />
    </BarraDoJogo>
  )
  return (
    <ComAsCores cores={jogo.cores}>
      <TelaDoJogo
        barra={barra}
        onClickCapture={(event) => {
          if ((event.target as Element).closest?.('.sz-zappy-ouvir')) ouviu.current = true
        }}
      >
        {abrindoDesafio ? (
          <Espera className="kz-abrindo-desafio" titulo="Abrindo o desafio" ouvir={null} />
        ) : abre ? (
          <AberturaDoJogo
            chamando={suaVez}
            mao={<MaoDaDemonstracao className="size-full drop-shadow" />}
            convite={
              <Balao
                emCima={faisca}
                pose={suaVez ? 'celebrating' : 'happy'}
                ouvir={[
                  fala,
                  ...(roteiro?.passos.map((passo) => passo.fala) ?? []),
                  chama(acao.tipo),
                ]}
                resposta={recado ? { tipo: 'quase', texto: recado } : null}
              >
                {dita}
              </Balao>
            }
            telinha={
              roteiro ? (
                <DemonstracaoDoJogo
                  roteiro={roteiro}
                  lugar={jogo.lugar}
                  onFim={chamar}
                  onRever={rever}
                />
              ) : null
            }
            acao={
              <Botao
                papel="seguir"
                grande
                cheio
                icone={acao.tipo === 'deNovo' ? RotateCcw : undefined}
                ocupado={acao.tipo !== 'continuar' && acao.ocupado && 'Abrindo'}
                onClick={acao.tipo === 'continuar' ? () => acao.onClick(pendente()) : acao.onClick}
              >
                {BOTAO[acao.tipo]}
              </Botao>
            }
          >
            {faisca ? null : (
              <Folha titulo={`São ${total} rodadas`}>
                <NomesDasRodadas
                  nomes={content.steps.map(
                    (step, i) => jogo.pagina?.rodadas[i] ?? step.title ?? `Rodada ${i + 1}`,
                  )}
                  feitas={feitas}
                />
              </Folha>
            )}
          </AberturaDoJogo>
        ) : (
          <NaoAbre mudou={acao.tipo === 'mudou'} faisca={faisca} mapa={voltar.href} />
        )}
      </TelaDoJogo>
      {jogo.desafio &&
      faisca &&
      acao.tipo === 'continuar' &&
      acao.aoRecomecar &&
      registro &&
      dispensada !== registro.id &&
      parou > 1 &&
      !abrindoDesafio &&
      !recado ? (
        <VoltaDoDesafio
          key={registro.id}
          feitas={feitas}
          parou={parou}
          continuar={() => acao.onClick(pendente())}
          fechar={() => dispensar(registro.id)}
          recomecar={async () => {
            const { createActivityPlayerApi } = await import(
              '@sistemazero/member-shell/components/activity-library/activity-player-api'
            )
            const outra = await createActivityPlayerApi('/api/bibliotecas').restart(
              registro.id,
              registro.versao,
            )
            acao.aoRecomecar?.(outra.attempt.id)
          }}
        />
      ) : abre && suaVez && !ouviu.current ? (
        // O convite sai na voz do Zappy uma vez, para quem ainda não lê (se o navegador deixar).
        <ZappyOuvirButton textos={[chama(acao.tipo)]} falarAoAbrir className="!hidden" />
      ) : null}
      {adulto ? (
        <JanelaDoAdulto faixa={jogo.faixa} onFechar={() => setAdulto(false)}>
          <AdultoDoJogo
            content={content}
            mecanica={mecanica}
            feitas={acao.tipo === 'continuar' && !registro ? null : feitas.filter(Boolean).length}
          />
        </JanelaDoAdulto>
      ) : null}
    </ComAsCores>
  )
}
