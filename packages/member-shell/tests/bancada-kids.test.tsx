import { expect, test } from 'bun:test'
import { createActivityLabState } from '@sistemazero/core/activity-labs'
import { createActivityLabInteraction } from '@sistemazero/core/activity-labs/editorial'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  AnswerCards,
  ControleDoJogo,
} from '../src/components/activity-library/games/faisca-game-kit'
import { ActivityLabFields } from '../src/components/activity-library/labs/activity-lab-fields'

test('a bancada usa a régua do Kids, sem trocar o formulário das outras plataformas', () => {
  const { config } = createActivityLabInteraction({
    family: 'L01',
    mode: 'agrupar-e-contar',
    grade: 2,
    variant: 0,
  })
  const lab = (
    <ActivityLabFields
      id="lab"
      config={config}
      state={createActivityLabState(config)}
      disabled={false}
      onChange={() => {}}
    />
  )
  const html = renderToStaticMarkup(<PecasDoKids>{lab}</PecasDoKids>)
  expect(html.match(/aria-current="step"/g)).toHaveLength(1)
  expect(html.match(/sz-lab-etapa/g)).toHaveLength(5)
  expect(html).toContain('kz-bancada-acao')
  expect(html).toContain('kz-botao--seguir')
  expect(renderToStaticMarkup(lab)).not.toContain('kz-bancada-acao')
})

test('a escolha é distinta de acerto ou erro e a geometria da carta é preservada', () => {
  const cards = (marks: string[]) =>
    renderToStaticMarkup(
      <PecasDoKids>
        <AnswerCards
          label="Escolha"
          value={2}
          options={[1, 2, 3]}
          disabled={false}
          marks={new Set(marks)}
          onPick={() => {}}
        />
      </PecasDoKids>,
    )
  expect(cards([]).match(/kz-jogo-acao/g)).toHaveLength(3)
  expect(cards([])).not.toContain('data-resultado')
  expect(cards(['carta-2']).match(/data-resultado="quase"/g)).toHaveLength(1)
  const item = (
    <ControleDoJogo type="button" disabled certo style={{ left: 16, width: 90, background: 'red' }}>
      Dois
    </ControleDoJogo>
  )
  const html = renderToStaticMarkup(<PecasDoKids>{item}</PecasDoKids>)
  expect(html).toContain('data-resultado="certo"')
  expect(html).toContain('disabled')
  expect(html).toContain('left:16px')
  expect(html).toContain('width:90px')
  expect(html).not.toContain('background:red')
  expect(renderToStaticMarkup(item)).toContain('background:red')
})
