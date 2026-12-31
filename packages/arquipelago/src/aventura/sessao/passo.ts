import type { Jogador, Terreno, Viagem } from '../contratos'
import { atravessar, avancarPasseio } from '../regras/atividades'

interface Sistemas {
  consumir(): void
  avancar(dt: number): number
  somenteLeitura: boolean
  atualizarCuidados(dt: number): void
  viagem(): Viagem | null
  navegar(barca: Extract<Viagem, { type: 'sail' }>, dt: number, tempo: number): void
  prepararPisos(): void
  podeAndar(): boolean
  integrar(dt: number): void
  simularProjetos(dt: number): void
  simularMissao(): void
  jogador: Jogador
  inicio: number
  fim: number
  terreno: Terreno
  reduzir(): boolean
  concluirTravessia(): void
  chegarNaTorre(): void
  desembarcar(): void
}

// O piso retém a pose anterior até a integração. As atividades podem mudar o
// modo no mesmo passo, por isso a decisão de chegada relê a viagem depois delas.
export function criarPasso(s: Sistemas) {
  return (dt: number) => {
    s.consumir()
    const tempo = s.avancar(dt)
    if (!s.somenteLeitura) s.atualizarCuidados(dt)
    const inicial = s.viagem()
    if (inicial?.type === 'sail') s.navegar(inicial, dt, tempo)
    s.prepararPisos()
    if (s.podeAndar()) s.integrar(dt)
    s.simularProjetos(dt)
    s.simularMissao()
    const v = s.viagem()
    if (v?.type === 'cross') {
      if (atravessar(s.jogador, tempo - v.t, s.reduzir(), s.inicio, s.fim, s.terreno))
        s.concluirTravessia()
    } else if (v?.tipoParque) {
      const fim = avancarPasseio(v, tempo, dt, s.reduzir())
      if (fim === 'torre') s.chegarNaTorre()
      else if (fim === 'desembarcar') s.desembarcar()
    }
  }
}
