/**
 * A galeria das ferramentas com criações (Estúdio, Pinta, Molda, Pensa e Sonora). Fica fora do `./kids` porque as
 * ferramentas a carregam sob demanda.
 */

export { useDialogoAberto } from '../dialogo'
export {
  ASSUNTO,
  type FerramentaDeCriar,
  frasesDaGaleria,
  type OrdemDaGaleria,
  regrasDaGaleria,
} from './assunto'
export { JanelaCheia, JanelaDePasso, JanelaNaoCriou } from './criar'
export { EsperaCheia } from './espera-cheia'
export {
  AltoDaGaleria,
  EsperaDaGaleria,
  Galeria,
  type PropsDaGaleria,
  VoltarDaPlataforma,
} from './galeria'
export { JanelaDoNome } from './janela-do-nome'
export {
  type AltoDaPlataforma,
  Dizer,
  GuardadoDaPlataforma,
  JanelaDoZappy,
  PacoteSendoFeito,
} from './partes'
export type {
  AvisoDaGaleria,
  CaixaDaGaleria,
  ComecoDaGaleria,
  FiltroDaGaleria,
  ItemDaGaleria,
  OpcaoDaCriacao,
} from './tipos'
export { JanelaDeTrazer, useEscolherArquivo } from './trazer'
export { DESFAZER_MS } from './use-galeria'
export { VersaoNova } from './versao-nova'
export { RodapeDaFerramenta, type VozDaAula, VozDaFerramenta, ZappyDaFerramenta } from './voz'
