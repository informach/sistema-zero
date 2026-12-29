/**
 * Os textos em inglês. Ficam fora do caminho normal: pesavam no editor de toda criança, e nenhum app
 * usa `locale="en"`. O `StudioCore` carrega este módulo sob demanda e entrega ao `acrescentarIngles`.
 * Aqui só há textos: um import do Estúdio mudaria a divisão dos arquivos do editor.
 */
export { en } from './en'
export { en as lista } from './shared/en'
