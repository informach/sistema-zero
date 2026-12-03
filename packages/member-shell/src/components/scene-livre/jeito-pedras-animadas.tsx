'use client'

import {
  discoveryGuidance,
  JEITO_PEDRAS_NASCER,
  JEITO_PEDRAS_QPS,
  type JeitoPedrasCaixa,
  type JeitoPedrasNascer,
  type JeitoPedrasQps,
  jeitoPedrasCaixa,
  jeitoPedrasSegundos,
  type SceneState,
} from '@sistemazero/core/learning/scene'
import { Box, Clock, Film, Hourglass, Pause, Play, Square } from 'lucide-react'
import { useId } from 'react'
import { SceneCenarioProvider } from '../scene-cenario-context'
import { Frame, SceneButton, useDiscovery } from '../scene-discovery-frame'
import { BOTOES_DAS_PEDRAS, JeitoPedrasAnimadasStage } from '../scene-jeito-pedras-animadas'
import { DicaLivre, LinhaDaIdeia, Numeros, useDescobertas } from './nave-b-comum'

/**
 * As pedras que nascem animadas (`jeito-pedras-animadas`, Aula 7 de O Jogo do Meu Jeito,
 * 29/11/2026) em exploração livre: só a IDEIA, no molde da folha de quadros da Aula 6. O jogo começa
 * parado, antes de nascer alguma pedra; a criança deixa passar 6 segundos, muda um relógio de cada
 * vez, tira a animação das pedras novas e compara as duas caixas de colisão. Cada linha da figura
 * "Os dois relógios das pedras" só se revela depois de a criança ver aquele caso. Falas:
 * `jeito/pedras-animadas-guia.ts` do core.
 */

const O_QUE_COMPARAR: Record<string, string> = {
  'spawn-clock-count': 'Mude só o relógio de nascer, deixe passar 6 segundos e conte as pedras.',
  'anim-clock-speed': 'Com pedras animadas na tela, mude só a velocidade da animação.',
  'each-rock-animated': 'Deixe passar 6 segundos com e sem a animação e compare as pedras.',
  'box-full': 'Mostre a caixa e compare a caixa medida com a de 100%.',
}

type Pedras = Pick<
  SceneState['jeitoPedrasAnimadas'],
  'nascer' | 'qps' | 'animar' | 'caixa' | 'mostrarCaixa' | 'pedras' | 'trechos'
>

/**
 * O botão em destaque é o gesto que a fala do Zappy pede agora: o controle que ainda falta para o
 * teste da fala. O teste vem do convite (`-then-<próximo>`, `-ask-<teste>`) ou do começo.
 */
export type GestoDasPedras =
  | 'tempo'
  | `nascer-${JeitoPedrasNascer}`
  | `qps-${JeitoPedrasQps}`
  | 'animar'
  | 'tirar'
  | 'mostrar'
  | JeitoPedrasCaixa
  | null
export function proximoGestoDasPedras(fala: string | undefined, p: Pedras): GestoDasPedras {
  if (!fala || fala === 'jeito-pedras-animadas-complete') return null
  const teste =
    fala === 'jeito-pedras-animadas-start'
      ? 'nascer'
      : fala.startsWith('jeito-pedras-animadas-ask-')
        ? fala.slice('jeito-pedras-animadas-ask-'.length)
        : fala.split('-then-')[1]
  // As escolhas de agora já passaram 6 segundos?
  const jaPassou = p.trechos.some(
    (t) => t.nascer === p.nascer && t.qps === p.qps && t.animar === p.animar,
  )
  switch (teste) {
    case 'nascer':
      if (!jaPassou) return 'tempo'
      return p.nascer === 1.5 ? 'nascer-3' : 'nascer-1.5'
    case 'giro':
      if (!p.pedras.some((r) => r.animada)) return p.animar ? 'tempo' : 'animar'
      return p.qps === 16 ? 'qps-4' : 'qps-16'
    case 'cada':
      if (!jaPassou) return 'tempo'
      return p.animar ? 'tirar' : 'animar'
    case 'caixa':
      if (!p.mostrarCaixa) return 'mostrar'
      return p.caixa === 'medida' ? 'cheia' : 'medida'
    default:
      return null
  }
}

/** A ideia: o que cada caso das pedras fez, revelado depois do teste dele. */
function IdeiaDasPedras({
  visto,
}: {
  visto: { nascer: boolean; giro: boolean; cada: boolean; caixa: boolean }
}) {
  const cheia = jeitoPedrasCaixa('cheia')
  return (
    <figure className="sz-scene-regra door-rule">
      <figcaption className="sz-scene-regra-titulo">Os dois relógios das pedras</figcaption>
      <div className="memory-actions">
        <LinhaDaIdeia
          icone={<Clock size={20} />}
          caso="Outro relógio de nascer"
          revelado={visto.nascer}
          resultado="Mudou quantas pedras nasceram, e as crateras e as chamas continuaram mexendo igual"
        />
        <LinhaDaIdeia
          icone={<Film size={20} />}
          caso="Outra velocidade da animação"
          revelado={visto.giro}
          resultado="Mudou o ritmo das crateras e das chamas, e o número de pedras continuou igual"
        />
        <LinhaDaIdeia
          icone={<Square size={20} />}
          caso="As pedras novas sem a animação"
          revelado={visto.cada}
          resultado="Apareceram espremidas e paradas: cada pedra nova precisa ganhar a animação"
        />
        <LinhaDaIdeia
          icone={<Box size={20} />}
          caso="A caixa de 100% e a caixa medida"
          revelado={visto.caixa}
          resultado={`A de 100% é a pedra inteira, ${cheia.largura} por ${cheia.altura}; a medida é menor`}
        />
      </div>
    </figure>
  )
}

export function LivreJeitoPedrasAnimadas() {
  const { activity, state, dispatch, instruction } = useDiscovery()
  const p = state.jeitoPedrasAnimadas
  const { tem, goals, completed, done } = useDescobertas(O_QUE_COMPARAR)
  const gesto = proximoGestoDasPedras(discoveryGuidance(activity, state)?.id, p)
  const ajuda = useId()
  const tom = (g: GestoDasPedras, ligado = false) =>
    gesto === g ? 'gesto' : ligado ? 'ligado' : 'ferramenta'
  const caixa = jeitoPedrasCaixa(p.caixa)
  return (
    <Frame
      title="As pedras que nascem animadas"
      kind="pedras-animadas"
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
            ['Nascer', `a cada ${jeitoPedrasSegundos(p.nascer)}`],
            ['Pedras', String(p.pedras.length)],
            ['Animação', p.animar ? `${p.qps} por segundo` : 'desligada'],
            ['Caixa', p.mostrarCaixa ? `${caixa.largura} por ${caixa.altura}` : 'escondida'],
          ]}
        />
      }
      stage={
        <SceneCenarioProvider cenario={activity.cenario}>
          <JeitoPedrasAnimadasStage state={state} cast={activity.cast} />
        </SceneCenarioProvider>
      }
      after={
        <IdeiaDasPedras
          visto={{
            nascer: tem('spawn-clock-count'),
            giro: tem('anim-clock-speed'),
            cada: tem('each-rock-animated'),
            caixa: tem('box-full'),
          }}
        />
      }
    >
      <p className="sz-discovery-small" id={ajuda}>
        As pedras nascem com o desenho minha-pedra. Mude um relógio de cada vez e deixe o tempo
        passar.
      </p>
      <div className="sz-discovery-controls free-controls" aria-describedby={ajuda}>
        {JEITO_PEDRAS_NASCER.map((segundos) => (
          <SceneButton
            key={segundos}
            tom={tom(`nascer-${segundos}`, p.nascer === segundos)}
            aria-pressed={p.nascer === segundos}
            onClick={() => dispatch({ type: 'jeito-pedras-nascer', segundos })}
          >
            <Clock size={15} /> {BOTOES_DAS_PEDRAS.nascer(segundos)}
          </SceneButton>
        ))}
        <SceneButton tom={tom('tempo')} onClick={() => dispatch({ type: 'jeito-pedras-tempo' })}>
          <Hourglass size={15} /> {BOTOES_DAS_PEDRAS.tempo}
        </SceneButton>
      </div>
      <fieldset className="rounded-2xl border border-border px-2.5 py-2 text-sm font-semibold">
        <legend className="px-1">{BOTOES_DAS_PEDRAS.qps}</legend>
        <div className="flex flex-wrap gap-2">
          {JEITO_PEDRAS_QPS.map((qps) => (
            <SceneButton
              key={qps}
              tom={tom(`qps-${qps}`, p.qps === qps)}
              aria-current={p.qps === qps ? 'true' : undefined}
              onClick={() => dispatch({ type: 'jeito-pedras-qps', qps })}
            >
              {String(qps)}
            </SceneButton>
          ))}
        </div>
      </fieldset>
      <div className="sz-discovery-controls free-controls">
        <SceneButton
          tom={tom(p.animar ? 'tirar' : 'animar', p.animar)}
          aria-pressed={p.animar}
          onClick={() => dispatch({ type: 'jeito-pedras-animar', on: !p.animar })}
        >
          {p.animar ? <Pause size={15} /> : <Play size={15} />}{' '}
          {p.animar ? BOTOES_DAS_PEDRAS.tirar : BOTOES_DAS_PEDRAS.animar}
        </SceneButton>
        <SceneButton
          tom={tom('mostrar', p.mostrarCaixa)}
          aria-pressed={p.mostrarCaixa}
          onClick={() => dispatch({ type: 'jeito-pedras-mostrar-caixa', on: !p.mostrarCaixa })}
        >
          <Box size={15} /> {p.mostrarCaixa ? BOTOES_DAS_PEDRAS.esconder : BOTOES_DAS_PEDRAS.caixa}
        </SceneButton>
        {(['medida', 'cheia'] as const).map((c) => (
          <SceneButton
            key={c}
            tom={tom(c, p.caixa === c)}
            aria-pressed={p.caixa === c}
            onClick={() => dispatch({ type: 'jeito-pedras-caixa', caixa: c })}
          >
            {BOTOES_DAS_PEDRAS[c]}
          </SceneButton>
        ))}
      </div>
      <DicaLivre />
    </Frame>
  )
}
