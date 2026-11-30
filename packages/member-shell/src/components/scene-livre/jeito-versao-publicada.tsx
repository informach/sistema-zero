'use client'

import {
  discoveryGuidance,
  JEITO_PARTIDA_NAVE,
  JEITO_PUBLICADA_FRASES,
  type SceneState,
} from '@sistemazero/core/learning/scene'
import {
  Camera,
  CornerDownLeft,
  MessageSquareText,
  PartyPopper,
  RefreshCw,
  Target,
  Upload,
  Zap,
} from 'lucide-react'
import { useId } from 'react'
import { SceneCenarioProvider } from '../scene-cenario-context'
import { Frame, SceneButton, useDiscovery } from '../scene-discovery-frame'
import { BOTOES_DA_PUBLICADA, JeitoVersaoPublicadaStage } from '../scene-jeito-versao-publicada'
import { DicaLivre, LinhaDaIdeia, Numeros, useDescobertas } from './nave-b-comum'

/**
 * A versão publicada (`jeito-versao-publicada`, Aula 8 de O Jogo do Meu Jeito, 29/11/2026) em
 * exploração livre: só a IDEIA, no molde da `jeito-folha-quadros`. O projeto e o Mural lado a lado;
 * a criança envia e compartilha, troca a frase da vitória do projeto, envia a versão nova e compartilha
 * outra vez e testa a partida inteira. O botão "Enviar e compartilhar" junta os dois passos da aula.
 * Cada linha da figura "O jogo no Mural" só se revela depois de a criança ver aquele caso. Falas:
 * `jeito/versao-publicada-guia.ts` do core.
 */

const O_QUE_COMPARAR: Record<string, string> = {
  snapshot: 'Envie, compartilhe e compare o projeto com o Mural.',
  'change-not-published': 'Com o jogo no Mural, troque a frase do projeto.',
  'republish-updates': 'Envie a versão nova, compartilhe outra vez e compare.',
  'full-test-path': 'Teste a abertura, a partida, o resultado e o recomeço.',
}

type Publicada = Pick<SceneState['jeitoVersaoPublicada'], 'frase' | 'mural' | 'tela'>

/** O botão em destaque é o gesto que a fala do Zappy pede agora. */
export type GestoDaPublicada = 'publicar' | 'enter' | 'batida' | `frase-${number}` | null

/** A primeira frase diferente da do projeto e da do Mural. */
const outraFrase = (v: Publicada) =>
  Math.max(
    0,
    JEITO_PUBLICADA_FRASES.findIndex((f) => f !== v.frase && f !== v.mural),
  )

export function proximoGestoDaPublicada(fala: string | undefined, v: Publicada): GestoDaPublicada {
  if (!fala || fala === 'jeito-versao-publicada-complete') return null
  const teste =
    fala === 'jeito-versao-publicada-start'
      ? 'copia'
      : fala.startsWith('jeito-versao-publicada-ask-')
        ? fala.slice('jeito-versao-publicada-ask-'.length)
        : fala.split('-then-')[1]
  switch (teste) {
    case 'copia':
      return 'publicar'
    case 'muda':
      return v.mural === null ? 'publicar' : `frase-${outraFrase(v)}`
    case 'atualiza':
      if (v.mural === null) return 'publicar'
      return v.mural === v.frase ? `frase-${outraFrase(v)}` : 'publicar'
    case 'teste':
      return v.tela === 'jogando' ? 'batida' : 'enter'
    default:
      return null
  }
}

/** A ideia: o que cada caso mostrou, revelado depois do teste. */
function IdeiaDaPublicada({
  visto,
}: {
  visto: { copia: boolean; muda: boolean; atualiza: boolean; teste: boolean }
}) {
  return (
    <figure className="sz-scene-regra door-rule">
      <figcaption className="sz-scene-regra-titulo">O jogo no Mural</figcaption>
      <div className="memory-actions">
        <LinhaDaIdeia
          icone={<Camera size={20} />}
          caso="Enviar e compartilhar o jogo"
          revelado={visto.copia}
          resultado="O Mural guardou uma cópia do jogo daquele instante"
        />
        <LinhaDaIdeia
          icone={<MessageSquareText size={20} />}
          caso="Mudar o projeto depois de compartilhar"
          revelado={visto.muda}
          resultado="O Mural continuou com a versão de antes"
        />
        <LinhaDaIdeia
          icone={<RefreshCw size={20} />}
          caso="Enviar a versão nova e compartilhar outra vez"
          revelado={visto.atualiza}
          resultado="A cópia do Mural trocou pela versão de agora"
        />
        <LinhaDaIdeia
          icone={<PartyPopper size={20} />}
          caso="A partida inteira"
          revelado={visto.teste}
          resultado="A abertura, o jogo, o resultado e o recomeço funcionaram juntos"
        />
      </div>
    </figure>
  )
}

export function LivreJeitoVersaoPublicada() {
  const { activity, state, dispatch, instruction } = useDiscovery()
  const v = state.jeitoVersaoPublicada
  const { tem, goals, completed, done } = useDescobertas(O_QUE_COMPARAR)
  const gesto = proximoGestoDaPublicada(discoveryGuidance(activity, state)?.id, v)
  const ajuda = useId()
  const tom = (g: GestoDaPublicada, ligado = false) =>
    g !== null && gesto === g ? 'gesto' : ligado ? 'ligado' : 'ferramenta'
  const jogando = v.tela === 'jogando'
  return (
    <Frame
      title="O projeto e o Mural"
      kind="versao-publicada"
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
            ['Acertos', `${v.acertos} de ${JEITO_PARTIDA_NAVE.meta}`],
            ['Vidas', String(v.vidas)],
            ['Mural', v.versao === 0 ? 'vazio' : `versão ${v.versao}`],
          ]}
        />
      }
      stage={
        <SceneCenarioProvider cenario={activity.cenario}>
          <JeitoVersaoPublicadaStage state={state} cast={activity.cast} />
        </SceneCenarioProvider>
      }
      after={
        <IdeiaDaPublicada
          visto={{
            copia: tem('snapshot'),
            muda: tem('change-not-published'),
            atualiza: tem('republish-updates'),
            teste: tem('full-test-path'),
          }}
        />
      }
    >
      <p className="sz-discovery-small" id={ajuda}>
        O projeto fica à esquerda, e o Mural, à direita. Enviar e compartilhar junta os dois passos
        da aula: enviar a versão à equipe e compartilhar no Mural.
      </p>
      <div className="sz-discovery-controls free-controls" aria-describedby={ajuda}>
        <SceneButton
          tom={tom('publicar')}
          onClick={() => dispatch({ type: 'jeito-publicada-publicar' })}
        >
          <Upload size={15} /> {BOTOES_DA_PUBLICADA.publicar}
        </SceneButton>
        <SceneButton
          tom={tom('enter')}
          fechado={jogando}
          onClick={() => dispatch({ type: 'jeito-publicada-enter' })}
        >
          <CornerDownLeft size={15} /> {BOTOES_DA_PUBLICADA.enter}
        </SceneButton>
        <SceneButton
          fechado={!jogando}
          onClick={() => dispatch({ type: 'jeito-publicada-acertar' })}
        >
          <Target size={15} /> {BOTOES_DA_PUBLICADA.acertar}
        </SceneButton>
        <SceneButton
          tom={tom('batida')}
          fechado={!jogando}
          onClick={() => dispatch({ type: 'jeito-publicada-batida' })}
        >
          <Zap size={15} /> {BOTOES_DA_PUBLICADA.batida}
        </SceneButton>
      </div>
      <fieldset className="sz-discovery-controls free-controls">
        <legend className="sz-discovery-small">{BOTOES_DA_PUBLICADA.frase}</legend>
        {JEITO_PUBLICADA_FRASES.map((frase, i) => (
          <SceneButton
            key={frase}
            tom={tom(`frase-${i}`, v.frase === frase)}
            aria-pressed={v.frase === frase}
            onClick={() => dispatch({ type: 'jeito-publicada-frase', frase })}
          >
            <MessageSquareText size={15} /> {frase}
          </SceneButton>
        ))}
      </fieldset>
      <DicaLivre />
    </Frame>
  )
}
