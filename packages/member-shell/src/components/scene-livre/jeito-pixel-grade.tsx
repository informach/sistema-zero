'use client'

import {
  discoveryGuidance,
  jeitoPixelMedida,
  type SceneState,
} from '@sistemazero/core/learning/scene'
import {
  Eraser,
  FlipHorizontal2,
  Maximize2,
  Minimize2,
  PaintBucket,
  Pencil,
  Square,
} from 'lucide-react'
import { useId } from 'react'
import { SceneCenarioProvider } from '../scene-cenario-context'
import { Frame, SceneButton, useDiscovery } from '../scene-discovery-frame'
import { BOTOES_DA_GRADE, JeitoPixelGradeStage } from '../scene-jeito-pixel-grade'
import { DicaLivre, LinhaDaIdeia, Numeros, useDescobertas } from './nave-b-comum'

/**
 * A grade de pixels (`jeito-pixel-grade`, Aula 2 de O Jogo do Meu Jeito, 29/11/2026) em exploração
 * livre: só a IDEIA, no molde da folha de quadros (`jeito-folha-quadros.tsx`). A criança liga o
 * Espelho lado a lado e pinta a asa, usa o Balde de tinta na forma fechada e com um buraco, e troca
 * o tamanho da nave. Cada linha da figura "O que a grade mostrou" só se revela depois de a criança
 * ver aquele caso. Falas: `jeito/pixel-grade-guia.ts` do core.
 */

const O_QUE_COMPARAR: Record<string, string> = {
  'mirror-repeats': 'Ligue o espelho, pinte a asa e olhe o outro lado da grade.',
  'fill-closed': 'Use o balde de tinta na forma com a borda fechada.',
  'fill-leaks': 'Abra um buraco na borda e use o balde de tinta de novo.',
  'bigger-not-sharper': 'Mostre a nave no tamanho do jogo e olhe a borda.',
}

type Grade = Pick<SceneState['jeitoPixelGrade'], 'espelho' | 'asa' | 'buraco' | 'tinta' | 'tamanho'>

/**
 * O botão em destaque é o gesto que a fala do Zappy pede agora: o controle que ainda falta para o
 * teste da fala e, pronto, o gesto do teste. O teste vem do convite (`-then-<próximo>`,
 * `-ask-<teste>`) ou do começo.
 */
export type GestoDaGrade =
  | 'espelho'
  | 'pintar'
  | 'limpar'
  | 'borda'
  | 'balde'
  | 'jogo'
  | 'desenho'
  | null
export function proximoGestoDaGrade(fala: string | undefined, p: Grade): GestoDaGrade {
  if (!fala || fala === 'jeito-pixel-grade-complete') return null
  const teste =
    fala === 'jeito-pixel-grade-start'
      ? 'espelho'
      : fala.startsWith('jeito-pixel-grade-ask-')
        ? fala.slice('jeito-pixel-grade-ask-'.length)
        : fala.split('-then-')[1]
  switch (teste) {
    case 'espelho':
      if (!p.espelho) return 'espelho'
      return p.asa.direita ? 'limpar' : 'pintar'
    case 'fechada':
      return p.buraco ? 'borda' : 'balde'
    case 'vaza':
      return p.buraco ? 'balde' : 'borda'
    case 'ampliada':
      return p.tamanho === 'jogo' ? 'desenho' : 'jogo'
    default:
      return null
  }
}

/** A ideia: o que cada caso da grade fez, revelado depois do teste dele. */
function IdeiaDaGrade({
  visto,
}: {
  visto: { espelho: boolean; fechada: boolean; vaza: boolean; ampliada: boolean }
}) {
  return (
    <figure className="sz-scene-regra door-rule">
      <figcaption className="sz-scene-regra-titulo">O que a grade mostrou</figcaption>
      <div className="memory-actions">
        <LinhaDaIdeia
          icone={<FlipHorizontal2 size={20} />}
          caso="Pintar a asa com o espelho ligado"
          revelado={visto.espelho}
          resultado="O traço apareceu também do outro lado do meio"
        />
        <LinhaDaIdeia
          icone={<PaintBucket size={20} />}
          caso="O balde na forma de borda fechada"
          revelado={visto.fechada}
          resultado="A tinta ficou só dentro da forma"
        />
        <LinhaDaIdeia
          icone={<Square size={20} />}
          caso="O balde com um buraco na borda"
          revelado={visto.vaza}
          resultado="A tinta escapou e pintou o lado de fora"
        />
        <LinhaDaIdeia
          icone={<Maximize2 size={20} />}
          caso="A nave no tamanho do jogo"
          revelado={visto.ampliada}
          resultado="Ficou maior, com os quadradinhos maiores, sem ficar mais lisa"
        />
      </div>
    </figure>
  )
}

export function LivreJeitoPixelGrade() {
  const { activity, state, dispatch, instruction } = useDiscovery()
  const p = state.jeitoPixelGrade
  const { tem, goals, completed, done } = useDescobertas(O_QUE_COMPARAR)
  const gesto = proximoGestoDaGrade(discoveryGuidance(activity, state)?.id, p)
  const ajuda = useId()
  const tom = (g: GestoDaGrade, ligado = false) =>
    gesto === g ? 'gesto' : ligado ? 'ligado' : 'ferramenta'
  const { largura, altura } = jeitoPixelMedida(p.tamanho)
  return (
    <Frame
      title="A grade de pixels"
      kind="grade-de-pixels"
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
            ['Espelho', p.espelho ? 'ligado' : 'desligado'],
            ['Borda', p.buraco ? 'com buraco' : 'fechada'],
            ['Nave', `${largura} por ${altura}`],
          ]}
        />
      }
      stage={
        <SceneCenarioProvider cenario={activity.cenario}>
          <JeitoPixelGradeStage state={state} cast={activity.cast} />
        </SceneCenarioProvider>
      }
      after={
        <IdeiaDaGrade
          visto={{
            espelho: tem('mirror-repeats'),
            fechada: tem('fill-closed'),
            vaza: tem('fill-leaks'),
            ampliada: tem('bigger-not-sharper'),
          }}
        />
      }
    >
      <p className="sz-discovery-small" id={ajuda}>
        Cada quadradinho da grade é um pixel. Teste as ferramentas do Pinta.
      </p>
      <div className="sz-discovery-controls free-controls" aria-describedby={ajuda}>
        <SceneButton
          tom={tom('espelho', p.espelho)}
          aria-pressed={p.espelho}
          onClick={() => dispatch({ type: 'jeito-pixel-espelho', on: !p.espelho })}
        >
          <FlipHorizontal2 size={15} /> {BOTOES_DA_GRADE.espelho}
        </SceneButton>
        <SceneButton tom={tom('pintar')} onClick={() => dispatch({ type: 'jeito-pixel-pintar' })}>
          <Pencil size={15} /> {BOTOES_DA_GRADE.pintar}
        </SceneButton>
        <SceneButton tom={tom('limpar')} onClick={() => dispatch({ type: 'jeito-pixel-limpar' })}>
          <Eraser size={15} /> {BOTOES_DA_GRADE.limpar}
        </SceneButton>
      </div>
      <div className="sz-discovery-controls free-controls">
        <SceneButton
          tom={tom('borda', p.buraco)}
          aria-pressed={p.buraco}
          onClick={() => dispatch({ type: 'jeito-pixel-borda', buraco: !p.buraco })}
        >
          <Square size={15} /> {p.buraco ? BOTOES_DA_GRADE.fechar : BOTOES_DA_GRADE.abrir}
        </SceneButton>
        <SceneButton tom={tom('balde')} onClick={() => dispatch({ type: 'jeito-pixel-balde' })}>
          <PaintBucket size={15} /> {BOTOES_DA_GRADE.balde}
        </SceneButton>
      </div>
      <div className="sz-discovery-controls free-controls">
        <SceneButton
          tom={tom('desenho', p.tamanho === 'desenho')}
          aria-pressed={p.tamanho === 'desenho'}
          onClick={() => dispatch({ type: 'jeito-pixel-tamanho', tamanho: 'desenho' })}
        >
          <Minimize2 size={15} /> {BOTOES_DA_GRADE.desenho}
        </SceneButton>
        <SceneButton
          tom={tom('jogo', p.tamanho === 'jogo')}
          aria-pressed={p.tamanho === 'jogo'}
          onClick={() => dispatch({ type: 'jeito-pixel-tamanho', tamanho: 'jogo' })}
        >
          <Maximize2 size={15} /> {BOTOES_DA_GRADE.jogo}
        </SceneButton>
      </div>
      <DicaLivre />
    </Frame>
  )
}
