// Formato dos casos próprios do básico de finanças do Realizador (jogos_casos_basico.ts,
// jogos_casos_basico_2.ts e jogos_casos_basico_3.ts), aplicados por jogos_dicas_basico_20261222.ts. É o
// mesmo `Caso` do Visionário (docs/aulas-interativas/visionario/educacao-financeira/producao-flat2d/
// jogos_casos_tipos.ts), com um campo a mais para os bilhetes: no Visionário as fichas de conceito dos
// bilhetes não mudavam; no Realizador, quando a descrição de uma ficha falava da situação antiga (por
// exemplo, "Sem isso não há gravação"), ela ganha descrição de adulto, com o mesmo desenho e a mesma ordem.
// Só o que muda na rodada: o resto (mecânica, accepted, reason, investigation, desenho) continua.
import type { Caso as CasoDoVisionario } from '../../../visionario/educacao-financeira/producao-flat2d/jogos_casos_tipos'

export type Caso = CasoDoVisionario & {
  /** Bilhetes: [rótulo, descrição] de cada ficha, na mesma ordem e com o desenho de antes. */
  fichas?: [string, string][]
}
