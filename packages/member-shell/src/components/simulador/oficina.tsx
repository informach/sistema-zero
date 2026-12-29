'use client'

import { OficinaDoPc } from '@sistemazero/ui/kids/computador'
import { tocarNotas } from '../../lib/scene-sons'
import { useLearningEntry } from '../learning-entry'
import { useLearningExecution } from '../learning-execution-context'
import { ZAPPY_SRC } from '../lesson-ui/mascot'
import { ZappyOuvirButton } from '../zappy-ouvir-button'
import type { TelaDaPratica } from './comum'

/** A partida livre pertence à pessoa e à faixa, sem alterar a resposta da atividade aberta. */
export function Oficina({
  direta,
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
  const storage =
    typeof c.workshop !== 'object' && perfil ? `sz:oficina:1:${faixa}:${perfil}` : undefined
  return (
    <OficinaDoPc
      key={JSON.stringify([faixa, storage, c.id, c.workshop])}
      tarefa={
        typeof c.workshop === 'object'
          ? {
              ...c.workshop,
              naAula: direta === 'aula',
              titulo: c.title,
              concluir: (valor) => {
                if (s.values.oficina === 'sim' || act('oficina', valor)) janela.onFechar?.()
              },
            }
          : undefined
      }
      direta={direta}
      faixa={faixa}
      ativo={!!janela.emUso && !bloqueada}
      storage={storage}
      janela={{ programa, ...janela }}
      imagens={ZAPPY_SRC}
      som={(f, conseguiu) =>
        tocarNotas([
          { f, em: 0, dura: 0.1, vol: 0.035, tipo: 'sine' },
          ...(conseguiu
            ? [{ f: f * 1.45, em: 0.11, dura: 0.16, vol: 0.035, tipo: 'sine' as const }]
            : []),
        ])
      }
      ouvir={(texto) => (
        <ZappyOuvirButton
          key={texto}
          textos={[texto]}
          compacto
          textoLivre
          rotulo="Ouvir orientação"
        />
      )}
    />
  )
}
