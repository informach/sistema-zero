import { expect, test } from 'bun:test'
import {
  openScene,
  type SceneAction,
  type SceneStart,
  stepScene,
} from '@sistemazero/core/learning/scene'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { renderToStaticMarkup } from 'react-dom/server'
import { SceneCenarioProvider } from '../src/components/scene-cenario-context'
import { CollisionPairControls, CollisionPairStage } from '../src/components/scene-collision-pair'

function tela(acoes: SceneAction[], kids = true) {
  const inicio: SceneStart = { scene: 'collision-pair' }
  const state = acoes.reduce(
    (anterior, acao) => stepScene(inicio, anterior, acao),
    openScene(inicio),
  )
  const cena = (
    <SceneCenarioProvider cenario="nave">
      <CollisionPairStage state={state} />
      <CollisionPairControls state={state} dispatch={() => {}} />
    </SceneCenarioProvider>
  )
  return renderToStaticMarkup(kids ? <PecasDoKids>{cena}</PecasDoKids> : cena)
}

const passar: SceneAction = { type: 'advance', seconds: 1 }
test('Nave do Kids mostra a escolha e acompanha os grupos da simulação', () => {
  const comeco = tela([])
  expect(comeco).toContain('O tiro que encostou')
  expect(comeco).toContain('Passar 1 segundo')
  expect(comeco).toContain('0 0 800 450')
  expect(comeco.match(/fill="#a48bd6"/g)).toHaveLength(3)
  expect(comeco.match(/aria-pressed="true"/g)).toHaveLength(2)
  const todos = tela([passar])
  expect(todos).not.toContain('fill="#a48bd6"')
  expect(todos).not.toContain('fill="#65dfcf"')
  const dois = tela([
    { type: 'command-target', subject: 'shot', target: 'alias' },
    { type: 'command-target', subject: 'rock', target: 'alias' },
    passar,
  ])
  expect(dois.match(/fill="#a48bd6"/g)).toHaveLength(2)
  expect(dois.match(/fill="#65dfcf"/g)).toHaveLength(2)
})
test('fora do Kids mantém a bancada de colisão da aula', () => {
  const cena = tela([], false)
  expect(cena).toContain('tiros (o grupo inteiro)')
  expect(cena).not.toContain('kz-colisao')
})
