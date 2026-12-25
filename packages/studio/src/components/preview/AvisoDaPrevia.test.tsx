import { afterEach, expect, mock, test } from 'bun:test'
import { PecasDoKids } from '@sistemazero/ui/kids'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ProRunState } from '../../state/proRun'
import { STANDALONE_CONFIG, StudioConfigProvider } from '../../studio/config'
import { AvisoDaPrevia } from './AvisoDaPrevia'
import { ProStageState } from './ProStageState'

afterEach(cleanup)

const nada = () => {}
const parar = mock(nada)
const travou = (
  <AvisoDaPrevia
    urgente
    titulo="O jogo parece travado"
    texto="Os seus blocos estão guardados."
    acoes={[
      { rotulo: 'Parar', papel: 'tirar', onClick: parar },
      { rotulo: 'Continuar esperando', papel: 'outro', onClick: nada },
    ]}
  />
)

test('no Kids e fora dele o recado e os botões são os mesmos', () => {
  for (const tela of [<PecasDoKids key="kids">{travou}</PecasDoKids>, travou]) {
    const view = render(tela)
    expect(view.getByRole('alert').textContent).toContain('Os seus blocos estão guardados.')
    expect(view.getAllByRole('button').map((b) => b.textContent)).toEqual([
      'Parar',
      'Continuar esperando',
    ])
    fireEvent.click(view.getByRole('button', { name: 'Parar' }))
    cleanup()
  }
  expect(parar).toHaveBeenCalledTimes(2)
})

function palco(state: Partial<ProRunState>, acoes: { rodar?: () => void; ver?: () => void } = {}) {
  render(
    <StudioConfigProvider value={{ ...STANDALONE_CONFIG, explorador: true }}>
      <PecasDoKids>
        <ProStageState
          state={{ phase: 'idle', canRun: true, canStop: false, ...state } as ProRunState}
          subject="game"
          flavor="classic"
          onRun={acoes.rodar}
          onSeeProblem={acoes.ver}
          seeProblemKey="stage.showBlock"
        />
      </PecasDoKids>
    </StudioConfigProvider>,
  )
}

test('parado, no Kids: diz o que apertar e o botão roda', () => {
  const rodar = mock(nada)
  palco({}, { rodar })
  expect(screen.getByRole('status').textContent).toContain('Aperte Rodar para ver seu jogo')
  fireEvent.click(screen.getByRole('button', { name: 'Rodar o jogo' }))
  expect(rodar).toHaveBeenCalledTimes(1)
})

test('parou no meio, no Kids: a dica, rodar de novo, mostrar o bloco e o texto técnico fechado', () => {
  const ver = mock(nada)
  palco(
    { phase: 'error', errorKind: 'runtime', errorHint: 'Falta um valor.', error: 'x is undefined' },
    { rodar: nada, ver },
  )
  expect(screen.getByRole('alert').textContent).toContain('Opa, o jogo parou')
  expect(screen.getByText('Falta um valor.') !== null).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Mostrar o bloco' }))
  expect(ver).toHaveBeenCalledTimes(1)
  expect(screen.getByRole('button', { name: 'Rodar de novo' }) !== null).toBe(true)
  expect(document.querySelector('details')?.open).toBe(false)
})
