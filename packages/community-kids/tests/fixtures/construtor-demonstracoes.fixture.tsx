import { expect, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import {
  type ActivityFaiscaGameState,
  createFaiscaGameState,
  type FaiscaGameConfig,
} from '@sistemazero/core/activity-games'
import { CONSTRUTOR_ANO_AVANCADO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-construtor-ano-avancado'
import { CONSTRUTOR_ANO_BASICO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-construtor-ano-basico'
import { CONSTRUTOR_ANO_INTERMEDIARIO_ACTIVITIES } from '@sistemazero/core/activity-games/catalog-construtor-ano-intermediario'
import { FaiscaGameFields } from '@sistemazero/member-shell/components/activity-library/games/faisca-game-fields'
import { acharAlvo, tocar } from '../../src/components/kids/jogos/demonstracao'
import { roteiroNaRodada } from '../../src/components/kids/jogos/demonstracoes'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')

const NIVEIS = {
  básico: CONSTRUTOR_ANO_BASICO_ACTIVITIES,
  intermediário: CONSTRUTOR_ANO_INTERMEDIARIO_ACTIVITIES,
  avançado: CONSTRUTOR_ANO_AVANCADO_ACTIVITIES,
}

/** Faz a demonstração inteira na tela de verdade; devolve o que a mão não conseguiu fazer. */
async function demonstrar(config: FaiscaGameConfig): Promise<string[]> {
  const roteiro = roteiroNaRodada(config)
  if (!roteiro) return ['sem demonstração']
  const caixa = document.createElement('div')
  document.body.append(caixa)
  const root = createRoot(caixa)
  let state: ActivityFaiscaGameState = createFaiscaGameState(roteiro.exemplo)
  const desenhar = () =>
    root.render(
      <FaiscaGameFields
        id="demonstracao"
        config={roteiro.exemplo}
        state={state}
        disabled={false}
        marks={new Set()}
        onChange={(novo) => {
          state = novo
          desenhar()
        }}
        onSay={() => undefined}
      />,
    )
  const achados: string[] = []
  await act(async () => desenhar())
  for (const passo of roteiro.passos) {
    const peca = acharAlvo(caixa, passo)
    if (!peca) {
      achados.push(`não achou ${passo.alvo}`)
      continue
    }
    if (passo.aponta) continue
    if (peca.matches(':disabled, [aria-disabled="true"]')) achados.push(`parado: ${passo.alvo}`)
    const antes = caixa.innerHTML
    await act(async () => tocar(peca))
    if (caixa.innerHTML === antes) achados.push(`nada mudou: ${passo.alvo}`)
  }
  await act(async () => root.unmount())
  caixa.remove()
  return achados
}

for (const [nivel, jogos] of Object.entries(NIVEIS))
  test(`Construtor ${nivel}: a mão acha cada peça, e cada toque muda a tela`, async () => {
    const ruins: string[] = []
    for (const jogo of jogos)
      for (const [i, { config }] of jogo.rounds.entries())
        for (const achado of await demonstrar(config))
          ruins.push(`${jogo.number}.${i + 1} ${jogo.title}: ${achado}`)
    expect(ruins).toEqual([])
  }, 30_000)
