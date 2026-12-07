/**
 * A variante do motor da Cena Viva para um código: `''` é o palco 2D (o padrão, também sem
 * contexto) e `'3d'` é o palco 3D, que pede o three pelo importmap (`esmImportsByVariant`). Leve
 * de propósito: o host decide a variante sem carregar o motor.
 *
 * O código gerado abre com `SZCenaViva.cena({ palco: "3d", …`; a Ponte só aceita esse formato
 * (`codec.ts`), e a busca tolera espaços e quebras de linha.
 */
export const CENA_VIVA_3D_VARIANT = '3d'

const USES_3D_STAGE = /SZCenaViva\s*\.\s*cena\s*\(\s*\{\s*palco\s*:\s*["']3d["']/

export function cenaVivaRuntimeVariant(context: { code: string }): string {
  return USES_3D_STAGE.test(context.code) ? CENA_VIVA_3D_VARIANT : ''
}
