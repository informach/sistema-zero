import { mostrarBalao } from '../jogo/balao-a-vista'
import { caberNaTelinha } from '../jogo/caber-na-telinha'
import { janelaDoJogo, TITULO_DA_JANELA } from './janela'
import { aberturaComExemplo, alternativasDoJogo, telaDoJogo } from './pecas'
import { porNaTela } from './por-na-tela'

/**
 * O que os jogos em iframe recebem: `moldura.tela({...})` devolve o texto da tela inteira e
 * `moldura.janela({...})`, a classe e o texto do `<dialog>`; `moldura.por(raiz, html)` troca só o que
 * mudou, `moldura.mostrar(raiz)` traz o balão à vista e `moldura.caber(palco)` acerta o tamanho do jogo
 * na telinha da abertura. O `scripts/gen-moldura.ts` empacota este arquivo em `gerada/codigo.ts`.
 */
const moldura = {
  tela: telaDoJogo,
  janela: janelaDoJogo,
  titulo: TITULO_DA_JANELA,
  por: porNaTela,
  abertura: aberturaComExemplo,
  alternativas: alternativasDoJogo,
  caber: caberNaTelinha,
  mostrar: mostrarBalao,
}
export type Moldura = typeof moldura

Object.assign(globalThis, { moldura })
