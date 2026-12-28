import { createContext } from 'react'

/**
 * A forma do lugar em que o jogo aparece. Na aula, o quadro divide a página com o texto e tem a
 * altura dele. Na página da biblioteca o palco é largo e baixo (`deitado`) ou, com o aparelho em pé,
 * estreito e alto (`emPe`): o quadro da aula encolheria tanto que a letra ficaria com 11 px. Quem
 * informa é a `AreaDoJogo` e a telinha da abertura; sem ninguém informar, é a aula.
 */
export type Formato = 'aula' | 'deitado' | 'emPe'
export const FormatoDoPalco = createContext<Formato>('aula')
