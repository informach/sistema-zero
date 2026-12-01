'use client'

import {
  discoveryGuidance,
  JEITO_QUADROS_FPS,
  type JeitoQuadro2,
  type JeitoQuadrosFps,
  type SceneState,
} from '@sistemazero/core/learning/scene'
import { Copy, Flame, Gauge, MoveHorizontal, Pause, Play } from 'lucide-react'
import { useId } from 'react'
import { SceneCenarioProvider } from '../scene-cenario-context'
import { Frame, SceneButton, useDiscovery } from '../scene-discovery-frame'
import { BOTOES_DOS_QUADROS, JeitoQuadrosStage } from '../scene-jeito-quadros'
import { DicaLivre, LinhaDaIdeia, Numeros, useDescobertas } from './nave-b-comum'

/**
 * Os quadros da animação (`jeito-quadros`, Aula 3 de O Jogo do Meu Jeito, 29/11/2026) em exploração
 * livre: só a IDEIA, no molde da folha de quadros (`jeito-folha-quadros.tsx`). A criança escolhe o
 * que muda no quadro 2 (nada, só o fogo ou a nave inteira), toca a Prévia e troca a velocidade. Cada
 * linha da figura "Os quadros da animação" só se revela depois de a criança ver aquele caso. Falas:
 * `jeito/quadros-guia.ts` do core.
 */

const O_QUE_COMPARAR: Record<string, string> = {
  'same-frames-still': 'Deixe os quadros iguais e toque a Prévia.',
  'small-change-pulses': 'Mude só o fogo e toque a Prévia.',
  'body-moved-shakes': 'Mude a nave inteira e toque a Prévia.',
  'fps-speed': 'Com o fogo mudando e a Prévia tocando, troque a velocidade.',
}

const ICONE: Record<JeitoQuadro2, typeof Copy> = { igual: Copy, fogo: Flame, corpo: MoveHorizontal }

type Quadros = Pick<SceneState['jeitoQuadros'], 'quadro2' | 'tocando' | 'fps' | 'ritmosVistos'>

/**
 * O botão em destaque é o gesto que a fala do Zappy pede agora: o controle que ainda falta para o
 * teste da fala e, pronto, o gesto do teste. O teste vem do convite (`-then-<próximo>`,
 * `-ask-<teste>`) ou do começo. Na velocidade, o destaque vai para uma velocidade ainda não vista.
 */
export type GestoDosQuadros = JeitoQuadro2 | 'tocar' | `fps-${JeitoQuadrosFps}` | null
export function proximoGestoDosQuadros(fala: string | undefined, q: Quadros): GestoDosQuadros {
  if (!fala || fala === 'jeito-quadros-complete') return null
  const teste =
    fala === 'jeito-quadros-start'
      ? 'iguais'
      : fala.startsWith('jeito-quadros-ask-')
        ? fala.slice('jeito-quadros-ask-'.length)
        : fala.split('-then-')[1]
  const pedir = (quadro2: JeitoQuadro2): GestoDosQuadros =>
    q.quadro2 !== quadro2 ? quadro2 : q.tocando ? null : 'tocar'
  switch (teste) {
    case 'iguais':
      return pedir('igual')
    case 'fogo':
      return pedir('fogo')
    case 'corpo':
      return pedir('corpo')
    case 'ritmo': {
      if (q.quadro2 === 'igual') return 'fogo'
      if (!q.tocando) return 'tocar'
      const outra = JEITO_QUADROS_FPS.find((f) => f !== q.fps && !q.ritmosVistos.includes(f))
      return outra ? `fps-${outra}` : null
    }
    default:
      return null
  }
}

/** A ideia: o que cada caso dos quadros fez, revelado depois do teste dele. */
function IdeiaDosQuadros({
  visto,
}: {
  visto: { iguais: boolean; fogo: boolean; corpo: boolean; ritmo: boolean }
}) {
  return (
    <figure className="sz-scene-regra door-rule">
      <figcaption className="sz-scene-regra-titulo">Os quadros da animação</figcaption>
      <div className="memory-actions">
        <LinhaDaIdeia
          icone={<Copy size={20} />}
          caso="A Prévia com os quadros iguais"
          revelado={visto.iguais}
          resultado="A nave ficou parada, sem nada se mexer"
        />
        <LinhaDaIdeia
          icone={<Flame size={20} />}
          caso="Só o fogo mudando no quadro 2"
          revelado={visto.fogo}
          resultado="O motor pulsou, e a nave ficou no lugar"
        />
        <LinhaDaIdeia
          icone={<MoveHorizontal size={20} />}
          caso="A nave inteira mudando de lugar"
          revelado={visto.corpo}
          resultado="A nave tremeu de um lado para o outro"
        />
        <LinhaDaIdeia
          icone={<Gauge size={20} />}
          caso="Outra velocidade"
          revelado={visto.ritmo}
          resultado="Com mais quadros por segundo, o pulsar ficou mais rápido"
        />
      </div>
    </figure>
  )
}

export function LivreJeitoQuadros() {
  const { activity, state, dispatch, instruction } = useDiscovery()
  const q = state.jeitoQuadros
  const { tem, goals, completed, done } = useDescobertas(O_QUE_COMPARAR)
  const gesto = proximoGestoDosQuadros(discoveryGuidance(activity, state)?.id, q)
  const ajuda = useId()
  const tom = (g: GestoDosQuadros, ligado = false) =>
    gesto === g ? 'gesto' : ligado ? 'ligado' : 'ferramenta'
  return (
    <Frame
      title="Os quadros da animação"
      kind="quadros-da-animacao"
      activity={activity}
      state={state}
      text={instruction}
      goals={goals}
      completed={completed}
      done={done}
      reset={() => dispatch({ type: 'reset' })}
      hud={
        <Numeros
          itens={[
            [
              'Quadro 2',
              q.quadro2 === 'igual'
                ? 'igual ao 1'
                : q.quadro2 === 'fogo'
                  ? 'só o fogo muda'
                  : 'a nave inteira muda',
            ],
            ['Prévia', q.tocando ? 'tocando' : 'parada'],
            ['Velocidade', `${q.fps} por segundo`],
          ]}
        />
      }
      stage={
        <SceneCenarioProvider cenario={activity.cenario}>
          <JeitoQuadrosStage state={state} cast={activity.cast} />
        </SceneCenarioProvider>
      }
      after={
        <IdeiaDosQuadros
          visto={{
            iguais: tem('same-frames-still'),
            fogo: tem('small-change-pulses'),
            corpo: tem('body-moved-shakes'),
            ritmo: tem('fps-speed'),
          }}
        />
      }
    >
      <p className="sz-discovery-small" id={ajuda}>
        A animação da nave tem dois quadros. Escolha o que muda no quadro 2.
      </p>
      <div className="sz-discovery-controls free-controls" aria-describedby={ajuda}>
        {(['igual', 'fogo', 'corpo'] as const).map((quadro2) => {
          const Icone = ICONE[quadro2]
          return (
            <SceneButton
              key={quadro2}
              tom={tom(quadro2, q.quadro2 === quadro2)}
              aria-pressed={q.quadro2 === quadro2}
              onClick={() => dispatch({ type: 'jeito-quadros-quadro2', quadro2 })}
            >
              <Icone size={15} /> {BOTOES_DOS_QUADROS.quadro2[quadro2]}
            </SceneButton>
          )
        })}
      </div>
      <div className="sz-discovery-controls free-controls">
        <SceneButton
          tom={tom('tocar', q.tocando)}
          aria-pressed={q.tocando}
          onClick={() => dispatch({ type: 'jeito-quadros-tocar', on: !q.tocando })}
        >
          {q.tocando ? <Pause size={15} /> : <Play size={15} />}{' '}
          {q.tocando ? BOTOES_DOS_QUADROS.parar : BOTOES_DOS_QUADROS.tocar}
        </SceneButton>
      </div>
      <div
        className="sz-discovery-controls free-controls"
        role="group"
        aria-label={BOTOES_DOS_QUADROS.fps}
      >
        {JEITO_QUADROS_FPS.map((fps) => (
          <SceneButton
            key={fps}
            tom={tom(`fps-${fps}`, q.fps === fps)}
            aria-pressed={q.fps === fps}
            onClick={() => dispatch({ type: 'jeito-quadros-fps', fps })}
          >
            <Gauge size={15} /> {`${fps} quadros por segundo`}
          </SceneButton>
        ))}
      </div>
      <DicaLivre />
    </Frame>
  )
}
