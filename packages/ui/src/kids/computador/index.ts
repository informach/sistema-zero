/**
 * As peças do computador das atividades. Uma só nas sete faixas: a régua e o `data-band` do próprio
 * computador mudam a moldura, o tamanho e o que aparece de cada vez. Proposta:
 * `docs/propostas/computador-das-atividades-2026-12-28`.
 */
export * from './arquivo'
export { enterDaDigitacao } from './avanco'
export { type BalaoComVoz, DigitacaoDoPc } from './digitacao'
export * from './folhas'
export * from './graficos'
export { carregar as lerHistoricoDaDigitacao } from './historico-digitacao'
export * from './laboratorio'
export * from './moldura'
export { nomeDaOficina, OficinaDoPc, RodadaDaOficina } from './oficina'
export * from './programa'
export { RodadaDeDigitacao } from './rodada-de-digitacao'
export { cabeNoTeclado, cabeNoTecladoDaFaixa } from './teclas'
