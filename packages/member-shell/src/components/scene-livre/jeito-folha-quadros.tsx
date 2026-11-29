'use client'

import {
  discoveryGuidance,
  JEITO_FOLHA_QPS,
  JEITO_FOLHA_QUADRO_CERTO,
  JEITO_FOLHA_QUADROS,
  type JeitoFolhaQps,
  type JeitoFolhaQuadro,
  jeitoFolhaCaixa,
  jeitoFolhaDesenho,
  jeitoFolhaQuantos,
  type SceneState,
} from '@sistemazero/core/learning/scene'
import { Box, Film, Image, Pause, Play, Scissors, Square } from 'lucide-react'
import { useId } from 'react'
import { Escolha } from '../scene-bench'
import { SceneCenarioProvider } from '../scene-cenario-context'
import { Frame, SceneButton, useDiscovery } from '../scene-discovery-frame'
import { BOTOES_DA_FOLHA, JeitoFolhaQuadrosStage } from '../scene-jeito-folha-quadros'
import { DicaLivre, LinhaDaIdeia, Numeros, useDescobertas } from './nave-b-comum'

/**
 * A folha de quadros da nave (`jeito-folha-quadros`, Aula 6 de O Jogo do Meu Jeito, 29/11/2026) em
 * exploração livre: só a IDEIA, no molde da `weapon-swap`. A nave do jogo começa com a imagem de
 * antes; a criança usa a imagem `minha-nave` como imagem simples ou como folha de quadros (16, 32
 * ou 64), anima e mostra a caixa de colisão. Cada linha da figura "A nave que vem de uma folha" só se
 * revela depois de a criança ver aquele caso. Falas: `jeito/folha-quadros-guia.ts` do core.
 */

const O_QUE_COMPARAR: Record<string, string> = {
  'squashed-sheet': 'Use a imagem nova como imagem simples e olhe a nave no jogo.',
  'right-frame-size': 'Carregue a folha com o Quadro 32 e olhe os quadros.',
  'wrong-size-cuts': 'Carregue a folha com o Quadro 16 ou o Quadro 64 e olhe os quadros.',
  'animate-plays': 'Com o Quadro 32, ligue a animação e olhe a nave.',
  'box-stays': 'Mostre a caixa e troque o desenho da nave.',
}

type Folha = Pick<
  SceneState['jeitoFolhaQuadros'],
  'imagem' | 'quadro' | 'animando' | 'caixa' | 'caixaVista'
>

/**
 * O botão em destaque é o gesto que a fala do Zappy pede agora: o controle que ainda falta para o
 * teste da fala e, pronto, o gesto do teste. O teste vem do convite (`-then-<próximo>`,
 * `-ask-<teste>`) ou do começo.
 */
export type GestoDaFolha = 'simples' | `q${JeitoFolhaQuadro}` | 'animar' | 'caixa' | null
export function proximoGestoDaFolha(fala: string | undefined, f: Folha): GestoDaFolha {
  if (!fala || fala === 'jeito-folha-quadros-complete') return null
  const teste =
    fala === 'jeito-folha-quadros-start'
      ? 'simples'
      : fala.startsWith('jeito-folha-quadros-ask-')
        ? fala.slice('jeito-folha-quadros-ask-'.length)
        : fala.split('-then-')[1]
  const no32 = f.imagem === 'folha' && f.quadro === JEITO_FOLHA_QUADRO_CERTO
  switch (teste) {
    case 'simples':
      return 'simples'
    case 'certo':
      return 'q32'
    case 'errado':
      return 'q16'
    case 'anima':
      return no32 && !f.animando ? 'animar' : 'q32'
    case 'caixa':
      if (!f.caixa) return 'caixa'
      return jeitoFolhaDesenho(f) === 'simples' ? 'q32' : 'simples'
    default:
      return null
  }
}

/** A ideia: o que cada caso da folha fez, revelado depois do teste dele. */
function IdeiaDaFolha({
  visto,
}: {
  visto: { simples: boolean; certo: boolean; errado: boolean; anima: boolean; caixa: boolean }
}) {
  const { largura, altura } = jeitoFolhaCaixa()
  return (
    <figure className="sz-scene-regra door-rule">
      <figcaption className="sz-scene-regra-titulo">A nave que vem de uma folha</figcaption>
      <div className="memory-actions">
        <LinhaDaIdeia
          icone={<Image size={20} />}
          caso="A imagem nova como imagem simples"
          revelado={visto.simples}
          resultado="As duas naves apareceram espremidas no lugar de uma"
        />
        <LinhaDaIdeia
          icone={<Scissors size={20} />}
          caso="A folha com o Quadro 32"
          revelado={visto.certo}
          resultado="Dois quadros, cada um com uma nave inteira"
        />
        <LinhaDaIdeia
          icone={<Square size={20} />}
          caso="A folha com outro tamanho de quadro"
          revelado={visto.errado}
          resultado="Os cortes não bateram com o desenho"
        />
        <LinhaDaIdeia
          icone={<Film size={20} />}
          caso="Animar a folha certa"
          revelado={visto.anima}
          resultado="Os quadros trocaram, e o fogo pulsou"
        />
        <LinhaDaIdeia
          icone={<Box size={20} />}
          caso="A caixa de colisão com outro desenho"
          revelado={visto.caixa}
          resultado={`Continuou com ${largura} por ${altura}: 75% da nave`}
        />
      </div>
    </figure>
  )
}

export function LivreJeitoFolhaQuadros() {
  const { activity, state, dispatch, instruction } = useDiscovery()
  const f = state.jeitoFolhaQuadros
  const { tem, goals, completed, done } = useDescobertas(O_QUE_COMPARAR)
  const gesto = proximoGestoDaFolha(discoveryGuidance(activity, state)?.id, f)
  const ajuda = useId()
  const tom = (g: GestoDaFolha, ligado = false) =>
    gesto === g ? 'gesto' : ligado ? 'ligado' : 'ferramenta'
  const { largura, altura } = jeitoFolhaCaixa()
  return (
    <Frame
      title="A folha de quadros da nave"
      kind="folha-de-quadros"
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
              'Imagem',
              f.imagem === 'antiga'
                ? 'a de antes'
                : f.imagem === 'simples'
                  ? 'simples'
                  : `folha de ${f.quadro}`,
            ],
            ['Quadros', String(jeitoFolhaQuantos(f))],
            ['Caixa', f.caixa ? `${largura} por ${altura}` : 'escondida'],
          ]}
        />
      }
      stage={
        <SceneCenarioProvider cenario={activity.cenario}>
          <JeitoFolhaQuadrosStage state={state} cast={activity.cast} />
        </SceneCenarioProvider>
      }
      after={
        <IdeiaDaFolha
          visto={{
            simples: tem('squashed-sheet'),
            certo: tem('right-frame-size'),
            errado: tem('wrong-size-cuts'),
            anima: tem('animate-plays'),
            caixa: tem('box-stays'),
          }}
        />
      }
    >
      <p className="sz-discovery-small" id={ajuda}>
        A imagem minha-nave tem duas naves lado a lado. Escolha como ela entra no jogo.
      </p>
      <div className="sz-discovery-controls free-controls" aria-describedby={ajuda}>
        <SceneButton
          tom={tom('simples', f.imagem === 'simples')}
          aria-pressed={f.imagem === 'simples'}
          onClick={() => dispatch({ type: 'jeito-folha-simples' })}
        >
          <Image size={15} /> {BOTOES_DA_FOLHA.simples}
        </SceneButton>
        {JEITO_FOLHA_QUADROS.map((quadro) => {
          const aqui = f.imagem === 'folha' && f.quadro === quadro
          return (
            <SceneButton
              key={quadro}
              tom={tom(`q${quadro}`, aqui)}
              aria-pressed={aqui}
              onClick={() => dispatch({ type: 'jeito-folha-carregar', quadro })}
            >
              <Scissors size={15} /> {BOTOES_DA_FOLHA.quadro(quadro)}
            </SceneButton>
          )
        })}
      </div>
      <div className="sz-discovery-controls free-controls">
        <SceneButton
          tom={tom('animar', f.animando)}
          aria-pressed={f.animando}
          onClick={() => dispatch({ type: 'jeito-folha-animar', on: !f.animando })}
        >
          {f.animando ? <Pause size={15} /> : <Play size={15} />}{' '}
          {f.animando ? BOTOES_DA_FOLHA.parar : BOTOES_DA_FOLHA.animar}
        </SceneButton>
        <SceneButton
          tom={tom('caixa', f.caixa)}
          aria-pressed={f.caixa}
          onClick={() => dispatch({ type: 'jeito-folha-caixa', on: !f.caixa })}
        >
          <Box size={15} /> {f.caixa ? BOTOES_DA_FOLHA.esconder : BOTOES_DA_FOLHA.caixa}
        </SceneButton>
      </div>
      <Escolha<JeitoFolhaQps>
        label={BOTOES_DA_FOLHA.qps}
        valor={f.qps}
        opcoes={JEITO_FOLHA_QPS.map((qps) => ({ id: qps, label: String(qps) }))}
        onChange={(qps) => dispatch({ type: 'jeito-folha-qps', qps })}
      />
      <DicaLivre />
    </Frame>
  )
}
