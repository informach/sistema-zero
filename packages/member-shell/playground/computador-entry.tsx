/**
 * O computador das atividades numa página solta: `bun playground/computador.mjs`. Mostra qualquer
 * rodada em qualquer passo do caminho certo: `?m=<arquivo>&a=<chave>&r=<rodada>&n=<ações>`.
 */
import type { ActivityInteractionView } from '@sistemazero/core/activity-attempts'
import type { ActivityFaiscaGameState, FaiscaGameConfig } from '@sistemazero/core/activity-games'
import { createFaiscaGameState } from '@sistemazero/core/activity-games'
import { reproduzir, simLogica } from '@sistemazero/core/activity-games/simulador'
import { avancoDaDigitacao } from '@sistemazero/ui/kids/computador/avanco'
import { BarraDoJogo, Rodadas } from '@sistemazero/ui/kids/jogo'
import { ArrowRight } from 'lucide-react'
import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { FaiscaGameStage } from '../src/components/activity-library/games/faisca-game-stage'
import { Botao, BotaoComFigura, Placa, Voltar } from '../src/components/kids'
import { MeuComputador } from '../src/components/simulador/meu-computador'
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
  ) ?? missoes[0]
const aulas = (window as unknown as { AULAS: AulaDaAmostra[] }).AULAS
const amostra = aulas.find((a) => a.aula === pedido.get('aula'))
/** `faixa=` mostra a mesma missão com a cara de outra faixa. */
const band = pedido.get('faixa') ?? amostra?.faixa ?? missao?.config.band ?? 'construtor'
document.documentElement.dataset.band = band
document.documentElement.dataset.community = 'kids'

function Pagina({ missao }: { missao: Missao }) {
  const { solution, prompt, hints } = missao
  const [config] = useState(() => ({ ...missao.config, band: band as never }))
  const rodadas = missoes.filter((m) => m.arquivo === missao.arquivo && m.chave === missao.chave)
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
  // Cada amostra é uma rodada avulsa. Na aula, quem fornece o comando
  // do último momento é o contêiner da lição, não a barra da biblioteca.
  const [reinicios, reiniciar] = useState(0)
  const limpar = () => {
    dar(undefined)
    mudar(createFaiscaGameState(config))
  }
  const deNovo = () => {
    limpar()
    contar(0)
    reiniciar((n) => n + 1)
  }
  // O jogador automático (`computador-jogar.mjs`) lê daqui o computador por dentro.
  const { steps } = state.play as unknown as { steps: [string, string][] }
  Object.assign(window, {
    PC: { config, solution, steps, s: reproduzir(config, steps), passou: result?.result },
  })
  const conferir = (agora = state) => {
    const r = simLogica.evaluate(config, solution as never, agora.play as never, {} as never)
    dar({
      result: r.result,
      feedback: r.feedback,
      marks: r.marks ?? [],
      recordedAt: new Date().toISOString(),
    } as unknown as ActivityInteractionView)
  }
  return (
    <FaiscaGameStage
      key={reinicios}
      stepId="amostra"
      diario="amostra"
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
      onDecide={(s) => {
        mudar(s)
        // A resposta do servidor não volta na hora.
        setTimeout(() => conferir(s), 250)
      }}
      onReset={limpar}
      aoAcertar={
        aula
          ? {
              comandos: (
                <BotaoComFigura acao="recomecar" emPeNoCelular onClick={deNovo}>
                  Fazer de novo
                </BotaoComFigura>
              ),
            }
          : undefined
      }
      onCheck={() => conferir()}
      naAula={aula}
      tela={
        aula
          ? undefined
          : {
              barra: (apoio) => (
                <BarraDoJogo
                  voltar={<Voltar href="#" para="a trilha" />}
                  placa={
                    <Placa
                      nome={config.title}
                      lugar={config.apps[0] ?? missao.arquivo}
                      cor={config.typing ? 'azul' : config.workshop ? 'laranja' : 'roxo'}
                    />
                  }
                  rodadas={
                    rodadas.length > 1 ? (
                      <Rodadas
                        feitas={rodadas.map((r) => r === missao && result?.result === 'passed')}
                        agora={missao.rodada}
                        abrir={(i) => ({
                          onClick: () => {
                            const url = new URL(location.href)
                            url.searchParams.set('r', String(i))
                            url.searchParams.delete('n')
                            location.assign(url)
                          },
                        })}
                      />
                    ) : undefined
                  }
                  apoio={apoio}
                />
              ),
              conferindo: false,
              lugar: 'praca',
              adiante:
                result?.result === 'passed' ? (
                  <Botao
                    {...(config.typing ? avancoDaDigitacao : {})}
                    papel="seguir"
                    icone={ArrowRight}
                    onClick={() => location.reload()}
                  >
                    Próxima rodada
                  </Botao>
                ) : undefined,
              comDesfazer: true,
            }
      }
    />
  )
}
/** O Meu Computador na página do Kids: o menu do lado, ou o alto e a barra no tablet e no celular. */
function PaginaDoComputador({ faixa }: { faixa: Parameters<typeof MeuComputador>[0]['faixa'] }) {
  return (
    <div className="pagina-do-pc" data-band={faixa}>
      <aside aria-hidden />
      <main>
        <MeuComputador
          faixa={faixa}
          perfil="amostra"
          voltar={<Voltar href="#" para="Criar" />}
          apoios={null}
        />
      </main>
    </div>
  )
}
const raiz = document.getElementById('app')
if (raiz)
  createRoot(raiz).render(
    pedido.has('livre') && missao ? (
      <PaginaDoComputador faixa={missao.config.band} />
    ) : amostra ? (
      <PaginaDaAula
        amostra={{ ...amostra, faixa: band }}
        parte={Number(pedido.get('parte') ?? amostra.parte ?? amostra.sections.length)}
        feitos={Number(pedido.get('feitos') ?? 0)}
        aberta={pedido.has('aberta')}
      />
    ) : (
      missao && <Pagina missao={missao} />
    ),
  )
