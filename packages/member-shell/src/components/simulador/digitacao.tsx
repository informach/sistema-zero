'use client'

import {
  type Command,
  executar,
  reproduzir,
  treinos,
} from '@sistemazero/core/activity-games/simulador'
import { DigitacaoDoPc, RodadaDeDigitacao } from '@sistemazero/ui/kids/computador'
import { type Fala, umaFrase } from '@sistemazero/ui/kids/computador/fala'
import { useContext, useMemo, useState } from 'react'
import { tocarNotas } from '../../lib/scene-sons'
import { usePedidoDaVez } from '../activity-library/games/explorador/pedido-da-vez'
import type { ExploradorGameProps } from '../activity-library/games/explorador/tipos'
import { Balao } from '../kids'
import { useLearningEntry } from '../learning-entry'
import { useLearningExecution } from '../learning-execution-context'
import type { TelaDaPratica } from './comum'
import { fraseDe, guardarContagem, pedidoDe, pistaDe, RodadaDoPrograma } from './rodada'

const som = (f: number) => tocarNotas([{ f, em: 0, dura: 0.1, vol: 0.035, tipo: 'sine' }])

/** O programa na mesa do computador: o treino livre ou a frase que uma missão pede. */
export function Digitacao({
  pessoal,
  perfilLivre,
  c,
  s,
  act,
  faixa,
  janela,
  programa,
  bloqueada,
}: TelaDaPratica & { pessoal?: import('react').ComponentProps<typeof DigitacaoDoPc>['pessoal'] }) {
  const pessoa = useLearningEntry()?.viewerId
  const aula = useLearningExecution()
  const perfil = perfilLivre ?? pessoa ?? aula?.viewerId
  const storage = perfil ? `sz:digitacao:1:${faixa}:${perfil}` : undefined
  return (
    <DigitacaoDoPc
      pessoal={pessoal}
      key={JSON.stringify([storage, faixa, c.id, c.typing])}
      faixa={faixa}
      storage={c.typing?.phrase ? undefined : storage}
      janela={{ programa, ...janela }}
      ativo={!!janela.emUso && !bloqueada}
      missoes={treinos[faixa]}
      tarefa={
        c.treinoLivre
          ? {
              level: 1,
              round: 1,
              phrase: c.treinoLivre,
              dica: 'Pratique a expressão no seu ritmo. Ela não conta no desafio.',
              feita: false,
              concluir: () => {},
              voltar: janela.onFechar,
            }
          : c.typing && {
              ...c.typing,
              ...(c.typing.phrase ? { dica: c.help, pista: pistaDe(c) } : {}),
              feita: s.values.digitou === 'sim',
              concluir: (frase) => {
                if (s.values.digitou !== 'sim') act('digitar', frase)
              },
              voltar: janela.onFechar,
            }
      }
      balao={Balao}
      som={som}
    />
  )
}

/**
 * Uma rodada só, na aula ou na biblioteca. O balão, a Dica e o Recomeçar são os de todo jogo: aqui
 * ficam a frase e o teclado, que continuam na tela depois de certos.
 */
export function RodadaDaDigitacao({
  id,
  config: c,
  play,
  onPlay,
  onSay,
  disabled,
}: Pick<ExploradorGameProps<'simulador'>, 'config' | 'play' | 'onPlay' | 'onSay' | 'disabled'> & {
  id?: string
}) {
  const { ajuda, repetindo, aoTerminar } = useContext(RodadaDoPrograma)
  const s = useMemo(() => reproduzir(c, play.steps), [c, play.steps])
  const feita = s?.values.digitou === 'sim' && !repetindo
  const frase = fraseDe(c)
  const [[pergunta, apoio], pedir] = useState<Fala>(() => pedidoDe(c))
  usePedidoDaVez(pergunta)
  usePedidoDaVez(apoio ?? null, 'apoio')
  return (
    <RodadaDeDigitacao
      faixa={c.band}
      nivel={c.typing?.level ?? 1}
      frase={frase}
      pista={pistaDe(c)}
      ativo={!disabled || feita}
      demonstracao={id === 'demonstracao'}
      feita={feita}
      ajuda={ajuda}
      som={som}
      onPedido={pedir}
      onResposta={(fala) => (fala ? onSay(umaFrase(fala, '\n'), 'quase') : onSay(null))}
      onFim={({ counts }) => {
        guardarContagem(c, counts)
        if (repetindo) return aoTerminar()
        const acao: Command = ['digitar', frase]
        const erro = s ? executar(c, structuredClone(s), acao) : ''
        if (erro) onSay(erro, 'quase')
        else onPlay({ ...play, steps: [acao] })
      }}
    />
  )
}
