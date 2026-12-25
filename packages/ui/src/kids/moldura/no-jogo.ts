import { janelaDoJogo, TITULO_DA_JANELA } from './janela'
import { telaDoJogo } from './pecas'

/**
 * O que os jogos em iframe recebem: `moldura.tela({...})` devolve o texto da tela inteira e
 * `moldura.janela({...})`, a classe e o texto do `<dialog>`. O `scripts/gen-moldura.ts` empacota
 * este arquivo em `gerada/codigo.ts`.
 */
const moldura = { tela: telaDoJogo, janela: janelaDoJogo, titulo: TITULO_DA_JANELA }
export type Moldura = typeof moldura

Object.assign(globalThis, { moldura })
