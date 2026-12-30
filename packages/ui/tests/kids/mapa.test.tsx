import { describe, expect, test } from 'bun:test'
import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import { Star } from 'lucide-react'
import { renderToStaticMarkup } from 'react-dom/server'
import {
  type FimDoMapa,
  type LugarDoMapa,
  MapaDaBiblioteca,
  type Materia,
  marcoDoLugar,
  medidasDoMapa,
  montarMapa,
} from '../../src/kids/mapa'
import { distribuir } from '../../src/kids/mapa/distribuir'

const MATERIAS: Materia[] = ['matematica', 'financas', 'computacao']
const LARGURAS = [320, 360, 390, 640, 820, 1024, 1160, 1600]

/** Uma biblioteca com `grupos` lugares, com nomes de tamanho parecido com os de verdade. */
function lugaresDe(grupos: readonly number[], feitas = 0, extras = {}): LugarDoMapa[] {
  let numero = 0
  return grupos.map((quantas, i) => ({
    nome: `Trocas e grupos ${i + 1}`,
    marco: 'Feira da vila',
    paradas: Array.from({ length: quantas }, () => {
      numero++
      return {
        nome: numero % 3 ? `Parada da praça ${numero}` : `O maior número possível ${numero}`,
        numero,
        icone: Star,
        estrelas: numero <= feitas ? 3 : 0,
        ...extras,
      }
    }),
  }))
}
/** Quantas paradas cada faixa tem de verdade, do menor mapa ao maior. */
const DA_FAISCA = [4, 4, 4, 1]
const DAS_OUTRAS = [
  [5, 5, 5, 5, 5],
  [4, 4, 4, 4, 4, 4, 4, 4],
  [7, 7, 7, 7, 7],
]
/** Os mapas da Faísca com a ilha do computador: Matemática, Educação financeira e Computação. */
const COM_O_COMPUTADOR = [
  ['matematica', [4, 4, 4, 1, 3]],
  ['financas', [2, 2, 2, 2, 3, 1]],
  ['computacao', [2, 2, 2, 3]],
] as const
const mapasDe = (banda: AgeBand) => (banda === 'faisca' ? [DA_FAISCA] : DAS_OUTRAS)
const FINAL: FimDoMapa = { tipo: 'final', nome: 'Simulado final' }

describe('montarMapa', () => {
  test('a largura disponível separa as ilhas, mesmo entre os tamanhos de tela usuais', () => {
    for (const grupos of [
      [2, 2, 2, 3],
      [2, 2, 2, 2, 3, 1],
      [4, 4, 4, 1, 3],
      [1, 1, 1, 1, 1],
      [6, 7, 9, 10, 6],
      ...DAS_OUTRAS,
    ]) {
      const lugares = lugaresDe(grupos)
      for (let largura = 320; largura <= 1440; largura += 7) {
        const linhas = distribuir(lugares, true, largura, 84)
        expect(linhas.flat().map((c) => c.indice)).toEqual([...grupos.keys(), grupos.length])
        for (const linha of linhas) {
          let borda = -16
          for (const casa of [...linha].sort((a, b) => a.x - b.x)) {
            // A espuma ocupa 10,5 px para cada lado, além da variação da costa.
            expect(casa.x - casa.largura / 2 - borda).toBeGreaterThanOrEqual(31)
            borda = casa.x + casa.largura / 2
          }
          expect(borda).toBeLessThanOrEqual(largura - 15)
        }
      }
    }
  })

  test('a mesma montagem acomoda grupos extras e parciais sem reaproveitar posições', () => {
    const lugares = lugaresDe([2, 2, 2, 5, 2])
    for (const largura of [320, 639, 640, 1000, 1360]) {
      const mapa = montarMapa({
        banda: 'faisca',
        materia: 'computacao',
        largura,
        lugares,
        agora: 9,
      })
      expect(mapa.paradas).toHaveLength(13)
      expect(new Set(mapa.paradas.map((p) => [p.x, p.y].join('/'))).size).toBe(13)
      expect(mapa.arte.match(/<svg /g)).toHaveLength(1)
    }
  })

  test('nas sete faixas e em toda largura, nenhuma parada sai da tela nem cobre outra', () => {
    for (const banda of AGE_BANDS)
      for (const grupos of mapasDe(banda))
        for (const largura of LARGURAS) {
          const lugares = lugaresDe(grupos)
          const mapa = montarMapa({
            banda,
            materia: 'matematica',
            largura,
            lugares,
            agora: 1,
            fim: banda === 'faisca' ? null : FINAL,
            abertos: lugares.map((_, i) => i),
          })
          const caso = `${banda} ${grupos.length} lugares em ${largura}`
          expect(`${caso}: ${mapa.paradas.length}`).toBe(
            `${caso}: ${grupos.reduce((a, b) => a + b, 0)}`,
          )
          const bola = mapa.medida?.parada ?? 44
          const meios = mapa.paradas.map((p) => [p.x + p.largura / 2, p.y + bola / 2] as const)
          const fora = meios.filter(
            ([x, y]) => x < bola / 2 || x > largura - bola / 2 || y < 0 || y > mapa.altura,
          )
          expect({ caso, fora }).toEqual({ caso, fora: [] })
          const juntas = meios.flatMap(([x, y], i) =>
            meios.slice(i + 1).filter(([u, v]) => Math.hypot(u - x, v - y) < bola + 8),
          )
          expect({ caso, juntas }).toEqual({ caso, juntas: [] })
        }
  })

  test('na Faísca, a ilha do computador entra sem cobrir nada, com o caminho na ordem', () => {
    for (const [materia, grupos] of COM_O_COMPUTADOR)
      for (const largura of LARGURAS) {
        const lugares = lugaresDe(grupos)
        const mapa = montarMapa({ banda: 'faisca', materia, largura, lugares, agora: 1 })
        const caso = `${materia} em ${largura}`
        const bola = mapa.medida?.parada ?? 44
        const meios = mapa.paradas.map((p) => [p.x + p.largura / 2, p.y + bola / 2] as const)
        expect({ caso, n: mapa.paradas.map((p) => p.parada.numero) }).toEqual({
          caso,
          n: lugares.flatMap((l) => l.paradas.map((p) => p.numero)),
        })
        const fora = meios.filter(
          ([x, y]) =>
            x < bola / 2 || x > largura - bola / 2 || y < bola / 2 || y + bola > mapa.altura,
        )
        expect({ caso, fora }).toEqual({ caso, fora: [] })
        // Do meio de uma bola ao da outra cabem a bola, as estrelas e o nome.
        const juntas = meios.flatMap(([x, y], i) =>
          meios
            .slice(i + 1)
            .filter(([u, v]) => Math.abs(u - x) < bola * 1.4 && Math.abs(v - y) < bola * 1.4),
        )
        expect({ caso, juntas }).toEqual({ caso, juntas: [] })
      }
  })

  test('só uma parada é a de agora, e o Zappy espera ao lado dela, dentro da tela', () => {
    for (const banda of AGE_BANDS)
      for (const largura of LARGURAS) {
        const mapa = montarMapa({
          banda,
          materia: 'financas',
          largura,
          lugares: lugaresDe(mapasDe(banda)[0] ?? [], 4),
          agora: 5,
        })
        expect(mapa.paradas.filter((p) => p.agora).map((p) => p.parada.numero)).toEqual([5])
        const zappy = mapa.zappy
        expect(zappy).not.toBeNull()
        expect((zappy?.x ?? -1) >= 0 && (zappy?.x ?? 0) + (zappy?.lado ?? 0) <= largura).toBe(true)
      }
  })

  test('a prova final cabe nas duas bordas da biblioteca com uma ilha por parada', () => {
    for (const largura of [...LARGURAS, 412]) {
      for (const quantidade of [7, 9, 11, 13]) {
        const lugares = lugaresDe(Array(quantidade).fill(1)).map((l) => ({ ...l, nome: '' }))
        const { fim } = montarMapa({
          banda: 'arquiteto',
          materia: 'computacao',
          largura,
          lugares,
          agora: 'fim',
          fim: FINAL,
        })
        expect(fim).not.toBeNull()
        if (!fim) continue
        expect(fim.largura).toBeGreaterThanOrEqual(100)
        expect(fim.x - fim.largura / 2).toBeGreaterThanOrEqual(4)
        expect(fim.x + fim.largura / 2).toBeLessThanOrEqual(largura - 4)
      }
    }
  })

  test('o personagem ao lado da prova final respeita a borda do celular', () => {
    for (const largura of LARGURAS) {
      const { zappy } = montarMapa({
        banda: 'explorador',
        materia: 'matematica',
        largura,
        lugares: lugaresDe([5, 5, 5], 15),
        agora: 'fim',
        fim: FINAL,
      })
      expect(zappy).not.toBeNull()
      if (zappy) {
        expect(zappy.lado).toBeGreaterThan(0)
        expect(zappy.x + zappy.lado).toBeLessThanOrEqual(largura)
      }
    }
  })

  test('o Zappy não cobre a bola nem o número da parada vizinha', () => {
    const cobertas: string[] = []
    for (const banda of AGE_BANDS.filter((b) => b !== 'faisca'))
      for (const grupos of [...DAS_OUTRAS, [6, 7, 6, 6]])
        for (const largura of LARGURAS)
          for (const agora of [1, 2, 3, 4, 5, 6, 7]) {
            const mapa = montarMapa({
              banda,
              materia: 'financas',
              largura,
              lugares: lugaresDe(grupos, agora - 1),
              agora,
            })
            const zappy = mapa.zappy
            const bola = medidasDoMapa(banda).parada
            for (const p of mapa.paradas) {
              // Na dele o Zappy pode encostar, sem passar do meio da bola.
              if (p.agora) {
                const meio = p.x + p.largura / 2
                if (zappy && zappy.x < meio && zappy.x + zappy.lado > meio)
                  cobertas.push(`${banda} ${grupos.length} em ${largura}: ${agora} em cima dele`)
                continue
              }
              const esquerda = p.x + p.largura / 2 - bola / 2 - 6
              if (
                zappy &&
                zappy.x < esquerda + bola + 6 &&
                zappy.x + zappy.lado > esquerda &&
                zappy.y < p.y + bola &&
                zappy.y + zappy.lado > p.y
              )
                cobertas.push(
                  `${banda} ${grupos.length} em ${largura}: ${agora} na ${p.parada.numero}`,
                )
            }
          }
    expect(cobertas).toEqual([])
  })

  test('no celular só a ilha de agora vem aberta; as outras são um botão com o nome', () => {
    const pedido = {
      banda: 'construtor' as const,
      materia: 'matematica' as const,
      largura: 390,
      lugares: lugaresDe([5, 5, 5], 6),
      agora: 7,
    }
    const mapa = montarMapa(pedido)
    expect(mapa.paradas.map((p) => p.lugar)).toEqual([1, 1, 1, 1, 1])
    expect(mapa.placas.map((p) => p.abre)).toEqual([true, false, true])
    for (const largura of [320, 360, 390]) {
      const estreito = montarMapa({ ...pedido, largura, banda: 'visionario' })
      for (const placa of estreito.placas.filter((p) => p.abre)) {
        const raio = (placa.larguraMaxima ?? largura) / 2
        expect(placa.x - raio).toBeGreaterThanOrEqual(8)
        expect(placa.x + raio).toBeLessThanOrEqual(largura - 8)
      }
    }
    expect(montarMapa({ ...pedido, abertos: [0] }).paradas).toHaveLength(10)
    // Na Faísca não há ilha fechada: são poucas, e a criança vê todas.
    const faisca = montarMapa({ ...pedido, banda: 'faisca', lugares: lugaresDe(DA_FAISCA) })
    expect(faisca.paradas).toHaveLength(13)
    expect(faisca.placas).toEqual([])
  })

  test('sem parada de agora, o caminho só fica amarelo até a primeira que falta', () => {
    const amarelos = (feitas: number, extras = {}) => {
      const lugares = lugaresDe([4, 5], feitas, extras)
      const { arte } = montarMapa({
        banda: 'arquiteto',
        materia: 'financas',
        largura: 1160,
        lugares,
        fim: { tipo: 'parte', nome: 'Fundamentos' },
        agora: null,
      })
      const trecho = /<path d="([^"]*)" fill="none" stroke="#ffc02e"/.exec(arte)?.[1] ?? ''
      return trecho.split('M').length - 1
    }
    // A parada de agora pode estar na outra parte do mapa.
    expect(amarelos(0)).toBe(0)
    expect(amarelos(3)).toBe(3)
    expect(amarelos(9)).toBe(9)
    // Sem as estrelas, o mapa não diz que já foi tudo andado.
    expect(amarelos(9, { estrelas: null })).toBe(0)
  })

  test('todo nome de grupo tem um desenho', () => {
    expect(marcoDoLugar('Banco da vila')).toBe('banco')
    expect(marcoDoLugar('foguete')).toBe('foguete')
    expect(marcoDoLugar('Um grupo que ainda não existe')).toBe('castelo')
  })
})

describe('MapaDaBiblioteca', () => {
  const desenhar = (banda: AgeBand, largura: number, extras: Record<string, unknown> = {}) => {
    const lugares = lugaresDe(mapasDe(banda)[0] ?? [], 5, extras)
    const fim = banda === 'faisca' ? null : FINAL
    return renderToStaticMarkup(
      <div data-band={banda}>
        <MapaDaBiblioteca
          montado={montarMapa({ banda, materia: 'computacao', largura, lugares, fim, agora: 6 })}
          materia="computacao"
          lugares={lugares}
          fim={fim}
          abrir={(p) => ({ 'data-go': `open:${p.numero}` })}
          abrirLugar={(i) => ({ 'data-go': `lugar:${i}` })}
          abrirFim={() => ({ como: 'a', href: '/simulado' })}
        />
      </div>,
    )
  }

  test('cada parada é um botão que se lê sozinho, e leva a ligação que a tela pediu', () => {
    const html = desenhar('explorador', 1160)
    expect(html).toContain('aria-label="Parada 1, Parada da praça 1, 3 de 3 estrelas"')
    expect(html).toContain('data-go="open:25"')
    expect(html).toContain('href="/simulado"')
    expect(html.match(/data-agora="true"/g)).toHaveLength(1)
    expect(html).toContain('5 de 5')
  })

  test('sem as estrelas, a conta some em vez de zerar', () => {
    const html = desenhar('construtor', 1160, { estrelas: null })
    expect(html).not.toContain('estrelas"')
    expect(html).not.toContain('0 de 5')
    expect(html).toContain('aria-label="Parada 1, Parada da praça 1"')
  })

  test('as rodadas com nome aparecem no computador e viram estrelas no celular', () => {
    const rodadas = ['Prever', 'Programar', 'Depurar']
    expect(desenhar('inventor', 1160, { rodadas })).toContain('Programar')
    const celular = desenhar('inventor', 390, { rodadas })
    expect(celular).not.toContain('Programar')
    expect(celular).toContain('data-go="lugar:0"')
  })

  test('as três matérias usam a mesma peça', () => {
    const [a, b, c] = MATERIAS.map((materia) => {
      const lugares = lugaresDe([5, 5])
      return montarMapa({ banda: 'arquiteto', materia, largura: 1160, lugares, agora: 1 }).paradas
    })
    expect(a).toEqual(b as never)
    expect(b).toEqual(c as never)
  })
})
