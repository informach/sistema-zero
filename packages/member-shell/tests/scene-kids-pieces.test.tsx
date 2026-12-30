import { expect, test } from 'bun:test'
import { openScene, stepScene } from '@sistemazero/core/learning/scene'
import { PecasDoKids } from '@sistemazero/ui/kids'
import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { SceneButton } from '../src/components/exploration-stage'
import { Medida } from '../src/components/scene-bench'
import { FoundCounterStage } from '../src/components/scene-found-counter'
import { OpcaoDaCena, PlacarDaCena } from '../src/components/scene-pieces'
import { ScreenReaderStage } from '../src/components/scene-stages'

const kids = (children: ReactNode) => renderToStaticMarkup(<PecasDoKids>{children}</PecasDoKids>)

test('o gesto da cena usa a ação principal do Kids e o botão da casa nos demais aplicativos', () => {
  const acao = <SceneButton tom="gesto">Pular</SceneButton>
  expect(kids(acao)).toContain('kz-botao--seguir')
  expect(renderToStaticMarkup(acao)).toContain('data-slot="button"')
  expect(renderToStaticMarkup(acao)).not.toContain('kz-cena-controle')
  const fechado = kids(
    <SceneButton tom="gesto" fechado aria-describedby="motivo">
      Pular
    </SceneButton>,
  )
  expect(fechado).toContain('aria-disabled="true"')
  expect(fechado).toContain('aria-describedby="motivo"')
  expect(fechado).not.toMatch(/\sdisabled=/)
  expect(fechado).not.toContain('kz-botao--seguir')
})
test('a escolha continua um botão com o estado e o rótulo originais', () => {
  const html = kids(
    <OpcaoDaCena type="button" aria-current="true" aria-disabled>
      O Dino pula
    </OpcaoDaCena>,
  )
  expect(html).toContain('<button')
  expect(html).toContain('kz-carta')
  expect(html).toContain('aria-current="true"')
  expect(html).toContain('aria-disabled="true"')
  expect(html).toContain('O Dino pula')
})
test('o valor do jardim fica no HTML no Kids e acompanha o motor, inclusive ao recomeçar', () => {
  const a = { scene: 'found-counter' } as const
  const achou = stepScene(a, openScene(a), { type: 'find-character', id: 1 })
  for (const state of [openScene(a), achou, stepScene(a, achou, { type: 'restart-search' })]) {
    const html = kids(<FoundCounterStage state={state} />)
    expect(html.match(/data-placar="achados"/g)).toHaveLength(1)
    expect(html).toContain(`<strong>${state.match.points}</strong>`)
    expect(html).toContain(`Achados está em ${state.match.points}`)
  }
  expect(kids(<PlacarDaCena tipo="estrelas" valor={0} />)).toContain('<strong>0</strong>')
})
test('as duas alternativas à régua e a transcrição continuam disponíveis', () => {
  const html = kids(<Medida label="altura" value={4} min={1} max={10} onChange={() => {}} />)
  expect(html.match(/kz-cena-controle/g)).toHaveLength(2)
  expect(html).toContain('type="range"')
  const voz = kids(<ScreenReaderStage interactive state={openScene({ scene: 'screen-reader' })} />)
  expect(voz).toContain('role="status"')
  expect(voz).toContain('sz-cena-voz')
  expect(voz).toContain('aria-disabled="true"')
})
