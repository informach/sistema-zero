import { expect, test } from 'bun:test'
import {
  type ExperimentationActivity,
  openScene,
  type SceneAction,
  sceneStart,
  stepScene,
} from '@sistemazero/core/learning/scene'
import { renderToStaticMarkup } from 'react-dom/server'
import { ExperimentoDoKids, temExperimentoDoKids } from '../src/components/experimentos-do-kids'
import { DiscoveryContext } from '../src/components/scene-discovery-context'

const nave: ExperimentationActivity = {
  type: 'experimentation',
  scene: 'collision-pair',
  cenario: 'nave',
  setup: { freeExploration: true, goals: ['whole-group', 'just-the-pair', 'others-stay'] },
}
const dino: ExperimentationActivity = {
  type: 'experimentation',
  scene: 'gravity',
  cenario: 'corre-dino',
  setup: { freeExploration: true, goals: ['floating', 'landed'] },
}
function tela(activity: ExperimentationActivity, ...passos: SceneAction[]) {
  const start = sceneStart(activity)
  const state = passos.reduce((s, a) => stepScene(start, s, a), openScene(start))
  return renderToStaticMarkup(
    <DiscoveryContext.Provider
      value={{
        activity,
        state,
        dispatch: () => {},
        instruction: 'Explore',
        running: false,
        setRunning: () => {},
        dialogue: () => null,
        tools: null,
      }}
    >
      <ExperimentoDoKids dica="Dica" pista={null} desfazer="Desfazer" />
    </DiscoveryContext.Provider>,
  )
}
test('a bancada especial só atende os cenários e metas previstos', () => {
  for (const a of [nave, dino]) {
    expect(temExperimentoDoKids(a)).toBe(true)
    expect(temExperimentoDoKids({ ...a, cenario: undefined })).toBe(false)
    expect(
      temExperimentoDoKids({
        ...a,
        setup: { goals: [a.scene === 'gravity' ? 'floating' : 'whole-group'] },
      }),
    ).toBe(false)
  }
})
test('a nave mostra os grupos reais antes e depois da trombada e ao recomeçar', () => {
  const segundo: SceneAction = { type: 'advance', seconds: 1 }
  const inicio = tela(nave)
  expect(inicio).toContain('Passar 1 segundo')
  expect(inicio).toContain('Conferir')
  const fim = tela(nave, segundo)
  expect(fim).toContain('Tiros no jogo: 0')
  expect(fim).toContain('Pedras no jogo: 0')
  expect(tela(nave, segundo, { type: 'restart-case' })).not.toContain('Tiros no jogo: 0')
})
test('altura e controles do Dino acompanham o salto', () => {
  const inicio = tela(dino)
  for (const nome of [
    'Pular',
    'Gravidade',
    'Ligada',
    'Desligada',
    'Conferir',
    'Desfazer',
    'Dica',
    'Altura do Dino: 0',
  ])
    expect(inicio).toContain(nome)
  expect(
    tela(dino, { type: 'jump', input: 'tap' }, { type: 'advance', seconds: 0.3 }),
  ).not.toContain('Altura do Dino: 0')
})
