'use client'

import {
  discoveryGuidance,
  JEITO_VETOR,
  JEITO_VETOR_CONTORNOS,
  JEITO_VETOR_NOME_DA_COR,
  JEITO_VETOR_NUMEROS,
  JEITO_VETOR_PREENCHIMENTOS,
  JEITO_VETOR_TAMANHOS,
  type JeitoVetorContorno,
  type JeitoVetorPreenchimento,
  type JeitoVetorTamanho,
  jeitoVetorPonta,
  type SceneState,
} from '@sistemazero/core/learning/scene'
import { PaintBucket, PenTool, Scissors, Spline, ZoomIn } from 'lucide-react'
import { type ReactNode, useId } from 'react'
import { SceneCenarioProvider } from '../scene-cenario-context'
import { Frame, SceneButton, useDiscovery } from '../scene-discovery-frame'
import { BOTOES_DO_VETOR, curvaDoPonto, JeitoVetorFormasStage } from '../scene-jeito-vetor-formas'
import { DicaLivre, LinhaDaIdeia, Numeros, useDescobertas } from './nave-b-comum'

/**
 * A pedra de vetor (`jeito-vetor-formas`, Aula 4 de O Jogo do Meu Jeito, 29/11/2026) em exploração
 * livre: só a IDEIA, no molde da folha de quadros. A pedra abre com os 6 pontos em canto, o caminho
 * fechado, o Preenchimento cinza, o Contorno escuro e 64 por 64. Cada linha da figura "A pedra feita
 * de formas" só se revela depois de a criança ver aquele caso. Falas: `jeito/vetor-formas-guia.ts`
 * do core.
 */

const O_QUE_COMPARAR: Record<string, string> = {
  'curve-rounds': 'Deixe um ponto suave e compare com o canto de antes.',
  'open-no-fill': 'Abra o caminho da pedra e olhe a linha da borda entre o ponto 6 e o ponto 1.',
  'fill-vs-stroke': 'Troque o Preenchimento e o Contorno e compare onde cada cor aparece.',
  'vector-scales-smooth': 'Aumente o tamanho da pedra e olhe a borda de perto.',
}

type Vetor = Pick<
  SceneState['jeitoVetorFormas'],
  'ponto' | 'curvas' | 'aberto' | 'preenchimento' | 'contorno' | 'tamanho' | 'trocas'
>

/**
 * O controle em destaque é o gesto que a fala do Zappy pede agora: o controle que ainda falta para o
 * teste da fala e, pronto, o gesto do teste. O teste vem do convite (`-then-<próximo>`,
 * `-ask-<teste>`) ou do começo.
 */
export type GestoDoVetor =
  | `ponto-${number}`
  | 'curva'
  | 'abrir'
  | 'fechar'
  | `preenchimento-${JeitoVetorPreenchimento}`
  | `contorno-${JeitoVetorContorno}`
  | `tamanho-${JeitoVetorTamanho}`
  | null
export function proximoGestoDoVetor(fala: string | undefined, f: Vetor): GestoDoVetor {
  if (!fala || fala === 'jeito-vetor-formas-complete') return null
  const teste =
    fala === 'jeito-vetor-formas-start'
      ? 'curva'
      : fala.startsWith('jeito-vetor-formas-ask-')
        ? fala.slice('jeito-vetor-formas-ask-'.length)
        : fala.split('-then-')[1]
  const pedraSome = f.contorno === 'sem-cor' && f.preenchimento === 'sem-cor'
  switch (teste) {
    case 'curva': {
      if (pedraSome) return 'contorno-escuro'
      const p = f.ponto
      if (p !== null && !f.curvas.includes(p) && !jeitoVetorPonta(f, p)) return 'curva'
      const livre = ([2, 3, 4, 5] as const).find((n) => !f.curvas.includes(n))
      return livre ? `ponto-${livre}` : null
    }
    case 'aberto':
      if (f.aberto) return 'fechar'
      if (f.contorno === 'sem-cor') return 'contorno-escuro'
      return 'abrir'
    case 'cores':
      if (!f.trocas.includes('preenchimento'))
        return `preenchimento-${f.preenchimento === 'marrom' ? 'cinza' : 'marrom'}`
      return `contorno-${f.contorno === 'sem-cor' ? 'escuro' : 'sem-cor'}`
    case 'tamanho':
      if (pedraSome) return 'contorno-escuro'
      return `tamanho-${f.tamanho < 128 ? 128 : f.tamanho < 192 ? 192 : 64}`
    default:
      return null
  }
}

/** A ideia: o que cada caso da pedra fez, revelado depois do teste dele. */
function IdeiaDoVetor({
  visto,
}: {
  visto: { curva: boolean; aberto: boolean; cores: boolean; tamanho: boolean }
}) {
  return (
    <figure className="sz-scene-regra door-rule">
      <figcaption className="sz-scene-regra-titulo">A pedra feita de formas</figcaption>
      <div className="memory-actions">
        <LinhaDaIdeia
          icone={<Spline size={20} />}
          caso="Um ponto suave"
          revelado={visto.curva}
          resultado="O canto pontudo ficou arredondado"
        />
        <LinhaDaIdeia
          icone={<Scissors size={20} />}
          caso="O caminho aberto"
          revelado={visto.aberto}
          resultado="A cor de dentro continuou, mas a linha da borda ficou aberta: fechar o caminho é o que fecha o contorno"
        />
        <LinhaDaIdeia
          icone={<PaintBucket size={20} />}
          caso="O Preenchimento e o Contorno"
          revelado={visto.cores}
          resultado="O Preenchimento pinta o lado de dentro, e o Contorno pinta a borda"
        />
        <LinhaDaIdeia
          icone={<ZoomIn size={20} />}
          caso="A pedra bem maior"
          revelado={visto.tamanho}
          resultado="A borda continuou lisa, sem degraus"
        />
      </div>
    </figure>
  )
}

/** Um grupo de escolhas com o destaque do gesto que a fala pede. */
function Grupo<T extends string | number>({
  label,
  opcoes,
  atual,
  gesto,
  prefixo,
  onChange,
}: {
  label: string
  opcoes: readonly { id: T; label: ReactNode }[]
  atual: T | null
  gesto: GestoDoVetor
  prefixo: string
  onChange: (valor: T) => void
}) {
  return (
    <fieldset className="rounded-2xl border border-border px-2.5 py-2 text-sm font-semibold">
      <legend className="px-1">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {opcoes.map((o) => (
          <SceneButton
            key={String(o.id)}
            className="min-w-11"
            aria-current={o.id === atual ? 'true' : undefined}
            tom={
              gesto === `${prefixo}-${o.id}` ? 'gesto' : o.id === atual ? 'ligado' : 'ferramenta'
            }
            onClick={() => onChange(o.id)}
          >
            {o.label}
          </SceneButton>
        ))}
      </div>
    </fieldset>
  )
}

export function LivreJeitoVetorFormas() {
  const { activity, state, dispatch, instruction } = useDiscovery()
  const f = state.jeitoVetorFormas
  const { tem, goals, completed, done } = useDescobertas(O_QUE_COMPARAR)
  const gesto = proximoGestoDoVetor(discoveryGuidance(activity, state)?.id, f)
  const ajuda = useId()
  const curva = curvaDoPonto(f)
  const tom = (g: GestoDoVetor, ligado = false) =>
    gesto === g ? 'gesto' : ligado ? 'ligado' : 'ferramenta'
  return (
    <Frame
      title="A pedra de vetor"
      kind="pedra-de-vetor"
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
            ['Caminho', f.aberto ? 'aberto' : 'fechado'],
            ['Pontos suaves', String(f.curvas.length)],
            ['Tamanho', `${f.tamanho} por ${f.tamanho}`],
          ]}
        />
      }
      stage={
        <SceneCenarioProvider cenario={activity.cenario}>
          <JeitoVetorFormasStage state={state} cast={activity.cast} />
        </SceneCenarioProvider>
      }
      after={
        <IdeiaDoVetor
          visto={{
            curva: tem('curve-rounds'),
            aberto: tem('open-no-fill'),
            cores: tem('fill-vs-stroke'),
            tamanho: tem('vector-scales-smooth'),
          }}
        />
      }
    >
      <p className="sz-discovery-small" id={ajuda}>
        {`A pedra é uma forma de vetor num quadro de ${JEITO_VETOR.quadro} por ${JEITO_VETOR.quadro}, com 6 pontos.`}
      </p>
      <div className="sz-discovery-controls free-controls" aria-describedby={ajuda}>
        <Grupo
          label={BOTOES_DO_VETOR.ponto}
          opcoes={JEITO_VETOR_NUMEROS.map((ponto) => ({ id: ponto, label: String(ponto) }))}
          atual={f.ponto}
          gesto={gesto}
          prefixo="ponto"
          onChange={(ponto) => dispatch({ type: 'jeito-vetor-ponto', ponto })}
        />
      </div>
      <div className="sz-discovery-controls free-controls">
        <SceneButton
          tom={tom('curva')}
          fechado={f.ponto === null}
          onClick={() => dispatch({ type: 'jeito-vetor-curva', on: curva.on })}
        >
          <Spline size={15} /> {curva.rotulo}
        </SceneButton>
        <SceneButton
          tom={tom(f.aberto ? 'fechar' : 'abrir', f.aberto)}
          aria-pressed={f.aberto}
          onClick={() => dispatch({ type: 'jeito-vetor-caminho', aberto: !f.aberto })}
        >
          <PenTool size={15} /> {f.aberto ? BOTOES_DO_VETOR.fechar : BOTOES_DO_VETOR.abrir}
        </SceneButton>
      </div>
      <Grupo
        label={BOTOES_DO_VETOR.preenchimento}
        opcoes={JEITO_VETOR_PREENCHIMENTOS.map((cor) => ({
          id: cor,
          label: JEITO_VETOR_NOME_DA_COR[cor],
        }))}
        atual={f.preenchimento}
        gesto={gesto}
        prefixo="preenchimento"
        onChange={(cor) => dispatch({ type: 'jeito-vetor-preenchimento', cor })}
      />
      <Grupo
        label={BOTOES_DO_VETOR.contorno}
        opcoes={JEITO_VETOR_CONTORNOS.map((cor) => ({
          id: cor,
          label: JEITO_VETOR_NOME_DA_COR[cor],
        }))}
        atual={f.contorno}
        gesto={gesto}
        prefixo="contorno"
        onChange={(cor) => dispatch({ type: 'jeito-vetor-contorno', cor })}
      />
      <Grupo
        label={BOTOES_DO_VETOR.tamanho}
        opcoes={JEITO_VETOR_TAMANHOS.map((tamanho) => ({ id: tamanho, label: String(tamanho) }))}
        atual={f.tamanho}
        gesto={gesto}
        prefixo="tamanho"
        onChange={(tamanho) => dispatch({ type: 'jeito-vetor-tamanho', tamanho })}
      />
      <DicaLivre />
    </Frame>
  )
}
