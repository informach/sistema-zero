import { mostrarBalao } from '../jogo/balao-a-vista'
import { janelaDoJogo, TITULO_DA_JANELA } from './janela'
import { telaDoJogo } from './pecas'
import { porNaTela } from './por-na-tela'

/**
 * O que os jogos em iframe recebem: `moldura.tela({...})` devolve o texto da tela inteira e
 * `moldura.janela({...})`, a classe e o texto do `<dialog>`; `moldura.por(raiz, html)` troca só o que
 * mudou e `moldura.mostrar(raiz)` traz o balão à vista. O `scripts/gen-moldura.ts` empacota este arquivo em `gerada/codigo.ts`.
 */
const moldura = {
  tela: telaDoJogo,
  janela: janelaDoJogo,
  titulo: TITULO_DA_JANELA,
  por: porNaTela,
  mostrar: mostrarBalao,
}
export type Moldura = typeof moldura

Object.assign(globalThis, { moldura })
