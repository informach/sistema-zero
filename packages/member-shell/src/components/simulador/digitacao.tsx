'use client'

import { treinos } from '@sistemazero/core/activity-games/simulador'
import { DigitacaoDoPc } from '@sistemazero/ui/kids/computador'
import { tocarNotas } from '../../lib/scene-sons'
import { useLearningEntry } from '../learning-entry'
import { useLearningExecution } from '../learning-execution-context'
import { ZAPPY_SRC } from '../lesson-ui/mascot'
import { ZappyOuvirButton } from '../zappy-ouvir-button'
import type { TelaDaPratica } from './comum'

/** Só uma rodada pedida pela atividade pode gerar uma ação no registro da missão. */
export function Digitacao({
  direta,
  perfilLivre,
  c,
  s,
  act,
  faixa,
  janela,
  programa,
  bloqueada,
}: TelaDaPratica) {
  const pessoa = useLearningEntry()?.viewerId
  const aula = useLearningExecution()
  const perfil = perfilLivre ?? pessoa ?? aula?.viewerId
  const storage = perfil ? `sz:digitacao:1:${faixa}:${perfil}` : undefined
  return (
    <DigitacaoDoPc
      key={JSON.stringify([storage, faixa, c.id, c.typing])}
      direta={direta}
      faixa={faixa}
      storage={c.typing?.phrase ? undefined : storage}
      janela={{ programa, ...janela }}
      ativo={!!janela.emUso && !bloqueada}
      missions={treinos[faixa]}
      tarefa={
        c.treinoLivre
          ? {
              level: 1,
              round: 1,
              phrase: c.treinoLivre,
              titulo: 'Digitação opcional',
              dica: 'Pratique a expressão no seu ritmo. Feche a janela para voltar ao desafio.',
              concluir: () => janela.onFechar?.(),
            }
          : c.typing && {
              ...c.typing,
              ...(c.typing.phrase
                ? {
                    titulo: c.title,
                    dica: c.help,
                    pista: c.steps?.[0]?.app === 'Digitação' ? c.steps[0].title : undefined,
                  }
                : {}),
              concluir: (frase) => {
                if (s.values.digitou === 'sim' || act('digitar', frase)) janela.onFechar?.()
              },
            }
      }
      imagens={ZAPPY_SRC}
      sound={(f) => tocarNotas([{ f, em: 0, dura: 0.1, vol: 0.035, tipo: 'sine' }])}
      ouvir={(texto) => (
        <ZappyOuvirButton textos={[texto]} compacto textoLivre rotulo="Ouvir o que digitar" />
      )}
    />
  )
}
