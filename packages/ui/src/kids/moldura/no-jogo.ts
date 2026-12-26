import { telaDoJogo } from './pecas'

/**
 * O que os jogos em iframe recebem: `moldura.tela({...})` devolve o texto da tela inteira. O
 * `scripts/gen-moldura.ts` empacota este arquivo em `gerada/documento.ts`.
 */
const moldura = { tela: telaDoJogo }
export type Moldura = typeof moldura

Object.assign(globalThis, { moldura })
