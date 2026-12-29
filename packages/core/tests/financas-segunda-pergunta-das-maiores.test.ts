// A segunda pergunta das finanças do Arquiteto, do Visionário e do Realizador (25/12/2026). Cada resposta
// errada tem o seu recado, a dica é dela, e a lição do acerto afirma em vez de perguntar.
import { expect, test } from 'bun:test'
import { createFaiscaGameState } from '../src/activity-games'
import enganosDoArquiteto from '../src/activity-games/arquiteto-enganos.json'
import {
  arquitetoAdvancedGames,
  arquitetoGames,
  arquitetoIntermediateGames,
  realizadorAdvancedGames,
  realizadorGames,
  realizadorIntermediateGames,
  visionarioAdvancedGames,
  visionarioGames,
  visionarioIntermediateGames,
} from '../src/activity-games/arquiteto-financas'
import {
  arquitetoAdvancedCatalogue,
  arquitetoCatalogue,
  arquitetoIntermediateCatalogue,
} from '../src/activity-games/catalog-arquiteto'
import {
  realizadorAdvancedCatalogue,
  realizadorCatalogue,
  realizadorIntermediateCatalogue,
} from '../src/activity-games/catalog-realizador'
import {
  visionarioAdvancedCatalogue,
  visionarioCatalogue,
  visionarioIntermediateCatalogue,
} from '../src/activity-games/catalog-visionario'
import { evaluateFaiscaGame } from '../src/activity-games/evaluate'
import enganosDoRealizador from '../src/activity-games/realizador-enganos.json'
import enganosDoVisionario from '../src/activity-games/visionario-enganos.json'

type Cena = {
  ask?: string
  proof?: string[]
  cue?: string
  h: string
  forecast?: string[]
}
type Gabarito = {
  reason: number
  lesson: string
  accepted: number[][]
  // A terceira estrela do Realizador e do Visionário avançado pede antes o registro da fonte ou do teste.
  investigation?: unknown
}
type Livro = Record<string, Record<string, string[]>>
const bases = [
  ['Arquiteto', 'basico', arquitetoGames, arquitetoCatalogue, enganosDoArquiteto],
  [
    'Arquiteto',
    'intermediario',
    arquitetoIntermediateGames,
    arquitetoIntermediateCatalogue,
    enganosDoArquiteto,
  ],
  ['Arquiteto', 'avancado', arquitetoAdvancedGames, arquitetoAdvancedCatalogue, enganosDoArquiteto],
  ['Visionário', 'basico', visionarioGames, visionarioCatalogue, enganosDoVisionario],
  [
    'Visionário',
    'intermediario',
    visionarioIntermediateGames,
    visionarioIntermediateCatalogue,
    enganosDoVisionario,
  ],
  [
    'Visionário',
    'avancado',
    visionarioAdvancedGames,
    visionarioAdvancedCatalogue,
    enganosDoVisionario,
  ],
  ['Realizador', 'basico', realizadorGames, realizadorCatalogue, enganosDoRealizador],
  [
    'Realizador',
    'intermediario',
    realizadorIntermediateGames,
    realizadorIntermediateCatalogue,
    enganosDoRealizador,
  ],
  [
    'Realizador',
    'avancado',
    realizadorAdvancedGames,
    realizadorAdvancedCatalogue,
    enganosDoRealizador,
  ],
] as const

for (const [faixa, nivel, jogos, catalogo, enganos] of bases)
  test(`${faixa} · ${nivel} · recado, dica e lição da segunda pergunta`, () => {
    const livro = (enganos as Livro)[nivel] ?? {}
    const falhas: string[] = []
    const comPergunta: string[] = []
    for (const [g, jogo] of jogos.entries())
      for (const [r, rodada] of jogo.rounds.entries()) {
        const cena = rodada as Cena
        const item = catalogo[g]?.rounds[r]
        if (!item) throw Error('Rodada sem gabarito')
        const gabarito = item.solution as unknown as Gabarito
        const id = `${g + 1}.${r + 1}`
        const falha = (texto: string) => falhas.push(`${id}: ${texto}`)
        if (gabarito.lesson.includes('?')) falha('a lição pergunta em vez de afirmar')
        if (cena.forecast) {
          if (cena.forecast[0]?.includes('Qual ficha corresponde')) falha('a previsão é a tarefa')
          if (cena.forecast[0] === cena.ask) falha('a previsão é a segunda pergunta')
        }
        if (!cena.proof) {
          if (livro[id]) falha('recado sem segunda pergunta')
          continue
        }
        comPergunta.push(id)
        const certa = cena.proof[gabarito.reason] ?? ''
        const recados = livro[id] ?? []
        if (recados.length !== 3) falha('faltam os três lugares do recado')
        if (!cena.cue) falha('a segunda pergunta está sem dica')
        else if (gabarito.lesson.includes(cena.cue)) falha('a lição repete a dica')
        if (cena.cue === cena.h && r === 1) falha('a dica é a da montagem')
        for (const [i, recado] of recados.entries()) {
          if (i === gabarito.reason) {
            if (recado) falha('recado na resposta certa')
            continue
          }
          if (!recado) falha(`a resposta ${i} está sem recado`)
          if (recado.includes('?')) falha(`o recado ${i} pergunta`)
          if (certa.length > 4 && recado.includes(certa)) falha(`o recado ${i} diz a certa`)
          if (recado === cena.cue) falha(`o recado ${i} é a dica`)
          const estado = createFaiscaGameState(item.config)
          const resposta = evaluateFaiscaGame(item.config, item.solution, {
            ...estado,
            play: {
              ...estado.play,
              values: gabarito.accepted[0],
              reason: i,
              proving: true,
              ...('investigation' in gabarito ? { investigation: gabarito.investigation } : {}),
            },
          } as never)
          if (resposta.feedback !== recado) falha(`o servidor não devolve o recado ${i}`)
        }
      }
    expect(falhas).toEqual([])
    expect(Object.keys(livro).sort()).toEqual(comPergunta.sort())
  })
