/** O mapa de uma biblioteca com a ilha do computador. `?f=construtor&m=matematica&n=basico&feitas=4`. */
import { JOGOS_DE_MATEMATICA } from '@sistemazero/core/activity-games/jogos-de-matematica'
import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import type { Materia } from '@sistemazero/ui/kids/mapa'
import { createRoot } from 'react-dom/client'
import { lerDesenho } from '../src/components/kids/bibliotecas/desenho'
import {
  comLaboratorio,
  paradasDoLaboratorio,
} from '../src/components/kids/bibliotecas/ilha-do-laboratorio'
import { MapaDasBibliotecas } from '../src/components/kids/bibliotecas/mapa-das-bibliotecas'
import type { NivelDoMapa } from '../src/components/kids/bibliotecas/mapas'
import { FaixaDaAula } from '../src/components/kids/moldura/faixa'

const pedido = new URLSearchParams(location.search)
const faixa = (pedido.get('f') ?? 'construtor') as AgeBand
const materia = (pedido.get('m') ?? 'matematica') as Materia
const nivel = (pedido.get('n') ?? 'basico') as NivelDoMapa
const feitas = Number(pedido.get('feitas') ?? 0)
const missoes = (pedido.get('missoes') ?? 'Primeira missão|Segunda missão|Terceira missão').split(
  '|',
)

document.documentElement.dataset.band = faixa
const { desenho, cena } = await lerDesenho({ faixa, materia, nivel } as never)
const quantos = desenho.lugares.flatMap((l) => l.paradas).length
const daMatematica = (JOGOS_DE_MATEMATICA as Record<string, Record<string, readonly string[]>>)[
  faixa
]?.[nivel]
const jogos = Array.from({ length: quantos }, (_, i) => ({
  nome: (materia === 'matematica' && daMatematica?.[i]) || `Parada número ${i + 1}`,
  estrelas: i < feitas ? 3 : 0,
}))
const doPc = missoes.map((nome, i) => ({ nome, estrelas: quantos + i < feitas ? 3 : 0 }))
const raiz = document.getElementById('app')
if (raiz)
  createRoot(raiz).render(
    <FaixaDaAula band={faixa}>
      <MapaDasBibliotecas
        faixa={faixa}
        materia={materia}
        nivel={nivel}
        titulo={pedido.get('titulo') ?? 'O nome da biblioteca'}
        desenho={comLaboratorio(desenho, { faixa, materia, jogos: quantos, missoes: 3 })}
        cena={cena}
        jogos={[...jogos, ...paradasDoLaboratorio(doPc, { faixa, materia })]}
        voltar={{ href: '#', label: 'Voltar' }}
        abrir={(jogo) => ({ como: 'a', href: `#${jogo}` })}
        adulto={() => {}}
      />
    </FaixaDaAula>,
  )
