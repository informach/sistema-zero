import type { FaiscaGameConfig, FaiscaGamePlay } from '@sistemazero/core/activity-games'
import { diaDaOficina, inicioDaOficina } from '@sistemazero/core/activity-games/oficina'
import {
  type Command,
  type Machine,
  PRONTO_PARA_CONFERIR,
  passosDaMissao,
  reproduzir,
  type SimConfig,
} from '@sistemazero/core/activity-games/simulador'
import { useMemo } from 'react'
import { orientacaoDaBusca } from './busca-em-figuras'

export type JogadaDoComputador = Extract<FaiscaGamePlay, { mechanic: 'simulador' }>

/** O computador guarda as ações, e não a tela: estes são os tetos do motor. */
const MAXIMO_DE_ACOES = 240
const MAXIMO_DE_LETRAS = 7300
export const cabe = (play: JogadaDoComputador) =>
  play.steps.length <= MAXIMO_DE_ACOES && JSON.stringify(play).length <= MAXIMO_DE_LETRAS

/** Escrever é uma ação só: a letra nova troca a última, em vez de somar mais uma. */
const TROCA_A_ULTIMA = /^(rascunho:(?!Desenho)|nome$|campo:|cel:|revisarLab$|pago$)/

/** As ações com mais uma no fim. */
export function comMaisUma(c: SimConfig, antes: readonly Command[], nova: Command): Command[] {
  const [chave, valor] = nova
  const acoes = antes.slice()
  // Uma edição substitui toda a rede. Guardamos as últimas oito versões para desfazer.
  if (chave === 'fluxo') {
    const antigas = acoes.flatMap(([k], i) => (k === 'fluxo' ? [i] : []))
    if (antigas.length >= 8) {
      // Conserve a primeira execução de cada entrada junto da versão que a produziu.
      const vistas = new Set<string>()
      const manter = new Set<number>()
      let versao = -1
      acoes.forEach(([acao, valor], indice) => {
        if (acao === 'fluxo') versao = indice
        if (acao === 'rodar' && !vistas.has(valor)) {
          vistas.add(valor)
          manter.add(versao)
          manter.add(indice)
        }
      })
      for (let i = (antigas.at(-7) ?? 0) - 1; i >= 0; i--)
        if (!manter.has(i) && ['fluxo', 'rodar'].includes(acoes[i]?.[0] ?? '')) acoes.splice(i, 1)
    }
  }
  const ultima = acoes.at(-1)
  if (
    TROCA_A_ULTIMA.test(chave) &&
    ultima?.[0] === chave &&
    (chave !== 'nome' || ultima[1].split('|')[0] === valor.split('|')[0])
  )
    acoes.pop()
  // Na Oficina cada ação traz o quadro inteiro: basta guardar as últimas, para o Desfazer.
  if (chave === 'oficina') {
    const antigas = acoes.flatMap(([k], i) => (k === 'oficina' ? [i] : []))
    if (antigas.length >= 60) acoes.splice(antigas[0] ?? 0, 1)
  }
  // Um desenho longo guarda a folha pronta e só os últimos traços, para ainda poder desfazer.
  if (chave === 'traco' && acoes.length >= 90) {
    let inicio = acoes.length
    while (inicio > 0 && acoes[inicio - 1]?.[0] === 'traco') inicio--
    if (acoes.length - inicio > 60) {
      const corte = acoes.length - 30
      const folha = reproduzir(c, acoes.slice(0, corte))?.values['rascunho:Desenho']
      if (folha) acoes.splice(inicio, corte - inicio, ['rascunho:Desenho', folha])
    }
  }
  return [...acoes, nova]
}

export const semAUltima = (play: JogadaDoComputador): JogadaDoComputador => ({
  ...play,
  steps: play.steps.slice(0, -1),
})

/** O pedido da rodada, na conta da Oficina. `null`: esta missão não tem uma rodada pedida. */
export const diaDe = (c: SimConfig) =>
  typeof c.workshop === 'object' ? diaDaOficina(c.workshop) : null
/** As escolhas de agora; sem nenhuma, as de quando a rodada abre. */
export function escolhasDe(c: SimConfig, play: Pick<JogadaDoComputador, 'steps'>): string {
  const ultima = play.steps.filter(([chave]) => chave === 'oficina').at(-1)?.[1]
  const dia = diaDe(c)
  return ultima ?? (dia === null ? '' : inicioDaOficina(c.band, dia))
}

/** O que o Zappy pede agora: o passo da vez ou, com tudo feito, conferir. */
export function pedidoDoPasso(c: SimConfig, s: Machine) {
  if (!c.steps?.length) return null
  const { passo } = passosDaMissao(c, s)
  if (c.band === 'faisca' && passo?.app === 'Navegador') {
    const busca = orientacaoDaBusca(passo, s)
    if (busca) return { pergunta: busca.pergunta, dica: busca.dica }
  }
  if (
    c.band === 'faisca' &&
    passo?.app === 'Ajustes' &&
    passo.done.some(({ key }) => key === 'saida')
  ) {
    return {
      pergunta: `${c.goal} Toque em uma das duas figuras para escolher como ouvir.`,
      dica: passo.tip,
    }
  }
  return { pergunta: passo?.say ?? PRONTO_PARA_CONFERIR, dica: passo?.tip ?? null }
}

/** O pedido e a dica para o balão. `null`: a missão não tem passos, e vale o pedido da rodada. */
export function usePedidoDoComputador(config: FaiscaGameConfig, play: FaiscaGamePlay) {
  return useMemo(() => {
    if (config.mechanic !== 'simulador' || play.mechanic !== 'simulador') return null
    const s = reproduzir(config, play.steps)
    return s && pedidoDoPasso(config, s)
  }, [config, play])
}
