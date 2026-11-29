'use client'

import {
  discoveryGuidance,
  JEITO_APARENCIA_CENARIOS,
  JEITO_APARENCIA_METAS,
  JEITO_APARENCIA_NAVES,
  JEITO_APARENCIA_NOME_DO_CENARIO,
  JEITO_APARENCIA_TITULO_ORIGINAL,
  JEITO_APARENCIA_TITULOS,
  JEITO_PARTIDA_NAVE,
  type JeitoAparenciaCenario,
  type JeitoAparenciaNave,
  jeitoPartidaNaveCaixa,
  type SceneState,
} from '@sistemazero/core/learning/scene'
import { Box, CornerDownLeft, Rocket, RotateCcw, Target, Trophy, Type, Zap } from 'lucide-react'
import { useId } from 'react'
import { Escolha } from '../scene-bench'
import { SceneCenarioProvider } from '../scene-cenario-context'
import { Frame, SceneButton, useDiscovery } from '../scene-discovery-frame'
import { BOTOES_DA_APARENCIA, JeitoAparenciaRegraStage } from '../scene-jeito-aparencia-regra'
import { DicaLivre, LinhaDaIdeia, Numeros, useDescobertas } from './nave-b-comum'

/**
 * A aparência e a regra (`jeito-aparencia-regra`, Aula 1 de O Jogo do Meu Jeito, 29/11/2026) em
 * exploração livre: só a IDEIA, no molde da `jeito-folha-quadros`. A criança troca a nave, o
 * cenário e o título, joga a partida por gestos (Enter, "Acertar uma pedra", "Pedra bate na nave")
 * e muda a meta. Cada linha da figura "O jogo do seu jeito" só se revela depois de a criança ver
 * aquele caso. Falas: `jeito/aparencia-regra-guia.ts` do core.
 */

const O_QUE_COMPARAR: Record<string, string> = {
  'skin-keeps-rules': 'Jogue com uma nave e depois com outra. Compare os números.',
  'same-box': 'Mostre a caixa e troque a nave.',
  'title-only-screen': 'Troque o título na tela de início e comece a partida.',
  'rule-changes-game': 'Mude a meta e jogue até a vitória.',
}

type Aparencia = Pick<
  SceneState['jeitoAparenciaRegra'],
  'nave' | 'titulo' | 'meta' | 'tela' | 'caixa' | 'caixaVista' | 'jogouCom'
>

/**
 * O botão em destaque é o gesto que a fala do Zappy pede agora: o controle que ainda falta para o
 * teste da fala (o Enter fora da partida, o "Recomeçar o jogo" para voltar à tela de início, a
 * nave que ainda não entrou na comparação) e, pronto, o gesto do teste.
 */
export type GestoDaAparencia =
  | 'enter'
  | 'acertar'
  | 'recomecar'
  | 'caixa'
  | 'meta-5'
  | `nave-${JeitoAparenciaNave}`
  | `titulo-${number}`
  | null

/** A primeira nave que não é a de agora nem está na lista (`jogouCom` ou `caixaVista`). */
const outraNave = (a: Aparencia, ja: readonly JeitoAparenciaNave[]): JeitoAparenciaNave =>
  JEITO_APARENCIA_NAVES.find((n) => n !== a.nave && !ja.includes(n)) ??
  JEITO_APARENCIA_NAVES.find((n) => n !== a.nave) ??
  'arraia'

export function proximoGestoDaAparencia(fala: string | undefined, a: Aparencia): GestoDaAparencia {
  if (!fala || fala === 'jeito-aparencia-regra-complete') return null
  const teste =
    fala === 'jeito-aparencia-regra-start'
      ? 'nave'
      : fala.startsWith('jeito-aparencia-regra-ask-')
        ? fala.slice('jeito-aparencia-regra-ask-'.length)
        : fala.split('-then-')[1]
  const jogando = a.tela === 'jogando'
  switch (teste) {
    case 'nave':
      if (!jogando) return 'enter'
      return a.jogouCom.includes(a.nave) ? `nave-${outraNave(a, a.jogouCom)}` : 'acertar'
    case 'caixa':
      return a.caixa ? `nave-${outraNave(a, a.caixaVista)}` : 'caixa'
    case 'titulo':
      if (a.tela !== 'inicio') return 'recomecar'
      if (a.titulo === JEITO_APARENCIA_TITULO_ORIGINAL) return 'titulo-1'
      return 'enter'
    case 'meta':
      if (a.tela === 'vitoria' || a.tela === 'derrota') return 'enter'
      if (a.meta === JEITO_PARTIDA_NAVE.meta) return 'meta-5'
      return jogando ? 'acertar' : 'enter'
    default:
      return null
  }
}

/** A ideia: o que cada caso mostrou, revelado depois do teste. */
function IdeiaDaAparencia({
  visto,
}: {
  visto: { nave: boolean; caixa: boolean; titulo: boolean; meta: boolean }
}) {
  const { largura, altura } = jeitoPartidaNaveCaixa()
  return (
    <figure className="sz-scene-regra door-rule">
      <figcaption className="sz-scene-regra-titulo">O jogo do seu jeito</figcaption>
      <div className="memory-actions">
        <LinhaDaIdeia
          icone={<Rocket size={20} />}
          caso="Jogar com outra nave"
          revelado={visto.nave}
          resultado="A velocidade, as vidas e os acertos continuaram os mesmos"
        />
        <LinhaDaIdeia
          icone={<Box size={20} />}
          caso="A caixa de colisão de outra nave"
          revelado={visto.caixa}
          resultado={`Continuou com ${largura} por ${altura}`}
        />
        <LinhaDaIdeia
          icone={<Type size={20} />}
          caso="O título depois do Enter"
          revelado={visto.titulo}
          resultado="Apareceu só na tela de início"
        />
        <LinhaDaIdeia
          icone={<Trophy size={20} />}
          caso="Outra meta até a vitória"
          revelado={visto.meta}
          resultado="A vitória chegou com outro número de acertos"
        />
      </div>
    </figure>
  )
}

export function LivreJeitoAparenciaRegra() {
  const { activity, state, dispatch, instruction } = useDiscovery()
  const a = state.jeitoAparenciaRegra
  const { tem, goals, completed, done } = useDescobertas(O_QUE_COMPARAR)
  const gesto = proximoGestoDaAparencia(discoveryGuidance(activity, state)?.id, a)
  const ajuda = useId()
  const tom = (g: GestoDaAparencia, ligado = false) =>
    g !== null && gesto === g ? 'gesto' : ligado ? 'ligado' : 'ferramenta'
  const jogando = a.tela === 'jogando'
  return (
    <Frame
      title="A aparência e a regra"
      kind="aparencia-e-regra"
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
            ['Acertos', `${a.acertos} de ${a.meta}`],
            ['Vidas', String(a.vidas)],
            ['Velocidade', String(JEITO_PARTIDA_NAVE.velocidade)],
          ]}
        />
      }
      stage={
        <SceneCenarioProvider cenario={activity.cenario}>
          <JeitoAparenciaRegraStage state={state} cast={activity.cast} />
        </SceneCenarioProvider>
      }
      after={
        <IdeiaDaAparencia
          visto={{
            nave: tem('skin-keeps-rules'),
            caixa: tem('same-box'),
            titulo: tem('title-only-screen'),
            meta: tem('rule-changes-game'),
          }}
        />
      }
    >
      <p className="sz-discovery-small" id={ajuda}>
        Troque a aparência do jogo e jogue a partida. Depois mude a meta.
      </p>
      <div className="sz-discovery-controls free-controls" aria-describedby={ajuda}>
        <SceneButton
          tom={tom('enter')}
          fechado={jogando}
          onClick={() => dispatch({ type: 'jeito-aparencia-enter' })}
        >
          <CornerDownLeft size={15} /> {BOTOES_DA_APARENCIA.enter}
        </SceneButton>
        <SceneButton
          tom={tom('acertar')}
          fechado={!jogando}
          onClick={() => dispatch({ type: 'jeito-aparencia-acertar' })}
        >
          <Target size={15} /> {BOTOES_DA_APARENCIA.acertar}
        </SceneButton>
        <SceneButton
          fechado={!jogando}
          onClick={() => dispatch({ type: 'jeito-aparencia-batida' })}
        >
          <Zap size={15} /> {BOTOES_DA_APARENCIA.batida}
        </SceneButton>
        <SceneButton
          tom={tom('recomecar')}
          fechado={a.tela === 'inicio'}
          onClick={() => dispatch({ type: 'jeito-aparencia-recomecar' })}
        >
          <RotateCcw size={15} /> {BOTOES_DA_APARENCIA.recomecar}
        </SceneButton>
        <SceneButton
          tom={tom('caixa', a.caixa)}
          aria-pressed={a.caixa}
          onClick={() => dispatch({ type: 'jeito-aparencia-caixa', on: !a.caixa })}
        >
          <Box size={15} /> {a.caixa ? BOTOES_DA_APARENCIA.esconder : BOTOES_DA_APARENCIA.caixa}
        </SceneButton>
      </div>
      <fieldset className="sz-discovery-controls free-controls">
        <legend className="sr-only">Nave</legend>
        {JEITO_APARENCIA_NAVES.map((nave) => (
          <SceneButton
            key={nave}
            tom={tom(`nave-${nave}`, a.nave === nave)}
            aria-pressed={a.nave === nave}
            onClick={() => dispatch({ type: 'jeito-aparencia-nave', nave })}
          >
            <Rocket size={15} /> {BOTOES_DA_APARENCIA.nave(nave)}
          </SceneButton>
        ))}
      </fieldset>
      <fieldset className="sz-discovery-controls free-controls">
        <legend className="sr-only">{BOTOES_DA_APARENCIA.titulo}</legend>
        {JEITO_APARENCIA_TITULOS.map((titulo, i) => (
          <SceneButton
            key={titulo}
            tom={tom(`titulo-${i}`, a.titulo === titulo)}
            aria-pressed={a.titulo === titulo}
            onClick={() => dispatch({ type: 'jeito-aparencia-titulo', titulo })}
          >
            <Type size={15} /> {titulo}
          </SceneButton>
        ))}
      </fieldset>
      <fieldset className="sz-discovery-controls free-controls">
        <legend className="sr-only">{BOTOES_DA_APARENCIA.meta}</legend>
        {JEITO_APARENCIA_METAS.map((meta) => (
          <SceneButton
            key={meta}
            tom={tom(meta === 5 ? 'meta-5' : null, a.meta === meta)}
            aria-pressed={a.meta === meta}
            onClick={() => dispatch({ type: 'jeito-aparencia-meta', meta })}
          >
            <Trophy size={15} /> {`Meta ${meta}`}
          </SceneButton>
        ))}
      </fieldset>
      <Escolha<JeitoAparenciaCenario>
        label={BOTOES_DA_APARENCIA.cenario}
        valor={a.cenario}
        opcoes={JEITO_APARENCIA_CENARIOS.map((c) => ({
          id: c,
          label: JEITO_APARENCIA_NOME_DO_CENARIO[c],
        }))}
        onChange={(cenario) => dispatch({ type: 'jeito-aparencia-cenario', cenario })}
      />
      <DicaLivre />
    </Frame>
  )
}
