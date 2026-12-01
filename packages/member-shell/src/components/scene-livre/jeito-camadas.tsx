'use client'

import {
  discoveryGuidance,
  JEITO_CAMADAS_FORMAS,
  JEITO_CAMADAS_MUDANCAS,
  JEITO_CAMADAS_NOME,
  JEITO_CAMADAS_NOME_DA_MUDANCA,
  type JeitoCamadasForma,
  type JeitoCamadasMudanca,
  type SceneState,
} from '@sistemazero/core/learning/scene'
import { BringToFront, Film, Flame, Layers, Pause, Play, SendToBack } from 'lucide-react'
import { useId } from 'react'
import { SceneCenarioProvider } from '../scene-cenario-context'
import { Frame, SceneButton, useDiscovery } from '../scene-discovery-frame'
import { BOTOES_DAS_CAMADAS, JeitoCamadasStage } from '../scene-jeito-camadas'
import { DicaLivre, LinhaDaIdeia, Numeros, useDescobertas } from './nave-b-comum'

/**
 * As camadas e o quadro 2 da pedra (`jeito-camadas`, Aula 5 de O Jogo do Meu Jeito, 29/11/2026) em
 * exploração livre: só a IDEIA, no molde da folha de quadros. O desenho abre com a chama no alto da
 * lista Camadas (escolhida), o quadro 2 igual ao 1 e a Prévia parada. Cada linha da figura "A pedra
 * com chamas e crateras" só se revela depois de a criança ver aquele caso. Falas:
 * `jeito/camadas-guia.ts` do core.
 */

const O_QUE_COMPARAR: Record<string, string> = {
  'top-in-front': 'Leve uma forma para o alto da lista Camadas e olhe o desenho.',
  'flame-behind': 'Leve a chama para o fundo da lista e olhe a pedra.',
  'details-flicker': 'No quadro 2, mude só as crateras e as pontas e toque a Prévia.',
  'whole-jumps': 'No quadro 2, mude a pedra inteira de lugar e toque a Prévia.',
}

type Camadas = Pick<SceneState['jeitoCamadas'], 'ordem' | 'escolhida' | 'quadro2' | 'previa'>

/**
 * O controle em destaque é o gesto que a fala do Zappy pede agora: o controle que ainda falta para o
 * teste da fala e, pronto, o gesto do teste.
 */
export type GestoDasCamadas =
  | `forma-${JeitoCamadasForma}`
  | 'frente'
  | 'fundo'
  | `quadro2-${JeitoCamadasMudanca}`
  | 'reproduzir'
  | 'parar'
  | null
export function proximoGestoDasCamadas(fala: string | undefined, f: Camadas): GestoDasCamadas {
  if (!fala || fala === 'jeito-camadas-complete') return null
  const teste =
    fala === 'jeito-camadas-start'
      ? 'frente'
      : fala.startsWith('jeito-camadas-ask-')
        ? fala.slice('jeito-camadas-ask-'.length)
        : fala.split('-then-')[1]
  const quadro2 = (mudanca: JeitoCamadasMudanca): GestoDasCamadas =>
    f.quadro2 !== mudanca ? `quadro2-${mudanca}` : f.previa ? 'parar' : 'reproduzir'
  switch (teste) {
    case 'frente':
      if (f.ordem[0] !== f.escolhida) return 'frente'
      return `forma-${f.ordem[0] === 'pedra' ? (f.ordem[1] ?? 'chama') : 'pedra'}`
    case 'fundo':
      if (f.escolhida !== 'chama') return 'forma-chama'
      return f.ordem[f.ordem.length - 1] === 'chama' ? 'frente' : 'fundo'
    case 'detalhes':
      return quadro2('detalhes')
    case 'inteira':
      return quadro2('inteira')
    default:
      return null
  }
}

/** A ideia: o que cada caso fez, revelado depois do teste dele. */
function IdeiaDasCamadas({
  visto,
}: {
  visto: { frente: boolean; fundo: boolean; detalhes: boolean; inteira: boolean }
}) {
  return (
    <figure className="sz-scene-regra door-rule">
      <figcaption className="sz-scene-regra-titulo">A pedra com chamas e crateras</figcaption>
      <div className="memory-actions">
        <LinhaDaIdeia
          icone={<BringToFront size={20} />}
          caso="Uma forma no alto da lista Camadas"
          revelado={visto.frente}
          resultado="Apareceu na frente, cobrindo as formas de baixo"
        />
        <LinhaDaIdeia
          icone={<SendToBack size={20} />}
          caso="A chama no fim da lista"
          revelado={visto.fundo}
          resultado="A chama foi para trás, e a pedra cobriu a ponta de baixo"
        />
        <LinhaDaIdeia
          icone={<Flame size={20} />}
          caso="O quadro 2 com só as crateras e as pontas"
          revelado={visto.detalhes}
          resultado="A pedra ficou no lugar e as chamas mexeram: parece viva"
        />
        <LinhaDaIdeia
          icone={<Film size={20} />}
          caso="O quadro 2 com a pedra inteira em outro lugar"
          revelado={visto.inteira}
          resultado="A pedra pulou a cada troca de quadro"
        />
      </div>
    </figure>
  )
}

export function LivreJeitoCamadas() {
  const { activity, state, dispatch, instruction } = useDiscovery()
  const f = state.jeitoCamadas
  const { tem, goals, completed, done } = useDescobertas(O_QUE_COMPARAR)
  const gesto = proximoGestoDasCamadas(discoveryGuidance(activity, state)?.id, f)
  const ajuda = useId()
  const tom = (g: GestoDasCamadas, ligado = false) =>
    gesto === g ? 'gesto' : ligado ? 'ligado' : 'ferramenta'
  return (
    <Frame
      title="Camadas e crateras"
      kind="camadas-e-crateras"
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
            ['No alto da lista', JEITO_CAMADAS_NOME[f.ordem[0] ?? 'chama']],
            ['Quadro 2', JEITO_CAMADAS_NOME_DA_MUDANCA[f.quadro2]],
            ['Prévia', f.previa ? 'tocando' : 'parada'],
          ]}
        />
      }
      stage={
        <SceneCenarioProvider cenario={activity.cenario}>
          <JeitoCamadasStage state={state} cast={activity.cast} />
        </SceneCenarioProvider>
      }
      after={
        <IdeiaDasCamadas
          visto={{
            frente: tem('top-in-front'),
            fundo: tem('flame-behind'),
            detalhes: tem('details-flicker'),
            inteira: tem('whole-jumps'),
          }}
        />
      }
    >
      <p className="sz-discovery-small" id={ajuda}>
        O desenho tem três formas. A lista Camadas mostra a pilha, de cima para baixo.
      </p>
      <fieldset
        className="rounded-2xl border border-border px-2.5 py-2 text-sm font-semibold"
        aria-describedby={ajuda}
      >
        <legend className="px-1">{BOTOES_DAS_CAMADAS.forma}</legend>
        <div className="flex flex-wrap gap-2">
          {JEITO_CAMADAS_FORMAS.map((forma) => (
            <SceneButton
              key={forma}
              aria-current={f.escolhida === forma ? 'true' : undefined}
              tom={tom(`forma-${forma}`, f.escolhida === forma)}
              onClick={() => dispatch({ type: 'jeito-camadas-escolher', forma })}
            >
              <Layers size={15} /> {JEITO_CAMADAS_NOME[forma]}
            </SceneButton>
          ))}
        </div>
      </fieldset>
      <div className="sz-discovery-controls free-controls">
        <SceneButton
          tom={tom('frente')}
          fechado={f.ordem[0] === f.escolhida}
          onClick={() => dispatch({ type: 'jeito-camadas-frente' })}
        >
          <BringToFront size={15} /> {BOTOES_DAS_CAMADAS.frente}
        </SceneButton>
        <SceneButton
          tom={tom('fundo')}
          fechado={f.ordem[f.ordem.length - 1] === f.escolhida}
          onClick={() => dispatch({ type: 'jeito-camadas-fundo' })}
        >
          <SendToBack size={15} /> {BOTOES_DAS_CAMADAS.fundo}
        </SceneButton>
      </div>
      <fieldset className="rounded-2xl border border-border px-2.5 py-2 text-sm font-semibold">
        <legend className="px-1">{BOTOES_DAS_CAMADAS.quadro2}</legend>
        <div className="flex flex-wrap gap-2">
          {JEITO_CAMADAS_MUDANCAS.map((mudanca) => (
            <SceneButton
              key={mudanca}
              aria-current={f.quadro2 === mudanca ? 'true' : undefined}
              tom={tom(`quadro2-${mudanca}`, f.quadro2 === mudanca)}
              onClick={() => dispatch({ type: 'jeito-camadas-quadro2', mudanca })}
            >
              {JEITO_CAMADAS_NOME_DA_MUDANCA[mudanca]}
            </SceneButton>
          ))}
        </div>
      </fieldset>
      <div className="sz-discovery-controls free-controls">
        <SceneButton
          tom={tom(f.previa ? 'parar' : 'reproduzir', f.previa)}
          aria-pressed={f.previa}
          onClick={() => dispatch({ type: 'jeito-camadas-previa', on: !f.previa })}
        >
          {f.previa ? <Pause size={15} /> : <Play size={15} />}{' '}
          {f.previa ? BOTOES_DAS_CAMADAS.parar : BOTOES_DAS_CAMADAS.reproduzir}
        </SceneButton>
      </div>
      <DicaLivre />
    </Frame>
  )
}
