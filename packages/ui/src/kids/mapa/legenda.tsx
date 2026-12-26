import { tinta } from '../tipos'
import { terraDaIlha } from './montar-da-faisca'
import type { LugarDoMapa } from './tipos'

/** Os nomes das ilhas da Faísca, embaixo do mapa e na cor de cada uma. */
export function NomesDasIlhas({ lugares }: { lugares: readonly LugarDoMapa[] }) {
  return (
    <ul className="kz-mapa__legenda">
      {lugares.map(({ nome }, i) =>
        nome ? (
          <li key={nome} style={tinta(terraDaIlha(lugares, i)[2])}>
            {nome}
          </li>
        ) : null,
      )}
    </ul>
  )
}
