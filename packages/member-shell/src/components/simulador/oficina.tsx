'use client'

import { inicioDaOficina } from '@sistemazero/core/activity-games/oficina'
import {
  type Command,
  executar,
  iniciar,
  reproduzir,
} from '@sistemazero/core/activity-games/simulador'
import { OficinaDoPc, RodadaDaOficina } from '@sistemazero/ui/kids/computador'
import { useContext, useMemo } from 'react'
import type { ExploradorGameProps } from '../activity-library/games/explorador/tipos'
import { Balao } from '../kids'
import { useLearningEntry } from '../learning-entry'
import { useLearningExecution } from '../learning-execution-context'
import { ZAPPY_SRC } from '../lesson-ui/mascot'
import type { TelaDaPratica } from './comum'
import { comMaisUma, diaDe, escolhasDe } from './registro'
import { RodadaDoPrograma } from './rodada'

/** O programa na mesa do computador: as três rodadas livres ou a rodada que uma missão pede. */
export function Oficina({
  perfilLivre,
  c,
  s,
  act,
  faixa,
  programa,
  janela,
  bloqueada,
}: TelaDaPratica) {
  const pessoa = useLearningEntry()?.viewerId
  const aula = useLearningExecution()
  const perfil = perfilLivre ?? pessoa ?? aula?.viewerId
  const dia = diaDe(c)
  // A partida livre é da pessoa e da faixa, e não muda a resposta da atividade aberta.
  const storage = dia === null && perfil ? `sz:oficina:2:${faixa}:${perfil}` : undefined
  return (
    <OficinaDoPc
      key={JSON.stringify([faixa, storage, c.id, dia])}
      faixa={faixa}
      ativo={!!janela.emUso && !bloqueada}
      storage={storage}
      janela={{ programa, ...janela }}
      imagens={ZAPPY_SRC}
      balao={Balao}
      tarefa={
        dia === null
          ? undefined
          : {
              dia,
              valor: s.values.plano ?? inicioDaOficina(faixa, dia),
              onEscolher: (valor) => act('oficina', valor),
              voltar: janela.onFechar,
            }
      }
    />
  )
}

/**
 * Uma rodada só, na aula ou na biblioteca. O balão, a Dica, o Recomeçar e o Conferir são os de todo
 * jogo: aqui fica o quadro em que a pessoa escolhe, que continua na tela depois de certo.
 */
export function RodadaDaOficinaNoJogo({
  config: c,
  play,
  onPlay,
  onSay,
  disabled,
}: Pick<ExploradorGameProps<'simulador'>, 'config' | 'play' | 'onPlay' | 'onSay' | 'disabled'>) {
  const { ajuda, resultado } = useContext(RodadaDoPrograma)
  const s = useMemo(() => reproduzir(c, play.steps), [c, play.steps])
  return (
    <RodadaDaOficina
      faixa={c.band}
      dia={diaDe(c) ?? 0}
      valor={escolhasDe(c, play)}
      resultado={resultado}
      ajuda={ajuda}
      parada={disabled}
      imagens={ZAPPY_SRC}
      onEscolher={(novo) => {
        const acao: Command = ['oficina', novo]
        // Uma tentativa de outra versão da rodada recomeça daqui.
        const antes = s ? play.steps : []
        const erro = executar(c, s ? structuredClone(s) : iniciar(c), acao)
        if (erro) onSay(erro, 'quase')
        else onPlay({ ...play, steps: comMaisUma(c, antes, acao) })
      }}
    />
  )
}
