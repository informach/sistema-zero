/**
 * O computador das atividades numa página solta: `bun playground/computador.mjs`. Mostra qualquer
 * rodada em qualquer passo do caminho certo: `?m=<arquivo>&a=<chave>&r=<rodada>&n=<ações>`.
 */
import type { ActivityInteractionView } from '@sistemazero/core/activity-attempts'
import type { ActivityFaiscaGameState, FaiscaGameConfig } from '@sistemazero/core/activity-games'
import { createFaiscaGameState } from '@sistemazero/core/activity-games'
import { reproduzir, simLogica } from '@sistemazero/core/activity-games/simulador'
import { BarraDoJogo } from '@sistemazero/ui/kids/jogo'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { FaiscaGameStage } from '../src/components/activity-library/games/faisca-game-stage'
import { Placa, Voltar } from '../src/components/kids'
import { type AulaDaAmostra, PaginaDaAula } from './computador-aula'

const pedido = new URLSearchParams(location.search)
const missoes = (window as unknown as { MISSOES: Missao[] }).MISSOES
interface Missao {
  arquivo: string
  chave: string
  rodada: number
  prompt: string
  hints: string[]
  config: Extract<FaiscaGameConfig, { mechanic: 'simulador' }>
  solution: { example: [string, string][] }
}
const missao =
  missoes.find(
    (m) =>
      m.arquivo === pedido.get('m') &&
      m.chave === pedido.get('a') &&
      m.rodada === Number(pedido.get('r') ?? 1),
  ) ?? (missoes[0] as Missao)
const { solution, prompt, hints } = missao
/** `faixa=` mostra a mesma missão com a cara de outra faixa. */
const config = { ...missao.config, band: (pedido.get('faixa') ?? missao.config.band) as never }
document.documentElement.dataset.band = config.band
document.documentElement.dataset.community = 'kids'

function Pagina() {
  const n = pedido.get('n')
  const [state, mudar] = useState<ActivityFaiscaGameState>(() => {
    const vazio = createFaiscaGameState(config)
    return {
      ...vazio,
      play: {
        mechanic: 'simulador',
        id: config.id,
        steps: solution.example.slice(0, n === 'tudo' ? undefined : Number(n ?? 0)),
      } as ActivityFaiscaGameState['play'],
    }
  })
  const [result, dar] = useState<ActivityInteractionView>()
  const [dicas, contar] = useState(0)
  const aula = pedido.get('modo') === 'aula'
  // O jogador automático (`computador-jogar.mjs`) lê daqui o computador por dentro.
  const { steps } = state.play as unknown as { steps: [string, string][] }
  Object.assign(window, {
    PC: { config, solution, steps, s: reproduzir(config, steps), passou: result?.result },
  })
  const conferir = () => {
    const r = simLogica.evaluate(config, solution as never, state.play as never)
    dar({
      result: r.result,
      feedback: r.feedback,
      marks: r.marks ?? [],
      recordedAt: new Date().toISOString(),
    } as unknown as ActivityInteractionView)
  }
  return (
    <FaiscaGameStage
      stepId="amostra"
      prompt={prompt}
      hints={hints}
      config={config}
      state={state}
      result={result}
      disabled={false}
      readOnly={false}
      canCheck
      delayed={false}
      hintCount={dicas}
      onHint={() => contar(dicas + 1)}
      onChange={(s) => {
        dar(undefined)
        mudar(s)
      }}
      onDecide={mudar}
      onReset={() => {
        dar(undefined)
        mudar(createFaiscaGameState(config))
      }}
      onCheck={conferir}
      naAula={aula}
      tela={
        aula
          ? undefined
          : {
              barra: (apoio) => (
                <BarraDoJogo
                  voltar={<Voltar href="#">Trilha</Voltar>}
                  placa={<Placa nome={config.title} lugar={missao.arquivo} cor="roxo" />}
                  apoio={apoio}
                />
              ),
              conferindo: false,
              comDesfazer: true,
            }
      }
    />
  )
}
const raiz = document.getElementById('app')
const aulas = (window as unknown as { AULAS: AulaDaAmostra[] }).AULAS
const amostra = aulas.find((a) => a.aula === pedido.get('aula'))
if (raiz)
  createRoot(raiz).render(
    amostra ? (
      <PaginaDaAula
        amostra={{ ...amostra, faixa: pedido.get('faixa') ?? amostra.faixa }}
        parte={Number(pedido.get('parte') ?? amostra.sections.length)}
        feitos={Number(pedido.get('feitos') ?? 0)}
        aberta={pedido.has('aberta')}
      />
    ) : (
      <Pagina />
    ),
  )
